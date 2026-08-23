import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Footprints, HeartPulse, Flame, Clock3, CalendarClock, BellRing } from 'lucide-react';
import { dashboardApi, heartRateApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import GoalProgressRing from '../components/charts/GoalProgressRing';
import TrendLineChart from '../components/charts/TrendLineChart';
import ComparisonBarChart from '../components/charts/ComparisonBarChart';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [weekly, setWeekly] = useState([]);
  const [hrTrend, setHrTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [summaryRes, progressRes, hrRes] = await Promise.all([
          dashboardApi.summary(),
          dashboardApi.progress('daily'),
          heartRateApi.history('today'),
        ]);
        setSummary(summaryRes.data);
        setWeekly(progressRes.data.rows);
        setHrTrend(hrRes.data.logs);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not load dashboard data');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;
  if (error) return <div className="alert alert--error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="page-subtitle">{format(new Date(), 'EEEE, MMMM d')} — here's your day so far.</p>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard icon={Footprints} label="Steps Today" value={summary.todaySteps.toLocaleString()} sub={`Goal: ${summary.stepGoal.toLocaleString()}`} accent="coral" />
        <StatCard
          icon={HeartPulse}
          label="Heart Rate"
          value={summary.latestHeartRate ? `${summary.latestHeartRate.bpm} bpm` : '—'}
          sub={summary.latestHeartRate ? summary.latestHeartRate.zone.replace('-', ' ') : 'No readings yet'}
          accent="rose"
        />
        <StatCard icon={Flame} label="Calories Burned" value={summary.caloriesBurned.toLocaleString()} sub={`Goal: ${summary.calorieGoal.toLocaleString()}`} accent="amber" />
        <StatCard icon={Clock3} label="Active Minutes" value={summary.activeMinutes} sub={`Goal: ${summary.activeMinutesGoal} min`} accent="teal" />
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Today's Heart Rate</h3>
          {hrTrend.length > 0 ? (
            <TrendLineChart
              labels={hrTrend.map((l) => format(new Date(l.recorded_at), 'h:mm a'))}
              data={hrTrend.map((l) => l.bpm)}
              label="BPM"
              color="#ff4d5e"
              suffix=" bpm"
            />
          ) : (
            <p className="empty-state">No heart rate readings yet today. Head to the Heart Rate page to start monitoring.</p>
          )}
        </div>

        <div className="card card--center">
          <h3>Step Goal Progress</h3>
          <GoalProgressRing value={summary.todaySteps} goal={summary.stepGoal} label="steps" color="#ff4d5e" size={170} />
        </div>
      </div>

      <div className="card">
        <h3>This Week's Steps</h3>
        {weekly.length > 0 ? (
          <ComparisonBarChart
            labels={weekly.map((w) => format(new Date(w.log_date), 'EEE'))}
            datasets={[{ label: 'Steps', data: weekly.map((w) => Number(w.steps)), color: '#00c2a8' }]}
          />
        ) : (
          <p className="empty-state">No step data yet this week.</p>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>
            <CalendarClock size={18} /> Upcoming Workouts
          </h3>
          {summary.upcomingWorkouts.length > 0 ? (
            <ul className="simple-list">
              {summary.upcomingWorkouts.map((w) => (
                <li key={w.id}>
                  <span className="simple-list-title">{w.title}</span>
                  <span className="simple-list-meta">{format(new Date(w.scheduled_at), 'MMM d, h:mm a')}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-state">Nothing scheduled. Plan a workout to see it here.</p>
          )}
        </div>

        <div className="card">
          <h3>
            <BellRing size={18} /> Active Reminders
          </h3>
          {summary.activeReminders.length > 0 ? (
            <ul className="simple-list">
              {summary.activeReminders.map((r) => (
                <li key={r.id}>
                  <span className="simple-list-title">{r.title}</span>
                  <span className="simple-list-meta">{r.reminder_time?.slice(0, 5)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-state">No active reminders.</p>
          )}
        </div>
      </div>
    </div>
  );
}
