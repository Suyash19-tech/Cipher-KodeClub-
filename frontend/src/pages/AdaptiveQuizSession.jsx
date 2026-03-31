import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import ProgressBar from "../components/ui/ProgressBar";
import Skeleton from "../components/ui/Skeleton";
import { Flame, Clock, ChevronRight, CheckCircle2, XCircle } from "lucide-react";

export default function AdaptiveQuizSession() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useMemo(() => JSON.parse(localStorage.getItem("user") || "{}"), []);

  const [quiz, setQuiz] = useState(null);
  const [sessionId, setSessionId] = useState(searchParams.get("sessionId") || "");
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answering, setAnswering] = useState(false);
  const [feedback, setFeedback] = useState(null); // { isCorrect, correctOption }
  const [servedCount, setServedCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const totalQuestions = useMemo(() => {
    if (!quiz) return 0;
    if (Array.isArray(quiz.questionIds) && quiz.questionIds.length > 0) return quiz.questionIds.length;
    if (Array.isArray(quiz.questions) && quiz.questions.length > 0) return quiz.questions.length;
    return 0;
  }, [quiz]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const qRes = await fetch(`http://localhost:5001/api/quizzes/${id}`);
        const qData = await qRes.json();
        setQuiz(qData);
        const end = new Date(new Date(qData.startTime).getTime() + qData.duration * 60000);
        const diff = Math.max(0, Math.floor((end - new Date()) / 1000));
        setSecondsLeft(diff);
        let sid = sessionId;
        if (!sid) {
          const sRes = await fetch(`http://localhost:5001/api/quizzes/${id}/start`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user?._id || "anonymous" }),
          });
          const sData = await sRes.json();
          sid = sData.sessionId;
          setSessionId(sid);
        }
        await fetchNext(sid);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (secondsLeft == null) return;
    if (secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [secondsLeft]);

  const fetchNext = async (sid = sessionId) => {
    const r = await fetch(`http://localhost:5001/api/quizzes/${id}/next-question/${sid}`);
    const data = await r.json();
    if (data?.done) {
      await finalize();
      return;
    }
    setCurrent(data);
    setFeedback(null);
    setServedCount((c) => c + 1);
  };

  const difficultyColor = (d) => {
    if (d === "easy") return "green";
    if (d === "hard") return "red";
    return "yellow";
  };

  const answer = async (optIdx) => {
    if (!current) return;
    if (answering) return;
    setAnswering(true);
    try {
      const r = await fetch(`http://localhost:5001/api/quizzes/${id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          questionId: current.questionId,
          selectedOption: optIdx,
        }),
      });
      const data = await r.json();
      setFeedback(data);
    } catch (e) {
      console.error(e);
    } finally {
      setAnswering(false);
    }
  };

  const finalize = async () => {
    try {
      const r = await fetch(`http://localhost:5001/api/quizzes/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await r.json();
      const score = data?.score ?? 0;
      const correctAnswers = data?.correctAnswers ?? 0;
      const totalQuestions = data?.totalQuestions ?? 0;
      const timeTaken = data?.timeTaken ?? null;
      const remainingSeconds = data?.remainingSeconds ?? null;
      try { console.log("submit summary", { score, correctAnswers, totalQuestions, timeTaken, remainingSeconds }); } catch (_) { }
      navigate(`/adaptive-quiz/${id}/review/${sessionId}`, { state: { score, correctAnswers, totalQuestions, timeTaken, remainingSeconds } });
    } catch (e) {
      navigate(`/adaptive-quiz/${id}/review/${sessionId}`);
    }
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec < 10 ? "0" : ""}${sec}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Card className="p-6 sticky top-20 z-10 mb-6">
          {!quiz ? (
            <div className="flex items-center justify-between">
              <Skeleton className="w-40 h-6" />
              <Skeleton className="w-32 h-8" />
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-slate-900">{quiz.title}</h1>
                <div className="text-xs text-slate-500">Question {Math.min(servedCount, totalQuestions)} / {totalQuestions}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge color={difficultyColor(current?.difficulty || "medium")}>
                  {current?.difficulty || "medium"}
                </Badge>
                <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold ${secondsLeft < 60 ? "bg-red-100 text-red-600" : "bg-slate-900 text-white"}`}>
                  <Clock className="w-4 h-4" /> {secondsLeft != null ? formatTime(secondsLeft) : "--:--"}
                </div>
                <div className="flex items-center gap-1 text-orange-500 bg-orange-50 px-2 py-1 rounded-full text-xs font-bold">
                  <Flame className="w-3 h-3" /> Streak
                </div>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6">
          {!current ? (
            <div className="space-y-3">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (
            <>
              <h2 className="text-lg font-extrabold text-slate-900 mb-4">{current.questionText}</h2>
              <div className="grid gap-3">
                {current.options.map((opt, idx) => {
                  const selected = feedback && idx === (feedback.selectedOption ?? -1);
                  const isCorrect = feedback && idx === feedback.correctOption;
                  const base =
                    "p-4 rounded-2xl border cursor-pointer transition-all duration-200 ease-in-out flex items-center justify-between shadow-sm";
                  const normal = "bg-gray-50 border-gray-200 hover:bg-white";
                  const selectedCls = "ring-2 ring-indigo-500 bg-indigo-50 border-indigo-500";
                  const correctCls = "bg-green-50 border-green-500";
                  const wrongCls = "bg-red-50 border-red-500";
                  let cls = normal;
                  if (feedback) {
                    if (isCorrect) cls = correctCls;
                    else if (selected) cls = wrongCls;
                  } else if (!feedback && selected) {
                    cls = selectedCls;
                  }
                  return (
                    <div
                      key={idx}
                      onClick={() => !feedback && answer(idx)}
                      className={`${base} ${cls}`}
                    >
                      <span className="text-sm font-medium text-slate-700">{opt}</span>
                      {feedback && isCorrect && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                      {feedback && !isCorrect && selected && <XCircle className="w-5 h-5 text-red-600" />}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>

        <div className="mt-6 flex items-center justify-between">
          <ProgressBar value={servedCount} max={totalQuestions} className="flex-1 mr-4" />
          <Button
            onClick={() => fetchNext()}
            variant="primary"
            className="px-6 py-3"
            disabled={!feedback}
          >
            Next Question <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}
