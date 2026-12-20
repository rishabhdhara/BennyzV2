import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  clearStoredShopifyCustomerSession,
  completeShopifyCustomerCallback,
  fetchShopifyCustomerProfile,
  getShopifyCustomerAuthConfig,
  getValidShopifyAccessToken,
  signOutShopifyCustomer,
  startShopifyCustomerLogin,
  updateShopifyCustomerProfile,
} from '../services/shopify/customerAuth';
import type { ShippingAddress } from '../types';

export interface UserProfile {
  id: string;
  full_name: string;
  phone: string;
  default_address: Partial<ShippingAddress> | null;
}

interface AuthResult {
  success: boolean;
  message?: string;
  needsEmailConfirmation?: boolean;
  redirectTo?: string;
}

export type AuthProviderKind = 'shopify' | 'supabase' | 'none';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  authProvider: AuthProviderKind;
  isShopifyAuthConfigured: boolean;
  isSupabaseConfigured: boolean;
  isAuthConfigured: boolean;
  signUp: (params: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: (redirectToPath?: string) => Promise<AuthResult>;
  completeShopifySignIn: (searchParams: URLSearchParams) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  updateProfile: (updates: {
    full_name: string;
    phone: string;
    default_address: Partial<ShippingAddress> | null;
  }) => Promise<AuthResult>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function buildShopifyCompatUser(profile: {
  id: string;
  email: string;
  fullName: string;
  phone: string;
}): User {
  return {
    id: profile.id,
    email: profile.email,
    user_metadata: {
      full_name: profile.fullName,
      phone: profile.phone,
    },
    app_metadata: { provider: 'shopify' },
    aud: 'authenticated',
    created_at: '',
  } as User;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const shopifyAuthCfg = getShopifyCustomerAuthConfig();
  const isShopifyAuthConfigured = shopifyAuthCfg.isConfigured;
  const authProvider: AuthProviderKind = isShopifyAuthConfigured
    ? 'shopify'
    : isSupabaseConfigured
    ? 'supabase'
    : 'none';
  const isAuthConfigured = authProvider !== 'none';

  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isAuthConfigured);

  const hydrateShopifyCustomer = useCallback(async (): Promise<boolean> => {
    const tokenSession = await getValidShopifyAccessToken();
    if (!tokenSession) {
      setUser(null);
      setProfile(null);
      return false;
    }

    try {
      const cust = await fetchShopifyCustomerProfile();
      setUser(buildShopifyCompatUser(cust));
      setProfile({
        id: cust.id,
        full_name: cust.fullName,
        phone: cust.phone,
        default_address: cust.defaultAddress,
      });
      return true;
    } catch {
      clearStoredShopifyCustomerSession();
      setUser(null);
      setProfile(null);
      return false;
    }
  }, []);

  const fetchProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, phone, default_address')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data) {
      setProfile(data as UserProfile);
    }
  }, []);

  useEffect(() => {
    if (isShopifyAuthConfigured) {
      let active = true;
      hydrateShopifyCustomer().finally(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const hasOAuthCallbackParams = () => {
      const search = new URLSearchParams(window.location.search);
      const hash = window.location.hash || '';
      return Boolean(search.get('code') || hash.includes('access_token='));
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        fetchProfile(data.session.user.id);
        setLoading(false);
      } else if (!hasOAuthCallbackParams()) {
        setLoading(false);
      } else {
        // Wait briefly for PKCE code exchange / onAuthStateChange before clearing loading
        setTimeout(() => {
          if (mounted) setLoading(false);
        }, 2500);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        fetchProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [isShopifyAuthConfigured, hydrateShopifyCustomer, fetchProfile]);

  const signUp: AuthContextType['signUp'] = async ({ fullName, email, password, phone }) => {
    if (isShopifyAuthConfigured) {
      return signInWithGoogle('/account');
    }

    if (!supabase) {
      return { success: false, message: 'Authentication is not configured yet.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/account`,
        data: {
          full_name: fullName.trim(),
          phone: (phone || '').trim(),
        },
      },
    });

    if (error) {
      return { success: false, message: error.message };
    }

    const needsEmailConfirmation = Boolean(data.user && !data.session);
    return {
      success: true,
      needsEmailConfirmation,
      message: needsEmailConfirmation
        ? 'Account created. Please check your inbox and confirm your email address before signing in.'
        : 'Welcome to BENNYZ.',
    };
  };

  const signIn: AuthContextType['signIn'] = async (email, password) => {
    if (isShopifyAuthConfigured) {
      return signInWithGoogle('/account');
    }

    if (!supabase) {
      return { success: false, message: 'Authentication is not configured yet.' };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { success: false, message: error.message };
    }

    return { success: true };
  };

  const signInWithGoogle: AuthContextType['signInWithGoogle'] = async (redirectToPath = '/account') => {
    if (isShopifyAuthConfigured) {
      try {
        await startShopifyCustomerLogin(redirectToPath);
        return { success: true };
      } catch (err) {
        return {
          success: false,
          message: err instanceof Error ? err.message : 'Could not start Shopify Google sign-in.',
        };
      }
    }

    if (!supabase) {
      return {
        success: false,
        message: 'Add VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID (or Supabase keys) to enable Google sign-in.',
      };
    }

    try {
      if (redirectToPath && redirectToPath !== '/account') {
        sessionStorage.setItem('bennyz_auth_redirect', redirectToPath);
      } else {
        sessionStorage.removeItem('bennyz_auth_redirect');
      }
    } catch {
      // ignore storage errors
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/account`,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    if (error) {
      const msg = error.message.toLowerCase().includes('not enabled')
        ? 'Google Sign-In is not enabled in your Supabase dashboard yet (Authentication → Providers → Google).'
        : error.message;
      return { success: false, message: msg };
    }

    return { success: true };
  };

  const completeShopifySignIn: AuthContextType['completeShopifySignIn'] = async (searchParams) => {
    if (!isShopifyAuthConfigured) {
      return {
        success: false,
        message: 'Shopify Customer Account login is not configured.',
      };
    }

    try {
      const { redirectTo } = await completeShopifyCustomerCallback(searchParams);
      const ok = await hydrateShopifyCustomer();
      if (!ok) {
        return {
          success: false,
          message: 'Signed in with Shopify, but could not load customer profile.',
        };
      }
      return { success: true, redirectTo };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Could not complete Shopify sign-in.',
      };
    }
  };

  const signOut = async () => {
    if (isShopifyAuthConfigured) {
      setUser(null);
      setProfile(null);
      await signOutShopifyCustomer();
      return;
    }

    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
  };

  const sendPasswordReset: AuthContextType['sendPasswordReset'] = async (email) => {
    if (isShopifyAuthConfigured) {
      return {
        success: false,
        message: 'Shopify Customer Accounts use passwordless email codes or Google Sign-In.',
      };
    }

    if (!supabase) {
      return { success: false, message: 'Authentication is not configured yet.' };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/account`,
    });

    if (error) {
      return { success: false, message: error.message };
    }

    return {
      success: true,
      message: 'Password reset link sent. Check your email inbox.',
    };
  };

  const updateProfile: AuthContextType['updateProfile'] = async (updates) => {
    if (isShopifyAuthConfigured) {
      if (!user) {
        return { success: false, message: 'You must be signed in to update your profile.' };
      }
      try {
        const cust = await updateShopifyCustomerProfile(updates);
        setUser(buildShopifyCompatUser(cust));
        setProfile({
          id: cust.id,
          full_name: cust.fullName,
          phone: cust.phone,
          default_address: cust.defaultAddress,
        });
        return { success: true, message: 'Profile saved to your Shopify account.' };
      } catch (err) {
        return {
          success: false,
          message: err instanceof Error ? err.message : 'Could not save profile to Shopify.',
        };
      }
    }

    if (!supabase || !user) {
      return { success: false, message: 'You must be signed in to update your profile.' };
    }

    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: updates.full_name,
      phone: updates.phone,
      default_address: updates.default_address,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return { success: false, message: error.message };
    }

    await fetchProfile(user.id);
    return { success: true, message: 'Profile saved.' };
  };

  const refreshProfile = async () => {
    if (isShopifyAuthConfigured) {
      await hydrateShopifyCustomer();
      return;
    }

    if (user) {
      await fetchProfile(user.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        authProvider,
        isShopifyAuthConfigured,
        isSupabaseConfigured,
        isAuthConfigured,
        signUp,
        signIn,
        signInWithGoogle,
        completeShopifySignIn,
        signOut,
        sendPasswordReset,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
