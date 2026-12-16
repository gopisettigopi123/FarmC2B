import { useEffect, useState } from 'react';
import { notificationService } from '../../services';
import { Link } from 'react-router-dom';
import { FiBell, FiCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';
import './Notifications.css';

const Notifications = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = async () => { try { const response = await notificationService.getAll(); setItems(response.data.notifications || []); } catch { toast.error('Could not load notifications'); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);
  const markAll = async () => { await notificationService.markRead(); setItems((current) => current.map((item) => ({ ...item, readAt: new Date().toISOString() }))); };
  const open = async (item) => { if (!item.readAt) { await notificationService.markRead(item._id); setItems((current) => current.map((entry) => entry._id === item._id ? { ...entry, readAt: new Date().toISOString() } : entry)); } };
  return <div className="page-wrapper"><div className="container notifications-page"><div className="notifications-heading"><div><span className="eyebrow">Stay in the loop</span><h1>Notifications</h1><p>Messages, orders, offers and marketplace updates in one place.</p></div><button className="btn btn-secondary btn-sm" onClick={markAll}><FiCheck/> Mark all read</button></div>{loading ? <div className="loader"/> : items.length === 0 ? <div className="empty-state card"><FiBell size={36}/><h3>You’re all caught up</h3><p>Important FarmC2B updates will appear here.</p></div> : <div className="notification-list card">{items.map((item) => <Link key={item._id} to={item.link || '#'} onClick={() => open(item)} className={`notification-item ${item.readAt ? '' : 'unread'}`}><span className="notification-icon"><FiBell/></span><span><strong>{item.title}</strong><small>{item.body}</small><time>{new Date(item.createdAt).toLocaleString()}</time></span></Link>)}</div>}</div></div>;
};
export default Notifications;
