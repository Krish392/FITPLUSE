import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../api/endpoints';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    date_of_birth: user?.date_of_birth ? user.date_of_birth.slice(0, 10) : '',
    gender: user?.gender || '',
    height_cm: user?.height_cm || '',
    weight_kg: user?.weight_kg || '',
    daily_step_goal: user?.daily_step_goal || 10000,
    daily_calorie_goal: user?.daily_calorie_goal || 500,
    daily_active_minutes_goal: user?.daily_active_minutes_goal || 30,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const res = await userApi.updateProfile(form);
      updateUser(res.data.user);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Profile & Goals</h1>
          <p className="page-subtitle">Personalize your targets so your dashboard reflects you.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 640 }}>
        <form className="form form--grid" onSubmit={handleSubmit}>
          <label>
            Name
            <input value={form.name} onChange={handleChange('name')} />
          </label>
          <label>
            Email
            <input value={user?.email || ''} disabled />
          </label>
          <label>
            Date of birth
            <input type="date" value={form.date_of_birth} onChange={handleChange('date_of_birth')} />
          </label>
          <label>
            Gender
            <select value={form.gender} onChange={handleChange('gender')}>
              <option value="">Prefer not to say</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>
            Height (cm)
            <input type="number" value={form.height_cm} onChange={handleChange('height_cm')} />
          </label>
          <label>
            Weight (kg)
            <input type="number" value={form.weight_kg} onChange={handleChange('weight_kg')} />
          </label>

          <div className="form-field--full form-divider">Daily Goals</div>

          <label>
            Step goal
            <input type="number" value={form.daily_step_goal} onChange={handleChange('daily_step_goal')} />
          </label>
          <label>
            Calorie goal
            <input type="number" value={form.daily_calorie_goal} onChange={handleChange('daily_calorie_goal')} />
          </label>
          <label>
            Active minutes goal
            <input type="number" value={form.daily_active_minutes_goal} onChange={handleChange('daily_active_minutes_goal')} />
          </label>

          {message && <p className="form-success form-field--full">{message}</p>}
          {error && <p className="form-error form-field--full">{error}</p>}
          <div className="form-actions form-field--full">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      <div className="card" style={{ maxWidth: 640 }}>
        <h3>Device Integrations</h3>
        <p className="page-subtitle">Connect a wearable to sync data automatically. Each provider requires your own API credentials — see the README.</p>
        <div className="integration-row">
          <span>Fitbit</span>
          <button className="btn btn--ghost btn--sm" disabled>
            Connect
          </button>
        </div>
        <div className="integration-row">
          <span>Apple HealthKit</span>
          <button className="btn btn--ghost btn--sm" disabled>
            Connect
          </button>
        </div>
        <div className="integration-row">
          <span>Google Fit</span>
          <button className="btn btn--ghost btn--sm" disabled>
            Connect
          </button>
        </div>
      </div>
    </div>
  );
}
