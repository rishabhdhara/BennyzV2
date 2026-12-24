import { SPEC_PLACEHOLDERS } from '../../data/siteConfig';
import { getProductStory } from '../../data/productStories';
import { parseProductDescription } from '../../utils/productCopy';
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
  const collectionTitles = (node.collections?.edges.map((e) => e.node.title.toUpperCase()) || []);
  for (const title of collectionTitles) {
    const exact = VALID_COLLECTIONS.find((c) => title.includes(c));
    if (exact) return exact;
  }

  const identity = `${node.title} ${node.handle} ${node.productType} ${node.tags.join(' ')}`.toUpperCase();
  if (identity.includes('TIMELESS') || identity.includes('BOTTLE GREEN') || identity.includes('FOREST')) {
    return 'PREMIUM';
  }
  if (identity.includes('BLOOM') || identity.includes('SKY BLUE') || identity.includes('COOL BLUE') || identity.includes('FLORAL')) {
    return 'SOFT';
  }
  if (identity.includes('SUNDAY') || identity.includes('CREAM') || identity.includes('IVORY')) {
    return 'OLD SCHOOL';
  }
  if (identity.includes('LAST SHOW') || identity.includes('BOLLYWOOD')) {
    return 'VINTAGE';
  }

  for (const cand of [node.productType.toUpperCase(), ...node.tags.map((t) => t.toUpperCase())]) {
    const exact = VALID_COLLECTIONS.find((c) => cand.includes(c));
    if (exact) return exact;
  }

  return 'PREMIUM';
}

function mapImage(
  img: ShopifyImageNode | undefined,
  fallbackAlt: string,
  label?: string
): ProductImageAsset {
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

function inferColorNameFromProduct(node: ShopifyProductNode): string {
  const hay = `${node.title} ${node.tags.join(' ')} ${node.handle}`.toLowerCase();
  if (hay.includes('bottle green') || hay.includes('forest green')) return 'Bottle Green';
  if (hay.includes('sky blue') || hay.includes('cool blue')) return 'Sky Blue';
  if (hay.includes('cream')) return 'Cream';
  if (hay.includes('ivory')) return 'Ivory';
  if (hay.includes('black')) return 'Black';
  return 'Standard';
}

function colorHexFromName(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('bottle') || n.includes('forest') || n.includes('green')) return '#0F2A1D';
  if (n.includes('blue') || n.includes('sky')) return '#84B7D7';
  if (n.includes('black')) return '#151515';
  if (n.includes('cream') || n.includes('ivory')) return '#EDE2CB';
  return '#B69A68';
}

function cleanTagline(description: string, fallback: string): string {
  const trimmed = description.replace(/^Description\s+/i, '').trim();
  if (!trimmed) return fallback;
  const firstSentence = trimmed.split(/(?<=[.!?])\s+/)[0] || trimmed;
  return firstSentence.slice(0, 140);
}

export function mapShopifyProductToProduct(node: ShopifyProductNode): Product {
  const collection = normalizeCollection(node);
  const images = node.images.edges.map((e) => e.node);
  // In Shopify, THE LAST SHOW leads with its Bollywood back artwork (blk.jpg) before the chest-script front (blk2.jpg).
  const isBackUploadedFirst =
    images.length >= 2 &&
    /\/blk\.[^/]+$/i.test(images[0].url.split('?')[0]) &&
    /\/blk2\.[^/]+$/i.test(images[1].url.split('?')[0]);
  const frontSource = isBackUploadedFirst ? images[1] : images[0];
  const backSource = isBackUploadedFirst ? images[0] : images[1];

  const frontImg = mapImage(frontSource, `${node.title} — front view`, 'Front View');
  const backImg = backSource
    ? mapImage(backSource, `${node.title} — back view`, 'Back View')
    : frontImg;
  const detailImgs = images.slice(2).map((img, i) =>
    mapImage(img, `${node.title} — detail ${i + 1}`, `Detail ${i + 1}`)
  );

  const variants = node.variants.edges.map((e) => e.node);
  const firstPrice = Number(variants[0]?.price.amount || 0);
  const firstSku = variants[0]?.sku || node.handle.toUpperCase();

  const colorMap = new Map<string, ProductColor>();
  const sizeSet = new Set<ProductSize>();
  const availableSizeSet = new Set<ProductSize>();
  const shopifyVariantIds: Record<string, string> = {};
  const shopifyVariantPrices: Record<string, number> = {};

  const inferredColor = inferColorNameFromProduct(node);

  for (const v of variants) {
    const sizeOpt = v.selectedOptions
      .find((o) => o.name.toLowerCase() === 'size')
      ?.value.toUpperCase();
    const colorOpt =
      v.selectedOptions.find(
        (o) => o.name.toLowerCase() === 'color' || o.name.toLowerCase() === 'colour'
      )?.value || inferredColor;

    const size = STANDARD_SIZES.includes(sizeOpt as ProductSize) ? (sizeOpt as ProductSize) : 'M';
    sizeSet.add(size);
    if (v.availableForSale) {
      availableSizeSet.add(size);
    }

    const code = colorCodeFromName(colorOpt);
    if (!colorMap.has(code)) {
      colorMap.set(code, {
        name: colorOpt,
        hex: colorHexFromName(colorOpt),
        code,
      });
    }
    const variantPrice = Math.round(Number(v.price.amount || firstPrice || 0));
    shopifyVariantIds[`${code}-${size}`] = v.id;
    shopifyVariantIds[size] = v.id;
    shopifyVariantPrices[`${code}-${size}`] = variantPrice;
    shopifyVariantPrices[size] = variantPrice;
  }

  const colors = Array.from(colorMap.values());
  const availableSizes = STANDARD_SIZES.filter((s) => sizeSet.has(s));
  const unavailableSizes = availableSizes.filter((s) => !availableSizeSet.has(s));

  const hasNewTag = node.tags.some((t) => t.toLowerCase() === 'new' || t.toLowerCase() === 'new arrival');
  const hasBestsellerTag = node.tags.some((t) => t.toLowerCase() === 'bestseller');

  const cleanedDescription = node.description.replace(/^Description\s+/i, '').trim();
  const parsedCopy = parseProductDescription(cleanedDescription, node.descriptionHtml);
  const designSpec = parsedCopy.details.find((d) => /^design$/i.test(d.label));
  const artworkSummary = designSpec
    ? `${designSpec.value}${parsedCopy.features.length > 0 ? ` · ${parsedCopy.features.join(' · ')}` : ''}`
    : cleanedDescription;

  return {
    id: node.id,
    slug: node.handle,
    sku: firstSku,
    name: node.title,
    tagline: cleanTagline(node.description, `${collection} Collection`),
    price: Math.round(firstPrice),
    priceConfirmed: true,
    description: cleanedDescription,
    descriptionHtml: node.descriptionHtml,
    story: getProductStory(node.handle, node.title, collection),
    artworkNotes: artworkSummary,
    fitNotes: '[confirm with brand]',
    collection,
    collectionTagline: collection,
    colors:
      colors.length > 0
        ? colors
        : [{ name: inferredColor, hex: colorHexFromName(inferredColor), code: colorCodeFromName(inferredColor) }],
    defaultColor:
      colors[0] || {
        name: inferredColor,
        hex: colorHexFromName(inferredColor),
        code: colorCodeFromName(inferredColor),
      },
    availableSizes: availableSizes.length > 0 ? availableSizes : STANDARD_SIZES,
    unavailableSizes,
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
    // Default to true when Shopify products don't carry explicit new/bestseller tags yet
    isNewArrival: hasNewTag || true,
    isBestseller: hasBestsellerTag || collection === 'PREMIUM' || collection === 'VINTAGE',
    releaseTag: collection,
    shopifyVariantIds,
    shopifyVariantPrices,
  };
}

export function mapShopifyCartToCartItems(cart: ShopifyCart): CartItem[] {
  return cart.lines.edges.map(({ node }) => {
    const sizeOpt =
      node.merchandise.selectedOptions
        .find((o) => o.name.toLowerCase() === 'size')
        ?.value.toUpperCase() || 'L';
    const inferredColor = inferColorNameFromProduct({
      id: node.merchandise.product.id,
      handle: node.merchandise.product.handle,
      title: node.merchandise.product.title,
      description: '',
      productType: node.merchandise.product.productType,
      tags: node.merchandise.product.tags,
      images: { edges: [] },
      variants: { edges: [] },
    });
    const colorOpt =
      node.merchandise.selectedOptions.find(
        (o) => o.name.toLowerCase() === 'color' || o.name.toLowerCase() === 'colour'
      )?.value || inferredColor;
    const size = STANDARD_SIZES.includes(sizeOpt as ProductSize) ? (sizeOpt as ProductSize) : 'L';
    const collection = normalizeCollection({
      id: node.merchandise.product.id,
      handle: node.merchandise.product.handle,
      title: node.merchandise.product.title,
      description: '',
      productType: node.merchandise.product.productType,
      tags: node.merchandise.product.tags,
      images: { edges: [] },
      variants: { edges: [] },
    });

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
