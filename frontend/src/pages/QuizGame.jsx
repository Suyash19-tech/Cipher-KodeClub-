import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Clock, Loader2, Save } from "lucide-react";

export default function QuizGame() {
    const { id } = useParams();
    const [quiz, setQuiz] = useState(null);
    const [answers, setAnswers] = useState({}); // { 0: 1, 1: 3 } (QuestionIndex: OptionIndex)
    const [submitted, setSubmitted] = useState(false);
    const [scoreData, setScoreData] = useState(null);
    const [timeLeft, setTimeLeft] = useState(null);
    const [sessionId, setSessionId] = useState("");
    const [alreadySubmitted, setAlreadySubmitted] = useState(false);
    const user = JSON.parse(localStorage.getItem("user"));

    useEffect(() => {
        const load = async () => {
            const res = await fetch(`http://localhost:5001/api/quizzes/${id}`);
            const data = await res.json();
            setQuiz(data);
            const end = new Date(new Date(data.startTime).getTime() + data.duration * 60000);
            const diff = Math.floor((end - new Date()) / 1000);
            setTimeLeft(diff > 0 ? diff : 0);
            // Start a session for answer review support
            try {
                if (user && user._id) {
                    // Check if already submitted
                    try {
                        const chk = await fetch(`http://localhost:5001/api/quizzes/submission/${id}/${user._id}`).then(r => r.json());
                        if (chk && chk.exists) {
                            setAlreadySubmitted(true);
                            // redirect to result page
                            window.history.replaceState(null, "", `/quiz-result/${id}`);
                            // In case router isn't mounted yet, also trigger a hard navigation
                            window.location.href = `/quiz-result/${id}`;
                            return;
                        }
                    } catch (_) { }
                    const s = await fetch(`http://localhost:5001/api/quizzes/${id}/start`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ userId: user._id })
                    }).then(r => r.json());
                    if (s && s.sessionId) setSessionId(s.sessionId);
                }
            } catch (_) { }
        };
        load();
    }, [id]);

    // Timer Logic
    useEffect(() => {
        if (timeLeft === null || submitted || timeLeft <= 0) return;
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    handleSubmit(); // Auto submit
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [timeLeft, submitted]);

    const handleSelect = (qIndex, optIndex) => {
        if (submitted) return;
        setAnswers(prev => ({ ...prev, [qIndex]: optIndex }));
        // Send answer to session for review (if available)
        try {
            const q = quiz?.questions?.[qIndex];
            const questionId = q?._id;
            if (sessionId && questionId) {
                fetch(`http://localhost:5001/api/quizzes/${id}/answer`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ sessionId, questionId, selectedOption: optIndex })
                }).catch(() => { });
            }
        } catch (_) { }
    };

    const handleSubmit = async () => {
        if (submitted) return;
        setSubmitted(true);

        // Format answers for backend (Array of indices)
        const answerArray = quiz.questions.map((_, i) => answers[i] !== undefined ? answers[i] : -1);

        try {
            let data = null;
            if (sessionId) {
                const res = await fetch(`http://localhost:5001/api/quizzes/${id}/submit`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ sessionId, remainingSeconds: timeLeft })
                });
                data = await res.json();
            } else {
                const res = await fetch(`http://localhost:5001/api/quizzes/${id}/submit`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ userId: user._id, answers: answerArray, remainingSeconds: timeLeft })
                });
                data = await res.json();
            }
            setScoreData({ ...(data || {}), sessionId });
        } catch (err) { console.error(err); }
    };

    if (!quiz) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin" /></div>;

    if (alreadySubmitted) {
        return (
            <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
                <div className="bg-white rounded-xl shadow-md border border-gray-100 max-w-xl w-full p-8 text-center">
                    <h1 className="text-2xl font-semibold text-[#0f172a]">Quiz Locked</h1>
                    <p className="text-sm text-gray-600 mt-1">You have already attempted this quiz.</p>
                    <div className="mt-6 flex flex-col sm:flex-row gap-3">
                        {sessionId ? (
                            <a href={`/quiz-result/${id}`} className="flex-1 py-3 text-center bg-[#2563eb] hover:bg-blue-700 text-white font-semibold rounded-lg">
                                View Result
                            </a>
                        ) : (
                            <a href={`/quiz-result/${id}`} className="flex-1 py-3 text-center bg-[#2563eb] hover:bg-blue-700 text-white font-semibold rounded-lg">
                                View Result
                            </a>
                        )}
                        <a href="/contest" className="flex-1 py-3 text-center border border-gray-300 hover:bg-gray-50 text-[#0f172a] font-semibold rounded-lg">
                            Back to Arena
                        </a>
                    </div>
                </div>
            </div>
        );
    }

    // FORMAT TIMER
    const formatTime = (s) => {
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${m}:${sec < 10 ? '0' : ''}${sec}`;
    };

    const questionCount = (quiz.questionIds && Array.isArray(quiz.questionIds) && quiz.questionIds.length) || (quiz.questions?.length || 0);

    if (submitted && scoreData) {
        const totalQuestions = scoreData?.totalQuestions ?? ((quiz?.questionIds?.length || 0) || (quiz?.questions?.length || 0));
        const correctAnswers = scoreData?.correctAnswers ?? Math.max(0, Math.min(totalQuestions, Math.round((scoreData?.score || 0) / 10)));
        const wrongAnswers = Math.max(0, totalQuestions - correctAnswers);
        const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
        const timeTakenSec = typeof scoreData?.timeTaken === "number" ? scoreData.timeTaken : (quiz?.duration ? Math.max(0, (quiz.duration * 60) - (timeLeft || 0)) : null);
        const fmt = (s) => {
            if (typeof s !== "number") return "--:--";
            const m = Math.floor(s / 60);
            const sec = s % 60;
            return `${m}m ${sec < 10 ? "0" : ""}${sec}s`;
        };
        return (
            <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
                <div className="bg-white rounded-xl shadow-md border border-gray-100 max-w-xl w-full p-8">
                    <h1 className="text-2xl font-semibold text-[#0f172a]">Quiz Completed</h1>
                    <p className="text-sm text-gray-600 mt-1">You have successfully submitted your answers.</p>

                    <div className="mt-6">
                        <div className="text-4xl font-bold text-[#0f172a]">Score: {correctAnswers} <span className="text-gray-500">/ {totalQuestions}</span></div>
                        <div className="mt-2 text-sm text-gray-600">Accuracy: {accuracy}%</div>
                        <div className="mt-3">
                            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                                <div className="h-full bg-[#2563eb] rounded-full" style={{ width: `${Math.max(0, Math.min(100, accuracy))}%` }} />
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                            <div className="text-xs text-gray-500">Correct Answers</div>
                            <div className="text-sm font-semibold text-[#0f172a]">{correctAnswers}</div>
                        </div>
                        <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                            <div className="text-xs text-gray-500">Wrong Answers</div>
                            <div className="text-sm font-semibold text-[#0f172a]">{wrongAnswers}</div>
                        </div>
                        <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                            <div className="text-xs text-gray-500">Time Taken</div>
                            <div className="text-sm font-semibold text-[#0f172a]">{fmt(timeTakenSec)}</div>
                        </div>
                    </div>

                    <div className="mt-8 flex flex-col sm:flex-row gap-3">
                        {sessionId && (
                            <Link to={`/quiz-review/${id}/${sessionId}`} className="flex-1 py-3 text-center bg-[#2563eb] hover:bg-blue-700 text-white font-semibold rounded-lg">
                                View Answers
                            </Link>
                        )}
                        <Link to={`/quiz/${id}/leaderboard`} className="flex-1 py-3 text-center bg-gray-100 hover:bg-gray-200 text-[#0f172a] font-semibold rounded-lg">
                            View Leaderboard
                        </Link>
                        <Link to="/contest" className="flex-1 py-3 text-center border border-gray-300 hover:bg-gray-50 text-[#0f172a] font-semibold rounded-lg">
                            Back to Arena
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-4">
            <div className="max-w-3xl mx-auto">

                {/* Header */}
                <div className="flex items-center justify-between mb-8 bg-white p-4 rounded-2xl shadow-sm border border-gray-200 sticky top-20 z-10">
                    <div>
                        <h1 className="font-bold text-slate-900">{quiz.title}</h1>
                        <div className="text-xs text-slate-500">{questionCount} Questions</div>
                    </div>
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold ${timeLeft < 60 ? "bg-red-100 text-red-600" : "bg-slate-900 text-white"}`}>
                        <Clock className="w-4 h-4" /> {formatTime(timeLeft)}
                    </div>
                </div>

                {/* Questions */}
                <div className="space-y-6">
                    {quiz.questions.map((q, qIdx) => (
                        <div key={qIdx} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                            <h3 className="text-lg font-bold text-slate-900 mb-4 flex gap-3">
                                <span className="text-slate-400">Q{qIdx + 1}.</span> {q.questionText}
                            </h3>
                            <div className="space-y-3 pl-8">
                                {q.options.map((opt, oIdx) => (
                                    <div
                                        key={oIdx}
                                        onClick={() => handleSelect(qIdx, oIdx)}
                                        className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${answers[qIdx] === oIdx
                                            ? "bg-purple-50 border-purple-500 shadow-md ring-1 ring-purple-500"
                                            : "bg-gray-50 border-gray-200 hover:bg-white"
                                            }`}
                                    >
                                        <span className={`text-sm font-medium ${answers[qIdx] === oIdx ? "text-purple-700" : "text-slate-600"}`}>{opt}</span>
                                        {answers[qIdx] === oIdx && <div className="w-4 h-4 bg-purple-600 rounded-full"></div>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Submit Footer */}
                <div className="mt-8 flex justify-end">
                    <button
                        onClick={handleSubmit}
                        className="px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 shadow-xl shadow-slate-200 flex items-center gap-3"
                    >
                        <Save className="w-5 h-5" /> Submit Quiz
                    </button>
                </div>

            </div>
        </div>
    );
}
