import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Footprints, Plus } from 'lucide-react';
import { stepsApi } from '../api/endpoints';
import GoalProgressRing from '../components/charts/GoalProgressRing';
import ComparisonBarChart from '../components/charts/ComparisonBarChart';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';

export default function Steps() {
  const { user } = useAuth();
  const [today, setToday] = useState(null);
  const [range, setRange] = useState('week');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [manualSteps, setManualSteps] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadAll = async (r = range) => {
    const [todayRes, historyRes] = await Promise.all([stepsApi.today(), stepsApi.history(r)]);
    setToday(todayRes.data.log);
    setHistory(historyRes.data.logs);
  };

  useEffect(() => {
    setLoading(true);
    loadAll(range).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const handleLog = async (e) => {
    e.preventDefault();
    setError('');
    const steps = Number(manualSteps);
    if (!steps || steps < 0) {
      setError('Enter a valid step count');
      return;
    }
    setSaving(true);
    try {
      const distance = +(steps * 0.0008).toFixed(2);
      const calories = Math.round(steps * 0.045);
      const activeMinutes = Math.round(steps / 130);
      await stepsApi.log({ steps, distance_km: distance, calories_burned: calories, active_minutes: activeMinutes });
      setManualSteps('');
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save step count');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading step data..." />;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Steps</h1>
          <p className="page-subtitle">Track your daily movement and progress toward your goal.</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card card--center">
          <GoalProgressRing value={today?.steps || 0} goal={user?.daily_step_goal || 10000} label="steps" color="#00c2a8" size={180} />
          <div className="steps-meta-row">
            <div>
              <span>{today?.distance_km || 0} km</span>
              <small>Distance</small>
            </div>
            <div>
              <span>{today?.calories_burned || 0}</span>
              <small>Calories</small>
            </div>
            <div>
              <span>{today?.active_minutes || 0} min</span>
              <small>Active</small>
            </div>
          </div>
        </div>

        <div className="card">
          <h3>
            <Footprints size={18} /> Log Steps
          </h3>
          <p className="page-subtitle">No wearable connected? Log today's steps manually.</p>
          <form className="form" onSubmit={handleLog}>
            <label>
              Step count
              <input type="number" min="0" value={manualSteps} onChange={(e) => setManualSteps(e.target.value)} placeholder="e.g. 8000" />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="btn btn--primary" type="submit" disabled={saving}>
              <Plus size={16} /> {saving ? 'Saving...' : 'Save Steps'}
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-header-row">
          <h3>Step History</h3>
          <div className="segmented">
            {['week', 'month'].map((r) => (
              <button key={r} className={r === range ? 'segmented-btn segmented-btn--active' : 'segmented-btn'} onClick={() => setRange(r)}>
                {r[0].toUpperCase() + r.slice(1)}
              </button>
            ))}
          </div>
        </div>
        {history.length > 0 ? (
          <ComparisonBarChart
            labels={history.map((h) => format(new Date(h.log_date), range === 'week' ? 'EEE' : 'MMM d'))}
            datasets={[{ label: 'Steps', data: history.map((h) => h.steps), color: '#00c2a8' }]}
          />
        ) : (
          <p className="empty-state">No step history for this period.</p>
        )}
      </div>
    </div>
  );
}
