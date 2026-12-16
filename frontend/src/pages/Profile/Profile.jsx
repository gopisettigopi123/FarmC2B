import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services';
import StarRating from '../../components/StarRating/StarRating';
import toast from 'react-hot-toast';
import { FiUser, FiMail, FiPhone, FiMapPin, FiLock, FiSave, FiHome, FiEdit2 } from 'react-icons/fi';
import './Profile.css';

const API_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState('info');
  const [loading, setLoading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  const [info, setInfo] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    farmName: user?.farmName || '',
    farmLocation: user?.farmLocation || '',
    farmDescription: user?.farmDescription || '',
    address: {
      street: user?.address?.street || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      pincode: user?.address?.pincode || '',
    },
  });

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const getInitials = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleInfoSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(info).forEach(([k, v]) => {
        if (k === 'address') {
          formData.append('address', JSON.stringify(v));
        } else {
          formData.append(k, v);
        }
      });
      if (avatarFile) formData.append('avatar', avatarFile);

      const res = await authService.updateProfile(formData);
      updateUser(res.data.user);
      toast.success('Profile updated! ✅');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      return toast.error('New passwords do not match');
    }
    if (pwForm.newPassword.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }
    setLoading(true);
    try {
      await authService.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success('Password changed successfully 🔒');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const avatarUrl = avatarPreview ||
    (user?.avatar ? (user.avatar.startsWith('http') ? user.avatar : `${API_URL}${user.avatar}`) : null);

  return (
    <div className="page-wrapper">
      <div className="container profile-page">

        {/* Profile Header */}
        <div className="profile-hero card animate-fade">
          <div className="profile-hero-bg" />
          <div className="profile-hero-content">
            <label className="avatar-upload-wrap" title="Click to change photo">
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" className="profile-avatar-img" />
              ) : (
                <div className="avatar-placeholder profile-avatar-placeholder">
                  {getInitials(user?.name)}
                </div>
              )}
              <div className="avatar-edit-overlay"><FiEdit2 size={16} /></div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                onChange={handleAvatarChange}
                style={{ display: 'none' }}
              />
            </label>

            <div className="profile-hero-info">
              <h1 className="profile-hero-name">{user?.name}</h1>
              <p className="profile-hero-email">{user?.email}</p>
              <div className="profile-hero-badges">
                <span className={`badge ${user?.role === 'farmer' ? 'badge-green' : 'badge-blue'}`}>
                  {user?.role === 'farmer' ? '🧑‍🌾 Farmer' : '🛒 Buyer'}
                </span>
                {user?.role === 'farmer' && user?.isVerified && (
                  <span className="badge badge-green">✓ Verified</span>
                )}
                {user?.role === 'farmer' && user?.averageRating > 0 && (
                  <span className="badge badge-yellow">
                    ⭐ {user.averageRating.toFixed(1)} ({user.totalReviews} reviews)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="profile-tabs">
          <button className={`tab-btn ${tab === 'info' ? 'active' : ''}`} onClick={() => setTab('info')}>
            <FiUser size={15} /> Profile Info
          </button>
          <button className={`tab-btn ${tab === 'security' ? 'active' : ''}`} onClick={() => setTab('security')}>
            <FiLock size={15} /> Security
          </button>
        </div>

        {/* Profile Info Tab */}
        {tab === 'info' && (
          <div className="profile-form-card card card-body animate-fade">
            <form onSubmit={handleInfoSave} className="profile-form">
              <div className="form-section-title">Personal Information</div>

              <div className="profile-form-grid">
                <div className="form-group">
                  <label className="form-label"><FiUser size={13} /> Full Name</label>
                  <input className="form-control" value={info.name}
                    onChange={e => setInfo({ ...info, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label"><FiMail size={13} /> Email</label>
                  <input className="form-control" value={user?.email} disabled style={{ opacity: 0.5 }} />
                </div>
                <div className="form-group">
                  <label className="form-label"><FiPhone size={13} /> Phone</label>
                  <input className="form-control" value={info.phone}
                    onChange={e => setInfo({ ...info, phone: e.target.value })}
                    placeholder="+91 9999999999" />
                </div>
              </div>

              {/* Farmer fields */}
              {user?.role === 'farmer' && (
                <>
                  <div className="form-section-title" style={{ marginTop: 12 }}>Farm Details</div>
                  <div className="profile-form-grid">
                    <div className="form-group">
                      <label className="form-label"><FiHome size={13} /> Farm Name</label>
                      <input className="form-control" value={info.farmName}
                        onChange={e => setInfo({ ...info, farmName: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label"><FiMapPin size={13} /> Farm Location</label>
                      <input className="form-control" value={info.farmLocation}
                        onChange={e => setInfo({ ...info, farmLocation: e.target.value })}
                        placeholder="City, State" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Farm Description</label>
                    <textarea className="form-control" value={info.farmDescription}
                      onChange={e => setInfo({ ...info, farmDescription: e.target.value })}
                      placeholder="Tell buyers about your farm..." />
                  </div>
                </>
              )}

              {/* Buyer address */}
              {user?.role === 'buyer' && (
                <>
                  <div className="form-section-title" style={{ marginTop: 12 }}>Delivery Address</div>
                  <div className="form-group">
                    <label className="form-label">Street</label>
                    <input className="form-control" value={info.address.street}
                      onChange={e => setInfo({ ...info, address: { ...info.address, street: e.target.value } })} />
                  </div>
                  <div className="profile-form-grid">
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input className="form-control" value={info.address.city}
                        onChange={e => setInfo({ ...info, address: { ...info.address, city: e.target.value } })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">State</label>
                      <input className="form-control" value={info.address.state}
                        onChange={e => setInfo({ ...info, address: { ...info.address, state: e.target.value } })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Pincode</label>
                      <input className="form-control" value={info.address.pincode}
                        onChange={e => setInfo({ ...info, address: { ...info.address, pincode: e.target.value } })} />
                    </div>
                  </div>
                </>
              )}

              <div className="profile-form-actions">
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <FiSave /> {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Security Tab */}
        {tab === 'security' && (
          <div className="profile-form-card card card-body animate-fade">
            <form onSubmit={handlePasswordSave} className="profile-form" style={{ maxWidth: 480 }}>
              <div className="form-section-title">Change Password</div>

              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input type="password" className="form-control" value={pwForm.currentPassword}
                  onChange={e => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  placeholder="Enter current password" />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input type="password" className="form-control" value={pwForm.newPassword}
                  onChange={e => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  placeholder="Min. 6 characters" />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input type="password" className="form-control" value={pwForm.confirmPassword}
                  onChange={e => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                  placeholder="Re-enter new password" />
              </div>

              <div className="security-tips">
                <p>🔒 Use a strong password with letters, numbers, and symbols</p>
                <p>🔒 Do not share your password with anyone</p>
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading}>
                <FiLock /> {loading ? 'Changing...' : 'Change Password'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
