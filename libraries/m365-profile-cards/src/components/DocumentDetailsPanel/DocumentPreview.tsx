import * as React from 'react';
import { DefaultButton, IconButton } from '@fluentui/react/lib/Button';
import { Spinner, SpinnerSize } from '@fluentui/react/lib/Spinner';
import { DocumentLinks } from './documentLinks';
import { viewerMessage } from './previewAccess';
import type { DocumentDetails } from '../../models/DocumentDetails';
import { DocumentPreviewService, DocumentPreview as PreviewResult, PreviewProvider, PreviewFrame } from '../../services/DocumentPreviewService';
class PreviewBoundary extends React.Component<{onError:()=>void;children:React.ReactNode},{failed:boolean}> {
  public state={failed:false};
  public static getDerivedStateFromError():{failed:boolean}{return {failed:true};}
  public componentDidCatch():void{this.props.onError();}
  public render():React.ReactNode{return this.state.failed?null:this.props.children;}
}
let frameNumber=0;
const ViewerFrame:React.FC<{preview:PreviewFrame;title:string;onLoad:()=>void;onError:()=>void;onReady:()=>void}> = ({preview,title,onLoad,onError,onReady})=>{
  const frame=React.useRef<HTMLIFrameElement>(null),form=React.useRef<HTMLFormElement>(null);
  const name=React.useRef('devstories-preview-'+(++frameNumber));
  const callbacks=React.useRef({onReady});callbacks.current={onReady};
  React.useEffect(()=>{
    const message=(event:MessageEvent):void=>{if(frame.current && viewerMessage(event,frame.current))callbacks.current.onReady();};
    window.addEventListener('message',message);
    if(preview.method==='POST' && form.current){
      try{HTMLFormElement.prototype.submit.call(form.current);}catch{onError();}
    }
    return ()=>window.removeEventListener('message',message);
  },[preview]);
  return <>
    <iframe ref={frame} name={name.current} src={preview.method==='GET'?preview.url:undefined} title={'Preview of '+title}
      referrerPolicy="same-origin" allowFullScreen
      onLoad={()=>{
        try{
          const doc=frame.current?.contentDocument;if(doc?.URL==='about:blank')return;
          if(doc && /access denied|sign in|request blocked|something went wrong/i.test(doc.title)){onError();return;}
        }catch{/* A native M365 viewer can redirect to an authorized cross-origin frame. */}
        // An iframe load is transport evidence, not proof of document rendering.
        onLoad();
        if(preview.strategy==='native')frame.current?.contentWindow?.postMessage(JSON.stringify({MessageId:'Host_PostmessageReady',SendTime:Date.now(),Values:{}}),new URL(preview.url).origin);
      }} onError={onError}/>
    {preview.method==='POST' && <form ref={form} method="POST" action={preview.url} target={name.current} hidden>
      {preview.parameters?.map(([key,value],index)=><input key={index} type="hidden" name={key} value={value}/>)}
    </form>}
  </>;
};
export const DocumentPreview:React.FC<{links:DocumentLinks;title:string;document?:DocumentDetails;service?:PreviewProvider;timeoutMs?:number;allowView?:boolean}> =
({links,title,document:item,service,timeoutMs=30000,allowView=true})=>{
  const [attempt,setAttempt]=React.useState(0);
  const LazyPdf=React.useMemo(()=>React.lazy(()=>import(/* webpackChunkName: "devstories-pdf-panel" */ './PdfDocumentPreview')),[attempt]);
  const provider=React.useMemo(()=>service || new DocumentPreviewService(),[service]);
  const [state,setState]=React.useState<'loading'|'viewer'|'failed'>('loading');
  const [prepared,setPrepared]=React.useState<PreviewResult>();
  const [evidence,setEvidence]=React.useState('requesting');
  const [expanded,setExpanded]=React.useState(false),[zoom,setZoom]=React.useState(1);
  const area=React.useRef<HTMLElement>(null),timer=React.useRef<number>();
  React.useEffect(()=>{
    const abort=new AbortController();let active=true,resource:PreviewResult|undefined;
    setPrepared(undefined);setState('loading');setEvidence('requesting');setZoom(1);setExpanded(false);
    timer.current=window.setTimeout(()=>{abort.abort();if(active){setState('failed');setEvidence('timeout');}},Math.max(1000,timeoutMs));
    const selected=item || {title,url:links.file||links.preview||'',kind:'Document' as const,previewUrl:links.preview};
    void provider.prepare(selected,abort.signal,{refresh:attempt>0}).then(value=>{
      resource=value;
      if(!active || abort.signal.aborted){if(value.kind==='image')value.revoke();return;}
      setPrepared(value);
      // Keep the deadline through module/worker loading and the first visible PDF page.
      if(value.kind==='text'){window.clearTimeout(timer.current);setState('viewer');setEvidence('text-rendered');}
    }).catch(error=>{if(active){window.clearTimeout(timer.current);setState('failed');setEvidence(error?.code || (abort.signal.aborted?'cancelled':'request-failed'));}});
    return ()=>{active=false;abort.abort();window.clearTimeout(timer.current);if(resource?.kind==='image')resource.revoke();};
  },[provider,item?.url,item?.previewUrl,item?.viewerUrl,item?.webUrl,links.file,links.preview,title,timeoutMs,attempt]);
  const loaded=(evidence:string):void=>{window.clearTimeout(timer.current);setState('viewer');setEvidence(evidence);};
  const failed=(code='render-unavailable'):void=>{window.clearTimeout(timer.current);setState('failed');setEvidence(code);};
  const expand=():void=>{
    if(document.fullscreenEnabled && area.current?.requestFullscreen)void area.current.requestFullscreen().catch(()=>setExpanded(value=>!value));
    else setExpanded(value=>!value);
  };
  return <section ref={area} className={'m365-document-preview'+(expanded?' m365-document-preview-expanded':'')} aria-label="Document preview" aria-busy={state==='loading'} data-preview-status={evidence} data-preview-strategy={prepared?.kind==='frame'?prepared.strategy:prepared?.kind}>
    {state==='loading' && prepared?.kind!=='pdf' && <Spinner size={SpinnerSize.medium} label="Loading preview…" styles={{circle:{borderTopColor:'var(--m365-primary)'},label:{color:'var(--m365-ink)'}}}/>}
    {prepared && state!=='failed' && <>
      <div className="m365-document-preview-controls">
        {(prepared.kind==='text'||prepared.kind==='image') && state==='viewer' && <>
          <IconButton iconProps={{iconName:'ZoomOut'}} ariaLabel="Zoom out" disabled={zoom<=0.5} onClick={()=>setZoom(value=>Math.max(.5,value-.25))}/>
          <span>{Math.round(zoom*100)}%</span>
          <IconButton iconProps={{iconName:'ZoomIn'}} ariaLabel="Zoom in" disabled={zoom>=3} onClick={()=>setZoom(value=>Math.min(3,value+.25))}/>
        </>}
        <DefaultButton text={expanded?'Reduce preview':'Expand preview'} iconProps={{iconName:'FullScreen'}} onClick={expand}/>
      </div>
      {prepared.kind==='text' && <pre className="m365-document-text" style={{fontSize:14*zoom}}>{prepared.text}</pre>}
      {prepared.kind==='image' && <div className="m365-document-image-scroll"><img src={prepared.url} alt={'Preview of '+title} style={{width:zoom*100+'%',maxWidth:'none'}} onLoad={event=>event.currentTarget.naturalWidth>0?loaded('image-decoded'):failed()} onError={()=>failed()}/></div>}
      {prepared.kind==='pdf' && <PreviewBoundary key={attempt} onError={()=>failed('pdf-module-unavailable')}><React.Suspense fallback={<Spinner label="Loading PDF renderer…"/>}><LazyPdf data={prepared.data} onReady={()=>loaded('pdf-page-rendered')} onError={failed}/></React.Suspense></PreviewBoundary>}
      {prepared.kind==='frame' && <ViewerFrame preview={prepared} title={title} onLoad={()=>loaded('frame-loaded')} onReady={()=>loaded('office-app-ready')} onError={()=>failed()}/>}
      {prepared.kind==='frame' && <button type="button" className="m365-document-preview-help" onClick={()=>failed()}>Preview not visible?</button>}
    </>}
    {state==='failed' && <div className="m365-document-preview-fallback" role="status">
      <p>{evidence==='http-403'||evidence==='http-401'?'Preview unavailable. You do not have access to this document.':evidence==='pdf-worker-unavailable'||evidence==='pdf-module-unavailable'?'The PDF renderer could not load.':evidence==='timeout'||evidence==='pdf-timeout'?'The preview took too long to load.':evidence==='pdf-password-protected'?'This PDF requires a password.':'Preview unavailable here.'}{allowView?' Use the View action above to open this file.':''}</p>
      <DefaultButton text="Retry preview" onClick={()=>setAttempt(value=>value+1)}/>
    </div>}
  </section>;
};
