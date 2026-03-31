const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const Question = require("../models/Question");
const QuizSession = require("../models/QuizSession");
const QuizSubmission = require("../models/QuizSubmission");

async function startSession(userId, quizId) {
  const quiz = await Quiz.findById(quizId).lean();
  if (!quiz) throw new Error("Quiz not found");
  const existing = await QuizSession.findOne({ userId, quizId, completed: false });
  if (existing) return existing._id.toString();
  const session = await QuizSession.create({
    userId,
    quizId,
    startedAt: new Date(),
    currentQuestionIndex: 0,
    correctStreak: 0,
    wrongStreak: 0,
    answers: [],
    servedQuestionIds: [],
    completed: false,
    timeTaken: 0,
  });
  return session._id.toString();
}

async function getSession(quizId, sessionId) {
  const session = await QuizSession.findById(sessionId).lean();
  if (!session) throw new Error("Session not found");
  if (session.quizId.toString() !== quizId.toString()) throw new Error("Session-Quiz mismatch");
  return session;
}

async function submitSession({ quizId, sessionId, answers, remainingSeconds }) {
  const session = await QuizSession.findById(sessionId);
  if (!session) throw new Error("Session not found");
  if (session.quizId.toString() !== quizId.toString()) throw new Error("Session-Quiz mismatch");
  // Allow submitting even if session is already marked completed

  // Do not depend on quiz.questions or request-provided answers here.
  // Use only session.answers which are populated during the adaptive flow.
  const computedAnswers = Array.isArray(session.answers) ? session.answers : [];

  const startedAt = session.startedAt || new Date();
  const now = new Date();
  const timeTakenMs = now - startedAt;
  const timeTaken = Math.max(0, Math.floor(timeTakenMs / 1000));
  session.timeTaken = timeTaken;
  session.completed = true;
  await session.save();

  const correctAnswers = (computedAnswers || []).filter(a => a.isCorrect).length;
  const score = correctAnswers * 10;

  // Prefer client-provided remainingSeconds; fallback to duration-derived if available
  let remaining = typeof remainingSeconds === "number" ? remainingSeconds : 0;
  if (typeof remaining !== "number" || Number.isNaN(remaining)) remaining = 0;
  if (remaining === 0) {
    const quiz = await Quiz.findById(quizId).select("duration").lean();
    if (quiz && typeof quiz.duration === "number") {
      const total = quiz.duration * 60;
      remaining = Math.max(0, total - timeTaken);
    }
  }

  await QuizSubmission.create({
    userId: session.userId,
    quizId: session.quizId,
    score,
    correctAnswers,
    timeTaken,
    remainingSeconds: remaining,
  });

  return { score, correctAnswers, totalQuestions: computedAnswers.length, timeTaken, remainingSeconds: remaining };
}

async function getNextQuestion(quizId, sessionId) {
  const session = await QuizSession.findById(sessionId);
  if (!session) throw new Error("Session not found");
  if (session.quizId.toString() !== quizId.toString()) throw new Error("Session-Quiz mismatch");
  if (session.completed) return { done: true };
  const quiz = await Quiz.findById(quizId).lean();
  if (!quiz) throw new Error("Quiz not found");
  let targetDifficulty = "medium";
  if (session.correctStreak >= 3) targetDifficulty = "hard";
  else if (session.wrongStreak >= 2) targetDifficulty = "easy";
  const servedSet = new Set((session.servedQuestionIds || []).map((id) => id.toString()));
  let chosen = null;
  if (quiz.questionIds && quiz.questionIds.length > 0) {
    const candidates = await Question.find({
      _id: { $in: quiz.questionIds.filter((id) => !servedSet.has(id.toString())) },
      difficulty: targetDifficulty,
    })
      .select("_id questionText options difficulty correctOption")
      .lean();
    if (candidates.length > 0) {
      chosen = candidates[Math.floor(Math.random() * candidates.length)];
    } else {
      const anyRemain = await Question.find({
        _id: { $in: quiz.questionIds.filter((id) => !servedSet.has(id.toString())) },
      })
        .select("_id questionText options difficulty correctOption")
        .lean();
      if (anyRemain.length > 0) chosen = anyRemain[Math.floor(Math.random() * anyRemain.length)];
    }
  } else if (quiz.questions && quiz.questions.length > 0) {
    const remain = quiz.questions.filter((q) => q._id && !servedSet.has(q._id.toString()));
    const byDiff = remain.filter(() => true);
    if (byDiff.length > 0) {
      chosen = byDiff[Math.floor(Math.random() * byDiff.length)];
      chosen = {
        _id: chosen._id,
        questionText: chosen.questionText,
        options: chosen.options,
        difficulty: "medium",
        correctOption: chosen.correctOption,
      };
    }
  }
  if (!chosen) {
    session.completed = true;
    await session.save();
    return { done: true };
  }
  session.servedQuestionIds.push(chosen._id);
  session.currentQuestionIndex = (session.currentQuestionIndex || 0) + 1;
  await session.save();
  return {
    questionId: chosen._id,
    questionText: chosen.questionText,
    options: chosen.options,
    difficulty: chosen.difficulty || "medium",
  };
}

async function answerQuestion({ quizId, sessionId, questionId, selectedOption }) {
  const session = await QuizSession.findById(sessionId);
  if (!session) throw new Error("Session not found");
  if (session.quizId.toString() !== quizId.toString()) throw new Error("Session-Quiz mismatch");
  if (session.completed) throw new Error("Session already completed");
  const quiz = await Quiz.findById(quizId).lean();
  if (!quiz) throw new Error("Quiz not found");
  let correctOption = null;
  let totalQuestions = 0;
  if (quiz.questionIds && quiz.questionIds.length > 0) {
    totalQuestions = quiz.questionIds.length;
    const q = await Question.findById(questionId).select("correctOption").lean();
    if (!q) throw new Error("Question not found");
    correctOption = q.correctOption;
  } else if (quiz.questions && quiz.questions.length > 0) {
    totalQuestions = quiz.questions.length;
    const q = quiz.questions.find((qq) => qq._id && qq._id.toString() === questionId.toString());
    if (!q) throw new Error("Question not found");
    correctOption = q.correctOption;
  } else {
    throw new Error("No questions in quiz");
  }
  const isCorrect = typeof correctOption === "number" && selectedOption === correctOption;
  if (isCorrect) {
    session.correctStreak = (session.correctStreak || 0) + 1;
    session.wrongStreak = 0;
  } else {
    session.wrongStreak = (session.wrongStreak || 0) + 1;
    session.correctStreak = 0;
  }
  session.answers.push({
    questionId,
    selectedOption,
    isCorrect,
  });
  if ((session.servedQuestionIds || []).length >= totalQuestions) {
    session.completed = true;
  }
  await session.save();
  return { isCorrect, correctOption };
}

async function getReview(quizId, sessionId) {
  const session = await QuizSession.findById(sessionId).lean();
  if (!session) throw new Error("Session not found");
  if (session.quizId.toString() !== quizId.toString()) throw new Error("Session-Quiz mismatch");
  if (!session.completed) throw new Error("Session not completed");
  const quiz = await Quiz.findById(quizId).lean();
  if (!quiz) throw new Error("Quiz not found");
  const answers = Array.isArray(session.answers) ? session.answers : [];
  const ids = answers.map((a) => a.questionId).filter(Boolean);
  const byId = new Map();
  if (quiz.questionIds && quiz.questionIds.length > 0 && ids.length > 0) {
    const qs = await Question.find({ _id: { $in: ids } })
      .select("_id questionText options correctOption explanation")
      .lean();
    for (const q of qs) byId.set(q._id.toString(), q);
  }
  function optionLetter(idx) {
    const letters = ["A", "B", "C", "D"];
    return letters[idx] || String(idx);
  }
  const embeddedById = new Map();
  if (quiz.questions && quiz.questions.length > 0) {
    for (const q of quiz.questions) {
      if (q._id) embeddedById.set(q._id.toString(), q);
    }
  }
  const result = [];
  for (const a of answers) {
    const qid = a.questionId?.toString?.() || "";
    let qdoc = byId.get(qid);
    if (!qdoc && embeddedById.has(qid)) {
      const eq = embeddedById.get(qid);
      qdoc = {
        _id: eq._id,
        questionText: eq.questionText,
        options: eq.options,
        correctOption: eq.correctOption,
        explanation: "",
      };
    }
    if (!qdoc) continue;
    const explanation =
      (qdoc.explanation && qdoc.explanation.trim().length > 0)
        ? qdoc.explanation
        : `The correct answer is option ${optionLetter(qdoc.correctOption)}.`;
    result.push({
      questionText: qdoc.questionText,
      options: qdoc.options,
      correctOption: qdoc.correctOption,
      selectedOption: a.selectedOption,
      isCorrect: a.isCorrect,
      explanation,
    });
  }
  return result;
}

module.exports = {
  startSession,
  getSession,
  submitSession,
  getNextQuestion,
  answerQuestion,
  getReview,
};
