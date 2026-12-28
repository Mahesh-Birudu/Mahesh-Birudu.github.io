import {test} from 'node:test';
import * as assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {discoverWebParts,PageAdapter} from '../src/webparts/columnSplitter/PageAdapter.ts';
import {emptyOptions,LayoutOptions,validateOptions} from '../src/webparts/columnSplitter/model.ts';
const ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333'];
function fixture(){
 const dom=new JSDOM(`<main><div id="controller"><div id="mount"></div></div>${ids.map((id,i)=>`<section class="CanvasSection" id="origin${i}"><div data-automation-id="CanvasControl" class="ControlZone" id="${id}"><div data-sp-feature-instance-id="${id}" data-sp-feature-tag="test web part (Part ${i})"><button>Action ${i}</button></div></div></section>`).join('')}</main>`,{url:'https://example.sharepoint.com/sites/test/SitePages/Test.aspx'});
 const doc=dom.window.document;const controller=doc.getElementById('controller')!;const mount=doc.getElementById('mount')!;
 const options:LayoutOptions={...emptyOptions(),toggleTarget:'Tools',rows:ids.map((id,i)=>({id,webPartId:id,containerName:i<2?'Tools':'Content',width:i<2?'25':'75',columnOrder:i<2?1:2,stackOrder:i<2?i+1:1}))};
 return {dom,doc,controller,mount,options,adapter:new PageAdapter(doc,mount,controller)};
}
test('discovers stable instance IDs, excludes controller and unrelated page elements',()=>{
 const f=fixture();f.controller.innerHTML+='<div class="ControlZone" id="44444444-4444-4444-8444-444444444444"><div data-sp-feature-instance-id="44444444-4444-4444-8444-444444444444"></div></div>';
 assert.deepEqual(discoverWebParts(f.doc,f.controller,'ControlZone').map(p=>p.id),ids);f.dom.window.close();
});
test('groups actual nodes in stack order, retains click handlers, restores exact placement',()=>{
 const f=fixture();const nodes=ids.map(id=>f.doc.getElementById(id)!);let clicks=0;nodes[0].querySelector('button')!.addEventListener('click',()=>clicks++);
 f.adapter.apply(f.options,validateOptions(f.options),()=>{});
 assert.deepEqual([...f.mount.querySelectorAll('[data-container-name="Tools"] [data-automation-id="CanvasControl"]')],nodes.slice(0,2));
 (nodes[0].querySelector('button') as HTMLButtonElement).click();assert.equal(clicks,1);assert.equal(f.doc.getElementById('origin0')!.hidden,true);
 f.adapter.restore();ids.forEach((id,i)=>assert.equal(f.doc.getElementById(id)!.parentElement?.id,`origin${i}`));
 assert.equal(f.doc.getElementById('origin0')!.hidden,false);assert.equal(f.mount.children.length,0);assert.equal(nodes[0].className,'ControlZone');f.dom.window.close();
});
test('hide/show retains nodes and reallocates remaining width',()=>{
 const f=fixture();f.adapter.apply(f.options,validateOptions(f.options),()=>{});f.adapter.setHidden('Tools',true);
 assert.equal((f.mount.querySelector('[data-container-name="Tools"]') as HTMLElement).hidden,true);
 assert.equal((f.mount.firstElementChild as HTMLElement).style.gridTemplateColumns,'minmax(0, 75fr)');assert.equal(f.doc.getElementById(ids[0])!.isConnected,true);
 f.adapter.setHidden('Tools',false);assert.equal((f.mount.firstElementChild as HTMLElement).style.gridTemplateColumns,'minmax(0, 25fr) minmax(0, 75fr)');f.adapter.restore();f.dom.window.close();
});
test('does not hide an origin section containing an unselected part',()=>{
 const f=fixture();f.doc.getElementById('origin0')!.append(f.doc.getElementById(ids[2])!);
 const options={...f.options,rows:[{...f.options.rows[0],width:'100'}],toggleTarget:''};f.adapter.apply(options,validateOptions(options),()=>{});
 assert.equal(f.doc.getElementById('origin0')!.hidden,false);f.adapter.restore();f.dom.window.close();
});
test('missing and duplicate-owner targets fail before moving additional nodes',()=>{
 const f=fixture();f.adapter.apply(f.options,validateOptions(f.options),()=>{});
 const other=f.doc.createElement('div');f.doc.body.append(other);const second=new PageAdapter(f.doc,other,other);
 assert.throws(()=>second.apply(f.options,validateOptions(f.options),()=>{}),/missing/);
 assert.equal(f.mount.querySelectorAll('[data-automation-id="CanvasControl"]').length,3);f.adapter.restore();f.dom.window.close();
});
test('normalizes native Flexible positioning and restores inline styles',()=>{
 const f=fixture();const host=f.doc.getElementById(ids[0])!;host.firstElementChild!.setAttribute('data-flex-control-id',ids[0]);host.firstElementChild!.setAttribute('style','position: absolute; width: 378px; left: 100px;');
 const before=host.firstElementChild!.getAttribute('style');f.adapter.apply(f.options,validateOptions(f.options),()=>{});assert.equal((host.firstElementChild as HTMLElement).style.width,'100%');f.adapter.restore();assert.equal(host.firstElementChild!.getAttribute('style'),before);f.dom.window.close();
});
test('page edit transition restores content automatically',async()=>{
 const f=fixture();let message='';f.adapter.apply(f.options,validateOptions(f.options),m=>message=m);f.dom.window.history.pushState({},'','?Mode=Edit');f.doc.body.append(f.doc.createElement('span'));
 await new Promise(resolve=>setTimeout(resolve,0));assert.match(message,/editing/);assert.equal(f.doc.getElementById(ids[0])!.parentElement?.id,'origin0');f.adapter.restore();f.dom.window.close();
});
test('restoration is idempotent and preserves preexisting section styles',()=>{
 const f=fixture();f.doc.getElementById('origin0')!.setAttribute('style','display: flex; color: red;');const before=f.doc.getElementById('origin0')!.getAttribute('style');
 f.adapter.apply({...f.options,initiallyHidden:true},validateOptions(f.options),()=>{});assert.equal((f.mount.querySelector('[data-container-name="Tools"]') as HTMLElement).hidden,true);
 f.adapter.restore();f.adapter.restore();assert.equal(f.doc.getElementById('origin0')!.getAttribute('style'),before);f.dom.window.close();
});
test('rejects selected nested web parts without changing the page',()=>{
 const f=fixture();f.doc.getElementById(ids[0])!.append(f.doc.getElementById(ids[1])!);
 assert.throws(()=>f.adapter.apply(f.options,validateOptions(f.options),()=>{}),/Nested/);
 assert.equal(f.doc.getElementById(ids[1])!.parentElement?.id,ids[0]);assert.equal(f.mount.children.length,0);f.dom.window.close();
});
test('repairs an independently removed managed host without rebuilding other columns',async()=>{
 const f=fixture();let message='';f.adapter.apply(f.options,validateOptions(f.options),m=>message=m);const host=f.doc.getElementById(ids[0])!;host.remove();
 await new Promise(resolve=>setTimeout(resolve,0));assert.equal(message,'');assert.equal(host.parentElement?.dataset.webPartInstanceId,ids[0]);assert.equal(host.isConnected,true);f.adapter.restore();f.dom.window.close();
});
test('mobile media changes stack columns and unregister on restoration',()=>{
 const f=fixture();let change:((e:{matches:boolean})=>void)|undefined;let removed=false;
 Object.defineProperty(f.dom.window,'matchMedia',{value:()=>({matches:true,addEventListener:(_type:string,fn:typeof change)=>{change=fn;},removeEventListener:()=>{removed=true;}})});
 f.adapter.apply(f.options,validateOptions(f.options),()=>{});assert.equal((f.mount.firstElementChild as HTMLElement).style.gridTemplateColumns,'minmax(0, 1fr)');
 change!({matches:false});assert.equal((f.mount.firstElementChild as HTMLElement).style.gridTemplateColumns,'minmax(0, 25fr) minmax(0, 75fr)');f.adapter.restore();assert.equal(removed,true);f.dom.window.close();
});

test('column padding is isolated and native wrapper styles restore exactly',()=>{
 const f=fixture();const first=f.doc.getElementById(ids[0])!,second=f.doc.getElementById(ids[1])!;first.setAttribute('style','padding: 3px 4px; color: red;');const before=first.getAttribute('style');
 f.options.columnPadding=[{name:'Tools',paddingTop:20,paddingBottom:0,paddingLeft:12,paddingRight:8}];f.adapter.apply(f.options,validateOptions(f.options),()=>{});
 const column=f.mount.querySelector<HTMLElement>('[data-container-name="Tools"]')!;assert.equal(column.style.paddingTop,'20px');assert.equal(column.style.paddingBottom,'0px');assert.equal(column.style.paddingLeft,'12px');assert.equal(column.style.paddingRight,'8px');assert.equal(first.style.paddingTop,'0px');assert.equal(second.style.paddingTop,'0px');assert.equal(f.controller.style.padding,'');
 f.adapter.restore();assert.equal(first.getAttribute('style'),before);assert.equal(second.getAttribute('style'),null);f.dom.window.close();
});
test('native padding can be retained when removal is disabled',()=>{
 const f=fixture();const first=f.doc.getElementById(ids[0])!;first.style.paddingTop='9px';f.options.removeWebPartPadding=false;
 f.adapter.apply(f.options,validateOptions(f.options),()=>{});assert.equal(first.style.paddingTop,'9px');f.adapter.restore();assert.equal(first.style.paddingTop,'9px');f.dom.window.close();
});


test('creates all configured columns immediately and inserts a host delayed six seconds into the reserved slot',async()=>{
 const f=fixture();const delayed=f.doc.getElementById(ids[0])!;delayed.remove();
 f.adapter.apply(f.options,validateOptions(f.options),()=>{});const grid=f.mount.firstElementChild!;const tools=f.mount.querySelector('[data-container-name="Tools"]')!;
 assert.equal(f.mount.querySelectorAll('.m365-page-column').length,2);assert.equal(f.mount.querySelectorAll('.m365-page-slot').length,3);
 assert.equal(tools.children[0].getAttribute('data-pending'),'true');assert.equal(tools.children[1].firstElementChild?.id,ids[1]);assert.equal(f.mount.querySelector('[data-container-name="Content"] [data-automation-id="CanvasControl"]')?.id,ids[2]);
 assert.equal((grid as HTMLElement).style.gridTemplateColumns,'minmax(0, 25fr) minmax(0, 75fr)');
 await new Promise(resolve=>setTimeout(resolve,6000));f.doc.getElementById('origin0')!.append(delayed);await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(f.mount.firstElementChild,grid);assert.equal(tools.children[0].firstElementChild,delayed);assert.equal(tools.children[0].getAttribute('data-pending'),'false');assert.equal(f.mount.querySelectorAll('.m365-page-columns').length,1);
 f.adapter.apply(f.options,validateOptions(f.options),()=>{});assert.equal(f.mount.firstElementChild,grid);assert.equal(f.mount.querySelectorAll('.m365-page-managed-host').length,3);
 f.adapter.restore();ids.forEach((id,i)=>assert.equal(f.doc.getElementById(id)!.parentElement?.id,`origin${i}`));f.dom.window.close();
});

test('acquires empty CanvasControl instance shells before React or API content exists',async()=>{
 const f=fixture();const host=f.doc.getElementById(ids[0])!;host.replaceChildren();assert.equal(discoverWebParts(f.doc,f.controller,'ControlZone').some(p=>p.id===ids[0]),true);
 f.adapter.apply(f.options,validateOptions(f.options),()=>{});assert.equal(host.parentElement?.dataset.webPartInstanceId,ids[0]);const grid=f.mount.firstElementChild;
 host.innerHTML=`<div data-flex-control-id="${ids[0]}" style="position:absolute;width:400px">Asynchronous API result</div>`;await new Promise(resolve=>setTimeout(resolve,0));assert.equal((host.firstElementChild as HTMLElement).style.width,'100%');assert.equal(f.mount.firstElementChild,grid);
 f.adapter.restore();assert.equal((host.firstElementChild as HTMLElement).style.width,'400px');f.dom.window.close();
});

test('edit/read, save, discard and publish history transitions restore and reapply without waiting',()=>{
 const f=fixture();f.adapter.apply(f.options,validateOptions(f.options),()=>{});
 for(const action of ['save','discard','publish']){
  f.dom.window.history.pushState({},'','?Mode=Edit');assert.equal(f.mount.querySelector('.m365-page-columns'),null);assert.equal(f.doc.getElementById(ids[0])!.parentElement?.id,'origin0');
  f.dom.window.history.replaceState({},'',`?action=${action}`);assert.equal(f.mount.querySelectorAll('.m365-page-column').length,2);assert.equal(f.mount.querySelectorAll('.m365-page-managed-host').length,3);
 }
 f.adapter.restore();f.dom.window.close();
});

test('native edit click restores hosts during capture, before canvas edit handlers run',()=>{
 const f=fixture();f.adapter.apply(f.options,validateOptions(f.options),()=>{});const button=f.doc.createElement('button');button.setAttribute('data-automation-id','pageCommandBarEditButton');f.doc.body.append(button);let restored=false;
 button.addEventListener('click',()=>{restored=f.doc.getElementById(ids[0])!.parentElement?.id==='origin0';});button.click();assert.equal(restored,true);assert.equal(f.mount.children.length,0);
 f.dom.window.history.replaceState({},'','?Mode=Read');assert.equal(f.mount.querySelectorAll('.m365-page-managed-host').length,3);f.adapter.restore();f.dom.window.close();
});

test('query/vertical changes preserve the grid while native host replacements are adopted independently',async()=>{
 const f=fixture();f.adapter.apply(f.options,validateOptions(f.options),()=>{});const grid=f.mount.firstElementChild,old=f.doc.getElementById(ids[0])!;
 f.dom.window.history.pushState({},'','?q=help&v=documents');assert.equal(f.mount.firstElementChild,grid);
 const fresh=old.cloneNode(true) as HTMLElement;fresh.classList.remove('m365-page-managed-host');fresh.textContent='Refreshed search web part';f.doc.getElementById('origin0')!.append(fresh);
 await new Promise(resolve=>setTimeout(resolve,0));assert.equal(f.mount.firstElementChild,grid);assert.equal(f.mount.querySelector(`[id="${ids[0]}"]`),fresh);assert.equal(old.isConnected,false);assert.equal(f.mount.querySelectorAll(`[id="${ids[0]}"]`).length,1);
 f.adapter.restore();assert.equal(fresh.parentElement?.id,'origin0');f.dom.window.close();
});

test('pagehide/pageshow and browser back/forward do not retain moved hosts across pages',async()=>{
 const f=fixture();f.adapter.apply(f.options,validateOptions(f.options),()=>{});
 f.dom.window.dispatchEvent(new f.dom.window.Event('pagehide'));assert.equal(f.mount.children.length,0);f.dom.window.dispatchEvent(new f.dom.window.Event('pageshow'));assert.equal(f.mount.querySelectorAll('.m365-page-column').length,2);
 f.dom.window.history.pushState({},'','Other.aspx');assert.equal(f.mount.children.length,0);
 const back=new Promise(resolve=>f.dom.window.addEventListener('popstate',resolve,{once:true}));f.dom.window.history.back();await back;assert.equal(f.mount.querySelectorAll('.m365-page-column').length,2);
 const forward=new Promise(resolve=>f.dom.window.addEventListener('popstate',resolve,{once:true}));f.dom.window.history.forward();await forward;assert.equal(f.mount.children.length,0);
 f.adapter.restore();f.dom.window.close();
});

test('rebinds a replaced canvas using fresh native hosts rather than stale page elements',async()=>{
 const f=fixture();f.adapter.apply(f.options,validateOptions(f.options),()=>{});const old=f.doc.querySelector('main')!,newCanvas=f.doc.createElement('main');newCanvas.className='CanvasComponent';newCanvas.append(f.controller);
 ids.forEach((id,i)=>{const origin=f.doc.createElement('section');origin.className='CanvasSection';origin.id='new'+i;origin.innerHTML=`<div data-automation-id="CanvasControl" class="ControlZone" id="${id}"><div data-sp-feature-instance-id="${id}">Fresh ${i}</div></div>`;newCanvas.append(origin);});old.replaceWith(newCanvas);
 await new Promise(resolve=>setTimeout(resolve,0));assert.equal(f.mount.querySelectorAll('.m365-page-managed-host').length,3);assert.match(f.mount.textContent!,/Fresh 0/);assert.equal(f.doc.querySelectorAll(`[id="${ids[0]}"]`).length,1);
 f.adapter.restore();ids.forEach((id,i)=>assert.equal(f.doc.getElementById(id)!.parentElement?.id,'new'+i));f.dom.window.close();
});

test('scopes observation to canvas and shallow parent, batches late hosts, and disposes history hooks',async()=>{
 const f=fixture();const observeTargets:Node[]=[];let callbacks=0;const Native=f.dom.window.MutationObserver;const push=f.dom.window.history.pushState;
 class TrackedObserver extends Native {constructor(callback:MutationCallback){super((records,observer)=>{callbacks++;callback(records,observer);});}observe(target:Node,options:MutationObserverInit):void{observeTargets.push(target);super.observe(target,options);}}
 Object.defineProperty(f.dom.window,'MutationObserver',{value:TrackedObserver});
 f.adapter.apply(f.options,validateOptions(f.options),()=>{});assert.ok(observeTargets.every(target=>target===f.doc.querySelector('main')||target===f.doc.body));assert.ok(!observeTargets.includes(f.doc.documentElement));
 const before=callbacks;for(let i=0;i<50;i++)f.doc.getElementById(ids[0])!.firstElementChild!.append(f.doc.createElement('span'));await new Promise(resolve=>setTimeout(resolve,0));assert.ok(callbacks-before<=2,'no mutation feedback loop');
 f.adapter.restore();assert.equal(f.dom.window.history.pushState,push);const count=callbacks;f.doc.querySelector('main')!.append(f.doc.createElement('div'));await new Promise(resolve=>setTimeout(resolve,0));assert.equal(callbacks,count);f.dom.window.close();
});


test('does not touch a replacement canvas already in edit mode, then resumes on read attributes',async()=>{
 const f=fixture();f.adapter.apply(f.options,validateOptions(f.options),()=>{});const canvas=f.doc.querySelector('main')!;
 canvas.setAttribute('data-is-editing','true');await new Promise(resolve=>setTimeout(resolve,0));assert.equal(f.mount.children.length,0);ids.forEach((id,i)=>assert.equal(f.doc.getElementById(id)!.parentElement?.id,'origin'+i));
 canvas.removeAttribute('data-is-editing');await new Promise(resolve=>setTimeout(resolve,0));assert.equal(f.mount.querySelectorAll('.m365-page-managed-host').length,3);f.adapter.restore();f.dom.window.close();
});

test('keeps pending columns at configured width and supports hide/show before their hosts arrive',async()=>{
 const f=fixture();const delayed=f.doc.getElementById(ids[2])!;delayed.remove();f.options.toggleTarget='Content';f.options.initiallyHidden=true;
 f.adapter.apply(f.options,validateOptions(f.options),()=>{});const grid=f.mount.firstElementChild as HTMLElement;assert.equal(grid.style.gridTemplateColumns,'minmax(0, 25fr)');
 f.doc.getElementById('origin2')!.append(delayed);await new Promise(resolve=>setTimeout(resolve,0));assert.equal((f.mount.querySelector('[data-container-name="Content"]') as HTMLElement).hidden,true);
 f.adapter.setHidden('Content',false);assert.equal(grid.style.gridTemplateColumns,'minmax(0, 25fr) minmax(0, 75fr)');assert.equal(f.mount.firstElementChild,grid);f.adapter.restore();f.dom.window.close();
});
