import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { poolService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { FiClock, FiTarget, FiUsers, FiTrendingUp, FiArrowLeft } from 'react-icons/fi';
import toast from 'react-hot-toast';
import './PoolDetail.css';

const API_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const PoolDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [pool, setPool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [contributeQty, setContributeQty] = useState('');
  const [contributing, setContributing] = useState(false);

  useEffect(() => {
    fetchPool();
  }, [id]);

  const fetchPool = async () => {
    try {
      const { data } = await poolService.getOne(id);
      setPool(data.pool);
      setContributeQty(data.pool.minContribution);
    } catch (err) {
      toast.error('Failed to load pool details');
      navigate('/pools');
    } finally {
      setLoading(false);
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!user || user.role !== 'farmer') {
      return toast.error('Only farmers can contribute to pools');
    }

    const qty = Number(contributeQty);
    const remaining = pool.targetQuantity - pool.collectedQuantity;
    const actualMin = Math.min(pool.minContribution, remaining);

    if (qty < actualMin) return toast.error(`Minimum contribution is ${actualMin}`);
    if (qty > remaining) {
      return toast.error(`Only ${remaining} more needed`);
    }

    setContributing(true);
    try {
      const { data } = await poolService.contribute(id, { quantity: qty });
      setPool(data.pool);
      toast.success(`Successfully contributed ${qty} ${pool.unit}! 🎉`);
      setContributeQty(pool.minContribution);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to contribute');
    } finally {
      setContributing(false);
    }
  };

  const calculateProgress = (collected, target) => {
    return Math.min((collected / target) * 100, 100).toFixed(1);
  };

  if (loading) return <div className="loader" style={{ margin: '100px auto' }}></div>;
  if (!pool) return null;

  const progress = calculateProgress(pool.collectedQuantity, pool.targetQuantity);
  const remaining = pool.targetQuantity - pool.collectedQuantity;
  const daysLeft = Math.ceil((new Date(pool.deadline) - new Date()) / (1000 * 60 * 60 * 24));
  
  const hasContributed = pool.contributions?.some(c => c.farmer?._id === user?._id);

  return (
    <div className="page-wrapper fade-in">
      <div className="container pool-detail-page">
        <button className="btn btn-ghost" onClick={() => navigate('/pools')} style={{ marginBottom: 20 }}>
          <FiArrowLeft /> Back to Pools
        </button>

        <div className="pd-grid">
          {/* Main Info */}
          <div className="pd-main">
            <div className="pd-header card card-body">
              <div className="pd-badge">{pool.status}</div>
              <h1 className="pd-title">{pool.title}</h1>
              <div className="pd-meta">
                <span>By {pool.creator?.name}</span> • 
                <span>{pool.category}</span>
              </div>
              <div className="pd-price-row">
                <div className="pd-price">₹{pool.pricePerUnit} <span>/ {pool.unit}</span></div>
                {pool.creator?.isVerified && <span className="verified-tag">✓ Verified Creator</span>}
              </div>
              <p className="pd-desc">{pool.description}</p>
            </div>

            <div className="pd-contributors card card-body">
              <h3 style={{ fontFamily: 'Outfit, sans-serif', marginBottom: 16 }}>
                Farmers in this Pool ({pool.contributions?.length || 0})
              </h3>
              {pool.contributions?.length === 0 ? (
                <p className="text-faint">No contributors yet. Be the first!</p>
              ) : (
                <div className="contributor-list">
                  {pool.contributions.map((c, i) => (
                    <div key={i} className="contributor-row">
                      <div className="c-info">
                        <div className="c-avatar">{c.farmer?.name?.charAt(0) || 'F'}</div>
                        <div>
                          <strong>{c.farmer?.name || 'Unknown Farmer'}</strong>
                          {c.farmer?.isVerified && <span className="verified-sm">✓</span>}
                        </div>
                      </div>
                      <div className="c-qty">
                        {c.quantity} {pool.unit}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar / Action Area */}
          <div className="pd-sidebar">
            <div className="pd-progress-card card card-body">
              <h3 style={{ fontFamily: 'Outfit, sans-serif', marginBottom: 16 }}>Pool Status</h3>
              
              <div className="pd-stats-grid">
                <div className="pd-stat-box">
                  <FiTarget className="icon-target" />
                  <strong>{pool.targetQuantity} {pool.unit}</strong>
                  <span>Target</span>
                </div>
                <div className="pd-stat-box">
                  <FiTrendingUp className="icon-trend" />
                  <strong>{pool.collectedQuantity} {pool.unit}</strong>
                  <span>Collected</span>
                </div>
              </div>

              <div className="pd-progress-wrap">
                <div className="pd-progress-header">
                  <strong>{progress}% Funded</strong>
                  {remaining > 0 && <span>{remaining} {pool.unit} left</span>}
                </div>
                <div className="progress-bar-bg" style={{ height: 12 }}>
                  <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
                </div>
              </div>

              <div className="pd-deadline">
                <FiClock /> Closing in {daysLeft > 0 ? `${daysLeft} days` : '0 days (Closed)'}
              </div>
            </div>

            {/* Contribution Form for Farmers */}
            {user?.role === 'farmer' && pool.status === 'Open' && (
              <div className="pd-contribute-card card card-body">
                <h4 style={{ fontFamily: 'Outfit, sans-serif', marginBottom: 8 }}>
                  {hasContributed ? 'Add more to pool' : 'Join this pool'}
                </h4>
                <p className="text-secondary" style={{ fontSize: '0.85rem', marginBottom: 16 }}>
                  Min contribution: {Math.min(pool.minContribution, remaining)} {pool.unit}
                </p>
                
                <form onSubmit={handleContribute} className="contribute-form">
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <div className="input-group">
                      <input 
                        type="number" 
                        className="form-control" 
                        value={contributeQty}
                        onChange={(e) => setContributeQty(e.target.value)}
                        min={Math.min(pool.minContribution, remaining)}
                        max={remaining}
                        required
                      />
                      <span className="input-group-text">{pool.unit}</span>
                    </div>
                  </div>
                  <button 
                    type="submit" 
                    className="btn btn-primary btn-full"
                    disabled={contributing || remaining <= 0}
                  >
                    {contributing ? 'Processing...' : 'Contribute Stock'}
                  </button>
                </form>
              </div>
            )}

            {user?.role === 'buyer' && pool.status === 'Open' && (
              <div className="pd-contribute-card card card-body">
                <h4 style={{ fontFamily: 'Outfit, sans-serif', marginBottom: 8 }}>Interested in buying?</h4>
                <p className="text-secondary" style={{ fontSize: '0.85rem', marginBottom: 16 }}>
                  Once this pool is fully funded, it will be available for bulk booking.
                </p>
                <button className="btn btn-outline btn-full">
                  Notify me when closed
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PoolDetail;
