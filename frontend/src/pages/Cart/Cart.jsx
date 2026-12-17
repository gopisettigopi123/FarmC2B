import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { purchaseRequestService } from '../../services';
import toast from 'react-hot-toast';
import { FiTrash2, FiMinus, FiPlus, FiShoppingCart } from 'react-icons/fi';
import './Cart.css';

const API_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const Cart = () => {
  const { cartItems, removeFromCart, updateQuantity, clearCart, cartTotal } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const requestKey = useRef(globalThis.crypto.randomUUID());
  
  const [address, setAddress] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
  });
  const [requestDetails, setRequestDetails] = useState({ preferredDeliveryDate: '', qualityRequirements: '', additionalRequirements: '' });

  const getImageUrl = (img) => img && (img.startsWith('http') ? img : `${API_URL}${img}`);
  const useCurrentLocation = () => {
    if (!navigator.geolocation) return toast.error('Location is not available on this device');
    navigator.geolocation.getCurrentPosition(({ coords }) => { setAddress((current) => ({ ...current, lat: coords.latitude, lng: coords.longitude })); toast.success('Delivery coordinates saved'); }, () => toast.error('Location permission is required'));
  };

  const handleRequest = async () => {
    if (!address.name || !address.phone || !address.street || !address.city || !address.state || !address.pincode) {
      return toast.error('Please fill in your delivery address');
    }
    if (cartItems.length === 0) return toast.error('Your cart is empty');

    setLoading(true);
    try {
      const items = cartItems.map((item) => ({
        product: item._id,
        quantity: item.cartQty,
      }));

      await purchaseRequestService.create({
        items: items.map((item) => ({ ...item, offeredPrice: cartItems.find((cartItem) => cartItem._id === item.product)?.price })),
        deliveryAddress: address,
        ...requestDetails,
      }, requestKey.current);
      clearCart();
      toast.success('Purchase request sent to the farmers');
      navigate('/purchase-requests');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send purchase request');
    } finally {
      setLoading(false);
    }
  };

  if (cartItems.length === 0) return (
    <div className="page-wrapper">
      <div className="container">
        <div className="empty-state" style={{ paddingTop: 80 }}>
          <div className="empty-state-icon"><FiShoppingCart /></div>
          <h3>Your cart is empty</h3>
          <p>Discover fresh produce from farmers near you</p>
          <button className="btn btn-primary" onClick={() => navigate('/products')}>Browse Marketplace</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="page-wrapper">
      <div className="container cart-page">
        <h1 className="section-title" style={{ paddingTop: 28 }}>Your Cart</h1>
        <div className="cart-grid">
          {/* Items */}
          <div className="cart-items">
            {cartItems.map((item) => (
              <div key={item._id} className="cart-item card">
                <div className="cart-item-image">
                  {item.images?.[0] ? (
                    <img src={getImageUrl(item.images[0])} alt={item.name} />
                  ) : (
                    <div className="cart-img-fallback">🌿</div>
                  )}
                </div>
                <div className="cart-item-info">
                  <h3>{item.name}</h3>
                  <div className="cart-item-farmer">by {item.farmer?.name || 'Farmer'}</div>
                  <div className="cart-item-price">₹{item.price}/{item.priceUnit}</div>
                  {item.isPreOrder && (
                    <div className="preorder-badge-inline">
                      🌟 Pre-order · payment on delivery
                    </div>
                  )}
                </div>
                <div className="cart-item-controls">
                  <div className="qty-controls">
                    <button className="qty-btn" onClick={() => updateQuantity(item._id, item.cartQty - 1)}>
                      <FiMinus size={12} />
                    </button>
                    <span className="qty-val" style={{ minWidth: 36, fontSize: '0.95rem' }}>{item.cartQty}</span>
                    <button className="qty-btn" onClick={() => updateQuantity(item._id, item.cartQty + 1)}>
                      <FiPlus size={12} />
                    </button>
                  </div>
                  <div className="cart-item-subtotal">₹{(item.price * item.cartQty).toLocaleString()}</div>
                  <button className="btn btn-icon btn-danger" onClick={() => removeFromCart(item._id)}>
                    <FiTrash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Checkout Sidebar */}
          <div className="checkout-sidebar">
            {/* Address form */}
            <div className="card card-body checkout-address">
              <h3 style={{ fontFamily: 'Outfit, sans-serif', marginBottom: 16 }}>Request delivery details</h3>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-control" value={address.name}
                  onChange={(e) => setAddress({ ...address, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input className="form-control" value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Street Address *</label>
                <input className="form-control" value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })} />
                <button type="button" className="btn btn-secondary btn-sm location-button" onClick={useCurrentLocation}>Use current location pin</button>
              </div>
              <div className="address-row">
                <div className="form-group">
                  <label className="form-label">City *</label>
                  <input className="form-control" value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State *</label>
                  <input className="form-control" value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Pincode *</label>
                <input className="form-control" value={address.pincode}
                  onChange={(e) => setAddress({ ...address, pincode: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Preferred delivery date</label>
                <input type="date" className="form-control" min={new Date().toISOString().slice(0, 10)} value={requestDetails.preferredDeliveryDate} onChange={(e) => setRequestDetails({ ...requestDetails, preferredDeliveryDate: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Quality requirements</label>
                <input className="form-control" placeholder="Example: Grade A, fresh harvest" value={requestDetails.qualityRequirements} onChange={(e) => setRequestDetails({ ...requestDetails, qualityRequirements: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Additional requirements</label>
                <textarea className="form-control" rows="3" placeholder="Notes for the farmer" value={requestDetails.additionalRequirements} onChange={(e) => setRequestDetails({ ...requestDetails, additionalRequirements: e.target.value })} />
              </div>
            </div>

            {/* Order summary */}
            <div className="card card-body order-summary">
              <h3 style={{ fontFamily: 'Outfit, sans-serif', marginBottom: 16 }}>Purchase request summary</h3>
              {cartItems.map((item) => (
                <div key={item._id} className="summary-row">
                  <span>{item.name} × {item.cartQty}</span>
                  <span>₹{(item.price * item.cartQty).toLocaleString()}</span>
                </div>
              ))}
              <div className="divider" />
              <div className="summary-row"><span>Product subtotal</span><span>₹{cartTotal.toLocaleString()}</span></div>
              <div className="summary-row"><span>Transportation</span><span>Pending admin assignment</span></div>
              <div className="divider" />
              <div className="summary-row total-row">
                <span>Proposed product value</span>
                <span>₹{cartTotal.toLocaleString()}</span>
              </div>
              <p className="transport-note">The farmer will review this request and can accept, reject, or negotiate the terms. No inventory is reserved yet.</p>
              <button
                className="btn btn-primary btn-full btn-lg"
                onClick={handleRequest}
                disabled={loading}
                style={{ marginTop: 8 }}
              >
                {loading ? 'Sending Request...' : 'Send Purchase Request'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
