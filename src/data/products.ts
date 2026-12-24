import { CollectionCardMeta, CollectionKey, LookbookLook, Product, ProductImageAsset } from '../types';
import { CATALOG_CONFIG } from './catalog.config';
import { getProductStory } from './productStories';
import { SPEC_PLACEHOLDERS } from './siteConfig';

export const PRODUCTS: Product[] = CATALOG_CONFIG.map((item) => ({
  id: item.id,
  slug: item.slug,
  sku: item.sku,
  name: item.name,
  tagline: item.tagline,
  price: item.priceInr,
  priceConfirmed: item.priceConfirmed,
  description: item.description,
  story: getProductStory(item.slug, item.name, item.collection),
  artworkNotes: item.artworkNotes,
  fitNotes: item.fitNotes,
  collection: item.collection,
  collectionTagline: item.collectionSubtitle,
  isCollectionPlaceholder: item.isCollectionPlaceholder,
  colors: [
    {
      name: item.colourName,
      hex: item.colourHex,
      code: item.colourCode,
    },
  ],
  defaultColor: {
    name: item.colourName,
    hex: item.colourHex,
    code: item.colourCode,
  },
  availableSizes: item.availableSizes,
  images: {
    front: item.images.front,
    back: item.images.back,
    details: item.images.details,
  },
  specifications: {
    fabricWeight: SPEC_PLACEHOLDERS.fabricWeight,
    composition: SPEC_PLACEHOLDERS.composition,
    weave: SPEC_PLACEHOLDERS.weave,
    fitSummary: SPEC_PLACEHOLDERS.fitSummary,
    origin: SPEC_PLACEHOLDERS.origin,
    careInstructions: SPEC_PLACEHOLDERS.careInstructions,
  },
  isNewArrival: item.isNewArrival,
  isBestseller: item.isBestseller,
  releaseTag: item.releaseTag,
}));

export const COLLECTION_CARDS: CollectionCardMeta[] = CATALOG_CONFIG.map((item) => ({
  key: item.collection,
  title: item.collectionTitle,
  subtitle: item.collectionSubtitle,
  productSlug: item.slug,
  image: item.collection === 'OLD SCHOOL' ? item.images.front : item.images.back,
  isPlaceholder: item.isCollectionPlaceholder,
  placeholderNote: item.collectionPlaceholderNote,
}));

export function getCollectionShowcaseImage(
  collection: CollectionKey,
  product: Product
): ProductImageAsset {
  // Old School (Sundayclub / Sunday Ivory) carries its main graphic on the front; back is plain.
  if (collection === 'OLD SCHOOL') {
    return product.images.front;
  }
  return product.images.back?.src ? product.images.back : product.images.front;
}

export function resolveCollectionCards(
  cards: CollectionCardMeta[],
  products: Product[],
  provider: 'local' | 'shopify'
): CollectionCardMeta[] {
  if (provider !== 'shopify') return cards;
  return cards.map((col) => {
    const match = products.find((p) => p.collection === col.key);
    if (!match) return col;
    return {
      ...col,
      productSlug: match.slug,
      image: getCollectionShowcaseImage(col.key, match),
      isPlaceholder: false,
    };
  });
}

const LOOK_COLLECTION_MAP: Array<{ matchPrefix: string; collection: CollectionKey }> = [
  { matchPrefix: 'PREMIUM', collection: 'PREMIUM' },
  { matchPrefix: 'SOFT', collection: 'SOFT' },
  { matchPrefix: 'VINTAGE', collection: 'VINTAGE' },
  { matchPrefix: 'OLD SCHOOL', collection: 'OLD SCHOOL' },
];

export function resolveLookbookLooks(
  looks: LookbookLook[],
  products: Product[],
  provider: 'local' | 'shopify'
): LookbookLook[] {
  if (provider !== 'shopify') return looks;
  return looks.map((look) => {
    const mapping = LOOK_COLLECTION_MAP.find((m) =>
      look.edition.toUpperCase().startsWith(m.matchPrefix)
    );
    if (!mapping) return look;
    const match = products.find((p) => p.collection === mapping.collection);
    if (!match) return look;
    return {
      ...look,
      image: getCollectionShowcaseImage(mapping.collection, match),
      edition: `${mapping.collection} COLLECTION`,
      stylingNotes:
        mapping.collection === 'OLD SCHOOL'
          ? `Clean varsity typography chest print with plain cream back — ${match.name}.`
          : look.stylingNotes,
      taggedProductIds: [match.id],
    };
  });
}

export const LOOKBOOK_LOOKS: LookbookLook[] = [
  {
    id: 'look-time-moves',
    title: 'Time Moves, Style Stays',
    edition: 'PREMIUM COLLECTION',
    setting: 'Forest Green & Antique Gold',
    image: CATALOG_CONFIG[0].images.back,
    caption: 'Antique Roman-numeral clock framed by vintage peonies on deep Forest Green.',
    taggedProductIds: ['time-moves-forest'],
    stylingNotes: 'Detailed with the woven NN floral chest crest and "DREAM BIG. STAY REAL." neck label.',
  },
  {
    id: 'look-cool-blue',
    title: 'Garden Arch — Sky Blue',
    edition: 'SOFT COLLECTION',
    setting: 'Floral Arch & Script',
    image: CATALOG_CONFIG[1].images.back,
    caption: 'Rose-covered stone archway overlooking coastal cypresses with "WEAR THE VIBES" below.',
    taggedProductIds: ['cool-blue-floral'],
    stylingNotes: 'Balanced by floral-entwined BENNYZ chest typography on crisp Sky Blue.',
  },
  {
    id: 'look-bollywood',
    title: 'Har Shehar Ek Kahani',
    edition: 'VINTAGE COLLECTION',
    setting: 'Mumbai Retro Cinema',
    image: CATALOG_CONFIG[2].images.back,
    caption: 'Retro Bombay cinema artwork paired with red hibiscus and distressed Bennyz script.',
    taggedProductIds: ['bollywood-black'],
    stylingNotes: 'Crafted in washed black with matching front script crest.',
  },
  {
    id: 'look-sunday',
    title: 'Sunday Classic — Warm Ivory',
    edition: 'OLD SCHOOL (PLACEHOLDER)',
    setting: 'Clean Varsity Type',
    image: CATALOG_CONFIG[3].images.front,
    caption: 'Bold crimson stacked "Sunday" chest print on warm ivory with a clean plain back.',
    taggedProductIds: ['sunday-ivory'],
    stylingNotes: 'Currently featured as placeholder artwork for the upcoming Old School drop.',
  },
];
