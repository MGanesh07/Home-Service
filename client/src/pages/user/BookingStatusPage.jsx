import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingsAPI } from '../../api';
import { useSocket } from '../../context/SocketContext';
import Header from '../../components/common/Header';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const STATUS_STEPS = [
  { key: 'SEARCHING', icon: '🔍', label: 'Searching', desc: 'Finding the best professional for you' },
  { key: 'ASSIGNED', icon: '✅', label: 'Assigned', desc: 'Professional accepted your request' },
  { key: 'ON_THE_WAY', icon: '🚗', label: 'On the Way', desc: 'Your professional is heading to you' },
  { key: 'ARRIVED', icon: '📍', label: 'Arrived', desc: 'Professional has reached your location' },
  { key: 'IN_PROGRESS', icon: '🔧', label: 'In Progress', desc: 'Work is underway' },
  { key: 'COMPLETED', icon: '🎉', label: 'Completed', desc: 'Service completed successfully' },
];

const BookingStatusPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { on, off } = useSocket();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const fetchBooking = useCallback(async () => {
    try {
      const { data } = await bookingsAPI.getById(id);
      setBooking(data.booking);
    } catch {
      toast.error('Booking not found');
      navigate('/bookings');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { fetchBooking(); }, [fetchBooking]);

  // Live status updates
  const handleStatusUpdate = useCallback((data) => {
    if (data.bookingId?.toString() === id) {
      setBooking((prev) => prev ? { ...prev, status: data.status, completedAt: data.completedAt } : prev);
      const step = STATUS_STEPS.find((s) => s.key === data.status);
      if (step) toast(`${step.icon} ${step.label}`, { duration: 3000 });
    }
  }, [id]);

  // Worker accepted this booking
  const handleBookingConfirmed = useCallback((data) => {
    if (data.bookingId?.toString() === id) {
      setBooking((prev) => prev ? { ...prev, status: data.status, workerId: data.worker, estimatedArrival: data.estimatedArrival } : prev);
      toast.success(`✅ Booking accepted by ${data.worker?.name || 'a professional'}`, { duration: 4000 });
    }
  }, [id]);

  const handleBookingCancelled = useCallback((data) => {
    if (data.bookingId?.toString() === id) {
      setBooking((prev) => prev ? { ...prev, status: 'CANCELLED' } : prev);
      toast.error('Booking was cancelled');
    }
  }, [id]);

  // No available professionals found
  const handleNoWorkersAvailable = useCallback((data) => {
    if (data.bookingId?.toString() === id) {
      setBooking((prev) => prev ? { ...prev, status: 'CANCELLED', cancelReason: data.message } : prev);
      toast.error(data.message || 'No professionals available right now.', { duration: 4000 });
    }
  }, [id]);

  useEffect(() => {
    on('status_update', handleStatusUpdate);
    on('booking_confirmed', handleBookingConfirmed);
    on('booking_cancelled', handleBookingCancelled);
    on('no_workers_available', handleNoWorkersAvailable);
    return () => {
      off('status_update', handleStatusUpdate);
      off('booking_confirmed', handleBookingConfirmed);
      off('booking_cancelled', handleBookingCancelled);
      off('no_workers_available', handleNoWorkersAvailable);
    };
  }, [on, off, handleStatusUpdate, handleBookingConfirmed, handleBookingCancelled, handleNoWorkersAvailable]);

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    setCancelling(true);
    try {
      await bookingsAPI.cancel(id, 'Cancelled by customer');
      setBooking((prev) => ({ ...prev, status: 'CANCELLED' }));
      toast('Booking cancelled', { icon: '❌' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel now');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <><Header /><LoadingSpinner fullScreen text="Loading booking…" /></>;
  if (!booking) return null;

  const worker = booking.workerId;
  const service = booking.serviceId;
  const currentStatusIdx = STATUS_STEPS.findIndex((s) => s.key === booking.status);
  const isCancelled = booking.status === 'CANCELLED';
  const isCompleted = booking.status === 'COMPLETED';
  const canCancel = !['COMPLETED', 'CANCELLED', 'IN_PROGRESS'].includes(booking.status);

  const initials = worker?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <>
      <Header />
      <div className="page">
        <div className="page-content container" style={{ maxWidth: 600 }}>
          {/* Top Bar */}
          <div className="flex-between mb-24">
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/bookings')}>
              ← Back
            </button>
            <span className={`badge badge-lg status-${booking.status}`} style={{ fontSize: 13, padding: '6px 14px' }}>
              {STATUS_STEPS.find((s) => s.key === booking.status)?.icon} {booking.status.replace('_', ' ')}
            </span>
          </div>

          {/* Service Info */}
          <div className="card mb-16">
            <div className="card-body">
              <div className="flex-between">
                <div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Booking</div>
                  <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>
                    {service?.icon} {service?.name}
                  </div>
                  <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
                    📍 {booking.address}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 22, fontWeight: 900 }}>₹{booking.price}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {new Date(booking.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Worker Info (if assigned) */}
          {worker && !isCancelled && (
            <div className="card mb-16" style={{ border: '2px solid var(--primary)' }}>
              <div className="card-body">
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 12 }}>
                  Your Professional
                </div>
                <div className="flex gap-16" style={{ alignItems: 'center' }}>
                  <div className="worker-avatar" style={{ width: 52, height: 52, fontSize: 18 }}>
                    {initials}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{worker.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{worker.serviceCategory}</div>
                    <div className="worker-rating">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i} style={{ color: i < Math.round(worker.rating) ? 'var(--primary)' : '#ddd', fontSize: 13 }}>★</span>
                      ))}
                      <span style={{ fontSize: 13, fontWeight: 700 }}>{worker.rating?.toFixed(1)}</span>
                    </div>
                  </div>
                  {worker.phone && (
                    <a href={`tel:${worker.phone}`} className="btn btn-outline btn-sm">📞 Call</a>
                  )}
                </div>

                {booking.estimatedArrival && booking.status === 'ASSIGNED' && (
                  <div className="worker-arrival" style={{ marginTop: 16, marginBottom: 0 }}>
                    <span className="worker-arrival-icon">🚗</span>
                    <div>
                      <div className="worker-arrival-text">ETA: {booking.estimatedArrival}</div>
                      <div className="worker-arrival-sub">Heading to your location</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Status Timeline */}
          {!isCancelled && (
            <div className="card mb-16">
              <div className="card-header">
                <div style={{ fontWeight: 700 }}>Live Status</div>
              </div>
              <div className="card-body">
                <ul className="status-timeline">
                  {STATUS_STEPS.map((step, idx) => {
                    const isDone = idx < currentStatusIdx;
                    const isActive = idx === currentStatusIdx;
                    return (
                      <li key={step.key} className={`status-step ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`}>
                        <div className="status-dot">
                          {isDone ? '✓' : step.icon}
                        </div>
                        <div className="status-step-content">
                          <div className="status-step-label">{step.label}</div>
                          <div className="status-step-desc">{step.desc}</div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}

          {/* Cancelled State */}
          {isCancelled && (
            <div className="card mb-16" style={{ border: '2px solid var(--error)', background: '#fef2f2' }}>
              <div className="card-body" style={{ textAlign: 'center', padding: '32px 24px' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>❌</div>
                <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Booking Cancelled</div>
                {booking.cancelReason && (
                  <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{booking.cancelReason}</div>
                )}
                <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => navigate('/')}>
                  Book Again
                </button>
              </div>
            </div>
          )}

          {isCompleted && (
            <div className="card mb-16" style={{ border: '2px solid var(--success)', background: '#f0fdf4' }}>
              <div className="card-body" style={{ textAlign: 'center', padding: '28px 24px' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🎉</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>Service Completed!</div>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6 }}>Thank you for using HomeServe</div>
              </div>
            </div>
          )}

          {/* Cancel Button */}
          {canCancel && (
            <button
              className="btn btn-danger btn-full"
              onClick={handleCancel}
              disabled={cancelling}
              id="cancel-booking-btn"
            >
              {cancelling ? 'Cancelling…' : '✕ Cancel Booking'}
            </button>
          )}
        </div>
      </div>
    </>
  );
};

export default BookingStatusPage;
