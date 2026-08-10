import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const Header = ({ hideNav = false }) => {
  const { user, logout, isWorker } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="header">
      <div className="header-inner">
        <Link to={isWorker ? '/worker/dashboard' : '/'} className="header-logo">
          <div className="header-logo-icon">🏠</div>
          <span className="header-logo-text">
            Home<span>Serve</span>
          </span>
        </Link>

        {user && !hideNav && (
          <nav className="header-nav">
            {isWorker ? (
              <>
                <NavLink
                  to="/worker/dashboard"
                  className={({ isActive }) =>
                    `header-nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to="/worker/profile"
                  className={({ isActive }) =>
                    `header-nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  Profile
                </NavLink>
              </>
            ) : (
              <>
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `header-nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  Home
                </NavLink>
                <NavLink
                  to="/services"
                  className={({ isActive }) =>
                    `header-nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  Services
                </NavLink>
              </>
            )}
          </nav>
        )}

        {user ? (
          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button
              className="header-avatar"
              onClick={() => setDropdownOpen((v) => !v)}
              title={user.name}
            >
              {initials}
              {connected && (
                <span
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    width: 10,
                    height: 10,
                    background: '#22C55E',
                    borderRadius: '50%',
                    border: '2px solid white',
                  }}
                />
              )}
            </button>

            {dropdownOpen && (
              <div className="header-dropdown">
                <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{user.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {user.email}
                  </div>
                  <span
                    className="badge"
                    style={{
                      marginTop: 6,
                      background: isWorker ? '#fef3c7' : '#dbeafe',
                      color: isWorker ? '#92400e' : '#1e40af',
                      fontSize: 11,
                    }}
                  >
                    {isWorker ? '👷 Worker' : '👤 Customer'}
                  </span>
                </div>

                {isWorker ? (
                  <>
                    <button
                      className="header-dropdown-item"
                      onClick={() => { navigate('/worker/dashboard'); setDropdownOpen(false); }}
                    >
                      📊 Dashboard
                    </button>
                    <button
                      className="header-dropdown-item"
                      onClick={() => { navigate('/worker/profile'); setDropdownOpen(false); }}
                    >
                      ✏️ Edit Profile
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="header-dropdown-item"
                      onClick={() => { navigate('/bookings'); setDropdownOpen(false); }}
                    >
                      📋 My Bookings
                    </button>
                    <button
                      className="header-dropdown-item"
                      onClick={() => { navigate('/profile'); setDropdownOpen(false); }}
                    >
                      ✏️ Profile
                    </button>
                  </>
                )}

                <div className="header-dropdown-divider" />
                <button
                  className="header-dropdown-item danger"
                  onClick={handleLogout}
                >
                  🚪 Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
