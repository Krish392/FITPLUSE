const express = require('express');
const { pool } = require('../db/pool');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const EDITABLE_FIELDS = [
  'title', 'workout_type', 'status', 'scheduled_at', 'completed_at',
  'duration_minutes', 'calories_burned', 'distance_km', 'avg_heart_rate', 'notes',
];

// Create a workout - status 'planned' (scheduling) or 'completed' (logging history)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const {
      title, workout_type, status, scheduled_at, completed_at,
      duration_minutes, calories_burned, distance_km, avg_heart_rate, notes,
    } = req.body;

    if (!title || !workout_type) {
      return res.status(400).json({ error: 'Title and workout type are required' });
    }

    const result = await pool.query(
      `INSERT INTO workouts
        (user_id, title, workout_type, status, scheduled_at, completed_at,
         duration_minutes, calories_burned, distance_km, avg_heart_rate, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [
        req.userId, title, workout_type, status || 'planned', scheduled_at || null,
        completed_at || null, duration_minutes || null, calories_burned || null,
        distance_km || null, avg_heart_rate || null, notes || null,
      ]
    );
    res.status(201).json({ workout: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, limit } = req.query;
    const params = [req.userId];
    let query = `SELECT * FROM workouts WHERE user_id = $1`;

    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }
    query += ` ORDER BY COALESCE(completed_at, scheduled_at, created_at) DESC`;

    if (limit) {
      params.push(Number(limit));
      query += ` LIMIT $${params.length}`;
    }

    const result = await pool.query(query, params);
    res.json({ workouts: result.rows });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM workouts WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Workout not found' });
    res.json({ workout: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const updates = [];
    const values = [];
    let idx = 1;

    for (const field of EDITABLE_FIELDS) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = $${idx}`);
        values.push(req.body[field] === '' ? null : req.body[field]);
        idx++;
      }
    }
    if (updates.length === 0) return res.status(400).json({ error: 'No valid fields provided' });

    values.push(req.params.id, req.userId);
    const result = await pool.query(
      `UPDATE workouts SET ${updates.join(', ')} WHERE id = $${idx} AND user_id = $${idx + 1} RETURNING *`,
      values
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Workout not found' });
    res.json({ workout: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM workouts WHERE id = $1 AND user_id = $2 RETURNING id', [req.params.id, req.userId]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Workout not found' });
    res.json({ message: 'Workout deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
