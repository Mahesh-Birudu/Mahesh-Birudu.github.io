import {JSDOM} from 'jsdom';import {test,after} from 'node:test';import assert from 'node:assert/strict';
const dom=new JSDOM('<!doctype html><body></body>',{url:'https://example.test',pretendToBeVisual:true});Object.defineProperty(globalThis,'MessageChannel',{value:undefined,configurable:true,writable:true});
for(const name of ['window','document','HTMLElement','Element','Document','DocumentFragment','CustomEvent','MutationObserver','self','Event','MouseEvent','navigator','Node','getComputedStyle','requestAnimationFrame','cancelAnimationFrame'])Object.defineProperty(globalThis,name,{value:(dom.window as any)[name],configurable:true,writable:true});
dom.window.matchMedia=(()=>({matches:false,addListener(){},removeListener(){}})) as any;
after(()=>dom.window.close());
test('carousel renders one slide, changes via arrows/dots/keyboard, and opens mapped branded details',async()=>{
 const React=await import('react');const ReactDOM=await import('react-dom');const {act,Simulate}=await import('react-dom/test-utils');const {AnnouncementCarousel}=await import('../src/webparts/informationTechnology/components/AnnouncementCarousel');
 let refreshCount=0;const host=document.createElement('main');document.body.appendChild(host);const items=[{Id:1,Title:'First',ActivityType:'Maintenance',ActivityDescription:'First announcement',AffectedRegions:['US','UK'],ActivityStatus:'Scheduled',__metadata:{secret:'do not render'}},{Id:2,Title:'Second',ActivityType:'Deployment',ActivityStatus:'In Progress'}];
 act(()=>{ReactDOM.render(<AnnouncementCarousel title="IT Announcements" items={items} loading={false} site="https://example.test" refresh={()=>{refreshCount++;}} {...{viewAll:"https://example.test/legacy"}}/>,host);});
 assert.equal(host.querySelector('.it-heading a'),null);act(()=>{(host.querySelector('[aria-label="Refresh announcements"]') as HTMLElement).click();});assert.equal(refreshCount,1);assert.equal(host.querySelectorAll('[aria-roledescription=slide]').length,1);assert.match(host.textContent!,/First/);assert.match(host.textContent!,/US, UK/);assert.ok(host.querySelector('.it-carousel-placeholder'));
 act(()=>{(host.querySelector('[aria-label="Next announcement"]') as HTMLElement).click();});assert.equal(host.querySelector('h3')!.textContent,'Second');
 act(()=>{Simulate.keyDown(host.querySelector('.it-carousel')!,{key:'ArrowLeft'});});assert.equal(host.querySelector('h3')!.textContent,'First');
 act(()=>{(host.querySelectorAll('.it-carousel-dot')[1] as HTMLElement).click();});assert.equal(host.querySelector('h3')!.textContent,'Second');
 act(()=>{Simulate.keyDown(host.querySelector('.it-carousel')!,{key:'Home'});});act(()=>{(host.querySelector('.it-carousel-card') as HTMLElement).click();});
 assert.ok(document.querySelector('.m365-branded-panel-header'));assert.match(document.querySelector('[role=dialog]')!.textContent!,/Activity type/);assert.doesNotMatch(document.querySelector('[role=dialog]')!.textContent!,/__metadata|do not render/);
 act(()=>{(document.querySelector('.m365-branded-panel-close') as HTMLElement).click();});act(()=>{ReactDOM.unmountComponentAtNode(host);});host.remove();
});
test('carousel empty and error states do not render navigation',async()=>{
 const React=await import('react');const ReactDOM=await import('react-dom');const {act}=await import('react-dom/test-utils');const {AnnouncementCarousel}=await import('../src/webparts/informationTechnology/components/AnnouncementCarousel');const host=document.createElement('main');document.body.appendChild(host);
 act(()=>{ReactDOM.render(<AnnouncementCarousel title="Announcements" items={[]} loading={true} site="https://example.test"/>,host);});assert.match(host.textContent!,/Loading SharePoint content/);act(()=>{ReactDOM.render(<AnnouncementCarousel title="Announcements" items={[]} loading={false} site="https://example.test"/>,host);});assert.match(host.textContent!,/Nothing to display/);assert.equal(host.querySelector('.it-carousel-controls'),null);
 act(()=>{ReactDOM.render(<AnnouncementCarousel title="Announcements" items={[]} loading={false} error="Access denied" site="https://example.test"/>,host);});await act(async()=>{await new Promise(resolve=>setTimeout(resolve,300));});assert.match(host.textContent!,/Access denied/);act(()=>{ReactDOM.unmountComponentAtNode(host);});host.remove();
});

test('Quick Access tiles retain dynamic links and images with an accessible unavailable state and no editing UI',async()=>{
 const React=await import('react');const ReactDOM=await import('react-dom');const {act,Simulate}=await import('react-dom/test-utils');const {HelpServices}=await import('../src/webparts/informationTechnology/components/HelpServices');
 const host=document.createElement('main');document.body.appendChild(host);
 const items=Array.from({length:6},(_,i)=>({id:String(i),title:'Dynamic service '+i,description:'Hidden description',icon:'Help',image:i===1?'https://example.test/service.png':'',url:i===0?'https://example.test/request':'',newTab:i===0}));
 act(()=>{ReactDOM.render(<HelpServices title="How can we help you?" items={items} limit={12} loading={false}/>,host);});
 assert.equal(host.querySelectorAll('.it-service-tile').length,6);const link=host.querySelector('.it-service-tile[href]')!;assert.equal(link.getAttribute('href'),'https://example.test/request');assert.equal(link.getAttribute('target'),'_blank');assert.equal(link.getAttribute('rel'),'noopener noreferrer');
 const unavailable=host.querySelector('[aria-disabled=true]')!;assert.equal(unavailable.getAttribute('role'),'link');assert.match(unavailable.getAttribute('aria-label')!,/unavailable/);assert.equal(unavailable.getAttribute('href'),null);assert.equal(unavailable.getAttribute('tabindex'),'0');
 assert.equal(host.querySelectorAll('button,p').length,0);assert.doesNotMatch(host.textContent!,/Hidden description|not configured|Edit/);assert.equal(host.querySelector('img')!.getAttribute('src'),'https://example.test/service.png');
 act(()=>{Simulate.error(host.querySelector('img')!);});assert.equal(host.querySelector('img'),null);
 act(()=>{ReactDOM.unmountComponentAtNode(host);});host.remove();
});
