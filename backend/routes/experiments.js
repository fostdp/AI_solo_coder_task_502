const express = require('express');
const jwt = require('jsonwebtoken');

const router = express.Router();

const authenticateToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Access denied' });
  
  jwt.verify(token, 'secretkey', (err, decoded) => {
    if (err) return res.status(403).json({ message: 'Invalid token' });
    req.userId = decoded.userId;
    next();
  });
};

router.get('/', (req, res) => {
  res.json(global.mockExperiments);
});

router.get('/user', authenticateToken, (req, res) => {
  const user = global.mockUsers.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ 
    experiments: user.experiments, 
    unlockedExperiments: user.unlockedExperiments, 
    totalScore: user.totalScore 
  });
});

router.post('/complete', authenticateToken, (req, res) => {
  const { experimentId, score } = req.body;
  const user = global.mockUsers.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  
  const experiment = global.mockExperiments.find(e => e.id === experimentId);
  const experimentIndex = user.experiments.findIndex(e => e.experimentId === experimentId);
  
  if (experimentIndex === -1) {
    user.experiments.push({
      experimentId,
      completed: true,
      score,
      attempts: 1,
      lastCompletedAt: new Date().toISOString()
    });
  } else {
    user.experiments[experimentIndex].score = Math.max(user.experiments[experimentIndex].score, score);
    user.experiments[experimentIndex].attempts++;
    user.experiments[experimentIndex].completed = true;
    user.experiments[experimentIndex].lastCompletedAt = new Date().toISOString();
  }
  
  user.totalScore += score;
  
  if (experiment?.unlocks?.length > 0) {
    experiment.unlocks.forEach(unlockId => {
      if (!user.unlockedExperiments.includes(unlockId)) {
        user.unlockedExperiments.push(unlockId);
      }
    });
  }
  
  res.json({ success: true, user: { unlockedExperiments: user.unlockedExperiments, totalScore: user.totalScore } });
});

router.post('/save-state', authenticateToken, (req, res) => {
  const { experimentId, state } = req.body;
  const user = global.mockUsers.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  
  user.currentCircuitState = { experimentId, state, savedAt: new Date().toISOString() };
  res.json({ success: true });
});

router.get('/saved-state', authenticateToken, (req, res) => {
  const user = global.mockUsers.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user.currentCircuitState || null);
});

module.exports = router;