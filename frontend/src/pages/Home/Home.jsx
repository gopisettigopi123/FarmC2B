import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { productService } from '../../services';
import CompactProductCard from '../../components/CompactProductCard/CompactProductCard';
import { FiArrowRight, FiSearch } from 'react-icons/fi';
import HomeTopMenu from '../../components/HomeTopMenu/HomeTopMenu';
import './Home.css';

const CATEGORIES = [
  { name: 'Vegetables', emoji: '🥦', color: '#16a34a' },
  { name: 'Fruits', emoji: '🍎', color: '#dc2626' },
  { name: 'Grains', emoji: '🌾', color: '#d97706' },
  { name: 'Spices', emoji: '🌶️', color: '#b91c1c' },
  { name: 'Dairy', emoji: '🥛', color: '#0ea5e9' },
  { name: 'Pulses', emoji: '🫘', color: '#7c3aed' },
];

// Removed unused Features theory list

const Home = () => {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    productService.getFeatured()
      .then((res) => setFeatured(res.data.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) navigate(`/products?keyword=${search}`);
  };

  return (
    <main className="page-wrapper">
      {/* Hero */}
      <HomeTopMenu />
      <section className="hero">
        <div className="hero-bg-gradient" />
        <div className="container hero-content">
          <div className="hero-badge animate-fade">
            🌾 Fresh from Farm to Your Table
          </div>
          <h1 className="hero-title animate-fade" style={{ animationDelay: '0.1s' }}>
            Buy Fresh Produce<br />
            <span className="gradient-text">Directly from Farmers</span>
          </h1>
          <p className="hero-subtitle animate-fade" style={{ animationDelay: '0.2s' }}>
            No middlemen. Real prices. Connect with verified farmers and get fresh produce directly to your doorstep.
          </p>

          {/* Search */}
          <form className="hero-search animate-fade" style={{ animationDelay: '0.3s' }} onSubmit={handleSearch}>
            <div className="hero-search-inner">
              <FiSearch size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Search tomatoes, chili, wheat..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="hero-search-input"
              />
              <button type="submit" className="btn btn-primary">
                Search <FiArrowRight />
              </button>
            </div>
          </form>

          {/* Stats */}
          <div className="hero-stats animate-fade" style={{ animationDelay: '0.4s' }}>
            {[['10K+', 'Farmers'], ['50K+', 'Products'], ['2L+', 'Happy Buyers'], ['98%', 'Fresh Quality']].map(
              ([val, label]) => (
                <div key={label} className="hero-stat">
                  <span className="stat-val">{val}</span>
                  <span className="stat-label">{label}</span>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="section">
        <div className="container">
          <h2 className="section-title">Shop by Category</h2>
          <p className="section-subtitle">Browse fresh produce across all major agricultural categories</p>
          <div className="categories-grid">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                to={`/products?category=${cat.name}`}
                className="category-card"
                style={{ '--cat-color': cat.color }}
              >
                <div className="category-emoji">{cat.emoji}</div>
                <span className="category-name">{cat.name}</span>
                <FiArrowRight size={16} className="category-arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Featured Products</h2>
              <p className="section-subtitle">Top-rated products from verified farmers</p>
            </div>
            <Link to="/products" className="btn btn-outline">
              View All <FiArrowRight />
            </Link>
          </div>

          {loading ? (
            <div className="grid-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="card skeleton" style={{ height: 320 }} />
              ))}
            </div>
          ) : featured.length > 0 ? (
            <div className="grid-4">
              {featured.map((product) => (
                <CompactProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🌱</div>
              <h3>Products coming soon</h3>
              <p>Farmers are adding their products. Check back soon!</p>
            </div>
          )}
        </div>
      </section>

      {/* Removed Theory/Features section */}

      {/* CTA */}
      <section className="section cta-section">
        <div className="container">
          <div className="cta-box">
            <div className="cta-content">
              <h2>Are you a Farmer? 🧑‍🌾</h2>
              <p>Join thousands of farmers already selling directly to buyers. No commission, more earnings.</p>
              <Link to="/register?role=farmer" className="btn btn-primary btn-lg">
                Start Selling Today <FiArrowRight />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="logo-text"><span className="gradient-text">Agri</span>Direct</span>
            <p>Connecting farmers and buyers directly, eliminating middlemen for a fairer agricultural economy.</p>
          </div>
          <div className="footer-links">
            <div className="footer-col">
              <h4>Marketplace</h4>
              <Link to="/products">Browse Products</Link>
              <Link to="/products?category=Vegetables">Vegetables</Link>
              <Link to="/products?category=Fruits">Fruits</Link>
              <Link to="/products?category=Grains">Grains</Link>
            </div>
            <div className="footer-col">
              <h4>Account</h4>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/orders">Orders</Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} AgriDirect. Built for farmers, by farmers.</p>
        </div>
      </footer>
    </main>
  );
};

export default Home;
