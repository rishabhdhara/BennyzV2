import React, { useEffect, useRef, useState } from 'react';
import { MapPin, CheckCircle, AlertCircle } from 'lucide-react';
import { BRAND_CONFIG } from '../data/siteConfig';
import { fetchIndianPinCode, formatPrice, PinCodeResult } from '../utils/formatters';

export const DeliveryChecker: React.FC = () => {
  const [pinCode, setPinCode] = useState('');
  const [result, setResult] = useState<PinCodeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const latestPinRef = useRef('');

  const runLookup = async (pin: string) => {
    const clean = pin.trim();
    if (clean.length !== 6) return;
    latestPinRef.current = clean;
    setLoading(true);
    try {
      const res = await fetchIndianPinCode(clean);
      if (latestPinRef.current === clean) {
        setResult(res);
      }
    } finally {
      if (latestPinRef.current === clean) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (pinCode.length === 6) {
      void runLookup(pinCode);
    }
  }, [pinCode]);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinCode.trim()) return;
    void runLookup(pinCode);
  };

  const formattedPlace = result?.valid
    ? [
        result.area && result.city && result.area.toLowerCase() !== result.city.toLowerCase()
          ? `${result.area}, ${result.city}`
          : result.city || result.area,
        result.state,
      ]
        .filter(Boolean)
        .join(', ')
    : '';

  return (
    <div className="border border-brand-gold/30 bg-brand-card rounded-lg p-4 space-y-3">
      <div className="flex items-center gap-2 text-brand-ivory">
        <MapPin className="w-4 h-4 text-brand-gold" />
        <span className="text-[11px] font-mono uppercase tracking-[0.14em] font-medium">
          Check Estimated Delivery (India)
        </span>
      </div>

      <form onSubmit={handleCheck} className="flex gap-2">
        <input
          type="text"
          maxLength={6}
          value={pinCode}
          onChange={(e) => {
            const val = e.target.value.replace(/\D/g, '').slice(0, 6);
            latestPinRef.current = val;
            setPinCode(val);
            if (val.length < 6) {
              setResult(null);
              setLoading(false);
            }
          }}
          placeholder="Enter 6-digit PIN code"
          aria-label="6-digit Indian PIN code"
          className="flex-1 bg-brand-bg border border-brand-gold/30 px-3 py-2 text-xs font-mono text-brand-ivory placeholder:font-sans placeholder:text-brand-muted/60 focus:outline-none focus:border-brand-gold rounded-sm"
        />
        <button
          type="submit"
          disabled={loading || pinCode.length !== 6}
          className="px-5 py-2 bg-brand-ivory text-brand-bg text-xs uppercase tracking-[0.14em] font-semibold hover:bg-brand-gold transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 rounded-sm"
        >
          {loading ? 'Checking' : 'Check'}
        </button>
      </form>

      {result && (
        <div
          className={`text-xs p-3 border rounded flex items-start gap-2.5 ${
            result.valid
              ? 'bg-brand-bg border-brand-gold/40 text-brand-ivory'
              : 'bg-brand-burgundy/40 border-brand-burgundy text-brand-ivory'
          }`}
        >
          {result.valid ? (
            <>
              <CheckCircle className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-medium">
                  Serviceable: {formattedPlace}
                </p>
                <p className="text-[11px] text-brand-muted">
                  {result.deliveryDays} · Free shipping on {formatPrice(BRAND_CONFIG.freeShippingThreshold)}+
                </p>
              </div>
            </>
          ) : (
            <>
              <AlertCircle className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
              <p>{result.message}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
};
