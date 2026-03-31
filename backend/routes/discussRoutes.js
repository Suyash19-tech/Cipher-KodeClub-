const express = require("express");
const router = express.Router();
const Discussion = require("../models/Discussion");

// 1. GET ALL DISCUSSIONS
router.get("/", async (req, res) => {
    try {
        const posts = await Discussion.find().sort({ createdAt: -1 }); // Newest first
        res.json(posts);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. CREATE A NEW POST
router.post("/", async (req, res) => {
    const { title, content, author, tags } = req.body;
    try {
        const newPost = await Discussion.create({
            title, content, author, tags, upvotes: 0, views: 0
        });
        res.status(201).json(newPost);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 3. UPVOTE A POST
router.put("/:id/upvote", async (req, res) => {
    try {
        const post = await Discussion.findById(req.params.id);
        post.upvotes += 1; // Increment upvote
        await post.save();
        res.json(post);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.post("/:id/comment", async (req, res) => {
    const { text, author } = req.body;
    try {
        const post = await Discussion.findById(req.params.id);
        post.comments.push({ text, author });
        await post.save();
        res.json(post); // Return the full updated post
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;