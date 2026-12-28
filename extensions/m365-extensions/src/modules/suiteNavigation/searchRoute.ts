/** Keep content searches on their current center; retain the established people destination elsewhere. */
export function searchDestination(site:string,path:string,query:string):string{
 const target=/\/SitePages\/(?:News|DocumentManagement)\.aspx$/i.test(path)?new URL(path,site):new URL(site.replace(/\/$/,'')+'/SitePages/ModernPnp.aspx');
 target.searchParams.set('q',query.trim());target.searchParams.set('k',query.trim());return target.href;
}
export class NewsSearchRoute {
 private handler?:EventListener;
 start(site:string,selector:string,navigate:(url:string)=>void=(url)=>window.location.assign(url)):void{
  this.dispose();this.handler=(event:Event):void=>{
   if(!/\/SitePages\/(?:News|DocumentManagement)\.aspx$/i.test(window.location.pathname))return;
   const target=event.target as HTMLElement;const box=target.closest(selector);if(!box)return;
   if(event.type==='keydown'&&((event as KeyboardEvent).key!=='Enter'||(event as KeyboardEvent).isComposing))return;
   if(event.type==='click'&&!target.closest('[role="button"],button'))return;
   if(event.type==='click'&&!/search/i.test(target.closest('[role="button"],button')?.getAttribute('aria-label')||''))return;
   const input=box.querySelector<HTMLInputElement>('input[role="combobox"],input[type="search"],input');if(!input)return;
   event.preventDefault();event.stopImmediatePropagation();navigate(searchDestination(site,window.location.pathname,input.value||'*'));
  };for(const event of ['keydown','submit','click'])document.addEventListener(event,this.handler,true);
 }
 dispose():void{if(this.handler)for(const event of ['keydown','submit','click'])document.removeEventListener(event,this.handler,true);this.handler=undefined;}
}
