import React from 'react';
import { Link } from 'react-router-dom';
import { FiShoppingCart, FiMessageSquare, FiMic, FiUserPlus } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services';
import toast from 'react-hot-toast';
import MessageModal from '../MessageModal/MessageModal';
import './CompactProductCard.css';

const API_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const CompactProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = React.useState(false);

  const imageUrl = product.images?.[0]
    ? product.images[0].startsWith('http')
      ? product.images[0]
      : `${API_URL}${product.images[0]}`
    : null;

  const handleAddToCart = (e) => {
    e.preventDefault();
    addToCart(product, 1);
  };

  const openChat = (e) => {
    e.preventDefault();
    setModalOpen(true);
  };

  const closeChat = () => setModalOpen(false);

  const handleSaveSeller = async (e) => {
    e.preventDefault();
    if (!product.farmer?._id) return;
    try {
      await authService.saveSeller(product.farmer._id);
      toast.success('Seller saved!');
    } catch (err) {
      toast.error('Could not save seller');
    }
  };

  return (
    <>
      <Link to={`/products/${product._id}`} className="compact-product-card">
        <div className="image-wrapper">
          {imageUrl ? (
            <img src={imageUrl} alt={product.name} className="product-image" loading="lazy" decoding="async" />
          ) : (
            <div className="fallback">
              <span className="emoji">{getCategoryEmoji(product.category)}</span>
            </div>
          )}
          <div className="overlay">
            {user?.role !== 'farmer' && (
              <button className="quick-add" onClick={handleAddToCart}>
                <FiShoppingCart size={14} />
              </button>
            )}
          </div>
        </div>
        <div className="info">
          <div className="category">{product.category}</div>
          <h4 className="name">{product.name}</h4>
          <div className="price">₹{product.price.toLocaleString()}/{product.priceUnit}</div>
          <div className="farmer-info">
            {product.farmer && (
              <>
                <div className="avatar" style={{ width: 20, height: 20, fontSize: '0.6rem' }}>
                  {product.farmer.name?.charAt(0).toUpperCase()}
                </div>
                <span className="farmer-name">{product.farmer.farmName || product.farmer.name}</span>
              </>
            )}
          </div>
          {user?.role === 'buyer' && (
            <div className="actions">
              <button className="msg-btn" onClick={openChat} title="Message farmer">
                <FiMessageSquare size={14} />
              </button>
              <button className="msg-btn" onClick={handleSaveSeller} title="Save Seller">
                <FiUserPlus size={14} />
              </button>
            </div>
          )}
        </div>
      </Link>
      {modalOpen && (
        <MessageModal
          farmerId={product.farmer?._id}
          farmerName={product.farmer?.farmName || product.farmer?.name}
          productId={product._id}
          onClose={closeChat}
        />
      )}
    </>
  );
};

const getCategoryEmoji = (cat) => {
  const map = {
    Vegetables: '🥦',
    Fruits: '🍎',
    Grains: '🌾',
    Spices: '🌶️',
    Dairy: '🥛',
    Pulses: '🫘',
    Others: '🌱',
  };
  return map[cat] || '🌱';
};

export default CompactProductCard;
