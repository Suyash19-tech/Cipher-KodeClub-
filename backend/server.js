const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const runRoutes = require("./routes/runRoutes");

dotenv.config({ override: true });
connectDB();

const app = express();

app.use(express.json());
app.use(cors());


// --- ROUTES ---
app.use("/api/problems", require("./routes/problemRoutes"));
app.use("/api/solutions", require("./routes/solutionRoutes"));
app.use("/api/auth", require("./routes/authRoutes")); // <--- NEW AUTH LINE HERE
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/contests", require("./routes/contestRoutes"));
app.use("/api/discuss", require("./routes/discussRoutes"));
app.use("/api/quizzes", require("./routes/quizRoutes"));
app.use("/api/topics", require("./routes/topicRoutes"));
app.use("/api/admin", require("./routes/adminQuestionBankRoutes"));
app.use("/api/questions", require("./routes/questionRoutes"));
app.use("/api/dpp", require("./routes/dppRoutes"));
app.use("/api/run", runRoutes);
app.use("/api/ai", require("./routes/aiRoutes"));


app.get("/", (req, res) => {
    res.send("🚀 KodeClub API is running...");
});

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
    console.log(`\n🔥 Server running on port ${PORT}`);
});
