const axios = require("axios");

// 1. LEETCODE FETCHER (Improved Query)
const fetchLeetCode = async (username) => {
    if (!username) return null;
    try {
        const response = await axios.post(
            "https://leetcode.com/graphql",
            {
                query: `
          query userProblemsSolved($username: String!) {
            allQuestionsCount { difficulty count }
            matchedUser(username: $username) {
              submitStats {
                acSubmissionNum { difficulty count }
              }
              profile { ranking }
            }
          }
        `,
                variables: { username },
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
                },
                timeout: 5000 // 5s timeout to prevent hanging
            }
        );

        const data = response.data.data.matchedUser;
        if (!data) {
            console.log(`❌ LeetCode user '${username}' not found.`);
            return null;
        }

        const stats = data.submitStats.acSubmissionNum;
        // stats[0] is usually "All", [1] Easy, [2] Medium, [3] Hard
        return {
            solved: stats[0].count,
            easy: stats[1].count,
            medium: stats[2].count,
            hard: stats[3].count,
            ranking: data.profile.ranking || 0
        };
    } catch (err) {
        console.error("⚠️ LeetCode Fetch Error:", err.message);
        return null;
    }
};

// 2. CODEFORCES FETCHER (Improved)
const fetchCodeforces = async (username) => {
    if (!username) return null;
    try {
        // Codeforces API is simple GET
        const response = await axios.get(`https://codeforces.com/api/user.info?handles=${username}`, {
            timeout: 5000
        });

        if (response.data.status !== "OK") {
            console.log(`❌ Codeforces user '${username}' not found.`);
            return null;
        }

        const userInfo = response.data.result[0];

        return {
            rating: userInfo.rating || 0,
            rank: userInfo.rank || "Unrated",
            solved: 0 // Codeforces doesn't give "solved count" easily in this API, keeping 0 is safer than crashing
        };
    } catch (err) {
        console.error("⚠️ Codeforces Fetch Error:", err.message);
        return null;
    }
};

module.exports = { fetchLeetCode, fetchCodeforces };