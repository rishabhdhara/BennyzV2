import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Trash2, ShoppingBag, ArrowRight, Check, Tag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCommerce } from '../context/CommerceContext';
import { formatPrice, isSafeShopifyCheckoutUrl } from '../utils/formatters';
import { ProductSize, STANDARD_SIZES } from '../types';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    removeFromCart,
    updateQuantity,
    updateItemVariant,
    subtotal,
    discount,
    discountCode,
    applyDiscountCode,
    removeDiscountCode,
    shippingFee,
    freeShippingThreshold,
    total,
    totalItemsCount,
    checkoutUrl,
    cartLoading,
    cartError,
  } = useCart();
  const { products, provider } = useCommerce();

  const navigate = useNavigate();
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ success: boolean; message: string } | null>(null);

  if (!isCartDrawerOpen) return null;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const res = applyDiscountCode(promoInput);
    setPromoFeedback(res);
    if (res.success) setPromoInput('');
  };

  const handleCheckoutClick = () => {
    setIsCartDrawerOpen(false);
    if (checkoutUrl && isSafeShopifyCheckoutUrl(checkoutUrl)) {
      window.location.assign(checkoutUrl);
      return;
    }
    navigate('/checkout');
  };

  const amountNeeded = Math.max(0, freeShippingThreshold - (subtotal - discount));
  const shippingProgress = Math.min(100, Math.round(((subtotal - discount) / freeShippingThreshold) * 100));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div
        className="fixed inset-0 bg-black/75 transition-opacity"
        onClick={() => setIsCartDrawerOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-8">
        <div className="w-screen max-w-md bg-brand-bg-2 shadow-2xl flex flex-col justify-between border-l border-brand-gold/35">
          {/* Header */}
          <div className="px-6 py-4 border-b border-brand-gold/25 flex items-center justify-between bg-brand-bg">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 stroke-[1.5] text-brand-gold" />
              <h2 className="text-xs font-semibold tracking-[0.16em] uppercase text-brand-ivory">
                Your Bag ({totalItemsCount})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(false)}
              className="p-1.5 text-brand-muted hover:text-brand-gold transition-colors"
              aria-label="Close shopping bag"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>

          {/* Shipping Progress */}
          <div className="bg-brand-card px-6 py-3 border-b border-brand-border">
            <div className="flex justify-between items-center text-[11px] mb-1.5">
              <span className="text-brand-ivory font-medium">
                {amountNeeded === 0 ? (
                  <span className="text-brand-gold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Free shipping across India unlocked
                  </span>
                ) : (
                  <span>
                    Add <strong className="text-brand-gold">{formatPrice(amountNeeded)}</strong> more for free shipping
                  </span>
                )}
              </span>
              <span className="text-brand-muted text-[10px] font-mono">{shippingProgress}%</span>
            </div>
            <div className="w-full bg-brand-bg h-1 overflow-hidden rounded-full">
              <div
                className="bg-brand-gold h-full transition-all duration-500"
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-brand-border">
            {cartError && (
              <div className="mb-3 p-3 bg-brand-burgundy/45 border border-brand-burgundy rounded text-xs text-brand-ivory">
                {cartError}
              </div>
            )}
            {cartLoading ? (
              <div className="py-16 text-center text-xs font-mono uppercase tracking-[0.16em] text-brand-gold">
                Updating bag...
              </div>
            ) : cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-4">
                <ShoppingBag className="w-8 h-8 stroke-[1.2] text-brand-gold" />
                <div className="space-y-1">
                  <h3 className="font-display text-2xl font-medium text-brand-ivory">
                    Your bag is empty
                  </h3>
                  <p className="text-xs text-brand-muted max-w-xs leading-relaxed">
                    Discover Premium, Soft, Vintage, and Old School tees from BENNYZ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartDrawerOpen(false);
                    navigate('/shop');
                  }}
                  className="bennyz-btn-primary"
                >
                  <span>Explore Shop</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="py-4 flex gap-4">
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={() => setIsCartDrawerOpen(false)}
                    className="w-20 h-24 bg-brand-bg shrink-0 overflow-hidden border border-brand-gold/25 rounded"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      width={80}
                      height={96}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-center"
                    />
                  </Link>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={() => setIsCartDrawerOpen(false)}
                          className="text-xs font-medium text-brand-ivory hover:text-brand-gold transition-colors line-clamp-1"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-brand-muted hover:text-rose-300 transition-colors p-0.5"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-brand-muted">
                        <span className="flex items-center gap-1">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full border border-brand-gold/40"
                            style={{ backgroundColor: item.color.hex }}
                          />
                          {item.color.name}
                        </span>
                        <span>·</span>
                        <label className="flex items-center gap-1">
                          <span>Size</span>
                          <select
                            value={item.size}
                            onChange={(e) =>
                              updateItemVariant(item.id, e.target.value as ProductSize, item.color)
                            }
                            aria-label={`Change size for ${item.name}`}
                            className="bg-brand-bg border border-brand-gold/30 text-[11px] py-0 px-1 font-mono text-brand-ivory focus:outline-none rounded-sm"
                          >
                            {(products.find((p) => p.id === item.productId || p.slug === item.slug)?.availableSizes || STANDARD_SIZES).map((sz) => (
                              <option key={sz} value={sz}>
                                {sz}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-brand-gold/30 bg-brand-bg rounded-sm">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-xs text-brand-ivory hover:bg-brand-card"
                          aria-label="Decrease quantity"
                        >
                          -
                        </button>
                        <span className="w-7 text-center text-xs font-mono text-brand-ivory">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-xs text-brand-ivory hover:bg-brand-card"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <span className="text-xs font-semibold text-brand-gold">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Footer */}
          {cart.length > 0 && (
            <div className="p-6 border-t border-brand-gold/25 bg-brand-bg space-y-4">
              {provider !== 'shopify' && (
                <div className="space-y-1.5">
                  {discountCode ? (
                    <div className="flex items-center justify-between bg-brand-card border border-brand-gold/35 px-3 py-1.5 text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-brand-ivory">
                        <Tag className="w-3.5 h-3.5 text-brand-gold" />
                        <span>{discountCode} applied</span>
                      </span>
                      <button
                        type="button"
                        onClick={removeDiscountCode}
                        className="text-[11px] underline text-brand-muted hover:text-brand-gold"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyPromo} className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Promo code"
                        aria-label="Promo code"
                        className="flex-1 bg-brand-bg-2 border border-brand-gold/30 px-3 py-2 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                      />
                      <button
                        type="submit"
                        className="px-4 bg-brand-burgundy text-brand-ivory text-xs uppercase tracking-[0.12em] hover:bg-brand-gold hover:text-brand-bg transition-colors"
                      >
                        Apply
                      </button>
                    </form>
                  )}
                  {promoFeedback && (
                    <p className={`text-[10px] ${promoFeedback.success ? 'text-brand-gold' : 'text-rose-300'}`}>
                      {promoFeedback.message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5 text-xs text-brand-muted">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium text-brand-ivory">{formatPrice(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-brand-gold">
                    <span>Discount</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Estimated Shipping</span>
                  <span>{shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-brand-border text-sm font-semibold text-brand-ivory">
                  <span>Total</span>
                  <span className="text-brand-gold">{formatPrice(total)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleCheckoutClick}
                  className="w-full bennyz-btn-primary py-3.5"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex justify-between items-center text-[11px] pt-1 text-brand-muted">
                  <Link
                    to="/cart"
                    onClick={() => setIsCartDrawerOpen(false)}
                    className="underline hover:text-brand-gold"
                  >
                    View Full Bag
                  </Link>
                  <button
                    type="button"
                    onClick={() => setIsCartDrawerOpen(false)}
                    className="hover:text-brand-gold"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
