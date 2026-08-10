import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Header from '../../components/common/Header';

const SERVICE_CATEGORIES = [
  'Cleaning', 'Plumbing', 'Electrical', 'AC Service',
  'Gardening', 'Painting', 'Carpentry', 'Pest Control',
];

const WorkerProfile = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    serviceCategory: user?.serviceCategory || 'Cleaning',
    hourlyRate: user?.hourlyRate || 300,
    experience: user?.experience || 1,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await authAPI.updateProfile(form);
      updateUser(data.user);
      toast.success('Profile updated ✓');
      setEditMode(false);
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  const stars = Math.round(user?.rating || 4.5);

  return (
    <>
      <Header />
      <div className="page">
        {/* Profile Hero */}
        <div className="profile-hero">
          <div className="container">
            <div className="profile-avatar-large">{initials}</div>
            <div className="profile-name">{user?.name}</div>
            <div className="profile-email">{user?.serviceCategory} Professional</div>

            {/* Rating Stars */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginTop: 10 }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} style={{ fontSize: 20, color: i < stars ? '#111' : 'rgba(0,0,0,0.25)' }}>★</span>
              ))}
              <span style={{ marginLeft: 6, fontWeight: 800, fontSize: 16 }}>{(user?.rating || 4.5).toFixed(1)}</span>
            </div>

            {/* Stats Row */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 28, marginTop: 20 }}>
              {[
                { label: 'Jobs Done', value: user?.totalJobs || 0 },
                { label: 'Experience', value: `${user?.experience || 1}y` },
                { label: 'Rate', value: `₹${user?.hourlyRate || 300}/hr` },
              ].map((s) => (
                <div key={s.label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>{s.value}</div>
                  <div style={{ fontSize: 12, opacity: 0.7 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="container page-content" style={{ maxWidth: 560 }}>
          {/* Profile Card */}
          <div className="card">
            <div className="card-header">
              <div className="flex-between">
                <div style={{ fontWeight: 700 }}>Worker Details</div>
                {!editMode && (
                  <button className="btn btn-outline btn-sm" onClick={() => setEditMode(true)}>
                    ✏️ Edit
                  </button>
                )}
              </div>
            </div>
            <div className="card-body">
              <form onSubmit={handleSave}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    name="name"
                    className="form-input"
                    value={form.name}
                    onChange={handleChange}
                    disabled={!editMode}
                    style={{ background: editMode ? 'white' : '#f9f9f9' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    className="form-input"
                    value={user?.email}
                    disabled
                    style={{ background: '#f9f9f9' }}
                  />
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      name="phone"
                      className="form-input"
                      value={form.phone}
                      onChange={handleChange}
                      disabled={!editMode}
                      style={{ background: editMode ? 'white' : '#f9f9f9' }}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Experience (yrs)</label>
                    <input
                      name="experience"
                      type="number"
                      className="form-input"
                      value={form.experience}
                      onChange={handleChange}
                      disabled={!editMode}
                      style={{ background: editMode ? 'white' : '#f9f9f9' }}
                    />
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Service Category</label>
                    <select
                      name="serviceCategory"
                      className="form-select"
                      value={form.serviceCategory}
                      onChange={handleChange}
                      disabled={!editMode}
                      style={{ background: editMode ? 'white' : '#f9f9f9' }}
                    >
                      {SERVICE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hourly Rate (₹)</label>
                    <input
                      name="hourlyRate"
                      type="number"
                      className="form-input"
                      value={form.hourlyRate}
                      onChange={handleChange}
                      disabled={!editMode}
                      style={{ background: editMode ? 'white' : '#f9f9f9' }}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Bio</label>
                  <textarea
                    name="bio"
                    className="form-input"
                    value={form.bio}
                    onChange={handleChange}
                    disabled={!editMode}
                    placeholder="Tell customers about your expertise…"
                    style={{ background: editMode ? 'white' : '#f9f9f9' }}
                  />
                </div>

                {editMode && (
                  <div className="grid-2">
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setEditMode(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={saving}
                    >
                      {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* Info Card */}
          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-body">
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 12 }}>
                Tips to get more bookings
              </div>
              {[
                '🟢 Stay online during peak hours (9am–6pm)',
                '⚡ Accept requests quickly for better ranking',
                '⭐ Deliver quality work to boost your rating',
                '📸 Keep your profile information updated',
              ].map((tip) => (
                <div key={tip} style={{ fontSize: 14, padding: '8px 0', borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  {tip}
                </div>
              ))}
            </div>
          </div>

          <button
            className="btn btn-danger btn-full"
            style={{ marginTop: 16 }}
            onClick={handleLogout}
          >
            🚪 Logout
          </button>
        </div>
      </div>
    </>
  );
};

export default WorkerProfile;
