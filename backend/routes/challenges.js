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
  res.json(global.mockChallenges);
});

router.get('/user', authenticateToken, (req, res) => {
  const user = global.mockUsers.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  
  res.json({ 
    completedChallenges: user.completedChallenges || [],
    unlockedChallenges: user.unlockedChallenges || ['chal1']
  });
});

router.post('/complete', authenticateToken, (req, res) => {
  const { challengeId, brightness, componentCount } = req.body;
  const user = global.mockUsers.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  
  const challenge = global.mockChallenges.find(c => c.id === challengeId);
  if (!challenge) return res.status(404).json({ message: 'Challenge not found' });
  
  let isSuccess = false;
  let score = 0;
  
  if (typeof challenge.targetBrightness === 'number') {
    const brightnessDiff = Math.abs(brightness - challenge.targetBrightness);
    if (brightnessDiff <= 10) {
      isSuccess = true;
      score = Math.max(0, challenge.rewardScore - brightnessDiff * 2);
    }
  } else {
    let allTargetsMet = true;
    Object.keys(challenge.targetBrightness).forEach(key => {
      const target = challenge.targetBrightness[key];
      const actual = brightness[key];
      if (Math.abs(actual - target) > 10) {
        allTargetsMet = false;
      }
    });
    if (allTargetsMet) {
      isSuccess = true;
      score = challenge.rewardScore;
    }
  }
  
  if (isSuccess) {
    if (!user.completedChallenges) user.completedChallenges = [];
    if (!user.completedChallenges.includes(challengeId)) {
      user.completedChallenges.push(challengeId);
    }
    
    user.totalScore += score;
    
    if (challenge.unlocks?.length > 0) {
      if (!user.unlockedChallenges) user.unlockedChallenges = ['chal1'];
      challenge.unlocks.forEach(unlockId => {
        if (!user.unlockedChallenges.includes(unlockId)) {
          user.unlockedChallenges.push(unlockId);
        }
      });
    }
  }
  
  res.json({ success: isSuccess, score, user: { totalScore: user.totalScore, completedChallenges: user.completedChallenges, unlockedChallenges: user.unlockedChallenges } });
});

module.exports = router;