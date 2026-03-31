const mongoose = require("mongoose");

const quizSubmissionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true, index: true },
    score: { type: Number, required: true },
    correctAnswers: { type: Number, required: true },
    timeTaken: { type: Number, required: true },
    remainingSeconds: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
  }
);

quizSubmissionSchema.index({ quizId: 1, score: -1, timeTaken: 1 });

module.exports = mongoose.model("QuizSubmission", quizSubmissionSchema);
