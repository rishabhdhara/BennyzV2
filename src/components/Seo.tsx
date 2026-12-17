import React, { useEffect } from 'react';

interface SeoProps {
  title: string;
  description: string;
}

const DEFAULT_TITLE = 'BENNYZ — Wear The Vibes | Vintage-Inspired Streetwear & Menswear';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Updates per-page <title>, meta description, and Open Graph tags.
 */
export const Seo: React.FC<SeoProps> = ({ title, description }) => {
  useEffect(() => {
    const fullTitle = title.includes('BENNYZ') ? title : `${title} | BENNYZ`;
    document.title = fullTitle || DEFAULT_TITLE;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
  }, [title, description]);

  return null;
};
