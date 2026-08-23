const express = require('express');
const { pool } = require('../db/pool');
const { authenticate } = require('../middleware/auth');
const { calcAge, heartRateZone } = require('../utils/helpers');

const router = express.Router();

function rangeStart(range) {
  const now = new Date();
  if (range === 'week') {
    now.setDate(now.getDate() - 7);
  } else if (range === 'month') {
    now.setDate(now.getDate() - 30);
  } else {
    now.setHours(0, 0, 0, 0); // today
  }
  return now;
}

// Manually log a single reading
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { bpm } = req.body;
    if (!bpm || bpm <= 0 || bpm > 300) {
      return res.status(400).json({ error: 'Please provide a valid BPM value' });
    }
    const userResult = await pool.query('SELECT date_of_birth FROM users WHERE id = $1', [req.userId]);
    const age = calcAge(userResult.rows[0]?.date_of_birth);
    const zone = heartRateZone(bpm, age);
    const result = await pool.query(
      `INSERT INTO heart_rate_logs (user_id, bpm, zone) VALUES ($1, $2, $3) RETURNING *`,
      [req.userId, bpm, zone]
    );
    res.status(201).json({ log: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/latest', authenticate, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT * FROM heart_rate_logs WHERE user_id = $1 ORDER BY recorded_at DESC LIMIT 1`,
      [req.userId]
    );
    res.json({ log: result.rows[0] || null });
  } catch (err) {
    next(err);
  }
});

router.get('/stats', authenticate, async (req, res, next) => {
  try {
    const start = rangeStart(req.query.range);
    const result = await pool.query(
      `SELECT ROUND(AVG(bpm)) AS avg, MIN(bpm) AS min, MAX(bpm) AS max
       FROM heart_rate_logs WHERE user_id = $1 AND recorded_at >= $2`,
      [req.userId, start]
    );
    const restingResult = await pool.query(
      `SELECT ROUND(AVG(bpm)) AS resting FROM heart_rate_logs
       WHERE user_id = $1 AND zone = 'resting' AND recorded_at >= $2`,
      [req.userId, start]
    );
    res.json({
      avg: result.rows[0].avg !== null ? Number(result.rows[0].avg) : null,
      min: result.rows[0].min !== null ? Number(result.rows[0].min) : null,
      max: result.rows[0].max !== null ? Number(result.rows[0].max) : null,
      resting: restingResult.rows[0].resting !== null ? Number(restingResult.rows[0].resting) : null,
    });
  } catch (err) {
    next(err);
  }
});

// Today -> raw readings for a live-looking trend line.
// Week/month -> one averaged point per day (otherwise the chart would be noise).
router.get('/', authenticate, async (req, res, next) => {
  try {
    const range = req.query.range || 'today';
    const start = rangeStart(range);

    if (range === 'today') {
      const result = await pool.query(
        `SELECT * FROM heart_rate_logs WHERE user_id = $1 AND recorded_at >= $2 ORDER BY recorded_at ASC`,
        [req.userId, start]
      );
      return res.json({ logs: result.rows });
    }

    const result = await pool.query(
      `SELECT to_char(recorded_at, 'YYYY-MM-DD') AS date,
              ROUND(AVG(bpm)) AS avg_bpm, MIN(bpm) AS min_bpm, MAX(bpm) AS max_bpm
       FROM heart_rate_logs
       WHERE user_id = $1 AND recorded_at >= $2
       GROUP BY date ORDER BY date ASC`,
      [req.userId, start]
    );
    res.json({ logs: result.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
