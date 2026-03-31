const mongoose = require("mongoose");

const dailyProblemSchema = new mongoose.Schema({
    date: { type: String, required: true, unique: true }, // Format: "YYYY-MM-DD"
    problem: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true },
    isPublished: { type: Boolean, default: false } // Controls visibility
});

module.exports = mongoose.model("DailyProblem", dailyProblemSchema);