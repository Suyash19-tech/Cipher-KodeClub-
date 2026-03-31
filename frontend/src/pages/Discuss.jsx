import React, { useEffect, useState } from "react";
import {
    Search, MessageSquare, Heart, Eye, Plus, X,
    Loader2, TrendingUp, Filter, Hash, Flag, Send, Code2, User
} from "lucide-react";

export default function Discuss() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [activeFilter, setActiveFilter] = useState("Latest");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedTag, setSelectedTag] = useState(null); // Filter by Tag

    // Detailed View State (The "Advanced" part)
    const [selectedPost, setSelectedPost] = useState(null);
    const [commentText, setCommentText] = useState("");

    // New Post Form
    const [newPost, setNewPost] = useState({ title: "", content: "", tags: "" });

    const user = JSON.parse(localStorage.getItem("user"));

    // 🔥 FETCH POSTS
    useEffect(() => {
        fetchPosts();
    }, []);

    const fetchPosts = async () => {
        try {
            const res = await fetch("http://localhost:5001/api/discuss");
            const data = await res.json();
            setPosts(data);
            setLoading(false);
        } catch (err) { console.error(err); }
    };

    const handleUpvote = async (e, id) => {
        e.stopPropagation(); // Prevent opening modal when clicking upvote
        try {
            setPosts(posts.map(p => p._id === id ? { ...p, upvotes: p.upvotes + 1 } : p));
            if (selectedPost && selectedPost._id === id) {
                setSelectedPost({ ...selectedPost, upvotes: selectedPost.upvotes + 1 });
            }
            await fetch(`http://localhost:5001/api/discuss/${id}/upvote`, { method: "PUT" });
        } catch (err) { console.error(err); }
    };

    const handleCreatePost = async () => {
        if (!user) return alert("Login to post!");
        if (!newPost.title || !newPost.content) return alert("Please fill all fields");

        try {
            const res = await fetch("http://localhost:5001/api/discuss", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: newPost.title,
                    content: newPost.content,
                    tags: newPost.tags.split(",").map(t => t.trim()),
                    author: { username: user.username, avatar: user.avatar, rating: user.rating }
                })
            });

            if (res.ok) {
                setShowCreateModal(false);
                setNewPost({ title: "", content: "", tags: "" });
                fetchPosts();
            }
        } catch (err) { alert("Failed to post"); }
    };

    const handleAddComment = async () => {
        if (!user) return alert("Login to comment!");
        if (!commentText.trim()) return;

        try {
            const res = await fetch(`http://localhost:5001/api/discuss/${selectedPost._id}/comment`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    text: commentText,
                    author: { username: user.username, avatar: user.avatar }
                })
            });

            const updatedPost = await res.json();

            // Update UI instantly
            setSelectedPost(updatedPost);
            setPosts(posts.map(p => p._id === updatedPost._id ? updatedPost : p));
            setCommentText("");
        } catch (err) { alert("Failed to comment"); }
    };

    // Filter Logic
    const filteredPosts = posts
        .filter(p => {
            const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesTag = selectedTag ? p.tags.includes(selectedTag) : true;
            return matchesSearch && matchesTag;
        })
        .sort((a, b) => activeFilter === "Top" ? b.upvotes - a.upvotes : new Date(b.createdAt) - new Date(a.createdAt));

    return (
        <div className="pt-24 pb-12 px-4 lg:px-8 max-w-7xl mx-auto min-h-screen bg-gray-50/50">

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

                {/* LEFT SIDEBAR */}
                <div className="hidden lg:block space-y-6">
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sticky top-24">
                        <div className="flex items-center gap-2 mb-4 px-2">
                            <div className="p-1.5 bg-indigo-100 rounded-lg"><Filter className="w-4 h-4 text-indigo-600" /></div>
                            <span className="font-bold text-slate-700">Filters</span>
                        </div>
                        <nav className="space-y-1">
                            {["Latest", "Top"].map(filter => (
                                <button key={filter} onClick={() => setActiveFilter(filter)} className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeFilter === filter ? "bg-slate-100 text-slate-900" : "text-slate-500 hover:bg-gray-50"}`}>
                                    <span>{filter} Posts</span>
                                    {activeFilter === filter && <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>}
                                </button>
                            ))}
                        </nav>

                        <div className="mt-8 mb-4 px-2 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-pink-100 rounded-lg"><Hash className="w-4 h-4 text-pink-600" /></div>
                                <span className="font-bold text-slate-700">Tags</span>
                            </div>
                            {selectedTag && <button onClick={() => setSelectedTag(null)} className="text-[10px] text-red-500 font-bold hover:underline">Clear</button>}
                        </div>
                        <div className="flex flex-wrap gap-2 px-1">
                            {["Interview", "DP", "Google", "Amazon", "Resume", "General"].map(tag => (
                                <span key={tag} onClick={() => setSelectedTag(tag)} className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors border ${selectedTag === tag ? "bg-pink-50 text-pink-600 border-pink-200" : "bg-gray-50 text-gray-600 border-transparent hover:bg-gray-100"}`}>
                                    #{tag}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

                {/* CENTER: FEED */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
                        <div className="relative w-full sm:w-auto flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input type="text" placeholder="Search topics..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-50 transition-all shadow-sm" />
                        </div>
                        <button onClick={() => user ? setShowCreateModal(true) : alert("Please login first!")} className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-lg shadow-slate-200">
                            <Plus className="w-4 h-4" /> New Discussion
                        </button>
                    </div>

                    {/* Post List */}
                    <div className="space-y-4">
                        {loading ? <div className="text-center py-10"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" /></div> : filteredPosts.length === 0 ? (
                            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
                                <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                                <p className="text-gray-500 font-medium">No discussions found.</p>
                            </div>
                        ) : (
                            filteredPosts.map((post) => (
                                <div key={post._id} onClick={() => setSelectedPost(post)} className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all group overflow-hidden flex cursor-pointer">
                                    <div className="w-12 bg-gray-50 border-r border-gray-100 flex flex-col items-center py-4 gap-1">
                                        <button onClick={(e) => handleUpvote(e, post._id)} className="p-1 rounded hover:bg-gray-200 text-gray-400 hover:text-orange-500 transition-colors"><TrendingUp className="w-5 h-5" /></button>
                                        <span className="font-bold text-sm text-slate-700">{post.upvotes}</span>
                                    </div>
                                    <div className="flex-1 p-5">
                                        <div className="flex items-center gap-2 mb-2">
                                            <img src={post.author?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.author?.username}`} className="w-5 h-5 rounded-full" alt="av" />
                                            <span className="text-xs font-bold text-slate-700">{post.author?.username}</span>
                                            {post.author?.rating && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 rounded font-bold">{post.author.rating}</span>}
                                            <span className="text-xs text-gray-400">• {new Date(post.createdAt).toLocaleDateString()}</span>
                                        </div>
                                        <h3 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-indigo-600 transition-colors">{post.title}</h3>
                                        <p className="text-slate-600 text-sm line-clamp-2 leading-relaxed mb-4 font-normal">{post.content}</p>
                                        <div className="flex items-center justify-between border-t border-gray-50 pt-3 mt-1">
                                            <div className="flex items-center gap-2">
                                                {post.tags.map((tag, i) => tag && <span key={i} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wide rounded-md">{tag}</span>)}
                                            </div>
                                            <div className="flex items-center gap-4 text-xs font-medium text-gray-400">
                                                <div className="flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5" /> {post.comments?.length || 0} Comments</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* RIGHT SIDEBAR: Guidelines */}
                <div className="hidden lg:block">
                    <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-2xl shadow-lg p-6 text-white sticky top-24">
                        <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-4">
                            <Flag className="w-5 h-5 text-yellow-400" />
                            <h3 className="font-bold">Posting Guidelines</h3>
                        </div>
                        <ul className="space-y-3 text-sm text-indigo-100/80 leading-relaxed">
                            <li className="flex gap-2"><span className="text-indigo-400 font-bold">1.</span> Be respectful and kind.</li>
                            <li className="flex gap-2"><span className="text-indigo-400 font-bold">2.</span> Search before posting.</li>
                            <li className="flex gap-2"><span className="text-indigo-400 font-bold">3.</span> Use clear titles and tags.</li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* --- CREATE POST MODAL --- */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h2 className="text-lg font-bold text-slate-800">Create Discussion</h2>
                            <button onClick={() => setShowCreateModal(false)}><X className="w-5 h-5 text-gray-500" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <input className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500" placeholder="Title" value={newPost.title} onChange={e => setNewPost({ ...newPost, title: e.target.value })} autoFocus />
                            <input className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500" placeholder="Tags (e.g. DP, Arrays)" value={newPost.tags} onChange={e => setNewPost({ ...newPost, tags: e.target.value })} />
                            <textarea rows="6" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 resize-none" placeholder="Content..." value={newPost.content} onChange={e => setNewPost({ ...newPost, content: e.target.value })}></textarea>
                            <button onClick={handleCreatePost} className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800">Post</button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- DETAILED VIEW MODAL (ADVANCED) --- */}
            {selectedPost && (
                <div className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-0 md:p-6 backdrop-blur-md animate-in zoom-in-95">
                    <div className="bg-white w-full max-w-4xl h-full md:h-auto md:max-h-[90vh] md:rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden relative">
                        <button onClick={() => setSelectedPost(null)} className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200 z-10"><X className="w-5 h-5 text-gray-600" /></button>

                        {/* Left: Original Post */}
                        <div className="w-full md:w-3/5 p-8 overflow-y-auto bg-white">
                            <div className="flex items-center gap-3 mb-6">
                                <img src={selectedPost.author?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedPost.author?.username}`} className="w-10 h-10 rounded-full" alt="av" />
                                <div>
                                    <h3 className="font-bold text-slate-900">{selectedPost.author?.username}</h3>
                                    <div className="flex gap-2 text-xs text-gray-500">
                                        <span>{new Date(selectedPost.createdAt).toLocaleDateString()}</span>
                                        <span>•</span>
                                        <span>{selectedPost.views || 0} Views</span>
                                    </div>
                                </div>
                            </div>
                            <h1 className="text-2xl font-extrabold text-slate-900 mb-4 leading-tight">{selectedPost.title}</h1>
                            <div className="flex gap-2 mb-6">
                                {selectedPost.tags.map((tag, i) => tag && <span key={i} className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-md uppercase">{tag}</span>)}
                            </div>
                            <div className="prose prose-slate text-slate-700 leading-relaxed whitespace-pre-wrap">
                                {selectedPost.content}
                            </div>
                        </div>

                        {/* Right: Comments Section */}
                        <div className="w-full md:w-2/5 bg-gray-50 border-l border-gray-200 flex flex-col">
                            <div className="p-4 border-b border-gray-200 bg-white flex items-center gap-2">
                                <MessageSquare className="w-4 h-4 text-slate-500" />
                                <span className="font-bold text-slate-700">{selectedPost.comments?.length || 0} Comments</span>
                            </div>

                            {/* Comment List */}
                            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                {selectedPost.comments?.length === 0 ? (
                                    <div className="text-center py-10 text-gray-400 italic">No comments yet. Be the first!</div>
                                ) : (
                                    selectedPost.comments.map((comment, i) => (
                                        <div key={i} className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                                            <div className="flex items-center gap-2 mb-2">
                                                <img src={comment.author?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.author?.username}`} className="w-6 h-6 rounded-full" alt="av" />
                                                <span className="text-xs font-bold text-slate-800">{comment.author?.username}</span>
                                                <span className="text-[10px] text-gray-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                                            </div>
                                            <p className="text-sm text-slate-600 pl-8">{comment.text}</p>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Add Comment Input */}
                            <div className="p-4 border-t border-gray-200 bg-white">
                                <div className="relative">
                                    <textarea
                                        rows="1" // Auto expand could be added here
                                        placeholder="Write a comment..."
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-4 pr-12 py-3 text-sm outline-none focus:border-indigo-500 resize-none"
                                        value={commentText}
                                        onChange={e => setCommentText(e.target.value)}
                                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAddComment(); } }}
                                    ></textarea>
                                    <button
                                        onClick={handleAddComment}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}