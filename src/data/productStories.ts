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

const BLOOM_STORY: ProductStory = {
  title: 'BLOOM — A Bennyz Story',
  quote: '“A little escape from the ordinary.”',
  paragraphs: [
    'Inspired by the beauty of nature and vintage European architecture, Bloom takes you to a peaceful garden filled with flowers, blue skies and timeless elegance.',
    'The floral arch represents a gateway to another world, while the sky-blue fabric reflects calmness and freedom. The floral Bennyz typography adds a signature touch to the front.',
    'Bloom is a celebration of beauty, peace and growth.',
  ],
  footer: 'BENNYZ — Every Design Has a Story.',
};

const SUNDAYCLUB_STORY: ProductStory = {
  title: 'SUNDAY CLUB — A Bennyz Story',
  quote: '“Slow down. Enjoy the little things.”',
  paragraphs: [
    'Inspired by the peaceful feeling of a Sunday morning, Sunday Club celebrates slow mornings, good music and carefree moments.',
    'The warm cream fabric reflects comfort, while the bold red typography adds a touch of youthful energy.',
    "It's more than a T-shirt. It's a reminder to take a break from the busy world and enjoy the moment.",
  ],
  tagline: 'Sunday Club — Wear the weekend, every day.',
  footer: 'BENNYZ — Every Design Has a Story.',
};

const LAST_SHOW_STORY: ProductStory = {
  title: 'THE LAST SHOW — A Bennyz Story',
  quote: '“Some stories never leave the screen.”',
  paragraphs: [
    'Imagine an old cinema hall in Mumbai. The posters are fading, the projector is still running, and the audience is waiting for one final show.',
    'The lights go down. The reel begins. And suddenly, an entire era of Bollywood nostalgia comes alive.',
    'Inspired by the golden age of Indian cinema, The Last Show brings together the timeless charm of vintage movie posters, iconic expressions, old film reels, red hibiscus flowers and the cinematic streets of Mumbai.',
    'The deep black fabric represents the darkness of a cinema hall, while the warm, faded artwork captures the beauty of old-school Bollywood.',
    'Every element has a purpose. Every detail holds a memory.',
    "Because for a true Bollywood lover, cinema isn't just entertainment. It's an emotion, a culture, and a collection of stories that never grow old.",
    "The Last Show isn't just an oversized T-shirt.",
  ],
  tagline: "It's a tribute to the era when cinema had a soul.",
};

const STORY_BY_SLUG: Record<string, ProductStory> = {
  'timeless-bottle-green-oversized-t-shirt': TIMELESS_STORY,
  'time-moves-forest': TIMELESS_STORY,
  'bloom-sky-blue-oversized-t-shirt': BLOOM_STORY,
  'cool-blue-floral': BLOOM_STORY,
  'sundayclub-cream-oversized-t-shirt': SUNDAYCLUB_STORY,
  'sunday-ivory': SUNDAYCLUB_STORY,
  'the-last-show-black-oversized-t-shirt': LAST_SHOW_STORY,
  'bollywood-black': LAST_SHOW_STORY,
};

export function getProductStory(
  slug: string,
  title: string,
  collection: CollectionKey
): ProductStory | undefined {
  const bySlug = STORY_BY_SLUG[slug.toLowerCase()];
  if (bySlug) return bySlug;

  const upperTitle = title.toUpperCase();
  if (collection === 'PREMIUM' || upperTitle.includes('TIMELESS')) return TIMELESS_STORY;
  if (collection === 'SOFT' || upperTitle.includes('BLOOM')) return BLOOM_STORY;
  if (collection === 'OLD SCHOOL' || upperTitle.includes('SUNDAY')) return SUNDAYCLUB_STORY;
  if (collection === 'VINTAGE' || upperTitle.includes('LAST SHOW')) return LAST_SHOW_STORY;

  return undefined;
}
