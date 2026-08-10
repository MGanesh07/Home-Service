import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { workersAPI, bookingsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import Header from '../../components/common/Header';
import BookingRequestCard from '../../components/worker/BookingRequestCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const STATUS_FLOW = ['ASSIGNED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED'];
const STATUS_LABELS = {
  ASSIGNED: 'Start Journey',
  ON_THE_WAY: 'Mark Arrived',
  ARRIVED: 'Start Work',
  IN_PROGRESS: 'Complete Job',
};

const WorkerDashboard = () => {
  const { user, updateUser } = useAuth();
  const { on, off, emit, connected } = useSocket();
  const [isAvailable, setIsAvailable] = useState(user?.isAvailable || false);
  const [activeJob, setActiveJob] = useState(null);
  const [recentJobs, setRecentJobs] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [incomingRequest, setIncomingRequest] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [togglingAvail, setTogglingAvail] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      const { data } = await workersAPI.getDashboard();
      setActiveJob(data.activeJob);
      setRecentJobs(data.recentJobs);
      setStats(data.stats);
      setIsAvailable(data.stats.isAvailable);
    } catch {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  // Socket: incoming booking request
  const handleReceiveRequest = useCallback((data) => {
    setIncomingRequest(data);
  }, []);

  // Socket: request already taken
  const handleRequestTaken = useCallback((data) => {
    if (incomingRequest?.bookingId === data.bookingId) {
      setIncomingRequest(null);
      toast('Request was already taken by another pro', { icon: '⚡' });
    }
  }, [incomingRequest]);

  // Socket: assigned to this worker
  const handleJobAssigned = useCallback(async (data) => {
    setIncomingRequest(null);
    toast.success('Job accepted! 🎉 Booking confirmed.');
    await fetchDashboard();
  }, [fetchDashboard]);

  // Socket: booking cancelled
  const handleBookingCancelled = useCallback((data) => {
    if (activeJob && activeJob._id?.toString() === data.bookingId?.toString()) {
      setActiveJob(null);
      toast('Booking was cancelled by the customer', { icon: '❌' });
      fetchDashboard();
    }
  }, [activeJob, fetchDashboard]);

  useEffect(() => {
    on('receive_request', handleReceiveRequest);
    on('request_taken', handleRequestTaken);
    on('job_assigned', handleJobAssigned);
    on('booking_cancelled', handleBookingCancelled);
    return () => {
      off('receive_request', handleReceiveRequest);
      off('request_taken', handleRequestTaken);
      off('job_assigned', handleJobAssigned);
      off('booking_cancelled', handleBookingCancelled);
    };
  }, [on, off, handleReceiveRequest, handleRequestTaken, handleJobAssigned, handleBookingCancelled]);

  const handleToggleAvailability = async () => {
    const newVal = !isAvailable;
    setTogglingAvail(true);
    try {
      await workersAPI.toggleAvailability(newVal);
      setIsAvailable(newVal);
      updateUser({ isAvailable: newVal });
      emit('toggle_availability', { isAvailable: newVal });
      toast.success(newVal ? '🟢 You are now Online' : '🔴 You are now Offline');
    } catch {
      toast.error('Failed to update availability');
    } finally {
      setTogglingAvail(false);
    }
  };

  const handleAcceptRequest = (bookingId) => {
    emit('accept_request', { bookingId });
    setIncomingRequest(null);
  };

  const handleRejectRequest = () => {
    setIncomingRequest(null);
  };

  const handleUpdateStatus = async () => {
    if (!activeJob) return;
    const currentIdx = STATUS_FLOW.indexOf(activeJob.status);
    if (currentIdx === -1 || currentIdx >= STATUS_FLOW.length - 1) return;
    const nextStatus = STATUS_FLOW[currentIdx + 1];
    setUpdatingStatus(true);
    try {
      emit('update_status', { bookingId: activeJob._id, status: nextStatus });
      setActiveJob((prev) => ({ ...prev, status: nextStatus }));
      toast.success(`Status → ${nextStatus.replace('_', ' ')}`);
      if (nextStatus === 'COMPLETED') {
        setTimeout(() => { setActiveJob(null); fetchDashboard(); }, 2000);
      }
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCancelJob = () => {
    if (!activeJob || !window.confirm('Cancel this booking?')) return;
    emit('cancel_booking', { bookingId: activeJob._id, reason: 'Cancelled by worker' });
    setActiveJob(null);
    fetchDashboard();
  };

  if (loading) return <><Header /><LoadingSpinner fullScreen text="Loading dashboard…" /></>;

  const currentStatusIdx = STATUS_FLOW.indexOf(activeJob?.status);
  const nextAction = STATUS_LABELS[activeJob?.status];

  return (
    <>
      <Header />
      {incomingRequest && (
        <BookingRequestCard
          request={incomingRequest}
          onAccept={handleAcceptRequest}
          onReject={handleRejectRequest}
        />
      )}

      <div className="page">
        <div className="page-content container" style={{ maxWidth: 640 }}>
          {/* Welcome */}
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: 24, fontWeight: 800 }}>
              Hey, {user?.name?.split(' ')[0]} 👋
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
              {isAvailable ? 'You are accepting new bookings' : 'You are currently offline'}
            </p>
          </div>

          {/* Stats Row */}
          <div className="grid-2 mb-24" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {[
              { icon: '⭐', value: (stats.rating || 4.5).toFixed(1), label: 'Rating' },
              { icon: '✅', value: stats.totalJobs || 0, label: 'Total Jobs' },
              { icon: connected ? '🟢' : '🔴', value: connected ? 'Online' : 'Offline', label: 'Connection' },
            ].map((s) => (
              <div key={s.label} className="card" style={{ textAlign: 'center' }}>
                <div className="card-body" style={{ padding: '16px 12px' }}>
                  <div style={{ fontSize: 20 }}>{s.icon}</div>
                  <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4 }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Availability Toggle */}
          <div className="mb-24">
            <button
              className={`online-toggle ${isAvailable ? 'online' : ''}`}
              onClick={handleToggleAvailability}
              disabled={togglingAvail}
              id="availability-toggle"
            >
              <div className="toggle-indicator" />
              <div>
                <div className="toggle-text">
                  {togglingAvail ? 'Updating…' : isAvailable ? '🟢 Online — Accepting Jobs' : '🔴 Offline'}
                </div>
                <div className="toggle-sub">
                  {isAvailable ? 'Tap to go offline' : 'Tap to start accepting bookings'}
                </div>
              </div>
            </button>
          </div>

          {/* Active Job */}
          {activeJob && (
            <div className="card mb-24" style={{ border: '2px solid var(--primary)' }}>
              <div className="card-header" style={{ background: 'var(--primary-light)' }}>
                <div className="flex-between">
                  <div style={{ fontWeight: 800, fontSize: 16 }}>🔧 Active Job</div>
                  <span className={`badge status-${activeJob.status}`}>
                    {activeJob.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
              <div className="card-body">
                {/* Service */}
                <div className="flex-between mb-16">
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 800 }}>
                      {activeJob.serviceId?.icon} {activeJob.serviceId?.name}
                    </div>
                    <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
                      📍 {activeJob.address}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 20, fontWeight: 900 }}>₹{activeJob.price}</div>
                  </div>
                </div>

                {/* Customer */}
                {activeJob.userId && (
                  <div style={{ background: '#f9f9f9', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
                      Customer
                    </div>
                    <div className="flex-between">
                      <div>
                        <div style={{ fontWeight: 700 }}>{activeJob.userId.name}</div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                          {activeJob.userId.phone}
                        </div>
                      </div>
                      {activeJob.userId.phone && (
                        <a href={`tel:${activeJob.userId.phone}`} className="btn btn-outline btn-sm">
                          📞 Call
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Progress Bar */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                    {STATUS_FLOW.map((s) => (
                      <span key={s} style={{ fontWeight: s === activeJob.status ? 800 : 400 }}>
                        {s === 'COMPLETED' ? '🎉' : s[0]}
                      </span>
                    ))}
                  </div>
                  <div style={{ height: 8, background: 'var(--border)', borderRadius: 99, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${((currentStatusIdx + 1) / STATUS_FLOW.length) * 100}%`,
                        background: 'var(--primary)',
                        borderRadius: 99,
                        transition: 'width 0.5s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid-2">
                  <button
                    className="btn btn-danger"
                    onClick={handleCancelJob}
                    id="worker-cancel-btn"
                    disabled={activeJob.status === 'COMPLETED'}
                  >
                    ✕ Cancel
                  </button>
                  {nextAction && (
                    <button
                      className="btn btn-primary"
                      onClick={handleUpdateStatus}
                      disabled={updatingStatus}
                      id="update-status-btn"
                    >
                      {updatingStatus ? '⏳' : `→ ${nextAction}`}
                    </button>
                  )}
                  {activeJob.status === 'COMPLETED' && (
                    <div className="badge badge-green" style={{ padding: '12px 16px', textAlign: 'center', fontSize: 14 }}>
                      🎉 Job Completed!
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* No active job */}
          {!activeJob && isAvailable && (
            <div className="card mb-24" style={{ border: '2px dashed var(--primary)', background: 'var(--primary-light)' }}>
              <div className="card-body" style={{ textAlign: 'center', padding: '40px 24px' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>📡</div>
                <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Waiting for Requests</div>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                  New booking requests will appear here instantly
                </div>
              </div>
            </div>
          )}

          {!activeJob && !isAvailable && (
            <div className="card mb-24">
              <div className="card-body" style={{ textAlign: 'center', padding: '40px 24px' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>💤</div>
                <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>You're Offline</div>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                  Toggle online to start receiving booking requests
                </div>
                <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={handleToggleAvailability}>
                  Go Online →
                </button>
              </div>
            </div>
          )}

          {/* Recent Jobs */}
          {recentJobs.length > 0 && (
            <div>
              <div className="section-title" style={{ fontSize: 18 }}>Recent Jobs</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
                {recentJobs.map((job) => (
                  <div key={job._id} className="booking-history-card" style={{ cursor: 'default' }}>
                    <div className="booking-icon-wrap">{job.serviceId?.icon}</div>
                    <div className="booking-info">
                      <div className="booking-name">{job.serviceId?.name}</div>
                      <div className="booking-date">
                        👤 {job.userId?.name} • {new Date(job.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                      <div className="booking-price">₹{job.price}</div>
                      <span className={`badge ${job.status === 'COMPLETED' ? 'badge-green' : 'badge-red'}`} style={{ fontSize: 11 }}>
                        {job.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default WorkerDashboard;
