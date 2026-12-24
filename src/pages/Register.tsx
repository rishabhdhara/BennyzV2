import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BennyzLogo } from '../components/BennyzLogo';
import { GoogleAuthButton, SupabaseConfigNotice } from '../components/AuthShared';
import { sanitizeRedirectPath } from '../utils/formatters';
import { Seo } from '../components/Seo';

export const Register: React.FC = () => {
  const { user, authProvider, isAuthConfigured, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = sanitizeRedirectPath(searchParams.get('redirect'));

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      navigate(redirectPath, { replace: true });
    }
  }, [user, navigate, redirectPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (phone && phone.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number or leave it blank.');
      return;
    }

    setSubmitting(true);
    const res = await signUp({ fullName, email, password, phone });
    setSubmitting(false);

    if (!res.success) {
      setError(res.message || 'Could not create account.');
      return;
    }

    if (res.needsEmailConfirmation) {
      setSuccessMessage(
        res.message || 'Account created. Check your email to verify your address before signing in.'
      );
      return;
    }

    navigate(redirectPath, { replace: true });
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    const res = await signInWithGoogle(redirectPath);
    if (!res.success) {
      setError(res.message || 'Could not initiate Google sign-up.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
      <Seo title="Create Account" description="Create a BENNYZ account to save your delivery details and track orders." />

      <div className="space-y-3 text-center">
        <div className="flex justify-center">
          <BennyzLogo variant="ivory" size="md" />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory">
          Create Account
        </h1>
        <p className="text-xs text-brand-muted">
          Save your delivery details and track your BENNYZ orders.
        </p>
      </div>

      {!isAuthConfigured && <SupabaseConfigNotice actionLabel="account registration" />}

      {error && (
        <div className="bg-brand-burgundy/45 border border-brand-burgundy rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-brand-ivory">
          <AlertCircle className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMessage ? (
        <div className="bg-brand-card border border-brand-gold/35 rounded-xl p-6 sm:p-8 text-center space-y-4">
          <CheckCircle2 className="w-9 h-9 text-brand-gold mx-auto" />
          <h2 className="font-display text-xl font-semibold text-brand-ivory">
            Verify Your Email
          </h2>
          <p className="text-xs text-brand-muted leading-relaxed">{successMessage}</p>
          <Link to="/login" className="bennyz-btn-primary">
            <span>Go to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : authProvider === 'shopify' ? (
        <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-4">
          <GoogleAuthButton onClick={handleGoogleSignUp} />
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-brand-border" />
            <span className="px-3 text-[10px] font-mono uppercase text-brand-muted">or</span>
            <div className="flex-grow border-t border-brand-border" />
          </div>
          <button
            type="button"
            onClick={handleGoogleSignUp}
            className="w-full bennyz-btn-primary py-3.5"
          >
            <span>Continue with Email Code (Shopify)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3.5 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                Email Address *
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
              <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                Mobile Number (Optional)
              </label>
              <div className="flex">
                <span className="inline-flex items-center px-3 text-xs bg-brand-bg-2 border border-r-0 border-brand-gold/30 rounded-l text-brand-gold font-mono">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit number"
                  className="w-full bg-brand-bg border border-brand-gold/30 rounded-r px-3.5 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3.5 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                Confirm Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3.5 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !isAuthConfigured}
              className="w-full bennyz-btn-primary py-3.5 disabled:opacity-50"
            >
              <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-brand-border" />
            <span className="px-3 text-[10px] font-mono uppercase text-brand-muted">or</span>
            <div className="flex-grow border-t border-brand-border" />
          </div>

          <GoogleAuthButton disabled={!isAuthConfigured} onClick={handleGoogleSignUp} />
        </div>
      )}

      <p className="text-center text-xs text-brand-muted">
        Already have an account?{' '}
        <Link
          to={`/login${redirectPath !== '/account' ? `?redirect=${encodeURIComponent(redirectPath)}` : ''}`}
          className="text-brand-gold font-semibold underline underline-offset-4 hover:text-brand-ivory"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
};
