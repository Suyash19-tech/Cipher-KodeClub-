import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

export default function QuizResult() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    const onPop = () => {
      navigate("/contest", { replace: true });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [navigate]);

  useEffect(() => {
    const load = async () => {
      try {
        if (!user || !user._id) {
          navigate("/login");
          return;
        }
        const r = await fetch(`http://localhost:5001/api/quizzes/submission/${id}/${user._id}`);
        const json = await r.json();
        if (!json || json.exists !== true) {
          navigate(`/quiz/${id}`, { replace: true });
          return;
        }
        // Ensure totalQuestions available
        if (!json.totalQuestions || json.totalQuestions <= 0) {
          try {
            const q = await fetch(`http://localhost:5001/api/quizzes/${id}`).then(x => x.json());
            const count = (q?.questionIds && Array.isArray(q.questionIds) && q.questionIds.length) || (Array.isArray(q?.questions) ? q.questions.length : 0);
            json.totalQuestions = count || null;
          } catch (_) { }
        }
        setData(json);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-slate-600" /></div>;
  }

  const totalQuestions = data?.totalQuestions || 0;
  const correctAnswers = typeof data?.correctAnswers === "number" ? data.correctAnswers : (typeof data?.score === "number" ? Math.max(0, Math.round(data.score / 10)) : 0);
  const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  const timeTaken = typeof data?.timeTaken === "number" ? data.timeTaken : null;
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
            <div className="text-sm font-semibold text-[#0f172a]">{Math.max(0, totalQuestions - correctAnswers)}</div>
          </div>
          <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
            <div className="text-xs text-gray-500">Time Taken</div>
            <div className="text-sm font-semibold text-[#0f172a]">{fmt(timeTaken)}</div>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          {data?.sessionId ? (
            <Link to={`/quiz-review/${id}/${data.sessionId}`} className="flex-1 py-3 text-center bg-[#2563eb] hover:bg-blue-700 text-white font-semibold rounded-lg">
              View Answers
            </Link>
          ) : (
            <button disabled className="flex-1 py-3 text-center bg-gray-200 text-gray-500 font-semibold rounded-lg cursor-not-allowed">
              View Answers
            </button>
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
