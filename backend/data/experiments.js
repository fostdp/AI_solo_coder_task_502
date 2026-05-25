const Experiment = require('../models/Experiment');

const experiments = [
  {
    id: 'exp1',
    name: '简单串联电路',
    description: '搭建一个由电源、导线和灯泡组成的简单串联电路',
    difficulty: 'easy',
    requiredScore: 0,
    maxScore: 100,
    unlocks: ['exp2']
  },
  {
    id: 'exp2',
    name: '并联电路',
    description: '搭建一个包含多个灯泡的并联电路',
    difficulty: 'easy',
    requiredScore: 80,
    maxScore: 100,
    unlocks: ['exp3']
  },
  {
    id: 'exp3',
    name: '开关控制',
    description: '使用开关控制电路的通断',
    difficulty: 'medium',
    requiredScore: 150,
    maxScore: 100,
    unlocks: ['exp4']
  },
  {
    id: 'exp4',
    name: '复杂电路',
    description: '搭建包含多个元件的复杂电路',
    difficulty: 'hard',
    requiredScore: 250,
    maxScore: 150,
    unlocks: []
  }
];

const initExperiments = async () => {
  for (const exp of experiments) {
    const existing = await Experiment.findOne({ id: exp.id });
    if (!existing) {
      await Experiment.create(exp);
    }
  }
};

module.exports = initExperiments;