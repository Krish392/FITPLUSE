/**
 * Seeds a demo account with ~30 days of realistic sample data so the
 * dashboard, charts, and history pages have something to show right away.
 *
 * Run with: npm run seed  (from the backend/ directory)
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool, initDb } = require('./pool');

const DEMO_EMAIL = 'demo@fitpulse.com';
const DEMO_PASSWORD = 'Demo@1234';

const WORKOUT_TYPES = ['Running', 'Cycling', 'Yoga', 'Strength Training', 'Swimming', 'HIIT', 'Walking'];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function dateOnly(d) {
  return d.toISOString().slice(0, 10);
}
function zoneFor(bpm) {
  if (bpm < 100) return 'resting';
  if (bpm < 133) return 'fat-burn';
  if (bpm < 162) return 'cardio';
  return 'peak';
}

async function seed() {
  await initDb();
  console.log('Seeding demo data...');

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [DEMO_EMAIL]);
  let userId;

  if (existing.rows[0]) {
    userId = existing.rows[0].id;
    console.log('Demo user already exists — refreshing their sample data...');
    await pool.query('DELETE FROM heart_rate_logs WHERE user_id = $1', [userId]);
    await pool.query('DELETE FROM steps_logs WHERE user_id = $1', [userId]);
    await pool.query('DELETE FROM workouts WHERE user_id = $1', [userId]);
    await pool.query('DELETE FROM reminders WHERE user_id = $1', [userId]);
  } else {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, date_of_birth, gender, height_cm, weight_kg)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      ['Demo User', DEMO_EMAIL, passwordHash, '1996-04-12', 'other', 172, 68]
    );
    userId = result.rows[0].id;
  }

  // 30 days of steps + a handful of heart rate readings per day
  for (let i = 29; i >= 0; i--) {
    const date = daysAgo(i);
    const steps = randInt(4000, 13000);
    const calories = Math.round(steps * 0.045);
    const activeMinutes = randInt(20, 90);
    const distance = +(steps * 0.0008).toFixed(2);

    await pool.query(
      `INSERT INTO steps_logs (user_id, log_date, steps, distance_km, calories_burned, active_minutes)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (user_id, log_date) DO NOTHING`,
      [userId, dateOnly(date), steps, distance, calories, activeMinutes]
    );

    const readingsToday = randInt(4, 8);
    const maxHour = i === 0 ? Math.max(6, new Date().getHours()) : 22; // don't backdate "today" into the future
    for (let r = 0; r < readingsToday; r++) {
      const hour = randInt(6, maxHour);
      const recordedAt = new Date(date);
      recordedAt.setHours(hour, randInt(0, 59), 0, 0);
      const isWorkoutSpike = r === readingsToday - 1 && Math.random() > 0.4;
      const bpm = isWorkoutSpike ? randInt(120, 165) : randInt(60, 95);
      await pool.query(
        `INSERT INTO heart_rate_logs (user_id, bpm, zone, recorded_at) VALUES ($1,$2,$3,$4)`,
        [userId, bpm, zoneFor(bpm), recordedAt]
      );
    }
  }

  // Completed workout history over the past 3 weeks
  for (let i = 0; i < 8; i++) {
    const date = daysAgo(randInt(1, 21));
    const type = WORKOUT_TYPES[randInt(0, WORKOUT_TYPES.length - 1)];
    const isDistanceBased = type === 'Running' || type === 'Cycling' || type === 'Walking' || type === 'Swimming';
    await pool.query(
      `INSERT INTO workouts
        (user_id, title, workout_type, status, completed_at, duration_minutes, calories_burned, distance_km, avg_heart_rate, notes)
       VALUES ($1,$2,$3,'completed',$4,$5,$6,$7,$8,$9)`,
      [
        userId, `${type} Session`, type, date, randInt(20, 75), randInt(150, 600),
        isDistanceBased ? +(randInt(20, 120) / 10).toFixed(1) : null,
        randInt(110, 150), 'Felt great, good pace throughout.',
      ]
    );
  }

  // A few upcoming scheduled workouts
  for (let i = 0; i < 3; i++) {
    const date = new Date();
    date.setDate(date.getDate() + randInt(1, 6));
    date.setHours(randInt(6, 19), 0, 0, 0);
    const type = WORKOUT_TYPES[randInt(0, WORKOUT_TYPES.length - 1)];
    await pool.query(
      `INSERT INTO workouts (user_id, title, workout_type, status, scheduled_at, duration_minutes, notes)
       VALUES ($1,$2,$3,'planned',$4,$5,$6)`,
      [userId, `${type} Session`, type, date, randInt(30, 60), 'Scheduled session']
    );
  }

  // Reminders
  const reminders = [
    { title: 'Morning Walk', message: 'Time for your 20-minute morning walk!', reminder_type: 'workout', reminder_time: '07:00', repeat_days: ['mon', 'tue', 'wed', 'thu', 'fri'] },
    { title: 'Drink Water', message: 'Stay hydrated — drink a glass of water.', reminder_type: 'hydration', reminder_time: '11:00', repeat_days: [] },
    { title: 'Evening Stretch', message: 'Wind down with a 10-minute stretch.', reminder_type: 'custom', reminder_time: '21:00', repeat_days: ['sun', 'tue', 'thu'] },
  ];
  for (const r of reminders) {
    await pool.query(
      `INSERT INTO reminders (user_id, title, message, reminder_type, reminder_time, repeat_days)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [userId, r.title, r.message, r.reminder_type, r.reminder_time, r.repeat_days]
    );
  }

  console.log('\nDemo data seeded successfully!');
  console.log(`Log in with:  ${DEMO_EMAIL}  /  ${DEMO_PASSWORD}\n`);
  await pool.end();
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
