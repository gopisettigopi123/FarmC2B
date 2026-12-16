import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home/Home';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import Products from './pages/Products/Products';
import ProductDetail from './pages/ProductDetail/ProductDetail';
import Dashboard from './pages/Dashboard/Dashboard';
import Orders from './pages/Orders/Orders';
import Cart from './pages/Cart/Cart';
import Messages from './pages/Messages/Messages';
import AddProduct from './pages/AddProduct/AddProduct';
import FarmerProfile from './pages/FarmerProfile/FarmerProfile';
import Profile from './pages/Profile/Profile';
import MySellers from './pages/MySellers/MySellers';
import MyCustomers from './pages/MyCustomers/MyCustomers';
import Pools from './pages/Pools/Pools';
import PoolDetail from './pages/Pools/PoolDetail';
import CreatePool from './pages/Pools/CreatePool';

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
          <Navbar />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#111a14',
                color: '#f0fdf4',
                border: '1px solid #1f2d22',
                borderRadius: '12px',
                fontSize: '0.88rem',
              },
              success: { iconTheme: { primary: '#22c55e', secondary: '#111a14' } },
              error: { iconTheme: { primary: '#ef4444', secondary: '#111a14' } },
            }}
          />
          <Routes>
            {/* Public */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/pools" element={<Pools />} />
            <Route path="/pools/:id" element={<PoolDetail />} />

            {/* Protected - any auth user */}
            <Route path="/dashboard" element={
              <ProtectedRoute><Dashboard /></ProtectedRoute>
            } />
            <Route path="/orders" element={
              <ProtectedRoute><Orders /></ProtectedRoute>
            } />
            <Route path="/orders/:id" element={
              <ProtectedRoute><Orders /></ProtectedRoute>
            } />
            <Route path="/messages" element={
              <ProtectedRoute><Messages /></ProtectedRoute>
            } />
            <Route path="/messages/:userId" element={
              <ProtectedRoute><Messages /></ProtectedRoute>
            } />

            {/* Buyer only */}
            <Route path="/cart" element={
              <ProtectedRoute roles={['buyer']}><Cart /></ProtectedRoute>
            } />
            <Route path="/my-sellers" element={
              <ProtectedRoute roles={['buyer']}><MySellers /></ProtectedRoute>
            } />

            {/* Farmer-only */}
            <Route path="/products/add" element={
              <ProtectedRoute roles={['farmer']}><AddProduct /></ProtectedRoute>
            } />
            <Route path="/products/edit/:id" element={
              <ProtectedRoute roles={['farmer']}><AddProduct /></ProtectedRoute>
            } />
            <Route path="/pools/create" element={
              <ProtectedRoute roles={['farmer']}><CreatePool /></ProtectedRoute>
            } />
            <Route path="/my-customers" element={
              <ProtectedRoute roles={['farmer']}><MyCustomers /></ProtectedRoute>
            } />

            {/* Public profiles */}
            <Route path="/farmer/:id" element={<FarmerProfile />} />

            {/* Profile/Settings */}
            <Route path="/profile" element={
              <ProtectedRoute><Profile /></ProtectedRoute>
            } />

            {/* 404 */}
            <Route path="*" element={
              <div className="page-wrapper empty-state">
                <div className="empty-state-icon">🌾</div>
                <h3>Page not found</h3>
                <a href="/" className="btn btn-primary">Go Home</a>
              </div>
            } />
          </Routes>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
