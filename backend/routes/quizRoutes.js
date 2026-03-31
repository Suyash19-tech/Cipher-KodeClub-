const express = require("express");
const router = express.Router();
const Quiz = require("../models/Quiz");
const QuizSubmission = require("../models/QuizSubmission");
const QuizSession = require("../models/QuizSession");
const quizSessionController = require("../controllers/quizSessionController");

// 1. GET ALL QUIZZES (For the Arena Page)
router.get("/", async (req, res) => {
    try {
        const now = new Date();
        const quizzes = await Quiz.aggregate([
            { $match: { status: "PUBLISHED" } },
            {
                $addFields: {
                    endTime: { $add: ["$startTime", { $multiply: ["$duration", 60000] }] },
                }
            },
            {
                $addFields: {
                    statusComputed: {
                        $switch: {
                            branches: [
                                { case: { $and: [{ $lte: ["$startTime", now] }, { $gte: ["$endTime", now] }] }, then: "ACTIVE" },
                                { case: { $gt: ["$startTime", now] }, then: "UPCOMING" },
                            ],
                            default: "COMPLETED"
                        }
                    }
                }
            },
            {
                $addFields: {
                    statusPriority: {
                        $switch: {
                            branches: [
                                { case: { $eq: ["$statusComputed", "ACTIVE"] }, then: 0 },
                                { case: { $eq: ["$statusComputed", "UPCOMING"] }, then: 1 },
                            ],
                            default: 2
                        }
                    }
                }
            },
            { $sort: { statusPriority: 1, startTime: -1 } },
            { $limit: 10 },
            { $project: { "questions.correctOption": 0, endTime: 0 } }
        ]);
        res.json(quizzes);
    } catch (err) { res.status(500).json({ message: err.message }); }
});
// 2. CREATE QUIZ (Admin)
router.post("/", async (req, res) => {
    try {
        const payload = { ...req.body };
        if (payload.isAIGenerated !== true && !payload.status) {
            payload.status = "PUBLISHED";
        }
        const quiz = await Quiz.create(payload);
        try {
            const count = Array.isArray(quiz.questionIds) ? quiz.questionIds.length : 0;
            console.log(`Created quiz with ${count} questions`);
        } catch (_) { }
        res.status(201).json(quiz);
    } catch (err) { res.status(400).json({ message: err.message }); }
});

// 3. GET SINGLE QUIZ (To take the test)
router.get("/:id", async (req, res) => {
    try {
        // Always populate referenced questions for consistent client shape
        const quiz = await Quiz.findById(req.params.id).populate("questionIds");
        if (!quiz) return res.status(404).json({ message: "Quiz not found" });

        // HIDE ANSWERS if the quiz is still active!
        // We only send the question text and options.
        const now = new Date();
        const endTime = new Date(new Date(quiz.startTime).getTime() + quiz.duration * 60000);

        const out = quiz.toObject();
        // Build 'questions' array from either embedded or populated questionIds
        let qs = Array.isArray(out.questions) && out.questions.length > 0 ? out.questions : [];
        if (qs.length === 0 && Array.isArray(out.questionIds) && out.questionIds.length > 0) {
            qs = out.questionIds.map(q => ({
                questionText: q.questionText,
                options: q.options,
                correctOption: q.correctOption,
                points: q.points || 10,
                _id: q._id,
            }));
            out.questions = qs;
        }

        if (now < endTime) {
            // Remove answers while quiz is active
            if (Array.isArray(out.questions)) {
                out.questions = out.questions.map(q => {
                    const { correctOption, ...rest } = q;
                    return rest;
                });
            }
        }
        res.json(out);
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// 4. SUBMIT QUIZ & CALCULATE SCORE
router.post("/:id/submit", async (req, res) => {
    // Adaptive flow: if a sessionId is provided, delegate to session-based submit
    if (req.body && req.body.sessionId) {
        req.params.quizId = req.params.id;
        return quizSessionController.submit(req, res);
    }
    const { userId, answers, remainingSeconds } = req.body; // answers = [0, 2, 1, 3...] (User's selected option indices)

    try {
        // Populate referenced questions to ensure we always have correctOption/points
        const quiz = await Quiz.findById(req.params.id).populate("questionIds");
        if (!quiz) return res.status(404).json({ message: "Quiz not found" });

        // Build a normalized questions array from either embedded 'questions' or populated 'questionIds'
        let normalizedQuestions = Array.isArray(quiz.questions) && quiz.questions.length > 0
            ? quiz.questions.map(q => ({
                correctOption: q.correctOption,
                points: typeof q.points === "number" ? q.points : 10,
            }))
            : [];

        if (normalizedQuestions.length === 0 && Array.isArray(quiz.questionIds) && quiz.questionIds.length > 0) {
            normalizedQuestions = quiz.questionIds.map(q => ({
                correctOption: q.correctOption,
                points: typeof q.points === "number" ? q.points : 10,
            }));
        }

        const totalQuestions = normalizedQuestions.length;
        const totalPoints = normalizedQuestions.reduce((sum, q) => sum + (typeof q.points === "number" ? q.points : 10), 0);

        let score = 0;
        let correctAnswers = 0;

        // Calculate score defensively against length mismatches or unanswered (-1) entries
        const limit = Math.min(Array.isArray(answers) ? answers.length : 0, totalQuestions);
        for (let i = 0; i < limit; i++) {
            const q = normalizedQuestions[i];
            const a = answers[i];
            if (typeof a === "number" && a >= 0 && a === q.correctOption) {
                score += q.points;
                correctAnswers += 1;
            }
        }

        // Save to Leaderboard
        // Check if user already took it
        const existingEntry = quiz.participants.find(p => p.user.toString() === userId);
        if (!existingEntry) {
            quiz.participants.push({ user: userId, score, submittedAt: new Date() });
            await quiz.save();
        }

        // Store a normalized submission record for consistent result queries
        let timeTaken = 0;
        let remaining = 0;
        if (typeof remainingSeconds === "number" && !Number.isNaN(remainingSeconds)) {
            remaining = Math.max(0, remainingSeconds);
            if (typeof quiz.duration === "number") {
                const total = quiz.duration * 60;
                timeTaken = Math.max(0, total - remaining);
            }
        }
        try {
            await QuizSubmission.create({
                userId,
                quizId: req.params.id,
                score,
                correctAnswers,
                timeTaken,
                remainingSeconds: remaining
            });
        } catch (_) { }

        res.json({ score, totalPoints, correctAnswers, totalQuestions, timeTaken, remainingSeconds: remaining });
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// 5. GET QUIZ LEADERBOARD
router.get("/:id/leaderboard", async (req, res) => {
    try {
        const quizId = req.params.id;
        const subs = await QuizSubmission.find({ quizId })
            .populate("userId", "username avatar")
            .sort({ score: -1, timeTaken: 1 })
            .lean();
        const out = subs.map(s => ({
            username: s.userId?.username || "Anonymous",
            avatar: s.userId?.avatar || null,
            score: s.score || 0,
            timeTaken: typeof s.timeTaken === "number" ? s.timeTaken : null
        }));
        res.json(out);
    } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete("/:id", async (req, res) => {
    try {
        await Quiz.findByIdAndDelete(req.params.id);
        res.json({ message: "Quiz deleted" });
    } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post("/:quizId/start", quizSessionController.start);
router.get("/:quizId/session/:sessionId", quizSessionController.get);
router.post("/:quizId/submit", quizSessionController.submit);
router.get("/:quizId/next-question/:sessionId", quizSessionController.nextQuestion);
router.post("/:quizId/answer", quizSessionController.answer);
router.get("/:quizId/review/:sessionId", quizSessionController.review);

// 6. CHECK IF USER HAS SUBMISSION FOR QUIZ
router.get("/submission/:quizId/:userId", async (req, res) => {
    try {
        const { quizId, userId } = req.params;
        // Prefer explicit submissions (adaptive and normalized classic)
        let submission = await QuizSubmission.findOne({ quizId, userId }).sort({ createdAt: -1 }).lean();
        let session = await QuizSession.findOne({ quizId, userId, completed: true }).sort({ updatedAt: -1 }).lean();
        if (submission) {
            let totalQuestions = null;
            if (session && Array.isArray(session.answers)) {
                totalQuestions = session.answers.length;
            } else {
                const qdoc = await Quiz.findById(quizId).select("questions questionIds").populate("questionIds").lean();
                if (qdoc) {
                    const embedded = Array.isArray(qdoc.questions) ? qdoc.questions.length : 0;
                    const referenced = Array.isArray(qdoc.questionIds) ? qdoc.questionIds.length : 0;
                    totalQuestions = embedded || referenced || null;
                }
            }
            return res.json({
                exists: true,
                score: submission.score,
                correctAnswers: submission.correctAnswers,
                timeTaken: submission.timeTaken,
                remainingSeconds: submission.remainingSeconds,
                sessionId: session?._id?.toString?.() || null,
                totalQuestions
            });
        }
        // Fallback: check participants array
        const quiz = await Quiz.findById(quizId).populate("questionIds");
        if (!quiz) return res.status(404).json({ exists: false, message: "Quiz not found" });
        const p = (quiz.participants || []).find(x => x.user && x.user.toString() === userId.toString());
        if (p) {
            // Derive totals
            let normalizedQuestions = Array.isArray(quiz.questions) && quiz.questions.length > 0
                ? quiz.questions
                : Array.isArray(quiz.questionIds) ? quiz.questionIds : [];
            const totalQuestions = normalizedQuestions.length;
            return res.json({
                exists: true,
                score: p.score || 0,
                correctAnswers: null,
                timeTaken: null,
                remainingSeconds: null,
                totalQuestions,
                sessionId: session?._id?.toString?.() || null
            });
        }
        res.json({ exists: false });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
