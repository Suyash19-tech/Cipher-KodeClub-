const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
    text: { type: String, required: true },
    author: { username: String, avatar: String },
    createdAt: { type: Date, default: Date.now }
});

const discussionSchema = new mongoose.Schema({
    title: { type: String, required: true },
    content: { type: String, required: true }, // We will treat this as Markdown later
    author: { username: String, avatar: String, rating: Number }, // Added Rating
    tags: [{ type: String }],
    upvotes: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    comments: [commentSchema], // <--- NEW: Store comments here
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Discussion", discussionSchema);