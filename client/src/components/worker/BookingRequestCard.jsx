import { useEffect, useState } from 'react';

const BookingRequestCard = ({ request, onAccept, onReject }) => {
  const [timeLeft, setTimeLeft] = useState(30);

  useEffect(() => {
    setTimeLeft(30);
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(interval);
          onReject?.(); // auto-expire
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [request?.bookingId]);

  if (!request) return null;

  const progress = (timeLeft / 30) * 100;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999,
        padding: 20,
      }}
    >
      <div className="request-card" style={{ width: '100%', maxWidth: 420 }}>
        {/* Header */}
        <div className="request-header">
          <div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              New Booking Request
            </div>
            <div style={{ fontSize: 22, fontWeight: 900, marginTop: 4 }}>
              {request.service?.icon} {request.service?.name}
            </div>
          </div>
          <div
            className="badge badge-yellow request-badge"
            style={{ fontSize: 13, padding: '6px 12px' }}
          >
            🔴 LIVE
          </div>
        </div>

        {/* Details */}
        <div style={{ background: '#f9f9f9', borderRadius: 'var(--radius-md)', padding: '14px 16px', marginBottom: 16 }}>
          <div className="request-detail">
            <span className="request-detail-icon">📍</span>
            <span><strong>Location:</strong> {request.address}</span>
          </div>
          <div className="request-detail">
            <span className="request-detail-icon">💰</span>
            <span><strong>Price:</strong> ₹{request.price}</span>
          </div>
          <div className="request-detail">
            <span className="request-detail-icon">🏷️</span>
            <span><strong>Category:</strong> {request.service?.category}</span>
          </div>
          {request.notes && (
            <div className="request-detail">
              <span className="request-detail-icon">📝</span>
              <span><strong>Notes:</strong> {request.notes}</span>
            </div>
          )}
        </div>

        {/* Timer */}
        <div className="request-timer">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span>Accept within</span>
            <span style={{ fontWeight: 700, color: timeLeft <= 10 ? 'var(--error)' : 'var(--text-primary)' }}>
              {timeLeft}s
            </span>
          </div>
          <div className="request-timer-bar">
            <div
              className="request-timer-fill"
              style={{
                width: `${progress}%`,
                background: timeLeft <= 10 ? 'var(--error)' : 'var(--primary)',
              }}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="request-actions">
          <button
            className="btn btn-outline btn-danger"
            onClick={onReject}
            id="reject-request-btn"
          >
            ✕ Reject
          </button>
          <button
            className="btn btn-primary"
            onClick={() => onAccept(request.bookingId)}
            id="accept-request-btn"
            style={{ fontSize: 16 }}
          >
            ✓ Accept
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingRequestCard;
