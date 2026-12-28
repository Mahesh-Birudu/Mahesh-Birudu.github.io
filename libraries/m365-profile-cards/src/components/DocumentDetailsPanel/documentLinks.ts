import { DocumentDetails, documentUrl } from '../../models/DocumentDetails';

export interface DocumentLinks { file?: string; view?: string; open?: string; download?: string; preview?: string; previewKind?: 'image' | 'text' | 'frame'; previewLookup?: string; }
export function nativeEmbed(value: string | undefined, file: string): string | undefined {
  const safe = sharePointUrl(value, file);
  if (!safe || !/\/_layouts\/(?:15|16)\/(?:WopiFrame2?|Doc|embed)\.aspx$/i.test(new URL(safe).pathname)) return undefined;
  const url = new URL(safe); url.searchParams.set('action','embedview'); return url.href;
}
const office = new Set(['doc','docx','xls','xlsx','ppt','pptx','pps','ppsx']);
/** Only the current authenticated SharePoint host is used; no public viewer or anonymous sharing links. */
export function sharePointUrl(value: string | undefined, file: string): string | undefined {
  const safe = documentUrl(value || '', file);
  if (!safe) return undefined;
  const target = new URL(safe), source = new URL(file);
  return target.protocol === 'https:' && target.origin === source.origin ? target.href : undefined;
}
export function documentExtension(item: DocumentDetails): string {
  let extension = '';
  try { extension = /\.([a-z0-9]+)$/i.exec(new URL(item.url, 'https://invalid.local').pathname)?.[1] || ''; } catch { /* Invalid URLs have no inferred type. */ }
  return (item.fileType || extension).replace(/^\./,'').toLowerCase();
}
export function documentLinks(item: DocumentDetails, base: string): DocumentLinks {
  const file = documentUrl(item.url, base);
  if (!file || new URL(file).protocol !== 'https:' || new URL(file).origin !== new URL(base).origin) return {};
  const view = sharePointUrl(item.viewerUrl, file) || file;
  const parent = new URL(file); parent.search = ''; parent.hash = ''; parent.pathname = parent.pathname.slice(0, parent.pathname.lastIndexOf('/') + 1);
  const web = sharePointUrl(item.webUrl, file);
  const webPath = web ? new URL(web).pathname.replace(/\/$/,'') : (/^\/(?:sites|teams)\/[^/]+/i.exec(new URL(file).pathname)?.[0] || '');
  const download = new URL(webPath + '/_layouts/15/download.aspx', file);
  download.searchParams.set('SourceUrl', file);
  const type = documentExtension(item);
  const embed = nativeEmbed(item.previewUrl, file) || nativeEmbed(item.viewerUrl, file);
  // Office preview URLs must be supplied by SharePoint search/the consumer, not guessed from a file name.
  const direct = new URL(file); direct.search = ''; direct.hash = '';
  const image = /^(png|jpe?g|gif|webp|bmp)$/.test(type);
  const native = office.has(type) || type === 'pdf';
  const preview = item.kind === 'Page' ? undefined : native ? embed : image || type === 'txt' ? direct.href : undefined;
  const lookup = new URL(webPath + '/_api/web/GetFileByServerRelativePath(decodedUrl=@path)/ListItemAllFields',file);
  let decodedPath=direct.pathname; try { decodedPath=decodeURIComponent(decodedPath); } catch { /* Keep a malformed escape from breaking the panel. */ }
  lookup.searchParams.set('@path', "'" + decodedPath.replace(/'/g,"''") + "'");
  lookup.searchParams.set('$select','ServerRedirectedEmbedUri');
  const viewer = new URL(view); if (office.has(type) && !item.viewerUrl) viewer.searchParams.set('web','1');
  return { file, view: viewer.href, open: sharePointUrl(item.parentUrl, file) || parent.href,
    download: item.kind === 'Document' ? download.href : undefined, preview,
    previewKind: image ? 'image' : type === 'txt' ? 'text' : 'frame',
    previewLookup: item.kind === 'Document' && native && !embed ? lookup.href : undefined };
}
