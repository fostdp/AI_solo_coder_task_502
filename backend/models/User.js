const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  experiments: [{
    experimentId: { type: String, required: true },
    completed: { type: Boolean, default: false },
    score: { type: Number, default: 0 },
    attempts: { type: Number, default: 0 },
    lastCompletedAt: { type: Date }
  }],
  unlockedExperiments: { type: [String], default: ['exp1'] },
  totalScore: { type: Number, default: 0 }
});

module.exports = mongoose.model('User', userSchema);