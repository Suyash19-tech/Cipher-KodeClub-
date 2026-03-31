import React, { useEffect, useState } from "react";
import {
    Zap, Trophy, Target, TrendingUp, ArrowRight, Calendar,
    MessageSquare, Code2, Loader2, Sparkles, Flame, CheckCircle2, Clock
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function DashboardHome() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [nextContest, setNextContest] = useState(null);
    const [trendingPosts, setTrendingPosts] = useState([]);
    const [dpp, setDpp] = useState(null); // 🔥 State for Daily Problem
    const [loading, setLoading] = useState(true);

    // Get logged in user from localStorage
    const localUser = JSON.parse(localStorage.getItem("user"));

    useEffect(() => {
        if (!localUser) { setLoading(false); return; }

        const fetchData = async () => {
            try {
                // 1. Fetch Real User Stats
                const userRes = await fetch(`http://localhost:5001/api/users/${localUser.username}`);
                const userData = await userRes.json();
                setUser(userData);

                // 2. Fetch Real Next Contest
                const contestRes = await fetch("http://localhost:5001/api/contests");
                const contestData = await contestRes.json();
                const upcoming = contestData
                    .filter(c => new Date(c.startTime) > new Date())
                    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))[0];
                setNextContest(upcoming);

                // 3. Fetch Real Discussions
                const discussRes = await fetch("http://localhost:5001/api/discuss");
                const discussData = await discussRes.json();
                setTrendingPosts(discussData.sort((a, b) => b.upvotes - a.upvotes).slice(0, 3));

                // 4. 🔥 Fetch Daily Problem (DPP)
                const dppRes = await fetch("http://localhost:5001/api/dpp/today");
                if (dppRes.ok) {
                    const dppData = await dppRes.json();
                    setDpp(dppData);
                }

            } catch (err) { console.error(err); } finally { setLoading(false); }
        };
        fetchData();
    }, []);

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-10 h-10 animate-spin text-indigo-600" /></div>;

    // Calculate Progress for Donut Chart
    const totalSolved = user?.totalSolved || 0;
    const easy = user?.easySolved || 0;
    const medium = user?.mediumSolved || 0;
    const hard = user?.hardSolved || 0;

    // Circumference for SVG Circle (r=40) -> 2*pi*40 ≈ 251
    const dashArray = 251;
    const dashOffset = dashArray - (dashArray * totalSolved) / 100; // Scaled to 100 for visual

    return (
        <div className="min-h-screen bg-gray-50/50 pb-12">

            {/* 1. HERO SECTION */}
            <div className="bg-slate-900 text-white pt-28 pb-24 px-4 lg:px-8 relative overflow-hidden shadow-2xl">
                {/* Abstract Shapes */}
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4"></div>

                <div className="max-w-7xl mx-auto relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
                    <div>
                        <div className="flex items-center gap-2 text-indigo-300 font-bold text-sm uppercase tracking-wider mb-2">
                            <Sparkles className="w-4 h-4" /> Dashboard
                        </div>
                        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-3">
                            Welcome back, {user ? user.username : "Guest"}!
                        </h1>
                        <p className="text-slate-400 text-lg max-w-xl leading-relaxed">
                            You have solved <span className="text-white font-bold">{totalSolved} problems</span>. Keep up the momentum and climb the leaderboard.
                        </p>

                        <div className="flex gap-4 mt-8">
                            <Link to="/problems" className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-500/30 flex items-center gap-2">
                                Solve Problems <ArrowRight className="w-4 h-4" />
                            </Link>
                            <Link to="/contest" className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-all backdrop-blur-sm">
                                View Contests
                            </Link>
                        </div>
                    </div>

                    {/* Real Stats Card */}
                    <div className="bg-white/5 backdrop-blur-md border border-white/10 p-6 rounded-2xl flex items-center gap-8 shadow-xl">
                        <div className="relative w-32 h-32 flex-shrink-0">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="40" fill="transparent" stroke="#1e293b" strokeWidth="8" />
                                <circle
                                    cx="50" cy="50" r="40"
                                    fill="transparent" stroke="#4f46e5" strokeWidth="8"
                                    strokeDasharray={dashArray} strokeDashoffset={dashOffset}
                                    strokeLinecap="round"
                                    className="transition-all duration-1000 ease-out"
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                                <span className="text-3xl font-bold">{totalSolved}</span>
                                <span className="text-slate-400 font-bold text-[10px] uppercase">Solved</span>
                            </div>
                        </div>

                        <div className="space-y-3 min-w-[140px]">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-400">Easy</span>
                                <span className="text-green-400 font-bold">{easy}</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                <div className="h-full bg-green-500" style={{ width: `${Math.min(easy, 100)}%` }}></div>
                            </div>

                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-400">Medium</span>
                                <span className="text-yellow-400 font-bold">{medium}</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                <div className="h-full bg-yellow-500" style={{ width: `${Math.min(medium, 100)}%` }}></div>
                            </div>

                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-400">Hard</span>
                                <span className="text-red-400 font-bold">{hard}</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                <div className="h-full bg-red-500" style={{ width: `${Math.min(hard, 100)}%` }}></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. MAIN CONTENT */}
            <div className="max-w-7xl mx-auto px-4 lg:px-8 -mt-16 relative z-20">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* LEFT COL: Daily Challenge & Quick Actions */}
                    <div className="lg:col-span-2 space-y-6">

                        {/* 🔥 DAILY CHALLENGE CARD (NEW) 🔥 */}
                        <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden group">
                            {/* Background Glow */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500 rounded-full blur-[100px] opacity-20 -translate-y-1/2 translate-x-1/2 group-hover:opacity-30 transition-opacity"></div>

                            <div className="relative z-10">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-orange-400 uppercase tracking-wider">
                                        <Flame className="w-3 h-3 fill-orange-400" /> Daily Challenge
                                    </div>
                                    <div className="text-slate-400 text-xs font-mono">{new Date().toLocaleDateString()}</div>
                                </div>

                                {dpp ? (
                                    <>
                                        <h2 className="text-2xl font-bold mb-2">{dpp.problem.title}</h2>
                                        <p className="text-slate-400 mb-6 line-clamp-2 text-sm">{dpp.problem.description.substring(0, 100)}...</p>

                                        <div className="flex items-center gap-4">
                                            <button
                                                onClick={() => navigate(`/compiler/${dpp.problem._id}`)}
                                                className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-orange-500/20"
                                            >
                                                <Zap className="w-4 h-4 fill-current" /> Solve Now
                                            </button>
                                            <div className={`text-xs font-bold px-3 py-1.5 rounded-lg border ${dpp.problem.difficulty === "Easy" ? "border-green-500/30 text-green-400" :
                                                    dpp.problem.difficulty === "Medium" ? "border-yellow-500/30 text-yellow-400" :
                                                        "border-red-500/30 text-red-400"
                                                }`}>
                                                {dpp.problem.difficulty}
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="py-8 text-center text-slate-400">
                                        <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                        <p>No challenge scheduled for today yet.</p>
                                        <p className="text-xs opacity-50">Check back later!</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Quick Practice Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Link to="/playground" className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all group">
                                <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center mb-4 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                    <Code2 className="w-6 h-6" />
                                </div>
                                <h3 className="font-bold text-lg text-slate-900 mb-1">Playground IDE</h3>
                                <p className="text-slate-500 text-sm">Write, compile, and test code instantly.</p>
                            </Link>
                            <Link to="/problems" className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all group">
                                <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center mb-4 text-green-600 group-hover:bg-green-600 group-hover:text-white transition-colors">
                                    <Target className="w-6 h-6" />
                                </div>
                                <h3 className="font-bold text-lg text-slate-900 mb-1">Problem Set</h3>
                                <p className="text-slate-500 text-sm">Browse the library of coding challenges.</p>
                            </Link>
                        </div>

                        {/* Trending Discussions */}
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                    <Flame className="w-5 h-5 text-orange-500" /> Trending Now
                                </h3>
                                <Link to="/discuss" className="text-sm font-bold text-indigo-600 hover:text-indigo-700">View All</Link>
                            </div>
                            <div className="space-y-4">
                                {trendingPosts.length > 0 ? trendingPosts.map(post => (
                                    <div key={post._id} className="group flex gap-4 items-start p-4 rounded-xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100 cursor-pointer">
                                        <div className="flex-shrink-0 font-bold text-lg text-slate-400 w-8 text-center pt-1 group-hover:text-indigo-500 transition-colors">
                                            #{post.upvotes}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">{post.title}</h4>
                                            <p className="text-slate-500 text-sm line-clamp-2 mt-1">{post.content}</p>
                                            <div className="flex gap-2 mt-3">
                                                {post.tags.slice(0, 3).map((tag, i) => (
                                                    <span key={i} className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-bold uppercase rounded">{tag}</span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="text-center py-8 text-slate-400 italic bg-gray-50 rounded-xl">No discussions yet.</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COL: Contest & Profile Card */}
                    <div className="space-y-8">

                        {/* Next Contest Card */}
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-lg p-1 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-100 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-xl text-white relative z-10">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="p-2 bg-white/10 rounded-lg"><Trophy className="w-5 h-5 text-yellow-400" /></div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Upcoming</span>
                                </div>

                                {nextContest ? (
                                    <div>
                                        <h4 className="font-bold text-xl mb-1 line-clamp-1">{nextContest.title}</h4>
                                        <p className="text-slate-400 text-sm mb-6 flex items-center gap-2">
                                            <Calendar className="w-4 h-4" /> {new Date(nextContest.startTime).toLocaleDateString()}
                                        </p>
                                        <Link to="/contest" className="block w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-center font-bold rounded-lg transition-colors">
                                            Register Now
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="text-center py-6">
                                        <p className="text-slate-400 text-sm mb-4">No contests scheduled.</p>
                                        <button disabled className="w-full py-3 bg-white/10 text-slate-500 font-bold rounded-lg cursor-not-allowed">
                                            Check Later
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Activity/Profile Snapshot */}
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                            <h3 className="font-bold text-slate-900 mb-4">Your Profile</h3>
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 p-[2px]">
                                    <img src={user?.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"} className="w-full h-full rounded-full bg-white" alt="avatar" />
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900">{user?.username}</div>
                                    <div className="text-xs text-slate-500">Student • RGIPT</div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex justify-between items-center text-sm p-3 bg-gray-50 rounded-lg">
                                    <span className="text-slate-500">Global Rank</span>
                                    <span className="font-bold text-slate-900">#{user?.ranking || "N/A"}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm p-3 bg-gray-50 rounded-lg">
                                    <span className="text-slate-500">Rating</span>
                                    <span className="font-bold text-slate-900">{user?.rating || 1200}</span>
                                </div>
                            </div>
                            <Link to="/profile" className="block text-center text-indigo-600 font-bold text-sm mt-4 hover:underline">
                                View Full Profile
                            </Link>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}