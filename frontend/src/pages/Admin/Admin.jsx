import { useEffect, useState } from 'react';
import { adminService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { FiShield, FiUsers, FiPackage, FiShoppingBag, FiCheck, FiX, FiSearch, FiPauseCircle, FiPlayCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import './Admin.css';

const Admin = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [activity, setActivity] = useState({ orders: [], pools: [] });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (searchTerm = '') => {
    try {
      const [overview, pending, productList, recent] = await Promise.all([
        adminService.getOverview(),
        adminService.getUsers({ verificationStatus: searchTerm ? undefined : 'pending', role: searchTerm ? undefined : 'farmer', limit: 20, ...(searchTerm ? { search: searchTerm } : {}) }),
        adminService.getProducts({ available: 'true', limit: 12 }),
        adminService.getActivity(),
      ]);
      setStats(overview.data.stats); setUsers(pending.data.users); setProducts(productList.data.products); setActivity(recent.data);
    } catch { toast.error('Could not load the admin workspace'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const updateUser = async (id, data) => {
    try { await adminService.updateUser(id, data); toast.success(data.verificationStatus ? 'Verification updated' : data.isActive ? 'Account restored' : 'Account suspended'); await load(search); }
    catch (error) { toast.error(error.response?.data?.message || 'Update failed'); }
  };
  const moderateProduct = async (product) => {
    try { await adminService.moderateProduct(product._id, { isAvailable: !product.isAvailable }); setProducts((current) => current.filter((item) => item._id !== product._id)); toast.success('Product listing paused'); }
    catch (error) { toast.error(error.response?.data?.message || 'Moderation failed'); }
  };
  const submitSearch = (event) => { event.preventDefault(); setLoading(true); load(search.trim()); };

  if (user?.role !== 'admin') return <div className="page-wrapper"><div className="container admin-empty"><FiShield size={40}/><h2>Administrator access required</h2></div></div>;
  return <div className="page-wrapper"><div className="container admin-page">
    <div className="admin-heading"><div><span className="eyebrow">Trust & safety</span><h1>Marketplace control centre</h1><p>Review people, products and activity that keep FarmC2B dependable.</p></div><FiShield size={42}/></div>
    {loading || !stats ? <div className="loader" /> : <>
      <div className="admin-stats">{[
        ['Users', stats.users, <FiUsers/>], ['Pending verification', stats.farmersPending, <FiCheck/>], ['Products', stats.products, <FiPackage/>], ['Orders', stats.orders, <FiShoppingBag/>], ['Pools', stats.pools, <FiUsers/>],
      ].map(([label, value, icon]) => <div className="admin-stat card" key={label}><span>{icon}</span><strong>{value}</strong><small>{label}</small></div>)}</div>
      <section className="admin-section card"><div className="admin-section-header"><div><h2>User trust</h2><p>Search accounts, approve farmers, and control marketplace access.</p></div><form className="admin-search" onSubmit={submitSearch}><FiSearch/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users" aria-label="Search users"/></form></div>
        {users.length === 0 ? <div className="admin-empty-row">No matching users or pending verification requests.</div> : <div className="admin-table">{users.map((candidate) => <div className="admin-row" key={candidate._id}><div className="admin-person"><div className="avatar-placeholder">{candidate.name?.[0]}</div><div><strong>{candidate.name} {candidate.isVerified && <span className="verified-mark">✓</span>}</strong><small>{candidate.email} · {candidate.farmName || candidate.role}</small></div></div><div className="admin-actions">{candidate.role === 'farmer' && candidate.verificationStatus === 'pending' && <><button className="btn btn-primary btn-sm" onClick={() => updateUser(candidate._id, { verificationStatus: 'approved' })}><FiCheck/> Approve</button><button className="btn btn-secondary btn-sm" onClick={() => updateUser(candidate._id, { verificationStatus: 'rejected' })}><FiX/> Reject</button></>}{candidate.isActive ? <button className="btn btn-secondary btn-sm" onClick={() => updateUser(candidate._id, { isActive: false })}><FiPauseCircle/> Suspend</button> : <button className="btn btn-primary btn-sm" onClick={() => updateUser(candidate._id, { isActive: true })}><FiPlayCircle/> Restore</button>}</div></div>)}</div>}
      </section>
      <section className="admin-section card"><div className="admin-section-header"><div><h2>Product moderation</h2><p>Pause listings that need review without deleting farmer data.</p></div><span className="badge badge-green">{products.length} active</span></div>{products.length === 0 ? <div className="admin-empty-row">No active products available for review.</div> : <div className="admin-table">{products.map((product) => <div className="admin-row" key={product._id}><div className="admin-person"><div className="admin-product-thumb">{product.images?.[0] ? <img src={product.images[0]} alt=""/> : <FiPackage/>}</div><div><strong>{product.name}</strong><small>{product.farmer?.farmName || product.farmer?.name || 'Farmer'} · ₹{product.price}/{product.priceUnit} · {product.quantity} available</small></div></div><button className="btn btn-secondary btn-sm" onClick={() => moderateProduct(product)}><FiPauseCircle/> Pause listing</button></div>)}</div>}</section>
      <section className="admin-activity-grid"><div className="admin-section card"><div className="admin-section-header"><h2>Recent orders</h2></div>{activity.orders.slice(0, 6).map((order) => <div className="activity-row" key={order._id}><span>#{order._id.slice(-8).toUpperCase()}</span><strong>{order.status}</strong><small>{order.buyer?.name || 'Buyer'} · ₹{order.totalAmount?.toLocaleString('en-IN')}</small></div>)}</div><div className="admin-section card"><div className="admin-section-header"><h2>Farmer pools</h2></div>{activity.pools.slice(0, 6).map((pool) => <div className="activity-row" key={pool._id}><span>{pool.title}</span><strong>{pool.status}</strong><small>{pool.creator?.farmName || pool.creator?.name || 'Farmer'} · {pool.collectedQuantity}/{pool.targetQuantity} {pool.unit}</small></div>)}</div></section>
    </>}
  </div></div>;
};
export default Admin;
