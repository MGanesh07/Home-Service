import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { servicesAPI, bookingsAPI } from '../../api';
import Header from '../../components/common/Header';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const BOOKING_STATE = { IDLE: 'IDLE', MODAL: 'MODAL', SUCCESS: 'SUCCESS' };

const ServicesPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || 'All');
  const [bookingState, setBookingState] = useState(BOOKING_STATE.IDLE);
  const [selectedService, setSelectedService] = useState(null);
  const [bookingForm, setBookingForm] = useState({ date: '', notes: '', address: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const { data } = await servicesAPI.getAll();
        setServices(data.services || []);
      } catch {
        toast.error('Failed to load services');
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  // Sync category from URL param on load
  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat) setActiveCategory(cat);
  }, [searchParams]);

  const categories = ['All', ...new Set(services.map((s) => s.category))];

  const filteredServices = services.filter((s) => {
    const matchCat = activeCategory === 'All' || s.category === activeCategory;
    const matchSearch =
      searchQuery.trim() === '' ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleServiceClick = (service) => {
    setSelectedService(service);
    // Default to tomorrow's date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yyyy = tomorrow.getFullYear();
    const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const dd = String(tomorrow.getDate()).padStart(2, '0');
    setBookingForm({ date: `${yyyy}-${mm}-${dd}`, notes: '', address: '' });
    setBookingState(BOOKING_STATE.MODAL);
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!bookingForm.date) return toast.error('Please select a date');
    if (!bookingForm.address?.trim()) return toast.error('Please enter your address');
    setSubmitting(true);
    try {
      const { data } = await bookingsAPI.create({
        serviceId: selectedService._id,
        address: bookingForm.address.trim(),
        notes: bookingForm.notes,
        scheduledDate: bookingForm.date,
      });
      if (data?.booking?._id) {
        toast.success('Booking created! Finding a professional…');
        navigate(`/bookings/${data.booking._id}`);
      } else {
        setBookingState(BOOKING_STATE.SUCCESS);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed. Please try again.');
      setBookingState(BOOKING_STATE.IDLE);
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setBookingState(BOOKING_STATE.IDLE);
    setSelectedService(null);
  };

  // Today's date string for min date input
  const today = new Date().toISOString().split('T')[0];

  return (
    <>
      <Header />
      <div className="page">
        {/* ── Search Bar ───────────────────── */}
        <div style={{
          background: 'var(--primary)',
          padding: '28px 24px',
        }}>
          <div className="container" style={{ maxWidth: 800 }}>
            <h1 style={{ color: 'white', fontWeight: 900, fontSize: 22, marginBottom: 14 }}>
              🛠️ Find a Service
            </h1>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)',
                fontSize: 18, pointerEvents: 'none',
              }}>🔍</span>
              <input
                id="service-search-input"
                type="text"
                placeholder="Search for cleaning, plumbing, AC repair…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '14px 16px 14px 48px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  fontSize: 15,
                  fontFamily: 'inherit',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#999',
                  }}
                >✕</button>
              )}
            </div>
          </div>
        </div>

        {/* ── Body: sidebar + cards ──────────── */}
        <div className="container" style={{ padding: '32px 24px', display: 'flex', gap: 24, alignItems: 'flex-start' }}>

          {/* Sidebar */}
          <aside style={{
            width: 180,
            flexShrink: 0,
            background: 'white',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-sm)',
            position: 'sticky',
            top: 90,
          }}>
            <div style={{
              padding: '14px 16px',
              fontWeight: 800,
              fontSize: 12,
              textTransform: 'uppercase',
              letterSpacing: 1,
              color: 'var(--text-muted)',
              borderBottom: '1px solid var(--border)',
              background: '#f8f9fb',
            }}>
              Select a category
            </div>
            {categories.map((cat) => (
              <button
                key={cat}
                id={`sidebar-cat-${cat}`}
                onClick={() => { setActiveCategory(cat); setSearchQuery(''); }}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '13px 16px',
                  border: 'none',
                  borderBottom: '1px solid var(--border)',
                  background: activeCategory === cat ? 'var(--primary-light)' : 'white',
                  color: activeCategory === cat ? 'var(--primary)' : 'var(--text-primary)',
                  fontWeight: activeCategory === cat ? 800 : 500,
                  fontSize: 14,
                  cursor: 'pointer',
                  transition: 'var(--transition)',
                  borderLeft: activeCategory === cat ? '3px solid var(--primary)' : '3px solid transparent',
                }}
              >
                {cat}
              </button>
            ))}
          </aside>

          {/* Service Cards */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {searchQuery && (
              <p style={{ marginBottom: 16, fontSize: 14, color: 'var(--text-muted)' }}>
                Showing results for "<strong>{searchQuery}</strong>"
              </p>
            )}
            {loading ? (
              <LoadingSpinner text="Loading services…" />
            ) : filteredServices.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🔍</div>
                <div className="empty-title">No services found</div>
                <div className="empty-desc">Try a different search or category</div>
                <button className="btn btn-primary" onClick={() => { setSearchQuery(''); setActiveCategory('All'); }}>
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="services-grid">
                {filteredServices.map((service) => (
                  <div
                    key={service._id}
                    className="service-card"
                    id={`service-${service._id}`}
                    onClick={() => handleServiceClick(service)}
                  >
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
        </div>
      </div>

      {/* ── Booking Modal ─────────────────── */}
      {bookingState === BOOKING_STATE.MODAL && selectedService && (
        <div
          className="modal-backdrop"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div className="modal">
            <div className="modal-handle" />
            <div className="modal-header">
              <div className="modal-title">
                {selectedService.icon} {selectedService.name}
              </div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <div className="modal-body">
              {/* Service Summary */}
              <div style={{
                background: 'var(--primary-light)',
                borderRadius: 'var(--radius-md)',
                padding: '14px 16px',
                marginBottom: 24,
              }}>
                <div className="flex-between">
                  <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Starting Price</span>
                  <span style={{ fontSize: 18, fontWeight: 800 }}>₹{selectedService.basePrice}</span>
                </div>
                <div className="flex-between mt-8">
                  <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Duration</span>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>⏱ {selectedService.estimatedDuration}</span>
                </div>
              </div>

              <form onSubmit={handleBook}>
                <div className="form-group">
                  <label className="form-label">Address *</label>
                  <input
                    id="booking-address"
                    type="text"
                    className="form-input"
                    placeholder="Flat, street, area…"
                    value={bookingForm.address}
                    onChange={(e) => setBookingForm({ ...bookingForm, address: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Date *</label>
                  <input
                    id="booking-date"
                    type="date"
                    className="form-input"
                    min={today}
                    value={bookingForm.date}
                    onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Special Instructions (optional)</label>
                  <textarea
                    id="booking-notes"
                    className="form-input"
                    rows={3}
                    placeholder="E.g., Ring the doorbell twice, 3rd floor, bring extra supplies…"
                    value={bookingForm.notes}
                    onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  />
                </div>
                <button
                  id="confirm-booking-btn"
                  type="submit"
                  className="btn btn-primary btn-full btn-lg"
                  disabled={submitting}
                >
                  {submitting ? '⏳ Confirming…' : '✅ Confirm Booking'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── Success Modal ─────────────────── */}
      {bookingState === BOOKING_STATE.SUCCESS && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-handle" />
            <div className="modal-body" style={{ textAlign: 'center', padding: '40px 28px' }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
              <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 10 }}>
                Booking Successful!
              </h2>
              <p style={{
                color: 'var(--text-secondary)',
                fontSize: 15,
                lineHeight: 1.6,
                marginBottom: 28,
                maxWidth: 300,
                margin: '0 auto 28px',
              }}>
                Your booking was successful. Confirmation will be informed later.
              </p>
              <div style={{
                background: 'var(--primary-light)',
                borderRadius: 'var(--radius-md)',
                padding: '14px 20px',
                marginBottom: 24,
                fontSize: 14,
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                textAlign: 'left',
              }}>
                <span style={{ fontSize: 20 }}>📅</span>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    {selectedService?.icon} {selectedService?.name}
                  </div>
                  <div>Scheduled: {new Date(bookingForm.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                </div>
              </div>
              <button
                className="btn btn-primary btn-full"
                onClick={closeModal}
                id="success-close-btn"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ServicesPage;
