import React, { useState } from "react";
import axios from "axios";

const AddProblem = () => {
    const [problem, setProblem] = useState({
        title: "",
        description: "",
        difficulty: "Easy",
        exampleTestCases: [],
        hiddenTestCases: []
    });

    const [jsonFile, setJsonFile] = useState(null);

    const handleChange = (e) => {
        setProblem({ ...problem, [e.target.name]: e.target.value });
    };

    // 📂 Handle JSON File Upload
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const allCases = JSON.parse(event.target.result);

                // ✨ MAGIC LOGIC: First 3 are Examples, Rest are Hidden
                const examples = allCases.slice(0, 3);
                const hidden = allCases.slice(3);

                setProblem((prev) => ({
                    ...prev,
                    exampleTestCases: examples,
                    hiddenTestCases: hidden
                }));

                alert(`Loaded ${allCases.length} cases! (3 Examples + ${hidden.length} Hidden)`);
            } catch (err) {
                alert("Invalid JSON File! Please check format.");
            }
        };
        reader.readAsText(file);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post("http://localhost:5001/api/problems/add", problem);
            alert("Problem Added Successfully! 🚀");
        } catch (error) {
            console.error(error);
            alert("Error adding problem");
        }
    };

    return (
        <div className="p-10 bg-gray-900 min-h-screen text-white flex justify-center">
            <form onSubmit={handleSubmit} className="w-full max-w-2xl bg-gray-800 p-8 rounded-lg shadow-xl border border-gray-700">
                <h1 className="text-3xl font-bold mb-6 text-green-400">🔥 Add Problem (Pro Mode)</h1>

                {/* Basic Fields */}
                <input name="title" onChange={handleChange} placeholder="Problem Title (e.g. Two Sum)" className="w-full p-3 mb-4 bg-gray-700 rounded border border-gray-600" required />
                <textarea name="description" onChange={handleChange} placeholder="Description..." className="w-full p-3 mb-4 bg-gray-700 rounded border border-gray-600" rows="4" required />

                <select name="difficulty" onChange={handleChange} className="w-full p-3 mb-6 bg-gray-700 rounded border border-gray-600">
                    <option>Easy</option>
                    <option>Medium</option>
                    <option>Hard</option>
                </select>

                {/* 📂 File Upload Section */}
                <div className="mb-6 p-6 border-2 border-dashed border-gray-500 rounded-lg text-center hover:border-blue-400 transition">
                    <label className="cursor-pointer">
                        <span className="text-lg font-semibold block mb-2">📂 Upload Test Cases JSON</span>
                        <span className="text-sm text-gray-400">First 3 will be "Public", rest will be "Hidden"</span>
                        <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
                    </label>
                    {problem.exampleTestCases.length > 0 && (
                        <div className="mt-4 text-green-400 font-mono text-sm">
                            ✅ Ready: 3 Examples, {problem.hiddenTestCases.length} Hidden
                        </div>
                    )}
                </div>

                <button type="submit" className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-lg transition transform active:scale-95">
                    Save Problem 🚀
                </button>
            </form>
        </div>
    );
};

export default AddProblem;