import React, { Suspense, lazy, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { CommerceProvider } from './context/CommerceContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { QuickSearchModal } from './components/QuickSearchModal';
import { ToastNotification } from './components/ToastNotification';
import { ScrollToTop } from './components/ScrollToTop';

// Route-level code splitting to keep initial bundle lean
const Home = lazy(() => import('./pages/Home').then((m) => ({ default: m.Home })));
const Shop = lazy(() => import('./pages/Shop').then((m) => ({ default: m.Shop })));
const Collections = lazy(() => import('./pages/Collections').then((m) => ({ default: m.Collections })));
const ProductDetails = lazy(() => import('./pages/ProductDetails').then((m) => ({ default: m.ProductDetails })));
const Lookbook = lazy(() => import('./pages/Lookbook').then((m) => ({ default: m.Lookbook })));
const Game = lazy(() => import('./pages/Game').then((m) => ({ default: m.Game })));
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })));
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })));
const Faq = lazy(() => import('./pages/Faq').then((m) => ({ default: m.Faq })));
const ShippingPolicy = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.ShippingPolicy })));
const ReturnsPolicy = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.ReturnsPolicy })));
const PrivacyPolicy = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.PrivacyPolicy })));
const TermsAndConditions = lazy(() => import('./pages/TermsAndConditions').then((m) => ({ default: m.TermsAndConditions })));
const Cart = lazy(() => import('./pages/Cart').then((m) => ({ default: m.Cart })));
const Checkout = lazy(() => import('./pages/Checkout').then((m) => ({ default: m.Checkout })));
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('./pages/Register').then((m) => ({ default: m.Register })));
const AuthCallback = lazy(() => import('./pages/AuthCallback').then((m) => ({ default: m.AuthCallback })));
const Account = lazy(() => import('./pages/Account').then((m) => ({ default: m.Account })));
const TrackOrder = lazy(() => import('./pages/TrackOrder').then((m) => ({ default: m.TrackOrder })));
const Invoice = lazy(() => import('./pages/Invoice').then((m) => ({ default: m.Invoice })));
const AdminOrders = lazy(() => import('./pages/AdminOrders').then((m) => ({ default: m.AdminOrders })));
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })));

const RouteFallback: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 py-24 text-center text-xs font-mono uppercase tracking-[0.2em] text-brand-gold">
    Loading BENNYZ...
  </div>
);

export const App: React.FC = () => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <AuthProvider>
      <CommerceProvider>
        <CartProvider>
          <Router>
          <ScrollToTop />
          <div className="min-h-screen flex flex-col bg-brand-bg text-brand-ivory selection:bg-brand-gold selection:text-brand-bg">
            <Header onOpenSearch={() => setIsSearchOpen(true)} />

            <main className="flex-1">
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/collections" element={<Collections />} />
                  <Route path="/product/:slug" element={<ProductDetails />} />
                  <Route path="/lookbook" element={<Lookbook />} />
                  <Route path="/game" element={<Game />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/story" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/faq" element={<Faq />} />
                  <Route path="/shipping-policy" element={<ShippingPolicy />} />
                  <Route path="/returns-and-refunds" element={<ReturnsPolicy />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/auth/callback" element={<AuthCallback />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/track-order" element={<TrackOrder />} />
                  <Route path="/invoice/:orderNumber" element={<Invoice />} />
                  <Route path="/admin" element={<AdminOrders />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </main>

            <CartDrawer />
            <QuickSearchModal
              isOpen={isSearchOpen}
              onClose={() => setIsSearchOpen(false)}
            />
            <ToastNotification />

            <Footer />
          </div>
        </Router>
        </CartProvider>
      </CommerceProvider>
    </AuthProvider>
  );
};

export default App;
