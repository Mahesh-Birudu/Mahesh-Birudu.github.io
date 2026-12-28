import {CacheService} from '@mahesh/m365-cache-service';
import {documentDom} from './document-dom';
import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {DocumentPreviewService,graphPreviewFrame,PreviewAccessError,readPreviewBytes} from '../src/services/DocumentPreviewService';
import {tinyPdf} from './fixtures/tinyPdf';
after(()=>documentDom.window.close());
const uniqueId='11111111-2222-3333-4444-555555555555',listId='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const json=(value:unknown)=>new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json;odata=nometadata'}});
function fixture(site:string,extension:string,embed=''){
 const web='https://example.test/sites/'+site, path='/sites/'+site+'/Documents/Guide.'+extension, calls:Array<{url:string;init:RequestInit}>=[];
 const service=new DocumentPreviewService(async(url,init)=>{
  calls.push({url,init});assert.equal(init.credentials,'same-origin');assert.ok(init.signal);
  if(url.includes('GetWebUrlFromPageUrl'))return json({GetWebUrlFromPageUrl:web});
  if(url.includes('GetFileByServerRelativePath'))return json({UniqueId:uniqueId,ServerRelativeUrl:path,ListItemAllFields:{Id:42,ParentList:{Id:listId},ServerRedirectedEmbedUri:embed}});
  if(url.includes('getWOPIFrameUrl')){assert.equal(init.method,'POST');return json({value:web+'/_layouts/15/Doc.aspx?sourcedoc={'+uniqueId+'}&action=view'});}
  if(url.includes('/$value'))return new Response(tinyPdf(),{headers:{'Content-Type':'application/pdf'}});
  return new Response('not found',{status:404});
 });
 return {service,calls,item:{title:'Guide',url:'https://example.test'+path,kind:'Document' as const}};
}
test('Office matrix resolves missing search properties from the actual source sites',async()=>{
 for(const site of ['metrics','KaveriTravels','MarcusLumber'])for(const ext of ['doc','docx','xls','xlsx','ppt','pptx']){
  const f=fixture(site,ext),preview=await f.service.prepare(f.item,new AbortController().signal);
  assert.equal(preview.kind,'frame');if(preview.kind!=='frame')throw new Error('wrong strategy');
  assert.ok(preview.url.startsWith('https://example.test/sites/'+site+'/_layouts/15/'));
  assert.ok(preview.url.includes('action=embedview'));assert.equal(preview.identity?.uniqueId,uniqueId);assert.equal(preview.identity?.listId,listId);
  assert.equal(f.calls.length,3);assert.ok(f.calls[1].url.includes('/sites/'+site+'/_api/'));
 }
});
test('a valid indexed viewer URL opens immediately; SharePoint viewer enforces access',async()=>{
 const f=fixture('metrics','docx');
 const result=await f.service.prepare({...f.item,webUrl:'https://example.test/sites/metrics',previewUrl:'https://example.test/sites/metrics/_layouts/15/Doc.aspx?sourcedoc=x'},new AbortController().signal);
 assert.equal(result.kind,'frame');assert.equal(f.calls.length,0);
});
test('PDF matrix retrieves authorized bytes by verified source-site UniqueId',async()=>{
 for(const site of ['metrics','KaveriTravels','MarcusLumber']){
  const f=fixture(site,'pdf'),result=await f.service.prepare(f.item,new AbortController().signal);
  assert.equal(result.kind,'pdf');if(result.kind!=='pdf')throw new Error('wrong strategy');
  assert.equal(new TextDecoder().decode(result.data.subarray(0,8)),'%PDF-1.7');
  assert.ok(f.calls[2].url.includes('/sites/'+site+"/_api/web/GetFileById('"+uniqueId+"')/$value"));
 }
});
test('permission failures, sign-in HTML, missing identity and malformed PDF never become preview success',async()=>{
 for(const status of [401,403]){
  let calls=0;const service=new DocumentPreviewService(async()=>{calls++;return new Response('denied',{status});});
  await assert.rejects(()=>service.prepare({title:'Denied',url:'https://example.test/sites/metrics/a.docx',webUrl:'https://example.test/sites/metrics',kind:'Document'},new AbortController().signal),(e:unknown)=>e instanceof PreviewAccessError && e.status===status);
  assert.equal(calls,1);
 }
 const signal=new AbortController().signal,item={title:'Bad',url:'https://example.test/a.pdf',kind:'Document' as const,webUrl:'https://example.test'};
 await assert.rejects(()=>new DocumentPreviewService(async()=>new Response('<html>Sign in</html>',{headers:{'Content-Type':'text/html'}})).prepare(item,signal),/not-json/);
 await assert.rejects(()=>new DocumentPreviewService(async()=>json({})).prepare(item,signal),/missing-file-identity/);
 const service=new DocumentPreviewService(async(url)=>url.includes('/$value')?new Response('not a PDF',{headers:{'Content-Type':'application/pdf'}}):json({UniqueId:uniqueId}));
 await assert.rejects(()=>service.prepare(item,signal),/invalid-pdf/);
});
test('TXT remains safe plain text, images validate MIME, and cancellation/limits release data',async()=>{
 const signal=new AbortController().signal,item={title:'Text',url:'https://example.test/a.txt',kind:'Document' as const};
 const result=await new DocumentPreviewService(async()=>new Response('<script>text only</script>',{headers:{'Content-Type':'text/plain'}})).prepare(item,signal);
 assert.equal(result.kind,'text');if(result.kind==='text')assert.equal(result.text,'<script>text only</script>');
 await assert.rejects(()=>new DocumentPreviewService(async()=>new Response('<html/>',{headers:{'Content-Type':'text/html'}})).prepare(item,signal),/not-plain-text/);
 const controller=new AbortController();controller.abort();let requested=false;
 await assert.rejects(()=>new DocumentPreviewService(async()=>{requested=true;return json({});}).prepare(item,controller.signal));
 assert.equal(requested,false);
 await assert.rejects(()=>readPreviewBytes(new Response('123456'),3,signal),/file-too-large/);
 const image=await new DocumentPreviewService(async()=>new Response(new Uint8Array([137,80,78,71]),{headers:{'Content-Type':'image/png'}})).prepare({...item,url:'https://example.test/a.png'},signal);
 assert.equal(image.kind,'image');if(image.kind==='image'){assert.ok(image.url.startsWith('blob:'));image.revoke();}
});
test('optional Graph provider resolves site/list/driveItem and supports GET and POST results',async()=>{
 for(const method of ['GET','POST']){
  const f=fixture('KaveriTravels','docx'),requests:string[]=[];
  const graph={request:async(path:string)=>{requests.push(path);if(path.endsWith('/preview'))return method==='GET'?{getUrl:'https://example.test/_layouts/15/embed.aspx?id=1'}:{postUrl:'https://example.test/_layouts/15/embed.aspx',postParameters:'token=private&x=a%2Bb&x=second'};if(path.endsWith('/driveItem'))return {id:'item-x',parentReference:{driveId:'drive-x'}};return {id:'site-x'};}};
  const service=new DocumentPreviewService(async(url,init)=>{
   if(url.includes('GetWebUrlFromPageUrl'))return json({GetWebUrlFromPageUrl:'https://example.test/sites/KaveriTravels'});
   return json({UniqueId:uniqueId,ListItemAllFields:{Id:42,ParentList:{Id:listId}}});
  },graph);
  const result=await service.prepare(f.item,new AbortController().signal);
  assert.equal(result.kind,'frame');if(result.kind!=='frame')throw new Error('wrong strategy');
  assert.equal(result.method,method);assert.equal(result.strategy,'graph');assert.ok(requests[1].includes('/lists/'+listId+'/items/42/driveItem'));
  if(method==='POST')assert.deepEqual(result.parameters,[['token','private'],['x','a+b'],['x','second']]);
 }
 assert.throws(()=>graphPreviewFrame({getUrl:'https://evil.test/view'}),/invalid-graph-viewer/);
});
test('stream cancellation stops an in-flight authenticated binary read',async()=>{
 const controller=new AbortController();let cancelled=false;
 const stream=new ReadableStream<Uint8Array>({start(target){target.enqueue(new Uint8Array([1,2,3]));},cancel(){cancelled=true;}});
 const pending=readPreviewBytes(new Response(stream),100,controller.signal);
 setTimeout(()=>controller.abort(),10);
 await assert.rejects(()=>pending,(error:unknown)=>error instanceof DOMException && error.name==='AbortError');
 assert.equal(cancelled,true);
});
test('SharePoint case-insensitive canonical paths preserve the resolved file identity',async()=>{
 const service=new DocumentPreviewService(async()=>json({UniqueId:uniqueId,ServerRelativeUrl:'/sites/MarcusLumber/Documents/Guide.docx'}));
 const identity=await service.resolveIdentity({title:'Guide',url:'https://example.test/sites/marcuslumber/documents/guide.docx',webUrl:'https://example.test/sites/MarcusLumber',kind:'Document'},new AbortController().signal);
 assert.equal(identity.uniqueId,uniqueId);
});
test('missing optional REST embed properties recover through minimal File metadata',async()=>{
 let recovered=false;
 const service=new DocumentPreviewService(async(url)=>{
  const request=new URL(url),selected=request.searchParams.get('$select') || '';
  if(selected==='UniqueId,ServerRelativeUrl'){recovered=true;return json({UniqueId:uniqueId,ServerRelativeUrl:'/sites/metrics/a.docx'});}
  return new Response('Optional property not available',{status:400});
 });
 const result=await service.prepare({title:'Guide',url:'https://example.test/sites/metrics/a.docx',webUrl:'https://example.test/sites/metrics',kind:'Document'},new AbortController().signal);
 assert.equal(recovered,true);assert.equal(result.kind,'frame');
 if(result.kind==='frame')assert.equal(new URL(result.url).searchParams.get('sourcedoc'),'{'+uniqueId+'}');
});

test('metadata deduplication is scoped, cancellation independent, and temporary URLs excluded',async()=>{
 let calls=0,release!:()=>void;
 const gate=new Promise<void>(resolve=>release=resolve),scope='preview-test-'+Date.now();
 const cache=new CacheService(scope),service=new DocumentPreviewService(async()=>{calls++;await gate;return json({UniqueId:uniqueId,ListItemAllFields:{ServerRedirectedEmbedUri:'https://example.test/_layouts/15/Doc.aspx?token=private'}});},undefined,cache);
 const item={title:'Guide',kind:'Document' as const,url:'https://example.test/a.pdf',webUrl:'https://example.test'};
 const abort=new AbortController(),first=service.resolveIdentity(item,abort.signal),second=service.resolveIdentity(item,new AbortController().signal);
 abort.abort();await assert.rejects(first,{name:'AbortError'});release();
 assert.equal((await second).embedUrl,undefined);assert.equal(calls,1);
 await service.resolveIdentity(item,new AbortController().signal);assert.equal(calls,1);
 const isolated=new DocumentPreviewService(async()=>{calls++;return json({UniqueId:uniqueId});},undefined,new CacheService(scope+'-other-user'));
 await isolated.resolveIdentity(item,new AbortController().signal);assert.equal(calls,2);
});
test('retry ignores stale indexed URLs and resolves the current native viewer',async()=>{
 const f=fixture('metrics','xlsx','https://example.test/sites/metrics/_layouts/15/Doc.aspx?sourcedoc=current');
 const result=await f.service.prepare({...f.item,webUrl:'https://example.test/sites/metrics',previewUrl:'https://example.test/sites/metrics/_layouts/15/Doc.aspx?sourcedoc=stale'},new AbortController().signal,{refresh:true});
 assert.equal(result.kind,'frame');if(result.kind==='frame')assert.equal(new URL(result.url).searchParams.get('sourcedoc'),'current');
 assert.equal(f.calls.length,1);
});
test('failed metadata requests are not cached',async()=>{
 let calls=0;const service=new DocumentPreviewService(async()=>{calls++;return calls===1?new Response('denied',{status:403}):json({UniqueId:uniqueId});},undefined,new CacheService('failed-preview-'+Date.now()));
 const item={title:'Guide',kind:'Document' as const,url:'https://example.test/a.pdf',webUrl:'https://example.test'};
 await assert.rejects(service.resolveIdentity(item,new AbortController().signal),/http-403/);
 await service.resolveIdentity(item,new AbortController().signal);assert.equal(calls,2);
});
