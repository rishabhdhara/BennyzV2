import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { CartItem, Product, ProductColor, ProductSize } from '../types';
import { BRAND_CONFIG } from '../data/siteConfig';
import { useCommerce } from './CommerceContext';
import {
  addShopifyCartLines,
  createShopifyCart,
  getShopifyCart,
  getShopifyPublicConfig,
  mapShopifyCartToCartItems,
  removeShopifyCartLines,
  updateShopifyCartLines,
} from '../services/shopify';

const MAX_QTY_PER_LINE = 10;
const CART_STORAGE_KEY = 'bennyz_cart_v2';
const SHOPIFY_CART_ID_KEY = 'bennyz_shopify_cart_id_v1';

interface CartContextType {
  cart: CartItem[];
  addToCart: (
    product: Product,
    size: ProductSize,
    color: ProductColor,
    quantity?: number
  ) => { success: boolean; message?: string };
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, newQty: number) => void;
  updateItemVariant: (itemId: string, newSize: ProductSize, newColor: ProductColor) => void;
  clearCart: () => void;
  subtotal: number;
  discount: number;
  discountCode: string;
  applyDiscountCode: (code: string) => { success: boolean; message: string };
  removeDiscountCode: () => void;
  shippingFee: number;
  freeShippingThreshold: number;
  total: number;
  totalItemsCount: number;
  isCartDrawerOpen: boolean;
  setIsCartDrawerOpen: (open: boolean) => void;
  lastAddedItem: CartItem | null;
  notificationMessage: string | null;
  dismissNotification: () => void;
  checkoutUrl: string | null;
  shopifyCartId: string | null;
  cartLoading: boolean;
  cartError: string | null;
  refreshShopifyCart: () => Promise<string | null>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { products } = useCommerce();
  const shopifyCfg = getShopifyPublicConfig();
  const isShopifyActive = shopifyCfg.provider === 'shopify' && shopifyCfg.isConfigured;

  const [cart, setCart] = useState<CartItem[]>(() => {
    if (isShopifyActive) return [];
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [shopifyCartId, setShopifyCartId] = useState<string | null>(() => {
    if (!isShopifyActive) return null;
    try {
      return localStorage.getItem(SHOPIFY_CART_ID_KEY);
    } catch {
      return null;
    }
  });
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [shopifySubtotal, setShopifySubtotal] = useState<number | null>(null);
  const [shopifyTotal, setShopifyTotal] = useState<number | null>(null);
  const [cartLoading, setCartLoading] = useState<boolean>(false);
  const [cartError, setCartError] = useState<string | null>(null);

  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [discountCode, setDiscountCode] = useState<string>('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [notificationMessage, setNotificationMessage] = useState<string | null>(null);
  const [lastAddedItem, setLastAddedItem] = useState<CartItem | null>(null);

  // Serialize Shopify cart mutations to prevent duplicate carts/lines on rapid clicks
  const mutationQueueRef = useRef<Promise<unknown>>(Promise.resolve());

  const applyRemoteCart = (remote: Awaited<ReturnType<typeof createShopifyCart>>) => {
    setShopifyCartId(remote.id);
    try {
      localStorage.setItem(SHOPIFY_CART_ID_KEY, remote.id);
    } catch {
      // ignore storage errors
    }
    setCart(mapShopifyCartToCartItems(remote));
    setCheckoutUrl(remote.checkoutUrl);
    setShopifySubtotal(Math.round(Number(remote.cost?.subtotalAmount?.amount || 0)));
    setShopifyTotal(Math.round(Number(remote.cost?.totalAmount?.amount || 0)));
  };

  const enqueueShopifyMutation = <T,>(fn: () => Promise<T>): Promise<T> => {
    const run = mutationQueueRef.current.then(fn, fn);
    mutationQueueRef.current = run.catch(() => undefined);
    return run;
  };

  const refreshShopifyCart = async (): Promise<string | null> => {
    if (!isShopifyActive || !shopifyCartId) return null;
    setCartLoading(true);
    setCartError(null);
    try {
      const remote = await getShopifyCart(shopifyCartId);
      if (remote) {
        applyRemoteCart(remote);
        return remote.checkoutUrl;
      }
      localStorage.removeItem(SHOPIFY_CART_ID_KEY);
      setShopifyCartId(null);
      setCart([]);
      setCheckoutUrl(null);
      return null;
    } catch (err) {
      setCartError(err instanceof Error ? err.message : 'Unable to load Shopify cart.');
      return null;
    } finally {
      setCartLoading(false);
    }
  };

  // Hydrate Shopify cart on mount when Shopify provider is enabled & configured
  useEffect(() => {
    if (!isShopifyActive || !shopifyCartId) return;
    refreshShopifyCart();
  }, [isShopifyActive]);

  useEffect(() => {
    if (isShopifyActive) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cart, isShopifyActive]);

  const triggerNotification = (msg: string) => {
    setNotificationMessage(msg);
    setTimeout(() => {
      setNotificationMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const dismissNotification = () => setNotificationMessage(null);

  const addToCart = (
    product: Product,
    size: ProductSize,
    color: ProductColor,
    quantity: number = 1
  ): { success: boolean; message?: string } => {
    if (!size) {
      return { success: false, message: 'Please select a size before adding to bag.' };
    }

    if (product.unavailableSizes?.includes(size)) {
      return { success: false, message: `Size ${size} is currently unavailable.` };
    }

    const safeQty = Math.max(1, Math.min(MAX_QTY_PER_LINE, Math.floor(quantity)));
    const variantId =
      product.shopifyVariantIds?.[`${color.code}-${size}`] ||
      product.shopifyVariantIds?.[size];

    if (isShopifyActive) {
      if (!variantId) {
        const msg = 'Selected size is unavailable in Shopify.';
        setCartError(msg);
        return { success: false, message: msg };
      }
      setCartLoading(true);
      setCartError(null);

      enqueueShopifyMutation(async () => {
        const currentId = localStorage.getItem(SHOPIFY_CART_ID_KEY) || shopifyCartId;
        const remote = currentId
          ? await addShopifyCartLines(currentId, [{ merchandiseId: variantId, quantity: safeQty }])
          : await createShopifyCart([{ merchandiseId: variantId, quantity: safeQty }]);
        applyRemoteCart(remote);
        triggerNotification(`Added ${product.name} (${size}) to bag.`);
        setIsCartDrawerOpen(true);
      })
        .catch((err) => {
          setCartError(err instanceof Error ? err.message : 'Unable to update Shopify bag.');
        })
        .finally(() => setCartLoading(false));

      return { success: true };
    }

    const itemId = `${product.id}-${color.code}-${size}`;
    const existingIndex = cart.findIndex((item) => item.id === itemId);

    const updatedCart = [...cart];
    if (existingIndex > -1) {
      const currentQty = updatedCart[existingIndex].quantity;
      const desiredQty = currentQty + safeQty;

      if (desiredQty > MAX_QTY_PER_LINE) {
        triggerNotification(`Maximum ${MAX_QTY_PER_LINE} units per item in a single order.`);
        return {
          success: false,
          message: `Maximum ${MAX_QTY_PER_LINE} units per item in a single order.`,
        };
      }

      updatedCart[existingIndex] = { ...updatedCart[existingIndex], quantity: desiredQty };
      setLastAddedItem(updatedCart[existingIndex]);
    } else {
      const newItem: CartItem = {
        id: itemId,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        color,
        size,
        quantity: safeQty,
        image: product.images.front.src,
        collection: product.collection,
        shopifyVariantId: variantId,
      };

      updatedCart.push(newItem);
      setLastAddedItem(newItem);
    }

    setCart(updatedCart);
    triggerNotification(`Added ${product.name} (${color.name}, ${size}) to bag.`);
    setIsCartDrawerOpen(true);
    return { success: true };
  };

  const removeFromCart = (itemId: string) => {
    if (isShopifyActive && shopifyCartId) {
      setCartLoading(true);
      setCartError(null);
      enqueueShopifyMutation(async () => {
        const remote = await removeShopifyCartLines(shopifyCartId, [itemId]);
        applyRemoteCart(remote);
        triggerNotification('Removed item from bag.');
      })
        .catch((err) => {
          setCartError(err instanceof Error ? err.message : 'Unable to remove item.');
        })
        .finally(() => setCartLoading(false));
      return;
    }

    setCart((prev) => prev.filter((item) => item.id !== itemId));
    triggerNotification('Removed item from bag.');
  };

  const updateQuantity = (itemId: string, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(itemId);
      return;
    }

    const clampedQty = Math.min(MAX_QTY_PER_LINE, newQty);

    if (isShopifyActive && shopifyCartId) {
      setCartLoading(true);
      setCartError(null);
      enqueueShopifyMutation(async () => {
        const remote = await updateShopifyCartLines(shopifyCartId, [{ id: itemId, quantity: clampedQty }]);
        applyRemoteCart(remote);
      })
        .catch((err) => {
          setCartError(err instanceof Error ? err.message : 'Unable to update quantity.');
        })
        .finally(() => setCartLoading(false));
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          if (newQty > MAX_QTY_PER_LINE) {
            triggerNotification(`Maximum ${MAX_QTY_PER_LINE} units per item.`);
          }
          return { ...item, quantity: clampedQty };
        }
        return item;
      })
    );
  };

  const updateItemVariant = (itemId: string, newSize: ProductSize, newColor: ProductColor) => {
    if (isShopifyActive && shopifyCartId) {
      const target = cart.find((it) => it.id === itemId);
      const matchedProduct = products.find((p) => p.id === target?.productId || p.slug === target?.slug);
      const newVariantId =
        matchedProduct?.shopifyVariantIds?.[`${newColor.code}-${newSize}`] ||
        matchedProduct?.shopifyVariantIds?.[newSize];

      if (!target || !newVariantId) {
        setCartError(`Size ${newSize} is not available for this item.`);
        return;
      }

      setCartLoading(true);
      setCartError(null);
      enqueueShopifyMutation(async () => {
        const remote = await updateShopifyCartLines(shopifyCartId, [
          { id: itemId, quantity: target.quantity, merchandiseId: newVariantId },
        ]);
        applyRemoteCart(remote);
      })
        .catch((err) => {
          setCartError(err instanceof Error ? err.message : 'Unable to update variant.');
        })
        .finally(() => setCartLoading(false));
      return;
    }

    setCart((prev) => {
      const itemToUpdate = prev.find((it) => it.id === itemId);
      if (!itemToUpdate) return prev;

      const newId = `${itemToUpdate.productId}-${newColor.code}-${newSize}`;
      const filtered = prev.filter((it) => it.id !== itemId);
      const existingMatch = filtered.find((it) => it.id === newId);

      if (existingMatch) {
        return filtered.map((it) =>
          it.id === newId
            ? { ...it, quantity: Math.min(it.quantity + itemToUpdate.quantity, MAX_QTY_PER_LINE) }
            : it
        );
      }
      return [
        ...filtered,
        {
          ...itemToUpdate,
          id: newId,
          size: newSize,
          color: newColor,
        },
      ];
    });
  };

  const clearCart = () => {
    setCart([]);
    setDiscountCode('');
    setDiscountPercent(0);
    setCheckoutUrl(null);
    setShopifySubtotal(null);
    setShopifyTotal(null);
    if (isShopifyActive) {
      setShopifyCartId(null);
      try {
        localStorage.removeItem(SHOPIFY_CART_ID_KEY);
      } catch {
        // ignore
      }
    }
  };

  const applyDiscountCode = (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode === 'EVERYDAY10' || cleanCode === 'BENNYZ10') {
      setDiscountCode(cleanCode);
      setDiscountPercent(10);
      return { success: true, message: `Code ${cleanCode} applied (10% off).` };
    }
    return { success: false, message: 'Promo code not recognized.' };
  };

  const removeDiscountCode = () => {
    setDiscountCode('');
    setDiscountPercent(0);
  };

  const computedSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const subtotal = isShopifyActive && shopifySubtotal !== null ? shopifySubtotal : computedSubtotal;
  const discount = isShopifyActive ? 0 : Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = subtotal - discount;
  const shippingFee =
    subtotal === 0 || afterDiscount >= BRAND_CONFIG.freeShippingThreshold
      ? 0
      : BRAND_CONFIG.standardShippingFee;
  const total =
    isShopifyActive && shopifyTotal !== null
      ? shopifyTotal
      : Math.max(0, afterDiscount + shippingFee);
  const totalItemsCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        updateItemVariant,
        clearCart,
        subtotal,
        discount,
        discountCode,
        applyDiscountCode,
        removeDiscountCode,
        shippingFee,
        freeShippingThreshold: BRAND_CONFIG.freeShippingThreshold,
        total,
        totalItemsCount,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        lastAddedItem,
        notificationMessage,
        dismissNotification,
        checkoutUrl,
        shopifyCartId,
        cartLoading,
        cartError,
        refreshShopifyCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
