import { useEffect, useState } from 'react';
import { Plus, Trash2, BellRing, Bell } from 'lucide-react';
import { reminderApi } from '../api/endpoints';
import LoadingSpinner from '../components/LoadingSpinner';

const TYPES = ['workout', 'hydration', 'medication', 'sleep', 'custom'];
const DAYS = [
  { key: 'sun', label: 'S' },
  { key: 'mon', label: 'M' },
  { key: 'tue', label: 'T' },
  { key: 'wed', label: 'W' },
  { key: 'thu', label: 'T' },
  { key: 'fri', label: 'F' },
  { key: 'sat', label: 'S' },
];
const emptyForm = { title: '', message: '', reminder_type: 'custom', reminder_time: '08:00', repeat_days: [] };

export default function Reminders() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notifPermission, setNotifPermission] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');

  const load = async () => {
    const res = await reminderApi.list();
    setReminders(res.data.reminders);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  // Client-side alarm check: fires a browser notification when the current
  // time matches an active reminder. This only works while the tab is open -
  // for background alerts, wire this up to a push-notification service.
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const hhmm = now.toTimeString().slice(0, 5);
      const dow = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][now.getDay()];
      reminders.forEach((r) => {
        if (!r.is_active) return;
        const matchesTime = r.reminder_time?.slice(0, 5) === hhmm;
        const matchesDay = !r.repeat_days?.length || r.repeat_days.includes(dow);
        if (matchesTime && matchesDay && now.getSeconds() < 5) {
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification(r.title, { body: r.message || 'Reminder from FitPulse' });
          }
        }
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [reminders]);

  const requestPermission = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  };

  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const toggleDay = (key) => {
    setForm((f) => ({
      ...f,
      repeat_days: f.repeat_days.includes(key) ? f.repeat_days.filter((d) => d !== key) : [...f.repeat_days, key],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('Please name this reminder');
      return;
    }
    setSaving(true);
    try {
      await reminderApi.create(form);
      setForm(emptyForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save reminder');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (r) => {
    await reminderApi.update(r.id, { is_active: !r.is_active });
    await load();
  };

  const remove = async (id) => {
    await reminderApi.remove(id);
    await load();
  };

  if (loading) return <LoadingSpinner label="Loading reminders..." />;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Reminders & Alarms</h1>
          <p className="page-subtitle">Personalized nudges to keep you on track.</p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowForm((s) => !s)}>
          <Plus size={16} /> New Reminder
        </button>
      </div>

      {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
        <div className="alert alert--info">
          <span>Enable browser notifications so reminders can alert you while FitPulse is open.</span>
          <button className="btn btn--ghost btn--sm" onClick={requestPermission}>
            Enable Notifications
          </button>
        </div>
      )}

      {showForm && (
        <div className="card">
          <h3>New Reminder</h3>
          <form className="form form--grid" onSubmit={handleSubmit}>
            <label>
              Title
              <input value={form.title} onChange={handleChange('title')} placeholder="e.g. Drink Water" />
            </label>
            <label>
              Type
              <select value={form.reminder_type} onChange={handleChange('reminder_type')}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t[0].toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Time
              <input type="time" value={form.reminder_time} onChange={handleChange('reminder_time')} />
            </label>
            <label className="form-field--full">
              Message
              <input value={form.message} onChange={handleChange('message')} placeholder="Optional note shown in the alert" />
            </label>
            <div className="form-field--full">
              <span className="form-label-standalone">Repeat on</span>
              <div className="day-picker">
                {DAYS.map((d) => (
                  <button type="button" key={d.key} className={`day-chip ${form.repeat_days.includes(d.key) ? 'day-chip--active' : ''}`} onClick={() => toggleDay(d.key)}>
                    {d.label}
                  </button>
                ))}
              </div>
              <p className="form-hint">Leave all days unselected to repeat every day.</p>
            </div>
            {error && <p className="form-error form-field--full">{error}</p>}
            <div className="form-actions form-field--full">
              <button type="button" className="btn btn--ghost" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Reminder'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="reminder-list">
        {reminders.length > 0 ? (
          reminders.map((r) => (
            <div className={`reminder-card ${!r.is_active ? 'reminder-card--muted' : ''}`} key={r.id}>
              <div className="reminder-card-icon">{r.is_active ? <BellRing size={20} /> : <Bell size={20} />}</div>
              <div className="reminder-card-body">
                <p className="reminder-card-title">{r.title}</p>
                <p className="reminder-card-meta">
                  {r.reminder_time?.slice(0, 5)} • {r.repeat_days?.length ? r.repeat_days.join(', ') : 'Every day'} • {r.reminder_type}
                </p>
                {r.message && <p className="reminder-card-message">{r.message}</p>}
              </div>
              <div className="reminder-card-actions">
                <label className="switch">
                  <input type="checkbox" checked={r.is_active} onChange={() => toggleActive(r)} />
                  <span className="switch-slider" />
                </label>
                <button className="icon-btn icon-btn--danger" onClick={() => remove(r.id)} aria-label="Delete reminder">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="empty-state">No reminders yet. Create one to get personalized nudges.</p>
        )}
      </div>
    </div>
  );
}
