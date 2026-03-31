const express = require("express");
const router = express.Router();
const Question = require("../models/Question");
const Topic = require("../models/Topic");

const DIFF = new Set(["easy", "medium", "hard"]);

async function ensureTopics(topics = []) {
  const names = (topics || []).filter(Boolean).map((t) => String(t).trim()).filter(Boolean);
  if (names.length === 0) return [];
  const existing = await Topic.find({ name: { $in: names } }).select("name").lean();
  const have = new Set(existing.map((t) => t.name));
  const toCreate = names.filter((n) => !have.has(n)).map((name) => ({ name }));
  if (toCreate.length > 0) await Topic.insertMany(toCreate, { ordered: false }).catch(() => { });
  const all = await Topic.find({ name: { $in: names } }).select("name").lean();
  return all.map((t) => t.name);
}

function validatePayload(item) {
  if (!item || typeof item !== "object") throw new Error("Invalid item");
  const question = item.question || item.questionText;
  const options = item.options;
  const correctIndex = item.correctIndex ?? item.correctOption;
  const difficulty = item.difficulty;
  const topics = item.topics || item.tags || [];
  if (!question || typeof question !== "string") throw new Error("Question text required");
  if (!Array.isArray(options) || options.length !== 4) throw new Error("Exactly 4 options required");
  if (typeof correctIndex !== "number" || correctIndex < 0 || correctIndex > 3) throw new Error("correctIndex must be 0..3");
  if (!DIFF.has(difficulty)) throw new Error("Invalid difficulty");
  return { question, options, correctIndex, difficulty, topics, explanation: item.explanation || "" };
}

router.post("/add-question", async (req, res) => {
  try {
    const { question, options, correctIndex, difficulty, topics, explanation } = validatePayload(req.body);
    const topicNames = await ensureTopics(topics);
    const doc = await Question.create({
      questionText: question,
      options,
      correctOption: correctIndex,
      points: 10,
      difficulty,
      explanation,
      tags: topicNames,
      source: "ADMIN",
    });
    res.status(201).json({ id: doc._id });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.post("/bulk-questions", async (req, res) => {
  try {
    if (!Array.isArray(req.body)) return res.status(400).json({ message: "Array expected" });
    const items = req.body.map(validatePayload);
    const topicSet = new Set(items.flatMap((x) => x.topics || []));
    const topicNames = await ensureTopics(Array.from(topicSet));
    const tagSet = new Set(topicNames);
    const docs = items.map((x) => ({
      questionText: x.question,
      options: x.options,
      correctOption: x.correctIndex,
      points: 10,
      difficulty: x.difficulty,
      explanation: x.explanation || "",
      tags: x.topics.filter((t) => tagSet.has(t)),
      source: "ADMIN",
    }));
    const created = await Question.insertMany(docs, { ordered: false });
    res.status(201).json({ count: created.length, ids: created.map((d) => d._id) });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.get("/debug-topic/:topicName", async (req, res) => {
  try {
    const name = String(req.params.topicName || "").trim();
    if (!name) return res.status(400).json({ message: "topicName required" });
    if (name.toLowerCase() === "all") {
      const overall = await Question.aggregate([
        { $unwind: { path: "$tags", preserveNullAndEmptyArrays: false } },
        {
          $group: {
            _id: { topic: "$tags", difficulty: "$difficulty" },
            count: { $sum: 1 },
          },
        },
      ]);
      const total = await Question.countDocuments();
      const perTopicMap = new Map();
      const diffCount = { easy: 0, medium: 0, hard: 0 };
      for (const r of overall) {
        const t = r._id.topic;
        const d = r._id.difficulty;
        perTopicMap.set(t, (perTopicMap.get(t) || 0) + r.count);
        if (d && diffCount[d] != null) diffCount[d] += r.count;
      }
      const perTopic = Array.from(perTopicMap.entries()).map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count);
      return res.json({
        total,
        ...diffCount,
        perTopic,
        totalQuestions: total,
        easyCount: diffCount.easy,
        mediumCount: diffCount.medium,
        hardCount: diffCount.hard,
      });
    }
    const match = { tags: name };
    const byDiff = await Question.aggregate([
      { $match: match },
      { $group: { _id: "$difficulty", count: { $sum: 1 } } },
    ]);
    const total = await Question.countDocuments(match);
    const diffCount = { easy: 0, medium: 0, hard: 0 };
    byDiff.forEach((r) => {
      if (r._id && diffCount[r._id] != null) diffCount[r._id] = r.count;
    });
    res.json({
      topic: name,
      total,
      ...diffCount,
      totalQuestions: total,
      easyCount: diffCount.easy,
      mediumCount: diffCount.medium,
      hardCount: diffCount.hard,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
