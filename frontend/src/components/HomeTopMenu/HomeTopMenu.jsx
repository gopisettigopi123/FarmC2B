// src/components/HomeTopMenu/HomeTopMenu.jsx
import { Link } from 'react-router-dom';
import { FiHome, FiShoppingBag, FiShoppingCart, FiMessageSquare, FiUsers } from 'react-icons/fi';
import './HomeTopMenu.css';

import { useAuth } from '../../context/AuthContext';

const HomeTopMenu = () => {
  const { user } = useAuth();
  
  return (
    <nav className="home-top-menu">
      <Link to="/" className="menu-item" title="Home">
        <FiHome size={20} />
      </Link>
      <Link to="/products" className="menu-item" title="Products">
        <FiShoppingBag size={20} />
      </Link>
      {user?.role === 'buyer' && (
        <>
          <Link to="/my-sellers" className="menu-item" title="Saved Sellers">
            <FiUsers size={20} />
          </Link>
          <Link to="/cart" className="menu-item" title="Cart">
            <FiShoppingCart size={20} />
          </Link>
        </>
      )}
      {user && (
        <Link to="/messages" className="menu-item" title="Messages">
          <FiMessageSquare size={20} />
        </Link>
      )}
    </nav>
  );
};

export default HomeTopMenu;
