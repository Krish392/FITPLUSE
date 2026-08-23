import { useEffect, useState } from 'react';
import { dashboardApi } from '../api/endpoints';
import ComparisonBarChart from '../components/charts/ComparisonBarChart';
import LoadingSpinner from '../components/LoadingSpinner';

const PERIODS = [
  { key: 'daily', label: 'Daily (7 days)' },
  { key: 'weekly', label: 'Weekly (6 weeks)' },
  { key: 'monthly', label: 'Monthly (6 months)' },
];

export default function Progress() {
  const [period, setPeriod] = useState('daily');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    dashboardApi
      .progress(period)
      .then((res) => setRows(res.data.rows))
      .finally(() => setLoading(false));
  }, [period]);

  const labels = rows.map((r) => r.label);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Progress</h1>
          <p className="page-subtitle">Compare your activity across different time frames.</p>
        </div>
        <div className="segmented">
          {PERIODS.map((p) => (
            <button key={p.key} className={p.key === period ? 'segmented-btn segmented-btn--active' : 'segmented-btn'} onClick={() => setPeriod(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : rows.length > 0 ? (
        <>
          <div className="card">
            <h3>Steps</h3>
            <ComparisonBarChart labels={labels} datasets={[{ label: 'Steps', data: rows.map((r) => Number(r.steps) || 0), color: '#00c2a8' }]} />
          </div>
          <div className="card">
            <h3>Calories Burned</h3>
            <ComparisonBarChart labels={labels} datasets={[{ label: 'Calories', data: rows.map((r) => Number(r.calories_burned) || 0), color: '#ffab2e' }]} />
          </div>
          <div className="card">
            <h3>Active Minutes</h3>
            <ComparisonBarChart labels={labels} datasets={[{ label: 'Minutes', data: rows.map((r) => Number(r.active_minutes) || 0), color: '#7c7ff2' }]} />
          </div>
        </>
      ) : (
        <p className="empty-state">Not enough data yet for this comparison. Log some activity first!</p>
      )}
    </div>
  );
}
