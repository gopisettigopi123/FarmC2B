import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { FiUser, FiMail, FiLock, FiPhone, FiMapPin, FiHome, FiEye, FiEyeOff } from 'react-icons/fi';
import './Auth.css';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get('role') || 'buyer';

  const [role, setRole] = useState(defaultRole);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '',
    farmName: '', farmLocation: '', farmDescription: '',
  });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) return toast.error('Please fill required fields');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');

    setLoading(true);
    try {
      await register({ ...form, role });
      toast.success('Account created successfully! 🌾');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page page-wrapper">
      <div className="auth-bg" />
      <div className="auth-container">
        <div className="auth-card animate-fade">
          <div className="auth-logo">
            <span style={{ fontSize: '2.5rem' }}>🌾</span>
            <h1 className="auth-title">Join AgriDirect</h1>
            <p className="auth-subtitle">Create your account and start trading fresh produce</p>
          </div>

          {/* Role Toggle */}
          <div className="role-toggle">
            <button
              type="button"
              className={`role-btn ${role === 'buyer' ? 'active' : ''}`}
              onClick={() => setRole('buyer')}
            >
              🛒 I'm a Buyer
            </button>
            <button
              type="button"
              className={`role-btn ${role === 'farmer' ? 'active' : ''}`}
              onClick={() => setRole('farmer')}
            >
              🧑‍🌾 I'm a Farmer
            </button>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <div className="input-icon-wrapper">
                <FiUser className="input-icon" />
                <input type="text" name="name" className="form-control input-with-icon"
                  placeholder="Your full name" value={form.name} onChange={handleChange} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <div className="input-icon-wrapper">
                <FiMail className="input-icon" />
                <input type="email" name="email" className="form-control input-with-icon"
                  placeholder="you@example.com" value={form.email} onChange={handleChange} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password *</label>
              <div className="input-icon-wrapper">
                <FiLock className="input-icon" />
                <input type={showPass ? 'text' : 'password'} name="password"
                  className="form-control input-with-icon"
                  placeholder="Min. 6 characters" value={form.password} onChange={handleChange} />
                <button type="button" className="input-icon-right" onClick={() => setShowPass(!showPass)}>
                  {showPass ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <div className="input-icon-wrapper">
                <FiPhone className="input-icon" />
                <input type="tel" name="phone" className="form-control input-with-icon"
                  placeholder="+91 9999999999" value={form.phone} onChange={handleChange} />
              </div>
            </div>

            {/* Farmer-only Fields */}
            {role === 'farmer' && (
              <div className="farmer-fields animate-fade">
                <div className="farmer-fields-title">🌾 Farm Details</div>
                <div className="form-group">
                  <label className="form-label">Farm Name *</label>
                  <div className="input-icon-wrapper">
                    <FiHome className="input-icon" />
                    <input type="text" name="farmName" className="form-control input-with-icon"
                      placeholder="e.g. Green Valley Farm" value={form.farmName} onChange={handleChange} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Farm Location *</label>
                  <div className="input-icon-wrapper">
                    <FiMapPin className="input-icon" />
                    <input type="text" name="farmLocation" className="form-control input-with-icon"
                      placeholder="e.g. Nashik, Maharashtra" value={form.farmLocation} onChange={handleChange} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Farm Description</label>
                  <textarea name="farmDescription" className="form-control"
                    placeholder="Tell buyers about your farm..." value={form.farmDescription}
                    onChange={handleChange} style={{ minHeight: 80 }} />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
              {loading
                ? <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
                : `Create ${role === 'farmer' ? 'Farmer' : 'Buyer'} Account`
              }
            </button>
          </form>

          <p className="auth-footer-text">
            Already have an account?{' '}
            <Link to="/login" className="auth-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
