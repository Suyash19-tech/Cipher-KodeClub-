const express = require("express");
const router = express.Router();
const User = require("../models/User");
const { fetchLeetCode, fetchCodeforces } = require("../utils/fetchStats");

// 1. GET LEADERBOARD
router.get("/leaderboard", async (req, res) => {
    try {
        const users = await User.find().select("username avatar rating totalSolved badges").sort({ rating: -1 }).limit(50);
        res.json(users);
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// 2. GET USER PROFILE
router.get("/:username", async (req, res) => {
    try {
        const user = await User.findOne({ username: req.params.username }).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json(user);
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// 3. UPDATE PROFILE (Merged & Fixed)
router.put("/profile/update", async (req, res) => {
    const { userId, bio, github, linkedin, website, leetcodeHandle, codeforcesHandle } = req.body;

    console.log(`🔄 Updating Profile for: ${userId}`); // Debug Log

    try {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        // Update Basic Info
        if (bio !== undefined) user.bio = bio;
        if (!user.socials) user.socials = {}; // Safety check
        if (github !== undefined) user.socials.github = github;
        if (linkedin !== undefined) user.socials.linkedin = linkedin;
        if (website !== undefined) user.socials.website = website;

        // Update Handles & Fetch Stats
        if (!user.handles) user.handles = { leetcode: "", codeforces: "" };
        if (!user.platformStats) user.platformStats = {};

        let statsUpdated = false;

        // FETCH LEETCODE (Runs if handle is provided)
        if (leetcodeHandle) {
            console.log(`🔎 Fetching LeetCode for: ${leetcodeHandle}...`);
            user.handles.leetcode = leetcodeHandle;

            const lcStats = await fetchLeetCode(leetcodeHandle);
            if (lcStats) {
                console.log("✅ LeetCode Data Found:", lcStats);
                user.platformStats.leetcode = lcStats;
                statsUpdated = true;
            } else {
                console.log("❌ LeetCode Fetch Failed or returned null");
            }
        }

        // FETCH CODEFORCES (Runs if handle is provided)
        if (codeforcesHandle) {
            console.log(`🔎 Fetching Codeforces for: ${codeforcesHandle}...`);
            user.handles.codeforces = codeforcesHandle;

            const cfStats = await fetchCodeforces(codeforcesHandle);
            if (cfStats) {
                console.log("✅ Codeforces Data Found:", cfStats);
                user.platformStats.codeforces = cfStats;
                statsUpdated = true;
            } else {
                console.log("❌ Codeforces Fetch Failed or returned null");
            }
        }

        // Mark as modified to ensure nested objects save
        user.markModified('platformStats');
        await user.save();

        console.log("💾 User Saved Successfully");
        res.json({ message: "Profile Updated", user, statsUpdated });

    } catch (err) {
        console.error("🔥 Update Error:", err);
        res.status(500).json({ message: err.message });
    }
});

// 4. SUBMIT SOLUTION (Update Heatmap)
router.post("/submit", async (req, res) => {
    const { userId, problemId, difficulty } = req.body;
    try {
        const user = await User.findById(userId);

        // Always add to submission history
        user.submissionHistory.push(new Date());

        // Only update stats if it's a NEW problem
        if (!user.solvedProblems.includes(problemId)) {
            user.solvedProblems.push(problemId);
            user.totalSolved += 1;
            if (difficulty === "Easy") user.easySolved += 1;
            if (difficulty === "Medium") user.mediumSolved += 1;
            if (difficulty === "Hard") user.hardSolved += 1;
        }

        await user.save();
        res.json({ message: "Submission Recorded", user });
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// 5. FOLLOW / UNFOLLOW USER
router.put("/:id/follow", async (req, res) => {
    const { currentUserId } = req.body;
    if (req.params.id === currentUserId) return res.status(403).json("Action forbidden");

    try {
        const userToFollow = await User.findById(req.params.id);
        const currentUser = await User.findById(currentUserId);

        if (!userToFollow.followers.includes(currentUserId)) {
            await userToFollow.updateOne({ $push: { followers: currentUserId } });
            await currentUser.updateOne({ $push: { following: req.params.id } });
            res.status(200).json("User followed!");
        } else {
            await userToFollow.updateOne({ $pull: { followers: currentUserId } });
            await currentUser.updateOne({ $pull: { following: req.params.id } });
            res.status(200).json("User unfollowed!");
        }
    } catch (err) { res.status(500).json(err); }
});

router.get("/leaderboard/global", async (req, res) => {
    try {
        // Fetch users with necessary fields
        const users = await User.find().select("username avatar rating platformStats handles");

        // Calculate Scores
        const rankedUsers = users.map(user => {
            const kcPoints = user.rating || 0;
            const cfPoints = user.platformStats?.codeforces?.rating || 0;
            const lcPoints = (user.platformStats?.leetcode?.solved || 0) * 5; // 5 points per problem

            const totalScore = kcPoints + cfPoints + lcPoints;

            return {
                _id: user._id,
                username: user.username,
                avatar: user.avatar,
                handles: user.handles,
                scores: {
                    kodeclub: kcPoints,
                    codeforces: cfPoints,
                    leetcode: lcPoints
                },
                totalScore
            };
        });

        // Sort by Total Score (Highest first)
        rankedUsers.sort((a, b) => b.totalScore - a.totalScore);

        // Send Top 50
        res.json(rankedUsers.slice(0, 50));
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
