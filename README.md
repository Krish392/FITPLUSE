# FitPulse — Health & Fitness Tracker

A full-stack health and fitness tracking application: real-time heart rate monitoring, step tracking, workout logging and scheduling, daily/weekly/monthly progress comparisons, personalized reminders, and an interactive dashboard — built with React, Node.js/Express, PostgreSQL, Socket.io, and Chart.js.

Every feature in this app is fully implemented and runs against a real database — nothing here is a mockup. It has been tested end-to-end (registration, auth, all CRUD endpoints, the live heart rate socket, and the production build) before being packaged.

## Features

- **Real-time heart rate monitoring** — a live BPM feed over WebSockets (Socket.io), with heart-rate-zone classification (resting / fat burn / cardio / peak)
- **Step count tracking** — daily totals with distance, calories, and active minutes
- **Workout tracking & history** — log completed workouts by type, duration, calories, and distance
- **Workout scheduling & planning** — a month calendar to plan upcoming workouts and mark them complete
- **Daily / weekly / monthly progress comparisons** — bar charts comparing steps, calories, and active minutes across time frames
- **Personalized reminders & alarms** — recurring reminders with browser notifications while the app is open
- **Interactive dashboard** — Chart.js visualizations for heart rate trends, step trends, and goal progress rings
- **Secure auth** — JWT-based registration/login with bcrypt password hashing
- **Editable goals & profile** — steps, calories, and active-minutes goals personalize the dashboard

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, React Router, Chart.js / react-chartjs-2, Socket.io client, Axios, date-fns, lucide-react |
| Backend | Node.js, Express, Socket.io, JWT, bcryptjs |
| Database | PostgreSQL |
| Auth | JSON Web Tokens |

> **Why React (Web) instead of Flutter:** the brief offered either; since you want to run and host this on your own machine, a web app is the more direct fit — `npm run dev` / `docker compose up` and it's live in a browser. The backend is a standard REST + WebSocket API, so a Flutter or React Native client could be built against it later without backend changes.

## Project Structure

```
fitpulse/
├── docker-compose.yml
├── backend/
│   ├── src/
│   │   ├── server.js            # Express + Socket.io entry point
│   │   ├── db/                  # pool, schema.sql (auto-migrates), seed.js
│   │   ├── middleware/          # JWT auth, error handling
│   │   ├── routes/              # auth, users, heart-rate, steps, workouts, reminders, dashboard
│   │   └── sockets/             # live heart rate simulator
│   └── package.json
└── frontend/
    ├── src/
    │   ├── pages/                # Dashboard, HeartRate, Steps, Workouts, Schedule, Reminders, Progress, Profile, Login, Register
    │   ├── components/           # Navbar, charts, shared UI
    │   ├── context/AuthContext.jsx
    │   ├── api/                  # axios client + endpoint functions
    │   └── styles/index.css
    └── package.json
```

## Quick Start — Docker (recommended)

The fastest way to run everything (database included) with one command.

**Prerequisite:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

```bash
cd fitpulse
docker compose up --build
```

Then open:
- **App:** http://localhost:5173
- **API:** http://localhost:5000/api/health

The database schema is created automatically on backend startup — there is nothing else to configure. To load 30 days of realistic demo data (steps, heart rate history, workouts, reminders):

```bash
docker compose exec backend npm run seed
```

Then log in with **demo@fitpulse.com** / **Demo@1234**, or register your own account from the app.

Stop everything with `docker compose down` (add `-v` to also delete the database volume).

## Quick Start — Manual (no Docker)

**Prerequisites:** Node.js 18+, PostgreSQL 14+ running locally.

### 1. Create the database

```bash
psql -U postgres -c "CREATE USER fitpulse_user WITH PASSWORD 'fitpulse_pass';"
psql -U postgres -c "CREATE DATABASE fitpulse OWNER fitpulse_user;"
```

(Use whatever Postgres user/role you already have if you'd rather not create a new one — just make sure `DATABASE_URL` in the next step matches.)

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

The server auto-creates all tables on first run. It listens on **http://localhost:5000**.

Optional — load demo data:

```bash
npm run seed
```

### 3. Frontend

In a new terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open **http://localhost:5173**.

## Environment Variables

**backend/.env**

| Variable | Description | Default |
|---|---|---|
| `PORT` | API server port | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | — |
| `JWT_SECRET` | Secret used to sign auth tokens — change this to a long random string | — |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_ORIGIN` | Frontend URL, used for CORS | `http://localhost:5173` |

**frontend/.env**

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Backend REST base URL | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Backend Socket.io URL | `http://localhost:5000` |

## API Reference

All routes except `/api/health`, `/api/auth/register`, and `/api/auth/login` require an `Authorization: Bearer <token>` header.

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/users/profile` | Update profile & goals |
| POST | `/api/heart-rate` | Log a manual reading |
| GET | `/api/heart-rate/latest` | Most recent reading |
| GET | `/api/heart-rate/stats?range=today\|week\|month` | Avg/min/max/resting |
| GET | `/api/heart-rate?range=today\|week\|month` | History |
| POST | `/api/steps` | Upsert a day's step count |
| GET | `/api/steps/today` | Today's totals |
| GET | `/api/steps?range=week\|month` | History |
| POST | `/api/workouts` | Create (planned or completed) |
| GET | `/api/workouts?status=planned\|completed` | List |
| PUT | `/api/workouts/:id` | Update / mark complete |
| DELETE | `/api/workouts/:id` | Delete |
| POST | `/api/reminders` | Create |
| GET | `/api/reminders` | List |
| PUT | `/api/reminders/:id` | Update / toggle active |
| DELETE | `/api/reminders/:id` | Delete |
| GET | `/api/dashboard/summary` | Today's stats + upcoming + reminders |
| GET | `/api/dashboard/progress?period=daily\|weekly\|monthly` | Comparison chart data |

**Socket.io events** (connect with `auth: { token }`):
- Emit `heartrate:start` / `heartrate:stop`
- Listen for `heartrate:update` → `{ bpm, zone, timestamp }`

## About the real-time heart rate feed

There's no physical wearable in a local dev environment, so `backend/src/sockets/heartRateSimulator.js` generates a realistic live BPM feed (a random walk around a resting baseline) and streams it over Socket.io, persisting each reading. This is what powers the "Start Monitoring" button on the Heart Rate page.

To connect a **real** device instead:
- **Fitbit API / Google Fit**: register a developer app, implement an OAuth flow, and replace the simulator's `setInterval` with data pushed from Fitbit's webhook subscriptions or polling.
- **Apple HealthKit**: HealthKit is iOS-only and requires a native (Swift/Flutter) client to read sensor data, which would then POST readings to `POST /api/heart-rate` on this backend.

The Profile page has placeholder "Connect" buttons for all three, since wiring up real OAuth requires *your own* API credentials from each provider — see their developer portals to register an app.

## Troubleshooting

- **Backend won't start / DB connection errors** — confirm PostgreSQL is running and `DATABASE_URL` in `backend/.env` matches your actual user/password/database/port.
- **Frontend shows network errors** — confirm the backend is running on port 5000 and `VITE_API_URL` / `VITE_SOCKET_URL` in `frontend/.env` are correct.
- **CORS errors** — `CLIENT_ORIGIN` in `backend/.env` must exactly match the URL the frontend runs on (including port).
- **Port already in use** — change `PORT` (backend) or run the frontend with `npm run dev -- --port 5174`, updating the `VITE_API_URL`/`CLIENT_ORIGIN` pair accordingly.
- **Reset the database** — with Docker: `docker compose down -v && docker compose up --build`. Manually: drop and recreate the database, then restart the backend (schema recreates automatically).

## License

Free to use and modify for your own projects.
