const dotenv = require("dotenv");
dotenv.config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Quiz = require("./models/Quiz");
const QuizSubmission = require("./models/QuizSubmission");
const quizSessionService = require("./services/quizSessionService");

function deriveObjectIdFromString(s) {
  const hex = Buffer.from(s, "utf8").toString("hex");
  let hex24 = hex;
  if (hex24.length < 24) hex24 = hex24.padEnd(24, "0");
  if (hex24.length > 24) hex24 = hex24.slice(0, 24);
  return new mongoose.Types.ObjectId(hex24);
}

(async () => {
  try {
    await connectDB();
    const quiz = await Quiz.findOne().sort({ _id: 1 });
    if (!quiz) {
      console.log("No quiz found");
      process.exit(1);
    }

    const userIdStr = "testUser123";
    const userObjectId = deriveObjectIdFromString(userIdStr);

    const sessionId1 = await quizSessionService.startSession(userObjectId, quiz._id.toString());
    const sessionId2 = await quizSessionService.startSession(userObjectId, quiz._id.toString());

    console.log("Session 1 ID:", sessionId1);
    console.log("Session 2 ID:", sessionId2);
    console.log("Duplicate session working:", sessionId1 === sessionId2 ? "YES" : "NO");

    await new Promise((r) => setTimeout(r, 5000));

    const result = await quizSessionService.submitSession({
      quizId: quiz._id.toString(),
      sessionId: sessionId1,
      answers: [],
    });

    console.log("timeTaken:", result.timeTaken);
    console.log("remainingSeconds:", result.remainingSeconds);

    const latest = await QuizSubmission.findOne({ userId: userObjectId, quizId: quiz._id }).sort({ createdAt: -1 }).lean();
    console.log("DB stored timeTaken:", latest ? latest.timeTaken : null);
    console.log("DB stored remainingSeconds:", latest ? latest.remainingSeconds : null);
  } catch (e) {
    console.log("Error:", e.message);
  } finally {
    try {
      await mongoose.connection.close();
    } catch (_) {}
    process.exit(0);
  }
})();
