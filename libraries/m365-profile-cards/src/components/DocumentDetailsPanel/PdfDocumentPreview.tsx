import * as React from 'react';
import { IconButton } from '@fluentui/react/lib/Button';
import { Spinner } from '@fluentui/react/lib/Spinner';
import type { PDFDocumentProxy,PDFDocumentLoadingTask,PDFWorker,RenderTask } from 'pdfjs-dist';
import {createPdfWorker,pdfResourceUrls} from './pdfResources';

export const PdfDocumentPreview:React.FC<{data:Uint8Array;onReady:()=>void;onError:(code?:string)=>void}>=({data,onReady,onError})=>{
 const canvas=React.useRef<HTMLCanvasElement>(null),container=React.useRef<HTMLDivElement>(null),rendering=React.useRef<RenderTask>();
 const [pdf,setPdf]=React.useState<PDFDocumentProxy>(),[page,setPage]=React.useState(1),[zoom,setZoom]=React.useState(1),[busy,setBusy]=React.useState(true),[width,setWidth]=React.useState(440);
 const callbacks=React.useRef({onReady,onError});callbacks.current={onReady,onError};
 React.useLayoutEffect(()=>{const node=container.current;if(!node)return;const resize=():void=>{const value=Math.round(node.clientWidth||440);setWidth(old=>old===value?old:value);};resize();if(typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(resize);observer.observe(node);return()=>observer.disconnect();},[]);
 React.useEffect(()=>{
  let active=true,failed=false,port:ReturnType<typeof createPdfWorker>|undefined,worker:PDFWorker|undefined,loading:PDFDocumentLoadingTask|undefined;
  const fail=(code='pdf-render-unavailable'):void=>{if(!active||failed)return;failed=true;setBusy(false);callbacks.current.onError(code);};
  const timer=window.setTimeout(()=>fail('pdf-timeout'),20000);
  setPdf(undefined);setPage(1);setZoom(1);setBusy(true);
  void import(/* webpackChunkName: "devstories-pdfjs" */ 'pdfjs-dist/legacy/build/pdf.mjs').then(async api=>{
   if(!active||failed)return;
   if(api.version!=='5.7.284')throw new Error('pdf-version-mismatch');
   const resources=pdfResourceUrls();port=createPdfWorker(resources.worker,fail);await port.ready;
   if(!active||failed)return;
   worker=api.PDFWorker.create({port:port.port});
   loading=api.getDocument({data:data.slice(),worker,useWasm:false,useSystemFonts:true,cMapUrl:resources.cMaps,cMapPacked:true,standardFontDataUrl:resources.fonts});
   const loaded=await loading.promise;
   if(active&&!failed){window.clearTimeout(timer);setPdf(loaded);}else await loaded.destroy();
  }).catch(error=>fail(error?.name==='PasswordException'?'pdf-password-protected':error?.message==='pdf-version-mismatch'?'pdf-version-mismatch':'pdf-load-failed'));
  return()=>{active=false;window.clearTimeout(timer);rendering.current?.cancel();port?.dispose();worker?.destroy();void loading?.destroy().catch(()=>undefined);};
 },[data]);
 React.useEffect(()=>{
  if(!pdf||!canvas.current)return;
  let active=true,task:RenderTask|undefined;setBusy(true);
  const timer=window.setTimeout(()=>{if(active){setBusy(false);callbacks.current.onError('pdf-timeout');task?.cancel();}},20000);
  void pdf.getPage(page).then(async item=>{
   // Let a cancelled render release its canvas before a zoom/resize reuses it.
   await rendering.current?.promise.catch(()=>undefined);
   if(!active||!canvas.current)return;
   const base=item.getViewport({scale:1}),scale=Math.min(2,Math.max(240,width-16)/base.width)*zoom,ratio=Math.min(window.devicePixelRatio||1,2),viewport=item.getViewport({scale:scale*ratio}),target=canvas.current;
   target.width=Math.ceil(viewport.width);target.height=Math.ceil(viewport.height);target.style.width=viewport.width/ratio+'px';target.style.height=viewport.height/ratio+'px';
   const context=target.getContext('2d');if(!context)throw new Error('Canvas unavailable');
   task=item.render({canvas:target,canvasContext:context,viewport});rendering.current=task;await task.promise;
   if(active){window.clearTimeout(timer);setBusy(false);callbacks.current.onReady();}
  }).catch(error=>{if(active&&error?.name!=='RenderingCancelledException'){window.clearTimeout(timer);setBusy(false);callbacks.current.onError('pdf-render-failed');}});
  return()=>{active=false;window.clearTimeout(timer);task?.cancel();};
 },[pdf,page,zoom,width]);
 return <div ref={container} className="m365-document-pdf"><div className="m365-document-preview-controls">
  <IconButton iconProps={{iconName:'ChevronLeft'}} ariaLabel="Previous PDF page" disabled={!pdf||busy||page<=1} onClick={()=>setPage(p=>p-1)}/><span role="status">Page {page} of {pdf?.numPages||'…'}</span>
  <IconButton iconProps={{iconName:'ChevronRight'}} ariaLabel="Next PDF page" disabled={!pdf||busy||page>=pdf.numPages} onClick={()=>setPage(p=>p+1)}/>
  <IconButton iconProps={{iconName:'ZoomOut'}} ariaLabel="Zoom out PDF" disabled={!pdf||zoom<=.5} onClick={()=>setZoom(z=>Math.max(.5,z-.25))}/><span>{Math.round(zoom*100)}%</span><IconButton iconProps={{iconName:'ZoomIn'}} ariaLabel="Zoom in PDF" disabled={!pdf||zoom>=3} onClick={()=>setZoom(z=>Math.min(3,z+.25))}/>
 </div>{busy&&<Spinner label="Rendering PDF…"/>}<div className="m365-document-pdf-scroll"><canvas ref={canvas} aria-label={'PDF page '+page} role="img"/></div></div>;
};
export default PdfDocumentPreview;
