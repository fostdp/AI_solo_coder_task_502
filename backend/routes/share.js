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

router.post('/publish', authenticateToken, (req, res) => {
  const { name, description, circuitState } = req.body;
  const user = global.mockUsers.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  
  const shareId = generateShareId();
  
  const sharedCircuit = {
    id: shareId,
    name,
    description,
    circuitState,
    authorId: user.id,
    authorName: user.username,
    createdAt: new Date().toISOString(),
    likes: 0,
    likedBy: []
  };
  
  global.sharedCircuits.push(sharedCircuit);
  
  if (!user.sharedCircuits) user.sharedCircuits = [];
  user.sharedCircuits.push(shareId);
  
  res.json({ success: true, shareId: `http://localhost:5000/share/${shareId}` });
});

router.get('/:shareId', (req, res) => {
  const { shareId } = req.params;
  const circuit = global.sharedCircuits.find(c => c.id === shareId);
  
  if (!circuit) return res.status(404).json({ message: 'Circuit not found' });
  
  res.json({
    id: circuit.id,
    name: circuit.name,
    description: circuit.description,
    circuitState: circuit.circuitState,
    authorName: circuit.authorName,
    createdAt: circuit.createdAt,
    likes: circuit.likes
  });
});

router.get('/', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;
  
  const sortedCircuits = [...global.sharedCircuits].sort((a, b) => 
    new Date(b.createdAt) - new Date(a.createdAt)
  ).slice(offset, offset + limit);
  
  res.json({
    circuits: sortedCircuits,
    total: global.sharedCircuits.length,
    page,
    totalPages: Math.ceil(global.sharedCircuits.length / limit)
  });
});

router.post('/:shareId/like', authenticateToken, (req, res) => {
  const { shareId } = req.params;
  const circuit = global.sharedCircuits.find(c => c.id === shareId);
  
  if (!circuit) return res.status(404).json({ message: 'Circuit not found' });
  
  if (circuit.likedBy.includes(req.userId)) {
    circuit.likedBy = circuit.likedBy.filter(id => id !== req.userId);
    circuit.likes--;
  } else {
    circuit.likedBy.push(req.userId);
    circuit.likes++;
  }
  
  res.json({ success: true, likes: circuit.likes, liked: circuit.likedBy.includes(req.userId) });
});

function generateShareId() {
  return 'circ_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

module.exports = router;