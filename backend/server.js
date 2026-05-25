const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'circuit_lab.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initDatabase();
  }
});

function initDatabase() {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    total_score INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS experiments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    experiment_name TEXT,
    completed BOOLEAN DEFAULT 0,
    score INTEGER DEFAULT 0,
    circuit_state TEXT,
    completed_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id)
  `);

  db.run(`CREATE TABLE IF NOT EXISTS achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    achievement_name TEXT,
    unlocked BOOLEAN DEFAULT 0,
    unlocked_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);
}

app.post('/api/users', (req, res) => {
  const { username } = req.body;
  db.run('INSERT INTO users (username) VALUES (?)', [username], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE')) {
        db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
          res.json(user);
        });
      } else {
        res.status(500).json({ error: err.message });
      }
    } else {
      res.json({ id: this.lastID, username, total_score: 0 });
    }
  });
});

app.get('/api/users/:userId', (req, res) => {
  db.get('SELECT * FROM users WHERE id = ?', [req.params.userId], (err, user) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(user);
    }
  });
});

app.post('/api/experiments', (req, res) => {
  const { userId, experimentName, score, circuitState } = req.body;
  db.run(`INSERT INTO experiments (user_id, experiment_name, score, circuit_state, completed)
          VALUES (?, ?, ?, ?, 1)`,
    [userId, experimentName, score, JSON.stringify(circuitState)],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        db.run('UPDATE users SET total_score = total_score + ? WHERE id = ?', [score, userId], () => {
          res.json({ id: this.lastID, success: true });
        });
      }
    }
  );
});

app.get('/api/experiments/:userId', (req, res) => {
  db.all('SELECT * FROM experiments WHERE user_id = ? ORDER BY completed_at DESC', [req.params.userId], (err, experiments) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(experiments);
    }
  });
});

app.post('/api/achievements', (req, res) => {
  const { userId, achievementName } = req.body;
  db.run(`INSERT INTO achievements (user_id, achievement_name, unlocked)
          VALUES (?, ?, 1)`,
    [userId, achievementName],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ id: this.lastID, success: true });
      }
    }
  );
});

app.get('/api/achievements/:userId', (req, res) => {
  db.all('SELECT * FROM achievements WHERE user_id = ?', [req.params.userId], (err, achievements) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(achievements);
    }
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
