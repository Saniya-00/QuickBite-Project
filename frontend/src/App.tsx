import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { AudioProvider } from './context/AudioContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { CartDrawer } from './components/common/CartDrawer';
import { WelcomeIntroModal } from './components/intro/WelcomeIntroModal';
import { SideCompanionsDock } from './components/characters/SideCompanionsDock';
import { ApiStatusBanner } from './components/common/ApiStatusBanner';
import { ForbiddenView, ProtectedRoute } from './components/common/ProtectedRoute';

// Pages
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { PaymentResultPage } from './pages/PaymentResultPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { OrderHistoryPage } from './pages/OrderHistoryPage';
import { LoginPage } from './pages/LoginPage';
import { SignUpPage } from './pages/SignUpPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { RestaurantDashboardPage } from './pages/RestaurantDashboardPage';
import { DeliveryPartnerPage } from './pages/DeliveryPartnerPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminApplicationsPage } from './pages/AdminApplicationsPage';
import { RestaurantOnboardingPage } from './pages/RestaurantOnboardingPage';
import { RestaurantActivatePage } from './pages/RestaurantActivatePage';
import { RoleProfilePage } from './pages/RoleProfilePage';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function ProfileRedirect() {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated || !role) {
    return <Navigate to="/login" replace />;
  }
  const map = {
    CUSTOMER: '/customer/profile',
    RESTAURANT: '/restaurant/profile',
    DELIVERY_PARTNER: '/delivery/profile',
    ADMIN: '/admin/profile',
  };
  return <Navigate to={map[role]} replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AudioProvider>
          <CartProvider>
            <div className="flex flex-col min-h-screen bg-[#FAF8F5] text-[#14171B] selection:bg-[#FF5A1F] selection:text-white">
              <ScrollToTop />
              <Navbar />
              <ApiStatusBanner />
              <CartDrawer />
              <WelcomeIntroModal />
              <SideCompanionsDock />

              <div className="flex-1">
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/restaurant/apply" element={<RestaurantOnboardingPage />} />
                  <Route path="/restaurant/application-status" element={<RestaurantOnboardingPage />} />
                  <Route path="/activate-restaurant" element={<RestaurantActivatePage />} />
                  <Route path="/restaurant/:id" element={<RestaurantDetailPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<SignUpPage />} />
                  <Route path="/signup" element={<SignUpPage />} />
                  <Route path="/profile" element={<ProfileRedirect />} />
                  <Route path="/403" element={<ForbiddenView />} />

                  {/* Customer Role Routes */}
                  <Route path="/customer" element={<Navigate to="/customer/dashboard" replace />} />
                  <Route
                    path="/customer/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/restaurants"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <ExplorePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/orders"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <OrderHistoryPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/profile"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <RoleProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/checkout"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CheckoutPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/payment-result"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <PaymentResultPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/track/:orderId"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <OrderTrackingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/orders"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <OrderHistoryPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Delivery Partner Role Routes */}
                  <Route path="/delivery" element={<Navigate to="/delivery/dashboard" replace />} />
                  <Route
                    path="/delivery/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['DELIVERY_PARTNER']}>
                        <DeliveryPartnerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/delivery/assignments"
                    element={
                      <ProtectedRoute allowedRoles={['DELIVERY_PARTNER']}>
                        <DeliveryPartnerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/delivery/history"
                    element={
                      <ProtectedRoute allowedRoles={['DELIVERY_PARTNER']}>
                        <DeliveryPartnerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/delivery/earnings"
                    element={
                      <ProtectedRoute allowedRoles={['DELIVERY_PARTNER']}>
                        <DeliveryPartnerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/delivery/profile"
                    element={
                      <ProtectedRoute allowedRoles={['DELIVERY_PARTNER']}>
                        <RoleProfilePage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Restaurant Role Routes */}
                  <Route path="/dashboard" element={<Navigate to="/restaurant/dashboard" replace />} />
                  <Route path="/restaurant" element={<Navigate to="/restaurant/dashboard" replace />} />
                  <Route
                    path="/restaurant/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['RESTAURANT']}>
                        <RestaurantDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/restaurant/menu"
                    element={
                      <ProtectedRoute allowedRoles={['RESTAURANT']}>
                        <RestaurantDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/restaurant/orders"
                    element={
                      <ProtectedRoute allowedRoles={['RESTAURANT']}>
                        <RestaurantDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/restaurant/analytics"
                    element={
                      <ProtectedRoute allowedRoles={['RESTAURANT']}>
                        <RestaurantDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/restaurant/profile"
                    element={
                      <ProtectedRoute allowedRoles={['RESTAURANT']}>
                        <RoleProfilePage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin Role Routes */}
                  <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                  <Route
                    path="/admin/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/applications"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminApplicationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/applications/:id"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminApplicationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/users"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/restaurants"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/delivery-partners"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/orders"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/transactions"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/reports"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/profile"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <RoleProfilePage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Fallback */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>

              <Footer />
            </div>
          </CartProvider>
        </AudioProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
