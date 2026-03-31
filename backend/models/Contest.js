const mongoose = require("mongoose");

const contestSchema = new mongoose.Schema({
    title: { type: String, required: true }, // e.g., "Weekly Contest 12"
    description: { type: String },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },

    // The problems inside this contest (Linked to your Problem DB)
    problems: [{ type: mongoose.Schema.Types.ObjectId, ref: "Problem" }],

    // Who has registered?
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    status: { type: String, default: "Upcoming" } // Upcoming, Live, Ended
});

module.exports = mongoose.model("Contest", contestSchema);