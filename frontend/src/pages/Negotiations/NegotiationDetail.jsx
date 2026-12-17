import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiMessageSquare, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { quotationService } from '../../services';
import './NegotiationDetail.css';

const emptyAddress = (user) => ({
  name: user?.name || '',
  phone: user?.phone || '',
  street: user?.address?.street || '',
  city: user?.address?.city || '',
  state: user?.address?.state || '',
  pincode: user?.address?.pincode || '',
  country: 'India',
});

const NegotiationDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [quotation, setQuotation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [counter, setCounter] = useState({ price: '', quantity: '', message: '' });
  const [address, setAddress] = useState(() => emptyAddress(user));

  const loadQuotation = async () => {
    const response = await quotationService.getOne(id);
    setQuotation(response.data.quotation);
  };

  useEffect(() => {
    let active = true;
    quotationService.getOne(id)
      .then((response) => {
        if (active) setQuotation(response.data.quotation);
      })
      .catch((error) => toast.error(error.response?.data?.message || 'Could not load negotiation'))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const respond = async (action) => {
    setBusy(true);
    try {
      await quotationService.respond(id, {
        action,
        ...(action === 'counter' ? {
          price: Number(counter.price),
          quantity: Number(counter.quantity),
          message: counter.message,
        } : {}),
      });
      await loadQuotation();
      toast.success(action === 'counter' ? 'Counter-offer sent' : `Offer ${action}ed`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update offer');
    } finally {
      setBusy(false);
    }
  };

  const confirmAgreement = async () => {
    setBusy(true);
    try {
      await quotationService.confirm(id);
      await loadQuotation();
      toast.success('Agreement confirmation recorded');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not confirm agreement');
    } finally {
      setBusy(false);
    }
  };

  const convertToOrder = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await quotationService.convert(id, address);
      toast.success('Order created with the agreed price and quantity');
      navigate(`/orders/${response.data.order._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not create order');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <main className="page-wrapper loading-page"><div className="spinner" /><p>Loading negotiation…</p></main>;
  }
  if (!quotation) {
    return (
      <main className="page-wrapper empty-state">
        <h2>Negotiation not found</h2>
        <Link to="/requirements" className="btn btn-primary">Browse buyer requests</Link>
      </main>
    );
  }

  const isBuyer = quotation.buyer?._id === user?._id;
  const canRespond = quotation.status === 'pending' && quotation.currentOfferBy?._id !== user?._id;
  const listingName = quotation.purchaseRequest?.items?.[0]?.name || quotation.requirement?.cropName || quotation.product?.name || 'Crop offer';
  const listingUnit = quotation.purchaseRequest?.items?.[0]?.unit || quotation.requirement?.unit || quotation.product?.priceUnit || 'unit';
  const counterpartId = isBuyer ? quotation.farmer?._id : quotation.buyer?._id;
  const agreementVersion = quotation.agreementVersion || 1;
  const confirmations = quotation.confirmations || [];
  const confirmedByMe = confirmations.some((entry) => entry.actor?._id === user?._id && entry.version === agreementVersion);
  const bothConfirmed = [quotation.buyer?._id, quotation.farmer?._id].every((partyId) => confirmations.some((entry) => entry.actor?._id === partyId && entry.version === agreementVersion));

  return (
    <main className="page-wrapper negotiation-page">
      <div className="container negotiation-container">
        <Link
          to={quotation.purchaseRequest ? `/purchase-requests/${quotation.purchaseRequest._id}` : quotation.requirement ? `/requirements/${quotation.requirement._id}` : `/products/${quotation.product?._id}`}
          className="requirement-back-link"
        >
          <FiArrowLeft /> Back to {quotation.purchaseRequest ? 'purchase request' : quotation.requirement ? 'requirement' : 'product'}
        </Link>

        <div className="negotiation-layout">
          <section className="card negotiation-main-card">
            <div className="negotiation-header">
              <div>
                <span className="eyebrow">{quotation.purchaseRequest ? 'Purchase request' : quotation.requirement ? 'Buyer requirement' : 'Product offer'}</span>
                <h1>{listingName}</h1>
              </div>
              <div className="negotiation-header-actions">
                {counterpartId && (
                  <Link
                    className="btn btn-secondary btn-sm"
                    to={`/messages/${counterpartId}${quotation.product?._id ? `?productId=${quotation.product._id}` : ''}`}
                  >
                    <FiMessageSquare /> Message
                  </Link>
                )}
                <span className={`quotation-status quotation-${quotation.status}`}>{quotation.status}</span>
              </div>
            </div>
            <div className="negotiation-current-offer">
              <div>
                <span>Current offer</span>
                <strong>₹{quotation.currentPrice.toLocaleString('en-IN')} <small>/ {listingUnit}</small></strong>
              </div>
              <div>
                <span>Quantity</span>
                <strong>{quotation.currentQuantity} {listingUnit}</strong>
              </div>
              <div>
                <span>Proposed by</span>
                <strong>{quotation.currentOfferBy?.name || 'Participant'}</strong>
              </div>
              <div>
                <span>Expires</span>
                <strong>{new Date(quotation.expiresAt).toLocaleDateString('en-IN')}</strong>
              </div>
            </div>

            {quotation.status === 'accepted' && (
              <div className="negotiation-confirmed">
                <FiCheck />
                <span>Agreed version {agreementVersion}: ₹{quotation.confirmedPrice.toLocaleString('en-IN')} per {listingUnit}, {quotation.confirmedQuantity} {listingUnit}. {confirmations.length}/2 parties confirmed.</span>
                {!confirmedByMe && <button className="btn btn-primary btn-sm" onClick={confirmAgreement} disabled={busy}>Confirm this agreement</button>}
              </div>
            )}
            {quotation.status === 'converted' && quotation.order && (
              <div className="negotiation-confirmed">
                <FiCheck /> This offer has been converted into an order.
                <Link to={`/orders/${quotation.order._id}`}>View order</Link>
              </div>
            )}

            {canRespond && (
              <div className="negotiation-actions">
                <div className="negotiation-action-buttons">
                  <button className="btn btn-primary" onClick={() => respond('accept')} disabled={busy}>
                    <FiCheck /> Accept offer
                  </button>
                  <button className="btn btn-secondary" onClick={() => respond('reject')} disabled={busy}>
                    <FiX /> Reject
                  </button>
                </div>
                <form className="negotiation-counter-form" onSubmit={(event) => { event.preventDefault(); respond('counter'); }}>
                  <h2>Make a counter-offer</h2>
                  <div className="negotiation-counter-fields">
                    <label className="form-group">
                      <span className="form-label">Price per {listingUnit} (₹)</span>
                      <input className="form-control" type="number" min="0.01" step="0.01" required value={counter.price}
                        onChange={(event) => setCounter({ ...counter, price: event.target.value })} />
                    </label>
                    <label className="form-group">
                      <span className="form-label">Quantity ({listingUnit})</span>
                      <input className="form-control" type="number" min="1" step="any" required value={counter.quantity}
                        onChange={(event) => setCounter({ ...counter, quantity: event.target.value })} />
                    </label>
                  </div>
                  <label className="form-group">
                    <span className="form-label">Note (optional)</span>
                    <input className="form-control" maxLength="500" value={counter.message}
                      onChange={(event) => setCounter({ ...counter, message: event.target.value })} />
                  </label>
                  <button className="btn btn-secondary" type="submit" disabled={busy}>Send counter-offer</button>
                </form>
              </div>
            )}

            {quotation.status === 'accepted' && isBuyer && bothConfirmed && (
              <form className="negotiation-address-form" onSubmit={convertToOrder}>
                <h2>Final agreement and delivery details</h2>
                <div className="negotiation-address-grid">
                  {[
                    ['name', 'Recipient name'],
                    ['phone', 'Phone'],
                    ['street', 'Street address'],
                    ['city', 'City'],
                    ['state', 'State'],
                    ['pincode', 'PIN code'],
                  ].map(([field, label]) => (
                    <label className="form-group" key={field}>
                      <span className="form-label">{label} *</span>
                      <input className="form-control" required value={address[field]}
                        onChange={(event) => setAddress({ ...address, [field]: event.target.value })} />
                    </label>
                  ))}
                </div>
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  {busy ? 'Creating order…' : 'Confirm COD order'}
                </button>
              </form>
            )}
          </section>

          <aside className="card negotiation-history-card">
            <h2>Offer history</h2>
            <ol className="negotiation-history">
              {quotation.history.map((entry, index) => (
                <li key={`${entry.action}-${index}`} className="negotiation-history-entry">
                  <span className="negotiation-history-dot" />
                  <div>
                    <strong>{entry.action === 'submitted' ? 'Offer submitted' : entry.action === 'countered' ? 'Counter-offer' : entry.action === 'converted' ? 'Order created' : `Offer ${entry.action}`}</strong>
                    <p>{entry.actor?.name || 'Participant'} · ₹{entry.price.toLocaleString('en-IN')} / {listingUnit} · {entry.quantity} {listingUnit}</p>
                    {entry.message && <p className="negotiation-history-note">{entry.message}</p>}
                    <time>{new Date(entry.createdAt).toLocaleString('en-IN')}</time>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </div>
    </main>
  );
};

export default NegotiationDetail;
