import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { FiMapPin, FiPackage, FiShoppingCart, FiHeart, FiMessageCircle } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { getAssetUrl } from '../../utils/assetUrl';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [favorite, setFavorite] = useState(false);
  const stars = Array.from({ length: 5 }, (_, i) => i + 1);

  const imageUrl = getAssetUrl(product.images?.[0]);

  const handleAddToCart = (e) => {
    e.preventDefault();
    addToCart(product, 1);
  };

  return (
    <Link to={`/products/${product._id}`} className="product-card">
      <div className="product-card-image-wrapper">
        {imageUrl ? (
          <img src={imageUrl} alt={product.name} className="product-card-image" loading="lazy" decoding="async" />
        ) : (
          <div className="product-card-image-fallback">
            <span className="product-emoji">{getCategoryEmoji(product.category)}</span>
          </div>
        )}

        <div className="product-card-badges">
          {product.isOrganic && <span className="badge badge-green">🌿 Organic</span>}
          {product.isPreOrder && (
            <span className="badge badge-blue">
              📅 Pre-Harvest ({new Date(product.expectedHarvestDate).toLocaleDateString('en-IN', { month: 'short' })})
            </span>
          )}
          {!product.isAvailable && <span className="badge badge-red">Unavailable</span>}
        </div>

        <div className="product-card-quick-actions">
          <button type="button" aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'} className={`product-icon-btn ${favorite ? 'is-favorite' : ''}`} onClick={(e) => { e.preventDefault(); setFavorite((value) => !value); }}><FiHeart size={15} /></button>
          {product.farmer?._id && <button type="button" aria-label="Contact farmer" className="product-icon-btn" onClick={(e) => { e.preventDefault(); navigate(`/messages/${product.farmer._id}`); }}><FiMessageCircle size={15} /></button>}
        </div>

        <div className="product-card-overlay">
          {user?.role !== 'farmer' && (
            <button className="quick-add-btn" onClick={handleAddToCart}>
              <FiShoppingCart size={16} /> Add to Cart
            </button>
          )}
        </div>
      </div>

      <div className="product-card-body">
        <div className="product-card-category">{product.category}</div>

        <h3 className="product-card-name">{product.name}</h3>

        <div className="product-card-rating">
          <div className="stars">
            {stars.map((s) => (
              <span key={s} className={`star ${s <= Math.round(product.averageRating || 0) ? 'filled' : 'empty'}`}>★</span>
            ))}
          </div>
          <span className="rating-value">
            {product.averageRating > 0 ? product.averageRating.toFixed(1) : 'New'}
          </span>
          {product.totalReviews > 0 && <span className="rating-count">({product.totalReviews})</span>}
        </div>

        <div className="product-card-footer">
          <div className="product-price">
            <span className="price-amount">₹{product.price.toLocaleString()}</span>
            <span className="price-unit">/{product.priceUnit}</span>
          </div>

          <div className="product-stock">
            <FiPackage size={13} />
            <span>{product.quantity} {product.priceUnit} left</span>
          </div>
        </div>

        <div className="product-card-meta">
          <span>Min {product.minimumOrderQuantity || 1} {product.priceUnit}</span>
          {product.negotiable !== false && <span>Negotiable</span>}
        </div>

        {product.farmer && (
          <div className="product-farmer">
            <div className="avatar-placeholder" style={{ width: 22, height: 22, fontSize: '0.55rem' }}>
              {product.farmer.name?.charAt(0).toUpperCase()}
            </div>
            <span className="farmer-name">{product.farmer.farmName || product.farmer.name}</span>
            {product.farmer.farmLocation && (
              <span className="farmer-location">
                <FiMapPin size={11} /> {product.farmer.farmLocation}
              </span>
            )}
            {product.farmer.isVerified && <span className="verified-icon">✓</span>}
          </div>
        )}
      </div>
    </Link>
  );
};

const getCategoryEmoji = (cat) => {
  const map = { Vegetables: '🥦', Fruits: '🍎', Grains: '🌾', Spices: '🌶️', Dairy: '🥛', Pulses: '🫘', Others: '🌿' };
  return map[cat] || '🌱';
};

export default ProductCard;
