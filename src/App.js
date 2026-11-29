import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './components/Login';
import ResetPassword from './components/ResetPassword';
import PageLoader from './components/PageLoader';
import ScrollToTop from './components/common/ScrollToTop';
import SEOManager from './components/common/SEOManager';
import AuthCallback from './components/AuthCallback';
import AutoUpdateNotification from './components/common/AutoUpdateNotification';

// Route-level code splitting for non-landing pages (reduces initial JS payload by ~70%)
const Menu = lazy(() => import('./components/Menu'));
const Cart = lazy(() => import('./components/Cart'));
const OrderStatus = lazy(() => import('./components/OrderStatus'));
const OrderHistoryPage = lazy(() => import('./components/OrderHistoryPage'));
const CustomerProfilePage = lazy(() => import('./components/CustomerProfilePage'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const SuperAdminDashboard = lazy(() => import('./components/SuperAdminDashboard'));
const TenantRegister = lazy(() => import('./components/TenantRegister'));

const ALL_STAFF_ROLES = ['admin', 'manager', 'cashier', 'chef', 'waiter', 'staff', 'kitchen', 'custom', 'super_admin'];

// Helper to detect if app is running in Electron Desktop App
export const isDesktopApp = () => {
  return (
    (typeof window !== 'undefined' && Boolean(window.electronAPI?.isElectron)) ||
    (typeof navigator !== 'undefined' && navigator.userAgent.toLowerCase().includes('electron'))
  );
};

// Subdomain Route Guard (Main app lives directly on billing.dineviq.com)
const SubdomainGuard = () => {
  return null;
};

// Clean external redirect to dedicated landing site (dineviq.com)
const ExternalLandingRedirect = ({ path = '' }) => {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.location.replace(`https://dineviq.com${path}`);
    }
  }, [path]);
  return <PageLoader duration={200} />;
};

// Protected Route Wrapper
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('token') || localStorage.getItem('serviq_auth_token'));

  // If verifying auth with no existing token, show initial loader
  if (loading && !hasToken) {
    return <PageLoader duration={400} />;
  }

  if (!loading && !user) {
    return <Navigate to="/login" replace />;
  }

  const effectiveRoles = allowedRoles || ALL_STAFF_ROLES;
  const userRole = (user?.role || 'staff').toLowerCase();

  if (!loading && user && !effectiveRoles.includes(userRole) && userRole !== 'super_admin') {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Home Route: Main app starts directly at Login screen (or Dashboard if already logged in)
const HomeRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader duration={400} />;
  }

  if (user) {
    return <Navigate to={user.role === 'super_admin' ? '/super-admin' : '/admin/dashboard'} replace />;
  }

  return <Login />;
};

// Public Only Route: Prevents logged-in users from seeing the login screen on back / re-open
const PublicOnlyRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader duration={400} />;
  }

  if (user) {
    const dest = user.role === 'super_admin' ? '/super-admin' : '/admin/dashboard';
    return <Navigate to={dest} replace />;
  }

  return children;
};

// Dedicated Login Route
const LoginRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader duration={400} />;
  }

  if (user) {
    const dest = user.role === 'super_admin' ? '/super-admin' : '/admin/dashboard';
    return <Navigate to={dest} replace />;
  }

  return <Login />;
};

function AppRoutes() {
  return (
    <Suspense fallback={null}>
      <Routes>
        {/* Root Route: Main billing app lands directly on Login screen (or dashboard if logged in) */}
        <Route path="/" element={<HomeRoute />} />

        {/* Cross-Domain Auth Token Handoff Callback */}
        <Route path="/auth-callback" element={<AuthCallback />} />

        {/* Customer Ordering Routes */}
        <Route path="/menu" element={<Menu />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/history" element={<OrderHistoryPage />} />
        <Route path="/profile" element={<CustomerProfilePage />} />
        <Route path="/order/status/:id" element={<OrderStatus />} />

        {/* Auth Routes */}
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/admin/login" element={<Navigate to="/login" replace />} />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <TenantRegister />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register-business"
          element={
            <PublicOnlyRoute>
              <TenantRegister />
            </PublicOnlyRoute>
          }
        />

        {/* Marketing / Landing routes redirect cleanly to separated landing repo (dineviq.com) */}
        <Route path="/pricing" element={<ExternalLandingRedirect path="/pricing" />} />
        <Route path="/products" element={<ExternalLandingRedirect path="/products" />} />
        <Route path="/solutions" element={<ExternalLandingRedirect path="/solutions" />} />
        <Route path="/demo" element={<ExternalLandingRedirect path="/demo" />} />
        <Route path="/book-demo" element={<ExternalLandingRedirect path="/demo" />} />
        <Route path="/whatsapp" element={<ExternalLandingRedirect path="/whatsapp" />} />
        <Route path="/features/*" element={<ExternalLandingRedirect path="/" />} />
        <Route path="/about" element={<ExternalLandingRedirect path="/about" />} />
        <Route path="/careers" element={<ExternalLandingRedirect path="/careers" />} />
        <Route path="/press-kit" element={<ExternalLandingRedirect path="/press-kit" />} />
        <Route path="/contact" element={<ExternalLandingRedirect path="/contact" />} />
        <Route path="/privacy-policy" element={<ExternalLandingRedirect path="/privacy-policy" />} />
        <Route path="/privacy" element={<ExternalLandingRedirect path="/privacy-policy" />} />
        <Route path="/terms-of-service" element={<ExternalLandingRedirect path="/terms-of-service" />} />
        <Route path="/terms" element={<ExternalLandingRedirect path="/terms-of-service" />} />

        {/* Protected Admin Routes with Real Dynamic URLs (/admin/dashboard, /admin/pos, /admin/kds, /admin/menu, etc.) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={ALL_STAFF_ROLES}>
              <Navigate to="/admin/dashboard" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/:tab"
          element={
            <ProtectedRoute allowedRoles={ALL_STAFF_ROLES}>
              <AdminPanel />
            </ProtectedRoute>
          }
        />

        {/* Super Admin Protected Route */}
        <Route
          path="/super-admin"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <SuperAdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Catch-all route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <SubdomainGuard />
          <SEOManager />
          <ScrollToTop />
          <AppRoutes />
          {/* <PWAOpenChooserModal /> */}
          <AutoUpdateNotification />
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
