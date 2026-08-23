const express = require('express');
const { pool } = require('../db/pool');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const EDITABLE_FIELDS = ['title', 'message', 'reminder_type', 'reminder_time', 'repeat_days', 'is_active'];

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { title, message, reminder_type, reminder_time, repeat_days, is_active } = req.body;
    if (!title || !reminder_time) {
      return res.status(400).json({ error: 'Title and reminder time are required' });
    }
    const result = await pool.query(
      `INSERT INTO reminders (user_id, title, message, reminder_type, reminder_time, repeat_days, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        req.userId, title, message || null, reminder_type || 'custom', reminder_time,
        repeat_days || [], is_active === undefined ? true : is_active,
      ]
    );
    res.status(201).json({ reminder: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM reminders WHERE user_id = $1 ORDER BY reminder_time ASC', [req.userId]);
    res.json({ reminders: result.rows });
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
        values.push(req.body[field]);
        idx++;
      }
    }
    if (updates.length === 0) return res.status(400).json({ error: 'No valid fields provided' });

    values.push(req.params.id, req.userId);
    const result = await pool.query(
      `UPDATE reminders SET ${updates.join(', ')} WHERE id = $${idx} AND user_id = $${idx + 1} RETURNING *`,
      values
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Reminder not found' });
    res.json({ reminder: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM reminders WHERE id = $1 AND user_id = $2 RETURNING id', [req.params.id, req.userId]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Reminder not found' });
    res.json({ message: 'Reminder deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
