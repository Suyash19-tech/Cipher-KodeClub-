const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    selectedOption: { type: Number, required: true },
    isCorrect: { type: Boolean, required: true },
  },
  { _id: false }
);

const quizSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true, index: true },
    currentQuestionIndex: { type: Number, default: 0 },
    correctStreak: { type: Number, default: 0 },
    wrongStreak: { type: Number, default: 0 },
    answers: [answerSchema],
    servedQuestionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
    startedAt: { type: Date, default: Date.now },
    completed: { type: Boolean, default: false },
    timeTaken: { type: Number, default: 0 },
  },
  { timestamps: true }
);

quizSessionSchema.index({ userId: 1, quizId: 1 });

module.exports = mongoose.model("QuizSession", quizSessionSchema);
