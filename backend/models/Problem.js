const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    difficulty: { type: String, required: true },

    exampleTestCases: [{
        input: { type: String, required: true },
        output: { type: String, required: true }
    }],
    hiddenTestCases: [{
        input: { type: String, required: true },
        output: { type: String, required: true }
    }],

    constraints: { type: String },
    defaultCode: { type: Array },
    editorial: { type: String, default: "" },

    tags: [{ type: String }],
    hints: [{ type: String }],

    likes: { type: Number, default: 0 },
    dislikes: { type: Number, default: 0 },
    acceptanceRate: { type: Number, default: 0 },
    totalSubmissions: { type: Number, default: 0 },
    acceptedSubmissions: { type: Number, default: 0 }
});

module.exports = mongoose.model('Problem', problemSchema);
