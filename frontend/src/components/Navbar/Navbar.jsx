import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  FiShoppingCart, FiMenu, FiX, FiUser, FiLogOut,
  FiPackage, FiMessageSquare, FiHome, FiSearch,
  FiBarChart2, FiChevronDown, FiSun, FiMoon, FiUsers, FiClipboard
  , FiShield, FiBell, FiTruck
} from 'react-icons/fi';
import { notificationService } from '../../services';
import './Navbar.css';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { cartCount } = useCart();
  const { toggleTheme, isDark } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setDropdownOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!isAuthenticated) { setUnreadNotifications(0); return undefined; }
    let active = true;
    notificationService.getAll({ limit: 1 }).then((response) => {
      if (active) setUnreadNotifications(response.data.unreadCount || 0);
    }).catch(() => {});
    return () => { active = false; };
  }, [isAuthenticated, location.pathname]);

  const handleLogout = () => { logout(); navigate('/'); };
  const isActive = (path) => location.pathname === path;
  const getInitials = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <header className={`navbar ${scrolled ? 'navbar-scrolled' : ''}`}>
      <div className="container navbar-inner">

        {/* Logo */}
        <Link to="/" className="navbar-logo">
          <div className="logo-icon">🌾</div>
          <span className="logo-text">
            <span className="gradient-text">Farm</span>C2B
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="navbar-links">
          <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>
            <FiHome size={15} /> {t('home')}
          </Link>
          <Link to="/products" className={`nav-link ${isActive('/products') ? 'active' : ''}`}>
            <FiSearch size={15} /> {t('marketplace')}
          </Link>
          <Link to="/pools" className={`nav-link ${isActive('/pools') ? 'active' : ''}`}>
            <FiUsers size={15} /> {t('bulkPools')}
          </Link>
          <Link to="/requirements" className={`nav-link ${isActive('/requirements') ? 'active' : ''}`}>
            <FiClipboard size={15} /> {t('buyerRequests')}
          </Link>
          {isAuthenticated && (
            <Link to="/messages" className={`nav-link ${isActive('/messages') ? 'active' : ''}`}>
              <FiMessageSquare size={15} /> {t('messages')}
            </Link>
          )}
        </nav>

        {/* Right Actions */}
        <div className="navbar-actions">

          {/* 🌙 Theme Toggle */}
          <button
            className="theme-toggle-btn"
            onClick={toggleTheme}
            title={isDark ? t('lightMode') : t('darkMode')}
            aria-label="Toggle theme"
            aria-pressed={isDark}
          >
            <div className={`theme-toggle-track ${isDark ? 'dark' : 'light'}`}>
              <div className="theme-toggle-thumb">
                {isDark ? <FiMoon size={11} /> : <FiSun size={11} />}
              </div>
            </div>
          </button>

          {isAuthenticated ? (
            <>
              <Link to="/notifications" className="nav-cart-btn" aria-label="Notifications" title="Notifications">
                <FiBell size={19} />{unreadNotifications > 0 && <span className="cart-badge">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>}
              </Link>
              {user?.role === 'buyer' && (
                <Link to="/cart" className="nav-cart-btn">
                  <FiShoppingCart size={20} />
                  {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
                </Link>
              )}

              {/* User Dropdown */}
              <div className="dropdown-wrapper">
                <button
                  className="user-menu-btn"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  aria-expanded={dropdownOpen}
                >
                  <div className="avatar-placeholder avatar-sm" style={{ width: 36, height: 36, fontSize: '0.85rem' }}>
                    {getInitials(user?.name)}
                  </div>
                  <span className="user-name">{user?.name?.split(' ')[0]}</span>
                  <FiChevronDown size={14} className={dropdownOpen ? 'rotated' : ''} />
                </button>

                {dropdownOpen && (
                  <div className="dropdown-menu animate-fade">
                    <div className="dropdown-header">
                      <div className="avatar-placeholder" style={{ width: 44, height: 44, fontSize: '0.95rem' }}>
                        {getInitials(user?.name)}
                      </div>
                      <div className="dropdown-user-info">
                        <div className="dropdown-name">{user?.name}</div>
                        <div className="dropdown-email">{user?.email}</div>
                        <div className="dropdown-role-tag">
                          <span className={`role-badge ${user?.role === 'farmer' ? 'farmer' : 'buyer'}`}>
                            {user?.role === 'farmer'
                              ? user.isVerified ? 'Verified Farmer' : 'Farmer'
                              : 'Buyer'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="dropdown-divider" />
                    <Link to="/dashboard" className="dropdown-item"><FiBarChart2 size={15} /> Dashboard</Link>
                    {user?.role === 'admin' && <Link to="/admin" className="dropdown-item"><FiShield size={15} /> Admin workspace</Link>}
                    <Link to="/orders" className="dropdown-item"><FiPackage size={15} /> My Orders</Link>
                    <Link to="/purchase-requests" className="dropdown-item"><FiClipboard size={15} /> {user?.role === 'farmer' ? 'Incoming Requests' : 'My Purchase Requests'}</Link>
                    <Link to="/negotiations" className="dropdown-item"><FiMessageSquare size={15} /> Active Negotiations</Link>
                    {user?.role === 'buyer' && (
                      <Link to="/my-sellers" className="dropdown-item"><FiUsers size={15} /> My Sellers</Link>
                    )}
                    {user?.role === 'farmer' && (
                      <Link to="/my-customers" className="dropdown-item"><FiUsers size={15} /> My Customers</Link>
                    )}
                    <Link to="/profile" className="dropdown-item"><FiUser size={15} /> Profile</Link>
                    {user?.role === 'driver' && <Link to="/driver" className="dropdown-item"><FiTruck size={15} /> Assigned shipments</Link>}
                    <div className="divider" />
                    <button className="dropdown-item dropdown-logout" onClick={handleLogout}>
                      <FiLogOut size={15} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn-secondary btn-sm">{t('login')}</Link>
              <Link to="/register" className="btn btn-primary btn-sm">{t('getStarted')}</Link>
            </div>
          )}

          {/* Mobile toggle */}
          <button
            className="mobile-menu-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            {menuOpen ? <FiX size={22} /> : <FiMenu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <nav id="mobile-navigation" className="mobile-menu animate-fade" aria-label="Mobile navigation">
          <Link to="/" className="mobile-link">{t('home')}</Link>
          <Link to="/products" className="mobile-link">{t('marketplace')}</Link>
          <Link to="/pools" className="mobile-link">{t('bulkPools')}</Link>
          <Link to="/requirements" className="mobile-link">{t('buyerRequests')}</Link>
          {isAuthenticated && (
            <>
              <Link to="/messages" className="mobile-link">{t('messages')}</Link>
              <Link to="/dashboard" className="mobile-link">{t('dashboard')}</Link>
              <Link to="/orders" className="mobile-link">{t('orders')}</Link>
              <Link to="/purchase-requests" className="mobile-link">{user?.role === 'farmer' ? 'Incoming Requests' : 'My Purchase Requests'}</Link>
              <Link to="/negotiations" className="mobile-link">Active Negotiations</Link>
              {user?.role === 'buyer' && (
                <Link to="/my-sellers" className="mobile-link">My Sellers</Link>
              )}
              {user?.role === 'farmer' && (
                <Link to="/my-customers" className="mobile-link">My Customers</Link>
              )}
              <Link to="/profile" className="mobile-link">{t('profile')}</Link>
              {user?.role === 'driver' && <Link to="/driver" className="mobile-link">Assigned shipments</Link>}
              <button className="mobile-link mobile-logout" onClick={handleLogout}>{t('logout')}</button>
            </>
          )}
          {!isAuthenticated && (
            <div className="mobile-auth">
              <Link to="/login" className="btn btn-secondary btn-full">{t('login')}</Link>
              <Link to="/register" className="btn btn-primary btn-full">{t('getStarted')}</Link>
            </div>
          )}
          {/* Mobile theme toggle */}
          <button className="mobile-link mobile-theme-btn" onClick={toggleTheme}>
            {isDark ? <><FiSun size={15} /> Switch to Light Mode</> : <><FiMoon size={15} /> Switch to Dark Mode</>}
          </button>
        </nav>
      )}
    </header>
  );
};

export default Navbar;
