/** Align only this controller's native section to the Dev Stories carousel content. */
export class HomePageAlignment {
 private styles=new Map<HTMLElement,string|null>();
 private observer:ResizeObserver|undefined;private mutations:MutationObserver|undefined;private frame=0;
 constructor(private controller:HTMLElement){}
 private set(el:HTMLElement,name:string,value:string):void{if(!this.styles.has(el))this.styles.set(el,el.getAttribute('style'));if(el.style.getPropertyValue(name)!==value)el.style.setProperty(name,value,'important');}
 private update=():void=>{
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
 private queue=():void=>{const win=this.controller.ownerDocument.defaultView;if(!win||this.frame)return;this.frame=win.requestAnimationFrame(()=>{this.frame=0;this.update();});};
 public start():void{
  const win=this.controller.ownerDocument.defaultView;if(!win)return;
  this.update();win.addEventListener('resize',this.queue);
  this.mutations=new win.MutationObserver(this.queue);
  this.mutations.observe(this.controller.closest('.CanvasComponent') || this.controller.ownerDocument.documentElement,{childList:true,subtree:true});this.queue();
 }
 public dispose():void{const win=this.controller.ownerDocument.defaultView;win?.removeEventListener('resize',this.queue);if(this.frame)win?.cancelAnimationFrame(this.frame);this.frame=0;this.observer?.disconnect();this.mutations?.disconnect();this.styles.forEach((value,el)=>{if(value===null)el.removeAttribute('style');else el.setAttribute('style',value);});this.styles.clear();}
}
