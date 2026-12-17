import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { quotationService } from '../../services';
import toast from 'react-hot-toast';

const Negotiations = () => {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    quotationService.getMine()
      .then((response) => setQuotations(response.data.quotations || []))
      .catch((error) => toast.error(error.response?.data?.message || 'Unable to load negotiations'))
      .finally(() => setLoading(false));
  }, []);

  return <main className="page-wrapper"><div className="container" style={{ paddingTop: 28, maxWidth: 1000 }}>
    <h1 className="section-title">Active Negotiations</h1>
    <p className="section-subtitle">Review offers, counter-offers, agreement confirmations, and offer history.</p>
    {loading ? <div className="card card-body">Loading negotiations…</div> : quotations.length === 0 ? <div className="empty-state"><h3>No negotiations yet</h3><p>Start a structured negotiation from one of your purchase requests or product offers.</p><Link to="/purchase-requests" className="btn btn-primary">View purchase requests</Link></div> : <div style={{ display: 'grid', gap: 12 }}>
      {quotations.map((quotation) => {
        const requestName = quotation.purchaseRequest?.items?.[0]?.name;
        const productName = quotation.product?.name || quotation.requirement?.cropName || requestName || 'Crop offer';
        const confirmations = quotation.confirmations?.length || 0;
        return <Link key={quotation._id} to={`/negotiations/${quotation._id}`} className="card card-body" style={{ color: 'inherit', textDecoration: 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}><strong>{productName}</strong><span className="badge">{quotation.status}</span></div>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 10, color: 'var(--text-secondary)' }}><span>₹{quotation.currentPrice}/{quotation.product?.priceUnit || quotation.purchaseRequest?.items?.[0]?.unit || 'unit'}</span><span>{quotation.currentQuantity} units</span><span>Agreement confirmations: {confirmations}/2</span></div>
          <small style={{ marginTop: 8 }}>Last offer by {quotation.currentOfferBy?.name || 'Participant'} · Expires {new Date(quotation.expiresAt).toLocaleDateString('en-IN')}</small>
        </Link>;
      })}
    </div>}
  </div></main>;
};

export default Negotiations;
