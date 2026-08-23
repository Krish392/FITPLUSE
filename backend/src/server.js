require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const { initDb } = require('./db/pool');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { registerHeartRateSocket } = require('./sockets/heartRateSimulator');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const heartRateRoutes = require('./routes/heartRate');
const stepsRoutes = require('./routes/steps');
const workoutRoutes = require('./routes/workouts');
const reminderRoutes = require('./routes/reminders');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const server = http.createServer(app);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const io = new Server(server, {
  cors: { origin: CLIENT_ORIGIN, credentials: true },
});

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again later' },
});
app.use('/api/auth', authLimiter);

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/heart-rate', heartRateRoutes);
app.use('/api/steps', stepsRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

registerHeartRateSocket(io);

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await initDb();
    server.listen(PORT, () => {
      console.log(`FitPulse API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
