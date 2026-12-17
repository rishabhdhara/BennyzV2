import { SPEC_PLACEHOLDERS } from '../../data/siteConfig';
import {
  CartItem,
  CollectionKey,
  Product,
  ProductColor,
  ProductImageAsset,
  ProductSize,
  STANDARD_SIZES,
} from '../../types';
import type { ShopifyCart, ShopifyImageNode, ShopifyProductNode } from './types';

const VALID_COLLECTIONS: CollectionKey[] = ['PREMIUM', 'SOFT', 'VINTAGE', 'OLD SCHOOL'];

function normalizeCollection(node: ShopifyProductNode): CollectionKey {
  const candidates = [
    ...(node.collections?.edges.map((e) => e.node.title.toUpperCase()) || []),
    node.productType.toUpperCase(),
    ...node.tags.map((t) => t.toUpperCase()),
  ];
  for (const cand of candidates) {
    const found = VALID_COLLECTIONS.find((c) => cand.includes(c));
    if (found) return found;
  }
  return 'PREMIUM';
}

function mapImage(img: ShopifyImageNode | undefined, fallbackAlt: string, label?: string): ProductImageAsset {
  return {
    src: img?.url || '',
    width: img?.width || 656,
    height: img?.height || 715,
    alt: img?.altText || fallbackAlt,
    label,
  };
}

function colorCodeFromName(name: string): string {
  const clean = name.replace(/[^A-Za-z]/g, '').toUpperCase();
  return (clean.slice(0, 3) || 'CLR').padEnd(3, 'X');
}

function colorHexFromName(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('forest') || n.includes('green')) return '#0F2A1D';
  if (n.includes('blue') || n.includes('sky')) return '#84B7D7';
  if (n.includes('black')) return '#151515';
  if (n.includes('ivory') || n.includes('cream')) return '#EDE2CB';
  return '#B69A68';
}

export function mapShopifyProductToProduct(node: ShopifyProductNode): Product {
  const collection = normalizeCollection(node);
  const images = node.images.edges.map((e) => e.node);
  const frontImg = mapImage(images[0], `${node.title} — front view`, 'Front View');
  const backImg = images[1]
    ? mapImage(images[1], `${node.title} — back view`, 'Back View')
    : frontImg;
  const detailImgs = images.slice(2).map((img, i) =>
    mapImage(img, `${node.title} — detail ${i + 1}`, `Detail ${i + 1}`)
  );

  const variants = node.variants.edges.map((e) => e.node);
  const firstPrice = Number(variants[0]?.price.amount || 0);
  const firstSku = variants[0]?.sku || node.handle.toUpperCase();

  const colorMap = new Map<string, ProductColor>();
  const sizeSet = new Set<ProductSize>();
  const shopifyVariantIds: Record<string, string> = {};

  for (const v of variants) {
    const sizeOpt = v.selectedOptions.find((o) => o.name.toLowerCase() === 'size')?.value.toUpperCase();
    const colorOpt =
      v.selectedOptions.find((o) => o.name.toLowerCase() === 'color' || o.name.toLowerCase() === 'colour')
        ?.value || 'Default';

    const size = STANDARD_SIZES.includes(sizeOpt as ProductSize) ? (sizeOpt as ProductSize) : 'M';
    sizeSet.add(size);

    const code = colorCodeFromName(colorOpt);
    if (!colorMap.has(code)) {
      colorMap.set(code, {
        name: colorOpt,
        hex: colorHexFromName(colorOpt),
        code,
      });
    }
    shopifyVariantIds[`${code}-${size}`] = v.id;
  }

  const colors = Array.from(colorMap.values());
  const availableSizes = STANDARD_SIZES.filter((s) => sizeSet.has(s));

  return {
    id: node.id,
    slug: node.handle,
    sku: firstSku,
    name: node.title,
    tagline: node.description.slice(0, 140) || `${collection} Collection`,
    price: Math.round(firstPrice),
    priceConfirmed: true,
    description: node.description,
    artworkNotes: node.description,
    fitNotes: '[confirm with brand]',
    collection,
    collectionTagline: collection,
    colors: colors.length > 0 ? colors : [{ name: 'Default', hex: '#B69A68', code: 'DEF' }],
    defaultColor: colors[0] || { name: 'Default', hex: '#B69A68', code: 'DEF' },
    availableSizes: availableSizes.length > 0 ? availableSizes : STANDARD_SIZES,
    images: {
      front: frontImg,
      back: backImg,
      details: detailImgs,
    },
    specifications: {
      fabricWeight: SPEC_PLACEHOLDERS.fabricWeight,
      composition: SPEC_PLACEHOLDERS.composition,
      weave: SPEC_PLACEHOLDERS.weave,
      fitSummary: SPEC_PLACEHOLDERS.fitSummary,
      origin: SPEC_PLACEHOLDERS.origin,
      careInstructions: SPEC_PLACEHOLDERS.careInstructions,
    },
    isNewArrival: node.tags.some((t) => t.toLowerCase() === 'new'),
    isBestseller: node.tags.some((t) => t.toLowerCase() === 'bestseller'),
    releaseTag: collection,
    shopifyVariantIds,
  };
}

export function mapShopifyCartToCartItems(cart: ShopifyCart): CartItem[] {
  return cart.lines.edges.map(({ node }) => {
    const sizeOpt =
      node.merchandise.selectedOptions.find((o) => o.name.toLowerCase() === 'size')?.value.toUpperCase() ||
      'L';
    const colorOpt =
      node.merchandise.selectedOptions.find(
        (o) => o.name.toLowerCase() === 'color' || o.name.toLowerCase() === 'colour'
      )?.value || 'Default';
    const size = STANDARD_SIZES.includes(sizeOpt as ProductSize) ? (sizeOpt as ProductSize) : 'L';
    const collection = VALID_COLLECTIONS.find((c) =>
      node.merchandise.product.productType.toUpperCase().includes(c)
    ) || 'PREMIUM';

    return {
      id: node.id,
      productId: node.merchandise.product.id,
      slug: node.merchandise.product.handle,
      name: node.merchandise.product.title,
      price: Math.round(Number(node.merchandise.price.amount || 0)),
      color: {
        name: colorOpt,
        hex: colorHexFromName(colorOpt),
        code: colorCodeFromName(colorOpt),
      },
      size,
      quantity: node.quantity,
      image: node.merchandise.product.featuredImage?.url || '',
      collection,
      shopifyLineId: node.id,
      shopifyVariantId: node.merchandise.id,
    };
  });
}
