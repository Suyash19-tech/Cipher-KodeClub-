const mongoose = require("mongoose");

const quizSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    topic: { type: String },
    startTime: { type: Date, required: true },
    duration: { type: Number, required: true },
    isAIGenerated: { type: Boolean, default: false },
    status: { type: String, enum: ["DRAFT", "PUBLISHED"], default: "DRAFT" },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],

    questions: [{
        questionText: String,
        options: [String],
        correctOption: Number,
        points: { type: Number, default: 10 }
    }],

    participants: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        score: { type: Number, default: 0 },
        submittedAt: Date
    }]
});

module.exports = mongoose.model("Quiz", quizSchema);
