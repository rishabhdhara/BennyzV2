import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Seo } from '../components/Seo';

export const AuthCallback: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeShopifySignIn } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    completeShopifySignIn(searchParams).then((res) => {
      if (!res.success) {
        setError(res.message || 'Could not complete Shopify sign-in.');
        return;
      }
      navigate(res.redirectTo || '/account', { replace: true });
    });
  }, [searchParams, completeShopifySignIn, navigate]);

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
      <Seo title="Completing Sign In" description="Completing your BENNYZ sign-in via Shopify." />

      {error ? (
        <div className="bg-brand-card border border-brand-burgundy rounded-xl p-6 space-y-4 text-left">
          <div className="flex items-start gap-2.5 text-xs text-brand-ivory">
            <AlertCircle className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-mono uppercase tracking-[0.14em] text-[10px] text-brand-gold">
                Sign-In Failed
              </p>
              <p className="leading-relaxed">{error}</p>
            </div>
          </div>
          <Link to="/login" className="bennyz-btn-primary w-full justify-center">
            Back to Sign In
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-brand-gold">
            Completing Sign In...
          </p>
          <p className="text-xs text-brand-muted">
            Verifying your Google &amp; Shopify account session.
          </p>
        </div>
      )}
    </div>
  );
};
