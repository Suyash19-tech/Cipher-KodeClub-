import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, Link, useSearchParams } from "react-router-dom";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Skeleton from "../components/ui/Skeleton";
import { CheckCircle2, XCircle, ArrowLeft } from "lucide-react";

export default function QuizReview() {
  const { id, sessionId: sessionIdFromParams } = useParams();
  const [searchParams] = useSearchParams();
  const sessionId = sessionIdFromParams || searchParams.get("sessionId") || "";
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);

  const scoreFromState = useMemo(() => location?.state?.score, [location]);
  const correctFromState = useMemo(() => location?.state?.correctAnswers, [location]);
  const totalFromState = useMemo(() => location?.state?.totalQuestions, [location]);
  const timeFromState = useMemo(() => location?.state?.timeTaken, [location]);
  const remainingFromState = useMemo(() => location?.state?.remainingSeconds, [location]);
  const pct = useMemo(() => {
    if (!totalFromState || !scoreFromState) return null;
    const max = totalFromState * 10;
    return max > 0 ? Math.round((scoreFromState / max) * 100) : 0;
  }, [scoreFromState, totalFromState]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const r = await fetch(`http://localhost:5001/api/quizzes/${id}/review/${sessionId}`);
        const data = await r.json();
        setItems(data);
        // attempt to fetch session meta for time, if not present in state
        if (timeFromState == null || remainingFromState == null) {
          try {
            const s = await fetch(`http://localhost:5001/api/quizzes/${id}/session/${sessionId}`).then(res => res.json());
            setSessionMeta({ timeTaken: s?.timeTaken ?? null });
          } catch (_) { }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    if (sessionId) load();
  }, [id, sessionId]);

  const [sessionMeta, setSessionMeta] = useState(null);
  const correctCount = Array.isArray(items) ? items.filter((x) => x.isCorrect).length : 0;
  const totalCount = Array.isArray(items) ? items.length : 0;
  const derivedScore = correctCount * 10;
  const score = scoreFromState ?? derivedScore;
  const total = totalFromState ?? totalCount;
  const correct = correctFromState ?? correctCount;
  const derivedPct = total > 0 ? Math.round((score / (total * 10)) * 100) : 0;
  const finalPct = pct ?? derivedPct;
  const color =
    finalPct > 70 ? "text-green-600" : finalPct >= 40 ? "text-yellow-600" : "text-red-600";
  const timeTaken = timeFromState ?? sessionMeta?.timeTaken ?? null;
  const remainingSeconds = remainingFromState ?? null;
  const fmt = (s) => {
    if (typeof s !== "number") return "--:--";
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec < 10 ? "0" : ""}${sec}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <Card className="p-6 rounded-2xl shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Quiz Completed 🎉</h1>
              <p className="text-slate-500 text-sm">Score summary</p>
            </div>
            <div className="text-right">
              <div className={`text-4xl font-bold ${color}`}>{score}</div>
              <div className="text-xs text-slate-400">Points</div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-slate-700">
              <div className="text-xs text-slate-500 mb-1">Correct</div>
              <div className="font-bold">{correct}</div>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-slate-700">
              <div className="text-xs text-slate-500 mb-1">Wrong</div>
              <div className="font-bold">{Math.max(0, total - correct)}</div>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-slate-700">
              <div className="text-xs text-slate-500 mb-1">Total</div>
              <div className="font-bold">{total}</div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-slate-700">
              <div className="text-xs text-slate-500 mb-1">Time Taken</div>
              <div className="font-bold">{fmt(timeTaken)}</div>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-slate-700">
              <div className="text-xs text-slate-500 mb-1">Time Left</div>
              <div className="font-bold">{fmt(remainingSeconds)}</div>
            </div>
          </div>
        </Card>

        {!items ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((q, i) => (
              <Card key={i} className="p-6 rounded-2xl shadow">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-bold text-slate-900">Q{i + 1}. {q.questionText}</h3>
                  <div className="flex items-center gap-2">
                    {q.isCorrect ? (
                      <span className="text-green-600 font-bold flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Correct</span>
                    ) : (
                      <span className="text-red-600 font-bold flex items-center gap-1"><XCircle className="w-4 h-4" /> Incorrect</span>
                    )}
                  </div>
                </div>
                <div className="grid gap-2">
                  {q.options.map((opt, idx) => {
                    const isYour = idx === q.selectedOption;
                    const isCorrect = idx === q.correctOption;
                    const base = "p-3 rounded-xl border text-sm";
                    const cls = isCorrect
                      ? "bg-green-50 border-green-500 text-green-800"
                      : isYour
                        ? "bg-red-50 border-red-500 text-red-700"
                        : "bg-gray-50 border-gray-200 text-slate-600";
                    return (
                      <div key={idx} className={`${base} ${cls}`}>
                        {opt}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                  {q.explanation}
                </div>
              </Card>
            ))}
          </div>
        )}

        <div className="flex justify-between">
          <Button variant="subtle" className="px-6 py-3" onClick={() => navigate("/contest")}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Arena
          </Button>
          <Link to={`/quiz/${id}/leaderboard`}>
            <Button className="px-6 py-3">Leaderboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
