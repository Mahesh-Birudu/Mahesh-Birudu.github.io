import {test} from 'node:test';import assert from 'node:assert/strict';
import {DirectoryData,DirectoryTransport} from '../src/services/DirectoryData';import {ProfileError,profileFromSearch,searchPhotoUrl} from '../src/models/Profile';
const guid=(i:number)=>'11111111-1111-4111-8111-'+String(i).padStart(12,'0');
const photo=()=>new Blob(['photo'],{type:'image/png'});
function transport():DirectoryTransport{return{summary:async id=>({id,displayName:'Person'}),details:async id=>({id,displayName:'Person',officeLocation:'Office'}),photo:async()=>photo(),identities:async ids=>ids.map((_,i)=>({status:'fulfilled' as const,value:guid(i)})),presence:async ids=>ids.map(()=>({status:'fulfilled' as const,value:{availability:'Available'}}))};}
test('shared cache deduplicates across providers, normalizes identities and isolates signed-in scopes',async()=>{
 const api=transport();let calls=0;api.summary=async id=>{calls++;return{id,displayName:'Person'};};
 const a=new DirectoryData(api,'tenant-a|signed-in-a'),b=new DirectoryData(api,'tenant-a|signed-in-a');
 await Promise.all([a.getProfile('USER@example.test'),b.getProfile('user@example.test')]);assert.equal(calls,1);
 await new DirectoryData(api,'tenant-a|signed-in-b').getProfile('user@example.test');await new DirectoryData(api,'tenant-b|signed-in-a').getProfile('user@example.test');assert.equal(calls,3);
});
test('photos use independent TTL and expired presence is refreshed rather than retained',async()=>{
 const original=Date.now;let now=0;Date.now=()=>now;let metadata=0,photos=0,presence=0;const api=transport();
 api.summary=async id=>{metadata++;return{id,displayName:'Person'};};api.photo=async()=>{photos++;return photo();};api.presence=async ids=>{presence++;return ids.map(()=>({status:'fulfilled' as const,value:{availability:'Available'}}));};
 try{const data=new DirectoryData(api,'ttl-tenant|ttl-user');await Promise.all([data.getProfile('user@example.test'),data.getPhoto('user@example.test'),data.getPresence(guid(1))]);now=30001;await data.getPresence(guid(1));assert.equal(presence,2);
 now=300001;await Promise.all([data.getProfile('user@example.test'),data.getPhoto('user@example.test')]);assert.equal(metadata,2);assert.equal(photos,1);now=900001;await data.getPhoto('user@example.test');assert.equal(photos,2);
 }finally{Date.now=original;}
});
test('failed metadata, missing photos and rejected presence are not cached',async()=>{
 const api=transport();let metadata=0,photos=0,presence=0;api.summary=async id=>{if(++metadata===1)throw new ProfileError(403);return{id,displayName:'Recovered'};};api.photo=async()=>{photos++;throw new ProfileError(404);};api.presence=async ids=>ids.map(()=>({status:'rejected' as const,reason:new ProfileError(++presence===1?403:404)}));
 const data=new DirectoryData(api,'failure-tenant|failure-user');await assert.rejects(data.getProfile('user@example.test'));assert.equal((await data.getProfile('user@example.test')).displayName,'Recovered');await data.getPhoto('user@example.test');await data.getPhoto('user@example.test');assert.equal(photos,2);await assert.rejects(data.getPresence(guid(1)));await assert.rejects(data.getPresence(guid(1)));assert.equal(presence,2);
});
test('batches presence into at most 20 operations and resolves UPNs once without fetching profiles',async()=>{
 const api=transport();const sizes:number[]=[];let identities=0,metadata=0;api.summary=async id=>{metadata++;return{id,displayName:'Unused'};};api.identities=async ids=>{identities++;return ids.map((_,i)=>({status:'fulfilled' as const,value:guid(i+100)}));};api.presence=async ids=>{assert.ok(ids.every(id=>/^[a-f\d-]{36}$/i.test(id)));sizes.push(ids.length);return ids.map(()=>({status:'fulfilled' as const,value:{availability:'Available'}}));};
 const data=new DirectoryData(api,'batch-tenant|batch-user');await Promise.all(Array.from({length:43},(_,i)=>data.getPresence(guid(i))));assert.deepEqual(sizes.sort((a,b)=>a-b),[3,20,20]);await Promise.all([data.getPresence('a@example.test'),data.getPresence('b@example.test')]);assert.equal(identities,1);assert.equal(metadata,0);await data.getPresence('a@example.test');assert.equal(identities,1);
});
test('concurrency is bounded and a throttled presence retries only its failed operation',async()=>{
 const api=transport();let active=0,max=0;api.photo=async()=>{active++;max=Math.max(max,active);await new Promise(resolve=>setTimeout(resolve,5));active--;return photo();};const data=new DirectoryData(api,'limit-tenant|limit-user');await Promise.all(Array.from({length:12},(_,i)=>data.getPhoto('user'+i+'@example.test')));assert.ok(max<=4);
 let round=0;const groups:number[]=[],waits:number[]=[];api.presence=async ids=>{groups.push(ids.length);const first=round++===0;return ids.map((_,i)=>first&&i===0?{status:'rejected' as const,reason:{status:429,retryAfterMs:40}}:{status:'fulfilled' as const,value:{availability:'Available'}});};const retrying=new DirectoryData(api,'retry-tenant|retry-user',async ms=>{waits.push(ms);});const values=await Promise.all([1,2,3].map(i=>retrying.getPresence(guid(i))));assert.ok(values.every(p=>p.availability==='Available'));assert.deepEqual(groups,[3,1]);assert.deepEqual(waits,[40]);
});
test('search mapping uses available metadata safely and never treats SharePoint profile GUIDs as Entra IDs',()=>{
 const row={PreferredName:'Search Person',JobTitle:'Engineer',Department:'IT',WorkEmail:'person@example.test',WorkPhone:'123',UserProfile_GUID:guid(9),PictureURL:'javascript:alert(1)'};const profile=profileFromSearch(row,'i:0#.f|membership|person@example.test')!;assert.equal(profile.id,'person@example.test');assert.equal(profile.department,'IT');assert.equal(profile.displayName,'Search Person');assert.equal(searchPhotoUrl(row),undefined);assert.equal(profileFromSearch(row,'invalid'),undefined);
});
