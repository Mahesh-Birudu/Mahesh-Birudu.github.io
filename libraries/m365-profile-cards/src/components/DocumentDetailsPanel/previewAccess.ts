import { DocumentLinks, nativeEmbed } from './documentLinks';
export interface PreparedPreview { kind: 'frame' | 'image' | 'text'; url?: string; text?: string; revoke?: () => void; }
export async function previewResponse(url: string, signal: AbortSignal): Promise<Response> {
  const source = new URL(url, window.location.href);
  if (source.origin !== window.location.origin || source.protocol !== 'https:') throw new Error('External preview unavailable');
  const response = await fetch(source.href, {credentials:'same-origin',mode:'same-origin',redirect:'follow',signal,
    headers:{Accept:'*/*'}});
  if (!response.ok || (response.url && new URL(response.url).origin !== source.origin)) throw new Error('Preview access unavailable');
  return response;
}
async function limitedText(response: Response, limit: number): Promise<string> {
  if (Number(response.headers.get('Content-Length')) > limit) throw new Error('Preview too large');
  if (!response.body) { const text=await response.text(); if(text.length>limit)throw new Error('Preview too large'); return text; }
  const reader=response.body.getReader(), decoder=new TextDecoder(); let total=0, text='';
  try { while(true) { const chunk=await reader.read(); if(chunk.done)break; total+=chunk.value.byteLength;
    if(total>limit)throw new Error('Preview too large'); text+=decoder.decode(chunk.value,{stream:true}); }
    return text+decoder.decode();
  } finally { await reader.cancel(); reader.releaseLock(); }
}
export function framePolicyAllows(headers: Headers, origin: string): boolean {
  if (/deny/i.test(headers.get('X-Frame-Options') || '')) return false;
  const policy=headers.get('Content-Security-Policy') || '';
  // All enforced policies must permit this origin. The browser still enforces
  // every ancestor, redirects, nested-frame policy and tenant restriction.
  return policy.split(',').every(part => {
    const directive=/(?:^|;)\s*frame-ancestors\s+([^;]+)/i.exec(part);
    if(!directive)return true;
    return directive[1].trim().split(/\s+/).some(value => value === "'self'" || value === origin || value === '*');
  });
}
export async function preparePreview(links: DocumentLinks, signal: AbortSignal): Promise<PreparedPreview> {
  let url=links.preview;
  if (!url && links.previewLookup && links.file) {
    const response=await previewResponse(links.previewLookup,signal);
    if (!/application\/json/i.test(response.headers.get('Content-Type') || '')) throw new Error('Preview metadata unavailable');
    const data=await response.json(); const item=data.d || data;
    url=nativeEmbed(item.ServerRedirectedEmbedUri || item.ServerRedirectedEmbedUrl,links.file);
  }
  if(!url)throw new Error('Preview unavailable');
  const response=await previewResponse(url,signal), type=(response.headers.get('Content-Type') || '').split(';')[0].toLowerCase().trim();
  if(links.previewKind==='text') {
    if(type!=='text/plain')throw new Error('Not plain text');
    return {kind:'text',text:await limitedText(response,1024*1024)};
  }
  if(links.previewKind==='image') {
    if(!/^image\/(png|jpeg|gif|webp|bmp)$/.test(type) || Number(response.headers.get('Content-Length'))>20*1024*1024)throw new Error('Unsupported image');
    const blob=await response.blob(); if(blob.size>20*1024*1024 || signal.aborted)throw new Error('Image unavailable');
    const objectUrl=URL.createObjectURL(blob);
    return {kind:'image',url:objectUrl,revoke:()=>URL.revokeObjectURL(objectUrl)};
  }
  if(!nativeEmbed(url,links.file || url) || type!=='text/html' || /attachment/i.test(response.headers.get('Content-Disposition') || '') || !framePolicyAllows(response.headers,window.location.origin))throw new Error('Embedding unavailable');
  const html=await limitedText(response,2*1024*1024);
  if(/<title[^>]*>[^<]*(access denied|sign in|error|request blocked)/i.test(html) ||
    /\/(?:AccessDenied|Authenticate|login)\.aspx/i.test(response.url))throw new Error('Viewer unavailable');
  return {kind:'frame',url};
}
/** Accept initialization messages only from this viewer or one of its child windows. */
export function viewerMessage(event: MessageEvent, frame: HTMLIFrameElement): boolean {
  let origin: URL; try { origin=new URL(event.origin); } catch { return false; }
  if(origin.protocol!=='https:' || !(origin.origin===window.location.origin || /\.(officeapps\.live\.com|office\.com)$/.test(origin.hostname)))return false;
  const contains=(target: Window | null, depth: number): boolean => {
    if(!target || depth>3)return false;
    if(event.source===target)return true;
    try {for(let i=0;i<Math.min(target.length,20);i++)if(contains(target.frames[i],depth+1))return true;}catch{/* Cross-origin descendants may be unavailable. */}
    return false;
  };
  if(!contains(frame.contentWindow,0))return false;
  try {const data=typeof event.data==='string'?JSON.parse(event.data):event.data;
    return data?.MessageId==='App_LoadingStatus' && typeof data.Values?.DocumentLoadedTime==='number' && data.Values.DocumentLoadedTime>0;
  } catch {return false;}
}
