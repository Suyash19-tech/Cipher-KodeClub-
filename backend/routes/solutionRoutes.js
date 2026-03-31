const express = require("express");
const router = express.Router();
const Solution = require("../models/Solution");

// 1. GET ALL SOLUTIONS FOR A PROBLEM
router.get("/:problemId", async (req, res) => {
    try {
        const sort = req.query.sort === "upvotes" ? { votes: -1 } : { createdAt: -1 };
        const solutions = await Solution.find({ problemId: req.params.problemId }).sort(sort);
        res.json(solutions);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. POST A NEW SOLUTION
router.post("/add", async (req, res) => {
    const { problemId, title, code, language, username, intuition } = req.body;

    try {
        const newSolution = new Solution({
            problemId,
            title,
            code,
            language,
            intuition: intuition || "",
            username: username || "User"
        });

        const savedSolution = await newSolution.save();
        res.status(201).json(savedSolution);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 3. LIKE/UNLIKE A SOLUTION
router.put("/:id/like", async (req, res) => {
    try {
        const { userId } = req.body;
        if (!userId) return res.status(400).json({ message: "userId required" });
        const solution = await Solution.findById(req.params.id);
        if (!solution) return res.status(404).json({ message: "Solution not found" });
        const hasLiked = (solution.likedBy || []).some(u => u.toString() === userId);
        if (hasLiked) {
            solution.likedBy = solution.likedBy.filter(u => u.toString() !== userId);
            solution.votes = Math.max(0, (solution.votes || 0) - 1);
        } else {
            solution.likedBy = solution.likedBy || [];
            solution.likedBy.push(userId);
            solution.votes = (solution.votes || 0) + 1;
        }
        await solution.save();
        res.json({ votes: solution.votes, liked: !hasLiked });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
