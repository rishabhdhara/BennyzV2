import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Trash2, ShoppingBag, ArrowRight, Check, Tag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../utils/formatters';
import { ProductSize } from '../types';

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
  } = useCart();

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
    navigate('/checkout');
  };

  const amountNeeded = Math.max(0, freeShippingThreshold - (subtotal - discount));
  const shippingProgress = Math.min(100, Math.round(((subtotal - discount) / freeShippingThreshold) * 100));
  const standardSizes: ProductSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-black/75 transition-opacity"
        onClick={() => setIsCartDrawerOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-8">
        <div className="w-screen max-w-md bg-brand-canvas shadow-2xl flex flex-col justify-between border-l border-brand-gold/30">
          {/* Header */}
          <div className="px-6 py-4 border-b border-brand-gold/25 flex items-center justify-between bg-brand-obsidian">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 stroke-[1.5] text-brand-gold" />
              <h2 className="text-xs font-semibold tracking-[0.16em] uppercase text-brand-ivory">
                Shopping Bag ({totalItemsCount})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(false)}
              className="p-1 text-brand-ivory/75 hover:text-brand-gold transition-colors"
              aria-label="Close shopping bag"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>

          {/* Shipping Progress */}
          <div className="bg-brand-surface px-6 py-3 border-b border-brand-border">
            <div className="flex justify-between items-center text-[11px] mb-1.5">
              <span className="text-brand-ivory font-medium">
                {amountNeeded === 0 ? (
                  <span className="text-brand-gold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Free shipping unlocked
                  </span>
                ) : (
                  <span>
                    Add <strong className="text-brand-gold">{formatPrice(amountNeeded)}</strong> more for free shipping
                  </span>
                )}
              </span>
              <span className="text-brand-tobacco text-[10px] font-mono">{shippingProgress}%</span>
            </div>
            <div className="w-full bg-brand-obsidian h-1 overflow-hidden">
              <div
                className="bg-brand-gold h-full transition-all duration-500"
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-brand-border">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-4">
                <ShoppingBag className="w-8 h-8 stroke-[1] text-brand-gold" />
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-medium text-brand-ivory">
                    Your bag is empty
                  </h3>
                  <p className="text-xs text-brand-tobacco max-w-xs">
                    Explore Forest Green, Oxblood, Vintage Copper, and Midnight T-shirts built for your everyday.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartDrawerOpen(false);
                    navigate('/shop');
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-brand-gold text-brand-obsidian text-xs tracking-[0.14em] uppercase font-semibold hover:bg-brand-tobacco transition-colors"
                >
                  <span>Shop T-Shirts</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="py-4 flex gap-4">
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={() => setIsCartDrawerOpen(false)}
                    className="w-20 h-24 bg-brand-obsidian shrink-0 overflow-hidden border border-brand-gold/25"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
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
                          className="text-brand-tobacco hover:text-rose-300 transition-colors"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-brand-tobacco">
                        <span className="flex items-center gap-1">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full border border-brand-gold/40"
                            style={{ backgroundColor: item.color.hex }}
                          />
                          {item.color.name}
                        </span>
                        <span>•</span>
                        <label className="flex items-center gap-1">
                          <span>Size</span>
                          <select
                            value={item.size}
                            onChange={(e) =>
                              updateItemVariant(item.id, e.target.value as ProductSize, item.color)
                            }
                            className="bg-brand-obsidian border border-brand-gold/30 text-[11px] py-0 px-1 font-mono text-brand-ivory focus:outline-none"
                          >
                            {standardSizes.map((sz) => (
                              <option key={sz} value={sz}>
                                {sz}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-brand-gold/30 bg-brand-obsidian">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-xs text-brand-ivory hover:bg-brand-surface"
                          aria-label="Decrease quantity"
                        >
                          -
                        </button>
                        <span className="w-7 text-center text-xs font-mono text-brand-ivory">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-xs text-brand-ivory hover:bg-brand-surface"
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
            <div className="p-6 border-t border-brand-gold/25 bg-brand-obsidian space-y-4">
              <div className="space-y-1.5">
                {discountCode ? (
                  <div className="flex items-center justify-between bg-brand-surface border border-brand-gold/35 px-3 py-1.5 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-brand-ivory">
                      <Tag className="w-3.5 h-3.5 text-brand-gold" />
                      <span>{discountCode} applied</span>
                    </span>
                    <button
                      type="button"
                      onClick={removeDiscountCode}
                      className="text-[11px] underline text-brand-tobacco hover:text-brand-gold"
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
                      placeholder="Promo code (e.g. EVERYDAY10)"
                      className="flex-1 bg-brand-canvas border border-brand-gold/30 px-3 py-2 text-xs text-brand-ivory placeholder-brand-tobacco/55 focus:outline-none focus:border-brand-gold"
                    />
                    <button
                      type="submit"
                      className="px-4 bg-brand-oxblood text-brand-ivory text-xs uppercase tracking-[0.12em] hover:bg-brand-copper transition-colors"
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

              <div className="space-y-1.5 text-xs text-brand-tobacco">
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
                  className="w-full py-3.5 bg-brand-gold text-brand-obsidian text-xs tracking-[0.16em] uppercase font-semibold hover:bg-brand-tobacco transition-colors flex items-center justify-center gap-2"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex justify-between items-center text-[11px] pt-1 text-brand-tobacco">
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
