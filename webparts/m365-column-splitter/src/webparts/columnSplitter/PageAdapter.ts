import {classNameIsValid,ContainerPlan,LayoutOptions,WebPartChoice} from './model';
import {editingUrl,pageCanvas,subscribePageLifecycle,PageSignal} from './PageLifecycle';

const owners=new WeakMap<HTMLElement,object>();
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export interface DiscoveredPart extends WebPartChoice {element:HTMLElement;}
function instanceId(element:HTMLElement):string|undefined {
 const feature=element.matches('[data-sp-feature-instance-id]')?element:element.querySelector<HTMLElement>('[data-sp-feature-instance-id]');
 const ids=[element.getAttribute('data-sp-feature-instance-id'),element.getAttribute('data-instance-id'),feature?.getAttribute('data-sp-feature-instance-id'),element.id,element.getAttribute('data-flex-control-id'),element.querySelector('[data-flex-control-id]')?.getAttribute('data-flex-control-id')];
 for(const value of ids)if(value&&uuid.test(value))return value.toLowerCase();
 for(const name of ['data-sp-controldata','data-sp-webpartdata']){
  const value=element.getAttribute(name)||element.querySelector('['+name+']')?.getAttribute(name);
  if(value)try{const data=JSON.parse(value);const id=data.instanceId||data.webPartData?.instanceId||data.id;if(typeof id==='string'&&uuid.test(id))return id.toLowerCase();}catch{/* Partially initialized native metadata; observe its next update. */}
 }
 return undefined;
}
/** Resolve native host shells, not React/content readiness. Scope all discovery to this page canvas. */
export function discoverWebParts(doc:Document,controller:HTMLElement,webPartClass:string,includeOwned=false,scope:HTMLElement=pageCanvas(controller)):DiscoveredPart[] {
 if(!classNameIsValid(webPartClass))return [];
 const result:DiscoveredPart[]=[];const ids=new Set<string>();const selector=`[data-automation-id="CanvasControl"],.${webPartClass}`;
 const candidates=[...(scope.matches(selector)?[scope]:[]),...Array.from(scope.querySelectorAll<HTMLElement>(selector))];
 for(const element of candidates){
  if(element===controller||element.contains(controller)||controller.contains(element))continue;
  const id=instanceId(element);if(!id||ids.has(id)||(!includeOwned&&owners.has(element)))continue;
  // A native CanvasControl shell is sufficient. Class-only fallbacks still need web-part evidence.
  if(!element.matches('[data-automation-id="CanvasControl"]')&&!element.matches('[data-sp-feature-instance-id]')&&!element.querySelector('[data-sp-feature-instance-id],[data-sp-web-part-id]'))continue;
  const feature=element.matches('[data-sp-feature-instance-id]')?element:element.querySelector('[data-sp-feature-instance-id]');
  const tag=feature?.getAttribute('data-sp-feature-tag')||'';
  const title=tag.match(/web part \((.+)\)/i)?.[1]||element.querySelector('[data-automation-id="canvas-hover-label"]')?.textContent?.trim()||`Web part ${id}`;
  ids.add(id);result.push({id,title,element});
 }
 return result;
}
interface SavedHost {id:string;element:HTMLElement;marker:Comment;parent:Node;next:Node|null;classAdded:boolean;}
interface HiddenSection {element:HTMLElement;hidden:boolean;style:string|null;}
export class PageAdapter {
 private saved=new Map<string,SavedHost>();private styles=new Map<HTMLElement,string|null>();private origins=new Set<HTMLElement>();private hiddenSections=new Map<HTMLElement,HiddenSection>();
 private containers=new Map<string,HTMLElement>();private slots=new Map<string,HTMLElement>();private grid:HTMLElement|undefined;
 private owner={};private observer:MutationObserver|undefined;private media:MediaQueryList|undefined;private unsubscribe:(()=>void)|undefined;
 private canvas:HTMLElement|undefined;private options:LayoutOptions|undefined;private plan:ContainerPlan[]=[];private hidden=new Set<string>();private narrow=false;
 private signature='';private page='';private editIntent=false;private pageHidden=false;private discoveryNeeded=false;private queued=false;private generation=0;private onInvalidated:((message:string)=>void)|undefined;
 public constructor(private doc:Document,private mount:HTMLElement,private controller:HTMLElement){}
 public apply(options:LayoutOptions,plan:ContainerPlan[],onInvalidated:(message:string)=>void):void {
  const signature=JSON.stringify({options,plan});
  if(this.options&&signature===this.signature){this.reconcile();return;}
  this.restore();
  if(!this.mount.isConnected||!this.controller.isConnected)throw new Error('The controller is no longer on the page.');
  const canvas=pageCanvas(this.controller);const parts=discoverWebParts(this.doc,this.controller,options.webPartClass,true,canvas);
  const ids=new Set(plan.flatMap(g=>g.rows.map(r=>r.webPartId.toLowerCase())));const selected=parts.filter(p=>ids.has(p.id)).map(p=>p.element);
  if(selected.some(el=>owners.has(el)))throw new Error('A configured web part is missing ownership or is controlled by another splitter. Original layout retained.');
  if(selected.some(a=>selected.some(b=>a!==b&&a.contains(b))))throw new Error('Nested web parts cannot be assigned together. Original layout retained.');
  this.options=options;this.plan=plan;this.signature=signature;this.page=this.doc.location.pathname;this.canvas=canvas;this.onInvalidated=onInvalidated;
  if(options.initiallyHidden&&options.toggleTarget)this.hidden.add(options.toggleTarget);
  const win=this.doc.defaultView;
  if(win?.MutationObserver)this.observer=new win.MutationObserver(this.onMutations);
  if(win)this.unsubscribe=subscribePageLifecycle(win,this.onPageSignal);
  if(win?.matchMedia){this.media=win.matchMedia(`(max-width: ${options.breakpoint}px)`);this.narrow=this.media.matches;this.media.addEventListener('change',this.onMediaChange);}
  try{this.reconcile();}catch(error){this.restore();throw error;}
 }
 private observe():void {
  if(!this.canvas||!this.observer)return;
  this.observer.observe(this.canvas,{childList:true,subtree:true,attributes:true,attributeFilter:['id','data-sp-feature-instance-id','data-instance-id','data-flex-control-id','data-sp-controldata','data-sp-webpartdata','contenteditable','data-is-editing','data-mode']});
  // Shallow sentinel for replacement of the canvas itself, not a document-wide subtree observer.
  if(this.canvas.parentElement)this.observer.observe(this.canvas.parentElement,{childList:true});
 }
 private onMutations=(records:MutationRecord[]):void=>{
  if(!this.controller.isConnected||!this.canvas?.isConnected){this.queue();return;}
  const native='[data-automation-id="CanvasControl"],[data-flex-control-id]';
  for(const record of records){
   if(record.target===this.canvas.parentElement)continue; // shallow sentinel is only for canvas removal
   if(record.type==='attributes'){this.discoveryNeeded=true;this.queue();return;}
   const target=record.target.nodeType===1?record.target as HTMLElement:record.target.parentElement;
   const inManaged=target?.closest('.m365-page-managed-host');
   const changed=[...Array.from(record.addedNodes),...Array.from(record.removedNodes)];
   if(changed.some(node=>node.nodeType===1&&((node as HTMLElement).matches(native)||!!(node as HTMLElement).querySelector(native)))){this.discoveryNeeded=true;this.queue();return;}
   // API results/text changes inside an existing host do not require a canvas scan.
   if(!inManaged&&(record.removedNodes.length||changed.some(node=>node.nodeType===1))&&!this.controller.contains(record.target)){this.discoveryNeeded=true;this.queue();return;}
  }
 };
 private queue=():void=>{
  if(this.queued||!this.options)return;this.queued=true;const generation=this.generation;
  Promise.resolve().then(()=>{if(generation!==this.generation)return;this.queued=false;this.reconcile();});
 };
 private onPageSignal=(signal:PageSignal):void=>{
  if(signal==='hide')this.pageHidden=true;
  if(signal==='change'){this.pageHidden=false;if(!editingUrl(this.doc))this.editIntent=false;}
  if(signal==='edit')this.editIntent=true;
  // Restore synchronously before native edit commands or history navigation proceed.
  if(signal==='hide'||signal==='edit'||editingUrl(this.doc)||this.doc.location.pathname!==this.page){
   this.observer?.disconnect();this.restoreDom();
   if(signal==='hide'||this.doc.location.pathname!==this.page)this.canvas=undefined;
   else this.observe();
   if(signal==='edit'||editingUrl(this.doc))this.onInvalidated?.('Original layout restored for page editing.');return;
  }
  this.discoveryNeeded=true;this.reconcile();
 };
 private isEditing():boolean{return this.editIntent||editingUrl(this.doc)||!!this.canvas?.matches('[data-is-editing="true"],[data-mode="edit"]')||!!this.canvas?.querySelector('[data-automation-id="CanvasControl"] [contenteditable="true"]');}
 private createGrid():void {
  const options=this.options!;const grid=this.doc.createElement('div');grid.className='m365-page-columns';grid.style.columnGap=`${options.gap}px`;grid.style.rowGap=`${options.stackGap??options.gap}px`;
  for(const group of this.plan){
   const column=this.doc.createElement('section');column.className='m365-page-column';column.setAttribute('aria-label',group.name);column.dataset.containerName=group.name;column.style.gap=`${options.stackGap??options.gap}px`;
   const padding=options.columnPadding?.find(c=>c.name===group.name);for(const side of ['Top','Bottom','Left','Right'] as const)column.style.setProperty(`padding-${side.toLowerCase()}`,`${padding?.[`padding${side}`]??0}px`);
   for(const row of group.rows){const slot=this.doc.createElement('div');slot.className='m365-page-slot';slot.dataset.webPartInstanceId=row.webPartId;slot.dataset.pending='true';column.append(slot);this.slots.set(row.webPartId.toLowerCase(),slot);}
   grid.append(column);this.containers.set(group.name,column);
  }
  this.grid=grid;this.updateVisibility();this.mount.append(grid);
 }
 private reconcile():void {
  if(!this.options)return;
  if(!this.controller.isConnected||!this.mount.isConnected){this.restore();return;}
  this.observer?.disconnect();
  try{
   if(this.pageHidden||this.doc.location.pathname!==this.page||this.isEditing()){this.restoreDom();return;}
   const canvas=pageCanvas(this.controller);
   if(this.canvas!==canvas){this.restoreDom();this.canvas=canvas;}
   if(this.isEditing()){this.restoreDom();return;}
   if(!this.grid?.isConnected){this.restoreDom();this.createGrid();this.onInvalidated?.('');}
   const nativeSelector=`[data-automation-id="CanvasControl"],.${this.options.webPartClass}`;
   // Ignore ordinary API/content refreshes inside healthy moved hosts. Only discover when a slot,
   // origin marker, host placement, or native canvas shape needs reconciliation.
   const needsDiscovery=this.discoveryNeeded||this.saved.size<this.slots.size||[...this.saved.values()].some(h=>!h.element.isConnected||!h.marker.isConnected||h.element.parentElement!==this.slots.get(h.id));
   const available=needsDiscovery?new Map(discoverWebParts(this.doc,this.controller,this.options.webPartClass,false,canvas).map(p=>[p.id,p.element])):new Map<string,HTMLElement>();
   this.discoveryNeeded=false;
   for(const [id,slot]of this.slots){
    const previous=this.saved.get(id);const replacement=available.get(id);
    if(previous&&replacement&&replacement!==previous.element){this.release(previous,false);this.saved.delete(id);}
    let saved=this.saved.get(id);
    if(!saved){
     const element=replacement;if(!element?.parentNode||owners.has(element))continue;
     if([...this.saved.values()].some(h=>h.element.contains(element)||element.contains(h.element)))continue;
     const parent=element.parentNode,next=element.nextSibling,marker=this.doc.createComment('m365-layout:'+id);parent.insertBefore(marker,element);
     saved={id,element,parent,next,marker,classAdded:!element.classList.contains('m365-page-managed-host')};this.saved.set(id,saved);owners.set(element,this.owner);element.classList.add('m365-page-managed-host');
     const origin=element.closest<HTMLElement>(`.${this.options.sectionClass}`)||element.closest<HTMLElement>('[data-automation-id="CanvasZoneEdit"],[data-automation-id="CanvasZone"]');if(origin&&!origin.contains(this.controller))this.origins.add(origin);
     if(this.options.removeWebPartPadding!==false){this.saveStyle(element);element.style.setProperty('padding','0','important');}
    }
    if(saved.element.parentElement!==slot)slot.append(saved.element);
    slot.dataset.pending='false';
    saved.element.querySelectorAll<HTMLElement>('[data-flex-control-id]').forEach(child=>{
     if(child.getAttribute('data-flex-control-id')?.toLowerCase()!==id||this.styles.has(child))return;this.saveStyle(child);child.style.position='relative';child.style.left='auto';child.style.top='auto';child.style.width='100%';child.style.maxWidth='100%';child.style.transform='none';
    });
   }
   for(const [element,value]of this.styles){if(!element.isConnected){if(value===null)element.removeAttribute('style');else element.setAttribute('style',value);this.styles.delete(element);}}
   for(const origin of this.origins){
    const remaining=origin.querySelector(nativeSelector);const hidden=this.hiddenSections.get(origin);
    if(remaining&&hidden){this.restoreSection(hidden);this.hiddenSections.delete(origin);}
    else if(!remaining&&!hidden&&origin.isConnected){this.hiddenSections.set(origin,{element:origin,hidden:origin.hidden,style:origin.getAttribute('style')});origin.hidden=true;origin.style.setProperty('display','none','important');}
   }
  }finally{if(this.options)this.observe();}
 }
 private saveStyle(element:HTMLElement):void{if(!this.styles.has(element))this.styles.set(element,element.getAttribute('style'));}
 private release(host:SavedHost,restorePosition:boolean):void {
  const {element,marker,parent,next,classAdded}=host;
  if(restorePosition){
   if(marker.parentNode?.isConnected)marker.parentNode.insertBefore(element,marker);
   else if(parent.isConnected)parent.insertBefore(element,next?.parentNode===parent?next:null);
   else if(this.controller.isConnected&&this.mount.contains(element)&&this.doc.location.pathname===this.page){
    const replacement=this.options&&discoverWebParts(this.doc,this.controller,this.options.webPartClass).some(part=>part.id===host.id);
    if(!replacement)this.controller.parentNode?.insertBefore(element,this.controller.nextSibling);
   }
  }
  if(!restorePosition)element.remove();
  marker.remove();if(classAdded)element.classList.remove('m365-page-managed-host');owners.delete(element);
  for(const [styled,value]of this.styles){if(styled===element||element.contains(styled)){if(value===null)styled.removeAttribute('style');else styled.setAttribute('style',value);this.styles.delete(styled);}}
 }
 private restoreSection(saved:HiddenSection):void{saved.element.hidden=saved.hidden;if(saved.style===null)saved.element.removeAttribute('style');else saved.element.setAttribute('style',saved.style);}
 private restoreDom():void {
  [...this.saved.values()].reverse().forEach(host=>this.release(host,true));this.saved.clear();this.styles.clear();
  this.hiddenSections.forEach(saved=>this.restoreSection(saved));this.hiddenSections.clear();this.origins.clear();
  this.grid?.remove();this.grid=undefined;this.containers.clear();this.slots.clear();
 }
 private onMediaChange=(event:MediaQueryListEvent):void=>{this.narrow=event.matches;this.updateVisibility();};
 private updateVisibility():void {
  const visible=this.plan.filter(group=>!this.hidden.has(group.name));this.containers.forEach((element,name)=>{element.hidden=this.hidden.has(name);});
  const columns=this.narrow?'minmax(0, 1fr)':visible.map(group=>`minmax(0, ${group.width}fr)`).join(' ');
  if(this.grid&&this.grid.style.gridTemplateColumns!==columns)this.grid.style.gridTemplateColumns=columns;
 }
 public setHidden(name:string,value:boolean):void{if(!this.containers.has(name))return;if(value)this.hidden.add(name);else this.hidden.delete(name);this.updateVisibility();}
 public restore():void {
  this.generation++;this.queued=false;this.observer?.disconnect();this.observer=undefined;this.unsubscribe?.();this.unsubscribe=undefined;
  this.media?.removeEventListener('change',this.onMediaChange);this.media=undefined;this.restoreDom();
  this.options=undefined;this.plan=[];this.hidden.clear();this.canvas=undefined;this.signature='';this.page='';this.editIntent=false;this.pageHidden=false;this.discoveryNeeded=false;this.onInvalidated=undefined;
 }
}
