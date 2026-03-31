import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Trophy, Loader2 } from "lucide-react";

export default function QuizLeaderboard() {
    const { id } = useParams();
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`http://localhost:5001/api/quizzes/${id}/leaderboard`)
            .then(res => res.json())
            .then(data => {
                setLeaderboard(data);
                setLoading(false);
            });
    }, [id]);

    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin" /></div>;

    const fmt = (s) => {
        if (typeof s !== "number") return "--:--";
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${m}:${sec < 10 ? "0" : ""}${sec}`;
    };

    return (
        <div className="pt-24 pb-12 px-4 max-w-4xl mx-auto min-h-screen">
            <div className="text-center mb-8">
                <div className="w-14 h-14 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Trophy className="w-7 h-7 text-yellow-600" />
                </div>
                <h1 className="text-2xl font-semibold text-slate-900">Leaderboard</h1>
                <p className="text-sm text-slate-500">Top performers</p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="grid grid-cols-12 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-600 bg-gray-50 border-b">
                    <div className="col-span-2">Rank</div>
                    <div className="col-span-6">User</div>
                    <div className="col-span-2 text-right">Score</div>
                    <div className="col-span-2 text-right">Time</div>
                </div>
                {leaderboard.map((entry, index) => {
                    const rank = index + 1;
                    const highlight =
                        rank === 1 ? "bg-gradient-to-r from-yellow-50" :
                            rank === 2 ? "bg-gradient-to-r from-gray-50" :
                                rank === 3 ? "bg-gradient-to-r from-orange-50" : "";
                    return (
                        <div key={index} className={`grid grid-cols-12 px-4 py-4 border-b last:border-0 ${highlight}`}>
                            <div className="col-span-2 font-bold text-slate-700">#{rank}</div>
                            <div className="col-span-6 flex items-center gap-3">
                                <img
                                    src={entry.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.username || "User"}`}
                                    className="w-8 h-8 rounded-full bg-gray-200"
                                    alt="avatar"
                                />
                                <div className="text-slate-800 font-medium">{entry.username || "Anonymous"}</div>
                            </div>
                            <div className="col-span-2 text-right font-mono font-semibold text-indigo-600">{entry.score}</div>
                            <div className="col-span-2 text-right text-slate-600">{fmt(entry.timeTaken)}</div>
                        </div>
                    );
                })}
                {leaderboard.length === 0 && <div className="p-8 text-center text-slate-400">No participants yet.</div>}
            </div>
        </div>
    );
}
