import React, { useState, useEffect } from "react";
import {
    LayoutDashboard, Plus, Trash2, Users, Trophy, BrainCircuit,
    Calendar, Check, X, ChevronDown, ChevronUp, Loader2, CalendarCheck
} from "lucide-react";
import AdminCreateQuiz from "./AdminCreateQuiz";

export default function Admin() {
    const [activeTab, setActiveTab] = useState("manage"); // 'manage' | 'create-contest' | 'create-quiz'
    const [items, setItems] = useState({ contests: [], quizzes: [] });
    const [loading, setLoading] = useState(true);
    const [participantsView, setParticipantsView] = useState(null);

    // --- DPP STATE ---
    const [problems, setProblems] = useState([]);
    const [dppDate, setDppDate] = useState("");
    const [selectedProblem, setSelectedProblem] = useState("");

    // --- QUIZ FORM STATE ---
    const [quizForm, setQuizForm] = useState({
        title: "", topic: "", startTime: "", duration: 30, questions: []
    });
    const [currentQuestion, setCurrentQuestion] = useState({
        questionText: "", options: ["", "", "", ""], correctOption: 0, points: 10
    });

    // --- CONTEST FORM STATE ---
    const [contestForm, setContestForm] = useState({
        title: "", description: "", startTime: "", durationMinutes: 120, problemIds: []
    });

    // Combined available problems (used for both DPP and Contests)
    const [availableProblems, setAvailableProblems] = useState([]);

    // --- INITIAL FETCH ---
    useEffect(() => {
        fetchData();
        fetchProblems();
    }, []);

    const fetchData = async () => {
        try {
            const [cRes, qRes] = await Promise.all([
                fetch("http://localhost:5001/api/contests"),
                fetch("http://localhost:5001/api/quizzes")
            ]);
            setItems({ contests: await cRes.json(), quizzes: await qRes.json() });
            setLoading(false);
        } catch (err) { console.error(err); }
    };

    const fetchProblems = async () => {
        try {
            const res = await fetch("http://localhost:5001/api/problems");
            const data = await res.json();
            setAvailableProblems(data);
            setProblems(data); // Populate both states
        } catch (err) { console.error(err); }
    };

    // --- ACTIONS ---
    const handleDelete = async (id, type) => {
        if (!window.confirm("Are you sure? This cannot be undone.")) return;
        try {
            const endpoint = type === "contest" ? "contests" : "quizzes";
            await fetch(`http://localhost:5001/api/${endpoint}/${id}`, { method: "DELETE" });
            fetchData();
        } catch (err) { alert("Delete failed"); }
    };

    const handleCreateQuiz = async () => {
        if (quizForm.questions.length === 0) return alert("Add at least one question!");
        try {
            await fetch("http://localhost:5001/api/quizzes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(quizForm)
            });
            alert("Quiz Created!");
            setQuizForm({ title: "", topic: "", startTime: "", duration: 30, questions: [] });
            fetchData();
            setActiveTab("manage");
        } catch (err) { alert("Failed"); }
    };

    const handleAddQuestion = () => {
        if (!currentQuestion.questionText) return alert("Enter question text");
        setQuizForm({ ...quizForm, questions: [...quizForm.questions, currentQuestion] });
        setCurrentQuestion({ questionText: "", options: ["", "", "", ""], correctOption: 0, points: 10 });
    };

    const handleCreateContest = async () => {
        try {
            await fetch("http://localhost:5001/api/contests", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(contestForm)
            });
            alert("Contest Created!");
            setContestForm({ title: "", description: "", startTime: "", durationMinutes: 120, problemIds: [] });
            fetchData();
            setActiveTab("manage");
        } catch (err) { alert("Failed"); }
    };

    const handleScheduleDPP = async () => {
        try {
            const res = await fetch("http://localhost:5001/api/dpp/schedule", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ date: dppDate, problemId: selectedProblem })
            });
            if (res.ok) alert("✅ DPP Scheduled!");
            else alert("❌ Failed to schedule");
        } catch (err) { console.error(err); }
    };

    // --- MODAL COMPONENT ---
    const ParticipantsModal = () => {
        if (!participantsView) return null;
        const isContest = items.contests.find(c => c._id === participantsView);
        const isQuiz = items.quizzes.find(q => q._id === participantsView);
        const event = isContest || isQuiz;

        return (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold">Registered Users</h3>
                        <button onClick={() => setParticipantsView(null)}><X className="w-5 h-5" /></button>
                    </div>
                    <div className="space-y-2">
                        {event?.participants?.length > 0 ? (
                            event.participants.map((p, i) => (
                                <div key={i} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                                    <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center font-bold text-indigo-600">
                                        {i + 1}
                                    </div>
                                    <span className="text-sm font-medium">{typeof p === 'object' ? (p.user || p._id) : p}</span>
                                </div>
                            ))
                        ) : <p className="text-gray-500 text-sm">No registrations yet.</p>}
                    </div>
                </div>
            </div>
        );
    };

    // --- MAIN RENDER ---
    return (
        <div className="pt-24 pb-12 px-4 lg:px-8 max-w-7xl mx-auto min-h-screen">
            <div className="flex flex-col lg:flex-row gap-8">
                {ParticipantsModal()}

                {/* SIDEBAR */}
                <div className="w-full lg:w-64 space-y-2">
                    <button onClick={() => setActiveTab("manage")} className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-colors ${activeTab === "manage" ? "bg-slate-900 text-white" : "bg-white hover:bg-gray-50 text-slate-600 border border-gray-200"}`}>
                        <LayoutDashboard className="w-5 h-5" /> Manage Events
                    </button>
                    <button onClick={() => setActiveTab("create-contest")} className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-colors ${activeTab === "create-contest" ? "bg-slate-900 text-white" : "bg-white hover:bg-gray-50 text-slate-600 border border-gray-200"}`}>
                        <Trophy className="w-5 h-5" /> Create Contest
                    </button>
                    <button onClick={() => setActiveTab("create-quiz")} className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-colors ${activeTab === "create-quiz" ? "bg-slate-900 text-white" : "bg-white hover:bg-gray-50 text-slate-600 border border-gray-200"}`}>
                        <BrainCircuit className="w-5 h-5" /> Create Quiz
                    </button>
                    <button onClick={() => setActiveTab("quiz-builder")} className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-colors ${activeTab === "quiz-builder" ? "bg-slate-900 text-white" : "bg-white hover:bg-gray-50 text-slate-600 border border-gray-200"}`}>
                        <BrainCircuit className="w-5 h-5" /> Quiz Builder
                    </button>
                </div>

                {/* MAIN CONTENT AREA */}
                <div className="flex-1">

                    {/* --- MANAGE TAB --- */}
                    {activeTab === "manage" && (
                        <div className="space-y-6">

                            {/* 🔥 MOVED DPP SCHEDULER HERE 🔥 */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                    <CalendarCheck className="w-6 h-6 text-indigo-600" /> Schedule Daily Problem
                                </h2>
                                <div className="flex flex-col md:flex-row gap-4">
                                    <input
                                        type="date"
                                        className="border border-gray-300 p-3 rounded-xl focus:ring-2 ring-indigo-500 outline-none"
                                        onChange={(e) => setDppDate(e.target.value)}
                                    />
                                    <select
                                        className="border border-gray-300 p-3 rounded-xl flex-1 focus:ring-2 ring-indigo-500 outline-none bg-white"
                                        onChange={(e) => setSelectedProblem(e.target.value)}
                                    >
                                        <option value="">Select a Challenge...</option>
                                        {problems.map(p => (
                                            <option key={p._id} value={p._id}>{p.title} ({p.difficulty})</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={handleScheduleDPP}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl transition-all"
                                    >
                                        Schedule
                                    </button>
                                </div>
                            </div>

                            <h2 className="text-2xl font-bold text-slate-900 pt-4">Active Events</h2>

                            {/* Contests List */}
                            <div className="bg-white rounded-2xl border border-gray-200 p-6">
                                <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Trophy className="w-5 h-5 text-blue-500" /> Contests</h3>
                                {items.contests.map(c => (
                                    <div key={c._id} className="flex items-center justify-between p-4 border-b last:border-0 hover:bg-gray-50 transition-colors">
                                        <div>
                                            <div className="font-bold">{c.title}</div>
                                            <div className="text-xs text-gray-500">{new Date(c.startTime).toLocaleString()}</div>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => setParticipantsView(c._id)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"><Users className="w-4 h-4" /></button>
                                            <button onClick={() => handleDelete(c._id, "contest")} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                ))}
                                {items.contests.length === 0 && <p className="text-sm text-gray-400">No active contests.</p>}
                            </div>

                            {/* Quizzes List */}
                            <div className="bg-white rounded-2xl border border-gray-200 p-6">
                                <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><BrainCircuit className="w-5 h-5 text-purple-500" /> Quizzes</h3>
                                {items.quizzes.map(q => (
                                    <div key={q._id} className="flex items-center justify-between p-4 border-b last:border-0 hover:bg-gray-50 transition-colors">
                                        <div>
                                            <div className="font-bold">{q.title}</div>
                                            <div className="text-xs text-gray-500">{new Date(q.startTime).toLocaleString()}</div>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => setParticipantsView(q._id)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"><Users className="w-4 h-4" /></button>
                                            <button onClick={() => handleDelete(q._id, "quiz")} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                ))}
                                {items.quizzes.length === 0 && <p className="text-sm text-gray-400">No active quizzes.</p>}
                            </div>
                        </div>
                    )}

                    {/* --- CREATE QUIZ TAB --- */}
                    {activeTab === "create-quiz" && (
                        <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
                            <h2 className="text-xl font-bold mb-6">Create New Quiz</h2>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <input className="border p-3 rounded-xl" placeholder="Quiz Title" value={quizForm.title} onChange={e => setQuizForm({ ...quizForm, title: e.target.value })} />
                                <input className="border p-3 rounded-xl" placeholder="Topic (e.g. React)" value={quizForm.topic} onChange={e => setQuizForm({ ...quizForm, topic: e.target.value })} />
                                <input type="datetime-local" className="border p-3 rounded-xl" value={quizForm.startTime} onChange={e => setQuizForm({ ...quizForm, startTime: e.target.value })} />
                                <input type="number" className="border p-3 rounded-xl" placeholder="Duration (mins)" value={quizForm.duration} onChange={e => setQuizForm({ ...quizForm, duration: e.target.value })} />
                            </div>

                            <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-6">
                                <h3 className="font-bold text-sm text-slate-500 uppercase mb-4">Add Question</h3>
                                <input className="w-full border p-3 rounded-xl mb-3" placeholder="Question Text" value={currentQuestion.questionText} onChange={e => setCurrentQuestion({ ...currentQuestion, questionText: e.target.value })} />
                                <div className="grid grid-cols-2 gap-3 mb-3">
                                    {currentQuestion.options.map((opt, idx) => (
                                        <input key={idx} className="border p-2 rounded-lg text-sm" placeholder={`Option ${idx + 1}`} value={opt} onChange={e => {
                                            const newOpts = [...currentQuestion.options];
                                            newOpts[idx] = e.target.value;
                                            setCurrentQuestion({ ...currentQuestion, options: newOpts });
                                        }} />
                                    ))}
                                </div>
                                <div className="flex items-center gap-4">
                                    <select className="border p-2 rounded-lg" value={currentQuestion.correctOption} onChange={e => setCurrentQuestion({ ...currentQuestion, correctOption: parseInt(e.target.value) })}>
                                        <option value={0}>Correct: Option 1</option>
                                        <option value={1}>Correct: Option 2</option>
                                        <option value={2}>Correct: Option 3</option>
                                        <option value={3}>Correct: Option 4</option>
                                    </select>
                                    <button onClick={handleAddQuestion} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold">Add Question</button>
                                </div>
                            </div>

                            <div className="space-y-2 mb-6">
                                {quizForm.questions.map((q, i) => (
                                    <div key={i} className="flex justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 text-sm">
                                        <span>{i + 1}. {q.questionText}</span>
                                        <span className="text-gray-400 font-mono">Ans: Opt {q.correctOption + 1}</span>
                                    </div>
                                ))}
                            </div>
                            <button onClick={handleCreateQuiz} className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition-colors">Publish Quiz</button>
                        </div>
                    )}

                    {activeTab === "quiz-builder" && (
                        <div className="bg-white rounded-2xl border border-gray-200 p-0 shadow-sm">
                            <AdminCreateQuiz />
                        </div>
                    )}

                    {/* --- CREATE CONTEST TAB --- */}
                    {activeTab === "create-contest" && (
                        <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
                            <h2 className="text-xl font-bold mb-6">Create Coding Contest</h2>
                            <div className="space-y-4">
                                <input className="w-full border p-3 rounded-xl" placeholder="Title" value={contestForm.title} onChange={e => setContestForm({ ...contestForm, title: e.target.value })} />
                                <input type="datetime-local" className="w-full border p-3 rounded-xl" value={contestForm.startTime} onChange={e => setContestForm({ ...contestForm, startTime: e.target.value })} />
                                <div className="h-48 overflow-y-auto border rounded-xl p-2">
                                    {availableProblems.map(p => (
                                        <div key={p._id} onClick={() => {
                                            const ids = contestForm.problemIds.includes(p._id)
                                                ? contestForm.problemIds.filter(id => id !== p._id)
                                                : [...contestForm.problemIds, p._id];
                                            setContestForm({ ...contestForm, problemIds: ids });
                                        }} className={`p-2 cursor-pointer ${contestForm.problemIds.includes(p._id) ? "bg-blue-50 text-blue-600" : ""}`}>
                                            {p.title}
                                        </div>
                                    ))}
                                </div>
                                <button onClick={handleCreateContest} className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl">Schedule Contest</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
