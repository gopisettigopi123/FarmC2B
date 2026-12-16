import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { orderService, productService } from '../../services';
import { FiPackage, FiTrendingUp, FiDollarSign, FiClock, FiPlus, FiEdit } from 'react-icons/fi';
import './Dashboard.css';

const STATUS_COLORS = {
  Pending: 'badge-yellow',
  Accepted: 'badge-blue',
  Shipped: 'badge-green',
  Delivered: 'badge-green',
  Cancelled: 'badge-red',
  Rejected: 'badge-red',
};

const Dashboard = () => {
  const { user } = useAuth();
  const isFarmer = user?.role === 'farmer';

  const [stats, setStats] = useState({ totalRevenue: 0, totalOrders: 0, pendingOrders: 0, completedOrders: 0 });
  const [orders, setOrders] = useState([]);
  const [myProducts, setMyProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (isFarmer) {
          const [statsRes, ordersRes, productsRes] = await Promise.all([
            orderService.getFarmerStats(),
            orderService.getAll({ limit: 5 }),
            productService.getMyProducts(),
          ]);
          setStats(statsRes.data.stats);
          setOrders(ordersRes.data.orders);
          setMyProducts(productsRes.data.products);
        } else {
          const ordersRes = await orderService.getAll({ limit: 5 });
          setOrders(ordersRes.data.orders);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isFarmer]);

  return (
    <div className="page-wrapper">
      <div className="container dashboard">
        {/* Welcome */}
        <div className="dashboard-welcome animate-fade">
          <div className="welcome-text">
            <h1>Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
            <p className="welcome-sub">
              {isFarmer
                ? `Manage your farm products and orders from ${user.farmName || 'your farm'}`
                : 'Track your purchases and explore fresh produce'}
            </p>
          </div>
          {isFarmer && (
            <Link to="/products/add" className="btn btn-primary">
              <FiPlus /> Add Product
            </Link>
          )}
        </div>

        {/* Stats (farmer only) */}
        {isFarmer && (
          <div className="stats-grid animate-fade" style={{ animationDelay: '0.1s' }}>
            {[
              { label: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString()}`, icon: <FiDollarSign />, color: 'var(--primary-light)' },
              { label: 'Total Orders', value: stats.totalOrders, icon: <FiPackage />, color: 'var(--accent)' },
              { label: 'Pending Orders', value: stats.pendingOrders, icon: <FiClock />, color: 'var(--secondary)' },
              { label: 'Completed', value: stats.completedOrders, icon: <FiTrendingUp />, color: 'var(--primary-light)' },
            ].map((s) => (
              <div key={s.label} className="stat-card card">
                <div className="stat-card-icon" style={{ color: s.color }}>{s.icon}</div>
                <div className="stat-card-value" style={{ color: s.color }}>{s.value}</div>
                <div className="stat-card-label">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        <div className="dashboard-grid">
          {/* Recent Orders */}
          <div className="dashboard-section">
            <div className="section-header">
              <h2 className="section-title" style={{ fontSize: '1.2rem', marginBottom: 0 }}>
                Recent Orders
              </h2>
              <Link to="/orders" className="btn btn-secondary btn-sm">View All</Link>
            </div>

            {loading ? (
              <div className="loading-page" style={{ minHeight: 160 }}>
                <div className="spinner" />
              </div>
            ) : orders.length === 0 ? (
              <div className="empty-state" style={{ padding: '40px 20px' }}>
                <div className="empty-state-icon">📦</div>
                <h3>No orders yet</h3>
                {!isFarmer && <Link to="/products" className="btn btn-primary btn-sm">Shop Now</Link>}
              </div>
            ) : (
              <div className="orders-list">
                {orders.map((order) => (
                  <Link to={`/orders/${order._id}`} key={order._id} className="order-row">
                    <div className="order-row-main">
                      <div className="order-id">#{order._id.slice(-8).toUpperCase()}</div>
                      <div className="order-items">
                        {order.items.map((i) => i.name).join(', ').slice(0, 40)}
                        {order.items.reduce((s, i) => s + i.name.length + 2, 0) > 40 ? '...' : ''}
                      </div>
                    </div>
                    <div className="order-row-meta">
                      <span className="order-amount">₹{order.totalAmount.toLocaleString()}</span>
                      <span className={`badge ${STATUS_COLORS[order.status] || 'badge-gray'}`}>{order.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* My Products (Farmer Only) */}
          {isFarmer && (
            <div className="dashboard-section">
              <div className="section-header">
                <h2 className="section-title" style={{ fontSize: '1.2rem', marginBottom: 0 }}>My Products</h2>
                <Link to="/products/add" className="btn btn-primary btn-sm"><FiPlus /> Add</Link>
              </div>

              {loading ? (
                <div className="loading-page" style={{ minHeight: 160 }}><div className="spinner" /></div>
              ) : myProducts.length === 0 ? (
                <div className="empty-state" style={{ padding: '40px 20px' }}>
                  <div className="empty-state-icon">🌱</div>
                  <h3>No products yet</h3>
                  <Link to="/products/add" className="btn btn-primary btn-sm">Add First Product</Link>
                </div>
              ) : (
                <div className="my-products-list">
                  {myProducts.slice(0, 6).map((p) => (
                    <div key={p._id} className="my-product-row">
                      <div className="my-product-info">
                        <span className="my-product-name">{p.name}</span>
                        <span className="my-product-cat badge badge-green">{p.category}</span>
                      </div>
                      <div className="my-product-meta">
                        <span className="my-product-price">₹{p.price}/{p.priceUnit}</span>
                        <span className="my-product-stock">{p.quantity} left</span>
                        <Link to={`/products/edit/${p._id}`} className="btn btn-icon btn-secondary" style={{ borderRadius: 8 }}>
                          <FiEdit size={14} />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
