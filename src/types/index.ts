export type CollectionKey = 'PREMIUM' | 'SOFT' | 'VINTAGE' | 'OLD SCHOOL';

export type ProductSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export const STANDARD_SIZES: ProductSize[] = ['S', 'M', 'L', 'XL', 'XXL'];

export interface ProductColor {
  name: string;
  hex: string;
  code: string;
}

export interface ProductImageAsset {
  src: string;
  width: number;
  height: number;
  alt: string;
  label?: string;
}

export interface ProductSpecification {
  fabricWeight: string;
  composition: string;
  weave: string;
  fitSummary: string;
  origin: string;
  careInstructions: string[];
}

export interface ProductImages {
  front: ProductImageAsset;
  back: ProductImageAsset;
  details: ProductImageAsset[];
}

export interface ProductStory {
  title: string;
  quote?: string;
  paragraphs: string[];
  tagline?: string;
  footer?: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  tagline: string;
  price: number;
  priceConfirmed: boolean;
  description: string;
  descriptionHtml?: string;
  story?: ProductStory;
  artworkNotes: string;
  fitNotes: string;
  collection: CollectionKey;
  collectionTagline: string;
  isCollectionPlaceholder?: boolean;
  colors: ProductColor[];
  defaultColor: ProductColor;
  availableSizes: ProductSize[];
  unavailableSizes?: ProductSize[];
  images: ProductImages;
  specifications: ProductSpecification;
  isNewArrival: boolean;
  isBestseller: boolean;
  releaseTag: string;
  /** Optional Shopify Variant GIDs keyed by `${colorCode}-${size}` or `${size}` when Shopify is active */
  shopifyVariantIds?: Record<string, string>;
  /** Optional Shopify Variant prices (INR) keyed by `${colorCode}-${size}` or `${size}` */
  shopifyVariantPrices?: Record<string, number>;
}

export interface CartItem {
  id: string; // productId + color.code + size
  productId: string;
  slug: string;
  name: string;
  price: number;
  color: ProductColor;
  size: ProductSize;
  quantity: number;
  image: string;
  collection: CollectionKey;
  /** Optional Shopify line / variant IDs when Shopify Storefront cart is active */
  shopifyLineId?: string;
  shopifyVariantId?: string;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  apartment?: string;
  city: string;
  state: string;
  pinCode: string;
}

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod';

export interface CollectionCardMeta {
  key: CollectionKey;
  title: string;
  subtitle: string;
  productSlug: string;
  image: ProductImageAsset;
  isPlaceholder?: boolean;
  placeholderNote?: string;
}

export interface LookbookLook {
  id: string;
  title: string;
  edition: string;
  setting: string;
  image: ProductImageAsset;
  caption: string;
  taggedProductIds: string[];
  stylingNotes: string;
}
