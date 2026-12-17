import React, { useState } from 'react';
import { X, Ruler } from 'lucide-react';
import { SIZE_CHART_PLACEHOLDERS } from '../data/siteConfig';

interface SizeChartModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName?: string;
}

export const SizeChartModal: React.FC<SizeChartModalProps> = ({
  isOpen,
  onClose,
  productName,
}) => {
  const [unit, setUnit] = useState<'inches' | 'cm'>('inches');

  if (!isOpen) return null;

  const hasConfirmedChart =
    SIZE_CHART_PLACEHOLDERS.confirmed && SIZE_CHART_PLACEHOLDERS.rows.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Size guide"
    >
      <div
        className="fixed inset-0 bg-black/75 transition-opacity"
        onClick={onClose}
      />

      <div className="relative bg-brand-bg-2 w-full max-w-2xl shadow-2xl z-10 border border-brand-gold/40 rounded-lg max-h-[90vh] overflow-y-auto p-6 sm:p-8 text-brand-ivory">
        <div className="flex justify-between items-start pb-4 border-b border-brand-border">
          <div>
            <div className="flex items-center gap-2 text-brand-gold mb-1">
              <Ruler className="w-4 h-4" />
              <span className="text-[10px] font-mono tracking-[0.18em] uppercase font-medium">
                BENNYZ Size Guide
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brand-ivory">
              Sizing &amp; Fit Reference
            </h2>
            {productName && (
              <p className="text-xs text-brand-muted mt-0.5">{productName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-brand-muted hover:text-brand-gold transition-colors"
            aria-label="Close size guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {hasConfirmedChart ? (
          <>
            <div className="my-5 flex items-center justify-between gap-4">
              <span className="text-xs text-brand-muted">
                Sizes available: <strong className="text-brand-ivory font-mono">S – XXL</strong>
              </span>
              <div className="inline-flex border border-brand-gold/30 bg-brand-bg p-0.5 rounded">
                <button
                  type="button"
                  onClick={() => setUnit('inches')}
                  className={`px-3 py-1 text-xs font-mono uppercase transition-colors ${
                    unit === 'inches'
                      ? 'bg-brand-gold text-brand-bg font-semibold'
                      : 'text-brand-ivory/75 hover:text-brand-gold'
                  }`}
                >
                  Inches
                </button>
                <button
                  type="button"
                  onClick={() => setUnit('cm')}
                  className={`px-3 py-1 text-xs font-mono uppercase transition-colors ${
                    unit === 'cm'
                      ? 'bg-brand-gold text-brand-bg font-semibold'
                      : 'text-brand-ivory/75 hover:text-brand-gold'
                  }`}
                >
                  CM
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-brand-border my-4 bg-brand-card">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-bg text-brand-gold uppercase font-mono text-[10px] border-b border-brand-border">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Size</th>
                    <th className="py-3 px-4 font-semibold">Chest</th>
                    <th className="py-3 px-4 font-semibold">Length</th>
                    <th className="py-3 px-4 font-semibold">Shoulder</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/60 text-brand-ivory">
                  {SIZE_CHART_PLACEHOLDERS.rows.map((row) => (
                    <tr key={row.size} className="hover:bg-brand-bg/50 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-brand-gold">{row.size}</td>
                      <td className="py-2.5 px-4">
                        {unit === 'inches' ? `${row.chestInches}"` : `${row.chestCm} cm`}
                      </td>
                      <td className="py-2.5 px-4">
                        {unit === 'inches' ? `${row.lengthInches}"` : `${row.lengthCm} cm`}
                      </td>
                      <td className="py-2.5 px-4">
                        {unit === 'inches'
                          ? `${row.shoulderInches}"`
                          : `${(parseFloat(row.shoulderInches) * 2.54).toFixed(1)} cm`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="my-6 space-y-4">
            <div className="p-5 bg-brand-card border border-brand-gold/30 rounded space-y-2">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-brand-gold">
                Available Sizes: S · M · L · XL · XXL
              </p>
              <p className="text-xs sm:text-sm text-brand-muted leading-relaxed">
                Exact garment measurement tables (chest, length, shoulder) are currently being finalized by our production studio and will be published here shortly.
              </p>
            </div>
            <p className="text-xs text-brand-muted leading-relaxed">
              Need help picking between sizes S–XXL? Reach out to our Mumbai studio team on the Contact page before placing your order.
            </p>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-brand-border flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bennyz-btn-primary px-5 py-2.5"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
