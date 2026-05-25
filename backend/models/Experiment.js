const mongoose = require('mongoose');

const experimentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
  requiredScore: { type: Number, default: 0 },
  maxScore: { type: Number, default: 100 },
  unlocks: { type: [String], default: [] }
});

module.exports = mongoose.model('Experiment', experimentSchema);