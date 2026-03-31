const quizSessionService = require("../services/quizSessionService");

async function start(req, res) {
  try {
    const { quizId } = req.params;
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: "userId required" });
    const sessionId = await quizSessionService.startSession(userId, quizId);
    res.status(201).json({ sessionId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function get(req, res) {
  try {
    const { quizId, sessionId } = req.params;
    const session = await quizSessionService.getSession(quizId, sessionId);
    res.json(session);
  } catch (err) {
    res.status(404).json({ message: err.message });
  }
}

async function submit(req, res) {
  try {
    const { quizId } = req.params;
    const { sessionId, answers, remainingSeconds } = req.body;
    if (!sessionId) return res.status(400).json({ message: "sessionId required" });
    const result = await quizSessionService.submitSession({ quizId, sessionId, answers, remainingSeconds });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function nextQuestion(req, res) {
  try {
    const { quizId, sessionId } = req.params;
    const q = await quizSessionService.getNextQuestion(quizId, sessionId);
    res.json(q);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function answer(req, res) {
  try {
    const { quizId } = req.params;
    const { sessionId, questionId, selectedOption } = req.body || {};
    if (!sessionId || !questionId || typeof selectedOption !== "number") return res.status(400).json({ message: "missing fields" });
    const result = await quizSessionService.answerQuestion({ quizId, sessionId, questionId, selectedOption });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function review(req, res) {
  try {
    const { quizId, sessionId } = req.params;
    const data = await quizSessionService.getReview(quizId, sessionId);
    res.json(data);
  } catch (err) {
    if (String(err.message).toLowerCase().includes("not completed")) {
      return res.status(400).json({ message: "Session not completed" });
    }
    res.status(500).json({ message: err.message });
  }
}

module.exports = {
  start,
  get,
  submit,
  nextQuestion,
  answer,
  review,
};
