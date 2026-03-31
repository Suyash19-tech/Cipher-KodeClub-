const express = require("express");
const router = express.Router();
const Question = require("../models/Question");
const Topic = require("../models/Topic");

router.get("/by-topic", async (req, res) => {
  try {
    const topicId = req.query.topicId || "";
    const difficulty = req.query.difficulty || "";
    const lim = Number(req.query.limit) || 10;
    const size = Math.max(1, Math.min(200, lim));
    const strict = String(req.query.strict || "false").toLowerCase() === "true";
    const match = {};
    if (topicId) {
      let tagValue = topicId;
      if (/^[a-fA-F0-9]{24}$/.test(topicId)) {
        try {
          const t = await Topic.findById(topicId).select("name").lean();
          if (t && t.name) tagValue = t.name;
        } catch (_) {}
      }
      match.tags = tagValue;
    }
    if (difficulty) match.difficulty = difficulty;
    if (strict) {
      const available = await Question.countDocuments(match);
      if (available < size) {
        return res.status(400).json({ error: `Not enough questions for difficulty: ${difficulty || "any"}` });
      }
    }
    const docs = await Question.aggregate([{ $match: match }, { $sample: { size } }]);
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
