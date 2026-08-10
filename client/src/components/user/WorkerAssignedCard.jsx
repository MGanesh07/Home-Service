import { useNavigate } from 'react-router-dom';

const WorkerAssignedCard = ({ booking }) => {
  const navigate = useNavigate();
  const worker = booking?.workerId;
  const service = booking?.serviceId;

  if (!worker || !booking) return null;

  const initials = worker.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const stars = Math.round(worker.rating || 4.5);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 24px', minHeight: '100vh', justifyContent: 'center', background: 'var(--bg)' }}>
      {/* Success Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #22c55e, #16a34a)',
        color: 'white',
        borderRadius: 'var(--radius-xl)',
        padding: '20px 32px',
        textAlign: 'center',
        marginBottom: 24,
        width: '100%',
        maxWidth: 480,
        animation: 'slideUp 0.4s ease',
      }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
        <div style={{ fontSize: 20, fontWeight: 800 }}>Booking Confirmed!</div>
        <div style={{ fontSize: 14, opacity: 0.85, marginTop: 4 }}>
          Professional is on the way
        </div>
      </div>

      {/* Worker Card */}
      <div className="worker-card" style={{ maxWidth: 480, width: '100%' }}>
        <div className="worker-card-header">
          <div className="worker-avatar">{initials}</div>
          <div style={{ flex: 1 }}>
            <div className="worker-name">{worker.name}</div>
            <div className="worker-category">{worker.serviceCategory} Professional</div>
            <div className="worker-rating">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className="worker-rating-star">
                  {i < stars ? '★' : '☆'}
                </span>
              ))}
              <span className="worker-rating-value">{worker.rating?.toFixed(1)}</span>
              <span className="worker-rating-count">({worker.totalJobs} jobs)</span>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="worker-stats">
          <div className="worker-stat">
            <div className="worker-stat-value">₹{worker.hourlyRate}</div>
            <div className="worker-stat-label">Per Hour</div>
          </div>
          <div className="worker-stat">
            <div className="worker-stat-value">{worker.experience}y</div>
            <div className="worker-stat-label">Experience</div>
          </div>
          <div className="worker-stat">
            <div className="worker-stat-value">{worker.totalJobs}+</div>
            <div className="worker-stat-label">Jobs Done</div>
          </div>
        </div>

        {/* Arrival */}
        <div className="worker-arrival">
          <div className="worker-arrival-icon">🚗</div>
          <div>
            <div className="worker-arrival-text">ETA: {booking.estimatedArrival}</div>
            <div className="worker-arrival-sub">Professional is heading your way</div>
          </div>
        </div>

        {/* Service Info */}
        <div style={{ background: '#f9f9f9', borderRadius: 'var(--radius-md)', padding: '14px 16px', marginBottom: 16 }}>
          <div className="flex-between">
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Service</span>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{service?.icon} {service?.name}</span>
          </div>
          <div className="flex-between mt-8">
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Price</span>
            <span style={{ fontSize: 16, fontWeight: 800 }}>₹{booking.price}</span>
          </div>
          <div className="flex-between mt-8">
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Address</span>
            <span style={{ fontSize: 13, fontWeight: 600, textAlign: 'right', maxWidth: '60%' }}>{booking.address}</span>
          </div>
        </div>

        {/* Contact */}
        {worker.phone && (
          <a
            href={`tel:${worker.phone}`}
            className="btn btn-outline btn-full"
            style={{ marginBottom: 12 }}
          >
            📞 Call {worker.name.split(' ')[0]}
          </a>
        )}

        <button
          className="btn btn-primary btn-full"
          onClick={() => navigate(`/bookings/${booking._id}`)}
        >
          Track Live Status →
        </button>
      </div>
    </div>
  );
};

export default WorkerAssignedCard;
