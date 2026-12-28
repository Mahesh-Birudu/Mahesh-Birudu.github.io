import {homepageCss,homepageTokens,isHomepage,HomepageOptions} from '@mahesh/m365-search-brand/homepage';
import {isSearchPage,searchPageWidthCss} from './SearchPageWidth';
import {pageCanvas,editingUrl,subscribePageLifecycle} from './PageLifecycle';
/** Reuse the homepage sizing on opted-in search pages; preserve legacy alignment elsewhere. */
export class HomePageAlignment {
 private styles=new Map<HTMLElement,string|null>();
 private unsubscribe:(()=>void)|undefined;private paused=false;
 private observer:ResizeObserver|undefined;private mutations:MutationObserver|undefined;private frame=0;
 private homeCanvas:HTMLElement|undefined;private homeStyle:HTMLStyleElement|undefined;
 private layoutKind:'home'|'search'|undefined;
 private marks=new Map<HTMLElement,string[]>();
 constructor(private controller:HTMLElement,private homeOptions:HomepageOptions={}){}
 private mark(el:HTMLElement,name:string):void{if(el.hasAttribute(name))return;el.setAttribute(name,'');this.marks.set(el,[...(this.marks.get(el)||[]),name]);}
 private releaseHome():void{this.homeStyle?.remove();this.homeStyle=undefined;this.marks.forEach((names,el)=>names.forEach(name=>el.removeAttribute(name)));this.marks.clear();this.homeCanvas=undefined;this.layoutKind=undefined;}
 private updateHome():boolean{
  const doc=this.controller.ownerDocument,home=isHomepage(doc.location.pathname),search=isSearchPage(doc.location.pathname);if(!home&&!search){if(this.homeCanvas){this.releaseHome();this.restoreStyles();}return false;}
  const kind=home?'home':'search';
  const canvas=pageCanvas(this.controller);
  if(this.homeCanvas!==canvas||this.layoutKind!==kind){this.releaseHome();this.restoreStyles();this.homeCanvas=canvas;this.layoutKind=kind;this.mark(canvas,home?'data-ds-home-layout':'data-ds-search-layout');this.homeStyle=doc.createElement('style');this.homeStyle.textContent=home?homepageCss:searchPageWidthCss;doc.head.append(this.homeStyle);for(const [key,value] of Object.entries(homepageTokens(this.homeOptions)))this.set(canvas,key,value);}
  if(search){
   for(const zone of Array.from(canvas.querySelectorAll<HTMLElement>('.CanvasZone'))){
    this.mark(zone,'data-ds-search-row');
    if(zone.querySelector('.m365-verticals')){
     this.mark(zone,'data-ds-search-banner-row');
     for(const host of Array.from(zone.querySelectorAll<HTMLElement>('.ControlZone,[data-automation-id="CanvasControl"]'))){
      const parent=host.parentElement?.closest('.ControlZone,[data-automation-id="CanvasControl"]');
      if(!host.querySelector('.m365-verticals')&&(!parent||!zone.contains(parent)))this.mark(host,'data-ds-search-inset');
     }
    }
   }
   return true;
  }
  const hero=canvas.querySelector<HTMLElement>('.ds-carousel-frame');const heroZone=hero?.closest<HTMLElement>('.CanvasZone');if(heroZone)this.mark(heroZone,'data-ds-home-hero');
  for(const zone of Array.from(canvas.querySelectorAll<HTMLElement>('.CanvasZone')))if(zone!==heroZone&&!zone.contains(hero||null))this.mark(zone,'data-ds-home-row');
  return true;
 }
 private set(el:HTMLElement,name:string,value:string):void{if(!this.styles.has(el))this.styles.set(el,el.getAttribute('style'));if(el.style.getPropertyValue(name)!==value)el.style.setProperty(name,value,'important');}
 private update=():void=>{
  if(this.paused||editingUrl(this.controller.ownerDocument))return;
  if(!this.controller.isConnected){this.dispose();return;}
  if(this.updateHome())return;
  const doc=this.controller.ownerDocument,hero=doc.querySelector<HTMLElement>('.ds-carousel'),story=hero?.querySelector<HTMLElement>('.ds-carousel-story'),quick=hero?.querySelector<HTMLElement>('.ds-carousel-quick');
  const zone=this.controller.closest<HTMLElement>('.CanvasZone');
  if(!hero||!story||!quick||!zone||zone.contains(hero))return;
  const win=doc.defaultView;
  if(win?.ResizeObserver){if(!this.observer)this.observer=new win.ResizeObserver(this.queue);this.observer.observe(hero);}
  const left=story.getBoundingClientRect().left,right=quick.getBoundingClientRect().right,bounds=zone.getBoundingClientRect();
  if(right<=left||bounds.width<=0)return;
  this.set(zone,'padding-left',`${Math.max(0,left-bounds.left)}px`);this.set(zone,'padding-right',`${Math.max(0,bounds.right-right)}px`);this.set(zone,'box-sizing','border-box');
  const section=this.controller.closest<HTMLElement>('.CanvasSection'),wrapper=this.controller.closest<HTMLElement>('.CanvasZoneSectionContainer'),host=this.controller.closest<HTMLElement>('[data-automation-id="CanvasControl"],.ControlZone');
  if(wrapper){this.set(wrapper,'max-width','none');this.set(wrapper,'width','100%');}
  if(section){this.set(section,'padding-left','0px');this.set(section,'padding-right','0px');this.set(section,'width','100%');}
  if(host){this.set(host,'padding-left','0px');this.set(host,'padding-right','0px');}
  const grid=this.controller.querySelector<HTMLElement>('.m365-page-columns'),columns=grid?Array.from(grid.children).filter(e=>!(e as HTMLElement).hidden):[];
  if(grid&&columns.length===2&&quick.getBoundingClientRect().left>left+1){grid.style.gridTemplateColumns=`minmax(0, 1fr) minmax(0, ${quick.getBoundingClientRect().width}px)`;}
 };
 private queue=():void=>{const win=this.controller.ownerDocument.defaultView;if(!win||this.frame||this.paused)return;this.frame=win.requestAnimationFrame(()=>{this.frame=0;this.update();});};
 public start():void{
  const win=this.controller.ownerDocument.defaultView;if(!win)return;
  this.unsubscribe=subscribePageLifecycle(win,signal=>{
   this.paused=signal==='hide'||signal==='edit'||editingUrl(this.controller.ownerDocument);
   if(this.paused){if(this.frame)win.cancelAnimationFrame(this.frame);this.frame=0;this.observer?.disconnect();this.releaseHome();this.restoreStyles();}
   else this.queue();
  });
  this.update();win.addEventListener('resize',this.queue);
  this.mutations=new win.MutationObserver(records=>{
   const relevant='.CanvasZone,.ds-carousel,.ds-carousel-frame,.m365-page-columns,.m365-verticals';
   if(records.some(record=>[...Array.from(record.addedNodes),...Array.from(record.removedNodes)].some(node=>node.nodeType===1&&((node as Element).matches(relevant)||!!(node as Element).querySelector(relevant)))))this.queue();
  });
  this.mutations.observe(pageCanvas(this.controller),{childList:true,subtree:true});this.queue();
 }
 private restoreStyles():void{this.styles.forEach((value,el)=>{if(value===null)el.removeAttribute('style');else el.setAttribute('style',value);});this.styles.clear();}
 public dispose():void{const win=this.controller.ownerDocument.defaultView;win?.removeEventListener('resize',this.queue);if(this.frame)win?.cancelAnimationFrame(this.frame);this.frame=0;this.observer?.disconnect();this.mutations?.disconnect();this.unsubscribe?.();this.unsubscribe=undefined;this.releaseHome();this.restoreStyles();}
}
