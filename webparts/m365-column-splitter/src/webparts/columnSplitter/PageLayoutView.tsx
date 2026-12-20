import * as React from 'react';
import { PageAdapter } from './PageAdapter';
import { LayoutOptions, validateOptions } from './model';
export const PageLayoutView:React.FC<{options:LayoutOptions;controller:HTMLElement}>=({options,controller})=>{
  const mount=React.useRef<HTMLDivElement>(null);const adapter=React.useRef<PageAdapter>();
  const[status,setStatus]=React.useState('');const[active,setActive]=React.useState(true);
  const[hidden,setHidden]=React.useState(options.initiallyHidden);
  const signature=JSON.stringify(options);
  React.useLayoutEffect(()=>{
    if(!active||!mount.current)return;
    const instance=new PageAdapter(controller.ownerDocument,mount.current,controller);adapter.current=instance;
    let cancelled=false;let timer:ReturnType<typeof setTimeout>|undefined;let waiting:MutationObserver|undefined;
    const start=():void=>{
      if(cancelled)return;
      try{
        const plan=validateOptions(options);
        instance.apply(options,plan,message=>{if(!cancelled){setStatus(message);setActive(false);}});
        waiting?.disconnect();waiting=undefined;
        setHidden(options.initiallyHidden);setStatus('');
      }catch(error){
        const message=(error as Error).message;
        if(message.includes('missing')){
          setStatus('Waiting for the selected web parts to load...');
          const Observer=controller.ownerDocument.defaultView?.MutationObserver;
          if(!waiting&&Observer){waiting=new Observer(()=>{if(timer)clearTimeout(timer);timer=setTimeout(start,100);});waiting.observe(controller.ownerDocument.documentElement,{childList:true,subtree:true});}
        }
        else setStatus(message);
      }
    };
    start();return()=>{cancelled=true;waiting?.disconnect();if(timer)clearTimeout(timer);instance.restore();adapter.current=undefined;};
  },[signature,active,controller]);
  return <div className="m365-page-layout">
    {(options.showRestoreButton===true || (active && !!options.toggleTarget)) && <div className="m365-layout-toolbar">
      {active&&options.toggleTarget&&<button className="m365-layout-primary" type="button" aria-expanded={!hidden} onClick={()=>{adapter.current?.setHidden(options.toggleTarget,!hidden);setHidden(!hidden);}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 4h18l-7 8v7l-4 2v-9Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg><span>{hidden?options.showText:options.hideText}</span><svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" style={{transform:hidden?undefined:'rotate(180deg)'}}><path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></button>}
      {options.showRestoreButton===true && <button className="m365-layout-recovery" type="button" title={active?'Restore original layout':'Apply configured layout'} aria-label={active?'Restore original layout':'Apply configured layout'} onClick={()=>{setActive(value=>!value);setStatus('');}}><svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M6 4 2 8l4 4M2 8h10a5 5 0 0 1 0 10" stroke="currentColor" strokeWidth="1.5"/></svg></button>}
    </div>}
    {status&&<p role="status" className="m365-layout-notice">{status}</p>}
    <div ref={mount}/>
  </div>;
};
