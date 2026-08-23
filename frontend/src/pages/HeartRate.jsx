import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { format } from 'date-fns';
import { Play, Square, HeartPulse } from 'lucide-react';
import { heartRateApi } from '../api/endpoints';
import TrendLineChart from '../components/charts/TrendLineChart';
import LoadingSpinner from '../components/LoadingSpinner';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
const ZONE_LABELS = { resting: 'Resting', 'fat-burn': 'Fat Burn', cardio: 'Cardio', peak: 'Peak' };

export default function HeartRate() {
  const [monitoring, setMonitoring] = useState(false);
  const [current, setCurrent] = useState(null);
  const [liveReadings, setLiveReadings] = useState([]);
  const [range, setRange] = useState('today');
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socketError, setSocketError] = useState('');
  const socketRef = useRef(null);

  const loadHistory = async (r) => {
    const [historyRes, statsRes] = await Promise.all([heartRateApi.history(r), heartRateApi.stats(r)]);
    setHistory(historyRes.data.logs);
    setStats(statsRes.data);
  };

  useEffect(() => {
    setLoading(true);
    loadHistory(range).finally(() => setLoading(false));
  }, [range]);

  useEffect(() => {
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  const startMonitoring = () => {
    setSocketError('');
    const token = localStorage.getItem('fitpulse_token');
    const socket = io(SOCKET_URL, { auth: { token } });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('heartrate:start');
      setMonitoring(true);
    });

    socket.on('heartrate:update', (payload) => {
      setCurrent(payload);
      setLiveReadings((prev) => [...prev.slice(-29), payload]);
    });

    socket.on('connect_error', (err) => {
      setSocketError(err.message || 'Could not connect to the live heart rate feed');
      setMonitoring(false);
    });
  };

  const stopMonitoring = () => {
    if (socketRef.current) {
      socketRef.current.emit('heartrate:stop');
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setMonitoring(false);
    if (range === 'today') loadHistory('today');
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Heart Rate</h1>
          <p className="page-subtitle">Live monitoring and historical trends.</p>
        </div>
      </div>

      <div className="card card--center hr-monitor">
        <div className={`hr-display ${monitoring ? 'hr-display--live' : ''}`}>
          <HeartPulse size={36} className="hr-display-icon" />
          <span className="hr-display-value">{current ? current.bpm : '--'}</span>
          <span className="hr-display-unit">BPM</span>
        </div>
        {current && <p className={`hr-zone-badge hr-zone-badge--${current.zone}`}>{ZONE_LABELS[current.zone] || current.zone}</p>}
        <button className={monitoring ? 'btn btn--danger' : 'btn btn--primary'} onClick={monitoring ? stopMonitoring : startMonitoring}>
          {monitoring ? <Square size={16} /> : <Play size={16} />}
          {monitoring ? 'Stop Monitoring' : 'Start Monitoring'}
        </button>
        {socketError && <p className="form-error">{socketError}</p>}
        <p className="hr-monitor-hint">
          Simulates a live wearable feed. In production this connects to Fitbit, Apple HealthKit, or Google Fit.
        </p>
      </div>

      {liveReadings.length > 1 && (
        <div className="card">
          <h3>Live Reading</h3>
          <TrendLineChart
            labels={liveReadings.map((r) => format(new Date(r.timestamp), 'h:mm:ss a'))}
            data={liveReadings.map((r) => r.bpm)}
            label="BPM"
            color="#ff4d5e"
            suffix=" bpm"
          />
        </div>
      )}

      <div className="card">
        <div className="card-header-row">
          <h3>History</h3>
          <div className="segmented">
            {['today', 'week', 'month'].map((r) => (
              <button key={r} className={r === range ? 'segmented-btn segmented-btn--active' : 'segmented-btn'} onClick={() => setRange(r)}>
                {r[0].toUpperCase() + r.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            {stats && (
              <div className="mini-stat-row">
                <div>
                  <span>{stats.avg ?? '—'}</span>
                  <small>Average</small>
                </div>
                <div>
                  <span>{stats.min ?? '—'}</span>
                  <small>Lowest</small>
                </div>
                <div>
                  <span>{stats.max ?? '—'}</span>
                  <small>Highest</small>
                </div>
                <div>
                  <span>{stats.resting ?? '—'}</span>
                  <small>Resting</small>
                </div>
              </div>
            )}
            {history.length > 0 ? (
              <TrendLineChart
                labels={history.map((h) => (range === 'today' ? format(new Date(h.recorded_at), 'h:mm a') : format(new Date(h.date), 'MMM d')))}
                data={history.map((h) => (range === 'today' ? h.bpm : Number(h.avg_bpm)))}
                label="BPM"
                color="#ff4d5e"
                suffix=" bpm"
              />
            ) : (
              <p className="empty-state">No readings for this period yet.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
