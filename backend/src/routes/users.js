const express = require('express');
const { pool } = require('../db/pool');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const EDITABLE_FIELDS = [
  'name', 'date_of_birth', 'gender', 'height_cm', 'weight_kg',
  'daily_step_goal', 'daily_calorie_goal', 'daily_active_minutes_goal',
];

router.put('/profile', authenticate, async (req, res, next) => {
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
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid fields provided' });
    }
    updates.push('updated_at = now()');
    values.push(req.userId);

    const result = await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    const { password_hash, ...user } = result.rows[0];
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
