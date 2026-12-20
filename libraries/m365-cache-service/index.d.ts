/** Memory-only, user-scoped TTL cache with shared in-flight request deduplication. */
export declare class CacheService {
 constructor(scope:string,maxEntries?:number,now?:()=>number);
 getOrLoad<T>(key:string,ttlMs:number,load:()=>Promise<T>):Promise<T>;
 invalidate(prefix?:string):void;
}
