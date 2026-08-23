import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, HeartPulse, Footprints, Dumbbell,
  CalendarClock, BellRing, TrendingUp, User, LogOut, Menu, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/heart-rate', label: 'Heart Rate', icon: HeartPulse },
  { to: '/steps', label: 'Steps', icon: Footprints },
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/schedule', label: 'Schedule', icon: CalendarClock },
  { to: '/reminders', label: 'Reminders', icon: BellRing },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
];

function PulseLine({ className }) {
  return (
    <svg className={className} viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">
      <polyline
        points="0,20 40,20 50,20 58,4 66,36 74,20 82,20 100,20 108,20 116,8 124,32 132,20 140,20 200,20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <header className="mobile-topbar">
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu size={22} />
        </button>
        <div className="brand brand--compact">
          <HeartPulse size={20} />
          <span>FitPulse</span>
        </div>
        <div className="avatar avatar--sm">{user?.name?.[0]?.toUpperCase() || 'U'}</div>
      </header>

      {open && <div className="sidebar-overlay" onClick={() => setOpen(false)} />}

      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand">
            <HeartPulse size={24} />
            <span>FitPulse</span>
          </div>
          <button className="icon-btn sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>
        <PulseLine className="sidebar-pulse-line" />

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink
            to="/profile"
            className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}
            onClick={() => setOpen(false)}
          >
            <User size={19} />
            <span>Profile</span>
          </NavLink>
          <button className="sidebar-link sidebar-link--danger" onClick={handleLogout}>
            <LogOut size={19} />
            <span>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
