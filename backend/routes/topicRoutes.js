const express = require("express");
const router = express.Router();
const Topic = require("../models/Topic");

router.get("/", async (req, res) => {
  try {
    const topics = await Topic.find().sort({ name: 1 }).lean();
    res.json(topics);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
