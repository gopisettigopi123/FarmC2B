import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiMapPin, FiPackage } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { quotationService, requirementService } from '../../services';
import './Requirements.css';
import './RequirementDetail.css';

const RequirementDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [requirement, setRequirement] = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [offer, setOffer] = useState({ price: '', quantity: '', message: '' });
  const isOwner = requirement?.buyer?._id === user?._id;
  const canSeeQuotations = user?.role === 'farmer' || (user?.role === 'buyer' && isOwner);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await requirementService.getOne(id);
        const currentRequirement = response.data.requirement;
        if (!active) return;
        setRequirement(currentRequirement);

        const canView = user?.role === 'farmer' ||
          (user?.role === 'buyer' && currentRequirement.buyer?._id === user._id);
        if (canView) {
          const quotesResponse = await requirementService.getQuotations(id);
          if (active) setQuotations(quotesResponse.data.quotations);
        } else {
          setQuotations([]);
        }
      } catch (error) {
        toast.error(error.response?.data?.message || 'Could not load requirement');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [id, user?._id, user?.role]);

  const submitQuotation = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) return navigate('/login');
    setSubmitting(true);
    try {
      const response = await quotationService.create({
        requirementId: id,
        price: Number(offer.price),
        quantity: Number(offer.quantity),
        message: offer.message,
      });
      navigate(`/negotiations/${response.data.quotation._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not submit quotation');
    } finally {
      setSubmitting(false);
    }
  };

  const closeRequirement = async () => {
    try {
      const response = await requirementService.close(id);
      setRequirement(response.data.requirement);
      toast.success('Requirement closed');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not close requirement');
    }
  };

  if (loading) {
    return <main className="page-wrapper loading-page"><div className="spinner" /><p>Loading request…</p></main>;
  }
  if (!requirement) {
    return (
      <main className="page-wrapper empty-state">
        <h2>Requirement not found</h2>
        <Link to="/requirements" className="btn btn-primary">Browse buyer requests</Link>
      </main>
    );
  }

  const remaining = Math.max(0, requirement.quantity - requirement.fulfilledQuantity);
  const existingQuotation = user?.role === 'farmer'
    ? quotations.find((quotation) => quotation.farmer?._id === user._id)
    : null;

  return (
    <main className="page-wrapper requirement-detail-page">
      <div className="container">
        <Link to="/requirements" className="requirement-back-link"><FiArrowLeft /> Buyer requirements</Link>
        <section className="card requirement-detail-card">
          <div className="requirement-detail-main">
            <div className="requirement-detail-kicker">
              <span className="requirement-category">{requirement.category}</span>
              <span className={`requirement-detail-status status-${requirement.status}`}>{requirement.status}</span>
            </div>
            <h1>{requirement.cropName}{requirement.variety ? ` · ${requirement.variety}` : ''}</h1>
            <p className="requirement-detail-subtitle">
              Posted by {requirement.buyer?.name || 'Buyer'} · {new Date(requirement.createdAt).toLocaleDateString('en-IN')}
            </p>
            <div className="requirement-detail-facts">
              <div><FiPackage /><span><strong>{remaining} {requirement.unit}</strong><small>Still needed</small></span></div>
              <div><span className="requirement-rupee">₹</span><span><strong>₹{requirement.expectedPrice.toLocaleString('en-IN')}/{requirement.unit}</strong><small>Expected price</small></span></div>
              <div><FiMapPin /><span><strong>{[requirement.location?.district, requirement.location?.state].filter(Boolean).join(', ')}</strong><small>Delivery location</small></span></div>
              <div><span className="requirement-calendar">◷</span><span><strong>{new Date(requirement.deliveryDate).toLocaleDateString('en-IN')}</strong><small>Delivery date</small></span></div>
            </div>
            {(requirement.location?.mandal || requirement.location?.village) && (
              <p className="requirement-detail-location">
                {[requirement.location.village, requirement.location.mandal].filter(Boolean).join(', ')}
              </p>
            )}
            {requirement.qualityRequirements && (
              <div className="requirement-quality">
                <h2>Quality and delivery notes</h2>
                <p>{requirement.qualityRequirements}</p>
              </div>
            )}
            {user?.role === 'buyer' && isOwner && requirement.status === 'open' && (
              <button className="btn btn-secondary" onClick={closeRequirement}>Close this request</button>
            )}
          </div>

          {user?.role === 'farmer' && requirement.status === 'open' && remaining > 0 && (
            <aside className="requirement-quote-aside">
              {existingQuotation ? (
                <div>
                  <h2>Your quotation</h2>
                  <p>₹{existingQuotation.currentPrice.toLocaleString('en-IN')} / {requirement.unit} · {existingQuotation.currentQuantity} {requirement.unit}</p>
                  <Link className="btn btn-primary btn-full" to={`/negotiations/${existingQuotation._id}`}>
                    View and negotiate
                  </Link>
                </div>
              ) : (
                <>
                  <h2>Can you supply this crop?</h2>
                  <p>Submit your price and available quantity. The buyer can accept or counter.</p>
                  <button className="btn btn-primary btn-full" onClick={() => setShowQuoteForm((open) => !open)}>
                    {showQuoteForm ? 'Hide quotation form' : 'Send a quotation'}
                  </button>
                  {showQuoteForm && (
                    <form className="requirement-quote-form" onSubmit={submitQuotation}>
                      <label className="form-group">
                        <span className="form-label">Your price per {requirement.unit} (₹)</span>
                        <input className="form-control" type="number" min="0.01" step="0.01" required value={offer.price}
                          onChange={(event) => setOffer({ ...offer, price: event.target.value })} />
                      </label>
                      <label className="form-group">
                        <span className="form-label">Quantity you can supply ({requirement.unit})</span>
                        <input className="form-control" type="number" min="1" step="any" max={remaining} required value={offer.quantity}
                          onChange={(event) => setOffer({ ...offer, quantity: event.target.value })} />
                      </label>
                      <label className="form-group">
                        <span className="form-label">Note (optional)</span>
                        <textarea className="form-control" maxLength="500" rows="3" value={offer.message}
                          onChange={(event) => setOffer({ ...offer, message: event.target.value })} />
                      </label>
                      <button className="btn btn-primary btn-full" type="submit" disabled={submitting}>
                        {submitting ? 'Sending…' : 'Submit quotation'}
                      </button>
                    </form>
                  )}
                </>
              )}
            </aside>
          )}
        </section>

        {canSeeQuotations && (
          <section className="requirement-responses">
            <div className="requirement-responses-heading">
              <div>
                <h2>{isOwner ? 'Farmer quotations' : 'Your quotation'}</h2>
                <p>{isOwner ? 'Compare offers and open a negotiation.' : 'Track your offer and any buyer response.'}</p>
              </div>
              <span>{quotations.length}</span>
            </div>
            {quotations.length ? (
              <div className="requirement-response-list">
                {quotations.map((quotation) => (
                  <Link className="card requirement-response-card" to={`/negotiations/${quotation._id}`} key={quotation._id}>
                    <div>
                      <strong>{quotation.farmer?.farmName || quotation.farmer?.name || 'Farmer'}</strong>
                      <span>₹{quotation.currentPrice.toLocaleString('en-IN')} / {requirement.unit} · {quotation.currentQuantity} {requirement.unit}</span>
                    </div>
                    <span className={`quotation-status quotation-${quotation.status}`}>{quotation.status}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="card requirement-no-responses">No quotations yet.</div>
            )}
          </section>
        )}

        {!isAuthenticated && requirement.status === 'open' && (
          <p className="requirement-sign-in">
            A farmer? <Link to="/login">Sign in</Link> to send a quotation.
          </p>
        )}
      </div>
    </main>
  );
};

export default RequirementDetail;
