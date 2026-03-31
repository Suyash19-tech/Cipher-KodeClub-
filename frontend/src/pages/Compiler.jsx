import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Editor from "@monaco-editor/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
    Play, Send, Loader2, ChevronUp, ChevronDown,
    Code2, FileText, CheckCircle2, XCircle, Compass,
    Terminal, RefreshCw, AlertTriangle,
    Lock, ThumbsUp, MessageSquare, Clock,
    PenTool, X, Plus, Eye, Eraser, Trash2,
    Star, Share2, ChevronRight, Tag, Lightbulb,
    GripHorizontal // Added back for the resize handle
} from "lucide-react";

export default function Compiler() {
    const { id } = useParams();
    const navigate = useNavigate();

    // --- STATES ---
    const user = JSON.parse(localStorage.getItem("user"));
    const [problem, setProblem] = useState(null);
    const [code, setCode] = useState("// Loading...");
    const [language, setLanguage] = useState("java");

    // UI States
    const [activeLeftTab, setActiveLeftTab] = useState("Description");
    const [activeRightTab, setActiveRightTab] = useState("Result");
    const [isConsoleOpen, setIsConsoleOpen] = useState(true);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [activeTestCaseId, setActiveTestCaseId] = useState(0);
    const [showEditorial, setShowEditorial] = useState(false);
    const [showWhiteboard, setShowWhiteboard] = useState(false);
    const [liked, setLiked] = useState(false);
    const [starred, setStarred] = useState(false);

    // Submission Viewer State
    const [viewSubmission, setViewSubmission] = useState(null);

    // Resizers (Restored Original Logic)
    const [leftWidth, setLeftWidth] = useState(50);
    const [consoleHeight, setConsoleHeight] = useState(300); // Restored State
    const isDraggingLeft = useRef(false);
    const isDraggingConsole = useRef(false); // Restored Ref

    // Execution & Data
    const [output, setOutput] = useState(null);
    const [verdict, setVerdict] = useState(null);
    const [submissions, setSubmissions] = useState([]);
    const [solutions, setSolutions] = useState([]);
    const [seconds, setSeconds] = useState(0);

    const LANGUAGES = {
        java: { id: 62, name: "Java", icon: "☕", default: "class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your code here\n        return new int[]{};\n    }\n}" },
        python: { id: 71, name: "Python", icon: "🐍", default: "class Solution:\n    def twoSum(self, nums, target):\n        # Write your code here\n        pass" },
        cpp: { id: 54, name: "C++", icon: "🚀", default: "class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        \n    }\n};" },
        javascript: { id: 63, name: "JS", icon: "📜", default: "class Solution {\n    twoSum(nums, target) {\n        \n    }\n}" }
    };

    // --- FETCH DATA ---
    useEffect(() => {
        const fetchAll = async () => {
            try {
                // Mocking fetch 
                const pRes = await fetch(`http://localhost:5001/api/problems/${id}`);
                const pData = await pRes.json();
                setProblem(pData);

                const savedCode = localStorage.getItem(`code_${id}_${language}`);
                setCode(savedCode || pData.starterCode?.[language] || LANGUAGES[language].default);

                const solRes = await fetch(`http://localhost:5001/api/solutions/${id}?sort=upvotes`);
                if (solRes.ok) setSolutions(await solRes.json());

                if (user && user._id) {
                    const sRes = await fetch(`http://localhost:5001/api/run/submissions?problemId=${id}&userId=${user._id}`);
                    if (sRes.ok) setSubmissions(await sRes.json());
                }

            } catch (err) {
                console.error(err);
                // Fallback Data
                setProblem({
                    title: "Two Sum",
                    difficulty: "Easy",
                    description: "Given an array of integers `nums` and an integer `target`, return *indices* of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have **exactly one solution**, and you may not use the same element twice.\n\n### Example 1:\n```\nInput: nums = [2,7,11,15], target = 9\nOutput: [0,1]\nExplanation: Because nums[0] + nums[1] == 9, we return [0, 1].\n```\n\n### Constraints:\n* `2 <= nums.length <= 10^4`\n* `-10^9 <= nums[i] <= 10^9`\n* `-10^9 <= target <= 10^9`",
                    exampleTestCases: [{ input: "nums = [2,7,11,15], target = 9", output: "[0,1]" }],
                    acceptance: "48.5%"
                });
            }
            finally { setLoading(false); }
        };
        fetchAll();
    }, [id, language]);

    useEffect(() => {
        const interval = setInterval(() => setSeconds(s => s + 1), 1000);
        return () => clearInterval(interval);
    }, []);

    // --- AUTO-SAVE CODE ---
    const handleCodeChange = (newCode) => {
        setCode(newCode);
        localStorage.setItem(`code_${id}_${language}`, newCode);
    };

    // --- EXECUTE CODE ---
    const handleExecute = async (mode) => {
        setProcessing(true);
        setVerdict(null);

        // Fix: Auto-open console
        if (mode === "run") {
            setIsConsoleOpen(true);
            setActiveRightTab("Result");
            setOutput(null);
        }
        try {
            const res = await fetch("http://localhost:5001/api/run/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    problemId: id,
                    languageId: LANGUAGES[language].id,
                    sourceCode: code,
                    mode: mode,
                    userId: user?._id || null
                })
            });
            const data = await res.json();

            if (mode === "run") setOutput(data);
            else {
                setVerdict(data);
                if (user && user._id) {
                    const sRes = await fetch(`http://localhost:5001/api/run/submissions?problemId=${id}&userId=${user._id}`);
                    if (sRes.ok) setSubmissions(await sRes.json());
                }
                if (data.status === "Accepted") setActiveLeftTab("Submissions");
                if (data.status === "Accepted" && user && user.username) {
                    try {
                        const uRes = await fetch(`http://localhost:5001/api/users/${user.username}`);
                        const uData = await uRes.json();
                        if (uData && uData.username) {
                            localStorage.setItem("user", JSON.stringify({ ...user, heatmap: uData.heatmap }));
                        }
                    } catch (e) { }
                }
            }
        } catch (err) { console.error(err); }
        setProcessing(false);
    };

    const handleLike = async () => {
        try {
            if (!user || !user._id) return;
            const res = await fetch(`http://localhost:5001/api/problems/${id}/like`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: user._id })
            });
            const data = await res.json();
            setLiked(data.liked);
            setProblem(p => ({ ...p, likes: data.likes }));
        } catch (e) { console.error(e); }
    };

    const handleStar = async () => {
        try {
            if (!user || !user._id) return;
            const res = await fetch(`http://localhost:5001/api/problems/${id}/star`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: user._id })
            });
            const data = await res.json();
            setStarred(data.starred);
        } catch (e) { console.error(e); }
    };

    const handleShare = async () => {
        try {
            const res = await fetch(`http://localhost:5001/api/problems/${id}/share`);
            const data = await res.json();
            const url = data.url || window.location.href;
            if (navigator.share) {
                await navigator.share({ title: problem?.title || "Problem", url });
            } else {
                await navigator.clipboard.writeText(url);
                alert("Link copied to clipboard");
            }
        } catch (e) { console.error(e); }
    };

    const handlePostSolution = async () => {
        const title = prompt("Enter Solution Title:");
        if (!title) return;
        const intuition = prompt("Enter intuition/approach (Markdown allowed):") || "";
        await fetch("http://localhost:5001/api/solutions/add", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ problemId: id, title: title, code: code, intuition, language: LANGUAGES[language].name, username: "User" })
        });
        const solRes = await fetch(`http://localhost:5001/api/solutions/${id}?sort=upvotes`);
        setSolutions(await solRes.json());
    };
    const toggleSolutionLike = async (solutionId) => {
        if (!user || !user._id) return;
        const res = await fetch(`http://localhost:5001/api/solutions/${solutionId}/like`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user._id })
        });
        const data = await res.json();
        setSolutions(prev => prev.map(s => s._id === solutionId ? { ...s, votes: data.votes } : s));
    };

    // --- RESIZERS (Restored Logic) ---
    useEffect(() => {
        const handleMove = (e) => {
            if (isDraggingLeft.current) {
                setLeftWidth((e.clientX / window.innerWidth) * 100);
            }
            if (isDraggingConsole.current) {
                // Calculate height based on mouse position from bottom
                const newHeight = window.innerHeight - e.clientY;
                if (newHeight > 40 && newHeight < window.innerHeight - 100) {
                    setConsoleHeight(newHeight);
                }
            }
        };
        const handleUp = () => {
            isDraggingLeft.current = false;
            isDraggingConsole.current = false;
        };
        document.addEventListener("mousemove", handleMove);
        document.addEventListener("mouseup", handleUp);
        return () => {
            document.removeEventListener("mousemove", handleMove);
            document.removeEventListener("mouseup", handleUp);
        };
    }, []);

    const displayTestCases = problem ? (problem.exampleTestCases || problem.testCases || []) : [];

    if (loading) return <div className="fixed inset-0 bg-[#09090b] flex items-center justify-center"><Loader2 className="animate-spin text-emerald-500 w-10 h-10" /></div>;

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#09090b] text-zinc-300 font-sans selection:bg-emerald-500/20 selection:text-emerald-200">

            {/* HEADER */}
            <div className="h-12 bg-[#09090b] border-b border-white/5 flex items-center justify-between px-4 z-20 shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate("/explore")} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-xs font-medium">
                        <Compass className="w-4 h-4" /> Problem List
                    </button>
                    <div className="h-4 w-px bg-white/10"></div>
                    <span className="font-bold text-white text-sm tracking-tight truncate max-w-[200px]">{problem.title}</span>
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-4">
                    <div className="text-xs text-zinc-400 font-mono bg-[#111] px-2 py-1 rounded">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</div>
                    <button onClick={() => handleExecute("run")} disabled={processing} className="flex items-center gap-2 px-4 py-1.5 bg-[#18181b] hover:bg-[#27272a] rounded-md text-xs font-bold uppercase border border-white/5 transition-colors">
                        {processing && activeRightTab === "Result" ? <Loader2 className="animate-spin w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />} Run
                    </button>
                    <button onClick={() => handleExecute("submit")} disabled={processing} className="flex items-center gap-2 px-5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-xs font-bold uppercase shadow-lg shadow-emerald-500/20 transition-colors">
                        {processing && activeRightTab !== "Result" ? <Loader2 className="animate-spin w-3 h-3" /> : <Send className="w-3 h-3" />} Submit
                    </button>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={() => setShowWhiteboard(true)} className="p-1.5 hover:bg-white/10 rounded-md text-zinc-400 hover:text-white transition-colors"><PenTool className="w-4 h-4" /></button>
                    <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-[10px]">S</div>
                </div>
            </div>

            {/* BODY */}
            <div className="flex-1 flex overflow-hidden relative">

                {/* 👈 LEFT PANEL */}
                <div style={{ width: `${leftWidth}%` }} className="flex flex-col bg-[#09090b] border-r border-white/5 min-w-[350px]">
                    <div className="flex items-center h-10 px-2 gap-4 bg-[#09090b] border-b border-white/5 overflow-x-auto no-scrollbar">
                        {["Description", "Editorial", "Solutions", "Submissions"].map(tab => (
                            <button key={tab} onClick={() => setActiveLeftTab(tab)} className={`flex items-center text-[11px] font-medium gap-1.5 h-full border-b-[2px] px-1 transition-all ${activeLeftTab === tab ? "border-emerald-500 text-white" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
                                {tab === "Description" && <FileText className="w-3.5 h-3.5" />}
                                {tab === "Editorial" && <Lock className="w-3.5 h-3.5" />}
                                {tab === "Solutions" && <MessageSquare className="w-3.5 h-3.5" />}
                                {tab === "Submissions" && <Clock className="w-3.5 h-3.5" />}
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 relative bg-[#09090b]">

                        {/* DESCRIPTION */}
                        {activeLeftTab === "Description" && (
                            <div className="p-6 animate-in fade-in duration-300">
                                <div className="flex justify-between items-start mb-4">
                                    <h1 className="text-2xl font-extrabold text-white tracking-tight">{problem.title}</h1>
                                </div>
                                <div className="flex items-center gap-4 mb-6 text-xs text-zinc-500 font-medium">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-opacity-10 ${problem.difficulty === "Easy" ? "border-emerald-500/20 bg-emerald-500 text-emerald-400" :
                                        problem.difficulty === "Medium" ? "border-amber-500/20 bg-amber-500 text-amber-400" :
                                            "border-rose-500/20 bg-rose-500 text-rose-400"
                                        }`}>{problem.difficulty}</span>
                                    <span className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                        <span>Acceptance: {typeof problem.acceptanceRate === "number" ? `${problem.acceptanceRate}%` : (problem.acceptance || "48.5%")}</span>
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 mb-8 border-b border-white/5 pb-4">
                                    <button onClick={handleLike} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${liked ? "bg-white/10 text-emerald-400" : "bg-[#18181b] text-zinc-400 hover:bg-[#27272a] hover:text-white"}`}>
                                        <ThumbsUp className={`w-3.5 h-3.5 ${liked ? "fill-emerald-400" : ""}`} /> {problem?.likes ?? 0}
                                    </button>
                                    <button onClick={handleStar} className={`p-1.5 rounded-lg transition-all ${starred ? "text-amber-400 bg-amber-400/10" : "text-zinc-400 hover:bg-[#27272a] hover:text-white"}`}>
                                        <Star className={`w-4 h-4 ${starred ? "fill-amber-400" : ""}`} />
                                    </button>
                                    <button onClick={handleShare} className="p-1.5 rounded-lg text-zinc-400 hover:bg-[#27272a] hover:text-white transition-all">
                                        <Share2 className="w-4 h-4" />
                                    </button>
                                    <button className="p-1.5 rounded-lg text-zinc-400 hover:bg-[#27272a] hover:text-white transition-all">
                                        <AlertTriangle className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="text-sm text-zinc-300 leading-7 font-sans space-y-6 description-content">
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm]}
                                        components={{
                                            p: ({ node, ...props }) => <p className="text-zinc-300 font-normal leading-relaxed mb-4" {...props} />,
                                            h1: ({ node, ...props }) => <h1 className="text-xl font-bold text-white mt-8 mb-4 flex items-center gap-2 before:content-[''] before:block before:w-1 before:h-5 before:bg-emerald-500 before:rounded-full" {...props} />,
                                            h2: ({ node, ...props }) => <h2 className="text-lg font-bold text-white mt-6 mb-3" {...props} />,
                                            h3: ({ node, ...props }) => <h3 className="text-sm font-bold text-zinc-100 mt-6 mb-2 uppercase tracking-wide" {...props} />,
                                            strong: ({ node, ...props }) => <strong className="font-semibold text-white" {...props} />,
                                            ul: ({ node, ...props }) => <ul className="list-disc pl-5 space-y-1.5 my-4 text-zinc-400" {...props} />,
                                            li: ({ node, ...props }) => <li className="pl-1 marker:text-zinc-600" {...props} />,
                                            a: ({ node, ...props }) => <a className="text-emerald-400 hover:underline hover:text-emerald-300" {...props} />,
                                            code({ node, inline, className, children, ...props }) {
                                                const match = /language-(\w+)/.exec(className || '');
                                                const isInline = inline || (!match && !String(children).includes('\n'));
                                                if (isInline) {
                                                    return (
                                                        <span className="font-mono text-[13px] text-zinc-200 bg-[#1e1e20] px-1.5 py-0.5 rounded border border-white/5 mx-0.5">
                                                            {children}
                                                        </span>
                                                    );
                                                }
                                                return (
                                                    <div className="relative group my-5">
                                                        <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <div className="text-[10px] text-zinc-500 bg-black/50 px-2 py-1 rounded">Copy</div>
                                                        </div>
                                                        <div className="bg-[#18181b] border border-white/5 rounded-lg overflow-hidden">
                                                            <div className="flex items-center gap-1.5 px-4 py-2 border-b border-white/5 bg-[#121214]">
                                                                <div className="w-2.5 h-2.5 rounded-full bg-red-500/20"></div>
                                                                <div className="w-2.5 h-2.5 rounded-full bg-amber-500/20"></div>
                                                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/20"></div>
                                                            </div>
                                                            <div className="p-4 overflow-x-auto">
                                                                <code className="text-zinc-300 font-mono text-[13px] whitespace-pre block leading-relaxed" {...props}>
                                                                    {children}
                                                                </code>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            },
                                            pre: ({ node, ...props }) => <div {...props} />
                                        }}
                                    >
                                        {problem.description}
                                    </ReactMarkdown>
                                </div>
                                <div className="mt-12 space-y-4">
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                                            <Tag className="w-3.5 h-3.5" /> Related Topics
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {["Array", "Hash Table", "Two Pointers"].map(tag => (
                                                <span key={tag} className="px-3 py-1 rounded-full bg-[#18181b] border border-white/5 text-xs text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="pt-6 border-t border-white/5">
                                        <div className="group cursor-pointer">
                                            <div className="flex items-center justify-between text-xs font-bold text-zinc-400 uppercase tracking-wider hover:text-white transition-colors">
                                                <div className="flex items-center gap-2">
                                                    <Lightbulb className="w-3.5 h-3.5" /> Hint 1
                                                </div>
                                                <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="h-10"></div>
                                </div>
                            </div>
                        )}

                        {activeLeftTab === "Editorial" && (
                            <div className="flex flex-col items-center justify-center h-full text-zinc-500">
                                {problem.editorial ? (
                                    !showEditorial ? (
                                        <div className="text-center space-y-4">
                                            <Lock className="w-10 h-10 mx-auto opacity-30" />
                                            <button onClick={() => setShowEditorial(true)} className="px-5 py-2 bg-zinc-800 text-zinc-200 hover:text-white rounded-full text-xs font-medium transition-colors">Unlock Editorial</button>
                                        </div>
                                    ) : <ReactMarkdown className="prose prose-invert text-sm max-w-none p-6">{problem.editorial}</ReactMarkdown>
                                ) : "No Editorial Available"}
                            </div>
                        )}

                        {activeLeftTab === "Solutions" && (
                            <div className="p-6 space-y-3 animate-in fade-in">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-white font-bold text-sm">Community</h3>
                                    <button onClick={handlePostSolution} className="text-[10px] bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded text-white transition-colors flex items-center gap-1"><Plus className="w-3 h-3" /> Post</button>
                                </div>
                                {solutions.length === 0 ? <p className="text-zinc-500 text-xs text-center mt-10">No solutions yet.</p> :
                                    solutions.map((sol, i) => (
                                        <div key={i} className="bg-[#121214] border border-white/5 p-4 rounded-lg hover:border-zinc-700 transition-all">
                                            <div className="flex items-center justify-between">
                                                <h4 className="font-bold text-zinc-200 text-sm mb-1">{sol.title}</h4>
                                                <button onClick={() => toggleSolutionLike(sol._id)} className="text-[10px] px-2 py-1 rounded bg-white/5 hover:bg-white/10">
                                                    ▲ {sol.votes || 0}
                                                </button>
                                            </div>
                                            <div className="text-[10px] text-zinc-500 flex gap-2 mb-2">
                                                <span className="bg-white/5 px-1.5 py-0.5 rounded">{sol.language}</span>
                                                <span>by {sol.username}</span>
                                            </div>
                                        </div>
                                    ))
                                }
                            </div>
                        )}

                        {activeLeftTab === "Submissions" && (
                            <div className="p-6 space-y-1 animate-in fade-in">
                                {submissions.length === 0 ? <p className="text-zinc-500 text-xs text-center mt-10">No submissions.</p> :
                                    submissions.map((sub, i) => (
                                        <div key={i} onClick={() => setCode(sub.code)} className="flex items-center justify-between p-3 rounded-lg hover:bg-zinc-800/50 cursor-pointer transition-colors group">
                                            <div className="flex flex-col">
                                                <span className={`text-xs font-bold ${sub.status === "Accepted" ? "text-emerald-500" : "text-rose-500"}`}>{sub.status}</span>
                                                <span className="text-[10px] text-zinc-500">{new Date(sub.createdAt).toLocaleDateString()}</span>
                                            </div>
                                            <div className="flex items-center gap-3 text-zinc-600 group-hover:text-zinc-400">
                                                <span className="text-[10px] font-mono bg-white/5 px-1.5 rounded">{sub.language}</span>
                                                <Eye className="w-3.5 h-3.5" />
                                            </div>
                                        </div>
                                    ))
                                }
                            </div>
                        )}
                    </div>
                </div>

                <div className="w-1.5 bg-[#09090b] hover:bg-emerald-500/20 cursor-col-resize transition-colors z-30" onMouseDown={() => { isDraggingLeft.current = true; }} />

                {/* 👉 RIGHT PANEL */}
                <div className="flex-1 flex flex-col bg-[#09090b] min-w-0 relative">

                    {/* LANGUAGE BAR */}
                    <div className="h-10 bg-[#09090b] border-b border-white/5 flex items-center justify-between px-4 shrink-0">
                        <div className="flex items-center gap-2">
                            <Code2 className="w-3.5 h-3.5 text-emerald-500" />
                            <select value={language} onChange={e => setLanguage(e.target.value)} className="bg-transparent text-zinc-300 text-xs font-medium outline-none cursor-pointer hover:text-white">
                                {Object.keys(LANGUAGES).map(k => <option key={k} value={k}>{LANGUAGES[k].name}</option>)}
                            </select>
                        </div>
                        <RefreshCw className="w-3.5 h-3.5 text-zinc-500 cursor-pointer hover:text-white transition-colors" onClick={() => setCode(LANGUAGES[language].default)} />
                    </div>

                    {/* EDITOR */}
                    <div className="flex-1 relative">
                        <Editor
                            height="100%"
                            theme="vs-dark"
                            language={language === "java" ? "java" : "cpp"}
                            value={code}
                            onChange={handleCodeChange}
                            options={{
                                fontSize: 13,
                                fontFamily: "'JetBrains Mono', monospace",
                                minimap: { enabled: false },
                                padding: { top: 16 },
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
                                renderLineHighlight: "none"
                            }}
                        />
                    </div>

                    {/* 🛠️ CONSOLE (RESTORING RESIZABLE BEHAVIOR) */}
                    <div
                        className="flex flex-col bg-[#09090b] border-t border-white/5 shrink-0 transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
                        style={{ height: isConsoleOpen ? `${consoleHeight}px` : '40px' }}
                    >
                        {/* Resizer Handle */}
                        <div
                            className="h-1 bg-transparent hover:bg-emerald-500/50 cursor-ns-resize absolute top-0 left-0 right-0 z-10"
                            onMouseDown={(e) => { e.preventDefault(); isDraggingConsole.current = true; }}
                        />

                        {/* Console Header */}
                        <div className="h-10 flex items-center justify-between px-4 cursor-pointer hover:bg-white/[0.02] border-b border-white/5 select-none shrink-0" onClick={() => setIsConsoleOpen(!isConsoleOpen)}>
                            <div className="flex items-center gap-6">
                                <div className="flex items-center gap-2 text-xs font-bold text-zinc-400">
                                    <Terminal className="w-3.5 h-3.5" /> <span>Console</span>
                                </div>
                                <div className={`flex gap-4 transition-opacity duration-200 ${isConsoleOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                                    <button onClick={(e) => { e.stopPropagation(); setActiveRightTab("Testcase"); }} className={`text-[11px] font-bold uppercase transition-colors ${activeRightTab === "Testcase" ? "text-white" : "text-zinc-500 hover:text-zinc-300"}`}>Testcase</button>
                                    <button onClick={(e) => { e.stopPropagation(); setActiveRightTab("Result"); }} className={`text-[11px] font-bold uppercase transition-colors ${activeRightTab === "Result" ? "text-white" : "text-zinc-500 hover:text-zinc-300"}`}>Result</button>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {/* Grip Icon to hint resizing */}
                                {isConsoleOpen && <GripHorizontal className="w-4 h-4 text-zinc-700 rotate-90" />}
                                {isConsoleOpen ? <ChevronDown className="w-4 h-4 text-zinc-500" /> : <ChevronUp className="w-4 h-4 text-zinc-500" />}
                            </div>
                        </div>

                        <div className={`flex-1 overflow-hidden bg-[#09090b] flex ${!isConsoleOpen && 'hidden'}`}>
                            {/* Tabs Sidebar */}
                            <div className="w-28 bg-[#09090b] flex flex-col border-r border-white/5 pt-2">
                                <button onClick={() => setActiveRightTab("Testcase")} className={`text-left px-4 py-2.5 text-[11px] font-medium border-l-2 transition-all ${activeRightTab === "Testcase" ? "border-emerald-500 text-white bg-white/[0.03]" : "border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.02]"}`}>Testcase</button>
                                <button onClick={() => setActiveRightTab("Result")} className={`text-left px-4 py-2.5 text-[11px] font-medium border-l-2 transition-all ${activeRightTab === "Result" ? "border-emerald-500 text-white bg-white/[0.03]" : "border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.02]"}`}>Test Result</button>
                            </div>

                            <div className="flex-1 p-5 overflow-y-auto">
                                {activeRightTab === "Testcase" && (
                                    <div className="space-y-4">
                                        <div className="flex gap-2">
                                            {displayTestCases.map((_, i) => (
                                                <button key={i} onClick={() => setActiveTestCaseId(i)} className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all border ${activeTestCaseId === i ? "bg-zinc-800 text-white border-white/10" : "bg-transparent text-zinc-500 border-transparent hover:bg-zinc-800"}`}>Case {i + 1}</button>
                                            ))}
                                        </div>
                                        <div>
                                            <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1.5 block tracking-wider">Input</label>
                                            <div className="bg-[#121214] p-3 rounded-lg border border-white/5 text-sm font-mono text-zinc-300 shadow-inner">{displayTestCases[activeTestCaseId]?.input}</div>
                                        </div>
                                    </div>
                                )}

                                {activeRightTab === "Result" && (
                                    <div>
                                        {output ? (
                                            output.status === "Error" ? (
                                                <div className="text-rose-400 text-xs font-mono bg-rose-950/20 p-4 rounded-lg border border-rose-900/30 whitespace-pre-wrap">{output.message}</div>
                                            ) : (
                                                <div className="space-y-5">
                                                    <div className={`text-sm font-bold flex items-center gap-2 ${output.status === "Accepted" ? "text-emerald-500" : "text-rose-500"}`}>
                                                        {output.status === "Accepted" ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                                                        {output.status}
                                                    </div>

                                                    <div className="flex gap-2">
                                                        {displayTestCases.map((_, i) => (
                                                            <button key={i} onClick={() => setActiveTestCaseId(i)} className={`px-3 py-1.5 rounded-md text-[11px] font-medium flex items-center gap-2 transition-all ${activeTestCaseId === i ? "bg-zinc-800 text-white" : "bg-transparent text-zinc-500 hover:bg-zinc-800"}`}>
                                                                <div className={`w-1.5 h-1.5 rounded-full ${output.failedCase && output.failedCase.input.trim() === displayTestCases[i].input.trim() ? "bg-rose-500" : "bg-emerald-500"}`}></div>
                                                                Case {i + 1}
                                                            </button>
                                                        ))}
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-4">
                                                        <div>
                                                            <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1.5 block tracking-wider">Your Output</label>
                                                            <div className={`p-3 rounded-lg border text-sm font-mono ${output.status === "Accepted" ? "bg-[#121214] border-white/5 text-zinc-300" : "bg-rose-950/10 border-rose-900/30 text-rose-300"}`}>{output.failedCase ? output.failedCase.actual : displayTestCases[activeTestCaseId]?.output}</div>
                                                        </div>
                                                        <div>
                                                            <label className="text-[10px] text-zinc-500 uppercase font-bold mb-1.5 block tracking-wider">Expected</label>
                                                            <div className="bg-[#121214] p-3 rounded-lg border border-white/5 text-sm font-mono text-zinc-300">{displayTestCases[activeTestCaseId]?.output}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        ) : <div className="text-zinc-600 text-xs mt-12 text-center flex flex-col items-center"><Terminal className="w-6 h-6 mb-2 opacity-50" />Run code to see results</div>}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* WHITEBOARD OVERLAY */}
            {showWhiteboard && <WhiteboardOverlay onClose={() => setShowWhiteboard(false)} />}

            {/* VERDICT MODAL */}
            {verdict && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center animate-in fade-in duration-300">
                    <div className="bg-[#09090b] border border-white/10 p-8 rounded-2xl shadow-2xl text-center max-w-sm w-full">
                        <div className={`w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center border-4 ${verdict.status === "Accepted" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" : "bg-rose-500/10 border-rose-500/20 text-rose-500"}`}>
                            {verdict.status === "Accepted" ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                        </div>
                        <h2 className="text-xl font-bold text-white mb-6 tracking-tight">{verdict.status}</h2>
                        <button onClick={() => setVerdict(null)} className="w-full py-2.5 bg-white text-black hover:bg-zinc-200 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors">Continue</button>
                    </div>
                </div>
            )}

        </div>
    );
}

function WhiteboardOverlay({ onClose }) {
    const canvasRef = useRef(null);
    const [tool, setTool] = useState("pen"); // pen, eraser
    const [color, setColor] = useState("#10b981");

    // We use refs for drawing state to avoid re-renders resetting the canvas
    const isDrawing = useRef(false);
    const lastX = useRef(0);
    const lastY = useRef(0);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        // Initial sizing - ONLY happens once on mount
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        // Base settings
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const startDrawing = (e) => {
            isDrawing.current = true;
            [lastX.current, lastY.current] = [e.clientX, e.clientY];
        };

        const draw = (e) => {
            if (!isDrawing.current) return;

            ctx.beginPath();
            ctx.moveTo(lastX.current, lastY.current);
            ctx.lineTo(e.clientX, e.clientY);
            ctx.stroke();

            [lastX.current, lastY.current] = [e.clientX, e.clientY];
        };

        const stopDrawing = () => {
            isDrawing.current = false;
            ctx.beginPath(); // Reset path to prevent connecting separate strokes
        };

        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mouseout', stopDrawing);

        return () => {
            canvas.removeEventListener('mousedown', startDrawing);
            canvas.removeEventListener('mousemove', draw);
            canvas.removeEventListener('mouseup', stopDrawing);
            canvas.removeEventListener('mouseout', stopDrawing);
        }
    }, []);

    // Separate Effect to handle Tool/Color changes without clearing canvas
    useEffect(() => {
        const ctx = canvasRef.current.getContext('2d');
        if (tool === 'eraser') {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.lineWidth = 20;
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
        }
    }, [tool, color]);

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    return (
        <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md animate-in fade-in cursor-crosshair">
            <canvas ref={canvasRef} className="block w-full h-full" />

            {/* Toolbar */}
            <div className="absolute top-8 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-[#18181b] border border-white/10 p-2 rounded-full shadow-2xl">
                <button onClick={() => setTool("pen")} className={`p-2.5 rounded-full transition-all ${tool === "pen" ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}>
                    <PenTool className="w-4 h-4" />
                </button>
                <div className="w-px h-6 bg-white/10"></div>
                <button onClick={() => setTool("eraser")} className={`p-2.5 rounded-full transition-all ${tool === "eraser" ? "bg-white text-black" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}>
                    <Eraser className="w-4 h-4" />
                </button>
                <div className="w-px h-6 bg-white/10"></div>
                <button onClick={clearCanvas} className="p-2.5 rounded-full text-rose-400 hover:bg-rose-500/10 hover:text-rose-500 transition-all">
                    <Trash2 className="w-4 h-4" />
                </button>
                <div className="w-px h-6 bg-white/10"></div>
                {/* Color Picker (Simple) */}
                <div className="flex gap-1.5 px-2">
                    {["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#ffffff"].map(c => (
                        <button
                            key={c}
                            onClick={() => { setColor(c); setTool("pen"); }}
                            className={`w-4 h-4 rounded-full border border-white/10 transition-transform hover:scale-125 ${color === c && tool === "pen" ? "ring-2 ring-white" : ""}`}
                            style={{ backgroundColor: c }}
                        />
                    ))}
                </div>
            </div>

            <button onClick={onClose} className="absolute top-8 right-8 p-3 bg-white/5 text-zinc-400 rounded-full hover:bg-white/10 hover:text-white transition-colors border border-white/5">
                <X className="w-6 h-6" />
            </button>
        </div>
    );
}
