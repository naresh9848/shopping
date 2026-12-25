import { Navigate, Route, Routes } from 'react-router-dom';
import StoreLayout from '@/components/layout/StoreLayout';
import AccountLayout from '@/components/layout/AccountLayout';
import AdminLayout from '@/components/layout/AdminLayout';
import DeliveryLayout from '@/components/layout/DeliveryLayout';
import { RequireAuth, RequireRole } from '@/components/common/Guards';
import VisitTracker from '@/components/common/VisitTracker';

// Storefront
import HomePage from '@/pages/HomePage';
import ProductsPage from '@/pages/ProductsPage';
import ProductDetailPage from '@/pages/ProductDetailPage';
import CartPage from '@/pages/CartPage';
import CheckoutPage from '@/pages/CheckoutPage';
import PaymentPage from '@/pages/PaymentPage';
import PaymentResultPage from '@/pages/PaymentResultPage';
import OrderSuccessPage from '@/pages/OrderSuccessPage';
import InfoPage from '@/pages/InfoPage';
import NotFoundPage from '@/pages/NotFoundPage';

// Auth
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage';
import VerifyEmailPage from '@/pages/auth/VerifyEmailPage';

// Account
import ProfilePage from '@/pages/account/ProfilePage';
import OrdersPage from '@/pages/account/OrdersPage';
import OrderDetailPage from '@/pages/account/OrderDetailPage';
import OrderTrackingPage from '@/pages/account/OrderTrackingPage';
import AddressesPage from '@/pages/account/AddressesPage';
import WishlistPage from '@/pages/account/WishlistPage';
import NotificationsPage from '@/pages/account/NotificationsPage';

// Admin
import DashboardPage from '@/pages/admin/DashboardPage';
import AdminAnalyticsPage from '@/pages/admin/AdminAnalyticsPage';
import AdminOrdersPage from '@/pages/admin/AdminOrdersPage';
import AdminOrderDetailPage from '@/pages/admin/AdminOrderDetailPage';
import AdminProductsPage from '@/pages/admin/AdminProductsPage';
import AdminProductFormPage from '@/pages/admin/AdminProductFormPage';
import AdminInventoryPage from '@/pages/admin/AdminInventoryPage';
import AdminCategoriesPage from '@/pages/admin/AdminCategoriesPage';
import AdminBrandsPage from '@/pages/admin/AdminBrandsPage';
import AdminCouponsPage from '@/pages/admin/AdminCouponsPage';
import AdminBannersPage from '@/pages/admin/AdminBannersPage';
import AdminShippingPage from '@/pages/admin/AdminShippingPage';
import AdminCustomersPage from '@/pages/admin/AdminCustomersPage';
import AdminReturnsPage from '@/pages/admin/AdminReturnsPage';
import AdminReviewsPage from '@/pages/admin/AdminReviewsPage';
import AdminReportsPage from '@/pages/admin/AdminReportsPage';
import AdminAuditLogsPage from '@/pages/admin/AdminAuditLogsPage';
import AdminSettingsPage from '@/pages/admin/AdminSettingsPage';

// Delivery
import DeliveryDashboardPage from '@/pages/delivery/DeliveryDashboardPage';

export default function App() {
  return (
    <>
      <VisitTracker />
      <Routes>
      {/* Authentication pages (standalone layout) */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      {/* Storefront */}
      <Route element={<StoreLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/category/:slug" element={<ProductsPage />} />
        <Route path="/search" element={<ProductsPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route
          path="/checkout"
          element={
            <RequireAuth>
              <CheckoutPage />
            </RequireAuth>
          }
        />
        <Route
          path="/payment"
          element={
            <RequireAuth>
              <PaymentPage />
            </RequireAuth>
          }
        />
        <Route
          path="/payment/result"
          element={
            <RequireAuth>
              <PaymentResultPage />
            </RequireAuth>
          }
        />
        <Route
          path="/order-success"
          element={
            <RequireAuth>
              <OrderSuccessPage />
            </RequireAuth>
          }
        />
        <Route path="/wishlist" element={<Navigate to="/account/wishlist" replace />} />
        <Route path="/page/:slug" element={<InfoPage />} />

        {/* Customer account area */}
        <Route
          path="/account"
          element={
            <RequireAuth>
              <AccountLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="/account/profile" replace />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderDetailPage />} />
          <Route path="orders/:id/track" element={<OrderTrackingPage />} />
          <Route path="addresses" element={<AddressesPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Staff admin workspace */}
      <Route
        path="/admin"
        element={
          <RequireRole roles={['ADMIN', 'MANAGER']}>
            <AdminLayout />
          </RequireRole>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="orders/:id" element={<AdminOrderDetailPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="products/new" element={<AdminProductFormPage />} />
        <Route path="products/:id/edit" element={<AdminProductFormPage />} />
        <Route path="inventory" element={<AdminInventoryPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="brands" element={<AdminBrandsPage />} />
        <Route path="coupons" element={<AdminCouponsPage />} />
        <Route path="banners" element={<AdminBannersPage />} />
        <Route path="shipping" element={<AdminShippingPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="returns" element={<AdminReturnsPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="audit" element={<AdminAuditLogsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Delivery partner workspace */}
      <Route
        path="/delivery"
        element={
          <RequireRole roles={['DELIVERY_PARTNER']}>
            <DeliveryLayout />
          </RequireRole>
        }
      >
        <Route index element={<DeliveryDashboardPage />} />
      </Route>

      {/* Top-level fallback for unknown non-storefront paths */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </>
  );
}
