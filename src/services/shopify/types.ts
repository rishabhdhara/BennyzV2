export type CommerceProviderMode = 'local' | 'shopify';

export interface ShopifyMoney {
  amount: string;
  currencyCode: string;
}

export interface ShopifyImageNode {
  url: string;
  altText: string | null;
  width: number | null;
  height: number | null;
}

export interface ShopifySelectedOption {
  name: string;
  value: string;
}

export interface ShopifyProductVariantNode {
  id: string;
  title: string;
  sku: string | null;
  availableForSale: boolean;
  price: ShopifyMoney;
  selectedOptions: ShopifySelectedOption[];
}

export interface ShopifyProductNode {
  id: string;
  handle: string;
  title: string;
  description: string;
  descriptionHtml?: string;
  productType: string;
  tags: string[];
  collections?: {
    edges: Array<{ node: { handle: string; title: string } }>;
  };
  images: {
    edges: Array<{ node: ShopifyImageNode }>;
  };
  variants: {
    edges: Array<{ node: ShopifyProductVariantNode }>;
  };
}

export interface ShopifyCollectionNode {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: ShopifyImageNode | null;
  products: {
    edges: Array<{ node: ShopifyProductNode }>;
  };
}

export interface ShopifyCartLineNode {
  id: string;
  quantity: number;
  merchandise: {
    id: string;
    title: string;
    selectedOptions: ShopifySelectedOption[];
    price: ShopifyMoney;
    product: {
      id: string;
      handle: string;
      title: string;
      productType: string;
      tags: string[];
      featuredImage: ShopifyImageNode | null;
    };
  };
}

export interface ShopifyCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: {
    subtotalAmount: ShopifyMoney;
    totalAmount: ShopifyMoney;
  };
  lines: {
    edges: Array<{ node: ShopifyCartLineNode }>;
  };
}

export interface ShopifyUserError {
  field?: string[] | null;
  message: string;
}
