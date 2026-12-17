import React from 'react';

/** 4-point vintage star motif seen across the BENNYZ design system reference. */
export const FourPointStar: React.FC<{ className?: string }> = ({ className = 'w-3 h-3 text-brand-gold' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z" />
  </svg>
);

/** Horizontal antique-gold hairline rule flanked with a centered 4-point star. */
export const OrnateDivider: React.FC<{ label?: string; className?: string }> = ({
  label,
  className = '',
}) => (
  <div className={`flex items-center justify-center gap-3 ${className}`}>
    <span className="h-px flex-1 max-w-[120px] bg-gradient-to-r from-transparent to-brand-gold/60" />
    {label ? (
      <span className="text-[10px] font-mono uppercase tracking-[0.26em] text-brand-gold whitespace-nowrap">
        {label}
      </span>
    ) : (
      <FourPointStar className="w-3 h-3 text-brand-gold shrink-0" />
    )}
    <span className="h-px flex-1 max-w-[120px] bg-gradient-to-l from-transparent to-brand-gold/60" />
  </div>
);

/**
 * Subtle Roman-numeral antique clock dial SVG accent for hero/decorative framing.
 * Pure vector geometry — never a fabricated photographic asset.
 */
export const BotanicalClockFiligree: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 320 320"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <circle cx="160" cy="160" r="144" stroke="currentColor" strokeWidth="1" strokeOpacity="0.28" />
    <circle cx="160" cy="160" r="128" stroke="currentColor" strokeWidth="0.75" strokeDasharray="4 6" strokeOpacity="0.24" />
    <circle cx="160" cy="160" r="96" stroke="currentColor" strokeWidth="0.75" strokeOpacity="0.2" />
    <path
      d="M160 12V36M160 284V308M12 160H36M284 160H308M55 55L72 72M248 248L265 265M265 55L248 72M72 248L55 265"
      stroke="currentColor"
      strokeWidth="1"
      strokeOpacity="0.3"
    />
    <path
      d="M160 72C168 102 184 118 214 126C184 134 168 150 160 180C152 150 136 134 106 126C136 118 152 102 160 72Z"
      stroke="currentColor"
      strokeWidth="0.85"
      strokeOpacity="0.25"
    />
  </svg>
);

/**
 * Arched / notched antique-gold bordered card container matching the 4 homepage collection cards.
 */
export const ArchCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div className={`bennyz-arch-card overflow-hidden ${className}`}>
    {/* Corner gold notch ornaments */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-brand-gold/75 rounded-tl-sm z-10"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-brand-gold/75 rounded-tr-sm z-10"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-brand-gold/75 rounded-bl-sm z-10"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-brand-gold/75 rounded-br-sm z-10"
    />
    {children}
  </div>
);
