import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { orderService, reviewService, transportService } from '../../services';
import StarRating from '../../components/StarRating/StarRating';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { FiPackage, FiCheck, FiX, FiTruck, FiChevronRight } from 'react-icons/fi';
import './Orders.css';

const STATUS_COLORS = {
  Pending: 'badge-yellow', Accepted: 'badge-blue',
  Harvested: 'badge-blue', Shipped: 'badge-green', 
  Delivered: 'badge-green', Cancelled: 'badge-red', 
  Rejected: 'badge-red',
};

const getStatusFlow = (isPreOrder) => {
  return isPreOrder 
    ? ['Pending', 'Accepted', 'Harvested', 'Shipped', 'Delivered']
    : ['Pending', 'Accepted', 'Shipped', 'Delivered'];
};

const Orders = () => {
  const { user } = useAuth();
  const { id } = useParams();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [updating, setUpdating] = useState(false);
  const [reviewingItem, setReviewingItem] = useState(null); // {productId, orderId, farmerId, name}
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '', title: '' });
  const [reviewLoading, setReviewLoading] = useState(false);
  const [shipments, setShipments] = useState([]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await orderService.getAll({ status: filterStatus || undefined, limit: 20 });
      setOrders(res.data.orders);
      if (id) {
        const found = res.data.orders.find((o) => o._id === id);
        if (found) setSelectedOrder(found);
      }
    } catch { toast.error('Failed to fetch orders'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOrders(); }, [filterStatus]);
  useEffect(() => { transportService.getMine().then((response) => setShipments(response.data.shipments || [])).catch(() => {}); }, []);

  const handleUpdateStatus = async (orderId, status) => {
    setUpdating(true);
    try {
      await orderService.updateStatus(orderId, { status });
      toast.success(`Order ${status.toLowerCase()}`);
      fetchOrders();
      setSelectedOrder(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally {
      setUpdating(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewingItem) return;
    setReviewLoading(true);
    try {
      await reviewService.create({
        productId: reviewingItem.productId,
        orderId: reviewingItem.orderId,
        farmerId: reviewingItem.farmerId,
        rating: reviewData.rating,
        comment: reviewData.comment,
        title: reviewData.title
      });
      toast.success('Thank you for your review!');
      setReviewingItem(null);
      setReviewData({ rating: 5, comment: '', title: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="container orders-page">
        <div className="orders-header">
          <h1 className="section-title">My Orders</h1>
          {/* Status filter */}
          <div className="status-pills">
            {['', 'Pending', 'Accepted', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
              <button
                key={s}
                className={`pill ${filterStatus === s ? 'active' : ''}`}
                onClick={() => setFilterStatus(s)}
              >
                {s || 'All'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><FiPackage /></div>
            <h3>No orders found</h3>
            <p>Your orders will appear here once placed</p>
            {user?.role === 'buyer' && (
              <Link to="/products" className="btn btn-primary">Browse Products</Link>
            )}
          </div>
        ) : (
          <div className="orders-layout">
            {/* Orders List */}
            <div className="orders-list-panel">
              {orders.map((order) => (
                <div
                  key={order._id}
                  className={`order-card card ${selectedOrder?._id === order._id ? 'selected' : ''}`}
                  onClick={() => setSelectedOrder(order)}
                >
                  <div className="order-card-top">
                    <div>
                      <div className="order-card-id">#{order._id.slice(-8).toUpperCase()}</div>
                      <div className="order-card-date">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                      </div>
                    </div>
                    <span className={`badge ${STATUS_COLORS[order.status] || 'badge-gray'}`}>
                      {order.status}
                    </span>
                  </div>
                  <div className="order-card-items">
                    {order.items.slice(0, 2).map((i) => (
                      <span key={i.product?._id || i.name}>{i.name} ({i.quantity} {i.priceUnit})</span>
                    ))}
                    {order.items.length > 2 && <span>+{order.items.length - 2} more</span>}
                  </div>
                  <div className="order-card-footer">
                    <span className="order-total">₹{order.totalAmount.toLocaleString()}</span>
                    {user?.role === 'farmer' && (
                      <div className="order-buyer">
                        Buyer: {order.buyer?.name}
                      </div>
                    )}
                    <FiChevronRight size={16} style={{ color: 'var(--text-faint)', marginLeft: 'auto' }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Order Detail Panel */}
            {selectedOrder && (
              <div className="order-detail-panel animate-slide">
                <div className="od-header">
                  <div>
                    <h2>Order #{selectedOrder._id.slice(-8).toUpperCase()}</h2>
                    <span className={`badge ${STATUS_COLORS[selectedOrder.status] || 'badge-gray'}`}>
                      {selectedOrder.status}
                    </span>
                  </div>
                  <button className="btn btn-icon btn-secondary" onClick={() => setSelectedOrder(null)}>
                    <FiX />
                  </button>
                </div>

                {/* Status tracker */}
                <div className="status-tracker">
                  {getStatusFlow(selectedOrder.isPreOrder).map((s, i, arr) => {
                    const activeIndex = getStatusFlow(selectedOrder.isPreOrder).indexOf(selectedOrder.status);
                    const done = i <= activeIndex;
                    return (
                      <div key={s} className="tracker-step">
                        <div className={`tracker-dot ${done ? 'done' : ''}`}>{done && <FiCheck size={10} />}</div>
                        <div className="tracker-label">{s}</div>
                        {i < arr.length - 1 && <div className={`tracker-line ${done ? 'done' : ''}`} />}
                      </div>
                    );
                  })}
                </div>

                {/* Items */}
                <div className="od-section">
                  <h4>Items</h4>
                  {selectedOrder.items.map((item) => (
                    <div key={item.product?._id || item.product} className="od-item-wrapper">
                      <div className="od-item">
                        <span className="od-item-name">{item.name}</span>
                        <span className="od-item-qty">{item.quantity} {item.priceUnit}</span>
                        <span className="od-item-price">₹{(item.price * item.quantity).toLocaleString()}</span>
                        {user?.role === 'buyer' && selectedOrder.status === 'Delivered' && item.product && (
                          <button 
                            className="btn btn-sm btn-outline-secondary" 
                            style={{marginLeft: 10}}
                            onClick={() => setReviewingItem({
                              productId: item.product?._id || item.product,
                              orderId: selectedOrder._id,
                              farmerId: selectedOrder.farmer?._id || selectedOrder.farmer,
                              name: item.name
                            })}
                          >
                            Rate
                          </button>
                        )}
                      </div>
                      
                      {reviewingItem?.productId === (item.product?._id || item.product) && (
                        <form className="od-review-form animate-fade" onSubmit={handleReviewSubmit}>
                          <div className="review-form-header">
                            <h5>Rate your experience with "{item.name}"</h5>
                            <button type="button" className="btn-close" onClick={() => setReviewingItem(null)}>×</button>
                          </div>
                          <div className="form-group">
                            <label>Rating</label>
                            <StarRating 
                              rating={reviewData.rating} 
                              interactive 
                              onRate={(r) => setReviewData({...reviewData, rating: r})} 
                            />
                          </div>
                          <div className="form-group">
                            <input 
                              type="text" 
                              className="form-control" 
                              placeholder="Review title (optional)"
                              value={reviewData.title}
                              onChange={(e) => setReviewData({...reviewData, title: e.target.value})}
                            />
                          </div>
                          <div className="form-group">
                            <textarea 
                              className="form-control" 
                              placeholder="Share your feedback..."
                              rows="3"
                              value={reviewData.comment}
                              onChange={(e) => setReviewData({...reviewData, comment: e.target.value})}
                              required
                            ></textarea>
                          </div>
                          <button type="submit" className="btn btn-primary btn-sm" disabled={reviewLoading}>
                            {reviewLoading ? 'Submitting...' : 'Submit Review'}
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                  <div className="od-total">
                    <strong>Total: ₹{selectedOrder.totalAmount.toLocaleString()}</strong>
                  </div>
                </div>

                {/* Delivery Address */}
                {selectedOrder.deliveryAddress && (
                  <div className="od-section">
                    <h4>Delivery Address</h4>
                    <div className="od-address">
                      <strong>{selectedOrder.deliveryAddress.name}</strong><br />
                      {selectedOrder.deliveryAddress.street}, {selectedOrder.deliveryAddress.city}<br />
                      {selectedOrder.deliveryAddress.state} - {selectedOrder.deliveryAddress.pincode}<br />
                      📞 {selectedOrder.deliveryAddress.phone}
                    </div>
                  </div>
                )}

                {shipments.filter((shipment) => shipment.orders?.some((order) => (order._id || order) === selectedOrder._id)).map((shipment) => (
                  <div className="od-section shipment-summary" key={shipment._id}>
                    <h4><FiTruck /> FarmC2B Transportation</h4>
                    <div className="shipment-summary-grid"><span><small>Status</small><strong>{shipment.status}</strong></span><span><small>Tracking ID</small><strong>{shipment.trackingId}</strong></span><span><small>Charge</small><strong>₹{shipment.charge?.toLocaleString('en-IN')}</strong></span><span><small>Route</small><strong>{shipment.distanceKm ? `${shipment.distanceKm} km` : 'Pending route'}</strong></span></div>
                    <p className="transport-note">Pickup: {shipment.pickupLocations?.[0]?.address || 'Pending'} · Delivery: {shipment.deliveryLocations?.[0]?.address || 'Pending'}</p>
                    {shipment.lastLocation?.updatedAt ? <small className="tracking-note">Last location update: {new Date(shipment.lastLocation.updatedAt).toLocaleString()}</small> : <small className="tracking-note">Live tracking is unavailable until the driver grants location permission.</small>}
                    {user?.role === 'buyer' && shipment.status === 'Delivered' && !shipment.buyerConfirmedAt && <button className="btn btn-primary btn-sm" onClick={() => transportService.confirmDelivery(shipment._id).then(() => { toast.success('Delivery confirmed'); setShipments((current) => current.map((item) => item._id === shipment._id ? { ...item, buyerConfirmedAt: new Date().toISOString() } : item)); }).catch(() => toast.error('Could not confirm delivery'))}><FiCheck /> Confirm delivery</button>}
                  </div>
                ))}

                {/* Actions for Farmer */}
                {user?.role === 'farmer' && selectedOrder.status === 'Pending' && (
                  <div className="od-actions">
                    <button
                      className="btn btn-primary"
                      onClick={() => handleUpdateStatus(selectedOrder._id, 'Accepted')}
                      disabled={updating}
                    >
                      <FiCheck /> Accept
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleUpdateStatus(selectedOrder._id, 'Rejected')}
                      disabled={updating}
                    >
                      <FiX /> Reject
                    </button>
                  </div>
                )}

                {user?.role === 'farmer' && selectedOrder.isPreOrder && selectedOrder.status === 'Accepted' && (
                  <div className="od-actions">
                    <button
                      className="btn btn-primary"
                      onClick={() => handleUpdateStatus(selectedOrder._id, 'Harvested')}
                      disabled={updating}
                    >
                      🌱 Mark Harvested
                    </button>
                  </div>
                )}

                {(selectedOrder.status === 'Accepted' || selectedOrder.status === 'Harvested') && user?.role === 'farmer' && (
                  <p className="transport-note">Transportation is arranged by FarmC2B administration after acceptance.</p>
                )}

                {/* Cancel button for buyer (pending only) */}
                {user?.role === 'buyer' && selectedOrder.status === 'Pending' && (
                  <div className="od-actions">
                    <button
                      className="btn btn-danger"
                      onClick={() => handleUpdateStatus(selectedOrder._id, 'Cancelled')}
                      disabled={updating}
                    >
                      <FiX /> Cancel Order
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
