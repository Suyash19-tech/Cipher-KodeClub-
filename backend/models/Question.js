const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    questionText: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctOption: { type: Number, required: true },
    points: { type: Number, default: 10 },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    explanation: { type: String },
    tags: [{ type: String }],
    source: { type: String, enum: ["ADMIN", "AI"], default: "ADMIN" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Question", questionSchema);
