const { generateQuiz, queueGeneration, getJob, getPreview } = require("../services/aiQuizService");
const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const Question = require("../models/Question");

async function generate(req, res) {
  try {
    const { topic, difficulty, numberOfQuestions } = req.body || {};
    if (!topic || !difficulty || !numberOfQuestions) return res.status(400).json({ error: "Missing fields" });
    const asyncMode = String(req.query.async || "").toLowerCase() === "true";
    if (asyncMode) {
      const jobId = queueGeneration(topic, difficulty, Number(numberOfQuestions));
      return res.status(202).json({ jobId, status: "queued" });
    }
    const out = await generateQuiz(topic, difficulty, Number(numberOfQuestions));
    return res.json(out);
  } catch (e) {
    if (e.message && e.message.includes("LLM")) return res.status(503).json({ error: e.message });
    if (e.name === "SyntaxError") return res.status(502).json({ error: "Invalid LLM response" });
    return res.status(500).json({ error: e.message || "Server error" });
  }
}

async function job(req, res) {
  const { jobId } = req.params;
  const j = getJob(jobId);
  if (!j) return res.status(404).json({ error: "Job not found" });
  return res.json(j);
}

async function preview(req, res) {
  try {
    const { quizId } = req.params;
    const out = await getPreview(quizId);
    return res.json(out);
  } catch (e) {
    return res.status(404).json({ error: e.message || "Not found" });
  }
}

module.exports = {
  generate,
  job,
  preview,
  publish,
  seedQuiz,
};

async function publish(req, res) {
  try {
    const { quizId } = req.params;
    const { title, startTime, duration } = req.body || {};
    if (!title || !startTime || !duration) return res.status(400).json({ error: "Missing fields" });
    const quiz = await Quiz.findById(quizId);
    if (!quiz) return res.status(404).json({ error: "Quiz not found" });
    if (!quiz.isAIGenerated) return res.status(400).json({ error: "Not an AI quiz" });
    quiz.title = title;
    quiz.startTime = new Date(startTime);
    quiz.duration = Number(duration);
    quiz.status = "PUBLISHED";
    await quiz.save();
    return res.json({ quizId: quiz._id.toString(), status: quiz.status });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Server error" });
  }
}

async function seedQuiz(req, res) {
  const items = [
    {
      question: "Which data structure follows the Last-In, First-Out (LIFO) principle?",
      options: ["Stack", "Queue", "Linked List", "Tree"],
      correctIndex: 0,
      explanation: "A stack uses LIFO, where the most recently added element is removed first.",
      difficulty: "easy",
      tags: ["Stacks"],
    },
    {
      question: "Starting from an empty stack, push 1, then 2, then pop once. Which element is removed?",
      options: ["1", "2", "None", "0"],
      correctIndex: 1,
      explanation: "The last pushed element (2) is removed first in a stack.",
      difficulty: "easy",
      tags: ["Stacks"],
    },
    {
      question: "Which operation removes the top element from a stack?",
      options: ["enqueue", "dequeue", "pop", "peek"],
      correctIndex: 2,
      explanation: "pop removes the top element; peek only inspects it.",
      difficulty: "easy",
      tags: ["Stacks"],
    },
    {
      question: "After pushing 10, then 20, then 30 onto an empty stack, which element is on top?",
      options: ["10", "20", "30", "None"],
      correctIndex: 2,
      explanation: "30 is the last pushed, so it sits at the top.",
      difficulty: "easy",
      tags: ["Stacks"],
    },
    {
      question: "Which is a common real-world application of a stack?",
      options: ["BFS traversal", "Undo feature in editors", "Priority scheduling", "Hash table lookups"],
      correctIndex: 1,
      explanation: "Undo/redo uses stacks to revert to previous states.",
      difficulty: "easy",
      tags: ["Stacks"],
    },
  ];

  try {
    const questionDocs = await Question.insertMany(
      items.map((q) => ({
        questionText: q.question,
        options: q.options,
        correctOption: q.correctIndex,
        points: 10,
        difficulty: q.difficulty,
        explanation: q.explanation,
        tags: q.tags,
        source: "AI",
      }))
    );
    const created = questionDocs.map((d) => d._id);
    const quizDocs = await Quiz.create({
      title: "Draft: Stacks Quiz",
      description: "Seeded AI draft for testing",
      topic: "Stacks",
      startTime: new Date(),
      duration: 30,
      isAIGenerated: true,
      status: "DRAFT",
      questionIds: created,
    });

    return res.json({
      quizId: (Array.isArray(quizDocs) ? quizDocs[0]._id : quizDocs._id).toString(),
      preview: items,
    });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Server error" });
  }
}
