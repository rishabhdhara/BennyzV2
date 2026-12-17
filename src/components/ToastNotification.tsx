import React from 'react';
import { useCart } from '../context/CartContext';
import { Check, X } from 'lucide-react';

export const ToastNotification: React.FC = () => {
  const { notificationMessage, dismissNotification } = useCart();

  if (!notificationMessage) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full animate-fade-in">
      <div className="bg-brand-bg text-brand-ivory p-4 shadow-2xl border border-brand-gold/45 rounded-lg flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-5 h-5 bg-brand-burgundy rounded-full flex items-center justify-center shrink-0">
            <Check className="w-3 h-3 text-brand-gold" />
          </div>
          <p className="text-xs font-medium">{notificationMessage}</p>
        </div>
        <button
          type="button"
          onClick={dismissNotification}
          className="text-brand-muted hover:text-brand-gold transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
