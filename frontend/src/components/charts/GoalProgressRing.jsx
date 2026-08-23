export default function GoalProgressRing({ value, goal, label, unit = '', color = '#ff4d5e', size = 150 }) {
  const pct = goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0;
  const strokeWidth = size < 130 ? 9 : 11;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;
  const center = size / 2;

  return (
    <div className="progress-ring" style={{ width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="#eef0f6" strokeWidth={strokeWidth} />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
          className="progress-ring-arc"
        />
        <text x="50%" y="47%" textAnchor="middle" dominantBaseline="middle" className="progress-ring-value">
          {pct}%
        </text>
        <text x="50%" y="63%" textAnchor="middle" dominantBaseline="middle" className="progress-ring-label">
          {label}
        </text>
      </svg>
      <p className="progress-ring-caption">
        {value.toLocaleString()}
        {unit} of {goal.toLocaleString()}
        {unit}
      </p>
    </div>
  );
}
