import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { servicesAPI } from '../../api';
import Header from '../../components/common/Header';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const FEATURES = [
  { icon: '✅', title: 'Verified Professionals', desc: 'Every expert is background-checked and trained.' },
  { icon: '⚡', title: 'Instant Booking', desc: 'Book a service in under 2 minutes, anytime.' },
  { icon: '💰', title: 'Transparent Pricing', desc: 'No hidden charges. Know exactly what you pay.' },
  { icon: '🔄', title: 'Easy Rescheduling', desc: 'Flexible dates that work around your schedule.' },
];

const CATEGORIES = [
  { icon: '🧹', label: 'Cleaning' },
  { icon: '🔧', label: 'Plumbing' },
  { icon: '⚡', label: 'Electrical' },
  { icon: '🎨', label: 'Painting' },
  { icon: '🪴', label: 'Gardening' },
  { icon: '❄️', label: 'AC Repair' },
  { icon: '🛠️', label: 'Carpentry' },
  { icon: '🏗️', label: 'Renovation' },
];

const HomePage = () => {
  const navigate = useNavigate();
  const [topServices, setTopServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const { data } = await servicesAPI.getAll();
        // Show first 6 as "top-rated"
        setTopServices((data.services || []).slice(0, 6));
      } catch {
        toast.error('Failed to load services');
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  return (
    <>
      <Header />

      {/* ── Hero ─────────────────────────────────────────── */}
      <div className="home-hero">
        <div className="home-hero-inner">
          <div className="home-hero-badge">⚡ Trusted Home Services Platform</div>
          <h1 className="home-hero-title">
            Expert Home<br />Services, at Your Door
          </h1>
          <p className="home-hero-subtitle">
            Book verified professionals for cleaning, repairs, and more — in under 2 minutes.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 28 }}>
            <button
              className="btn btn-primary btn-lg"
              onClick={() => navigate('/services')}
              id="hero-book-btn"
            >
              🛠️ Book a Service
            </button>
            <button
              className="btn btn-outline btn-lg"
              onClick={() => navigate('/bookings')}
              id="hero-bookings-btn"
              style={{ background: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.5)', color: 'inherit' }}
            >
              📋 My Bookings
            </button>
          </div>
          <div className="home-stats">
            {[
              { value: '500+', label: 'Professionals' },
              { value: '10k+', label: 'Jobs Completed' },
              { value: '4.8★', label: 'Avg Rating' },
              { value: '50+', label: 'Services' },
            ].map((s) => (
              <div key={s.label}>
                <div className="home-stat-value">{s.value}</div>
                <div className="home-stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Category Quick Links ──────────────────────────── */}
      <div className="container" style={{ padding: '40px 24px 8px' }}>
        <div className="section-title" style={{ textAlign: 'center' }}>What do you need help with?</div>
        <p className="section-subtitle" style={{ textAlign: 'center' }}>Browse by category or search for a specific service</p>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
          gap: 16,
          marginTop: 24,
        }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              id={`cat-btn-${cat.label}`}
              onClick={() => navigate(`/services?category=${cat.label}`)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                padding: '18px 8px',
                background: 'white',
                border: '2px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                transition: 'var(--transition)',
                fontWeight: 600,
                fontSize: 13,
                color: 'var(--text-primary)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.background = 'var(--primary-light)';
                e.currentTarget.style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <span style={{ fontSize: 28 }}>{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Top Rated Services ────────────────────────────── */}
      <div className="container" style={{ padding: '40px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
          <div>
            <div className="section-title" style={{ marginBottom: 4 }}>⭐ Top Rated Services</div>
            <p className="section-subtitle">Most booked by customers near you</p>
          </div>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/services')}
            id="view-all-services-btn"
          >
            View All →
          </button>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading services…" />
        ) : topServices.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <div className="empty-title">No services yet</div>
          </div>
        ) : (
          <div className="services-grid">
            {topServices.map((service, i) => (
              <div
                key={service._id}
                className="service-card"
                id={`top-service-${service._id}`}
                onClick={() => navigate('/services')}
                style={{ position: 'relative' }}
              >
                {i < 3 && (
                  <span style={{
                    position: 'absolute', top: 10, right: 10,
                    background: 'var(--primary)', color: 'white',
                    fontSize: 10, fontWeight: 800, padding: '2px 7px',
                    borderRadius: 20,
                  }}>
                    ⭐ TOP
                  </span>
                )}
                <span className="service-card-category">{service.category}</span>
                <span className="service-card-icon">{service.icon}</span>
                <div className="service-card-name">{service.name}</div>
                <div className="service-card-price">Starting ₹{service.basePrice}</div>
                <div className="service-card-duration">⏱ {service.estimatedDuration}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Why HomeServe ─────────────────────────────────── */}
      <div style={{ background: '#f8f9fb', padding: '48px 24px' }}>
        <div className="container">
          <div className="section-title" style={{ textAlign: 'center' }}>Why Choose HomeServe?</div>
          <p className="section-subtitle" style={{ textAlign: 'center' }}>We make home services simple, safe, and affordable</p>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 20,
            marginTop: 32,
          }}>
            {FEATURES.map((f) => (
              <div
                key={f.title}
                style={{
                  background: 'white',
                  borderRadius: 'var(--radius-lg)',
                  padding: '24px 20px',
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--shadow-sm)',
                  transition: 'var(--transition)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                  e.currentTarget.style.transform = 'translateY(-4px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{ fontSize: 32, marginBottom: 12 }}>{f.icon}</div>
                <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 6 }}>{f.title}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── CTA Banner ────────────────────────────────────── */}
      <div className="home-hero" style={{ padding: '48px 24px', minHeight: 'unset' }}>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 28, fontWeight: 900, marginBottom: 12 }}>
            Ready to get started?
          </h2>
          <p style={{ opacity: 0.85, marginBottom: 24, fontSize: 16 }}>
            Book your first service today and experience the HomeServe difference.
          </p>
          <button
            className="btn btn-lg"
            style={{ background: 'white', color: 'var(--primary)', fontWeight: 800 }}
            onClick={() => navigate('/services')}
            id="cta-book-btn"
          >
            🛠️ Browse All Services
          </button>
        </div>
      </div>
    </>
  );
};

export default HomePage;
