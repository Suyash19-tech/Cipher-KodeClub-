import React, { useEffect, useState } from "react";
import { Search, Filter, CheckCircle2, Circle, ChevronDown, ArrowUpRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";

export default function Problems() {
    const [problems, setProblems] = useState([]);
    const [loading, setLoading] = useState(true);

    // 🔥 FETCH DATA FROM BACKEND
    useEffect(() => {
        const fetchProblems = async () => {
            try {
                const res = await fetch("http://localhost:5001/api/problems");
                const data = await res.json();
                setProblems(data);
                setLoading(false);
            } catch (error) {
                console.error("Error fetching problems:", error);
                setLoading(false);
            }
        };

        fetchProblems();
    }, []);

    const getDifficultyColor = (diff) => {
        switch (diff) {
            case "Easy": return "text-green-600 bg-green-50";
            case "Medium": return "text-yellow-600 bg-yellow-50";
            case "Hard": return "text-red-600 bg-red-50";
            default: return "text-gray-600 bg-gray-50";
        }
    };

    return (
        <div className="pt-24 pb-12 px-4 lg:px-8 max-w-7xl mx-auto">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Problems</h1>
                    <p className="text-slate-500 mt-1">Sharpen your skills with our collection of coding challenges.</p>
                </div>
                <div className="flex gap-3">
                    <button className="px-4 py-2 bg-white border border-gray-200 text-slate-700 font-medium rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm">
                        <Filter className="w-4 h-4" /> Filters
                    </button>
                </div>
            </div>

            {/* Problems Table */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-12 flex justify-center items-center text-gray-400">
                        <Loader2 className="w-8 h-8 animate-spin" />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50/50 border-b border-gray-100 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4">Title</th>
                                    <th className="px-6 py-4">Acceptance</th>
                                    <th className="px-6 py-4">Difficulty</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {problems.map((problem) => (
                                    <tr key={problem._id} className="hover:bg-blue-50/30 transition-colors group cursor-pointer">
                                        <td className="px-6 py-4">
                                            {/* For now, defaulting to Unsolved until we add User Auth */}
                                            <Circle className="w-5 h-5 text-gray-300" />
                                        </td>
                                        <td className="px-6 py-4">
                                            <Link to={`/problem/${problem.slug}`} className="group-hover:text-primary font-medium text-slate-700 transition-colors flex items-center gap-2">
                                                {problem.title}
                                                {/* Show first tag if available */}
                                                {problem.tags && problem.tags.length > 0 && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 font-normal opacity-0 group-hover:opacity-100 transition-opacity">
                                                        {problem.tags[0]}
                                                    </span>
                                                )}
                                            </Link>
                                        </td>
                                        <td className="px-6 py-4 text-slate-500 text-sm">
                                            {problem.acceptance}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${getDifficultyColor(problem.difficulty)}`}>
                                                {problem.difficulty}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}