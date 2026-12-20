"use strict";
const slot=Symbol.for('devstories.cache.v1');
const shared=globalThis[slot] || (globalThis[slot]=new Map());
class CacheService {
 constructor(scope, maxEntries=100, now=Date.now){this.scope=scope;this.maxEntries=maxEntries;this.now=now;if(!shared.has(scope))shared.set(scope,new Map());this.entries=shared.get(scope);}
 getOrLoad(key,ttlMs,load){
  const previous=this.entries.get(key);
  if(previous && (previous.pending || previous.expires>this.now())){this.entries.delete(key);this.entries.set(key,previous);return previous.pending || Promise.resolve(previous.value);}
  this.entries.delete(key);
  const entry={expires:0};
  const pending=Promise.resolve().then(load).then(value=>{if(this.entries.get(key)===entry){entry.value=value;entry.expires=this.now()+Math.max(0,ttlMs);delete entry.pending;}return value;},error=>{if(this.entries.get(key)===entry)this.entries.delete(key);throw error;});
  entry.pending=pending;this.entries.set(key,entry);
  while(this.entries.size>this.maxEntries)this.entries.delete(this.entries.keys().next().value);
  return pending;
 }
 invalidate(prefix=''){for(const key of this.entries.keys())if(key.startsWith(prefix))this.entries.delete(key);}
}
exports.CacheService=CacheService;
