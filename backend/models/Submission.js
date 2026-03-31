const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem" },
    code: { type: String, required: true },
    language: { type: String, required: true },
    status: { type: String, required: true },
    result: { type: String, default: "" },
    runtime: { type: String, default: "0ms" },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Submission", submissionSchema);
