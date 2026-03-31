import React, { useState } from "react";
import Editor from "@monaco-editor/react";
import { Play, Terminal, Loader2, Code2, Copy, Check } from "lucide-react";

export default function Playground() {
    const [language, setLanguage] = useState("python");
    const [code, setCode] = useState("# Write your code here\nprint('Hello from KodeClub IDE!')");
    const [input, setInput] = useState("");
    const [output, setOutput] = useState(null);
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    // Piston API Config
    const LANGUAGE_VERSIONS = {
        python: "3.10.0",
        java: "15.0.2",
        cpp: "10.2.0",
        javascript: "18.15.0"
    };

    const handleRun = async () => {
        setLoading(true);
        setOutput(null);

        try {
            const response = await fetch("https://emkc.org/api/v2/piston/execute", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    language: language === "cpp" ? "c++" : language,
                    version: LANGUAGE_VERSIONS[language],
                    files: [{ content: code }],
                    stdin: input // <--- Pass Custom Input here
                })
            });

            const data = await response.json();
            setOutput(data.run);
        } catch (error) {
            setOutput({ output: "Error connecting to server." });
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="pt-16 min-h-screen bg-gray-900 flex flex-col text-white">

            {/* TOOLBAR */}
            <div className="h-14 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-6">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-indigo-400 font-bold">
                        <Code2 className="w-5 h-5" /> Playground
                    </div>
                    <div className="h-6 w-px bg-gray-600"></div>
                    <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="bg-gray-700 text-white text-sm px-3 py-1.5 rounded-lg border border-gray-600 outline-none focus:border-indigo-500"
                    >
                        <option value="python">Python (3.10)</option>
                        <option value="java">Java (15)</option>
                        <option value="cpp">C++ (GCC)</option>
                        <option value="javascript">JavaScript (Node)</option>
                    </select>
                </div>

                <div className="flex items-center gap-3">
                    <button onClick={copyToClipboard} className="text-gray-400 hover:text-white transition-colors">
                        {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
                    </button>
                    <button
                        onClick={handleRun}
                        disabled={loading}
                        className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg flex items-center gap-2 transition-all disabled:opacity-50"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />} Run Code
                    </button>
                </div>
            </div>

            {/* MAIN EDITOR AREA */}
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">

                {/* LEFT: Code Editor */}
                <div className="flex-1 border-r border-gray-700 flex flex-col">
                    <Editor
                        height="100%"
                        theme="vs-dark"
                        language={language}
                        value={code}
                        onChange={(val) => setCode(val)}
                        options={{ minimap: { enabled: false }, fontSize: 16, padding: { top: 20 } }}
                    />
                </div>

                {/* RIGHT: Input / Output */}
                <div className="w-full lg:w-[400px] bg-gray-800 flex flex-col border-l border-gray-700">

                    {/* Input Section */}
                    <div className="h-1/2 flex flex-col border-b border-gray-700">
                        <div className="px-4 py-2 bg-gray-900 text-xs font-bold text-gray-400 uppercase tracking-wider">
                            Custom Input (Stdin)
                        </div>
                        <textarea
                            className="flex-1 bg-gray-800 text-gray-300 p-4 outline-none resize-none font-mono text-sm"
                            placeholder="Enter input here..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                        ></textarea>
                    </div>

                    {/* Output Section */}
                    <div className="h-1/2 flex flex-col bg-black">
                        <div className="px-4 py-2 bg-gray-900 text-xs font-bold text-gray-400 uppercase tracking-wider flex justify-between items-center">
                            <span>Output</span>
                            {output && (
                                <span className={`px-2 py-0.5 rounded text-[10px] ${output.code === 0 ? "bg-green-900 text-green-400" : "bg-red-900 text-red-400"}`}>
                                    {output.code === 0 ? "Success" : "Error"}
                                </span>
                            )}
                        </div>
                        <div className="flex-1 p-4 overflow-auto font-mono text-sm text-gray-300 whitespace-pre-wrap">
                            {loading ? (
                                <div className="text-gray-500 italic">Running...</div>
                            ) : output ? (
                                <>
                                    {output.stdout}
                                    {output.stderr && <span className="text-red-400 block mt-2">{output.stderr}</span>}
                                </>
                            ) : (
                                <div className="text-gray-600 italic">Run your code to see output.</div>
                            )}
                        </div>
                    </div>

                </div>
            </div>

        </div>
    );
}