const express = require("express");
const router = express.Router();
const DailyProblem = require("../models/DailyProblem");
const Problem = require("../models/Problem");

// 1. ADMIN: Schedule a Problem for a Date
router.post("/schedule", async (req, res) => {
    const { date, problemId } = req.body; // e.g., { date: "2024-03-01", problemId: "65b..." }

    try {
        const scheduled = await DailyProblem.findOneAndUpdate(
            { date },
            { problem: problemId, isPublished: true }, // Auto-publish for simplicity, or use Cron
            { upsert: true, new: true }
        );
        res.json({ message: "DPP Scheduled Successfully", scheduled });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. USER: Get Today's DPP


router.get("/today", async (req, res) => {
    try {
        // 1. Get User's Local Date String (e.g. "2024-02-06")
        // We trick it by using India Standard Time offset if needed, 
        // OR simpler: just match the string stored in DB.

        // This generates "YYYY-MM-DD" based on server's current time
        const today = new Date().toISOString().split("T")[0];

        console.log("📅 User Asking for DPP Date:", today); // <--- DEBUG LOG

        // 2. Find Exact Match
        const dpp = await DailyProblem.findOne({ date: today }).populate("problem");

        if (!dpp) {
            console.log("❌ No DPP found for:", today);
            return res.status(404).json({ message: "No DPP today" });
        }

        console.log("✅ DPP Found:", dpp.problem.title);

        // 3. Hide Test Cases (Security)
        dpp.problem.testCases = [];

        res.json(dpp);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 3. ADMIN: Get Upcoming Schedule
router.get("/schedule", async (req, res) => {
    try {
        const schedule = await DailyProblem.find().populate("problem").sort({ date: 1 });
        res.json(schedule);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;