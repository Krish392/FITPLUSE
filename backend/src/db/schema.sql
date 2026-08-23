-- FitPulse database schema.
-- Written with IF NOT EXISTS everywhere so it is safe to run on every
-- server startup (see db/pool.js -> initDb) without an external migration step.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  date_of_birth DATE,
  gender VARCHAR(20),
  height_cm NUMERIC(5,2),
  weight_kg NUMERIC(5,2),
  daily_step_goal INTEGER NOT NULL DEFAULT 10000,
  daily_calorie_goal INTEGER NOT NULL DEFAULT 500,
  daily_active_minutes_goal INTEGER NOT NULL DEFAULT 30,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS heart_rate_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bpm INTEGER NOT NULL CHECK (bpm > 0 AND bpm < 300),
  zone VARCHAR(20) NOT NULL DEFAULT 'resting',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_hr_user_time ON heart_rate_logs(user_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS steps_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  steps INTEGER NOT NULL DEFAULT 0,
  distance_km NUMERIC(6,2) NOT NULL DEFAULT 0,
  calories_burned INTEGER NOT NULL DEFAULT 0,
  active_minutes INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, log_date)
);
CREATE INDEX IF NOT EXISTS idx_steps_user_date ON steps_logs(user_id, log_date DESC);

CREATE TABLE IF NOT EXISTS workouts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  workout_type VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'planned', -- planned | completed
  scheduled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  duration_minutes INTEGER,
  calories_burned INTEGER,
  distance_km NUMERIC(6,2),
  avg_heart_rate INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_workouts_user ON workouts(user_id, status);

CREATE TABLE IF NOT EXISTS reminders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  message TEXT,
  reminder_type VARCHAR(30) NOT NULL DEFAULT 'custom',
  reminder_time TIME NOT NULL,
  repeat_days VARCHAR(10)[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reminders_user ON reminders(user_id);
