/* Paste into the browser Console on the existing DocumentManagement.aspx.
 * Open the affected result first. Read-only requests; no page/schema changes.
 * Do not share cookies, bearer tokens or temporary tokenized preview links.
 */
(async () => {
  const open=document.querySelector('m365-document-details .m365-document-title[aria-expanded="true"]');
  const element=open?.closest('m365-document-details') || document.querySelector('m365-document-details[data-document]');
  if(!element)throw new Error('No bound document result found.');
  const raw=JSON.parse(element.getAttribute('data-document') || '{}');
  let mappings={};try{mappings=JSON.parse(element.getAttribute('data-field-mappings') || '{}') || {};}catch{/* Defaults below. */}
  const file=new URL(raw[mappings.url || 'Path'] || raw.Path,location.href);
  if(file.protocol!=='https:' || file.origin!==location.origin)throw new Error('A same-origin authenticated SharePoint file is required.');
  const redact=value=>{
    const url=new URL(value,location.href);
    for(const key of [...url.searchParams.keys()])if(/token|auth|sig|password/i.test(key))url.searchParams.set(key,'[redacted]');
    return url.href;
  };
  const summarize=response=>({
    status:response.status,type:response.type,redirected:response.redirected,
    responseUrl:response.url?redact(response.url):'unavailable',
    contentType:response.headers.get('content-type'),disposition:response.headers.get('content-disposition'),
    frameOptions:response.headers.get('x-frame-options'),csp:response.headers.get('content-security-policy')
  });
  const get=async(url,init={})=>fetch(url,{credentials:'same-origin',mode:'same-origin',...init});
  const read=async(url,init)=>{
    const response=await get(url,{headers:{Accept:'application/json;odata=nometadata'},...init});
    console.log('REST response',summarize(response));
    if(!response.ok)throw new Error('REST HTTP '+response.status);
    if(!/application\/json/i.test(response.headers.get('content-type')||''))throw new Error('REST did not return JSON; inspect authentication/Network.');
    const payload=await response.json();return payload.d || payload;
  };
  console.group('DevStories 1.6.3 preview diagnostics');
  try{
    console.table(['Path','UniqueId','UniqueID','SPWebUrl','SiteId','WebId','ListId','ListItemId','FileType','ServerRedirectedEmbedURL','ServerRedirectedURL'].map(property=>({property,returned:Object.prototype.hasOwnProperty.call(raw,property),populated:raw[property]!==undefined && raw[property]!==null && raw[property]!==''})));
    let web=raw[mappings.webUrl || 'SPWebUrl'] || raw.SPWebUrl;
    if(!web){
      const resolve=new URL('/_api/SP.Web.GetWebUrlFromPageUrl(@page)',location.origin);
      resolve.searchParams.set('@page',"'"+file.href.replace(/'/g,"''")+"'");
      try{const result=await read(resolve.href);web=result.GetWebUrlFromPageUrl || result.value;}catch(error){console.warn('Web discovery unavailable:',error.message);}
    }
    web=String(web || file.origin+(/^\/(?:sites|teams)\/[^/]+/i.exec(file.pathname)?.[0] || '')).replace(/\/$/,'');
    if(new URL(web).origin!==location.origin)throw new Error('Unexpected source web origin.');
    const metadata=new URL(web+'/_api/web/GetFileByServerRelativePath(decodedUrl=@path)');
    metadata.searchParams.set('@path',"'"+decodeURIComponent(file.pathname).replace(/'/g,"''")+"'");
    metadata.searchParams.set('$select','UniqueId,ServerRelativeUrl,ListItemAllFields/Id,ListItemAllFields/ServerRedirectedEmbedUri,ListItemAllFields/ParentList/Id');
    metadata.searchParams.set('$expand','ListItemAllFields,ListItemAllFields/ParentList');
    let identity;
    try{identity=await read(metadata.href);}catch(error){
      if(error.message!=='REST HTTP 400')throw error;
      console.info('Optional expanded properties rejected; retrying minimal File identity.');
      metadata.searchParams.set('$select','UniqueId,ServerRelativeUrl');metadata.searchParams.delete('$expand');
      identity=await read(metadata.href);
    }
    console.table({sourceWeb:web,filePath:identity.ServerRelativeUrl,uniqueId:identity.UniqueId,listId:identity.ListItemAllFields?.ParentList?.Id,itemId:identity.ListItemAllFields?.Id});
    const extension=String(raw.FileType || /\.([^/.]+)$/.exec(file.pathname)?.[1] || '').toLowerCase();
    if(extension==='pdf'){
      const bytes=web+"/_api/web/GetFileById('"+String(identity.UniqueId).replace(/[{}]/g,'')+"')/$value";
      const response=await get(bytes,{method:'HEAD',headers:{Accept:'application/pdf, application/octet-stream'}});
      console.log('PDF byte endpoint HEAD',summarize(response));await response.body?.cancel();
      if(response.status===405)console.warn('HEAD unsupported. Inspect the actual SPFx GET /$value request in Network.');
    }else if(/^(docx?|xlsx?|pptx?)$/.test(extension)){
      let candidate=raw.ServerRedirectedEmbedURL || raw.ServerRedirectedURL || identity.ListItemAllFields?.ServerRedirectedEmbedUri;
      let native=candidate?new URL(candidate,file.href):null;
      if(!native || native.origin!==location.origin || !/\/_layouts\/15\/(?:Doc|WopiFrame2?|embed)\.aspx$/i.test(native.pathname)){
        native=new URL(web+'/_layouts/15/WopiFrame.aspx');native.searchParams.set('sourcedoc','{'+String(identity.UniqueId).replace(/[{}]/g,'')+'}');
      }
      native.searchParams.set('action','embedview');
      console.log('Native preview URL (sensitive query values redacted)',redact(native.href));
      try{
        const response=await get(native.href,{redirect:'manual'});
        console.log('Native initial response',summarize(response));await response.body?.cancel();
        if(response.type==='opaqueredirect')console.info('Redirect headers are opaque. An iframe may follow an authorized Office redirect even though a fetch cannot inspect it. Use Network/Console for final frame policy.');
      }catch(error){console.warn('Native fetch diagnostic could not inspect the response:',error.message);}
    }
    const preview=document.querySelector('.m365-document-panel .m365-document-preview'),frame=preview?.querySelector('iframe'),canvas=preview?.querySelector('canvas');
    console.table({
      strategy:preview?.getAttribute('data-preview-strategy'),evidence:preview?.getAttribute('data-preview-status'),
      iframeMounted:!!frame,iframeDisplay:frame&&getComputedStyle(frame).display,iframeVisibility:frame&&getComputedStyle(frame).visibility,
      canvasWidth:canvas?.width,canvasHeight:canvas?.height,secureContext:isSecureContext,
      workerSupported:typeof Worker==='function',DOMMatrixSupported:typeof DOMMatrix==='function',fullscreenSupported:document.fullscreenEnabled
    });
    console.table(performance.getEntriesByType('resource').filter(entry=>entry.name.includes('/pdfjs/') || /chunk\.devstories-pdf/.test(entry.name)).map(entry=>({
      asset:entry.name,durationMs:Math.round(entry.duration),status:entry.responseStatus ?? 'not exposed',transferSize:entry.transferSize
    })));
    console.info('A frame load/app-ready message, HTTP 200 or nonzero canvas size is not independent proof of correct document content. Visually verify the selected file, pages/slides and controls. Inspect worker-src/script-src, font-src, frame-ancestors, X-Frame-Options, nested Office redirects and CORS in Network/Console.');
  }finally{console.groupEnd();}
})().catch(error=>console.error('Preview diagnostics stopped:',error.message));
