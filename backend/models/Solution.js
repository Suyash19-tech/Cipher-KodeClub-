const mongoose = require("mongoose");

const solutionSchema = new mongoose.Schema({
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true },
    title: { type: String, required: true },
    code: { type: String, required: true },
    language: { type: String, required: true },
    intuition: { type: String, default: "" },
    username: { type: String, default: "Anonymous" },
    votes: { type: Number, default: 0 },
    likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Solution", solutionSchema);
