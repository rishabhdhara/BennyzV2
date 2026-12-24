export interface ProductDetailRow {
  label: string;
  value: string;
}

export interface ParsedProductDescription {
  introParagraphs: string[];
  details: ProductDetailRow[];
  features: string[];
  closingLine?: string;
}

function cleanText(raw: string): string {
  return raw.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function parsePlainDescriptionFallback(description: string): ParsedProductDescription {
  const cleaned = cleanText(description.replace(/^Description\s+/i, ''));
  if (!cleaned) {
    return { introParagraphs: [], details: [], features: [] };
  }

  const detailsMatch = cleaned.match(/\bProduct Details\b/i);
  if (!detailsMatch || detailsMatch.index === undefined) {
    return { introParagraphs: [cleaned], details: [], features: [] };
  }

  const introRaw = cleaned.slice(0, detailsMatch.index).trim();
  const rest = cleaned.slice(detailsMatch.index + detailsMatch[0].length).trim();
  const featuresMatch = rest.match(/\bFeatures\b/i);

  const detailsRaw =
    featuresMatch && featuresMatch.index !== undefined
      ? rest.slice(0, featuresMatch.index).trim()
      : rest;
  const featuresRaw =
    featuresMatch && featuresMatch.index !== undefined
      ? rest.slice(featuresMatch.index + featuresMatch[0].length).trim()
      : '';

  const details: ProductDetailRow[] = [];
  const detailPattern =
    /\b(Brand|Colou?r|Fit|Fabric|Print|Design):\s*([\s\S]*?)(?=\b(?:Brand|Colou?r|Fit|Fabric|Print|Design):|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = detailPattern.exec(detailsRaw)) !== null) {
    const label = cleanText(m[1]);
    const value = cleanText(m[2]);
    if (label && value) {
      details.push({ label, value });
    }
  }

  const features: string[] = [];
  let closingLine: string | undefined;
  if (featuresRaw) {
    const closingMatch = featuresRaw.match(
      /((?:Bennyz\s*[—-]\s*)?Wear the (?:moment|vibes)\.?)$/i
    );
    const featureBody =
      closingMatch && closingMatch.index !== undefined
        ? featuresRaw.slice(0, closingMatch.index).trim()
        : featuresRaw;
    if (closingMatch) {
      closingLine = cleanText(closingMatch[1]);
    }
    if (featureBody) {
      const chunks = featureBody
        .split(/\s+(?=(?:Soft|Relaxed|Detailed|Bold|Vintage|Made)\b)/g)
        .map(cleanText)
        .filter(Boolean);
      features.push(...chunks);
    }
  }

  const introParagraphs = introRaw
    ? introRaw
        .split(/(?<=[.!?])\s+(?=[A-Z“"])/)
        .reduce<string[]>((acc, sentence) => {
          if (acc.length === 0) return [sentence];
          if (sentence.startsWith('Introducing ') || sentence.startsWith('Meet ') || sentence.startsWith('Designed ') || sentence.startsWith('Featuring ') || sentence.startsWith('Made ')) {
            acc.push(sentence);
          } else {
            acc[acc.length - 1] = `${acc[acc.length - 1]} ${sentence}`;
          }
          return acc;
        }, [])
    : [];

  return { introParagraphs, details, features, closingLine };
}

/**
 * Safely structures Shopify `descriptionHtml` (or plain-text `description`) into typed UI blocks
 * without raw HTML injection.
 */
export function parseProductDescription(
  description: string,
  descriptionHtml?: string
): ParsedProductDescription {
  const html = (descriptionHtml || '').trim();
  if (!html || typeof DOMParser === 'undefined') {
    return parsePlainDescriptionFallback(description);
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const introParagraphs: string[] = [];
  const details: ProductDetailRow[] = [];
  const features: string[] = [];
  let closingLine: string | undefined;
  let section: 'intro' | 'details' | 'features' = 'intro';

  for (const node of Array.from(doc.body.children)) {
    const tag = node.tagName.toLowerCase();
    if (tag === 'ul' || tag === 'ol') {
      for (const li of Array.from(node.querySelectorAll('li'))) {
        const line = cleanText(li.textContent || '');
        if (!line) continue;
        if (section === 'details') {
          const colonIdx = line.indexOf(':');
          if (colonIdx > 0) {
            details.push({
              label: cleanText(line.slice(0, colonIdx)),
              value: cleanText(line.slice(colonIdx + 1)),
            });
          } else {
            features.push(line);
          }
        } else {
          features.push(line);
        }
      }
      continue;
    }

    const text = cleanText(node.textContent || '');
    if (!text) continue;
    if (/^description$/i.test(text)) continue;
    if (/^product details$/i.test(text)) {
      section = 'details';
      continue;
    }
    if (/^features$/i.test(text)) {
      section = 'features';
      continue;
    }

    if (section === 'intro') {
      introParagraphs.push(text);
    } else {
      closingLine = closingLine ? `${closingLine} ${text}` : text;
    }
  }

  if (introParagraphs.length === 0 && details.length === 0 && features.length === 0) {
    return parsePlainDescriptionFallback(description);
  }

  return { introParagraphs, details, features, closingLine };
}
