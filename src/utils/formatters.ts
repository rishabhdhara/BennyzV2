export const sanitizeRedirectPath = (
  raw: string | null | undefined,
  fallback = '/account'
): string => {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    /[\r\n]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
};

export const isSafeShopifyCheckoutUrl = (raw: string | null | undefined): boolean => {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const configuredStore = ((import.meta.env.VITE_SHOPIFY_STORE_DOMAIN as string | undefined) || '')
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, '')
      .toLowerCase();
    return (
      host === configuredStore ||
      host === 'myshopify.com' ||
      host.endsWith('.myshopify.com') ||
      host === 'shopify.com' ||
      host.endsWith('.shopify.com') ||
      host === 'shop.app' ||
      host.endsWith('.shop.app') ||
      (typeof window !== 'undefined' && host === window.location.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
};

export const isOrderCancellationEligible = (orderStatus: string | null | undefined): boolean => {
  const s = (orderStatus || '').trim().toLowerCase();
  if (!s) return true;
  return !['cancelled', 'canceled', 'delivered', 'fulfilled', 'shipped', 'out_for_delivery'].includes(s);
};

export const buildCancellationMailto = (
  supportEmail: string,
  orderNumber: string,
  reason: string,
  customerEmail?: string,
  note?: string
): string => {
  const subject = encodeURIComponent(`[BENNYZ] Order Cancellation Request — ${orderNumber}`);
  const lines = [
    `Order Number: ${orderNumber}`,
    customerEmail ? `Account Email: ${customerEmail}` : '',
    `Reason: ${reason}`,
    note?.trim() ? `Additional Details: ${note.trim()}` : '',
    '',
    'Please cancel this order prior to dispatch and confirm.',
  ].filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== ''));
  return `mailto:${supportEmail}?subject=${subject}&body=${encodeURIComponent(lines.join('\n'))}`;
};

export const formatPrice = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export interface PinCodeResult {
  valid: boolean;
  area?: string;
  city?: string;
  state?: string;
  deliveryDays?: string;
  isCodAvailable?: boolean;
  message?: string;
}

interface PostalPincodeOffice {
  Name?: string;
  BranchType?: string;
  DeliveryStatus?: string;
  District?: string;
  Block?: string;
  State?: string;
}

interface PostalPincodeApiResponse {
  Status?: string;
  Message?: string;
  PostOffice?: PostalPincodeOffice[] | null;
}

const pinLookupCache = new Map<string, PinCodeResult>();

function estimateDeliveryDays(pin: string): string {
  const prefix = pin.substring(0, 2);
  if (['11', '40', '41'].includes(prefix)) {
    return '2 – 3 Business Days (Estimated)';
  }
  if (['12', '13', '14', '38', '39', '50', '56', '60'].includes(prefix)) {
    return '2 – 4 Business Days (Estimated)';
  }
  if (['30', '31', '32', '33', '34', '42', '43', '44', '51', '52', '53', '57', '58', '61', '62', '63', '64', '70', '71', '72', '73'].includes(prefix)) {
    return '3 – 5 Business Days (Estimated)';
  }
  return '4 – 6 Business Days (Estimated)';
}

export const checkIndianPinCode = (pin: string): PinCodeResult => {
  const clean = pin.trim();
  if (!/^\d{6}$/.test(clean)) {
    return {
      valid: false,
      message: 'Please enter a valid 6-digit Indian PIN code.',
    };
  }

  const prefix = clean.substring(0, 2);
  let state = 'India';
  let city = 'Regional Service Hub';
  const deliveryDays = estimateDeliveryDays(clean);

  if (['11'].includes(prefix)) {
    state = 'Delhi';
    city = 'New Delhi';
  } else if (['12', '13', '14'].includes(prefix)) {
    state = 'Haryana / Punjab';
    city = 'Gurugram / Chandigarh';
  } else if (['40', '41', '42', '43', '44'].includes(prefix)) {
    state = 'Maharashtra';
    city = 'Mumbai / Pune';
  } else if (['56', '57', '58'].includes(prefix)) {
    state = 'Karnataka';
    city = 'Bengaluru';
  } else if (['60', '61', '62', '63', '64'].includes(prefix)) {
    state = 'Tamil Nadu';
    city = 'Chennai / Coimbatore';
  } else if (['50', '51', '52', '53'].includes(prefix)) {
    state = 'Telangana / Andhra Pradesh';
    city = 'Hyderabad';
  } else if (['70', '71', '72', '73'].includes(prefix)) {
    state = 'West Bengal';
    city = 'Kolkata';
  } else if (['30', '31', '32', '33', '34'].includes(prefix)) {
    state = 'Rajasthan';
    city = 'Jaipur';
  } else if (['38', '39'].includes(prefix)) {
    state = 'Gujarat';
    city = 'Ahmedabad';
  }

  return {
    valid: true,
    city,
    state,
    deliveryDays,
    isCodAvailable: true,
    message: `Delivery serviceable to ${city}, ${state}. Estimated timeline: ${deliveryDays}.`,
  };
};

/**
 * Fetches exact locality, district/city, and state for an Indian 6-digit PIN code via India Post API,
 * falling back to regional prefix estimation only if the network request fails or times out.
 */
export const fetchIndianPinCode = async (pin: string): Promise<PinCodeResult> => {
  const clean = pin.trim();
  if (!/^\d{6}$/.test(clean)) {
    return {
      valid: false,
      message: 'Please enter a valid 6-digit Indian PIN code.',
    };
  }

  const cached = pinLookupCache.get(clean);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);

  try {
    const resp = await fetch(`https://api.postalpincode.in/pincode/${clean}`, {
      signal: controller.signal,
    });
    if (!resp.ok) {
      return checkIndianPinCode(clean);
    }

    const payload = (await resp.json()) as PostalPincodeApiResponse[];
    const entry = Array.isArray(payload) ? payload[0] : undefined;
    if (!entry) {
      return checkIndianPinCode(clean);
    }

    if (entry.Status === 'Error' || !entry.PostOffice || entry.PostOffice.length === 0) {
      const invalidRes: PinCodeResult = {
        valid: false,
        message: `PIN code ${clean} was not found. Please check and enter a valid 6-digit Indian PIN code.`,
      };
      pinLookupCache.set(clean, invalidRes);
      return invalidRes;
    }

    const office =
      entry.PostOffice.find((p) => p.DeliveryStatus === 'Delivery') ||
      entry.PostOffice.find((p) => /head post office/i.test(p.BranchType || '')) ||
      entry.PostOffice[0];

    const area = (office.Name || '').trim();
    const block = (office.Block || '').trim();
    const district = (office.District || '').trim();
    const state = (office.State || '').trim() || 'India';
    const city = district || (block && block.toUpperCase() !== 'NA' ? block : '') || area || 'India';
    const deliveryDays = estimateDeliveryDays(clean);
    const locationLabel =
      area && area.toLowerCase() !== city.toLowerCase() ? `${area}, ${city}` : city;

    const result: PinCodeResult = {
      valid: true,
      area: area || undefined,
      city,
      state,
      deliveryDays,
      isCodAvailable: true,
      message: `Delivery serviceable to ${locationLabel}, ${state}. Estimated timeline: ${deliveryDays}.`,
    };
    pinLookupCache.set(clean, result);
    return result;
  } catch {
    return checkIndianPinCode(clean);
  } finally {
    window.clearTimeout(timer);
  }
};
