import React from 'react';

interface BennyzLogoProps {
  variant?: 'ivory' | 'gold' | 'dark' | 'light' | 'ink';
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  height?: number;
}

const SIZE_CLASSES: Record<NonNullable<BennyzLogoProps['size']>, string> = {
  sm: 'text-2xl sm:text-3xl',
  md: 'text-3xl sm:text-4xl',
  lg: 'text-4xl sm:text-5xl',
  hero: 'text-6xl sm:text-7xl lg:text-8xl',
};

const COLOR_CLASSES: Record<NonNullable<BennyzLogoProps['variant']>, string> = {
  ivory: 'text-brand-ivory',
  light: 'text-brand-ivory',
  gold: 'text-brand-gold',
  dark: 'text-brand-bg',
  ink: 'text-neutral-900',
};

/**
 * Official BENNYZ script wordmark rendered via Google Fonts ("Great Vibes").
 */
export const BennyzLogo: React.FC<BennyzLogoProps> = ({
  variant = 'ivory',
  className = '',
  size = 'md',
}) => {
  return (
    <span
      className={`wordmark-script inline-block leading-none select-none font-normal ${SIZE_CLASSES[size]} ${COLOR_CLASSES[variant]} ${className}`}
    >
      Bennyz
    </span>
  );
};

/**
 * Official BENNYZ NN collar-crest monogram PNG (used for neck-label details).
 */
export const BennyzMonogram: React.FC<{
  variant?: 'dark' | 'light' | 'gold';
  className?: string;
  height?: number;
}> = ({ variant = 'gold', className = '', height = 32 }) => {
  const srcMap = {
    dark: '/logo-crest-dark.png',
    light: '/logo-crest-light.png',
    gold: '/logo-crest-gold.png',
  };
  return (
    <img
      src={srcMap[variant]}
      alt="BENNYZ Crest Monogram"
      width={height}
      height={height}
      style={{ height: `${height}px`, width: 'auto' }}
      className={`object-contain select-none ${className}`}
      draggable={false}
    />
  );
};
