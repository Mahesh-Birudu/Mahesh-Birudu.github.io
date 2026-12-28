import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';import vm from 'node:vm';import ts from 'typescript';import {ITAnnouncementService} from '../src/webparts/informationTechnology/services/ITAnnouncementService';import {ITRequestService} from '../src/webparts/informationTechnology/services/ITRequestService';import {health} from '../src/webparts/informationTechnology/models';
const require=createRequire(import.meta.url);
// Replace only SPFx host adapters. The real DataClient and unchanged shared cache execute below.
const source=ts.transpileModule(readFileSync('src/webparts/informationTechnology/services/DataClient.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const exportsObject:Record<string,any>={};vm.runInNewContext(source,{exports:exportsObject,URL,require:(id:string)=>id==='@microsoft/sp-http'?{SPHttpClient:{configurations:{v1:{}}}}:id==='@pnp/sp'?{spfi:()=>({using(){return this;},web:{currentUser:{select:()=>async()=>({Id:7})}}}),SPFx:()=>({})}:id.startsWith('@pnp/')?{}:require(id)});
const DataClient=exportsObject.DataClient;
function client(user:string,host='https://cache-test.sharepoint.com/sites/it'){
 const urls:string[]=[];
 const context={
  pageContext:{web:{absoluteUrl:host},user:{loginName:user}},
  spHttpClient:{get:async(url:string)=>{
   urls.push(url);await Promise.resolve();
   return {ok:true,json:async()=>url.includes('/fields/')?{Choices:['Teams']}:url.endsWith('$top=5')?{value:[{Id:9,Title:'Latest'}],'@odata.nextLink':host+'/_api/do-not-follow'}:{value:[{Id:1,Title:'Request'}]}};
  }}
 };
 return{data:new DataClient(context),urls};
}
test('same-user consumers share requests; source sites, lists and users remain isolated',async()=>{
 const one=client('scope-a'),two=client('scope-a'),other=client('scope-b');
 const [first,second]=await Promise.all([new ITRequestService(one.data).load('','My IT Requests'),new ITRequestService(two.data).load('','My IT Requests')]);assert.deepEqual(first,second);assert.equal(one.urls.length+two.urls.length,1);assert.match(one.urls[0],/RequestedById eq 7/);
 await new ITRequestService(other.data).load('','My IT Requests');assert.equal(other.urls.length,1);
 await new ITRequestService(one.data).load('https://cache-test.sharepoint.com/sites/other','My IT Requests');await new ITRequestService(one.data).load('','Other requests');assert.equal(one.urls.length,3);
});
test('latest query is Created ordered, bounded to five and never follows nextLink; health paginates separately',async()=>{
 const {data,urls}=client('latest-test');const service=new ITAnnouncementService(data);await service.latest('','IT Announcements');assert.equal(urls.length,1);assert.match(urls[0],/\$orderby=Created desc,Id desc&\$top=5$/);
 let page=0;data.context.spHttpClient.get=async()=>({ok:true,json:async()=>++page===1?{value:[{Id:1,Title:'A'}],'@odata.nextLink':'https://cache-test.sharepoint.com/sites/it/_api/next'}:{value:[{Id:2,Title:'Older active incident'}]}});
 assert.equal((await service.load('','IT Announcements')).length,2);assert.equal(page,2);
});
test('category TTLs and targeted refresh preserve requests, taxonomy and choices',async()=>{
 const {data,urls}=client('targeted-test');const seen:{key:string;ttl:number}[]=[];const original=data.cache.getOrLoad.bind(data.cache);data.cache.getOrLoad=(key:string,ttl:number,load:()=>Promise<unknown>)=>{seen.push({key,ttl});return original(key,ttl,load);};
 const root=data.root('','IT Announcements');const service=new ITAnnouncementService(data);
 await service.latest('','IT Announcements');await service.load('','IT Announcements');await service.choices('','IT Announcements');await data.get(data.site('')+'/_api/v2.1/termStore/groups');await new ITRequestService(data).load('','My IT Requests');
 for(const [category,ttl]of [['requests',120000],['latest',300000],['health',120000],['terms',1800000],['choices',1800000]] as const)assert.ok(seen.some(x=>x.key.startsWith(category+'|')&&x.ttl===ttl));
 const before=urls.length;data.invalidate('health','','IT Announcements');await service.load('','IT Announcements');await service.latest('','IT Announcements');await service.choices('','IT Announcements');await new ITRequestService(data).load('','My IT Requests');assert.equal(urls.length,before+1);assert.ok(seen.some(x=>x.key.startsWith('health|'+root)));
});
test('an unknown unresolved incident prevents an operational summary',()=>{
 const rows=[{Id:1,Title:'Operational notice',AffectedServices:['Teams'],ActivityStatus:'In Progress',ServiceHealthStatus:'Operational'},{Id:2,Title:'Incident without health',AffectedServices:['Teams'],ActivityType:'Service Outage',ActivityStatus:'In Progress'}];assert.equal(health(rows,['Teams'])[0].status,'Unknown');
 rows[1].ServiceHealthStatus='Operational';assert.equal(health(rows,['Teams'])[0].status,'Unknown');
});

test('Channel group and IT set supply service images, labels and links from actual term properties',async()=>{
 const {TermStoreService}=await import('../src/webparts/informationTechnology/services/TermStoreService');
 const calls:string[]=[];const fake={context:{pageContext:{web:{absoluteUrl:'https://example.test'}}},all:async(url:string)=>{calls.push(url);if(url.endsWith('/groups'))return[{id:'group',displayName:'Channel'}];if(url.endsWith('/sets'))return[{id:'set',localizedNames:[{name:'IT'}]}];return[{id:'service',labels:[{name:'Dynamic service'}]}];},get:async()=>({id:'service',labels:[{name:'Dynamic service'}],properties:[{key:'ImageUrl',value:'/image.png'},{key:'DestinationUrl',value:'/request.aspx'},{key:'OpenInNewTab',value:'true'},{key:'Description',value:'Dynamic description'}]})};
 const items=await new TermStoreService(fake as any).load();assert.equal(items[0].title,'Dynamic service');assert.equal(items[0].image,'https://example.test/image.png');assert.equal(items[0].url,'https://example.test/request.aspx');assert.equal(items[0].newTab,true);assert.equal(items[0].description,'Dynamic description');assert.ok(calls.includes('https://example.test/_api/v2.1/termStore/groups/group/sets'));
 fake.get=async()=>({id:'service',labels:[{name:'No destination'}],properties:[]});assert.equal((await new TermStoreService(fake as any).load())[0].url,'');
});
