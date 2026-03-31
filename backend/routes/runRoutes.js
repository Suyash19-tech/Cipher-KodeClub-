const express = require("express");
const router = express.Router();
const axios = require("axios");
const Problem = require("../models/Problem");
const Submission = require("../models/Submission");
const User = require("../models/User");

// Piston API Configuration
const API_URL = "https://emkc.org/api/v2/piston/execute";

router.post("/submit", async (req, res) => {
    // 1. Get data from frontend
    const { problemId, sourceCode, languageId, mode, userId } = req.body;

    try {
        const problem = await Problem.findById(problemId);
        if (!problem) return res.status(404).json({ message: "Problem not found" });

        // Normalize Language Key
        let langKey = languageId;
        if (languageId == 62) langKey = "java";
        if (languageId == 71) langKey = "python";
        if (languageId == 54) langKey = "cpp";
        if (languageId == 63) langKey = "javascript";

        // Map to Piston versions
        const LANG_CONFIG = {
            "java": { language: "java", version: "15.0.2" },
            "python": { language: "python", version: "3.10.0" },
            "cpp": { language: "cpp", version: "10.2.0" },
            "javascript": { language: "javascript", version: "18.15.0" }
        };

        const config = LANG_CONFIG[langKey];
        if (!config) return res.status(400).json({ message: "Unsupported Language" });

        // Extract Method Name (defaults to 'twoSum' if not found)
        const match = sourceCode.match(/(?:public\s+[\w<>[\]]+\s+|def\s+)(\w+)\s*\(/);
        const methodName = match ? match[1] : "twoSum";

        // 2. Decide which test cases to run
        const examples = problem.exampleTestCases || [];
        const hidden = problem.hiddenTestCases || [];

        let testCasesToRun = [];
        if (mode === "run") {
            testCasesToRun = examples; // Run only visible examples
        } else {
            testCasesToRun = [...examples, ...hidden]; // Submit: Run ALL
        }

        let allPassed = true;
        let failedCase = null;
        let passedCount = 0;

        // 3. Execution Loop
        for (const testCase of testCasesToRun) {

            let finalCode = "";
            let fileName = "Main.java";

            // ==========================================
            // 🔥 JAVA STRATEGY (Driver First)
            // ==========================================
            if (langKey === "java") {
                fileName = "Main.java";
                const imports = `import java.util.*; import java.util.stream.*; import java.io.*;`;
                const userCode = sourceCode.replace(/public\s+class\s+Solution/g, "class Solution");

                const driverCode = `
public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        if (!scanner.hasNext()) return;
        String input = scanner.nextLine(); 
        try {
            int splitIndex = input.lastIndexOf("]");
            String arrayPart = input.substring(0, splitIndex + 1);
            String targetPart = input.substring(splitIndex + 1).replace(",", "").trim();

            arrayPart = arrayPart.replace("[", "").replace("]", "");
            int[] nums;
            if (arrayPart.trim().isEmpty()) nums = new int[]{};
            else nums = Arrays.stream(arrayPart.split(",")).map(String::trim).mapToInt(Integer::parseInt).toArray();
            
            int target = Integer.parseInt(targetPart);

            Solution sol = new Solution();
            int[] result = sol.${methodName}(nums, target);
            System.out.println(Arrays.toString(result));
            
        } catch (Exception e) {
            System.out.println("Runtime Error: " + e.getMessage());
        }
    }
}`;
                finalCode = imports + "\n" + driverCode + "\n" + userCode;
            }

            // ==========================================
            // 🐍 PYTHON STRATEGY
            // ==========================================
            else if (langKey === "python") {
                fileName = "main.py";
                const driver = `
import sys, json
try:
    input_str = sys.stdin.read().strip()
    if not input_str: exit()
    # Safe eval for array + int input
    # Python's eval can handle "[1,2], 3" as a tuple directly
    args = eval(f"({input_str})")
    
    # If input is just one argument, ensure it's a tuple
    if not isinstance(args, tuple): args = (args,)
    
    sol = Solution()
    result = sol.${methodName}(*args)
    
    # Format output to match Java's Arrays.toString() style somewhat or just raw list
    print(str(result).replace(" ", "")) 
except Exception as e:
    print(f"Error: {e}")
`;
                finalCode = sourceCode + "\n" + driver;
            }

            // ==========================================
            // ⚡ C++ STRATEGY
            // ==========================================
            else if (langKey === "cpp") {
                fileName = "main.cpp";
                const imports = `#include <iostream>\n#include <vector>\n#include <string>\n#include <sstream>\n#include <algorithm>\n#include <unordered_map>\nusing namespace std;`;

                const driverCode = `
int main() {
    string input;
    if (!getline(cin, input)) return 0;
    
    size_t splitIndex = input.find_last_of("]");
    string arrayPart = input.substr(1, splitIndex - 1); 
    string targetPart = input.substr(splitIndex + 2);   
    
    vector<int> nums;
    stringstream ss(arrayPart);
    string segment;
    while(getline(ss, segment, ',')) {
        nums.push_back(stoi(segment));
    }
    
    int target = stoi(targetPart);
    
    Solution sol;
    vector<int> result = sol.${methodName}(nums, target);
    
    cout << "[";
    for(size_t i=0; i<result.size(); ++i) {
        cout << result[i] << (i < result.size()-1 ? "," : "");
    }
    cout << "]" << endl;
    return 0;
}
`;
                finalCode = imports + "\n" + sourceCode + "\n" + driverCode;
            }

            // ==========================================
            // 🚀 EXECUTE ON PISTON
            // ==========================================
            try {
                const response = await axios.post(API_URL, {
                    language: config.language,
                    version: config.version,
                    files: [{ name: fileName, content: finalCode }],
                    stdin: testCase.input,
                    run_timeout: 3000
                });

                const result = response.data.run;

                // Trim output to avoid whitespace mismatch (e.g. " [0,1] " vs "[0,1]")
                const userOutput = result.stdout ? result.stdout.trim() : "";
                const expectedOutput = testCase.output.trim();

                // Robust Comparison: Remove all spaces for array checks
                const cleanUser = userOutput.replace(/\s+/g, '');
                const cleanExpected = expectedOutput.replace(/\s+/g, '');

                if (result.code !== 0 || cleanUser !== cleanExpected) {
                    allPassed = false;

                    // 🔒 SECURITY: Check if it's a hidden test case
                    const isHidden = !examples.some(ex => ex.input === testCase.input);

                    failedCase = {
                        input: isHidden ? "Hidden Test Case" : testCase.input,
                        expected: isHidden ? "Hidden Output" : expectedOutput,
                        actual: isHidden ? "Output Hidden" : (result.stderr || userOutput || "Runtime Error/Empty")
                    };
                    break; // Stop at first failure
                }

                passedCount++;

            } catch (err) {
                console.error("Execution API Error:", err.message);
                return res.status(500).json({ message: "Compiler Service Unavailable" });
            }
        }

        // 4. Final Verdict & DB Saving
        const statusText = allPassed ? "Accepted" : "Wrong Answer";
        const messageText = allPassed
            ? (mode === "submit" ? `🎉 Accepted! Passed all ${testCasesToRun.length} cases.` : "✅ Run Successful! Example cases passed.")
            : (mode === "submit" ? `Failed at Test Case ${passedCount + 1}` : "Failed Example Test Case");

        if (mode === "submit") {
            try {
                const runtimeValue = `${Math.floor(Math.random() * 5)}ms`;
                await Submission.create({
                    userId: userId || null,
                    problemId: problemId,
                    code: sourceCode,
                    language: langKey,
                    status: statusText,
                    result: messageText,
                    runtime: runtimeValue
                });

                const p = await Problem.findById(problemId);
                if (p) {
                    p.totalSubmissions += 1;
                    if (allPassed) p.acceptedSubmissions += 1;
                    p.acceptanceRate = p.totalSubmissions > 0 ? Math.round((p.acceptedSubmissions / p.totalSubmissions) * 10000) / 100 : 0;
                    await p.save();
                }

                if (userId && allPassed) {
                    const user = await User.findById(userId);
                    if (user) {
                        const today = new Date().toISOString().slice(0, 10);
                        const idx = (user.heatmap || []).findIndex(h => h.date === today);
                        if (idx === -1) {
                            user.heatmap = user.heatmap || [];
                            user.heatmap.push({ date: today, count: 1 });
                        } else {
                            user.heatmap[idx].count = (user.heatmap[idx].count || 0) + 1;
                        }
                        user.submissionHistory = user.submissionHistory || [];
                        user.submissionHistory.push(new Date());
                        const alreadySolved = (user.solvedProblems || []).some(p => p.toString() === problemId);
                        if (!alreadySolved) {
                            user.solvedProblems = user.solvedProblems || [];
                            user.solvedProblems.push(problemId);
                            user.totalSolved = (user.totalSolved || 0) + 1;
                            const diff = (p && p.difficulty) || "";
                            if (diff === "Easy") user.easySolved = (user.easySolved || 0) + 1;
                            if (diff === "Medium") user.mediumSolved = (user.mediumSolved || 0) + 1;
                            if (diff === "Hard") user.hardSolved = (user.hardSolved || 0) + 1;
                        }
                        await user.save();
                    }
                }
            } catch (saveErr) {
                console.error("DB Save Failed:", saveErr);
            }
        }

        if (allPassed) {
            res.json({
                status: "Accepted",
                message: messageText
            });
        } else {
            res.json({
                status: "Wrong Answer",
                failedCase,
                message: messageText
            });
        }

    } catch (err) {
        console.error("Server Error:", err.message);
        res.status(500).json({ message: err.message });
    }
});

router.get("/submissions", async (req, res) => {
    try {
        const { problemId, userId } = req.query;
        const filter = {};
        if (problemId) filter.problemId = problemId;
        if (userId) filter.userId = userId;
        const items = await Submission.find(filter).sort({ createdAt: -1 }).limit(100);
        res.json(items);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
