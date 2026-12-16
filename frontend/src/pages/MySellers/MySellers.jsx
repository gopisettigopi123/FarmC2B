import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services';
import { FiMessageSquare, FiMapPin, FiStar, FiUserMinus, FiCheckCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import MessageModal from '../../components/MessageModal/MessageModal';
import './MySellers.css';

const API_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const MySellers = () => {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState(null); // stores farmer object

  const fetchSellers = async () => {
    try {
      const res = await authService.getSavedSellers();
      setSellers(res.data.savedSellers);
    } catch (err) {
      toast.error('Failed to load saved sellers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSellers();
  }, []);

  const handleRemove = async (sellerId) => {
    try {
      await authService.removeSavedSeller(sellerId);
      setSellers((prev) => prev.filter(s => s._id !== sellerId));
      toast.success('Seller removed from contacts');
    } catch {
      toast.error('Failed to remove seller');
    }
  };

  const getInitials = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="page-wrapper">
      <div className="container">
        <header className="page-header">
          <h1>My Saved Sellers</h1>
          <p>Quickly access and message your favorite farmers</p>
        </header>

        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : sellers.length > 0 ? (
          <div className="grid-3 animate-fade">
            {sellers.map((seller) => (
              <div key={seller._id} className="seller-card card">
                <div className="seller-card-inner">
                  <div className="seller-card-header">
                    <div className="avatar-placeholder seller-avatar">
                      {getInitials(seller.name)}
                    </div>
                    <div>
                      <h3 className="seller-name">
                        <Link to={`/farmer/${seller._id}`}>
                          {seller.farmName || seller.name}
                        </Link>
                        {seller.isVerified && (
                          <FiCheckCircle size={14} className="verified-icon" title="Verified" />
                        )}
                      </h3>
                      <p className="seller-sub">{seller.name}</p>
                    </div>
                  </div>

                  <div className="seller-details">
                    <div className="detail-item">
                      <FiMapPin size={14} /> {seller.farmLocation || 'India'}
                    </div>
                    <div className="detail-item">
                      <FiStar size={14} /> {seller.averageRating > 0 ? seller.averageRating.toFixed(1) : 'New'} ({seller.totalReviews} reviews)
                    </div>
                  </div>

                  <div className="seller-actions">
                    <button className="btn btn-primary btn-sm flex-1" onClick={() => setActiveChat(seller)}>
                      <FiMessageSquare /> Message
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleRemove(seller._id)} title="Remove">
                      <FiUserMinus />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <h3>No saved sellers yet</h3>
            <p>Save farmers from their profile or product pages to access them quickly here.</p>
            <Link to="/products" className="btn btn-primary" style={{marginTop: '1rem'}}>
              Browse Marketplace
            </Link>
          </div>
        )}
      </div>

      {activeChat && (
        <MessageModal
          farmerId={activeChat._id}
          farmerName={activeChat.farmName || activeChat.name}
          onClose={() => setActiveChat(null)}
        />
      )}
    </div>
  );
};

export default MySellers;
