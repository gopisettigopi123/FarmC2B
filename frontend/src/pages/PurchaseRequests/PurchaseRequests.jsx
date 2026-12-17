import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { purchaseRequestService, quotationService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const PurchaseRequests = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startingNegotiation, setStartingNegotiation] = useState(false);

  useEffect(() => {
    setLoading(true);
    const load = id ? purchaseRequestService.getOne(id).then((response) => setRequest(response.data.request)) : purchaseRequestService.getMine().then((response) => setRequests(response.data.requests || []));
    load.catch((error) => toast.error(error.response?.data?.message || 'Unable to load purchase requests')).finally(() => setLoading(false));
  }, [id]);

  const updateStatus = async (status) => {
    try {
      const response = await purchaseRequestService.updateStatus(request._id, { status });
      setRequest(response.data.request);
      toast.success(`Request marked ${status}`);
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to update request'); }
  };

  const startNegotiation = async () => {
    const item = request?.items?.[0];
    if (!item) return;
    setStartingNegotiation(true);
    try {
      const response = await quotationService.createFromRequest({ purchaseRequestId: request._id, productId: item.product?._id || item.product, price: item.offeredPrice, quantity: item.quantity, message: 'Let us discuss the requested quantity and price.' });
      window.location.assign(`/negotiations/${response.data.quotation._id}`);
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to start negotiation'); } finally { setStartingNegotiation(false); }
  };

  if (loading) return <main className="page-wrapper"><div className="container" style={{ paddingTop: 28 }}><div className="card card-body">Loading purchase requests…</div></div></main>;

  if (id && request) {
    const total = request.items?.reduce((sum, item) => sum + item.productValue, 0) || 0;
    const farmerView = user?.role === 'farmer';
    return <main className="page-wrapper"><div className="container" style={{ paddingTop: 28, maxWidth: 900 }}>
      <Link to="/purchase-requests">← Back to requests</Link>
      <div className="card card-body" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}><h1 style={{ margin: 0 }}>Purchase request</h1><span className="badge">{request.status}</span></div>
        <p>{farmerView ? `Buyer: ${request.buyer?.name}` : `Farmer: ${request.farmer?.name || 'Farmer'}`}</p>
        {request.items?.map((item) => <div key={item.product?._id || item.name} style={{ borderTop: '1px solid var(--border)', padding: '14px 0' }}><strong>{item.name}</strong><div>{item.quantity} {item.unit} · ₹{item.offeredPrice}/{item.unit} · ₹{item.productValue.toLocaleString()}</div></div>)}
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}><strong>Proposed product value: ₹{total.toLocaleString()}</strong></div>
        <p><strong>Delivery:</strong> {request.deliveryAddress?.street}, {request.deliveryAddress?.city}, {request.deliveryAddress?.state} - {request.deliveryAddress?.pincode}</p>
        {request.preferredDeliveryDate && <p><strong>Preferred date:</strong> {new Date(request.preferredDeliveryDate).toLocaleDateString()}</p>}
        {request.qualityRequirements && <p><strong>Quality:</strong> {request.qualityRequirements}</p>}
        {request.additionalRequirements && <p><strong>Additional requirements:</strong> {request.additionalRequirements}</p>}
        {!['Rejected', 'Withdrawn', 'Expired', 'Converted to Order'].includes(request.status) && <button className="btn btn-secondary" onClick={startNegotiation} disabled={startingNegotiation}>{startingNegotiation ? 'Opening negotiation…' : 'Open structured negotiation'}</button>}
        {farmerView && request.status === 'Submitted' && <div style={{ display: 'flex', gap: 8, marginTop: 16 }}><button className="btn btn-secondary" onClick={() => updateStatus('Rejected')}>Reject</button><button className="btn btn-primary" onClick={() => updateStatus('Under Review')}>Review Request</button></div>}
        {farmerView && request.status === 'Under Review' && <div style={{ display: 'flex', gap: 8, marginTop: 16 }}><button className="btn btn-secondary" onClick={() => updateStatus('Rejected')}>Reject</button><button className="btn btn-primary" onClick={startNegotiation} disabled={startingNegotiation}>{startingNegotiation ? 'Opening negotiation…' : 'Negotiate request'}</button></div>}
      </div>
    </div></main>;
  }

  return <main className="page-wrapper"><div className="container" style={{ paddingTop: 28 }}><h1 className="section-title">{user?.role === 'farmer' ? 'Incoming Requests' : 'My Purchase Requests'}</h1><p className="section-subtitle">Requests remain separate from confirmed orders until both parties agree.</p>{requests.length === 0 ? <div className="empty-state"><h3>No purchase requests yet</h3><p>Requests will appear here after a buyer submits product requirements.</p></div> : requests.map((item) => <Link to={`/purchase-requests/${item._id}`} className="card card-body" key={item._id} style={{ display: 'block', marginBottom: 12, color: 'inherit', textDecoration: 'none' }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}><strong>{item.items?.map((entry) => entry.name).join(', ')}</strong><span className="badge">{item.status}</span></div><p style={{ margin: '8px 0 0' }}>{item.items?.reduce((sum, entry) => sum + entry.quantity, 0)} units · ₹{item.items?.reduce((sum, entry) => sum + entry.productValue, 0).toLocaleString()}</p><small>{user?.role === 'farmer' ? `Buyer: ${item.buyer?.name || 'Buyer'}` : `Farmer: ${item.farmer?.name || 'Farmer'}`}</small></Link>)}</div></main>;
};

export default PurchaseRequests;
