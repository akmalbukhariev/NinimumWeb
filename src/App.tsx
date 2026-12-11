import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav, Footer, Header } from './components/Header';
import { ToastProvider, useToast } from './components/ui';
import { LangProvider, useT } from './i18n';
import { SessionProvider, useSession } from './state/session';
import { ForgotPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CatalogPage, HomePage } from './pages/Home';
import { AllProductsPage, CategoryPage, SearchPage } from './pages/Listing';
import { OrdersPage } from './pages/OrdersPage';
import { PaymentPage } from './pages/PaymentPage';
import { ProductPage } from './pages/ProductPage';
import { FavoritesPage, ProfilePage } from './pages/ProfilePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

/** Tells the customer once when the server ended the session (expired, blocked, deleted). */
function SessionNotice() {
  const { notice, clearNotice } = useSession();
  const { t } = useT();
  const toast = useToast();
  useEffect(() => { if (notice) { toast(notice === 'signedOutMsg' ? t('signedOutMsg') : notice); clearNotice(); } }, [notice, clearNotice, toast, t]);
  return null;
}

function NotFound() {
  const { t } = useT();
  return <div className="container empty"><h3>{t('notFound')}</h3><Link className="btn" to="/">{t('home')}</Link></div>;
}

export default function App() {
  return (
    <LangProvider>
      <SessionProvider>
        {/* The router wraps the toast box: the "added to cart" toast has a link, and a link outside the router crashed the page (white screen). */}
        <BrowserRouter>
          <ToastProvider>
            <ScrollToTop />
            <SessionNotice />
            <Header />
            <main>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/catalog" element={<CatalogPage />} />
                <Route path="/all" element={<AllProductsPage />} />
                <Route path="/category/:id" element={<CategoryPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/product/:id" element={<ProductPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/payment/:kind/:id" element={<PaymentPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/favorites" element={<FavoritesPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot" element={<ForgotPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
            <BottomNav />
          </ToastProvider>
        </BrowserRouter>
      </SessionProvider>
    </LangProvider>
  );
}
