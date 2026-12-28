import { DocumentDetails, documentKind, documentLabels } from '../models/DocumentDetails';
export const documentFieldMappings: Record<string, string> = {
 title:'Title', url:'Path', description:'RefinableString105', category:'RefinableString100',
 department:'RefinableString101', owner:'RefinableString102', status:'RefinableString103',
 confidentiality:'RefinableString104', keywords:'RefinableString106', reviewDate:'RefinableDate10',
 createdDate:'Created', publishedDate:'FirstPublishedDate', modifiedDate:'LastModifiedTime',
 fileType:'FileType', contentType:'ContentType', siteTitle:'SiteTitle', webUrl:'SPWebUrl',
 parentUrl:'ParentLink', previewUrl:'ServerRedirectedEmbedURL', viewerUrl:'ServerRedirectedURL'
};
export function jsonValue(value: string | null): unknown { try { return JSON.parse(value || '{}'); } catch { return {}; } }
export function documentResult(raw: unknown, mapping: unknown): DocumentDetails {
 const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
 const custom = mapping && typeof mapping === 'object' && !Array.isArray(mapping) ? mapping as Record<string, unknown> : {};
 const result: Record<string, unknown> = { properties: source };
 for (const key of Object.keys(documentFieldMappings)) {
   const property = typeof custom[key] === 'string' ? custom[key] as string : documentFieldMappings[key];
   const value = source[property];
   result[key] = typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : Array.isArray(value) ? value.filter(v => typeof v === 'string').join(';#') : '';
 }
 for (const key of ['category','department','owner','status','confidentiality','keywords']) result[key] = documentLabels(result[key] as string);
 result.kind = documentKind(String(source.IsDocument ?? ''), result.url as string);
 return result as unknown as DocumentDetails;
}
