import * as React from 'react';
import {Panel, PanelType} from '@fluentui/react/lib/Panel';
import {brandStyle} from '@mahesh/m365-search-brand';
import {BrandedPanelHeader} from './BrandedPanelHeader';
import {documentDetailsStyles} from './documentDetailsStyles';

export interface BrandedDetailsPanelProps {
  title:string;
  isOpen?:boolean;
  onDismiss:()=>void;
  closeLabel?:string;
  panelWidth?:number;
  returnFocus?:HTMLElement;
  className?:string;
}
// Shared across document details and every generic consumer in the current bundle.
const panelKey=Symbol.for('devstories.brandedDetails.active.v1');
const shared=globalThis as typeof globalThis & {[key:symbol]:WeakMap<Document,{id:symbol;dismiss:()=>void}>};
const activePanels=shared[panelKey]||(shared[panelKey]=new WeakMap());
export const BrandedDetailsPanel:React.FC<BrandedDetailsPanelProps>=({title,isOpen=true,onDismiss,closeLabel='Close details',panelWidth=520,returnFocus,className='',children})=>{
  const dismiss=React.useRef(onDismiss);dismiss.current=onDismiss;
  const id=React.useRef(Symbol('branded-panel'));
  const origin=React.useRef<HTMLElement>();
  const owner=returnFocus?.ownerDocument||document;
  React.useEffect(()=>{
    if(!isOpen)return;
    origin.current=returnFocus||(owner.activeElement as HTMLElement);
    const previous=activePanels.get(owner);
    if(previous&&previous.id!==id.current)previous.dismiss();
    activePanels.set(owner,{id:id.current,dismiss:()=>dismiss.current()});
    return()=>{if(activePanels.get(owner)?.id===id.current){activePanels.delete(owner);const target=origin.current;Promise.resolve().then(()=>{if(!activePanels.has(owner)&&target?.isConnected)target.focus();});}};
  },[isOpen,owner,returnFocus]);
  return <Panel isOpen={isOpen} onDismiss={()=>dismiss.current()} headerText={title}
    className={'m365-document-panel m365-branded-details-panel '+className} style={brandStyle() as React.CSSProperties}
    type={PanelType.custom} customWidth={Math.min(1200,Math.max(320,panelWidth||520))+'px'}
    isLightDismiss isBlocking hasCloseButton={false}
    focusTrapZoneProps={{ignoreExternalFocusing:true,firstFocusableSelector:'m365-branded-panel-close'}}
    onDismissed={()=>{if(!activePanels.has(owner)&&origin.current?.isConnected)origin.current.focus();}}
    onRenderNavigation={()=><BrandedPanelHeader title={title} closeLabel={closeLabel} autoFocus={false} onDismiss={()=>dismiss.current()}/>}
    styles={{main:{maxWidth:'100vw'},content:{padding:0},header:{position:'absolute',width:1,height:1,overflow:'hidden',clip:'rect(0 0 0 0)',padding:0,margin:0}}}>
    <style>{documentDetailsStyles}</style>
    <div className="m365-document-panel-content">{children}</div>
  </Panel>;
};
