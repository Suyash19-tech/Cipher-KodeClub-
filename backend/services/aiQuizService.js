const axios = require("axios");
const mongoose = require("mongoose");
const Question = require("../models/Question");
const Quiz = require("../models/Quiz");

const jobs = new Map();

function buildPrompt(topic, difficulty, numberOfQuestions) {
  return `Generate ${numberOfQuestions} multiple-choice questions about "${topic}" with overall difficulty "${difficulty}". Respond with STRICT JSON array only, no explanations outside JSON.
Each item must be:
{
  "question": "string",
  "options": ["A","B","C","D"],
  "correctIndex": 0,
  "explanation": "string",
  "difficulty": "easy|medium|hard",
  "tags": ["${topic}"]
}`;
}

async function callLLM(topic, difficulty, numberOfQuestions) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("LLM API not configured");
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const payload = {
    model,
    messages: [
      { role: "system", content: "You are a quiz generator that returns strict JSON only." },
      { role: "user", content: buildPrompt(topic, difficulty, numberOfQuestions) },
    ],
    temperature: 0.2,
  };
  const resp = await axios.post("https://api.openai.com/v1/chat/completions", payload, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    timeout: 60000,
  });
  const content = resp.data.choices?.[0]?.message?.content || "";
  let text = content.trim();
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start !== -1 && end !== -1) text = text.slice(start, end + 1);
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) throw new Error("LLM response is not an array");
  return parsed;
}

function validateQuestions(items, expectedCount) {
  if (!Array.isArray(items) || items.length === 0) throw new Error("Empty questions");
  const seen = new Set();
  for (const q of items) {
    if (!q || typeof q !== "object") throw new Error("Invalid item");
    if (typeof q.question !== "string" || q.question.trim().length === 0) throw new Error("Invalid question text");
    if (!Array.isArray(q.options) || q.options.length !== 4) throw new Error("Options must be length 4");
    for (const opt of q.options) {
      if (typeof opt !== "string" || opt.trim().length === 0) throw new Error("Invalid option text");
    }
    if (typeof q.correctIndex !== "number" || q.correctIndex < 0 || q.correctIndex > 3) throw new Error("correctIndex out of range");
    if (q.difficulty && !["easy", "medium", "hard"].includes(q.difficulty)) throw new Error("Invalid difficulty");
    const key = q.question.trim().toLowerCase();
    if (seen.has(key)) throw new Error("Duplicate questions");
    seen.add(key);
  }
  if (items.length !== expectedCount) throw new Error("Count mismatch");
}

async function persist(topic, items) {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const created = [];
    for (const q of items) {
      const doc = await Question.create(
        [
          {
            questionText: q.question,
            options: q.options,
            correctOption: q.correctIndex,
            points: 10,
            difficulty: q.difficulty || "medium",
            explanation: q.explanation || "",
            tags: Array.isArray(q.tags) ? q.tags : [topic],
            source: "AI",
          },
        ],
        { session }
      );
      created.push(doc[0]._id);
    }
    const quiz = await Quiz.create(
      [
        {
          title: `Draft: ${topic} Quiz`,
          description: "AI-generated draft",
          topic,
          startTime: new Date(),
          duration: 30,
          isAIGenerated: true,
          status: "DRAFT",
          questionIds: created,
        },
      ],
      { session }
    );
    await session.commitTransaction();
    session.endSession();
    return { quizId: quiz[0]._id.toString(), questionIds: created };
  } catch (e) {
    await session.abortTransaction();
    session.endSession();
    throw e;
  }
}

async function tryFindDraft(topic, difficulty, numberOfQuestions) {
  const candidates = await Quiz.find({
    isAIGenerated: true,
    status: "DRAFT",
    topic,
  })
    .select("_id questionIds")
    .lean();
  for (const c of candidates) {
    const count = Array.isArray(c.questionIds) ? c.questionIds.length : 0;
    if (count !== Number(numberOfQuestions)) continue;
    const qs = await Question.find({ _id: { $in: c.questionIds } })
      .select("questionText options correctOption explanation difficulty tags")
      .lean();
    if (qs.length !== count) continue;
    const allMatch = qs.every((q) => (q.difficulty || "medium") === difficulty);
    if (allMatch) {
      const preview = qs.map((q) => ({
        question: q.questionText,
        options: q.options,
        correctIndex: q.correctOption,
        explanation: q.explanation || "",
        difficulty: q.difficulty || "medium",
        tags: q.tags || [topic],
      }));
      return { quizId: c._id.toString(), preview };
    }
  }
  return null;
}

async function generateQuiz(topic, difficulty, numberOfQuestions) {
  const cached = await tryFindDraft(topic, difficulty, numberOfQuestions);
  if (cached) return cached;
  const items = await callLLM(topic, difficulty, numberOfQuestions);
  validateQuestions(items, numberOfQuestions);
  const result = await persist(topic, items);
  return { quizId: result.quizId, preview: items };
}

function queueGeneration(topic, difficulty, numberOfQuestions) {
  const jobId = new mongoose.Types.ObjectId().toString();
  jobs.set(jobId, { status: "queued" });
  setImmediate(async () => {
    jobs.set(jobId, { status: "running" });
    try {
      const out = await generateQuiz(topic, difficulty, numberOfQuestions);
      jobs.set(jobId, { status: "succeeded", result: out });
    } catch (err) {
      jobs.set(jobId, { status: "failed", error: err.message });
    }
  });
  return jobId;
}

function getJob(jobId) {
  return jobs.get(jobId) || null;
}

async function getPreview(quizId) {
  const quiz = await Quiz.findById(quizId).populate("questionIds").lean();
  if (!quiz) throw new Error("Quiz not found");
  const questions = (quiz.questionIds || []).map((q) => ({
    question: q.questionText,
    options: q.options,
    correctIndex: q.correctOption,
    explanation: q.explanation || "",
    difficulty: q.difficulty || "medium",
    tags: q.tags || [],
  }));
  return { quizId: quiz._id.toString(), questions };
}

module.exports = {
  generateQuiz,
  queueGeneration,
  getJob,
  getPreview,
};
