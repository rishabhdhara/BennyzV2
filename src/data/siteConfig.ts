export interface AnnouncementConfig {
  enabled: boolean;
  message: string;
  ctaText?: string;
  ctaLink?: string;
}

export interface SocialLinkConfig {
  label: string;
  url: string;
}

export interface SizeChartRow {
  size: string;
  chestInches: string;
  chestCm: string;
  lengthInches: string;
  lengthCm: string;
  shoulderInches: string;
}

export const PLACEHOLDER_MARKER = '[confirm with brand]';

export const isPlaceholderValue = (value: string | undefined | null): boolean => {
  if (!value) return true;
  const trimmed = value.trim();
  return trimmed === '' || trimmed.includes(PLACEHOLDER_MARKER);
};

export const ANNOUNCEMENT_CONFIG: AnnouncementConfig = {
  enabled: true,
  message: 'BENNYZ · Est. 2025 · Shipping across India',
  ctaText: 'Explore Collection',
  ctaLink: '/shop',
};

/**
 * Central brand identity & editable configuration.
 * Values containing "[confirm with brand]" are treated as unconfirmed and hidden from customer views.
 */
export const BRAND_CONFIG = {
  name: 'BENNYZ',
  wordmarkLabel: 'Bennyz',
  tagline: 'WEAR THE VIBES',
  descriptor: 'CLOTHING · MENSWEAR · EST. 2025',
  establishedYear: 2025,
  city: 'Mumbai, India',
  shippingLabel: 'Shipping across India',
  supportEmail: 'hello@bennyz.in', // [confirm with brand]
  supportHours: 'Monday – Saturday, 10:00 AM – 6:30 PM IST', // [confirm with brand]
  currencySymbol: '₹',
  freeShippingThreshold: 1999,
  standardShippingFee: 99,
  // Social icons are rendered ONLY when verified URLs are added here.
  instagramHandle: '',
  instagramUrl: '',
  socialLinks: [] as SocialLinkConfig[],
  promoCodes: {
    EVERYDAY10: { percent: 10, description: '10% off your BENNYZ order' },
  },
};

/**
 * Garment specification placeholders — unconfirmed values MUST include "[confirm with brand]"
 * so product detail views omit unverified claims rather than showing placeholders to customers.
 */
export const SPEC_PLACEHOLDERS = {
  fabricWeight: '[confirm with brand]',
  composition: '[confirm with brand]',
  weave: '[confirm with brand]',
  fitSummary: '[confirm with brand]',
  origin: 'Mumbai, India', // Brand city; garment mill origin [confirm with brand]
  careInstructions: [
    'Machine wash cold, inside out, with similar colours',
    'Use mild detergent; do not bleach',
    'Line dry in shade to preserve print & shape',
    'Warm iron on reverse; do not iron directly on print',
  ],
  specNotice: '[confirm with brand]',
};

/**
 * Size chart data — keep marked "[confirm with brand]" until final graded garment specs arrive.
 * While marked as placeholder, the UI withholds unverified measurements from customers.
 */
export const SIZE_CHART_PLACEHOLDERS: {
  confirmed: boolean;
  note: string;
  rows: SizeChartRow[];
} = {
  confirmed: false,
  note: '[confirm with brand] Graded garment measurements (S–XXL) pending final mill spec sheet.',
  rows: [],
};
