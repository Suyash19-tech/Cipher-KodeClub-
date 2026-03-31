import React, { useEffect, useMemo, useState } from "react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import Skeleton from "../components/ui/Skeleton";
import { useNavigate } from "react-router-dom";

export default function AdminCreateQuiz() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [topicId, setTopicId] = useState("");
  const [topics, setTopics] = useState([]);
  const [total, setTotal] = useState(10);
  const [easy, setEasy] = useState(0);
  const [medium, setMedium] = useState(0);
  const [hard, setHard] = useState(0);
  const [duration, setDuration] = useState(30);
  const [startTime, setStartTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    const loadTopics = async () => {
      try {
        const r1 = await fetch("http://localhost:5001/api/topics");
        if (r1.ok) {
          const d = await r1.json();
          const arr = Array.isArray(d) ? d : [];
          setTopics(arr);
          if (arr[0]) setTopicId(arr[0]._id || arr[0].name || arr[0]);
          return;
        }
      } catch (_) { }
      try {
        const r2 = await fetch("http://localhost:5001/api/quizzes");
        const data = await r2.json();
        const uniq = Array.from(new Set(data.map((q) => q.topic).filter(Boolean)));
        setTopics(uniq);
        if (uniq[0]) setTopicId(uniq[0]);
      } catch (_) { }
    };
    loadTopics();
  }, []);

  useEffect(() => {
    const e = Math.max(0, Math.min(total, easy));
    const m = Math.max(0, Math.min(total - e, medium));
    const h = Math.max(0, Math.min(total - e - m, hard));
    setEasy(e);
    setMedium(m);
    setHard(h);
  }, [total]);

  const sumOk = useMemo(() => easy + medium + hard === Number(total), [easy, medium, hard, total]);
  const canPublish = questions.length > 0 && sumOk && title && topicId && duration && startTime;

  const generate = async () => {
    if (!sumOk) {
      setToast({ type: "error", message: "Distribution must equal Total Questions" });
      return;
    }
    if (!topicId) {
      setToast({ type: "error", message: "Select a topic" });
      return;
    }
    setLoading(true);
    setToast(null);
    try {
      const calls = [];
      if (easy > 0) {
        calls.push(fetch(`http://localhost:5001/api/questions/by-topic?topicId=${encodeURIComponent(topicId)}&difficulty=easy&limit=${easy}&strict=true`).then(async (r) => {
          if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || "Failed to fetch easy questions"); }
          return r.json();
        }));
      }
      if (medium > 0) {
        calls.push(fetch(`http://localhost:5001/api/questions/by-topic?topicId=${encodeURIComponent(topicId)}&difficulty=medium&limit=${medium}&strict=true`).then(async (r) => {
          if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || "Failed to fetch medium questions"); }
          return r.json();
        }));
      }
      if (hard > 0) {
        calls.push(fetch(`http://localhost:5001/api/questions/by-topic?topicId=${encodeURIComponent(topicId)}&difficulty=hard&limit=${hard}&strict=true`).then(async (r) => {
          if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || "Failed to fetch hard questions"); }
          return r.json();
        }));
      }
      const parts = await Promise.all(calls);
      const flat = parts.flat().filter(Boolean);
      if (flat.length !== total) {
        setToast({ type: "error", message: "Not enough questions available for the selected distribution" });
        setQuestions([]);
        return;
      }
      const uniq = [];
      const seen = new Set();
      for (const q of flat) {
        const id = q._id?.toString?.() || q._id;
        if (!seen.has(id)) {
          seen.add(id);
          uniq.push(q);
        }
      }
      if (uniq.length !== total) {
        setToast({ type: "error", message: "Duplicates encountered, not enough unique questions" });
        setQuestions([]);
        return;
      }
      setQuestions(uniq);
    } catch (e) {
      setToast({ type: "error", message: "Failed to generate questions" });
    } finally {
      setLoading(false);
    }
  };

  const publish = async () => {
    if (!canPublish) return;
    try {
      const selectedQuestionIds = questions.map((q) => q._id);
      // DEBUG LOG
      try { console.log("selectedQuestionIds", selectedQuestionIds); } catch (_) {}
      const body = {
        title,
        startTime,
        duration: Number(duration),
        questionIds: selectedQuestionIds,
        isAIGenerated: false,
        status: "PUBLISHED",
        topic: typeof topicId === "string" ? topicId : topicId?.name || "",
      };
      const r = await fetch("http://localhost:5001/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error("Publish failed");
      setToast({ type: "success", message: "Quiz published" });
      setTimeout(() => navigate("/contest"), 800);
    } catch (e) {
      setToast({ type: "error", message: "Publish failed" });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card className="p-6">
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">Admin Quiz Builder</h1>
          <p className="text-slate-500">Generate and publish quizzes from existing questions.</p>
        </Card>

        <Card className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="border border-gray-300 p-3 rounded-2xl focus:ring-2 ring-indigo-500 outline-none"
              placeholder="Quiz Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <select
              className="border border-gray-300 p-3 rounded-2xl bg-white focus:ring-2 ring-indigo-500 outline-none"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
            >
              {topics.length === 0 && <option value="">No topics</option>}
              {topics.map((t, i) => {
                const val = typeof t === "string" ? t : t._id || t.name;
                const label = typeof t === "string" ? t : t.name || t._id;
                return (
                  <option key={i} value={val}>
                    {label}
                  </option>
                );
              })}
            </select>
            <input
              type="number"
              className="border border-gray-300 p-3 rounded-2xl focus:ring-2 ring-indigo-500 outline-none"
              placeholder="Total Questions"
              value={total}
              onChange={(e) => setTotal(parseInt(e.target.value || 0))}
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                type="number"
                className="border border-gray-300 p-3 rounded-2xl focus:ring-2 ring-indigo-500 outline-none"
                placeholder="Easy"
                value={easy}
                onChange={(e) => setEasy(parseInt(e.target.value || 0))}
              />
              <input
                type="number"
                className="border border-gray-300 p-3 rounded-2xl focus:ring-2 ring-indigo-500 outline-none"
                placeholder="Medium"
                value={medium}
                onChange={(e) => setMedium(parseInt(e.target.value || 0))}
              />
              <input
                type="number"
                className="border border-gray-300 p-3 rounded-2xl focus:ring-2 ring-indigo-500 outline-none"
                placeholder="Hard"
                value={hard}
                onChange={(e) => setHard(parseInt(e.target.value || 0))}
              />
            </div>
            <input
              type="number"
              className="border border-gray-300 p-3 rounded-2xl focus:ring-2 ring-indigo-500 outline-none"
              placeholder="Duration (mins)"
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value || 0))}
            />
            <input
              type="datetime-local"
              className="border border-gray-300 p-3 rounded-2xl focus:ring-2 ring-indigo-500 outline-none"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm">
              <span className={`${sumOk ? "text-green-600" : "text-red-600"} font-bold`}>Total: {easy + medium + hard} / {total}</span>
            </div>
            <Button onClick={generate} className="px-6 py-3" disabled={loading || !topicId || !sumOk}>
              {loading ? "Generating..." : "Generate Questions"}
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-extrabold text-slate-900">Preview Questions</h2>
            <div className="text-xs text-slate-500">
              Easy: {questions.filter((q) => q.difficulty === "easy").length} • Medium: {questions.filter((q) => q.difficulty === "medium").length} • Hard: {questions.filter((q) => q.difficulty === "hard").length}
            </div>
          </div>
          {questions.length === 0 ? (
            <div className="space-y-2">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (
            <div className="grid gap-3">
              {questions.map((q) => (
                <div key={q._id} className="p-4 rounded-2xl border border-gray-200 bg-white shadow-sm flex items-start justify-between">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{q.questionText}</div>
                    <div className="text-xs text-slate-500 mt-1">Options: {q.options?.length || 0}</div>
                    {Array.isArray(q.tags) && q.tags.length > 0 && <div className="text-xs text-indigo-600 mt-1">#{q.tags[0]}</div>}
                  </div>
                  <Badge color={q.difficulty === "easy" ? "green" : q.difficulty === "hard" ? "red" : "yellow"}>{q.difficulty}</Badge>
                </div>
              ))}
            </div>
          )}
          <div className="mt-6 flex justify-end">
            <Button onClick={publish} className="px-8 py-3" disabled={!canPublish}>
              Publish Quiz
            </Button>
          </div>
        </Card>

        {toast && (
          <div
            className={`max-w-4xl mx-auto pipelines p-4 rounded-xl ${toast.type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"
              }`}
          >
            {toast.message}
          </div>
        )}
      </div>
    </div>
  );
}
