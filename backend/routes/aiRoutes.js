const express = require("express");
const router = express.Router();
const aiController = require("../controllers/aiController");

router.post("/generate-quiz", aiController.generate);
router.get("/job/:jobId", aiController.job);
router.get("/quiz-preview/:quizId", aiController.preview);
router.post("/publish-quiz/:quizId", aiController.publish);
router.post("/seed-quiz", aiController.seedQuiz);

module.exports = router;
