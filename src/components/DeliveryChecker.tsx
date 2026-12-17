import React, { useState } from 'react';
import { MapPin, CheckCircle, AlertCircle } from 'lucide-react';
import { checkIndianPinCode, PinCodeResult } from '../utils/formatters';

export const DeliveryChecker: React.FC = () => {
  const [pinCode, setPinCode] = useState('');
  const [result, setResult] = useState<PinCodeResult | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinCode.trim()) return;

    setLoading(true);
    setTimeout(() => {
      const res = checkIndianPinCode(pinCode);
      setResult(res);
      setLoading(false);
    }, 200);
  };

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
            const val = e.target.value.replace(/\D/g, '');
            setPinCode(val);
            if (result) setResult(null);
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
                  Serviceable: {result.city}, {result.state}
                </p>
                <p className="text-[11px] text-brand-muted">
                  {result.deliveryDays} · Free shipping over ₹1,999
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
