import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { PRODUCTS } from '../data/products';
import { Product } from '../types';
import {
  CommerceProviderMode,
  ShopifyClientError,
  fetchShopifyProductByHandle,
  fetchShopifyProducts,
  getShopifyPublicConfig,
  mapShopifyProductToProduct,
} from '../services/shopify';

interface CommerceContextType {
  provider: CommerceProviderMode;
  products: Product[];
  loading: boolean;
  error: string | null;
  configError: string | null;
  refreshProducts: () => Promise<void>;
  getProductBySlug: (slug: string) => Promise<Product | null>;
}

const CommerceContext = createContext<CommerceContextType | undefined>(undefined);

export const CommerceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const cfg = getShopifyPublicConfig();
  const missingVarsText = cfg.missingVars.join(', ');
  const [products, setProducts] = useState<Product[]>(cfg.provider === 'local' ? PRODUCTS : []);
  const [loading, setLoading] = useState<boolean>(cfg.provider === 'shopify' && cfg.isConfigured);
  const [error, setError] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(
    cfg.provider === 'shopify' && !cfg.isConfigured
      ? `Shopify commerce is enabled, but required environment variables are missing: ${missingVarsText}.`
      : null
  );

  const loadProducts = useCallback(async () => {
    if (cfg.provider === 'local') {
      setProducts(PRODUCTS);
      setLoading(false);
      setError(null);
      setConfigError(null);
      return;
    }

    if (!cfg.isConfigured) {
      setProducts([]);
      setLoading(false);
      setConfigError(
        `Shopify commerce is enabled, but required environment variables are missing: ${missingVarsText}.`
      );
      return;
    }

    setLoading(true);
    setError(null);
    setConfigError(null);

    try {
      const nodes = await fetchShopifyProducts();
      setProducts(nodes.map(mapShopifyProductToProduct));
    } catch (err) {
      if (err instanceof ShopifyClientError && err.code === 'CONFIG_MISSING') {
        setConfigError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Could not load products from Shopify.');
      }
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [cfg.provider, cfg.isConfigured, missingVarsText]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const getProductBySlug = useCallback(
    async (slug: string): Promise<Product | null> => {
      if (cfg.provider === 'local') {
        return PRODUCTS.find((p) => p.slug === slug || p.id === slug) || null;
      }

      if (!cfg.isConfigured) {
        throw new ShopifyClientError(
          `Shopify is not configured. Missing: ${missingVarsText}.`,
          'CONFIG_MISSING'
        );
      }

      const cached = products.find((p) => p.slug === slug || p.id === slug);
      if (cached) return cached;

      const node = await fetchShopifyProductByHandle(slug);
      return node ? mapShopifyProductToProduct(node) : null;
    },
    [cfg.provider, cfg.isConfigured, missingVarsText, products]
  );

  return (
    <CommerceContext.Provider
      value={{
        provider: cfg.provider,
        products,
        loading,
        error,
        configError,
        refreshProducts: loadProducts,
        getProductBySlug,
      }}
    >
      {children}
    </CommerceContext.Provider>
  );
};

export const useCommerce = () => {
  const ctx = useContext(CommerceContext);
  if (!ctx) {
    throw new Error('useCommerce must be used within a CommerceProvider');
  }
  return ctx;
};
