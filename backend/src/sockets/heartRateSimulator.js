const jwt = require('jsonwebtoken');
const { pool } = require('../db/pool');
const { calcAge, heartRateZone } = require('../utils/helpers');

/**
 * Simulates a real-time wearable heart rate feed over Socket.io.
 *
 * There is no physical sensor in a local dev environment, so this generates
 * a believable reading every 2 seconds using a random walk around a resting
 * baseline, persists each reading, and streams it to the connected client.
 * To wire up a real device, replace the setInterval body with data received
 * from the Fitbit / HealthKit / Google Fit webhook or SDK callback.
 */
function registerHeartRateSocket(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    let interval = null;
    let current = 70 + Math.floor(Math.random() * 8);

    socket.on('heartrate:start', async () => {
      if (interval) return;

      let age = 30;
      try {
        const result = await pool.query('SELECT date_of_birth FROM users WHERE id = $1', [socket.userId]);
        age = calcAge(result.rows[0]?.date_of_birth);
      } catch (e) {
        // fall back to default age if lookup fails
      }

      interval = setInterval(async () => {
        const delta = Math.floor(Math.random() * 7) - 3;
        current = Math.min(185, Math.max(55, current + delta));
        const zone = heartRateZone(current, age);

        socket.emit('heartrate:update', { bpm: current, zone, timestamp: new Date().toISOString() });

        try {
          await pool.query('INSERT INTO heart_rate_logs (user_id, bpm, zone) VALUES ($1, $2, $3)', [socket.userId, current, zone]);
        } catch (e) {
          console.error('Failed to persist heart rate reading:', e.message);
        }
      }, 2000);
    });

    socket.on('heartrate:stop', () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    });

    socket.on('disconnect', () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    });
  });
}

module.exports = { registerHeartRateSocket };
