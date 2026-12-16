import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productService, messageService, authService, reviewService, quotationService } from '../../services';
import StarRating from '../../components/StarRating/StarRating';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { FiShoppingCart, FiMessageSquare, FiStar, FiMapPin, FiPackage, FiCheckCircle, FiMinus, FiPlus, FiUserPlus } from 'react-icons/fi';
import './ProductDetail.css';

const API_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const ProductDetail = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [contactLoading, setContactLoading] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerQuantity, setOfferQuantity] = useState(1);
  const [offerLoading, setOfferLoading] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    productService.getOne(id)
      .then((res) => {
        const currentProduct = res.data.product;
        setProduct(currentProduct);
        setOfferPrice(String(currentProduct.price));
        setOfferQuantity(currentProduct.minimumOrderQuantity || 1);
      })
      .catch(() => toast.error('Product not found'))
      .finally(() => setLoading(false));

    setReviewsLoading(true);
    reviewService.getProductReviews(id)
      .then(res => setReviews(res.data.reviews))
      .catch(() => {})
      .finally(() => setReviewsLoading(false));
  }, [id]);

  const handleAddToCart = () => {
    if (user?.role === 'farmer') return toast.error('Farmers cannot buy products');
    addToCart(product, qty);
  };

  const handleContactFarmer = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    if (user?.role === 'farmer') return;
    setContactLoading(true);
    try {
      await messageService.send({
        receiverId: product.farmer._id,
        content: `Hi, I'm interested in your product: ${product.name} (₹${product.price}/${product.priceUnit})`,
        productId: product._id,
      });
      toast.success('Message sent to farmer!');
      navigate(`/messages/${product.farmer._id}?productId=${product._id}`);
    } catch {
      toast.error('Failed to send message');
    } finally {
      setContactLoading(false);
    }
  };

  const handleSaveSeller = async () => {
    if (!isAuthenticated) return navigate('/login');
    try {
      await authService.saveSeller(product.farmer._id);
      toast.success('Seller saved to your contacts!');
    } catch {
      toast.error('Could not save seller');
    }
  };

  const handleMakeOffer = async (event) => {
    event.preventDefault();
    if (user?.role !== 'buyer') return;
    setOfferLoading(true);
    try {
      const response = await quotationService.create({
        productId: product._id,
        price: Number(offerPrice),
        quantity: Number(offerQuantity),
      });
      navigate(`/negotiations/${response.data.quotation._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not send your offer');
    } finally {
      setOfferLoading(false);
    }
  };

  if (loading) return (
    <div className="page-wrapper loading-page">
      <div className="spinner" />
      <p>Loading product...</p>
    </div>
  );

  if (!product) return (
    <div className="page-wrapper empty-state">
      <div className="empty-state-icon">😕</div>
      <h3>Product not found</h3>
      <Link to="/products" className="btn btn-primary">Browse Products</Link>
    </div>
  );

  const getImageUrl = (img) => img.startsWith('http') ? img : `${API_URL}${img}`;

  return (
    <div className="page-wrapper">
      <div className="container product-detail-page">
        {/* Breadcrumb */}
        <div className="breadcrumb">
          <Link to="/">Home</Link> / <Link to="/products">Marketplace</Link> / <span>{product.name}</span>
        </div>

        <div className="product-detail-grid">
          {/* Images */}
          <div className="product-images">
            <div className="main-image">
              {product.images?.length > 0 ? (
                <img src={getImageUrl(product.images[activeImg])} alt={product.name} />
              ) : (
                <div className="image-fallback">
                  <span style={{ fontSize: '5rem' }}>🌿</span>
                </div>
              )}
              {product.isOrganic && (
                <div className="organic-badge">🌿 Organic</div>
              )}
            </div>

            {product.images?.length > 1 && (
              <div className="image-thumbnails">
                {product.images.map((img, i) => (
                  <div
                    key={i}
                    className={`thumb ${i === activeImg ? 'active' : ''}`}
                    onClick={() => setActiveImg(i)}
                  >
                    <img src={getImageUrl(img)} alt={`${product.name} ${i + 1}`} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="product-details">
            <div className="product-category-pill">{product.category}</div>
            <h1 className="product-detail-name">{product.name}</h1>

            <div className="product-rating-row">
              <StarRating rating={product.averageRating} size="sm" />
              <span className="rating-text">
                {product.averageRating > 0 ? product.averageRating.toFixed(1) : 'No reviews'}
              </span>
              {product.totalReviews > 0 && <span className="review-count">({product.totalReviews} reviews)</span>}
            </div>

            <div className="product-price-section">
              <span className="detail-price">₹{product.price.toLocaleString()}</span>
              <span className="detail-unit">per {product.priceUnit}</span>
              {product.isPreOrder && (
                <div className="preorder-label">
                  <span className="badge badge-blue">Pre-Harvest Booking</span>
                </div>
              )}
            </div>

            {product.isPreOrder && (
              <div className="preorder-info-card animate-slide">
                <h5>🌟 Pre-Order Details</h5>
                <div className="p-info-row">
                  <span>Expected Harvest:</span>
                  <strong>{new Date(product.expectedHarvestDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>
                </div>
                <p className="p-info-note">No advance payment is collected. Any confirmed order currently uses cash on delivery.</p>
              </div>
            )}

            {/* Stock info */}
            <div className="stock-info">
              {!product.isPreOrder && (
                <div className="stock-item">
                  <FiPackage /> <span>{product.quantity} {product.priceUnit} available</span>
                </div>
              )}
              <div className="stock-item">
                <FiMapPin /> <span>{product.location || product.farmer?.farmLocation || 'India'}</span>
              </div>
              {product.minimumOrderQuantity > 1 && (
                <div className="stock-item">
                  <FiCheckCircle /> <span>Min. order: {product.minimumOrderQuantity} {product.priceUnit}</span>
                </div>
              )}
            </div>

            <p className="product-description">{product.description}</p>

            {/* Quantity selector */}
            {user?.role !== 'farmer' && (
              <div className="qty-section">
                <label className="form-label">Quantity ({product.priceUnit})</label>
                <div className="qty-controls">
                  <button className="qty-btn" onClick={() => setQty(Math.max(1, qty - 1))}>
                    <FiMinus />
                  </button>
                  <span className="qty-val">{qty}</span>
                  <button className="qty-btn" onClick={() => setQty(Math.min(product.quantity, qty + 1))}>
                    <FiPlus />
                  </button>
                </div>
                <div className="qty-total">
                  Total: <strong>₹{(product.price * qty).toLocaleString()}</strong>
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="detail-actions">
              {user?.role === 'buyer' && (
                <>
                  <button className="btn btn-primary btn-lg" onClick={handleAddToCart}>
                    <FiShoppingCart /> Add to Cart
                  </button>
                  <button
                    className="btn btn-secondary btn-lg"
                    onClick={handleContactFarmer}
                    disabled={contactLoading}
                  >
                    <FiMessageSquare />
                    {contactLoading ? 'Sending...' : 'Contact Farmer'}
                  </button>
                  <button className="btn btn-secondary btn-lg" onClick={handleSaveSeller}>
                    <FiUserPlus /> Save Seller
                  </button>
                  <button className="btn btn-outline btn-lg" onClick={() => setOfferOpen((open) => !open)}>
                    Make a price offer
                  </button>
                </>
              )}
            </div>

            {offerOpen && user?.role === 'buyer' && (
              <form className="product-offer-form card" onSubmit={handleMakeOffer}>
                <h2>Offer a price to the farmer</h2>
                <p>Offers are not payments. The farmer can accept, reject or counter your offer.</p>
                <div className="product-offer-fields">
                  <label className="form-group">
                    <span className="form-label">Price per {product.priceUnit} (₹)</span>
                    <input className="form-control" type="number" min="0.01" step="0.01" required
                      value={offerPrice} onChange={(event) => setOfferPrice(event.target.value)} />
                  </label>
                  <label className="form-group">
                    <span className="form-label">Quantity ({product.priceUnit})</span>
                    <input className="form-control" type="number" min={product.minimumOrderQuantity || 1}
                      max={product.quantity} step="any" required value={offerQuantity}
                      onChange={(event) => setOfferQuantity(Number(event.target.value))} />
                  </label>
                </div>
                <button className="btn btn-primary" type="submit" disabled={offerLoading || !product.isAvailable}>
                  {offerLoading ? 'Sending offer…' : 'Send offer'}
                </button>
              </form>
            )}

            {/* Farmer card */}
            {product.farmer && (
              <div className="farmer-card">
                <div className="farmer-card-header">
                  <div className="avatar-placeholder avatar-lg" style={{ width: 52, height: 52, fontSize: '1.1rem' }}>
                    {product.farmer.name?.charAt(0)}
                  </div>
                  <div className="farmer-card-info">
                    <div className="farmer-card-name">
                      {product.farmer.farmName || product.farmer.name}
                      {product.farmer.isVerified && <span className="verified-tag">✓ Verified</span>}
                    </div>
                    <div className="farmer-card-loc">
                      <FiMapPin size={13} /> {product.farmer.farmLocation || 'India'}
                    </div>
                    <div className="farmer-card-rating">
                      <FiStar size={13} style={{ color: 'var(--secondary)' }} />
                      {product.farmer.averageRating?.toFixed(1) || 'New'} ({product.farmer.totalReviews || 0} reviews)
                    </div>
                  </div>
                </div>
                <Link to={`/farmer/${product.farmer._id}`} className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-end' }}>
                  View Profile
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Reviews Section */}
        <div className="product-reviews-section">
          <div className="section-header">
            <h2>Customer Reviews ({product.totalReviews})</h2>
          </div>

          {reviewsLoading ? (
            <div className="spinner-sm" />
          ) : reviews.length === 0 ? (
            <div className="reviews-empty">
              <p>No reviews yet for this product. Be the first to share your experience!</p>
            </div>
          ) : (
            <div className="reviews-list">
              {reviews.map((r) => (
                <div key={r._id} className="review-card card">
                  <div className="review-card-header">
                    <div className="avatar-placeholder" style={{ width: 32, height: 32, fontSize: '0.7rem' }}>
                      {r.reviewer?.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="reviewer-name">{r.reviewer?.name}</div>
                      <div className="review-date">
                        {new Date(r.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                      </div>
                    </div>
                    <div className="review-stars">
                      <StarRating rating={r.rating} size="sm" />
                    </div>
                  </div>
                  {r.title && <div className="review-title">{r.title}</div>}
                  <div className="review-comment">{r.comment}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
