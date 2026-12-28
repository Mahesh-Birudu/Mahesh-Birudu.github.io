export interface DocumentDetails {
  title: string;
  url: string;
  description?: string;
  kind: 'Document' | 'Page';
  publishedDate?: string;
  createdDate?: string;
  modifiedDate?: string;
  category?: string;
  department?: string;
  owner?: string;
  status?: string;
  confidentiality?: string;
  keywords?: string;
  reviewDate?: string;
  fileType?: string;
  contentType?: string;
  siteTitle?: string;
  webUrl?: string;
  parentUrl?: string;
  previewUrl?: string;
  viewerUrl?: string;
  properties?: Record<string, unknown>;
}

/** Only navigable web URLs are accepted. Relative links resolve against the page. */
export function documentUrl(value: string, base: string): string | undefined {
  if (!value.trim()) return undefined;
  try {
    const url = new URL(value, base);
    return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

export function documentKind(isDocument: string | null, url: string): DocumentDetails['kind'] {
  if (/^(true|1)$/i.test(isDocument || '')) return 'Document';
  if (/^(false|0)$/i.test(isDocument || '')) return 'Page';
  return /\.aspx(?:[?#]|$)/i.test(url) ? 'Page' : 'Document';
}

/** Search dates are displayed as calendar dates in UTC, matching the News refiners. */
export function documentDate(value: string | undefined): string | undefined {
  if (!value?.trim()) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toLocaleDateString(undefined, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
  });
}

export function documentDisplayDate(item: DocumentDetails): { label: 'Created' | 'Published' | 'Modified'; value: string } | undefined {
  const preferred = documentDate(item.kind === 'Document' ? item.createdDate : item.publishedDate);
  if (preferred) return { label: item.kind === 'Document' ? 'Created' : 'Published', value: preferred };
  const modified = documentDate(item.modifiedDate);
  return modified ? { label: 'Modified', value: modified } : undefined;
}

/** SharePoint taxonomy labels; opaque filter tokens are never modified by this display helper. */
export function documentLabels(value: string | null | undefined): string | undefined {
  if (!value?.trim()) return undefined;
  const indexed = Array.from(value.matchAll(/L0\|#0?[a-f0-9-]{36}\|([^;]+)/gi), match => match[1].trim());
  if (indexed.length) return Array.from(new Set(indexed)).join(', ');
  return value.split(';#').map(part => part.replace(/^\d+$/, '').replace(/\|[a-f0-9-]{36}$/i, '').trim()).filter(Boolean).join(', ');
}
