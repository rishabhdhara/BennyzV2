import type { CollectionKey, ProductSize } from '../types';

export interface CatalogImageConfig {
  src: string;
  width: number;
  height: number;
  alt: string;
  label?: string;
}

export interface CatalogItemConfig {
  id: string;
  slug: string;
  sku: string;
  name: string;
  collection: CollectionKey;
  collectionTitle: string;
  collectionSubtitle: string;
  isCollectionPlaceholder?: boolean;
  collectionPlaceholderNote?: string;
  colourName: string;
  colourHex: string;
  colourCode: string;
  priceInr: number;
  priceConfirmed: boolean;
  tagline: string;
  description: string;
  artworkNotes: string;
  fitNotes: string;
  availableSizes: ProductSize[];
  isNewArrival: boolean;
  isBestseller: boolean;
  releaseTag: string;
  images: {
    front: CatalogImageConfig;
    back: CatalogImageConfig;
    details: CatalogImageConfig[];
  };
}

/**
 * Single source of truth for the BENNYZ catalogue (IDs, slugs, INR prices, and verified WebP images).
 * Run `npm run sync:pricing` whenever prices, IDs, or names change to regenerate `api/_lib/pricing.generated.ts`.
 */
export const CATALOG_CONFIG: CatalogItemConfig[] = [
  {
    id: 'time-moves-forest',
    slug: 'time-moves-forest',
    sku: 'BZ-PRM-01',
    name: 'Time Moves Forest Green Tee',
    collection: 'PREMIUM',
    collectionTitle: 'Premium',
    collectionSubtitle: 'Timeless Elegance. In Every Detail.',
    colourName: 'Forest Green',
    colourHex: '#0F2A1D',
    colourCode: 'FGR',
    priceInr: 999,
    priceConfirmed: true, // Synced with Shopify live Storefront price (S–L ₹999, XL ₹1,049)
    tagline: 'Timeless elegance in every detail — antique clock & botanical back print.',
    description:
      'Deep forest green tee featuring the NN floral chest crest on the front and the signature antique Roman-numeral clock framed by peonies on the back, finished with the "TIME MOVES, STYLE STAYS." motto.',
    artworkNotes:
      'Front: NN crest intertwined with roses. Back: antique clock with peonies and script wordmark. Neck label: "DREAM BIG. STAY REAL."',
    fitNotes: '[confirm with brand]',
    availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
    isNewArrival: true,
    isBestseller: true,
    releaseTag: 'PREMIUM',
    images: {
      front: {
        src: '/images/products/time-moves-forest-front.webp',
        width: 656,
        height: 715,
        alt: 'Time Moves Forest Green Tee — front view with NN floral chest crest',
        label: 'Front View',
      },
      back: {
        src: '/images/products/time-moves-forest-back.webp',
        width: 656,
        height: 715,
        alt: 'Time Moves Forest Green Tee — back view with antique clock and peonies print',
        label: 'Back View',
      },
      details: [
        {
          src: '/images/products/time-moves-forest-detail-1.webp',
          width: 405,
          height: 474,
          alt: 'Time Moves Forest Green Tee — close-up of NN rose chest crest',
          label: 'Chest Crest Detail',
        },
        {
          src: '/images/products/time-moves-forest-detail-2.webp',
          width: 355,
          height: 474,
          alt: 'Time Moves Forest Green Tee — woven NN collar neck label detail',
          label: 'Neck Label Detail',
        },
        {
          src: '/images/products/time-moves-forest-detail-3.webp',
          width: 542,
          height: 474,
          alt: 'Time Moves Forest Green Tee — close-up of antique clock and peony back print',
          label: 'Back Artwork Detail',
        },
      ],
    },
  },
  {
    id: 'cool-blue-floral',
    slug: 'cool-blue-floral',
    sku: 'BZ-SFT-02',
    name: 'Cool Blue Floral Tee',
    collection: 'SOFT',
    collectionTitle: 'Soft',
    collectionSubtitle: 'Dream Bigger. Wear Better.',
    colourName: 'Sky Blue',
    colourHex: '#84B7D7',
    colourCode: 'SKY',
    priceInr: 899,
    priceConfirmed: true, // Synced with Shopify live Storefront price (S–L ₹899, XL ₹949)
    tagline: 'Dream bigger, wear better — botanical arch & script back artwork.',
    description:
      'Sky blue tee pairing floral serif BENNYZ lettering across the chest with a sunlit rose-covered stone archway and "WEAR THE VIBES" script wordmark across the back.',
    artworkNotes:
      'Front: floral-entwined BENNYZ serif lettering. Back: rose-covered stone arch overlooking a coastal hillside with script wordmark and "WEAR THE VIBES".',
    fitNotes: '[confirm with brand]',
    availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
    isNewArrival: true,
    isBestseller: false,
    releaseTag: 'SOFT',
    images: {
      front: {
        src: '/images/products/cool-blue-floral-front.webp',
        width: 768,
        height: 1024,
        alt: 'Cool Blue Floral Tee — front view with floral BENNYZ chest typography',
        label: 'Front View',
      },
      back: {
        src: '/images/products/cool-blue-floral-back.webp',
        width: 768,
        height: 1024,
        alt: 'Cool Blue Floral Tee — back view with rose-covered stone arch and WEAR THE VIBES',
        label: 'Back View',
      },
      details: [], // No detail shots supplied in public/images/products/manifest.json
    },
  },
  {
    id: 'bollywood-black',
    slug: 'bollywood-black',
    sku: 'BZ-VTG-03',
    name: 'Vintage Bollywood Black Tee',
    collection: 'VINTAGE',
    collectionTitle: 'Vintage',
    collectionSubtitle: 'Old Vibes. Forever Cool.',
    colourName: 'Black',
    colourHex: '#151515',
    colourCode: 'BLK',
    priceInr: 999,
    priceConfirmed: true, // Synced with Shopify live Storefront price (S–L ₹999, XL ₹1,049)
    tagline: 'Old vibes, forever cool — classic cinema & Bombay nostalgia.',
    description:
      'Washed black tee celebrating vintage Indian cinema with distressed retro script Bennyz lettering at the chest and a full-back classic film poster composition with Devanagari "हर शहर एक कहानी" typography.',
    artworkNotes:
      'Front: distressed gold-and-burgundy Bennyz chest script. Back: retro cinema portrait, film strip, red hibiscus florals, and Hindi tagline.',
    fitNotes: '[confirm with brand]',
    availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
    isNewArrival: true,
    isBestseller: true,
    releaseTag: 'VINTAGE',
    images: {
      front: {
        src: '/images/products/bollywood-black-front.webp',
        width: 656,
        height: 715,
        alt: 'Vintage Bollywood Black Tee — front view with retro Bennyz chest script',
        label: 'Front View',
      },
      back: {
        src: '/images/products/bollywood-black-back.webp',
        width: 656,
        height: 715,
        alt: 'Vintage Bollywood Black Tee — back view with vintage cinema artwork and Hindi text',
        label: 'Back View',
      },
      details: [
        {
          src: '/images/products/bollywood-black-detail-1.webp',
          width: 603,
          height: 474,
          alt: 'Vintage Bollywood Black Tee — close-up of distressed Bennyz script chest print',
          label: 'Script Print Detail',
        },
        {
          src: '/images/products/bollywood-black-detail-2.webp',
          width: 704,
          height: 474,
          alt: 'Vintage Bollywood Black Tee — close-up of vintage cinema back print & collar label',
          label: 'Artwork & Label Detail',
        },
      ],
    },
  },
  {
    id: 'sunday-ivory',
    slug: 'sunday-ivory',
    sku: 'BZ-OLD-04',
    name: 'Sunday Ivory Tee',
    collection: 'OLD SCHOOL',
    collectionTitle: 'Old School',
    collectionSubtitle: 'Classic. Always.',
    isCollectionPlaceholder: true,
    collectionPlaceholderNote:
      'Old School collection photography (varsity / crest edition) is pending; Sunday Ivory Tee is featured here as a placeholder.',
    colourName: 'Ivory',
    colourHex: '#EDE2CB',
    colourCode: 'IVR',
    priceInr: 899,
    priceConfirmed: true, // Synced with Shopify live Storefront price (S–L ₹899, XL ₹949)
    tagline: 'Classic varsity spirit — bold crimson Sunday print on warm ivory.',
    description:
      'Warm ivory tee featuring bold crimson stacked "Sunday" chest typography anchored by the Bennyz® mark and a clean, unprinted back.',
    artworkNotes:
      'Front: bold red "Sunday" chest print with Bennyz® signature. Back: plain ivory back.',
    fitNotes: '[confirm with brand]',
    availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
    isNewArrival: true,
    isBestseller: false,
    releaseTag: 'OLD SCHOOL',
    images: {
      front: {
        src: '/images/products/sunday-ivory-front.webp',
        width: 656,
        height: 715,
        alt: 'Sunday Ivory Tee — front view with bold red Sunday print',
        label: 'Front View',
      },
      back: {
        src: '/images/products/sunday-ivory-back.webp',
        width: 656,
        height: 715,
        alt: 'Sunday Ivory Tee — plain ivory back view',
        label: 'Back View (Plain)',
      },
      details: [
        {
          src: '/images/products/sunday-ivory-detail-1.webp',
          width: 437,
          height: 474,
          alt: 'Sunday Ivory Tee — close-up of crimson Sunday front print',
          label: 'Front Print Detail',
        },
        {
          src: '/images/products/sunday-ivory-detail-2.webp',
          width: 413,
          height: 474,
          alt: 'Sunday Ivory Tee — woven collar neck tag detail',
          label: 'Neck Label Detail',
        },
        {
          src: '/images/products/sunday-ivory-detail-3.webp',
          width: 462,
          height: 474,
          alt: 'Sunday Ivory Tee — fabric texture and stitching detail',
          label: 'Fabric & Hem Detail',
        },
      ],
    },
  },
];
