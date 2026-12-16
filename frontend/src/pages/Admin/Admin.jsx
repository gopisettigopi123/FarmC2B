import { useEffect, useState } from 'react';
import { adminService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { FiShield, FiUsers, FiPackage, FiShoppingBag, FiCheck, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import './Admin.css';

const Admin = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [overview, userList] = await Promise.all([
        adminService.getOverview(), adminService.getUsers({ verificationStatus: 'pending' }),
      ]);
      setStats(overview.data.stats); setUsers(userList.data.users);
    } catch { toast.error('Could not load the admin workspace'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const updateVerification = async (id, verificationStatus) => {
    try { await adminService.updateUser(id, { verificationStatus }); setUsers((current) => current.filter((item) => item._id !== id)); toast.success('Verification updated'); }
    catch (error) { toast.error(error.response?.data?.message || 'Update failed'); }
  };
  if (user?.role !== 'admin') return <div className="page-wrapper"><div className="container admin-empty"><FiShield size={40}/><h2>Administrator access required</h2></div></div>;
  return <div className="page-wrapper"><div className="container admin-page">
    <div className="admin-heading"><div><span className="eyebrow">Trust & safety</span><h1>Marketplace control centre</h1><p>Review people, products and activity that keep FarmC2B dependable.</p></div><FiShield size={42}/></div>
    {loading ? <div className="loader" /> : <>
      <div className="admin-stats">{[
        ['Users', stats.users, <FiUsers/>], ['Pending verification', stats.farmersPending, <FiCheck/>], ['Products', stats.products, <FiPackage/>], ['Orders', stats.orders, <FiShoppingBag/>], ['Pools', stats.pools, <FiUsers/>],
      ].map(([label, value, icon]) => <div className="admin-stat card" key={label}><span>{icon}</span><strong>{value}</strong><small>{label}</small></div>)}</div>
      <section className="admin-section card"><div className="admin-section-header"><div><h2>Verification queue</h2><p>Approve only farmers whose details have been reviewed.</p></div><span className="badge badge-yellow">{users.length} waiting</span></div>
        {users.length === 0 ? <div className="admin-empty-row">No pending verification requests.</div> : <div className="admin-table">{users.map((candidate) => <div className="admin-row" key={candidate._id}><div className="admin-person"><div className="avatar-placeholder">{candidate.name?.[0]}</div><div><strong>{candidate.name}</strong><small>{candidate.email} · {candidate.farmName || 'Farmer profile'}</small></div></div><div className="admin-actions"><button className="btn btn-primary btn-sm" onClick={() => updateVerification(candidate._id, 'approved')}><FiCheck/> Approve</button><button className="btn btn-secondary btn-sm" onClick={() => updateVerification(candidate._id, 'rejected')}><FiX/> Reject</button></div></div>)}</div>}
      </section>
    </>}
  </div></div>;
};
export default Admin;
