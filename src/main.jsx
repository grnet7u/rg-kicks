import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { AuthProvider } from './features/auth/AuthProvider.jsx';
import AdminLayout from './features/admin/AdminLayout.jsx';
import RequireAuth from './features/auth/RequireAuth.jsx';
import { CartProvider } from './features/cart/CartProvider.jsx';
import { WishlistProvider } from './features/wishlist/WishlistProvider.jsx';
import { PreferencesProvider } from './lib/preferences.jsx';
import AccountPage from './pages/AccountPage.jsx';
import AdminCustomersPage from './pages/AdminCustomersPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AdminInventoryPage from './pages/AdminInventoryPage.jsx';
import AdminOrdersPage from './pages/AdminOrdersPage.jsx';
import AdminProductEditPage from './pages/AdminProductEditPage.jsx';
import AdminProductsPage from './pages/AdminProductsPage.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import OrderPage from './pages/OrderPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import SignInPage from './pages/SignInPage.jsx';
import SignUpPage from './pages/SignUpPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PreferencesProvider>
      <AuthProvider>
        <CartProvider>
        <WishlistProvider>
          <BrowserRouter>
            <ToastProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/product/:slug" element={<ProductPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/sign-in" element={<SignInPage />} />
                <Route path="/sign-up" element={<SignUpPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route element={<RequireAuth />}>
                  <Route path="/account" element={<AccountPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/orders" element={<OrdersPage />} />
                  <Route path="/orders/:id" element={<OrderPage />} />
                </Route>
                <Route element={<RequireAuth admin />}>
                  <Route element={<AdminLayout />}>
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="/admin/products" element={<AdminProductsPage />} />
                    <Route path="/admin/products/new" element={<AdminProductEditPage />} />
                    <Route path="/admin/products/:id" element={<AdminProductEditPage />} />
                    <Route path="/admin/orders" element={<AdminOrdersPage />} />
                    <Route path="/admin/customers" element={<AdminCustomersPage />} />
                    <Route path="/admin/inventory" element={<AdminInventoryPage />} />
                  </Route>
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
            </ToastProvider>
          </BrowserRouter>
        </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </PreferencesProvider>
  </StrictMode>,
);
