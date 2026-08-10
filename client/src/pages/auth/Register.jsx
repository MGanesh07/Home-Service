import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

const Register = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '', address: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password || !form.phone || !form.address) {
      return toast.error('All fields are required');
    }
    if (form.password.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }
    setLoading(true);
    try {
      const payload = { ...form, role: 'user' }; // role defaults to user, admin assigns worker later
      const { data } = await authAPI.register(payload);
      login(data.user, data.token);
      toast.success(`Account created! Welcome, ${data.user.name.split(' ')[0]}! 🎉`);
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-left-content">
          <div className="auth-brand-icon">🏠</div>
          <div className="auth-brand-title">Join HomeServe</div>
          <div className="auth-brand-subtitle">
            Access 100+ home services at your fingertips. Book in 2 minutes, track in real-time.
          </div>
          <div className="auth-features">
            {['Verified experts only', 'Fixed transparent pricing', 'Real-time updates', '30-day service guarantee'].map((f) => (
              <div className="auth-feature" key={f}>
                <div className="auth-feature-dot" />
                {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-right" style={{ overflow: 'auto', alignItems: 'flex-start', paddingTop: 60 }}>
        <div className="auth-form-wrapper">
          <h1 className="auth-title">Create account</h1>
          <p className="auth-subtitle">Join thousands of satisfied customers</p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input id="reg-name" name="name" type="text" className="form-input"
                placeholder="John Doe" value={form.name} onChange={handleChange} />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input id="reg-email" name="email" type="email" className="form-input"
                  placeholder="you@example.com" value={form.email} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input id="reg-phone" name="phone" type="tel" className="form-input"
                  placeholder="9876543210" value={form.phone} onChange={handleChange} />
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Address</label>
              <textarea id="reg-address" name="address" className="form-input"
                placeholder="123 Main St, City, State" value={form.address} onChange={handleChange} rows={2} />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input id="reg-password" name="password" type="password" className="form-input"
                placeholder="Min 6 characters" value={form.password} onChange={handleChange} />
            </div>

            <button
              id="register-submit"
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading ? '⏳ Creating account…' : `Create Account →`}
            </button>
          </form>

          <div className="auth-switch">
            Already have an account?{' '}
            <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
