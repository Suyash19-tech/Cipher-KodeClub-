const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    avatar: { type: String },

    // Professional Details
    bio: { type: String, default: "" },
    socials: {
        github: { type: String, default: "" },
        linkedin: { type: String, default: "" },
        website: { type: String, default: "" }
    },

    // Stats
    rating: { type: Number, default: 1200 },
    totalSolved: { type: Number, default: 0 },
    easySolved: { type: Number, default: 0 },
    mediumSolved: { type: Number, default: 0 },
    hardSolved: { type: Number, default: 0 },

    // For the Heatmap (Stores dates of submissions)
    submissionHistory: [{ type: Date }],
    heatmap: [{
        date: { type: String },
        count: { type: Number, default: 0 }
    }],

    // Gamification
    badges: [{ type: String }],
    solvedProblems: [{ type: mongoose.Schema.Types.ObjectId, ref: "Problem" }],
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Problem" }],
    likedProblems: [{ type: mongoose.Schema.Types.ObjectId, ref: "Problem" }],

    // Social Graph
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    isAdmin: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },

    handles: {
        leetcode: { type: String, default: "" },
        codeforces: { type: String, default: "" },
    },

    // Fetched Data (What we grab from APIs)
    platformStats: {
        leetcode: {
            solved: { type: Number, default: 0 },
            easy: { type: Number, default: 0 },
            medium: { type: Number, default: 0 },
            hard: { type: Number, default: 0 },
            ranking: { type: Number, default: 0 },
        },
        codeforces: {
            rating: { type: Number, default: 0 },
            rank: { type: String, default: "Newbie" },
            solved: { type: Number, default: 0 },
        }
    },
});

module.exports = mongoose.model("User", userSchema);
