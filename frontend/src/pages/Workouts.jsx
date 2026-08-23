import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Dumbbell, Plus, Trash2 } from 'lucide-react';
import { workoutApi } from '../api/endpoints';
import LoadingSpinner from '../components/LoadingSpinner';

const WORKOUT_TYPES = ['Running', 'Cycling', 'Yoga', 'Strength Training', 'Swimming', 'HIIT', 'Walking', 'Other'];
const emptyForm = { title: '', workout_type: 'Running', duration_minutes: '', calories_burned: '', distance_km: '', notes: '' };

export default function Workouts() {
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const res = await workoutApi.list({ status: 'completed' });
    setWorkouts(res.data.workouts);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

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
      await workoutApi.create({
        ...form,
        status: 'completed',
        completed_at: new Date().toISOString(),
        duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null,
        calories_burned: form.calories_burned ? Number(form.calories_burned) : null,
        distance_km: form.distance_km ? Number(form.distance_km) : null,
      });
      setForm(emptyForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save workout');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await workoutApi.remove(id);
    setWorkouts((w) => w.filter((x) => x.id !== id));
  };

  if (loading) return <LoadingSpinner label="Loading workouts..." />;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Workouts</h1>
          <p className="page-subtitle">Your completed workout history.</p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowForm((s) => !s)}>
          <Plus size={16} /> Log Workout
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h3>Log a Completed Workout</h3>
          <form className="form form--grid" onSubmit={handleSubmit}>
            <label>
              Title
              <input value={form.title} onChange={handleChange('title')} placeholder="e.g. Morning Run" />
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
              Duration (min)
              <input type="number" min="0" value={form.duration_minutes} onChange={handleChange('duration_minutes')} />
            </label>
            <label>
              Calories burned
              <input type="number" min="0" value={form.calories_burned} onChange={handleChange('calories_burned')} />
            </label>
            <label>
              Distance (km)
              <input type="number" min="0" step="0.1" value={form.distance_km} onChange={handleChange('distance_km')} />
            </label>
            <label className="form-field--full">
              Notes
              <textarea value={form.notes} onChange={handleChange('notes')} rows={2} />
            </label>
            {error && <p className="form-error form-field--full">{error}</p>}
            <div className="form-actions form-field--full">
              <button type="button" className="btn btn--ghost" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Workout'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="workout-grid">
        {workouts.length > 0 ? (
          workouts.map((w) => (
            <div className="workout-card" key={w.id}>
              <div className="workout-card-icon">
                <Dumbbell size={20} />
              </div>
              <div className="workout-card-body">
                <div className="workout-card-top">
                  <h4>{w.title}</h4>
                  <button className="icon-btn icon-btn--danger" onClick={() => handleDelete(w.id)} aria-label="Delete workout">
                    <Trash2 size={16} />
                  </button>
                </div>
                <p className="workout-card-type">
                  {w.workout_type} • {w.completed_at ? format(new Date(w.completed_at), 'MMM d, yyyy') : ''}
                </p>
                <div className="workout-card-stats">
                  {w.duration_minutes && <span>{w.duration_minutes} min</span>}
                  {w.calories_burned && <span>{w.calories_burned} cal</span>}
                  {w.distance_km && <span>{w.distance_km} km</span>}
                </div>
                {w.notes && <p className="workout-card-notes">{w.notes}</p>}
              </div>
            </div>
          ))
        ) : (
          <p className="empty-state">No completed workouts yet. Log your first one above.</p>
        )}
      </div>
    </div>
  );
}
