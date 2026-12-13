import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// User Pages
import HomePage from './pages/user/HomePage';
import ServicesPage from './pages/user/ServicesPage';
import BookingStatusPage from './pages/user/BookingStatusPage';
import ProfilePage from './pages/user/ProfilePage';

// Worker Pages
import WorkerDashboard from './pages/worker/WorkerDashboard';
import WorkerProfile from './pages/worker/WorkerProfile';

// Common
import ProtectedRoute from './components/common/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';

// My Bookings list page (inline)
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingsAPI } from './api';
import Header from './components/common/Header';
import toast from 'react-hot-toast';

const ACTIVE_STATUSES = ['SEARCHING', 'ASSIGNED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS', 'PENDING'];

const statusColor = {
  COMPLETED: 'badge-green',
  CANCELLED: 'badge-red',
  SEARCHING: 'badge-yellow',
  PENDING: 'badge-yellow',
  ASSIGNED: 'badge-blue',
  IN_PROGRESS: 'badge-yellow',
  ON_THE_WAY: 'badge-blue',
  ARRIVED: 'badge-blue',
};

const MyBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const navigate = useNavigate();

  const fetchBookings = () => {
    bookingsAPI.getMy()
      .then(({ data }) => setBookings(data.bookings))
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleCancel = async (bookingId, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    setCancelling(bookingId);
    try {
      await bookingsAPI.cancel(bookingId, 'Cancelled by customer');
      toast.success('Booking cancelled');
      setBookings((prev) =>
        prev.map((b) => b._id === bookingId ? { ...b, status: 'CANCELLED' } : b)
      );
      setExpandedId(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel this booking');
    } finally {
      setCancelling(null);
    }
  };

  const handleCardClick = (b) => {
    // If active/pending, toggle expand for cancel; if completed/cancelled, go to detail
    if (['COMPLETED', 'CANCELLED'].includes(b.status)) {
      navigate(`/bookings/${b._id}`);
    } else {
      setExpandedId((prev) => (prev === b._id ? null : b._id));
    }
  };

  return (
    <>
      <Header hideNav />
      <div className="page" style={{ background: 'var(--bg-body)', minHeight: '100vh' }}>
        <div className="page-content container" style={{ maxWidth: 640 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <button
              onClick={() => navigate('/')}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
                color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600, padding: 0
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Back
            </button>
          </div>
          <h1 className="section-title">My Bookings</h1>
          <p className="section-subtitle">Track and manage your service bookings</p>

          {loading ? (
            <LoadingSpinner text="Loading your bookings…" />
          ) : bookings.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <div className="empty-title">No bookings yet</div>
              <div className="empty-desc">Book your first home service and it will appear here</div>
              <button className="btn btn-primary" onClick={() => navigate('/services')}>
                🛠️ Book a Service
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {bookings.map((b) => {
                const isPending = ACTIVE_STATUSES.includes(b.status);
                const isExpanded = expandedId === b._id;

                return (
                  <div
                    key={b._id}
                    style={{
                      background: '#fff',
                      border: '1px solid #E5E7EB',
                      borderRadius: 16,
                      padding: 24,
                      cursor: 'pointer',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                    }}
                    onClick={() => handleCardClick(b)}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.06)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    {/* Top Row: BOOKING text & Status Badge */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#9CA3AF', letterSpacing: '0.05em' }}>
                        BOOKING
                      </span>
                      <span
                        style={{
                          fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 20,
                          background: isPending ? '#FEF3C7' : b.status === 'CANCELLED' ? '#FEE2E2' : '#DCFCE7',
                          color: isPending ? '#92400E' : b.status === 'CANCELLED' ? '#991B1B' : '#166534',
                        }}
                      >
                        {b.status === 'SEARCHING' ? 'PENDING' : b.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {/* Middle Row: Icon, Title, Price */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: 24 }}>{b.serviceId?.icon}</span>
                        <h3 style={{ fontSize: 18, fontWeight: 800, color: '#111827', margin: 0 }}>
                          {b.serviceId?.name}
                        </h3>
                      </div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: '#111827' }}>
                        ₹{b.price}
                      </div>
                    </div>

                    {/* Bottom Row: Location icon/notes, Date & Live Link */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#6B7280', fontSize: 13 }}>
                        <span style={{ color: '#EF4444' }}>📍</span> 
                        {b.notes ? (b.notes.length > 30 ? b.notes.slice(0, 30) + '...' : b.notes) : (b.address || 'Address provided')}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {isPending && (
                          <Link
                            to={`/bookings/${b._id}`}
                            onClick={(e) => e.stopPropagation()}
                            style={{ fontSize: 12, fontWeight: 700, color: '#B45309', textDecoration: 'underline' }}
                          >
                            Track Status →
                          </Link>
                        )}
                        <div style={{ fontSize: 13, color: '#9CA3AF', fontWeight: 500 }}>
                          {new Date(b.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Cancel Panel */}
                    {isExpanded && isPending && (
                      <div style={{
                        marginTop: 24,
                        padding: 20,
                        background: '#FFFBEB',
                        border: '1.5px solid #FDE68A',
                        borderRadius: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 12,
                        animation: 'fadeIn 0.2s ease-out'
                      }}>
                        <div style={{ width: 48, height: 48, background: '#FEF3C7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, color: '#D97706' }}>
                          ⏳
                        </div>
                        <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#92400E' }}>
                          Booking Pending
                        </h4>
                        <p style={{ margin: 0, fontSize: 13, color: '#B45309', textAlign: 'center', maxWidth: 300 }}>
                          We are assigning a professional for your booking. You can cancel it before it gets accepted.
                        </p>
                        <button
                          className="btn"
                          onClick={(e) => handleCancel(b._id, e)}
                          disabled={cancelling === b._id}
                          style={{ 
                            marginTop: 8, background: '#EF4444', color: 'white', padding: '10px 24px', 
                            borderRadius: 8, fontWeight: 700, border: 'none', cursor: 'pointer',
                            opacity: cancelling === b._id ? 0.7 : 1
                          }}
                        >
                          {cancelling === b._id ? 'Cancelling…' : 'Cancel Booking'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

// ── Root App ────────────────────────────────────────────────
const App = () => {
  const { user, loading } = useAuth();

  if (loading) return <LoadingSpinner fullScreen text="Starting HomeServe…" />;

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={user ? <Navigate to={user.role === 'worker' ? '/worker/dashboard' : '/'} replace /> : <Login />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to={user.role === 'worker' ? '/worker/dashboard' : '/'} replace /> : <Register />}
      />

      {/* User routes */}
      <Route path="/" element={<ProtectedRoute role="user"><HomePage /></ProtectedRoute>} />
      <Route path="/services" element={<ProtectedRoute role="user"><ServicesPage /></ProtectedRoute>} />
      <Route path="/bookings" element={<ProtectedRoute role="user"><MyBookingsPage /></ProtectedRoute>} />
      <Route path="/bookings/:id" element={<ProtectedRoute><BookingStatusPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute role="user"><ProfilePage /></ProtectedRoute>} />

      {/* Worker routes */}
      <Route path="/worker/dashboard" element={<ProtectedRoute role="worker"><WorkerDashboard /></ProtectedRoute>} />
      <Route path="/worker/profile" element={<ProtectedRoute role="worker"><WorkerProfile /></ProtectedRoute>} />

      {/* Fallback */}
      <Route
        path="*"
        element={
          <Navigate to={user ? (user.role === 'worker' ? '/worker/dashboard' : '/') : '/login'} replace />
        }
      />
    </Routes>
  );
};

export default App;
