import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BennyzLogo } from '../components/BennyzLogo';
import { GoogleAuthButton, SupabaseConfigNotice } from '../components/AuthShared';
import { sanitizeRedirectPath } from '../utils/formatters';
import { Seo } from '../components/Seo';

export const Login: React.FC = () => {
  const { user, authProvider, isAuthConfigured, signIn, signInWithGoogle, sendPasswordReset } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = sanitizeRedirectPath(searchParams.get('redirect'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    const oauthErr = searchParams.get('error_description');
    if (oauthErr) setError(oauthErr);
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      navigate(redirectPath, { replace: true });
    }
  }, [user, navigate, redirectPath]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);

    const res = await signIn(email, password);
    setSubmitting(false);

    if (!res.success) {
      setError(res.message || 'Could not sign in.');
      return;
    }

    navigate(redirectPath, { replace: true });
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);

    const res = await sendPasswordReset(email);
    setSubmitting(false);

    if (!res.success) {
      setError(res.message || 'Could not send reset email.');
      return;
    }

    setInfoMessage(res.message || 'Check your email for the password reset link.');
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    const res = await signInWithGoogle(redirectPath);
    if (!res.success) {
      setError(res.message || 'Could not initiate Google sign-in.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-6">
      <Seo title="Sign In" description="Sign in to your BENNYZ account to view order history and saved addresses." />

      <div className="space-y-3 text-center">
        <div className="flex justify-center">
          <BennyzLogo variant="ivory" size="md" />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory">
          {mode === 'login' ? 'Sign In' : 'Reset Password'}
        </h1>
        <p className="text-xs text-brand-muted">
          {mode === 'login'
            ? 'Access your saved shipping details and BENNYZ order history.'
            : 'Enter your registered email to receive a password reset link.'}
        </p>
      </div>

      {!isAuthConfigured && <SupabaseConfigNotice actionLabel="live sign-in" />}

      {error && (
        <div className="bg-brand-burgundy/45 border border-brand-burgundy rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-brand-ivory">
          <AlertCircle className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {infoMessage && (
        <div className="bg-brand-card border border-brand-gold/40 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-brand-ivory">
          <CheckCircle2 className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
          <span>{infoMessage}</span>
        </div>
      )}

      <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-5">
        {authProvider === 'shopify' ? (
          <div className="space-y-4">
            <GoogleAuthButton onClick={handleGoogleSignIn} />

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-brand-border" />
              <span className="px-3 text-[10px] font-mono uppercase text-brand-muted">or</span>
              <div className="flex-grow border-t border-brand-border" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full bennyz-btn-primary py-3.5"
            >
              <span>Sign In with Email Code (Shopify)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3.5 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError(null);
                        setInfoMessage(null);
                      }}
                      className="text-[11px] text-brand-gold hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3.5 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isAuthConfigured}
                  className="w-full bennyz-btn-primary py-3.5 disabled:opacity-50"
                >
                  <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3.5 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isAuthConfigured}
                  className="w-full bennyz-btn-primary py-3.5 disabled:opacity-50"
                >
                  {submitting ? 'Sending Link...' : 'Send Reset Link'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className="w-full text-xs text-brand-muted hover:text-brand-gold underline"
                >
                  Back to Sign In
                </button>
              </form>
            )}

            {mode === 'login' && (
              <>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-brand-border" />
                  <span className="px-3 text-[10px] font-mono uppercase text-brand-muted">or</span>
                  <div className="flex-grow border-t border-brand-border" />
                </div>

                <GoogleAuthButton disabled={!isAuthConfigured} onClick={handleGoogleSignIn} />
              </>
            )}
          </>
        )}
      </div>

      <div className="text-center text-xs text-brand-muted space-y-2">
        <p>
          New to BENNYZ?{' '}
          <Link
            to={`/register${redirectPath !== '/account' ? `?redirect=${encodeURIComponent(redirectPath)}` : ''}`}
            className="text-brand-gold font-semibold underline underline-offset-4 hover:text-brand-ivory"
          >
            Create an account
          </Link>
        </p>
        <p>
          <Link to="/checkout" className="text-[11px] hover:text-brand-gold underline">
            Continue as guest to checkout
          </Link>
        </p>
      </div>
    </div>
  );
};
