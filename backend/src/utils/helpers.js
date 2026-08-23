function calcAge(dob) {
  if (!dob) return 30; // reasonable default when the user hasn't set a birth date
  const diffMs = Date.now() - new Date(dob).getTime();
  return Math.max(1, Math.floor(diffMs / (365.25 * 24 * 60 * 60 * 1000)));
}

/**
 * Classifies a BPM reading into a heart rate zone using the standard
 * %-of-max-heart-rate method (max HR ~= 220 - age).
 */
function heartRateZone(bpm, age = 30) {
  const maxHr = 220 - age;
  const pct = (bpm / maxHr) * 100;
  if (pct < 50) return 'resting';
  if (pct < 70) return 'fat-burn';
  if (pct < 85) return 'cardio';
  return 'peak';
}

function toDateOnly(date) {
  return new Date(date).toISOString().slice(0, 10);
}

module.exports = { calcAge, heartRateZone, toDateOnly };
