import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Clock, Trophy, ArrowRight, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export default function ContestArena() {
    const { id } = useParams(); // Get Contest ID from URL
    const [contest, setContest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [timeLeft, setTimeLeft] = useState("");

    useEffect(() => {
        const fetchContest = async () => {
            try {
                const res = await fetch(`http://localhost:5001/api/contests/${id}`);
                const data = await res.json();
                setContest(data);
                setLoading(false);
            } catch (err) {
                console.error("Error loading contest:", err);
            }
        };
        fetchContest();
    }, [id]);

    // Timer Logic
    useEffect(() => {
        if (!contest) return;
        const interval = setInterval(() => {
            const now = new Date();
            const end = new Date(contest.endTime);
            const diff = end - now;

            if (diff <= 0) {
                setTimeLeft("Contest Ended");
                clearInterval(interval);
            } else {
                const hours = Math.floor((diff / (1000 * 60 * 60)));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [contest]);

    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;
    if (!contest) return <div className="h-screen flex items-center justify-center">Contest not found!</div>;

    return (
        <div className="pt-24 pb-12 px-4 lg:px-8 max-w-5xl mx-auto min-h-screen">

            {/* Header Card */}
            <div className="bg-slate-900 text-white rounded-2xl p-8 mb-8 shadow-2xl relative overflow-hidden">
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded animate-pulse">LIVE</span>
                            <span className="text-slate-400 text-sm font-medium">Global Round</span>
                        </div>
                        <h1 className="text-3xl font-bold">{contest.title}</h1>
                        <p className="text-slate-400 mt-1 max-w-xl">{contest.description || "Solve the problems before time runs out. Good luck!"}</p>
                    </div>

                    <div className="flex items-center gap-4 bg-white/10 px-6 py-4 rounded-xl border border-white/10 backdrop-blur-sm">
                        <Clock className="w-6 h-6 text-yellow-400" />
                        <div>
                            <div className="text-xs text-slate-300 font-bold uppercase tracking-wider">Time Remaining</div>
                            <div className="text-2xl font-mono font-bold text-white">{timeLeft}</div>
                        </div>
                    </div>
                </div>
                {/* Background Decorations */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
            </div>

            {/* Problem List */}
            <div className="grid gap-4">
                {contest.problems.map((problem, index) => (
                    <div key={problem._id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between hover:shadow-md transition-all group">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-slate-500">
                                {String.fromCharCode(65 + index)} {/* A, B, C, D... */}
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 group-hover:text-primary transition-colors">{problem.title}</h3>
                                <div className="flex gap-2 mt-1">
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${problem.difficulty === "Easy" ? "bg-green-100 text-green-700" :
                                        problem.difficulty === "Medium" ? "bg-yellow-100 text-yellow-700" :
                                            "bg-red-100 text-red-700"
                                        }`}>{problem.difficulty}</span>
                                    <span className="text-xs text-slate-500 bg-gray-100 px-2 py-0.5 rounded">2 points</span>
                                </div>
                            </div>
                        </div>

                        <Link
                            to={`/problem/${problem.slug}`}
                            className="px-6 py-2.5 bg-white border border-slate-200 text-slate-900 font-bold rounded-lg hover:bg-slate-900 hover:text-white transition-all flex items-center gap-2"
                        >
                            Solve <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                ))}
            </div>

        </div>
    );
}