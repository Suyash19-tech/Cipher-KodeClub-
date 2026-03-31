import React, { useEffect, useState } from "react";
import { Trophy, Medal, Globe, Code2, Zap } from "lucide-react";

export default function Leaderboard() {
    const [activeTab, setActiveTab] = useState("smart"); // 'smart' or 'platform'
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLeaderboard();
    }, [activeTab]);

    const fetchLeaderboard = async () => {
        setLoading(true);
        try {
            // Choose endpoint based on tab
            const endpoint = activeTab === "smart"
                ? "http://localhost:5001/api/users/leaderboard/global"
                : "http://localhost:5001/api/users/leaderboard";

            const res = await fetch(endpoint);
            setUsers(await res.json());
        } catch (err) { console.error(err); }
        setLoading(false);
    };

    return (
        <div className="pt-24 pb-12 px-4 max-w-5xl mx-auto min-h-screen">

            {/* Header */}
            <div className="text-center mb-10">
                <h1 className="text-4xl font-extrabold text-slate-900 mb-2">Hall of Fame</h1>
                <p className="text-slate-500">
                    {activeTab === "smart" ? "Ranking developers by their combined Global Authority." : "Top performers on KodeClub."}
                </p>
            </div>

            {/* Toggles */}
            <div className="flex justify-center mb-8">
                <div className="bg-white p-1.5 rounded-2xl border border-gray-200 shadow-sm inline-flex">
                    <button
                        onClick={() => setActiveTab("platform")}
                        className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "platform" ? "bg-slate-900 text-white shadow-md" : "text-slate-500 hover:bg-gray-50"}`}
                    >
                        <Trophy className="w-4 h-4" /> Platform Rank
                    </button>
                    <button
                        onClick={() => setActiveTab("smart")}
                        className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "smart" ? "bg-indigo-600 text-white shadow-md" : "text-slate-500 hover:bg-gray-50"}`}
                    >
                        <Globe className="w-4 h-4" /> Smart Global Rank
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xl overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center text-gray-400">Loading rankings...</div>
                ) : (
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="p-5 font-bold text-slate-400 text-xs uppercase tracking-wider">Rank</th>
                                <th className="p-5 font-bold text-slate-400 text-xs uppercase tracking-wider">Developer</th>

                                {/* Dynamic Headers based on Tab */}
                                {activeTab === "smart" ? (
                                    <>
                                        <th className="p-5 font-bold text-slate-400 text-xs uppercase tracking-wider text-right hidden md:table-cell">Breakdown</th>
                                        <th className="p-5 font-bold text-indigo-600 text-xs uppercase tracking-wider text-right">Dev Power</th>
                                    </>
                                ) : (
                                    <>
                                        <th className="p-5 font-bold text-slate-400 text-xs uppercase tracking-wider text-right">Badges</th>
                                        <th className="p-5 font-bold text-slate-900 text-xs uppercase tracking-wider text-right">Rating</th>
                                    </>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {users.map((user, index) => (
                                <tr key={index} className="hover:bg-gray-50/80 transition-colors group">

                                    {/* Rank Column */}
                                    <td className="p-5">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${index === 0 ? "bg-yellow-100 text-yellow-700" :
                                            index === 1 ? "bg-gray-200 text-gray-700" :
                                                index === 2 ? "bg-orange-100 text-orange-700" : "text-slate-400"
                                            }`}>
                                            {index + 1}
                                        </div>
                                    </td>

                                    {/* User Column */}
                                    <td className="p-5">
                                        <div className="flex items-center gap-4">
                                            <img src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-10 h-10 rounded-full bg-white shadow-sm" alt="" />
                                            <div>
                                                <div className="font-bold text-slate-900">{user.username}</div>
                                                {/* Show handles if in Smart Mode */}
                                                {activeTab === "smart" && (
                                                    <div className="flex gap-2 text-[10px] text-gray-400 mt-0.5">
                                                        {user.handles?.leetcode && <span className="flex items-center gap-1"><Code2 className="w-3 h-3" /> {user.handles.leetcode}</span>}
                                                        {user.handles?.codeforces && <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> {user.handles.codeforces}</span>}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </td>

                                    {/* Stats Columns */}
                                    {activeTab === "smart" ? (
                                        <>
                                            {/* Breakdown (Hidden on mobile) */}
                                            <td className="p-5 text-right hidden md:table-cell">
                                                <div className="flex justify-end gap-4 text-xs font-medium text-slate-500">
                                                    {/* 🔥 ADDED ?. HERE TO PREVENT CRASH 🔥 */}
                                                    <div title="KodeClub Rating" className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-slate-900"></div> {user.scores?.kodeclub || 0}</div>
                                                    <div title="Codeforces" className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> {user.scores?.codeforces || 0}</div>
                                                    <div title="LeetCode Points" className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-orange-500"></div> {user.scores?.leetcode || 0}</div>
                                                </div>
                                            </td>
                                            {/* Final Score */}
                                            <td className="p-5 text-right">
                                                <span className="font-mono font-black text-xl text-indigo-600">{(user.totalScore || 0).toLocaleString()}</span>
                                            </td>
                                        </>
                                    ) : (
                                        <>
                                            <td className="p-5 text-right">
                                                <div className="flex justify-end -space-x-2">
                                                    {user.badges?.map((b, i) => <span key={i} className="w-6 h-6 rounded-full bg-yellow-100 border-2 border-white flex items-center justify-center text-[10px]">🏆</span>)}
                                                </div>
                                            </td>
                                            <td className="p-5 text-right font-bold text-slate-900">{user.rating}</td>
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>

                    </table>
                )}
            </div>
        </div>
    );
}