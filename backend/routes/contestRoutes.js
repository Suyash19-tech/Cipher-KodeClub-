const express = require("express");
const router = express.Router();
const Contest = require("../models/Contest");

// 1. GET ALL CONTESTS (For the Contest Page)
router.get("/", async (req, res) => {
    try {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        // Fetch contests that ended AFTER one week ago (or haven't started yet)
        const contests = await Contest.find({
            endTime: { $gte: oneWeekAgo }
        }).sort({ startTime: 1 });

        res.json(contests);
    } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete("/:id", async (req, res) => {
    try {
        const contest = await Contest.findById(req.params.id);
        if (!contest) return res.status(404).json({ message: "Contest not found" });

        await contest.deleteOne();
        res.json({ message: "Contest deleted successfully" });
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// 2. CREATE A CONTEST (Admin Only)
router.post("/", async (req, res) => {
    const { title, description, startTime, durationMinutes, problemIds } = req.body;

    try {
        // Calculate End Time automatically
        const start = new Date(startTime);
        const end = new Date(start.getTime() + durationMinutes * 60000);

        const contest = await Contest.create({
            title,
            description,
            startTime: start,
            endTime: end,
            problems: problemIds // Array of Problem IDs from your DB
        });

        res.status(201).json(contest);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.get("/:id/participants", async (req, res) => {
    try {
        const contest = await Contest.findById(req.params.id).populate("participants", "username email rating");
        res.json(contest.participants);
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// 3. REGISTER FOR CONTEST
router.post("/:id/register", async (req, res) => {
    const { userId } = req.body;
    try {
        const contest = await Contest.findById(req.params.id);
        if (!contest) return res.status(404).json({ message: "Contest not found" });

        if (contest.participants.includes(userId)) {
            return res.status(400).json({ message: "Already registered" });
        }

        contest.participants.push(userId);
        await contest.save();

        res.json({ message: "Registered successfully!", totalParticipants: contest.participants.length });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.get("/:id", async (req, res) => {
    try {
        // .populate("problems") converts the weird IDs into real Problem Objects (Title, Slug, Difficulty)
        const contest = await Contest.findById(req.params.id).populate("problems");

        if (!contest) return res.status(404).json({ message: "Contest not found" });
        res.json(contest);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


module.exports = router;