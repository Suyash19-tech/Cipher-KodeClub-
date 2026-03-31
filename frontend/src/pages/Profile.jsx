import React, { useEffect, useState } from "react";
import {
    MapPin, Link as LinkIcon, Github, Linkedin,
    Edit3, Calendar, Users, CheckCircle2, Loader2, X, ExternalLink
} from "lucide-react";
import { useParams } from "react-router-dom"; // Use URL params to see ANYONE'S profile

export default function Profile() {
    // If no username in URL, default to logged-in user (My Profile)
    // NOTE: Ideally you'd use a route like /profile/:username. For now we assume /profile is "Me"
    // but let's make it smart enough to handle viewing others if you add that route later.

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({ bio: "", github: "", linkedin: "", website: "", leetcodeHandle: "", codeforcesHandle: "" });

    // Get current logged-in user
    const loggedInUser = JSON.parse(localStorage.getItem("user"));
    // (In a real app, you'd check useParams() here to see if viewing someone else)
    const isOwnProfile = true; // Assuming we are viewing our own for now

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await fetch(`http://localhost:5001/api/users/${loggedInUser.username}`);
            const data = await res.json();
            setUser(data);
            setEditForm({
                bio: data.bio || "",
                github: data.socials?.github || "",
                linkedin: data.socials?.linkedin || "",
                website: data.socials?.website || "",
                leetcodeHandle: data.handles?.leetcode || "",
                codeforcesHandle: data.handles?.codeforces || ""
            });
            setLoading(false);
        } catch (err) { console.error(err); }
    };

    const handleUpdateProfile = async () => {
        // 1. Show Loading State (Optional: you can add a generic loading spinner state here)
        const originalButtonText = document.getElementById("saveBtn")?.innerText;
        if (document.getElementById("saveBtn")) document.getElementById("saveBtn").innerText = "Saving...";

        try {
            const res = await fetch("http://localhost:5001/api/users/profile/update", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: user._id,
                    bio: editForm.bio,
                    github: editForm.github,
                    linkedin: editForm.linkedin,
                    website: editForm.website,
                    leetcodeHandle: editForm.leetcodeHandle,
                    codeforcesHandle: editForm.codeforcesHandle
                })
            });

            const data = await res.json();
            console.log("SERVER RESPONSE:", data); // <--- CHECK CONSOLE FOR THIS

            if (res.ok) {
                // SAFEGUARDS ADDED HERE:
                const incomingUser = data.user || data; // Handle both formats just in case

                const updatedUser = {
                    ...user,
                    bio: incomingUser.bio,
                    socials: incomingUser.socials,
                    handles: incomingUser.handles,
                    platformStats: incomingUser.platformStats
                };

                localStorage.setItem("user", JSON.stringify(updatedUser));
                setIsEditing(false);
                window.location.reload();
            } else {
                alert(data.message || "Failed to update profile");
            }
        } catch (err) {
            console.error(err);
            alert("Something went wrong");
        }
    };

    // --- HEATMAP GENERATOR ---
    // Generates a grid of the last 120 days
    const generateHeatmap = () => {
        const days = [];
        const today = new Date();
        // Create a map of submission dates string -> count
        const submissionMap = {};
        if (user.submissionHistory) {
            user.submissionHistory.forEach(date => {
                const d = new Date(date).toDateString();
                submissionMap[d] = (submissionMap[d] || 0) + 1;
            });
        }

        for (let i = 119; i >= 0; i--) {
            const d = new Date();
            d.setDate(today.getDate() - i);
            const dateStr = d.toDateString();
            const count = submissionMap[dateStr] || 0;

            // Color logic based on count
            let color = "bg-gray-100";
            if (count >= 1) color = "bg-green-200";
            if (count >= 3) color = "bg-green-400";
            if (count >= 5) color = "bg-green-600";

            days.push({ date: dateStr, color, count });
        }
        return days;
    };

    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;
    if (!user) return <div className="h-screen flex items-center justify-center text-red-500">User not found.</div>;

    return (
        <div className="pt-24 pb-12 px-4 lg:px-8 max-w-7xl mx-auto min-h-screen bg-gray-50/30">

            <div className="flex flex-col lg:flex-row gap-8">

                {/* LEFT COLUMN: Identity Card */}
                <div className="w-full lg:w-1/3 space-y-6">
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 relative overflow-hidden">
                        {/* Header Gradient */}
                        <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-r from-slate-900 to-indigo-900"></div>

                        <div className="relative mt-8 mb-4 flex justify-between items-end">
                            <div className="w-24 h-24 rounded-2xl border-4 border-white shadow-lg overflow-hidden bg-white">
                                <img src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-full h-full" alt="profile" />
                            </div>
                            {isOwnProfile ? (
                                <button onClick={() => setIsEditing(true)} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-slate-700 text-xs font-bold rounded-lg transition-colors flex items-center gap-2">
                                    <Edit3 className="w-3.5 h-3.5" /> Edit Profile
                                </button>
                            ) : (
                                <button className="px-6 py-2 bg-slate-900 text-white text-sm font-bold rounded-lg shadow-lg shadow-slate-200">
                                    Follow
                                </button>
                            )}
                        </div>

                        <div className="mb-6">
                            <h1 className="text-2xl font-bold text-slate-900">{user.username}</h1>
                            <p className="text-slate-500">@{user.username.toLowerCase()}</p>
                        </div>

                        {/* Bio */}
                        <div className="mb-6">
                            <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">About</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                {user.bio || "No bio added yet. Click edit to introduce yourself!"}
                            </p>
                        </div>

                        {/* Social Stats */}
                        <div className="flex gap-6 mb-6 py-4 border-y border-gray-100">
                            <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-slate-400" />
                                <span className="font-bold text-slate-900">{user.followers?.length || 0}</span>
                                <span className="text-xs text-slate-500">Followers</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-slate-400" />
                                <span className="font-bold text-slate-900">{user.following?.length || 0}</span>
                                <span className="text-xs text-slate-500">Following</span>
                            </div>
                        </div>

                        {/* Links */}
                        <div className="space-y-3">
                            {user.socials?.github && (
                                <a href={user.socials.github} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-sm text-slate-600 hover:text-slate-900 transition-colors">
                                    <Github className="w-4 h-4" /> <span>{user.socials.github.replace("https://github.com/", "")}</span> <ExternalLink className="w-3 h-3 opacity-50 ml-auto" />
                                </a>
                            )}
                            {user.socials?.linkedin && (
                                <a href={user.socials.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-sm text-slate-600 hover:text-slate-900 transition-colors">
                                    <Linkedin className="w-4 h-4" /> <span>LinkedIn Profile</span> <ExternalLink className="w-3 h-3 opacity-50 ml-auto" />
                                </a>
                            )}
                            {user.socials?.website && (
                                <a href={user.socials.website} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-sm text-slate-600 hover:text-slate-900 transition-colors">
                                    <LinkIcon className="w-4 h-4" /> <span>Portfolio Website</span> <ExternalLink className="w-3 h-3 opacity-50 ml-auto" />
                                </a>
                            )}
                        </div>
                    </div>
                </div>

                {/* CENTER/RIGHT: Stats & Heatmap */}
                <div className="flex-1 space-y-6">

                    {/* 1. HEATMAP SECTION */}
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="font-bold text-slate-900">Submission Heatmap</h3>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                                <span>Less</span>
                                <div className="w-3 h-3 bg-gray-100 rounded-sm"></div>
                                <div className="w-3 h-3 bg-green-200 rounded-sm"></div>
                                <div className="w-3 h-3 bg-green-400 rounded-sm"></div>
                                <div className="w-3 h-3 bg-green-600 rounded-sm"></div>
                                <span>More</span>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                            {generateHeatmap().map((day, i) => (
                                <div
                                    key={i}
                                    className={`w-3.5 h-3.5 rounded-sm ${day.color}`}
                                    title={`${day.count} submissions on ${day.date}`}
                                ></div>
                            ))}
                        </div>
                        <div className="mt-4 text-xs text-slate-400">
                            Showing activity for the last 4 months.
                        </div>
                    </div>

                    {/* 2. STATS GRID */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                            <div className="text-xs text-slate-500 font-bold uppercase mb-1">Easy</div>
                            <div className="text-2xl font-bold text-green-600">{user.easySolved}</div>
                            <div className="text-xs text-slate-400">Problems</div>
                        </div>
                        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                            <div className="text-xs text-slate-500 font-bold uppercase mb-1">Medium</div>
                            <div className="text-2xl font-bold text-yellow-600">{user.mediumSolved}</div>
                            <div className="text-xs text-slate-400">Problems</div>
                        </div>
                        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                            <div className="text-xs text-slate-500 font-bold uppercase mb-1">Hard</div>
                            <div className="text-2xl font-bold text-red-600">{user.hardSolved}</div>
                            <div className="text-xs text-slate-400">Problems</div>
                        </div>
                    </div>

                    {/* EXTERNAL PLATFORMS ROW */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

                        {/* LEETCODE CARD */}
                        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-20 h-20 bg-orange-100 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
                            <div className="relative z-10">
                                <div className="flex items-center gap-3 mb-4">
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/1/19/LeetCode_logo_black.png" className="w-8 h-8 object-contain" alt="lc" />
                                    <div>
                                        <div className="font-bold text-slate-900">LeetCode</div>
                                        <div className="text-xs text-slate-500">Global Rank: {user.platformStats?.leetcode?.ranking || "N/A"}</div>
                                    </div>
                                </div>
                                <div className="flex justify-between items-end">
                                    <div>
                                        <div className="text-3xl font-extrabold text-slate-900">{user.platformStats?.leetcode?.solved || 0}</div>
                                        <div className="text-xs font-bold text-slate-400 uppercase">Solved</div>
                                    </div>
                                    <div className="text-right text-xs space-y-1">
                                        <div className="text-green-600 font-bold">Easy: {user.platformStats?.leetcode?.easy}</div>
                                        <div className="text-yellow-600 font-bold">Med: {user.platformStats?.leetcode?.medium}</div>
                                        <div className="text-red-600 font-bold">Hard: {user.platformStats?.leetcode?.hard}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* CODEFORCES CARD */}
                        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-20 h-20 bg-blue-100 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
                            <div className="relative z-10">
                                <div className="flex items-center gap-3 mb-4">
                                    <img src="https://cdn.iconscout.com/icon/free/png-256/free-code-forces-3628695-3029920.png" className="w-8 h-8 object-contain" alt="cf" />
                                    <div>
                                        <div className="font-bold text-slate-900">Codeforces</div>
                                        <div className="text-xs text-slate-500 capitalize">{user.platformStats?.codeforces?.rank || "Unrated"}</div>
                                    </div>
                                </div>
                                <div className="flex justify-between items-end">
                                    <div>
                                        <div className="text-3xl font-extrabold text-slate-900">{user.platformStats?.codeforces?.rating || 0}</div>
                                        <div className="text-xs font-bold text-slate-400 uppercase">Rating</div>
                                    </div>
                                    {/* Color bar based on rating */}
                                    <div className={`w-3 h-3 rounded-full ${(user.platformStats?.codeforces?.rating || 0) < 1200 ? "bg-gray-400" :
                                        (user.platformStats?.codeforces?.rating || 0) < 1400 ? "bg-green-500" :
                                            (user.platformStats?.codeforces?.rating || 0) < 1600 ? "bg-cyan-500" :
                                                (user.platformStats?.codeforces?.rating || 0) < 1900 ? "bg-blue-600" :
                                                    (user.platformStats?.codeforces?.rating || 0) < 2100 ? "bg-purple-600" :
                                                        (user.platformStats?.codeforces?.rating || 0) < 2400 ? "bg-orange-500" : "bg-red-600"
                                        }`}></div>
                                </div>
                            </div>
                        </div>

                    </div>

                    {/* 3. RECENT ACTIVITY */}
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                        <h3 className="font-bold text-slate-900 mb-4">Recent Submissions</h3>
                        <div className="space-y-4">
                            {/* Since we don't store submission titles in user model yet, we mock this logic or populate it properly in future updates. */}
                            {user.submissionHistory && user.submissionHistory.length > 0 ? (
                                user.submissionHistory.slice(-5).reverse().map((date, i) => (
                                    <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                                        <div className="flex items-center gap-3">
                                            <div className="p-1.5 bg-green-100 rounded-full text-green-600">
                                                <CheckCircle2 className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <div className="text-sm font-bold text-slate-700">Problem Solved</div>
                                                <div className="text-xs text-slate-400">{new Date(date).toLocaleString()}</div>
                                            </div>
                                        </div>
                                        <span className="text-xs font-bold bg-green-50 text-green-600 px-2 py-1 rounded">Accepted</span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-sm text-slate-400 italic">No submissions yet. Go solve some problems!</div>
                            )}
                        </div>
                    </div>

                </div>
            </div>

            {/* --- EDIT PROFILE MODAL --- */}
            {isEditing && (
                <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h2 className="text-lg font-bold text-slate-800">Edit Profile</h2>
                            <button onClick={() => setIsEditing(false)}><X className="w-5 h-5 text-gray-500" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Bio</label>
                                <textarea
                                    rows="3"
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 text-sm"
                                    value={editForm.bio}
                                    onChange={e => setEditForm({ ...editForm, bio: e.target.value })}
                                    placeholder="Tell us about yourself..."
                                ></textarea>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">GitHub URL</label>
                                <input
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 text-sm"
                                    value={editForm.github}
                                    onChange={e => setEditForm({ ...editForm, github: e.target.value })}
                                    placeholder="https://github.com/username"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">LinkedIn URL</label>
                                <input
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 text-sm"
                                    value={editForm.linkedin}
                                    onChange={e => setEditForm({ ...editForm, linkedin: e.target.value })}
                                    placeholder="https://linkedin.com/in/username"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Portfolio Website</label>
                                <input
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 text-sm"
                                    value={editForm.website}
                                    onChange={e => setEditForm({ ...editForm, website: e.target.value })}
                                    placeholder="https://yourname.com"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">LeetCode Username</label>
                                <input
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm"
                                    value={editForm.leetcodeHandle}
                                    onChange={e => setEditForm({ ...editForm, leetcodeHandle: e.target.value })}
                                    placeholder="e.g. neal_wu"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Codeforces Handle</label>
                                <input
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none text-sm"
                                    value={editForm.codeforcesHandle}
                                    onChange={e => setEditForm({ ...editForm, codeforcesHandle: e.target.value })}
                                    placeholder="e.g. tourist"
                                />
                            </div>

                            <button
                                id="saveBtn"
                                onClick={handleUpdateProfile}
                                className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-lg"
                            >
                                Save Changes
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}