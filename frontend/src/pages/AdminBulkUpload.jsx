import React, { useState } from "react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

export default function AdminBulkUpload() {
  const [jsonText, setJsonText] = useState(`{
  "title": "Sample Quiz",
  "topic": "Stacks",
  "startTime": "2026-03-10T12:00:00.000Z",
  "duration": 30,
  "questions": [
    { "questionText": "LIFO stands for?", "options": ["A","B","C","D"], "correctOption": 0, "points": 10 }
  ]
}`);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'success'|'error', message }

  const upload = async () => {
    setLoading(true);
    setToast(null);
    try {
      const payload = JSON.parse(jsonText);
      const res = await fetch("http://localhost:5001/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Upload failed");
      setToast({ type: "success", message: "Quiz created successfully" });
    } catch (e) {
      setToast({ type: "error", message: e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <Card className="p-6">
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">Admin Bulk Upload</h1>
          <p className="text-slate-500 mb-4">Paste quiz JSON and upload. Uses existing /api/quizzes endpoint.</p>
          <textarea
            className="w-full h-72 font-mono text-sm p-4 rounded-xl border border-gray-300 focus:ring-2 ring-indigo-500 outline-none bg-white"
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            spellCheck={false}
          />
          <div className="mt-4 flex items-center justify-between">
            <div className="text-xs text-slate-500">Ensure exactly 4 options per question.</div>
            <Button onClick={upload} className="px-6 py-3" disabled={loading}>
              {loading ? "Uploading..." : "Upload"}
            </Button>
          </div>
        </Card>
        {toast && (
          <div
            className={`max-w-3xl mx-auto p-4 rounded-xl ${
              toast.type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>
    </div>
  );
}
