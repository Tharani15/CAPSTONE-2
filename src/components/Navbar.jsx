import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { getProfile } from '../services/api';
import './Navbar.css';

export default function Navbar() {
  const navigate = useNavigate();

  const savedUser = localStorage.getItem('user');
  const [user, setUser] = useState(() =>
    savedUser ? JSON.parse(savedUser) : { name: 'User', email: '' }
  );
  const [sessionState, setSessionState] = useState(null);

  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      try {
        const profile = await getProfile();
        if (!active) return;
        setUser((prev) => ({
          ...prev,
          name: profile.name || prev.name,
          email: profile.email || prev.email,
          role: profile.role || prev.role
        }));
        setSessionState(profile.verifiedByServer ? 'live' : 'offline');
      } catch {
        if (active) setSessionState('expired');
      }
    };
    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <header className="navbar-wrapper">
      <div className="navbar-container">
        <div className="navbar-left">
          <NavLink to="/dashboard" className="navbar-brand">
            <span className="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </span>
            <span>TaskFlow</span>
          </NavLink>

          <nav className="navbar-links">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/tasks"
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              Tasks
            </NavLink>
          </nav>
        </div>

        <div className="navbar-right">
          {sessionState !== null && (
            <span
              className={`session-pill ${
                sessionState === 'live'
                  ? 'jwt-live'
                  : sessionState === 'expired'
                  ? 'jwt-expired'
                  : 'jwt-offline'
              }`}
              title={
                sessionState === 'live'
                  ? 'Authenticated via Spring Boot JWT (/api/auth/me)'
                  : sessionState === 'expired'
                  ? 'JWT token expired or rejected by server — please sign out and log in again'
                  : 'Spring Boot backend offline — running with browser localStorage fallback'
              }
            >
              <span className="session-dot" />
              {sessionState === 'live'
                ? 'JWT Connected'
                : sessionState === 'expired'
                ? 'Re-login Required'
                : 'Local Fallback'}
            </span>
          )}

          <div className="user-profile" title={user.email || user.name}>
            <svg
              className="user-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span className="user-name">{user.name}</span>
          </div>

          <button
            type="button"
            className="sign-out-btn"
            onClick={handleSignOut}
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
