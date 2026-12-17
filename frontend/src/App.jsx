import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import Navbar from './components/Navbar/Navbar';
import AccessibilityControls from './components/AccessibilityControls/AccessibilityControls';
import ProtectedRoute from './components/ProtectedRoute';

const Home = lazy(() => import('./pages/Home/Home'));
const Login = lazy(() => import('./pages/Auth/Login'));
const ForgotPassword = lazy(() => import('./pages/Auth/ForgotPassword'));
const Register = lazy(() => import('./pages/Auth/Register'));
const Products = lazy(() => import('./pages/Products/Products'));
const ProductDetail = lazy(() => import('./pages/ProductDetail/ProductDetail'));
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const Orders = lazy(() => import('./pages/Orders/Orders'));
const Cart = lazy(() => import('./pages/Cart/Cart'));
const Messages = lazy(() => import('./pages/Messages/Messages'));
const AddProduct = lazy(() => import('./pages/AddProduct/AddProduct'));
const FarmerProfile = lazy(() => import('./pages/FarmerProfile/FarmerProfile'));
const Profile = lazy(() => import('./pages/Profile/Profile'));
const MySellers = lazy(() => import('./pages/MySellers/MySellers'));
const MyCustomers = lazy(() => import('./pages/MyCustomers/MyCustomers'));
const Pools = lazy(() => import('./pages/Pools/Pools'));
const PoolDetail = lazy(() => import('./pages/Pools/PoolDetail'));
const CreatePool = lazy(() => import('./pages/Pools/CreatePool'));
const Requirements = lazy(() => import('./pages/Requirements/Requirements'));
const RequirementDetail = lazy(() => import('./pages/Requirements/RequirementDetail'));
const NegotiationDetail = lazy(() => import('./pages/Negotiations/NegotiationDetail'));
const Negotiations = lazy(() => import('./pages/Negotiations/Negotiations'));
const Admin = lazy(() => import('./pages/Admin/Admin'));
const DriverShipments = lazy(() => import('./pages/Driver/DriverShipments'));
const Notifications = lazy(() => import('./pages/Notifications/Notifications'));
const PurchaseRequests = lazy(() => import('./pages/PurchaseRequests/PurchaseRequests'));

const PageLoading = () => (
  <main className="page-wrapper route-loading" aria-live="polite" aria-busy="true">
    <div className="spinner" role="status" aria-label="Loading page" />
    <span>Loading page…</span>
  </main>
);

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <LanguageProvider>
        <AccessibilityProvider>
        <AuthProvider>
          <CartProvider>
          <Navbar />
          <AccessibilityControls />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                fontSize: '0.88rem',
              },
              success: { iconTheme: { primary: '#22C55E', secondary: 'var(--bg-card)' } },
              error: { iconTheme: { primary: '#ef4444', secondary: 'var(--bg-card)' } },
            }}
          />
          <Suspense fallback={<PageLoading />}>
          <Routes>
            {/* Public */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/register" element={<Register />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/pools" element={<Pools />} />
            <Route path="/pools/:id" element={<PoolDetail />} />
            <Route path="/requirements" element={<Requirements />} />
            <Route path="/requirements/:id" element={<RequirementDetail />} />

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
            <Route path="/purchase-requests" element={<ProtectedRoute><PurchaseRequests /></ProtectedRoute>} />
            <Route path="/purchase-requests/:id" element={<ProtectedRoute><PurchaseRequests /></ProtectedRoute>} />
            <Route path="/messages" element={
              <ProtectedRoute><Messages /></ProtectedRoute>
            } />
            <Route path="/messages/:userId" element={
              <ProtectedRoute><Messages /></ProtectedRoute>
            } />
            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
            <Route path="/negotiations/:id" element={
              <ProtectedRoute><NegotiationDetail /></ProtectedRoute>
            } />
            <Route path="/negotiations" element={<ProtectedRoute><Negotiations /></ProtectedRoute>} />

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
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><Admin /></ProtectedRoute>} />
            <Route path="/driver" element={<ProtectedRoute roles={['driver']}><DriverShipments /></ProtectedRoute>} />

            {/* 404 */}
            <Route path="*" element={
              <div className="page-wrapper empty-state">
                <div className="empty-state-icon" aria-hidden="true">🌾</div>
                <h3>Page not found</h3>
                <Link to="/" className="btn btn-primary">Go Home</Link>
              </div>
            } />
          </Routes>
          </Suspense>
          </CartProvider>
        </AuthProvider>
        </AccessibilityProvider>
        </LanguageProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
