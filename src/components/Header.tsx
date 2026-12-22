import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Search, User, Menu, X, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { BennyzLogo } from './BennyzLogo';
import { BRAND_CONFIG } from '../data/siteConfig';

interface HeaderProps {
  onOpenSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSearch }) => {
  const { totalItemsCount, setIsCartDrawerOpen } = useCart();
  const { user, profile } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  const firstName = (profile?.full_name || (user?.user_metadata?.full_name as string) || '').split(' ')[0];
  const accountLink = user ? '/account' : '/login';
  const accountLabel = user ? firstName || 'Account' : 'Sign In';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMobileMenuOpen]);

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Shop', path: '/shop' },
    { label: 'Collections', path: '/collections' },
    { label: 'Game', path: '/game' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const isLinkActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <>
      <header
        className={`no-print sticky top-0 z-40 transition-all duration-300 backdrop-blur-md border-b ${
          isScrolled
            ? 'bg-brand-bg/95 border-brand-gold/35 py-3 shadow-lg shadow-black/35'
            : 'bg-brand-bg/80 border-brand-gold/20 py-3.5 sm:py-4'
        }`}
      >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          {/* Left: Script Wordmark (+ Mobile Menu trigger) */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-brand-ivory hover:text-brand-gold transition-colors"
              aria-label="Open navigation menu"
              aria-expanded={isMobileMenuOpen}
            >
              <Menu className="w-5 h-5 stroke-[1.5]" />
            </button>

            <Link to="/" className="inline-flex items-center group py-0.5" aria-label="BENNYZ Home">
              <BennyzLogo
                variant="ivory"
                size="sm"
                className="transition-opacity group-hover:opacity-85"
              />
            </Link>
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-7 xl:gap-9" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                to={link.path}
                className={`nav-link whitespace-nowrap ${
                  isLinkActive(link.path)
                    ? 'text-brand-gold active'
                    : 'text-brand-ivory/85 hover:text-brand-gold'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right: Search, Account, Bag */}
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onOpenSearch}
              className="p-1.5 text-brand-ivory/85 hover:text-brand-gold transition-colors"
              aria-label="Search tees"
            >
              <Search className="w-4 h-4 stroke-[1.6]" />
            </button>

            <Link
              to={accountLink}
              className="inline-flex items-center gap-1.5 p-1.5 text-[11px] uppercase tracking-[0.14em] text-brand-ivory/85 hover:text-brand-gold transition-colors whitespace-nowrap"
              aria-label={accountLabel}
              title={accountLabel}
            >
              <span className="relative">
                <User className="w-4 h-4 stroke-[1.6]" />
                {user && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-brand-gold" />
                )}
              </span>
              <span className="hidden xl:inline">{accountLabel}</span>
            </Link>

            <span className="h-4 w-px bg-brand-gold/25 hidden sm:block" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 p-1.5 text-brand-ivory hover:text-brand-gold transition-colors whitespace-nowrap"
              aria-label={`Shopping bag with ${totalItemsCount} items`}
            >
              <ShoppingBag className="w-4 h-4 stroke-[1.6] shrink-0" />
              <span className="text-xs font-mono font-medium">{totalItemsCount}</span>
            </button>
          </div>
        </div>
      </div>
      </header>

      {/* Mobile Navigation Drawer rendered outside <header> so backdrop-blur does not trap position:fixed */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile menu">
          <div
            className="fixed inset-0 bg-black/75 transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <div className="fixed inset-y-0 left-0 max-w-xs w-full bg-brand-bg shadow-2xl z-50 p-6 flex flex-col justify-between overflow-y-auto border-r border-brand-gold/30">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-brand-border">
                <BennyzLogo variant="ivory" size="sm" />
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 text-brand-muted hover:text-brand-gold"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5 stroke-[1.5]" />
                </button>
              </div>

              <nav className="py-5 space-y-0.5" aria-label="Mobile navigation">
                {navLinks.map((link) => (
                  <Link
                    key={link.label}
                    to={link.path}
                    className="flex items-center justify-between py-3 border-b border-brand-border/60 text-xs uppercase tracking-[0.16em] font-medium text-brand-ivory hover:text-brand-gold transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-brand-gold" />
                  </Link>
                ))}
              </nav>

              <div className="pt-4 space-y-2.5">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
                  Collections
                </span>
                <div className="space-y-1.5 text-xs text-brand-ivory">
                  <Link to="/shop?collection=PREMIUM" className="block py-1 hover:text-brand-gold">
                    Premium
                  </Link>
                  <Link to="/shop?collection=SOFT" className="block py-1 hover:text-brand-gold">
                    Soft
                  </Link>
                  <Link to="/shop?collection=VINTAGE" className="block py-1 hover:text-brand-gold">
                    Vintage
                  </Link>
                  <Link to="/shop?collection=OLD+SCHOOL" className="block py-1 hover:text-brand-gold">
                    Old School
                  </Link>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-brand-border space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenSearch();
                  }}
                  className="flex-1 flex items-center justify-between py-2.5 px-3 bg-brand-card border border-brand-gold/30 text-xs uppercase tracking-[0.14em] text-brand-ivory rounded"
                >
                  <span>Search</span>
                  <Search className="w-4 h-4 stroke-[1.5]" />
                </button>
                <Link
                  to={accountLink}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex-1 flex items-center justify-between py-2.5 px-3 bg-brand-card border border-brand-gold/30 text-xs uppercase tracking-[0.14em] text-brand-ivory rounded"
                >
                  <span>{accountLabel}</span>
                  <User className="w-4 h-4 stroke-[1.5]" />
                </Link>
              </div>

              <div className="text-[11px] text-brand-muted space-y-1">
                <p className="font-medium text-brand-gold tracking-[0.14em] uppercase">{BRAND_CONFIG.tagline}</p>
                <p>{BRAND_CONFIG.city}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
