const express = require('express');
const { pool } = require('../db/pool');
const { authenticate } = require('../middleware/auth');
const { toDateOnly } = require('../utils/helpers');

const router = express.Router();

router.get('/summary', authenticate, async (req, res, next) => {
  try {
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [req.userId]);
    const user = userResult.rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });
    const today = toDateOnly(new Date());

    const stepsResult = await pool.query('SELECT * FROM steps_logs WHERE user_id = $1 AND log_date = $2', [req.userId, today]);
    const steps = stepsResult.rows[0] || { steps: 0, calories_burned: 0, active_minutes: 0, distance_km: 0 };

    const hrResult = await pool.query(
      'SELECT * FROM heart_rate_logs WHERE user_id = $1 ORDER BY recorded_at DESC LIMIT 1',
      [req.userId]
    );

    const restingResult = await pool.query(
      `SELECT ROUND(AVG(bpm)) AS resting FROM heart_rate_logs
       WHERE user_id = $1 AND zone = 'resting' AND recorded_at >= CURRENT_DATE`,
      [req.userId]
    );

    const upcomingResult = await pool.query(
      `SELECT * FROM workouts WHERE user_id = $1 AND status = 'planned' AND scheduled_at >= now()
       ORDER BY scheduled_at ASC LIMIT 3`,
      [req.userId]
    );

    const remindersResult = await pool.query(
      'SELECT * FROM reminders WHERE user_id = $1 AND is_active = true ORDER BY reminder_time ASC LIMIT 5',
      [req.userId]
    );

    res.json({
      todaySteps: steps.steps,
      stepGoal: user.daily_step_goal,
      caloriesBurned: steps.calories_burned,
      calorieGoal: user.daily_calorie_goal,
      activeMinutes: steps.active_minutes,
      activeMinutesGoal: user.daily_active_minutes_goal,
      distanceKm: steps.distance_km,
      latestHeartRate: hrResult.rows[0] || null,
      restingHeartRate: restingResult.rows[0].resting !== null ? Number(restingResult.rows[0].resting) : null,
      upcomingWorkouts: upcomingResult.rows,
      activeReminders: remindersResult.rows,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/progress', authenticate, async (req, res, next) => {
  try {
    const period = req.query.period || 'daily';

    if (period === 'weekly') {
      const result = await pool.query(
        `SELECT to_char(date_trunc('week', log_date), 'Mon DD') AS label,
                date_trunc('week', log_date) AS period_start,
                SUM(steps) AS steps, SUM(calories_burned) AS calories_burned, SUM(active_minutes) AS active_minutes
         FROM steps_logs
         WHERE user_id = $1 AND log_date >= CURRENT_DATE - 42
         GROUP BY period_start ORDER BY period_start ASC`,
        [req.userId]
      );
      return res.json({ period, rows: result.rows });
    }

    if (period === 'monthly') {
      const result = await pool.query(
        `SELECT to_char(date_trunc('month', log_date), 'Mon YYYY') AS label,
                date_trunc('month', log_date) AS period_start,
                SUM(steps) AS steps, SUM(calories_burned) AS calories_burned, SUM(active_minutes) AS active_minutes
         FROM steps_logs
         WHERE user_id = $1 AND log_date >= CURRENT_DATE - 183
         GROUP BY period_start ORDER BY period_start ASC`,
        [req.userId]
      );
      return res.json({ period, rows: result.rows });
    }

    // daily -> last 7 individual days
    const result = await pool.query(
      `SELECT to_char(log_date, 'Dy') AS label, log_date, steps, calories_burned, active_minutes
       FROM steps_logs WHERE user_id = $1 AND log_date >= CURRENT_DATE - 6
       ORDER BY log_date ASC`,
      [req.userId]
    );
    res.json({ period, rows: result.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
