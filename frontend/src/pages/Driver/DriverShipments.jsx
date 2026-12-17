import { useEffect, useState } from 'react';
import { FiMapPin, FiTruck, FiCheckCircle } from 'react-icons/fi';
import { transportService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import './DriverShipments.css';

const nextStatus = { 'Vehicle Assigned': 'Pickup Scheduled', 'Pickup Scheduled': 'Picked Up', 'Picked Up': 'In Transit', 'In Transit': 'Out for Delivery', 'Out for Delivery': 'Delivered' };

const DriverShipments = () => {
  const { user } = useAuth();
  const [shipments, setShipments] = useState([]);
  const load = () => transportService.getMine().then((response) => setShipments(response.data.shipments || [])).catch(() => toast.error('Could not load assigned shipments'));
  useEffect(() => { load(); }, []);
  const updateStatus = async (shipment) => { try { await transportService.updateStatus(shipment._id, { status: nextStatus[shipment.status] }); toast.success(`Shipment updated to ${nextStatus[shipment.status]}`); load(); } catch (error) { toast.error(error.response?.data?.message || 'Could not update shipment'); } };
  const shareLocation = (shipment) => { if (!navigator.geolocation) return toast.error('Location is not available on this device'); navigator.geolocation.getCurrentPosition(async ({ coords }) => { try { await transportService.updateLocation(shipment._id, { lat: coords.latitude, lng: coords.longitude }); toast.success('Location updated'); load(); } catch (error) { toast.error(error.response?.data?.message || 'Location update failed'); } }, () => toast.error('Location permission is required for tracking')); };
  return <main className="page-wrapper"><div className="container driver-page"><div className="driver-heading"><div><span className="eyebrow">Driver workspace</span><h1>Assigned shipments</h1><p>Welcome, {user?.name}. Update only the delivery steps you perform.</p></div><FiTruck size={42}/></div>{shipments.length === 0 ? <div className="empty-state card"><FiTruck size={36}/><h3>No assigned shipments</h3><p>New assignments from FarmC2B administration will appear here.</p></div> : <div className="driver-list">{shipments.map((shipment) => <article className="driver-shipment card" key={shipment._id}><div className="driver-shipment-top"><strong>{shipment.trackingId}</strong><span className="badge badge-blue">{shipment.status}</span></div><div className="driver-route"><div><FiMapPin/><small>Pickup</small><p>{shipment.pickupLocations?.[0]?.address || 'Pickup location pending'}</p></div><div><FiMapPin/><small>Delivery</small><p>{shipment.deliveryLocations?.[0]?.address || 'Delivery location pending'}</p></div></div><div className="driver-actions">{nextStatus[shipment.status] && <button className="btn btn-primary" onClick={() => updateStatus(shipment)}><FiCheckCircle/> Mark {nextStatus[shipment.status]}</button>}{['Picked Up', 'In Transit', 'Out for Delivery'].includes(shipment.status) && <button className="btn btn-secondary" onClick={() => shareLocation(shipment)}><FiMapPin/> Share location</button>}<a className="btn btn-secondary" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(shipment.deliveryLocations?.[0]?.address || '')}`}>Navigate</a></div>{shipment.lastLocation?.updatedAt && <small className="tracking-note">Last location update: {new Date(shipment.lastLocation.updatedAt).toLocaleString()}</small>}</article>)}</div>}</div></main>;
};
export default DriverShipments;
