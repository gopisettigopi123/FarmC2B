import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { reviewService, productService, authService } from '../../services';
import CompactProductCard from '../../components/CompactProductCard/CompactProductCard';
import StarRating from '../../components/StarRating/StarRating';
import { FiMapPin, FiStar, FiPackage, FiCheckCircle, FiCalendar, FiMessageSquare, FiUserPlus } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import './FarmerProfile.css';

const API_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const FarmerProfile = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [farmer, setFarmer] = useState(null);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('products');

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [farmerRes, productsRes, reviewsRes] = await Promise.all([
          reviewService.getFarmerProfile(id),
          productService.getAll({ farmer: id, limit: 8 }),
          reviewService.getFarmerReviews(id, { limit: 10 }),
        ]);
        setFarmer(farmerRes.data.farmer);
        setProducts(productsRes.data.products);
        setReviews(reviewsRes.data.reviews);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [id]);

  const handleSaveSeller = async () => {
    if (!user) return;
    try {
      await authService.saveSeller(id);
      toast.success('Farmer saved to contacts!');
    } catch {
      toast.error('Could not save farmer');
    }
  };

  if (loading) return (
    <div className="page-wrapper loading-page">
      <div className="spinner" /><p>Loading farmer profile...</p>
    </div>
  );

  if (!farmer) return (
    <div className="page-wrapper empty-state">
      <div className="empty-state-icon">😕</div>
      <h3>Farmer not found</h3>
      <Link to="/products" className="btn btn-primary">Browse Products</Link>
    </div>
  );

  const getInitials = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const stars = Array.from({ length: 5 }, (_, i) => i + 1);

  return (
    <div className="page-wrapper">
      {/* Banner */}
      <div className="farmer-banner">
        <div className="farmer-banner-gradient" />
        <div className="container farmer-banner-inner">
          <div className="farmer-avatar-wrap">
            <div className="avatar-placeholder farmer-avatar-lg">
              {getInitials(farmer.name)}
            </div>
            {farmer.isVerified && (
              <div className="verified-badge-large" title="Verified Farmer">
                <FiCheckCircle size={18} /> Verified
              </div>
            )}
          </div>

          <div className="farmer-banner-info">
            <h1 className="farmer-banner-name">{farmer.farmName || farmer.name}</h1>
            <p className="farmer-banner-sub">by {farmer.name}</p>

            <div className="farmer-banner-meta">
              {farmer.farmLocation && (
                <span className="meta-pill"><FiMapPin size={13} /> {farmer.farmLocation}</span>
              )}
              <span className="meta-pill">
                <FiCalendar size={13} />
                Member since {new Date(farmer.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </span>
            </div>

            <div className="farmer-banner-rating">
              <div className="stars">
                {stars.map(s => (
                  <span key={s} className={`star ${s <= Math.round(farmer.averageRating) ? '' : 'empty'}`}>★</span>
                ))}
              </div>
              <span className="rating-num">
                {farmer.averageRating > 0 ? farmer.averageRating.toFixed(1) : 'No reviews'}
              </span>
              <span className="rating-count">({farmer.totalReviews} reviews)</span>
            </div>
          </div>

          {/* Actions */}
          {user && user._id !== id && user.role === 'buyer' && (
            <div className="farmer-banner-actions">
              <Link to={`/messages/${id}`} className="btn btn-primary">
                <FiMessageSquare /> Contact Farmer
              </Link>
              <button className="btn btn-secondary" onClick={handleSaveSeller} style={{marginLeft: '10px'}}>
                <FiUserPlus /> Save
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="container farmer-profile-body">
        {/* Stats row */}
        <div className="farmer-stats-row">
          {[
            { icon: <FiPackage />, val: products.length, label: 'Products Listed' },
            { icon: <FiStar />, val: farmer.averageRating > 0 ? farmer.averageRating.toFixed(1) : '–', label: 'Avg Rating' },
            { icon: '⭐', val: farmer.totalReviews, label: 'Total Reviews' },
          ].map((s) => (
            <div key={s.label} className="farmer-stat-card card">
              <div className="fsc-icon">{s.icon}</div>
              <div className="fsc-val">{s.val}</div>
              <div className="fsc-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* About */}
        {farmer.farmDescription && (
          <div className="farmer-about card card-body">
            <h3>About the Farm</h3>
            <p>{farmer.farmDescription}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="profile-tabs">
          <button className={`tab-btn ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
            🌿 Products ({products.length})
          </button>
          <button className={`tab-btn ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
            ⭐ Reviews ({farmer.totalReviews})
          </button>
        </div>

        {/* Products Tab */}
        {tab === 'products' && (
          products.length > 0 ? (
            <div className="grid-4 animate-fade">
              {products.map(p => <CompactProductCard key={p._id} product={p} />)}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🌱</div>
              <h3>No products listed yet</h3>
            </div>
          )
        )}

        {/* Reviews Tab */}
        {tab === 'reviews' && (
          reviews.length > 0 ? (
            <div className="reviews-list animate-fade">
              {reviews.map(r => (
                <div key={r._id} className="review-card card">
                  <div className="review-header">
                    <div className="avatar-placeholder" style={{ width: 40, height: 40, fontSize: '0.88rem' }}>
                      {getInitials(r.reviewer?.name)}
                    </div>
                    <div className="review-meta">
                      <div className="review-author">{r.reviewer?.name}</div>
                      <div className="review-date">
                        {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                    <div className="review-stars">
                      {stars.map(s => (
                        <span key={s} className={`star ${s <= r.rating ? '' : 'empty'}`}>★</span>
                      ))}
                    </div>
                  </div>
                  {r.title && <div className="review-title">{r.title}</div>}
                  {r.comment && <p className="review-comment">{r.comment}</p>}
                  {r.product && (
                    <div className="review-product">
                      <FiPackage size={12} /> {r.product.name}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">⭐</div>
              <h3>No reviews yet</h3>
              <p>Be the first to buy and review!</p>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default FarmerProfile;
