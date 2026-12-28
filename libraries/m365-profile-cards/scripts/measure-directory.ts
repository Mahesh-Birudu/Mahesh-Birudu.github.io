import {JSDOM} from 'jsdom';import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {createRequire} from 'node:module';import {performance} from 'node:perf_hooks';import {buildSync} from 'esbuild';import ts from 'typescript';import {DirectoryData,DirectoryTransport} from '../src/services/DirectoryData';
const require=createRequire(import.meta.url);
const baseline:Record<string,string>=JSON.parse(readFileSync(process.argv[2]||'directory-before.log','utf8'));
const dom=new JSDOM('<!doctype html><body><main></main></body>',{url:'https://benchmark.invalid',pretendToBeVisual:true});
Object.defineProperty(globalThis,'MessageChannel',{value:undefined,configurable:true,writable:true});
for(const key of ['window','document','HTMLElement','Element','Event','MouseEvent','navigator','Node','getComputedStyle','requestAnimationFrame','cancelAnimationFrame'])Object.defineProperty(globalThis,key,{value:(dom.window as any)[key],configurable:true,writable:true});
dom.window.matchMedia=(()=>({matches:false,addListener(){},removeListener(){}})) as any;
const React=require('react'),ReactDOM=require('react-dom');require('@fluentui/style-utilities').setIconOptions({disableWarnings:true});
const output='temp/directory-benchmark';mkdirSync(output,{recursive:true});
const originalRoot=path.resolve(output,'original-src');
for(const [key,value]of Object.entries(baseline)){
 const prefix='libraries\\m365-profile-cards\\src\\';
 if(key.startsWith(prefix)){const target=path.join(originalRoot,key.slice(prefix.length));mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,value);}
}
for(const before of [true,false]){
 const result=buildSync({entryPoints:[before?path.join(originalRoot,'components/ProfileCard.tsx'):'src/components/ProfileCard.tsx'],bundle:true,write:false,format:'cjs',platform:'node',jsx:'transform',external:['react','react-dom','@fluentui/*','@mahesh/m365-search-brand']});
 writeFileSync(path.join(output,before?'before.cjs':'after.cjs'),result.outputFiles[0].contents);
}
const Before=require(path.resolve(output,'before.cjs')).ProfileCard,After=require(path.resolve(output,'after.cjs')).ProfileCard;
const people=Array.from({length:12},(_,i)=>({id:'11111111-1111-4111-8111-'+String(i).padStart(12,'0'),userPrincipalName:'person'+i+'@example.test',displayName:'Employee '+i,jobTitle:'Engineer',department:'IT',mail:'person'+i+'@example.test',businessPhones:['123']}));
const byId=(identity:string)=>people.find(p=>p.id===identity||p.userPrincipalName===decodeURIComponent(identity))!;
let stats={requests:0,operations:0,metadata:0,details:0,photo:0,identityBatches:0,presenceBatches:0,presence:0,active:0,maxActive:0};
const delay=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
async function request<T>(ms:number,kind:string,count:number,load:()=>T):Promise<T>{stats.requests++;stats.operations+=count;(stats as any)[kind]++;stats.active++;stats.maxActive=Math.max(stats.maxActive,stats.active);try{await delay(ms);return load();}finally{stats.active--;}}
const image=new Blob(['synthetic photo'],{type:'image/png'});
const api:DirectoryTransport={
 summary:identity=>request(450,'metadata',1,()=>byId(identity)),details:identity=>request(450,'details',1,()=>byId(identity)),
 photo:identity=>request(120,'photo',1,()=>{if(people.indexOf(byId(identity))%4===0)throw{status:404};return image;}),
 identities:ids=>request(80,'identityBatches',ids.length,()=>ids.map(id=>({status:'fulfilled' as const,value:byId(id).id}))),
 presence:ids=>request(180,'presenceBatches',ids.length,()=>ids.map(()=>({status:'fulfilled' as const,value:{availability:'Available'}})))
};
const graph:any={using(){return this;},users:{getById:(id:string)=>({select:()=>()=>request(450,'metadata',1,()=>byId(id)),photo:{getBlob:()=>api.photo(decodeURIComponent(id))},presence:()=>request(180,'presence',1,()=>({availability:'Available'}))})}};
const originalService=baseline['libraries\\m365-profile-cards\\src\\services\\ProfileService.ts'];const moduleExports:any={};
vm.runInNewContext(ts.transpileModule(originalService,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:moduleExports,Date,Map,URL,require:(id:string)=>id==='@pnp/graph'?{graphfi:()=>graph,SPFx:()=>({})}:id.startsWith('@pnp/graph/')?{}:id==='@microsoft/sp-http'?{AadTokenProviderFactory:{serviceKey:'token'}}:id==='@microsoft/sp-core-library'?{}:id==='../models/Profile'?require(path.resolve('src/models/Profile.ts')):require(id)});
const beforeProvider=new moduleExports.ProfileService({consume:()=>({})});const afterProvider=new DirectoryData(api,'synthetic-benchmark-'+Date.now());
let objectId=0;const oldCreate=URL.createObjectURL,oldRevoke=URL.revokeObjectURL;URL.createObjectURL=()=> 'blob:synthetic-'+objectId++;URL.revokeObjectURL=()=>{};
const waitFor=async(predicate:()=>boolean)=>{const start=performance.now();while(!predicate()){if(performance.now()-start>15000)throw Error('Benchmark did not settle');await delay(5);}};
async function measure(version:string,warm:boolean){
 stats={requests:0,operations:0,metadata:0,details:0,photo:0,identityBatches:0,presenceBatches:0,presence:0,active:0,maxActive:0};
 const host=document.querySelector('main')!;const start=performance.now();const pendingSearch=delay(120);let firstCard:number|undefined;
 if(version==='after'){const template=readFileSync('templates/profile-cards.html','utf8');const skeleton=template.match(/<article class="m365-profile-card m365-profile-skeleton"[\s\S]*?<\/article>/)![0];host.innerHTML='<div class="m365-profile-grid">'+skeleton.repeat(12)+'</div>';}
 const firstSkeleton=host.querySelector('.m365-profile-skeleton')?performance.now()-start:null;
 await pendingSearch;const searchResponse=performance.now()-start;
 const observer=new dom.window.MutationObserver(()=>{if(firstCard===undefined&&host.querySelector('h3')?.textContent?.startsWith('Employee'))firstCard=performance.now()-start;});observer.observe(host,{childList:true,subtree:true});
 ReactDOM.render(React.createElement('div',{className:'m365-profile-grid'},people.map(person=>React.createElement(version==='before'?Before:After,{key:person.id,userId:person.userPrincipalName,provider:version==='before'?beforeProvider:afterProvider,...(version==='after'?{initialProfile:{...person,id:person.userPrincipalName}}:{})}))),host);
 if(host.querySelector('h3')?.textContent?.startsWith('Employee'))firstCard=performance.now()-start;
 await waitFor(()=>host.querySelectorAll('h3').length===12&&host.querySelectorAll('img').length===9&&host.querySelectorAll('[data-presence=available]').length===12&&stats.active===0);
 const complete=performance.now()-start;const result={version,cache:warm?'warm':'cold',searchResponseMs:+searchResponse.toFixed(1),firstSkeletonMs:firstSkeleton===null?null:+firstSkeleton.toFixed(1),firstVisibleCardMs:+firstCard!.toFixed(1),completeEnrichmentMs:+complete.toFixed(1),graphHttpRequests:stats.requests,graphSubrequests:stats.operations,metadataRequests:stats.metadata,extendedDetailRequests:stats.details,photoRequests:stats.photo,identityBatches:stats.identityBatches,presenceBatches:stats.presenceBatches,maxConcurrentGraphHttp:stats.maxActive};
 observer.disconnect();ReactDOM.unmountComponentAtNode(host);host.replaceChildren();await delay(20);return result;
}
async function main(){try{
 const results=[];for(const version of ['before','after'])for(const warm of [false,true])results.push(await measure(version,warm));
 const report={kind:'controlled local benchmark — not live SharePoint',pageSize:12,searchDelayMs:120,metadataDelayMs:450,photoDelayMs:120,presenceDelayMs:180,identityBatchDelayMs:80,missingPhotos:3,results};
 writeFileSync(path.join(output,'performance.json'),JSON.stringify(report,null,2));writeFileSync('directory-performance-results.log',JSON.stringify(report,null,2));console.table(results);console.log('Local before/after results: '+output+'/performance.json');
}finally{URL.createObjectURL=oldCreate;URL.revokeObjectURL=oldRevoke;dom.window.close();}}
void main().catch(error=>{console.error(error);process.exitCode=1;});
