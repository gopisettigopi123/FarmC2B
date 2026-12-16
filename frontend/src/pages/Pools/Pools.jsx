import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { poolService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { FiUsers, FiTarget, FiClock, FiPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';
import './Pools.css';

const API_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const Pools = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pools, setPools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');

  const CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Pulses'];

  useEffect(() => {
    fetchPools();
  }, [category]);

  const fetchPools = async () => {
    setLoading(true);
    try {
      const params = {};
      if (category && category !== 'All') params.category = category;
      params.status = 'Open'; // Only show Open pools for now

      const { data } = await poolService.getAll(params);
      setPools(data.pools);
    } catch (err) {
      toast.error('Failed to load bulk pools');
    } finally {
      setLoading(false);
    }
  };

  const calculateProgress = (collected, target) => {
    const percentage = (collected / target) * 100;
    return Math.min(percentage, 100).toFixed(1);
  };

  const getImageUrl = (img) => {
    return img ? (img.startsWith('http') ? img : `${API_URL}${img}`) : null;
  };

  return (
    <div className="page-wrapper fade-in">
      <div className="container pools-page">
        <div className="pools-header">
          <div>
            <h1 className="section-title">Bulk Farming Pools 🤝</h1>
            <p className="text-secondary" style={{ marginTop: '8px' }}>
              Join collaborative farming lots to export or sell in massive quantities.
            </p>
          </div>
          {user?.role === 'farmer' && (
            <button className="btn btn-primary" onClick={() => navigate('/pools/create')}>
              <FiPlus /> Create Pool
            </button>
          )}
        </div>

        <div className="category-filters">
          {CATEGORIES.map(c => (
            <button
              key={c}
              className={`filter-btn ${category === c || (!category && c === 'All') ? 'active' : ''}`}
              onClick={() => setCategory(c === 'All' ? '' : c)}
            >
              {c}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="loader" style={{ margin: '60px auto' }}></div>
        ) : pools.length === 0 ? (
          <div className="empty-state" style={{ paddingTop: '80px' }}>
            <div className="empty-state-icon">⛰️</div>
            <h3>No active pools found</h3>
            <p>Be the first to start a collaborative farming lot!</p>
          </div>
        ) : (
          <div className="pools-grid">
            {pools.map(pool => (
              <div key={pool._id} className="pool-card card">
                <div className="pool-image">
                  {pool.images && pool.images[0] ? (
                    <img src={getImageUrl(pool.images[0])} alt={pool.title} />
                  ) : (
                    <div className="pool-img-fallback">Lots</div>
                  )}
                  <div className="pool-category-badge">{pool.category}</div>
                </div>
                
                <div className="pool-content">
                  <h3 className="pool-title">{pool.title}</h3>
                  <div className="pool-creator">by {pool.creator?.name || 'Farmer'}</div>
                  
                  <div className="pool-price">
                    ₹{pool.pricePerUnit} <span>/ {pool.unit}</span>
                  </div>

                  <div className="pool-stats">
                    <div className="p-stat">
                      <FiTarget />
                      <span>Target: {pool.targetQuantity} {pool.unit}</span>
                    </div>
                    <div className="p-stat" style={{ color: 'var(--primary)' }}>
                      <FiUsers />
                      <span>{pool.contributions?.length || 0} Farmers Joined</span>
                    </div>
                  </div>

                  <div className="pool-progress-section">
                    <div className="progress-labels">
                      <span>{pool.collectedQuantity} {pool.unit} Collected</span>
                      <span>{calculateProgress(pool.collectedQuantity, pool.targetQuantity)}%</span>
                    </div>
                    <div className="progress-bar-bg">
                      <div 
                        className="progress-bar-fill" 
                        style={{ width: `${calculateProgress(pool.collectedQuantity, pool.targetQuantity)}%` }}
                      ></div>
                    </div>
                  </div>

                  <button 
                    className="btn btn-outline btn-full" 
                    onClick={() => navigate(`/pools/${pool._id}`)}
                    style={{ marginTop: '16px' }}
                  >
                    View Pool Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Pools;
