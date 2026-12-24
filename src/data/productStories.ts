import type { CollectionKey, ProductStory } from '../types';

const TIMELESS_STORY: ProductStory = {
  title: 'TIMELESS — A Bennyz Story',
  quote: '“Time moves, style stays.”',
  paragraphs: [
    'Inspired by vintage luxury and the beauty of nature, Timeless brings together an antique clock and blooming flowers.',
    'The clock represents the passing of time, while the flowers symbolize beauty and elegance. The deep bottle-green fabric and vintage artwork create a rich, classic look.',
    'Timeless is a tribute to those who believe true style never goes out of fashion.',
  ],
  tagline: 'Timeless — Wear the moment.',
  footer: 'BENNYZ — Every Design Has a Story.',
};

const STORY_BY_SLUG: Record<string, ProductStory> = {
  'timeless-bottle-green-oversized-t-shirt': TIMELESS_STORY,
  'time-moves-forest': TIMELESS_STORY,
};

export function getProductStory(slug: string, title: string, collection: CollectionKey): ProductStory | undefined {
  const bySlug = STORY_BY_SLUG[slug.toLowerCase()];
  if (bySlug) return bySlug;

  if (collection === 'PREMIUM' || title.toUpperCase().includes('TIMELESS')) {
    return TIMELESS_STORY;
  }

  return undefined;
}
