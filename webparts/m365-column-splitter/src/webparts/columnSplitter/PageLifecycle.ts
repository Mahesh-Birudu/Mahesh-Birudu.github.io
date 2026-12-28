/** Standard browser lifecycle shared by controller instances; no timers or global DOM observer. */
export type PageSignal='change'|'hide'|'edit';
type Listener=(signal:PageSignal)=>void;
const subscriptions=new WeakMap<Window,{listeners:Set<Listener>;dispose:()=>void}>();
export function pageCanvas(controller:HTMLElement):HTMLElement {
 return controller.closest<HTMLElement>('.CanvasComponent,[data-automation-id="Canvas"],[data-sp-canvas]')||controller.closest<HTMLElement>('main,[role="main"]')||controller.parentElement||controller;
}
export function editingUrl(doc:Document):boolean {const url=new URL(doc.location.href);return (url.searchParams.get('Mode')||url.searchParams.get('mode')||'').toLowerCase()==='edit';}
export function subscribePageLifecycle(win:Window,listener:Listener):()=>void {
 let entry=subscriptions.get(win);
 if(!entry){
  const listeners=new Set<Listener>();const notify=(signal:PageSignal):void=>{[...listeners].forEach(fn=>fn(signal));};
  const changed=():void=>notify('change'),hide=():void=>notify('hide');
  const edit=(event:MouseEvent):void=>{
   const target=event.target as Element|null;if(!target?.closest)return;
   const command=target.closest<HTMLElement>('[data-automation-id]')?.getAttribute('data-automation-id')||'';
   const link=target.closest<HTMLAnchorElement>('a[href]');
   if(/pagecommandbar.*edit/i.test(command)||(link&&new URL(link.href,win.location.href).searchParams.get('Mode')?.toLowerCase()==='edit'))notify('edit');
  };
  const history=win.history,push=history.pushState,replace=history.replaceState;
  const pushWrapped:History['pushState']=function(...args){push.apply(history,args);changed();};
  const replaceWrapped:History['replaceState']=function(...args){replace.apply(history,args);changed();};
  history.pushState=pushWrapped;history.replaceState=replaceWrapped;
  for(const event of ['popstate','hashchange','pageshow'])win.addEventListener(event,changed);
  win.addEventListener('pagehide',hide);win.document.addEventListener('click',edit,true);
  entry={listeners,dispose:()=>{
   if(history.pushState===pushWrapped)history.pushState=push;
   if(history.replaceState===replaceWrapped)history.replaceState=replace;
   for(const event of ['popstate','hashchange','pageshow'])win.removeEventListener(event,changed);
   win.removeEventListener('pagehide',hide);win.document.removeEventListener('click',edit,true);subscriptions.delete(win);
  }};subscriptions.set(win,entry);
 }
 const current=entry;current.listeners.add(listener);
 return()=>{current.listeners.delete(listener);if(!current.listeners.size)current.dispose();};
}
