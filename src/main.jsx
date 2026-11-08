import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import { AuthProvider } from './features/auth/AuthProvider.jsx';
import RequireAuth from './features/auth/RequireAuth.jsx';
import { PreferencesProvider } from './lib/preferences.jsx';
import AccountPage from './pages/AccountPage.jsx';
import AdminProductEditPage from './pages/AdminProductEditPage.jsx';
import AdminProductsPage from './pages/AdminProductsPage.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import SignInPage from './pages/SignInPage.jsx';
import SignUpPage from './pages/SignUpPage.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/product/:slug" element={<ProductPage />} />
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/sign-up" element={<SignUpPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route element={<RequireAuth />}>
                <Route path="/account" element={<AccountPage />} />
              </Route>
              <Route element={<RequireAuth admin />}>
                <Route path="/admin" element={<Navigate to="/admin/products" replace />} />
                <Route path="/admin/products" element={<AdminProductsPage />} />
                <Route path="/admin/products/new" element={<AdminProductEditPage />} />
                <Route path="/admin/products/:id" element={<AdminProductEditPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  </StrictMode>,
);
