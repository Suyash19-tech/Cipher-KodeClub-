const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Problem = require("./models/Problem");

dotenv.config();

// 1. Connect to Database
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ MongoDB Connected for Seeding"))
    .catch(err => console.log(err));

// 2. The Data to Upload
const problems = [
    {
        title: "Two Sum",
        slug: "two-sum",
        difficulty: "Easy",
        acceptance: "48%",
        description: "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have **exactly one solution**, and you may not use the *same* element twice.",
        examples: [
            {
                input: "nums = [2,7,11,15], target = 9",
                output: "[0,1]",
                explanation: "Because nums[0] + nums[1] == 9, we return [0, 1]."
            },
            {
                input: "nums = [3,2,4], target = 6",
                output: "[1,2]",
                explanation: "nums[1] + nums[2] == 6, we return [1, 2]."
            }
        ],
        constraints: [
            "2 <= nums.length <= 10^4",
            "-10^9 <= nums[i] <= 10^9",
            "-10^9 <= target <= 10^9"
        ],
        testCases: [
            { input: "[2,7,11,15], 9", output: "[0,1]" },
            { input: "[3,2,4], 6", output: "[1,2]" },
            { input: "[3,3], 6", output: "[0,1]" }
        ],
        tags: ["Arrays", "HashMap"],
        starterCode: {
            java: "class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        \n    }\n}",
            python: "class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        ",
            cpp: "class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        \n    }\n};"
        }
    },
    {
        title: "Reverse Linked List",
        slug: "reverse-linked-list",
        difficulty: "Easy",
        acceptance: "72%",
        description: "Given the `head` of a singly linked list, reverse the list, and return *the reversed list*.",
        examples: [
            {
                input: "head = [1,2,3,4,5]",
                output: "[5,4,3,2,1]",
                explanation: "None"
            }
        ],
        constraints: [
            "The number of nodes in the list is the range [0, 5000].",
            "-5000 <= Node.val <= 5000"
        ],
        testCases: [
            { input: "[1,2,3,4,5]", output: "[5,4,3,2,1]" },
            { input: "[1,2]", output: "[2,1]" }
        ],
        tags: ["LinkedList", "Recursion"],
        starterCode: {
            java: "class Solution {\n    public ListNode reverseList(ListNode head) {\n        \n    }\n}",
            python: "# Definition for singly-linked list.\n# class ListNode:\n#     def __init__(self, val=0, next=None):\n#         self.val = val\n#         self.next = next\nclass Solution:\n    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:\n        ",
            cpp: "class Solution {\npublic:\n    ListNode* reverseList(ListNode* head) {\n        \n    }\n};"
        }
    }
];

// 3. The Upload Logic
const seedDB = async () => {
    try {
        await Problem.deleteMany({}); // Clear old data first
        console.log("🧹 Cleared existing problems...");

        await Problem.insertMany(problems); // Insert new data
        console.log("🌱 Added 'Two Sum' and 'Reverse Linked List' to Database!");

        process.exit();
    } catch (error) {
        console.log(error);
        process.exit(1);
    }
};

seedDB();