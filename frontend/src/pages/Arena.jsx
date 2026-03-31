import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Trophy, Calendar, Clock, ArrowRight, Users, CheckCircle2,
    Loader2, Zap, BrainCircuit, BarChart3
} from "lucide-react";

export default function Arena() {
    const [activeTab, setActiveTab] = useState("contests"); // "contests" or "quizzes"
    const [contests, setContests] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);

    const user = JSON.parse(localStorage.getItem("user"));

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [contestRes, quizRes] = await Promise.all([
                    fetch("http://localhost:5001/api/contests"),
                    fetch("http://localhost:5001/api/quizzes")
                ]);
                setContests(await contestRes.json());
                setQuizzes(await quizRes.json());
                setLoading(false);
            } catch (err) { console.error(err); }
        };
        fetchData();
    }, []);

    // --- HELPER FUNCTIONS ---
    const getStatus = (start, duration) => {
        const now = new Date();
        const startTime = new Date(start);
        const endTime = new Date(startTime.getTime() + duration * 60000);

        if (now < startTime) return "upcoming";
        if (now >= startTime && now <= endTime) return "live";
        return "ended";
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString("en-US", { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    // --- RENDER CARD (Reusable for Quiz & Contest) ---
    const EventCard = ({ event, type }) => {
        const normalizedDuration = event.duration || event.durationMinutes || 120;
        const statusFromApi = event.statusComputed; // "ACTIVE"|"UPCOMING"|"COMPLETED" if provided
        const status =
            statusFromApi
                ? (statusFromApi === "ACTIVE" ? "live" : statusFromApi === "UPCOMING" ? "upcoming" : "ended")
                : getStatus(event.startTime, normalizedDuration); // Fallback compute
        const isQuiz = type === "quiz";
        const link = isQuiz ? `/quiz/${event._id}` : `/contest/${event._id}`;

        return (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all p-6 flex flex-col md:flex-row items-center gap-6 group relative overflow-hidden">

                {/* Status Stripe */}
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${status === "ended" ? "bg-gray-300" : status === "live" ? "bg-red-500" : "bg-green-500"
                    }`}></div>

                {/* Icon Box */}
                <div className={`w-16 h-16 rounded-xl flex items-center justify-center flex-shrink-0 ${isQuiz ? "bg-purple-50 text-purple-600" : "bg-blue-50 text-blue-600"}`}>
                    {isQuiz ? <BrainCircuit className="w-8 h-8" /> : <Trophy className="w-8 h-8" />}
                </div>

                <div className="flex-1 text-center md:text-left">
                    <div className="flex items-center justify-center md:justify-start gap-3 mb-1">
                        <h3 className="text-xl font-bold text-slate-900 group-hover:text-primary transition-colors">{event.title}</h3>
                        {status === "live" && <span className="bg-red-100 text-red-600 text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">LIVE</span>}
                        {status === "ended" && <span className="bg-gray-100 text-gray-500 text-[10px] font-bold px-2 py-0.5 rounded-full">ENDED</span>}
                    </div>
                    <p className="text-sm text-slate-500 mb-2">{event.description || "Join the challenge and prove your skills."}</p>
                    <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-400">
                        <div className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(event.startTime)}</div>
                        <div className="flex items-center gap-1"><Clock className="w-3 h-3" /> {normalizedDuration} Mins</div>
                        {event.topic && <div className="flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded text-slate-600">#{event.topic}</div>}
                    </div>
                </div>

                <div className="flex-shrink-0 flex flex-col gap-2 w-full md:w-auto">
                    {status === "live" ? (
                        <Link to={link} className="px-6 py-2.5 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-200 animate-pulse text-center">
                            Enter {isQuiz ? "Quiz" : "Contest"}
                        </Link>
                    ) : status === "upcoming" ? (
                        <button disabled className="px-6 py-2.5 bg-green-50 text-green-700 font-bold rounded-xl border border-green-200 cursor-not-allowed">
                            Starts Soon
                        </button>
                    ) : (
                        <Link to={`${link}/leaderboard`} className="px-6 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors flex items-center justify-center gap-2">
                            <BarChart3 className="w-4 h-4" /> Leaderboard
                        </Link>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="pt-24 pb-12 px-4 lg:px-8 max-w-7xl mx-auto min-h-screen bg-gray-50/50">

            <div className="text-center mb-10">
                <h1 className="text-4xl font-extrabold text-slate-900 mb-3">Skill Arena</h1>
                <p className="text-slate-500 max-w-2xl mx-auto text-lg">
                    Prove your mettle. Compete in coding battles or test your knowledge in technical quizzes.
                </p>
            </div>

            {/* TABS */}
            <div className="flex justify-center mb-8">
                <div className="bg-white p-1.5 rounded-2xl border border-gray-200 shadow-sm inline-flex">
                    <button
                        onClick={() => setActiveTab("contests")}
                        className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "contests" ? "bg-slate-900 text-white shadow-md" : "text-slate-500 hover:bg-gray-50"}`}
                    >
                        <Trophy className="w-4 h-4" /> Coding Contests
                    </button>
                    <button
                        onClick={() => setActiveTab("quizzes")}
                        className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "quizzes" ? "bg-purple-600 text-white shadow-md" : "text-slate-500 hover:bg-gray-50"}`}
                    >
                        <BrainCircuit className="w-4 h-4" /> Tech Quizzes
                    </button>
                </div>
            </div>

            {/* CONTENT GRID */}
            <div className="grid gap-6">
                {loading ? (
                    <div className="text-center py-20"><Loader2 className="w-10 h-10 animate-spin mx-auto text-gray-400" /></div>
                ) : activeTab === "contests" ? (
                    contests.length > 0 ? contests.map(c => <EventCard key={c._id} event={c} type="contest" />) : <div className="text-center text-gray-400 py-10">No contests found.</div>
                ) : (
                    (() => {
                        const activeQs = quizzes.filter(q => q.statusComputed === "ACTIVE");
                        const upcomingQs = quizzes.filter(q => q.statusComputed === "UPCOMING");
                        const completedQs = quizzes.filter(q => q.statusComputed === "COMPLETED");
                        const hasAny = activeQs.length + upcomingQs.length + completedQs.length > 0;
                        if (!hasAny) return <div className="text-center text-gray-400 py-10">No quizzes found.</div>;
                        return (
                            <div className="space-y-6">
                                {activeQs.length > 0 && (
                                    <div className="space-y-3">
                                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">🔥 Active Now</h2>
                                        {activeQs.map(q => <EventCard key={q._id} event={q} type="quiz" />)}
                                    </div>
                                )}
                                {upcomingQs.length > 0 && (
                                    <div className="space-y-3">
                                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">⏳ Upcoming</h2>
                                        {upcomingQs.map(q => <EventCard key={q._id} event={q} type="quiz" />)}
                                    </div>
                                )}
                                {completedQs.length > 0 && (
                                    <div className="space-y-3">
                                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">📚 Recent</h2>
                                        {completedQs.map(q => <EventCard key={q._id} event={q} type="quiz" />)}
                                    </div>
                                )}
                            </div>
                        );
                    })()
                )}
            </div>

        </div>
    );
}
