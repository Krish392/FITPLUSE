const express = require('express');
const { pool } = require('../db/pool');
const { authenticate } = require('../middleware/auth');
const { toDateOnly } = require('../utils/helpers');

const router = express.Router();

// Upsert today's (or a given date's) step count
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { steps, distance_km, calories_burned, active_minutes, date } = req.body;
    if (steps === undefined || steps === null || Number(steps) < 0) {
      return res.status(400).json({ error: 'Please provide a valid step count' });
    }
    const logDate = date ? toDateOnly(date) : toDateOnly(new Date());
    const result = await pool.query(
      `INSERT INTO steps_logs (user_id, log_date, steps, distance_km, calories_burned, active_minutes)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id, log_date)
       DO UPDATE SET steps = $3, distance_km = $4, calories_burned = $5, active_minutes = $6, updated_at = now()
       RETURNING *`,
      [req.userId, logDate, steps, distance_km || 0, calories_burned || 0, active_minutes || 0]
    );
    res.status(201).json({ log: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/today', authenticate, async (req, res, next) => {
  try {
    const today = toDateOnly(new Date());
    const result = await pool.query(
      `SELECT * FROM steps_logs WHERE user_id = $1 AND log_date = $2`,
      [req.userId, today]
    );
    res.json({
      log: result.rows[0] || { steps: 0, distance_km: 0, calories_burned: 0, active_minutes: 0, log_date: today },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const days = req.query.range === 'month' ? 30 : 7;
    const result = await pool.query(
      `SELECT * FROM steps_logs WHERE user_id = $1 AND log_date >= CURRENT_DATE - $2::integer
       ORDER BY log_date ASC`,
      [req.userId, days]
    );
    res.json({ logs: result.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
