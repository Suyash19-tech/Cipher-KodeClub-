const express = require("express");
const router = express.Router();
const Problem = require("../models/Problem");
const User = require("../models/User");

// 1. GET ALL PROBLEMS
router.get("/", async (req, res) => {
    try {
        const problems = await Problem.find();
        res.json(problems);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. GET SINGLE PROBLEM BY ID
router.get("/:id", async (req, res) => {
    try {
        const problem = await Problem.findById(req.params.id);
        if (!problem) return res.status(404).json({ message: "Problem not found" });
        res.json(problem);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ==================================================
// 🔥 3. ADD NEW PROBLEM (This is what was missing!)
// ==================================================
router.post("/add", async (req, res) => {
    const {
        title,
        description,
        difficulty,
        exampleTestCases,
        hiddenTestCases,
        tags,
        hints,
        editorial
    } = req.body;

    try {
        const newProblem = new Problem({
            title,
            description,
            difficulty,
            exampleTestCases,
            hiddenTestCases,
            editorial: editorial || "",
            tags: tags || [],
            hints: hints || []
        });

        const savedProblem = await newProblem.save();
        res.status(201).json(savedProblem);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.put("/:id/like", async (req, res) => {
    try {
        const { userId } = req.body;
        const problem = await Problem.findById(req.params.id);
        if (!problem) return res.status(404).json({ message: "Problem not found" });
        if (!userId) return res.status(400).json({ message: "userId required" });

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const hasLiked = user.likedProblems.some(p => p.toString() === req.params.id);
        if (hasLiked) {
            user.likedProblems = user.likedProblems.filter(p => p.toString() !== req.params.id);
            problem.likes = Math.max(0, (problem.likes || 0) - 1);
        } else {
            user.likedProblems.push(problem._id);
            problem.likes = (problem.likes || 0) + 1;
        }
        await user.save();
        await problem.save();
        res.json({ likes: problem.likes, liked: !hasLiked });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.put("/:id/star", async (req, res) => {
    try {
        const { userId } = req.body;
        const problem = await Problem.findById(req.params.id);
        if (!problem) return res.status(404).json({ message: "Problem not found" });
        if (!userId) return res.status(400).json({ message: "userId required" });

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const hasStarred = user.favorites.some(p => p.toString() === req.params.id);
        if (hasStarred) {
            user.favorites = user.favorites.filter(p => p.toString() !== req.params.id);
        } else {
            user.favorites.push(problem._id);
        }
        await user.save();
        res.json({ starred: !hasStarred });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.put("/:id/dislike", async (req, res) => {
    try {
        const { userId } = req.body;
        const problem = await Problem.findById(req.params.id);
        if (!problem) return res.status(404).json({ message: "Problem not found" });
        if (!userId) return res.status(400).json({ message: "userId required" });

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const hasLiked = user.likedProblems.some(p => p.toString() === req.params.id);
        if (hasLiked) {
            user.likedProblems = user.likedProblems.filter(p => p.toString() !== req.params.id);
            problem.likes = Math.max(0, (problem.likes || 0) - 1);
            problem.dislikes = (problem.dislikes || 0) + 1;
        } else {
            problem.dislikes = Math.max(0, (problem.dislikes || 0) + 1);
        }

        await user.save();
        await problem.save();
        res.json({ dislikes: problem.dislikes });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.get("/:id/share", async (req, res) => {
    try {
        const problem = await Problem.findById(req.params.id);
        if (!problem) return res.status(404).json({ message: "Problem not found" });
        const url = `${process.env.FRONTEND_URL || "http://localhost:5173"}/problem/${problem._id}`;
        res.json({ url });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
