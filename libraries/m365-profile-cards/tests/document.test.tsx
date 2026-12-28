import { documentDom } from './document-dom';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';
import { DocumentDetails } from '../src/components/DocumentDetails';
import { documentDate, documentDisplayDate, documentKind, documentLabels, documentUrl } from '../src/models/DocumentDetails';
import { documentLinks, documentExtension } from '../src/components/DocumentDetailsPanel/documentLinks';
import { documentResult } from '../src/webComponents/documentResult';
import { preparePreview, framePolicyAllows, viewerMessage } from '../src/components/DocumentDetailsPanel/previewAccess';
import { DocumentPreview } from '../src/components/DocumentDetailsPanel';
import { beforeEach } from 'node:test';
beforeEach(()=>{globalThis.fetch=async()=>new Response('Access denied',{status:403});});
after(() => documentDom.window.close());

test('document URLs reject active schemes and credential-bearing URLs', () => {
  const base = 'https://example.test/sites/metrics/SitePages/DocumentManagement.aspx';
  for (const value of ['javascript:alert(1)', 'data:text/html,hi', 'file:///x', 'https://user:password@example.test/a', '']) assert.equal(documentUrl(value, base), undefined);
  assert.equal(documentUrl('/sites/docs/Guide.pdf', base), 'https://example.test/sites/docs/Guide.pdf');
});
test('document dates and display labels preserve missing values and decode taxonomy', () => {
  assert.equal(documentDate(''), undefined); assert.equal(documentDate('not-a-date'), undefined);
  assert.ok(documentDate('2026-12-25T00:00:00Z')?.includes('2026'));
  assert.equal(documentLabels('L0|#012345678-1234-1234-1234-123456789abc|Policy;GTSet|#x'), 'Policy');
  assert.equal(documentLabels('5;#Finance'), 'Finance');
  assert.equal(documentKind('true', '/a.aspx'), 'Document'); assert.equal(documentKind(null, '/a.aspx'), 'Page');
});

test('document and page dates use the requested source and fall back to Modified, never Review Date', () => {
  const item = { title: 'Guide', url: '/Guide.pdf', kind: 'Document' as const, createdDate: '2026-12-20T00:00:00Z', publishedDate: '2026-12-21T00:00:00Z', modifiedDate: '2026-12-22T00:00:00Z', reviewDate: '2027-01-01T00:00:00Z' };
  assert.deepEqual(documentDisplayDate(item), { label: 'Created', value: documentDate(item.createdDate) });
  assert.deepEqual(documentDisplayDate({ ...item, kind: 'Page' }), { label: 'Published', value: documentDate(item.publishedDate) });
  assert.deepEqual(documentDisplayDate({ ...item, createdDate: '' }), { label: 'Modified', value: documentDate(item.modifiedDate) });
  assert.deepEqual(documentDisplayDate({ ...item, kind: 'Page', publishedDate: 'invalid' }), { label: 'Modified', value: documentDate(item.modifiedDate) });
  assert.equal(documentDisplayDate({ ...item, createdDate: '', modifiedDate: '' }), undefined);
});
function setup(url = '/sites/documents/Guide.pdf') {
  const dom = documentDom;
  for (const name of ['window', 'document', 'HTMLElement', 'Element', 'HTMLDialogElement', 'Event', 'MouseEvent', 'navigator', 'Node', 'getComputedStyle']) Object.defineProperty(globalThis, name, { value: (dom.window as unknown as Record<string, unknown>)[name], configurable: true, writable: true });
  dom.window.matchMedia = (() => ({ matches:false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} })) as unknown as typeof dom.window.matchMedia;
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  dom.window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  const host = dom.window.document.createElement('main');
  dom.window.document.body.appendChild(host);
  const item = { title: '<img src=x onerror=alert(1)>', url, description: '<script>private</script>', kind: 'Document' as const, category: 'Policy', department: 'Finance' };
  act(() => { ReactDOM.render(<DocumentDetails document={item} showSummary/>, host); });
  return { host, dom, cleanup: () => { act(() => { ReactDOM.unmountComponentAtNode(host); }); host.remove(); } };
}
test('single-column result renders escaped content, metadata and a working accessible slide-out', () => {
  const v = setup();
  try {
    assert.equal(v.host.querySelector('img,script'), null);
    assert.deepEqual(Array.from(v.host.querySelectorAll('.m365-document-meta>span'), n => n.textContent), ['Document', 'Policy', 'Finance']);
    const trigger = v.host.querySelector<HTMLButtonElement>('.m365-document-title')!;
    trigger.focus(); act(() => trigger.click());
    const page = v.dom.window.document;
    assert.ok(page.querySelector('[role="dialog"]'));
    assert.equal(page.querySelector('.m365-document-preview iframe'), null, 'raw PDF source is never framed');
    assert.equal(page.querySelector('a[target="_blank"]')?.getAttribute('rel'), 'noopener noreferrer');
    assert.equal(page.querySelector('.m365-profile-panel-avatar'), null);
    assert.ok(page.querySelector('.m365-branded-panel-header'));
    assert.equal(page.querySelector('.m365-document-title')?.getAttribute('aria-expanded'), 'true');
    act(() => (page.querySelector('.m365-branded-panel-close') as HTMLButtonElement).click());
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    // jsdom has no browser keyboard default actions; a native keyboard
    // activation delivers a click with detail=0 to the semantic button.
    act(() => trigger.dispatchEvent(new v.dom.window.MouseEvent('click', {bubbles:true,cancelable:true,detail:0})));
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
  } finally { v.cleanup(); }
});
test('raw result mappings use the supplied physical fields and allow future date overrides', () => {
 const item = documentResult({Title:'Guide',Path:'/sites/metrics/a.docx',IsDocument:true,RefinableString100:'5;#Policy',RefinableString105:'Description',Created:'2026-12-01',FutureDate:'2027-01-01'}, {createdDate:'FutureDate'});
 assert.equal(item.category,'Policy'); assert.equal(item.description,'Description'); assert.equal(item.createdDate,'2027-01-01');
 assert.equal(item.department,undefined); assert.equal(item.kind,'Document');
 assert.equal(documentResult(null,null).title,'');
});
test('authenticated links retain the source site across all three sites and reject external previews', () => {
 for (const site of ['metrics','KaveriTravels','MarcusLumber']) {
  const url = 'https://example.test/sites/'+site+'/Documents/Guide.docx';
  const item = {title:'Guide',url,kind:'Document' as const,previewUrl:'https://example.test/sites/'+site+'/_layouts/15/WopiFrame.aspx?sourcedoc=x'};
  const links = documentLinks(item,'https://example.test/sites/metrics/SitePages/DocumentManagement.aspx');
  assert.ok(links.download?.startsWith('https://example.test/sites/'+site+'/_layouts/15/download.aspx?'));
  assert.equal(new URL(links.download!).searchParams.get('SourceUrl'),url);
  assert.equal(links.open,'https://example.test/sites/'+site+'/Documents/');
  assert.ok(links.preview?.includes('action=embedview'));
  assert.equal(documentLinks({...item,previewUrl:'https://public.example/view'},'https://example.test').preview,undefined);
 }
 assert.deepEqual(documentLinks({title:'Bad',url:'javascript:bad',kind:'Document'},'https://example.test'),{});
 assert.equal(documentExtension({title:'Bad',url:'https://[',kind:'Document'}),'');
 assert.equal(documentLinks({title:'Page',url:'/sites/metrics/a.aspx',kind:'Page'},'https://example.test').download,undefined);
});
test('unsafe result URLs cannot create a link or a slide-out open action', () => {
  const v = setup('javascript:alert(1)'); try { assert.equal(v.host.querySelector('a'), null); } finally { v.cleanup(); }
});
test('panel actions copy the actual URL, download without a new tab, and hide empty metadata', async () => {
 const v = setup();
 try {
  let copied = '';
  Object.defineProperty(v.dom.window.navigator,'clipboard',{configurable:true,value:{writeText:async (text:string) => {copied=text;}}});
  const trigger = v.host.querySelector<HTMLButtonElement>('.m365-document-title')!;
  act(() => trigger.click());
  const page = v.dom.window.document;
  const button = (text:string) => Array.from(page.querySelectorAll<HTMLButtonElement>('.m365-document-action-buttons button')).find(b => b.textContent === text)!;
  await act(async () => { button('Copy link').click(); await Promise.resolve(); });
  assert.equal(copied,'https://example.test/sites/documents/Guide.pdf');
  assert.ok(page.querySelector('[role="status"]')?.textContent?.includes('Link copied'));
  act(() => button('Download').click());
  const download = page.querySelector<HTMLIFrameElement>('.m365-document-download-frame')!;
  assert.ok(download.hidden); assert.ok(download.src.includes('/sites/documents/_layouts/15/download.aspx?'));
  assert.equal(page.querySelectorAll('.m365-document-action-buttons a[target="_blank"]').length,2);
  const labels = Array.from(page.querySelectorAll('.m365-document-metadata dt'),n=>n.textContent);
  assert.ok(labels.includes('Document Category:')); assert.ok(!labels.includes('Document Owner:'));
  Object.defineProperty(v.dom.window.navigator,'clipboard',{configurable:true,value:{writeText:async () => {throw new Error('denied');}}});
  await act(async () => { button('Copy link').click(); await Promise.resolve(); });
  assert.equal(page.querySelector<HTMLInputElement>('[aria-label="Document link to copy"]')?.value,copied);
 } finally {v.cleanup();}
});
test('only one selected result remains open and custom metadata/action options are honored', () => {
 const v = setup();
 try {
  const item = {title:'Second',url:'/sites/metrics/B.txt',kind:'Document' as const,properties:{Extra:'Actual'}};
  act(() => {ReactDOM.render(<><DocumentDetails document={item}/><DocumentDetails document={{...item,title:'Third'}} panelOptions={{enablePreview:false,actions:{view:false,open:false,download:false,copyLink:false},metadataFields:[{key:'extra',label:'Extra field',property:'Extra'}]}}/></>,v.host);});
  const links = v.host.querySelectorAll<HTMLButtonElement>('.m365-document-title');
  act(() => links[0].click()); act(() => links[1].click());
  assert.equal(links[0].getAttribute('aria-expanded'),'false');
  assert.equal(links[1].getAttribute('aria-expanded'),'true');
  const panels = v.dom.window.document.querySelectorAll('.m365-document-panel-content');
  const latest = panels[panels.length-1];
  assert.equal(latest.querySelector('.m365-document-preview'),null);
  assert.equal(latest.querySelector('.m365-document-action-buttons')?.children.length,0);
  assert.equal(latest.querySelector('dt')?.textContent,'Extra field:');
  assert.equal(latest.querySelector('dd')?.textContent,'Actual');
 } finally {v.cleanup();}
});
test('preview errors expose the authenticated View fallback and Escape returns focus', async () => {
 const v=setup();
 try {
  const trigger=v.host.querySelector<HTMLButtonElement>('.m365-document-title')!;
  trigger.focus(); act(()=>trigger.click());
  const page=v.dom.window.document;
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,0));});
  assert.equal(page.querySelector('.m365-document-preview iframe'),null);
  assert.ok(page.querySelector('.m365-document-preview-fallback')?.textContent?.includes('unavailable'));
  act(()=>Simulate.keyDown(page.querySelector('[role="dialog"]')!,{key:'Escape',keyCode:27,which:27}));
  assert.equal(trigger.getAttribute('aria-expanded'),'false');
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,300));});
  assert.equal(page.activeElement,trigger);
 } finally {v.cleanup();}
});
test('title activation survives a PnP-like host blocking delegated events and never navigates', async () => {
 const page=documentDom.window.document;
 const canvas=page.createElement('section');
 canvas.style.overflow='hidden'; canvas.style.transform='translateZ(0)';
 const host=page.createElement('m365-document-details');
 canvas.appendChild(host); page.body.appendChild(canvas);
 let captureEvents=0, delegatedEvents=0, navigations=0;
 canvas.addEventListener('click',event=>{
  captureEvents++;
  if ((event.target as Element).closest('a[href]')) navigations++;
 },true);
 // Registered before ReactDOM.render, just as a host's earlier listener may be.
 host.addEventListener('click',event=>{delegatedEvents++;event.stopImmediatePropagation();});
 const item={title:'A long DevStories document title',url:'/sites/metrics/Guide.pdf',kind:'Document' as const};
 try {
  act(()=>{ReactDOM.render(<DocumentDetails document={item} showSummary/>,host);});
  const trigger=host.querySelector<HTMLButtonElement>('.m365-document-title')!;
  assert.equal(trigger.tagName,'BUTTON');assert.equal(trigger.type,'button');
  assert.equal(trigger.hasAttribute('href'),false);assert.equal(trigger.getAttribute('aria-haspopup'),'dialog');
  assert.equal(trigger.getAttribute('aria-expanded'),'false');
  const location=page.location.href;
  const click=new documentDom.window.MouseEvent('click',{bubbles:true,cancelable:true,composed:true});
  let accepted=true;
  act(()=>{accepted=trigger.dispatchEvent(click);});
  assert.equal(accepted,false);assert.equal(click.defaultPrevented,true);
  assert.equal(captureEvents,1);assert.equal(delegatedEvents,0);assert.equal(navigations,0);
  assert.equal(page.location.href,location);assert.equal(trigger.getAttribute('aria-expanded'),'true');
  const dialog=page.querySelector<HTMLElement>('[role="dialog"]')!;
  assert.ok(dialog);assert.ok(page.body.contains(dialog));assert.equal(canvas.contains(dialog),false);
  const layer=dialog.closest<HTMLElement>('.ms-Layer')!;
  assert.ok(layer);assert.equal(documentDom.window.getComputedStyle(layer).position,'fixed');
  assert.equal(documentDom.window.getComputedStyle(layer).zIndex,'1000000');
  assert.notEqual(documentDom.window.getComputedStyle(dialog).display,'none');
  assert.notEqual(documentDom.window.getComputedStyle(dialog).visibility,'hidden');
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,250));});
  assert.equal(dialog.closest('[aria-hidden="true"]'),null);
  act(()=>{(page.querySelector('.m365-branded-panel-close') as HTMLButtonElement).click();});
  assert.equal(trigger.getAttribute('aria-expanded'),'false');
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,300));});
  assert.equal(page.activeElement,trigger);
  // Console .click() and keyboard-generated click both use the same listener.
  act(()=>trigger.click());assert.equal(trigger.getAttribute('aria-expanded'),'true');
 } finally {act(()=>{ReactDOM.unmountComponentAtNode(host);});canvas.remove();}
});
test('the scoped trigger listener is removed on replacement and unmount without duplicate activation', () => {
 const v=setup();
 try {
  const trigger=v.host.querySelector<HTMLButtonElement>('.m365-document-title')!;
  act(()=>{ReactDOM.render(<DocumentDetails document={{title:'Replacement',url:'javascript:bad',kind:'Document'}}/>,v.host);});
  const detachedClick=new v.dom.window.MouseEvent('click',{bubbles:true,cancelable:true});
  trigger.dispatchEvent(detachedClick);
  assert.equal(detachedClick.defaultPrevented,false);
  assert.equal(v.host.querySelector('button.m365-document-title'),null);
  act(()=>{ReactDOM.render(<DocumentDetails document={{title:'Valid',url:'/sites/metrics/Guide.txt',kind:'Document'}}/>,v.host);});
  const current=v.host.querySelector<HTMLButtonElement>('.m365-document-title')!;
  act(()=>{ReactDOM.unmountComponentAtNode(v.host);});
  const afterUnmount=new v.dom.window.MouseEvent('click',{bubbles:true,cancelable:true});
  current.dispatchEvent(afterUnmount);assert.equal(afterUnmount.defaultPrevented,false);
 } finally {v.cleanup();}
});
test('the registered PnP adapter opens the panel from bound data and cleans up when disconnected', async () => {
 // In a browser window.HTMLElement and the global HTMLElement are the same
 // binding. Mirror that relationship for PnP's native custom-element shim.
 Object.defineProperty(globalThis,'HTMLElement',{configurable:true,get:()=>documentDom.window.HTMLElement,set:value=>{documentDom.window.HTMLElement=value;}});
 const {DocumentDetailsWebComponent}=await import('../src/webComponents/DocumentDetailsWebComponent');
 const page=documentDom.window.document;
 if (!documentDom.window.customElements.get('m365-document-details'))
  documentDom.window.customElements.define('m365-document-details',DocumentDetailsWebComponent);
 const host=page.createElement('m365-document-details');
 host.setAttribute('data-document',JSON.stringify({Title:'Bound document',Path:'/sites/metrics/Bound.pdf',IsDocument:true,RefinableString100:'Policy'}));
 host.setAttribute('data-show-summary','true');
 host.setAttribute('data-options',JSON.stringify({enablePreview:false}));
 host.addEventListener('click',event=>event.stopImmediatePropagation());
 try {
  act(()=>{page.body.appendChild(host);});
  const trigger=host.querySelector<HTMLButtonElement>('.m365-document-title')!;
  assert.equal(trigger.textContent,'Bound document');assert.equal(trigger.type,'button');
  act(()=>trigger.click());
  assert.equal(trigger.getAttribute('aria-expanded'),'true');
  assert.ok(page.querySelector('[role="dialog"]'));
  assert.ok(page.querySelector('.m365-document-metadata')?.textContent?.includes('Policy'));
  act(()=>{host.setAttribute('data-document',JSON.stringify({Title:'Next document',Path:'/sites/metrics/Next.txt',IsDocument:true}));});
  const next=host.querySelector<HTMLButtonElement>('.m365-document-title')!;
  assert.equal(next.getAttribute('aria-expanded'),'false');assert.equal(next.textContent,'Next document');
  act(()=>next.click());assert.equal(next.getAttribute('aria-expanded'),'true');
  act(()=>host.remove());
  assert.equal(host.children.length,0);assert.equal(page.querySelector('[role="dialog"]'),null);
  const detachedClick=new documentDom.window.MouseEvent('click',{cancelable:true,bubbles:true});
  next.dispatchEvent(detachedClick);assert.equal(detachedClick.defaultPrevented,false);
 } finally {act(()=>host.remove());}
});
test('selected title overrides legacy header options without a duplicate body heading',()=>{
 const v=setup();try{
  act(()=>{ReactDOM.render(<DocumentDetails document={{title:'HousePlan-NewDesign2',url:'/sites/metrics/a.pdf',kind:'Document',fileType:'pdf'}} panelOptions={{headerTitle:'Document details',enablePreview:false}}/>,v.host);});
  act(()=>v.host.querySelector<HTMLButtonElement>('.m365-document-title')!.click());
  const page=v.dom.window.document;
  assert.equal(page.querySelector('.m365-branded-panel-header .m365-profile-panel-eyebrow')?.textContent,'HousePlan-NewDesign2');
  assert.equal(page.querySelector('.m365-document-panel-content h2'),null);
  assert.ok(page.querySelector('.m365-document-metadata')?.textContent?.includes('PDF'));
  assert.equal(page.querySelectorAll('.m365-document-action-buttons a,.m365-document-action-buttons button').length,4);
 }finally{v.cleanup();}
});
test('cross-site preview discovery preserves authorization and does not frame raw PDFs',async()=>{
 for(const site of ['metrics','KaveriTravels','MarcusLumber']){
  const links=documentLinks({title:'Guide',url:'https://example.test/sites/'+site+'/Docs/Guide.pdf',kind:'Document'},'https://example.test/sites/metrics');
  assert.equal(links.preview,undefined);assert.ok(links.previewLookup?.includes('/sites/'+site+'/_api/'));
  const requests:string[]=[];
  globalThis.fetch=async(input,init)=>{requests.push(String(input));assert.equal(init?.credentials,'same-origin');assert.equal(init?.mode,'same-origin');
   return String(input).includes('/_api/')?new Response(JSON.stringify({ServerRedirectedEmbedUri:'https://example.test/sites/'+site+'/_layouts/15/WopiFrame.aspx?sourcedoc=x'}),{headers:{'Content-Type':'application/json'}}):
    new Response('<html><title>Office viewer</title></html>',{headers:{'Content-Type':'text/html','X-Frame-Options':'SAMEORIGIN','Content-Security-Policy':"frame-ancestors 'self'"}});
  };
  const result=await preparePreview(links,new AbortController().signal);
  assert.equal(result.kind,'frame');assert.ok(result.url?.includes('action=embedview'));assert.equal(requests.length,2);
 }
});
test('preview access rejects denied responses, incorrect content and embedding restrictions',async()=>{
 const signal=new AbortController().signal;
 const frame={file:'https://example.test/a.pdf',preview:'https://example.test/_layouts/15/WopiFrame.aspx?x=1',previewKind:'frame' as const};
 for(const response of [new Response('denied',{status:403}),new Response('pdf',{headers:{'Content-Type':'application/pdf'}}),new Response('<html/>',{headers:{'Content-Type':'text/html','X-Frame-Options':'DENY'}}),new Response('<html/>',{headers:{'Content-Type':'text/html','Content-Security-Policy':"frame-ancestors 'none'"}}),new Response('<title>Access denied</title>',{headers:{'Content-Type':'text/html'}})]){
  globalThis.fetch=async()=>response;await assert.rejects(()=>preparePreview(frame,signal));
 }
 assert.equal(framePolicyAllows(new Headers({'Content-Security-Policy':"frame-ancestors https://other.test"}),'https://example.test'),false);
 globalThis.fetch=async()=>new Response('<html>Sign in</html>',{headers:{'Content-Type':'text/html'}});
 await assert.rejects(()=>preparePreview({preview:'https://example.test/a.txt',previewKind:'text'},signal));
});
test('TXT content is fetched and rendered as escaped text with no duplicate View action',async()=>{
 globalThis.fetch=async()=>new Response('<script>never execute</script>',{headers:{'Content-Type':'text/plain; charset=utf-8'}});
 const v=setup();try{
  await act(async()=>{ReactDOM.render(<DocumentPreview links={{file:'https://example.test/a.txt',preview:'https://example.test/a.txt',previewKind:'text'}} title="Text"/>,v.host);await new Promise(resolve=>setTimeout(resolve,0));});
  assert.equal(v.host.querySelector('script'),null);assert.equal(v.host.querySelector('pre')?.textContent,'<script>never execute</script>');
  assert.equal(v.host.querySelector('.m365-document-preview-fallback'),null);
  assert.equal(v.host.querySelector('a'),null);
 }finally{v.cleanup();}
});
test('native Office frames remain visible without a forwarded WOPI message and report transport evidence honestly',async()=>{
 globalThis.fetch=async()=>new Response('<html><title>Viewer</title></html>',{headers:{'Content-Type':'text/html'}});
 const v=setup();try{
  await act(async()=>{ReactDOM.render(<DocumentPreview service={{prepare:async()=>({kind:'frame',url:'https://example.test/_layouts/15/WopiFrame.aspx?x=1',method:'GET',strategy:'native'})}} links={{file:'https://example.test/a.docx'}} title="Office"/>,v.host);await new Promise(resolve=>setTimeout(resolve,0));});
  const frame=v.host.querySelector<HTMLIFrameElement>('iframe')!;
  assert.ok(frame);act(()=>Simulate.load(frame));assert.notEqual(frame.style.visibility,'hidden');
  assert.equal(v.host.querySelector('[data-preview-status]')?.getAttribute('data-preview-status'),'frame-loaded');
  const data=JSON.stringify({MessageId:'App_LoadingStatus',Values:{DocumentLoadedTime:1}});
  assert.equal(viewerMessage(new v.dom.window.MessageEvent('message',{data,origin:'https://evil.test',source:frame.contentWindow}),frame),false);
  assert.equal(viewerMessage(new v.dom.window.MessageEvent('message',{data,origin:'https://example.test',source:v.dom.window as unknown as Window}),frame),false);
  act(()=>{v.dom.window.dispatchEvent(new v.dom.window.MessageEvent('message',{data,origin:'https://example.test',source:frame.contentWindow}));});
  assert.equal(v.host.querySelector('[data-preview-status]')?.getAttribute('data-preview-status'),'office-app-ready');assert.equal(v.host.querySelector('.m365-document-preview-fallback'),null);
  assert.equal(frame.hasAttribute('sandbox'),false);
 }finally{v.cleanup();}
});
test('image preview validates media type and releases its authenticated object URL',async()=>{
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL;let revoked='';
 URL.createObjectURL=()=> 'blob:authenticated-image';
 URL.revokeObjectURL=value=>{revoked=value;};
 try{
  globalThis.fetch=async()=>new Response(new Uint8Array([137,80,78,71]),{headers:{'Content-Type':'image/png'}});
  const result=await preparePreview({preview:'https://example.test/a.png',previewKind:'image'},new AbortController().signal);
  assert.equal(result.kind,'image');assert.equal(result.url,'blob:authenticated-image');
  result.revoke?.();assert.equal(revoked,'blob:authenticated-image');
  globalThis.fetch=async()=>new Response('<svg/>',{headers:{'Content-Type':'image/svg+xml'}});
  await assert.rejects(()=>preparePreview({preview:'https://example.test/a.png',previewKind:'image'},new AbortController().signal));
 }finally{URL.createObjectURL=create;URL.revokeObjectURL=revoke;}
});
test('a viewer that never loads times out to a compact fallback with no duplicate View button',async()=>{
 globalThis.fetch=async()=>new Response('<html><title>Viewer</title></html>',{headers:{'Content-Type':'text/html'}});
 const v=setup();try{
  await act(async()=>{ReactDOM.render(<DocumentPreview service={{prepare:async()=>({kind:'frame',url:'https://example.test/_layouts/15/WopiFrame.aspx?x=1',method:'GET',strategy:'native'})}} links={{file:'https://example.test/a.docx'}} title="Office" timeoutMs={1000}/>,v.host);await new Promise(resolve=>setTimeout(resolve,10));});
  const frame=v.host.querySelector<HTMLIFrameElement>('iframe')!;assert.ok(frame);
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,1050));});
  assert.equal(v.host.querySelector('iframe'),null);
  assert.ok(v.host.querySelector('.m365-document-preview-fallback'));
  assert.equal(v.host.querySelector('a'),null);
 }finally{v.cleanup();}
});
test('POST preview responses target only the embedded frame with correctly encoded parameters',async()=>{
 const v=setup(),original=v.dom.window.HTMLFormElement.prototype.submit;let submitted:HTMLFormElement|undefined;
 v.dom.window.HTMLFormElement.prototype.submit=function(){submitted=this;};
 try{
  await act(async()=>{ReactDOM.render(<DocumentPreview links={{file:'https://example.test/a.docx'}} title="Office"
   service={{prepare:async()=>({kind:'frame',url:'https://example.test/_layouts/15/embed.aspx',method:'POST',strategy:'graph',parameters:[['token','private'],['name','A+B & C']]})}}/>,v.host);
   await new Promise(resolve=>setTimeout(resolve,0));});
  const frame=v.host.querySelector<HTMLIFrameElement>('iframe')!;
  assert.ok(submitted);assert.equal(submitted!.target,frame.name);assert.equal(submitted!.method,'post');
  assert.equal(submitted!.action,'https://example.test/_layouts/15/embed.aspx');
  assert.deepEqual(Array.from(submitted!.querySelectorAll('input'),input=>[input.name,input.value]),[['token','private'],['name','A+B & C']]);
  assert.equal(frame.hasAttribute('src'),false);
 }finally{v.dom.window.HTMLFormElement.prototype.submit=original;v.cleanup();}
});
test('a blocked POST preview becomes a compact fallback without crashing the search host',async()=>{
 const v=setup(),original=v.dom.window.HTMLFormElement.prototype.submit;
 v.dom.window.HTMLFormElement.prototype.submit=function(){throw new Error('form-action blocked');};
 try{
  await act(async()=>{ReactDOM.render(<DocumentPreview links={{file:'https://example.test/a.docx'}} title="Office"
   service={{prepare:async()=>({kind:'frame',url:'https://example.test/_layouts/15/embed.aspx',method:'POST',strategy:'graph',parameters:[]})}}/>,v.host);
   await new Promise(resolve=>setTimeout(resolve,0));});
  assert.ok(v.host.querySelector('.m365-document-preview-fallback'));assert.equal(v.host.querySelector('iframe'),null);
 }finally{v.dom.window.HTMLFormElement.prototype.submit=original;v.cleanup();}
});
test('closing the slide-out aborts an in-flight preview immediately',async()=>{
 const v=setup();let aborted=false;
 try{
  const service={prepare:(_item:unknown,signal:AbortSignal)=>new Promise<never>((_resolve,reject)=>signal.addEventListener('abort',()=>{aborted=true;reject(new DOMException('Aborted','AbortError'));},{once:true}))};
  act(()=>{ReactDOM.render(<DocumentDetails document={{title:'Pending',url:'/sites/metrics/a.docx',kind:'Document'}} panelOptions={{previewService:service}}/>,v.host);});
  act(()=>v.host.querySelector<HTMLButtonElement>('.m365-document-title')!.click());
  await act(async()=>{(v.dom.window.document.querySelector('.m365-branded-panel-close') as HTMLButtonElement).click();await Promise.resolve();});
  assert.equal(aborted,true);assert.equal(v.host.querySelector('.m365-document-title')?.getAttribute('aria-expanded'),'false');
 }finally{v.cleanup();}
});

test('preview timeout ends loading and Retry starts a fresh request',async()=>{
 const host=document.createElement('div');document.body.appendChild(host);let calls=0;
 const service={prepare:async()=>{calls++;if(calls===1)return new Promise<never>(()=>undefined);return {kind:'text' as const,text:'Rendered after retry'};}};
 await act(async()=>{ReactDOM.render(<DocumentPreview title="Retry" links={{file:'https://example.test/a.txt'}} service={service} timeoutMs={1000}/>,host);});
 await act(async()=>{await new Promise(resolve=>setTimeout(resolve,1100));});
 assert.equal(host.querySelector('section')?.getAttribute('aria-busy'),'false');assert.match(host.textContent||'',/Retry preview/);
 await act(async()=>{Simulate.click(Array.from(host.querySelectorAll('button')).find(button=>button.textContent?.includes('Retry preview'))!);});
 assert.match(host.textContent||'',/Rendered after retry/);assert.equal(calls,2);
 act(()=>ReactDOM.unmountComponentAtNode(host));host.remove();
});
test('switching documents ignores a late preparation result and revokes its image',async()=>{
 const host=document.createElement('div');document.body.appendChild(host);let finish!:(value:any)=>void,revoked=false;
 const service={prepare:async(item:any)=>item.url.endsWith('first.png')?new Promise<any>(resolve=>finish=resolve):{kind:'text' as const,text:'Second document'}};
 const render=(url:string)=>ReactDOM.render(<DocumentPreview title="Switch" links={{file:url}} document={{title:'Switch',url,kind:'Document'}} service={service}/>,host);
 await act(async()=>{render('https://example.test/first.png');});
 await act(async()=>{render('https://example.test/second.txt');});
 await act(async()=>{finish({kind:'image',url:'blob:first',revoke:()=>{revoked=true;}});});
 assert.equal(revoked,true);assert.match(host.textContent||'',/Second document/);assert.equal(host.querySelector('img'),null);
 act(()=>ReactDOM.unmountComponentAtNode(host));host.remove();
});
