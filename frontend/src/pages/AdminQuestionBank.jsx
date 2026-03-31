import React, { useEffect, useMemo, useState } from "react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Skeleton from "../components/ui/Skeleton";
import Badge from "../components/ui/Badge";
import { useNavigate } from "react-router-dom";

export default function AdminQuestionBank() {
  const [topics, setTopics] = useState([]);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [toast, setToast] = useState(null);

  // Bulk JSON
  const placeholder = `[
  {
    "question": "What is stack?",
    "options": ["FIFO", "LIFO", "Tree", "Graph"],
    "correctIndex": 1,
    "difficulty": "easy",
    "topics": ["Stacks"],
    "explanation": "Stack follows LIFO."
  }
]`;
  const [bulkText, setBulkText] = useState(placeholder);
  const [bulkError, setBulkError] = useState("");
  const bulkValid = useMemo(() => {
    try {
      const arr = JSON.parse(bulkText);
      if (!Array.isArray(arr) || arr.length === 0) throw new Error("Array of questions expected");
      for (const it of arr) {
        if (!it.question || !Array.isArray(it.options) || it.options.length !== 4) throw new Error("Each item needs question and 4 options");
        if (typeof it.correctIndex !== "number" || it.correctIndex < 0 || it.correctIndex > 3) throw new Error("correctIndex must be 0..3");
        if (!["easy", "medium", "hard"].includes(it.difficulty)) throw new Error("difficulty must be easy|medium|hard");
      }
      setBulkError("");
      return true;
    } catch (e) {
      setBulkError(e.message);
      return false;
    }
  }, [bulkText]);

  // Single add
  const [qText, setQText] = useState("");
  const [opts, setOpts] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState(0);
  const [diff, setDiff] = useState("easy");
  const [selectedTopics, setSelectedTopics] = useState([]);
  const canAdd = qText.trim().length > 0 && opts.every((x) => x.trim().length > 0) && selectedTopics.length > 0;

  // Stats
  const [selectedTopicForStats, setSelectedTopicForStats] = useState("all");
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const loadTopics = async () => {
      setLoadingTopics(true);
      try {
        const r = await fetch("http://localhost:5001/api/topics");
        const d = await r.json();
        setTopics(d);
      } catch (_) {
        setTopics([]);
      } finally {
        setLoadingTopics(false);
      }
    };
    loadTopics();
  }, []);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const t = selectedTopicForStats || "all";
        const r = await fetch(`http://localhost:5001/api/admin/debug-topic/${encodeURIComponent(t)}`);
        const d = await r.json();
        setStats(d);
      } catch (_) {
        setStats(null);
      }
    };
    loadStats();
  }, [selectedTopicForStats]);

  const uploadBulk = async () => {
    if (!bulkValid) return;
    try {
      const arr = JSON.parse(bulkText);
      const r = await fetch("http://localhost:5001/api/admin/bulk-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(arr),
      });
      if (!r.ok) throw new Error("Bulk upload failed");
      setToast({ type: "success", message: "Bulk upload successful" });
      setBulkText(placeholder);
      const topicsRes = await fetch("http://localhost:5001/api/topics");
      setTopics(await topicsRes.json());
      setSelectedTopicForStats("all");
    } catch (e) {
      setToast({ type: "error", message: e.message });
    }
  };

  const addSingle = async () => {
    if (!canAdd) return;
    try {
      const payload = {
        question: qText.trim(),
        options: opts,
        correctIndex: correct,
        difficulty: diff,
        topics: selectedTopics,
      };
      const r = await fetch("http://localhost:5001/api/admin/add-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) throw new Error("Add failed");
      setToast({ type: "success", message: "Question added" });
      setQText("");
      setOpts(["", "", "", ""]);
      setCorrect(0);
      setDiff("easy");
      const topicsRes = await fetch("http://localhost:5001/api/topics");
      setTopics(await topicsRes.json());
      setSelectedTopicForStats("all");
    } catch (e) {
      setToast({ type: "error", message: e.message });
    }
  };

  const toggleTopic = (name) => {
    setSelectedTopics((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card className="p-6 shadow-xl">
          <h1 className="text-2xl font-extrabold text-slate-900">Admin Question Bank</h1>
          <p className="text-slate-500">Manage questions via bulk JSON or single-entry form.</p>
        </Card>

        <Card className="p-6 shadow-xl">
          <h2 className="text-lg font-extrabold text-slate-900 mb-3">JSON Bulk Upload</h2>
          <textarea
            className="w-full min-h-64 font-mono text-sm p-4 rounded-2xl border border-gray-300 focus:ring-2 ring-indigo-500 outline-none bg-white"
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            spellCheck={false}
          />
          {bulkError && <div className="mt-2 text-sm text-red-600">{bulkError}</div>}
          <div className="mt-4 flex justify-end">
            <Button className="px-6 py-3" onClick={uploadBulk} disabled={!bulkValid}>
              Upload
            </Button>
          </div>
        </Card>

        <Card className="p-6 shadow-xl">
          <h2 className="text-lg font-extrabold text-slate-900 mb-3">Add Single Question</h2>
          <textarea
            className="w-full h-28 p-3 border rounded-2xl border-gray-300 focus:ring-2 ring-indigo-500 outline-none"
            placeholder="Question text"
            value={qText}
            onChange={(e) => setQText(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
            {opts.map((o, i) => (
              <input
                key={i}
                className="p-3 border rounded-2xl border-gray-300 focus:ring-2 ring-indigo-500 outline-none"
                placeholder={`Option ${i + 1}`}
                value={o}
                onChange={(e) => {
                  const copy = [...opts];
                  copy[i] = e.target.value;
                  setOpts(copy);
                }}
              />
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
            <select className="p-3 border rounded-2xl" value={correct} onChange={(e) => setCorrect(parseInt(e.target.value))}>
              <option value={0}>Correct: Option 1</option>
              <option value={1}>Correct: Option 2</option>
              <option value={2}>Correct: Option 3</option>
              <option value={3}>Correct: Option 4</option>
            </select>
            <select className="p-3 border rounded-2xl" value={diff} onChange={(e) => setDiff(e.target.value)}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <div>
              <div className="text-xs text-slate-500 mb-1">Topics</div>
              <div className="flex flex-wrap gap-2">
                {loadingTopics ? (
                  <>
                    <Skeleton className="w-20 h-7" />
                    <Skeleton className="w-24 h-7" />
                  </>
                ) : topics.length === 0 ? (
                  <div className="text-sm text-slate-500">No topics yet</div>
                ) : (
                  topics.map((t) => {
                    const name = t.name || t;
                    const active = selectedTopics.includes(name);
                    return (
                      <button
                        key={name}
                        onClick={() => toggleTopic(name)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors duration-200 ${active ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-gray-300 hover:bg-gray-50"
                          }`}
                      >
                        {name}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button className="px-6 py-3" onClick={addSingle} disabled={!canAdd}>
              Add Question
            </Button>
          </div>
        </Card>

        <Card className="p-6 shadow-xl">
          <h2 className="text-lg font-extrabold text-slate-900 mb-3">Question Stats</h2>
          <div className="flex items-center gap-3 mb-4">
            <select
              className="p-3 border rounded-2xl"
              value={selectedTopicForStats}
              onChange={(e) => setSelectedTopicForStats(e.target.value)}
            >
              <option value="all">All Topics</option>
              {topics.map((t) => (
                <option key={t._id || t.name} value={t.name || t}>
                  {t.name || t}
                </option>
              ))}
            </select>
          </div>
          {!stats ? (
            <div className="flex gap-3">
              <Skeleton className="w-24 h-10" />
              <Skeleton className="w-24 h-10" />
              <Skeleton className="w-24 h-10" />
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <div className="text-xs text-slate-500 mb-1">Overview</div>
                <div className="text-sm font-bold text-slate-900">Total Questions: {stats.totalQuestions ?? stats.total ?? 0}</div>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Difficulty Distribution</h3>
                <div className="flex flex-wrap gap-6 items-center">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    Easy: {stats.easyCount ?? stats.easy ?? 0}
                  </span>
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                    Medium: {stats.mediumCount ?? stats.medium ?? 0}
                  </span>
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                    Hard: {stats.hardCount ?? stats.hard ?? 0}
                  </span>
                </div>
              </div>
              {"perTopic" in stats && (
                <div>
                  <div className="text-xs text-slate-500 mb-1">Per-Topic Totals</div>
                  <div className="grid gap-2">
                    {stats.perTopic.map((p) => (
                      <div key={p.topic} className="flex items-center justify-between p-3 border rounded-2xl">
                        <span className="text-sm font-bold text-slate-700">{p.topic}</span>
                        <span className="text-sm text-slate-500">{p.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        {toast && (
          <div
            className={`max-w-4xl mx-auto p-4 rounded-xl ${toast.type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"
              }`}
          >
            {toast.message}
          </div>
        )}
      </div>
    </div>
  );
}
