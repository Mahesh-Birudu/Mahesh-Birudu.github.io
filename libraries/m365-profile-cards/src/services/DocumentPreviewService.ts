import {CacheService} from '@mahesh/m365-cache-service';
import type { DocumentDetails } from '../models/DocumentDetails';
import { documentExtension, nativeEmbed, sharePointUrl } from '../components/DocumentDetailsPanel/documentLinks';

export type PreviewRequest = (url: string, init: RequestInit) => Promise<Response>;
export interface DocumentIdentity { fileUrl: string; webUrl: string; uniqueId: string; listId?: string; itemId?: number; embedUrl?: string; }
export interface PreviewFrame { kind: 'frame'; url: string; method: 'GET' | 'POST'; parameters?: Array<[string,string]>; identity?: DocumentIdentity; strategy: 'native' | 'graph'; }
export type DocumentPreview = PreviewFrame | {kind:'pdf';data:Uint8Array;identity:DocumentIdentity} |
  {kind:'text';text:string} | {kind:'image';url:string;revoke:()=>void};
export interface PreviewProvider { prepare(item:DocumentDetails,signal:AbortSignal,options?:{refresh?:boolean}):Promise<DocumentPreview>; }
export interface GraphPreviewClient { request(path:string,method:'GET'|'POST',body:unknown,signal:AbortSignal):Promise<unknown>; }
export class PreviewAccessError extends Error {
  public constructor(public readonly code:string, public readonly status=0) { super(code); }
}
const guid=(value:unknown):string=>typeof value==='string' && /^\{?[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}\}?$/i.test(value)?value.replace(/[{}]/g,''):'';
const object=(value:unknown):Record<string,unknown>=>value && typeof value==='object'?value as Record<string,unknown>:{};
const unwrap=(value:unknown):Record<string,unknown>=>object(object(value).d || value);
function checkAbort(signal:AbortSignal):void { if(signal.aborted)throw new DOMException('Aborted','AbortError'); }
export async function readPreviewBytes(response:Response,limit:number,signal:AbortSignal):Promise<Uint8Array> {
  if(Number(response.headers.get('Content-Length'))>limit)throw new PreviewAccessError('file-too-large');
  if(!response.body){const data=new Uint8Array(await response.arrayBuffer());checkAbort(signal);if(data.length>limit)throw new PreviewAccessError('file-too-large');return data;}
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  const cancel=():void=>{void reader.cancel().catch(()=>undefined);};signal.addEventListener('abort',cancel,{once:true});
  try{while(true){checkAbort(signal);const next=await reader.read();if(next.done)break;size+=next.value.length;if(size>limit)throw new PreviewAccessError('file-too-large');chunks.push(next.value);}
    checkAbort(signal);const data=new Uint8Array(size);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length;}return data;
  }finally{signal.removeEventListener('abort',cancel);await reader.cancel();reader.releaseLock();}
}
/** Instance scoped to the SPFx host. No tokens, preview URLs or bytes are persisted. */
export class DocumentPreviewService implements PreviewProvider {
  public constructor(private readonly request:PreviewRequest=(url,init)=>fetch(url,init),private readonly graph?:GraphPreviewClient,private readonly cache?:CacheService) {}
  private safe(value:string):string {
    const url=sharePointUrl(value,window.location.href);
    if(!url)throw new PreviewAccessError('invalid-source');return url;
  }
  private async response(url:string,signal:AbortSignal,method='GET',body?:string,accept='application/json;odata=nometadata'):Promise<Response> {
    checkAbort(signal);
    const result=await this.request(this.safe(url),{method,body,signal,credentials:'same-origin',mode:'same-origin',
      headers:{Accept:accept,'Content-Type':'application/json;odata=nometadata'}});
    checkAbort(signal);
    if(!result.ok)throw new PreviewAccessError('http-'+result.status,result.status);
    if(result.url && !sharePointUrl(result.url,window.location.href))throw new PreviewAccessError('unexpected-redirect');
    return result;
  }
  private async json(url:string,signal:AbortSignal,method='GET'):Promise<Record<string,unknown>> {
    const result=await this.response(url,signal,method);
    if(!/application\/json/i.test(result.headers.get('Content-Type')||''))throw new PreviewAccessError('not-json');
    return unwrap(await result.json());
  }
  public async resolveIdentity(item:DocumentDetails,signal:AbortSignal):Promise<DocumentIdentity> {
    checkAbort(signal);
    if(!this.cache)return this.loadIdentity(item,signal);
    const key='identity|'+this.safe(item.url)+'|'+(item.webUrl||'');
    const pending=this.cache.getOrLoad(key,60000,async()=>{
      // A caller closing its panel must not cancel another caller's shared request.
      const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),15000);
      try{const {embedUrl:discard,...identity}=await this.loadIdentity(item,controller.signal);return identity;}
      finally{window.clearTimeout(timer);}
    });
    return new Promise<DocumentIdentity>((resolve,reject)=>{
      const cancel=():void=>{signal.removeEventListener('abort',cancel);reject(new DOMException('Aborted','AbortError'));};
      signal.addEventListener('abort',cancel,{once:true});
      void pending.then(value=>{signal.removeEventListener('abort',cancel);if(!signal.aborted)resolve(value);},error=>{signal.removeEventListener('abort',cancel);reject(error);});
      if(signal.aborted)cancel();
    });
  }
  private async loadIdentity(item:DocumentDetails,signal:AbortSignal):Promise<DocumentIdentity> {
    const fileUrl=this.safe(item.url),file=new URL(fileUrl);
    let webUrl=sharePointUrl(item.webUrl || String(item.properties?.SPWebUrl || ''),fileUrl);
    if(!webUrl){
      const discovery=new URL('/_api/SP.Web.GetWebUrlFromPageUrl(@page)',fileUrl);
      discovery.searchParams.set('@page',"'"+fileUrl.replace(/'/g,"''")+"'");
      try{const info=await this.json(discovery.href,signal);const resolved=info.GetWebUrlFromPageUrl || info.value;
        if(typeof resolved==='string')webUrl=sharePointUrl(resolved,fileUrl);
      }catch(error){if(signal.aborted || (error instanceof PreviewAccessError && [401,403].includes(error.status)))throw error;}
    }
    // SPWebUrl is authoritative when present; collection-root fallback is only
    // used if the web-discovery method is unavailable.
    webUrl=(webUrl || file.origin+(/^\/(?:sites|teams)\/[^/]+/i.exec(file.pathname)?.[0]||'')).replace(/\/$/,'');
    let path:string;try{path=decodeURIComponent(file.pathname);}catch{throw new PreviewAccessError('invalid-path');}
    const metadata=new URL(webUrl+'/_api/web/GetFileByServerRelativePath(decodedUrl=@path)');
    metadata.searchParams.set('@path',"'"+path.replace(/'/g,"''")+"'");
    metadata.searchParams.set('$select','UniqueId,ServerRelativeUrl,ListItemAllFields/Id,ListItemAllFields/ServerRedirectedEmbedUri,ListItemAllFields/ParentList/Id');
    metadata.searchParams.set('$expand','ListItemAllFields,ListItemAllFields/ParentList');
    let result:Record<string,unknown>;
    try{result=await this.json(metadata.href,signal);}
    catch(error){
      if(!(error instanceof PreviewAccessError) || error.status!==400)throw error;
      // Older schemas may reject optional expanded embed/list properties.
      // Recover the real File identity before considering preview fallback.
      metadata.searchParams.set('$select','UniqueId,ServerRelativeUrl');metadata.searchParams.delete('$expand');
      result=await this.json(metadata.href,signal);
      const listItemUrl=new URL(metadata.href);listItemUrl.pathname+='/ListItemAllFields';
      listItemUrl.searchParams.set('$select','Id,ParentList/Id');listItemUrl.searchParams.set('$expand','ParentList');
      try{result.ListItemAllFields=await this.json(listItemUrl.href,signal);}
      catch(optionalError){if(signal.aborted || (optionalError instanceof PreviewAccessError && [401,403].includes(optionalError.status)))throw optionalError;}
    }
    const listItem=object(result.ListItemAllFields);
    const uniqueId=guid(result.UniqueId)||guid(item.properties?.UniqueId);
    if(!uniqueId)throw new PreviewAccessError('missing-file-identity');
    if(typeof result.ServerRelativeUrl==='string' && decodeURIComponent(new URL(result.ServerRelativeUrl,fileUrl).pathname).toLowerCase()!==path.toLowerCase())throw new PreviewAccessError('identity-path-mismatch');
    return {fileUrl,webUrl,uniqueId,listId:guid(object(listItem.ParentList).Id)||undefined,
      itemId:typeof listItem.Id==='number'?listItem.Id:undefined,
      embedUrl:nativeEmbed(String(listItem.ServerRedirectedEmbedUri || ''),fileUrl)};
  }
  private fileEndpoint(identity:DocumentIdentity):string {
    return identity.webUrl+"/_api/web/GetFileById('"+identity.uniqueId+"')/$value";
  }
  public async prepare(item:DocumentDetails,signal:AbortSignal,options?:{refresh?:boolean}):Promise<DocumentPreview> {
    if(item.kind!=='Document')throw new PreviewAccessError('unsupported-type');
    const type=documentExtension(item),file=this.safe(item.url);
    if(type==='txt' || /^(png|jpe?g|gif|webp|bmp)$/.test(type)){
      const response=await this.response(file,signal,'GET',undefined,'*/*'),mime=(response.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase();
      if(type==='txt'){
        if(mime!=='text/plain')throw new PreviewAccessError('not-plain-text');
        const bytes=await readPreviewBytes(response,1024*1024,signal);return {kind:'text',text:new TextDecoder().decode(bytes)};
      }
      if(!/^image\/(png|jpeg|gif|webp|bmp)$/.test(mime))throw new PreviewAccessError('not-raster-image');
      const bytes=await readPreviewBytes(response,20*1024*1024,signal);checkAbort(signal);
      const url=URL.createObjectURL(new Blob([bytes as BlobPart],{type:mime}));
      return {kind:'image',url,revoke:()=>URL.revokeObjectURL(url)};
    }
    if(!/^(pdf|docx?|xlsx?|pptx?|ppsx?)$/.test(type))throw new PreviewAccessError('unsupported-type');
    checkAbort(signal);
    const indexed=nativeEmbed(item.previewUrl,file)||nativeEmbed(item.viewerUrl,file);
    // The authenticated native viewer enforces access itself. Do not gate a valid
    // Search viewer URL behind optional REST metadata or Graph permissions.
    if(type!=='pdf' && indexed && !options?.refresh)return {kind:'frame',url:indexed,method:'GET',strategy:'native'};
    if(options?.refresh)this.cache?.invalidate('identity|'+file+'|');
    const identity=await this.resolveIdentity(item,signal);
    if(type==='pdf'){
      const response=await this.response(this.fileEndpoint(identity),signal,'GET',undefined,'application/pdf, application/octet-stream');
      const mime=(response.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase();
      if(mime!=='application/pdf' && mime!=='application/octet-stream')throw new PreviewAccessError('not-pdf');
      const bytes=await readPreviewBytes(response,50*1024*1024,signal);
      if(!new TextDecoder().decode(bytes.subarray(0,1024)).includes('%PDF-'))throw new PreviewAccessError('invalid-pdf');
      return {kind:'pdf',data:bytes,identity};
    }
    // Graph is opt-in through an injected, already approved delegated provider.
    // This package neither requests nor silently acquires additional scopes.
    if(this.graph && identity.listId && identity.itemId){
      try{return await this.graphFrame(identity,signal);}catch(error){
        if(signal.aborted || (error instanceof PreviewAccessError && [401,403].includes(error.status)))throw error;
      }
    }
    let url=identity.embedUrl;
    if(!url && identity.listId && identity.itemId){
      try{const result=await this.json(identity.webUrl+"/_api/web/lists(guid'"+identity.listId+"')/items("+identity.itemId+")/getWOPIFrameUrl(0)",signal,'POST');
        url=nativeEmbed(String(result.GetWOPIFrameUrl || result.value || ''),file);
      }catch(error){if(signal.aborted || (error instanceof PreviewAccessError && [401,403].includes(error.status)))throw error;}
    }
    if(!url){
      const native=new URL(identity.webUrl+'/_layouts/15/Doc.aspx');
      native.searchParams.set('sourcedoc','{'+identity.uniqueId+'}');native.searchParams.set('action','embedview');url=native.href;
    }
    return {kind:'frame',url,method:'GET',identity,strategy:'native'};
  }
  private async graphFrame(identity:DocumentIdentity,signal:AbortSignal):Promise<PreviewFrame> {
    const web=new URL(identity.webUrl),site=object(await this.graph!.request('/sites/'+web.hostname+':'+web.pathname,'GET',undefined,signal));
    if(typeof site.id!=='string')throw new PreviewAccessError('graph-site-missing');
    const driveItem=object(await this.graph!.request('/sites/'+encodeURIComponent(site.id)+'/lists/'+identity.listId+'/items/'+identity.itemId+'/driveItem','GET',undefined,signal));
    const drive=object(driveItem.parentReference).driveId;
    if(typeof drive!=='string'||typeof driveItem.id!=='string')throw new PreviewAccessError('graph-item-missing');
    const result=object(await this.graph!.request('/drives/'+encodeURIComponent(drive)+'/items/'+encodeURIComponent(driveItem.id)+'/preview','POST',{},signal));
    return graphPreviewFrame(result,identity);
  }
}
export function graphPreviewFrame(result:Record<string,unknown>,identity?:DocumentIdentity):PreviewFrame {
  const get=typeof result.getUrl==='string'?result.getUrl:undefined,post=typeof result.postUrl==='string'?result.postUrl:undefined;
  const value=get||post;if(!value)throw new PreviewAccessError('graph-preview-missing');
  const url=new URL(value);
  // Only service-returned M365 business viewer hosts are eligible, never an
  // arbitrary caller-provided public viewer URL.
  if(url.protocol!=='https:' || url.username || url.password ||
    !(url.hostname===new URL(window.location.href).hostname || /(^|\.)(onedrive\.com|officeapps\.live\.com|office\.com|sharepoint\.com)$/.test(url.hostname)))throw new PreviewAccessError('invalid-graph-viewer');
  const parameters:Array<[string,string]>=[];new URLSearchParams(String(result.postParameters||'')).forEach((value,key)=>parameters.push([key,value]));
  return {kind:'frame',url:url.href,method:get?'GET':'POST',parameters:get?undefined:parameters,identity,strategy:'graph'};
}
