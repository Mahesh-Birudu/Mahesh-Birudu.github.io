import {CacheService} from '@mahesh/m365-cache-service';
import {Profile,ProfileProvider,Presence,normalizeIdentity,ProfileError} from '../models/Profile';

export interface DirectoryTransport {
 summary(identity:string):Promise<Profile>;
 details(identity:string):Promise<Profile>;
 photo(identity:string):Promise<Blob|undefined>;
 identities(identities:string[]):Promise<PromiseSettledResult<string>[]>;
 presence(identities:string[]):Promise<PromiseSettledResult<Presence>[]>;
}
export const directoryTtl={metadata:300000,details:300000,photo:900000,identity:900000,presence:30000};
/** Admission queue only, not a second data cache. Shared CacheService owns all values/in-flight deduplication. */
class RequestQueue {
 private active=0;private queue:Array<()=>void>=[];
 constructor(private limit=4){}
 run<T>(load:()=>Promise<T>,priority=false):Promise<T>{return new Promise((resolve,reject)=>{
  const start=():void=>{this.active++;Promise.resolve().then(load).then(resolve,reject).finally(()=>{this.active--;this.queue.shift()?.();});};
  if(this.active<this.limit)start();else if(priority)this.queue.unshift(start);else this.queue.push(start);
 });}
}
type Pending<T>={identity:string;resolve:(value:T)=>void;reject:(error:unknown)=>void};
class RequestBatch<T> {
 private pending:Pending<T>[]=[];private scheduled=false;
 constructor(private queue:RequestQueue,private load:(identities:string[])=>Promise<PromiseSettledResult<T>[]>){ }
 get(identity:string):Promise<T>{return new Promise((resolve,reject)=>{
  this.pending.push({identity,resolve,reject});if(!this.scheduled){this.scheduled=true;Promise.resolve().then(()=>this.flush());}
 });}
 private flush():void {
  this.scheduled=false;const tasks=this.pending.splice(0);
  for(let offset=0;offset<tasks.length;offset+=20){const group=tasks.slice(offset,offset+20);
   void this.queue.run(()=>this.load(group.map(task=>task.identity)),true).then(results=>{
    group.forEach((task,index)=>{const result=results[index];if(result?.status==='fulfilled')task.resolve(result.value);else task.reject(result?.status==='rejected'?result.reason:new ProfileError(0));});
   },error=>group.forEach(task=>task.reject(error)));
  }
 }
}
export class DirectoryData implements ProfileProvider {
 private cache:CacheService;private queue=new RequestQueue(4);private presenceBatch:RequestBatch<Presence>;private identityBatch:RequestBatch<string>;
 constructor(private transport:DirectoryTransport,scope:string,private sleep:(ms:number)=>Promise<void>=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
  if(!scope.trim())throw new Error('Tenant and authenticated-user cache scope is required.');this.cache=new CacheService('directory.v2|'+scope,200);this.presenceBatch=new RequestBatch(this.queue,ids=>transport.presence(ids));this.identityBatch=new RequestBatch(this.queue,ids=>transport.identities(ids));
 }
 private key(identity:string):string{return normalizeIdentity(identity).toLowerCase();}
 private async retry<T>(load:()=>Promise<T>):Promise<T>{
  try{return await load();}catch(error){
   const e=error as {status?:number;retryAfterMs?:number;response?:Response};const status=e.status||e.response?.status;
   const header=e.response?.headers?.get('Retry-After');const wait=e.retryAfterMs??(header?(Number.isFinite(Number(header))?Number(header)*1000:Math.max(0,Date.parse(header)-Date.now())):1000);
   if(![429,503].includes(status||0)||!Number.isFinite(wait)||wait>120000)throw error;
   // One bounded, server-directed retry; release the admission slot during backoff.
   await this.sleep(Math.max(0,wait));return load();
  }
 }
 getProfile(identity:string):Promise<Profile>{const key=this.key(identity);return this.cache.getOrLoad('metadata|'+key,directoryTtl.metadata,()=>this.retry(()=>this.queue.run(()=>this.transport.summary(key),true))).catch(error=>{throw error instanceof ProfileError?error:new ProfileError(error.status||error.response?.status||0);});}
 getProfileDetails(identity:string):Promise<Profile>{const key=this.key(identity);return this.cache.getOrLoad('details|'+key,directoryTtl.details,()=>this.retry(()=>this.queue.run(()=>this.transport.details(key),true))).catch(error=>{throw error instanceof ProfileError?error:new ProfileError(error.status||error.response?.status||0);});}
 async getPhoto(identity:string):Promise<Blob|undefined>{
  const key=this.key(identity);
  try{return await this.cache.getOrLoad('photo|'+key,directoryTtl.photo,()=>this.retry(()=>this.queue.run(async()=>{
   const image=await this.transport.photo(key);if(!image?.type.startsWith('image/'))throw new ProfileError(404);return image;
  })));}catch{return undefined;} // Failures remain evicted; initials never block a usable card.
 }
 getPresence(identity:string):Promise<Presence>{
  const key=this.key(identity);
  return this.cache.getOrLoad('presence|'+key,directoryTtl.presence,async()=>{
   // Presence requires an Entra GUID, not a SharePoint user-profile GUID or UPN.
   const id=/^[0-9a-f-]{36}$/i.test(key)?key:await this.cache.getOrLoad('identity|'+key,directoryTtl.identity,()=>this.retry(()=>this.identityBatch.get(key)));
   return this.retry(()=>this.presenceBatch.get(id));
  });
 }
}
