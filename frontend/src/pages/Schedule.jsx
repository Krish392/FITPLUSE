import { useEffect, useMemo, useState } from 'react';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, getDay, isSameDay, isToday, addMonths, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, CheckCircle2, Trash2, CalendarClock } from 'lucide-react';
import { workoutApi } from '../api/endpoints';
import LoadingSpinner from '../components/LoadingSpinner';

const WORKOUT_TYPES = ['Running', 'Cycling', 'Yoga', 'Strength Training', 'Swimming', 'HIIT', 'Walking', 'Other'];
const emptyForm = { title: '', workout_type: 'Running', time: '07:00', duration_minutes: '', notes: '' };

export default function Schedule() {
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [monthCursor, setMonthCursor] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const res = await workoutApi.list({ status: 'planned' });
    setWorkouts(res.data.workouts);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const daysInMonth = useMemo(() => {
    const start = startOfMonth(monthCursor);
    const end = endOfMonth(monthCursor);
    return eachDayOfInterval({ start, end });
  }, [monthCursor]);

  const leadingBlanks = getDay(startOfMonth(monthCursor));

  const workoutsByDay = (day) => workouts.filter((w) => w.scheduled_at && isSameDay(new Date(w.scheduled_at), day));
  const selectedDayWorkouts = workoutsByDay(selectedDate).sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));

  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('Please give this workout a title');
      return;
    }
    setSaving(true);
    try {
      const [h, m] = form.time.split(':').map(Number);
      const scheduled = new Date(selectedDate);
      scheduled.setHours(h, m, 0, 0);
      await workoutApi.create({
        title: form.title,
        workout_type: form.workout_type,
        status: 'planned',
        scheduled_at: scheduled.toISOString(),
        duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null,
        notes: form.notes,
      });
      setForm(emptyForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not schedule workout');
    } finally {
      setSaving(false);
    }
  };

  const markComplete = async (w) => {
    await workoutApi.update(w.id, { status: 'completed', completed_at: new Date().toISOString() });
    await load();
  };

  const remove = async (id) => {
    await workoutApi.remove(id);
    await load();
  };

  if (loading) return <LoadingSpinner label="Loading your schedule..." />;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Schedule</h1>
          <p className="page-subtitle">Plan upcoming workouts and keep your routine on track.</p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowForm((s) => !s)}>
          <Plus size={16} /> Schedule Workout
        </button>
      </div>

      <div className="grid-2 grid-2--calendar">
        <div className="card">
          <div className="calendar-header">
            <button className="icon-btn" onClick={() => setMonthCursor((d) => subMonths(d, 1))} aria-label="Previous month">
              <ChevronLeft size={18} />
            </button>
            <h3>{format(monthCursor, 'MMMM yyyy')}</h3>
            <button className="icon-btn" onClick={() => setMonthCursor((d) => addMonths(d, 1))} aria-label="Next month">
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="calendar-grid">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i} className="calendar-dow">
                {d}
              </div>
            ))}
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`b${i}`} />
            ))}
            {daysInMonth.map((day) => {
              const has = workoutsByDay(day).length > 0;
              return (
                <button
                  key={day.toISOString()}
                  className={`calendar-day ${isSameDay(day, selectedDate) ? 'calendar-day--selected' : ''} ${isToday(day) ? 'calendar-day--today' : ''}`}
                  onClick={() => setSelectedDate(day)}
                >
                  {format(day, 'd')}
                  {has && <span className="calendar-dot" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="card">
          <h3>
            <CalendarClock size={18} /> {format(selectedDate, 'EEEE, MMM d')}
          </h3>
          {selectedDayWorkouts.length > 0 ? (
            <ul className="schedule-list">
              {selectedDayWorkouts.map((w) => (
                <li key={w.id} className="schedule-item">
                  <div>
                    <p className="schedule-item-title">{w.title}</p>
                    <p className="schedule-item-meta">
                      {format(new Date(w.scheduled_at), 'h:mm a')} • {w.workout_type}
                      {w.duration_minutes ? ` • ${w.duration_minutes} min` : ''}
                    </p>
                  </div>
                  <div className="schedule-item-actions">
                    <button className="icon-btn icon-btn--success" title="Mark complete" onClick={() => markComplete(w)}>
                      <CheckCircle2 size={18} />
                    </button>
                    <button className="icon-btn icon-btn--danger" title="Remove" onClick={() => remove(w.id)}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-state">Nothing scheduled for this day yet.</p>
          )}

          {showForm && (
            <form className="form" onSubmit={handleSubmit} style={{ marginTop: 20 }}>
              <label>
                Title
                <input value={form.title} onChange={handleChange('title')} placeholder="e.g. Evening Ride" />
              </label>
              <label>
                Type
                <select value={form.workout_type} onChange={handleChange('workout_type')}>
                  {WORKOUT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Time
                <input type="time" value={form.time} onChange={handleChange('time')} />
              </label>
              <label>
                Planned duration (min)
                <input type="number" min="0" value={form.duration_minutes} onChange={handleChange('duration_minutes')} />
              </label>
              <label>
                Notes
                <textarea rows={2} value={form.notes} onChange={handleChange('notes')} />
              </label>
              {error && <p className="form-error">{error}</p>}
              <div className="form-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? 'Saving...' : `Add to ${format(selectedDate, 'MMM d')}`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
