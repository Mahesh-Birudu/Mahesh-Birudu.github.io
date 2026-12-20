import {CacheService} from '@mahesh/m365-cache-service';
import {SPHttpClient} from '@microsoft/sp-http';
import {CardItem,Field,mapFields,active,safeUrl,thumbnailUrl} from './model';
export class PromotedCardsService {
 private cache:CacheService;
 constructor(private client:SPHttpClient,userScope:string){this.cache=new CacheService('promoted-cards:'+userScope);}
 public refresh():void{this.cache.invalidate();}
 private get<T>(url:string,ttlMs:number,key=url):Promise<T>{
  return this.cache.getOrLoad(key,ttlMs,async()=>{
  const response=await this.client.get(url,SPHttpClient.configurations.v1);
  if(!response.ok)throw new Error(`SharePoint could not load this content (${response.status}). Check the source site, list and read permissions.`);
  return response.json();
  });
 }
 public async lists(site:string):Promise<{key:string;text:string}[]>{
  const data=await this.get<{value:{Id:string;Title:string}[]}>(`${site}/_api/web/lists?$select=Id,Title&$filter=Hidden eq false and BaseTemplate eq 100&$orderby=Title`,300000);
  return data.value.map(x=>({key:x.Id,text:x.Title}));
 }
 public async load(site:string,list:string,max:number):Promise<CardItem[]>{
  const selector=/^[\da-f-]{36}$/i.test(list)?`getById('${list}')`:`getByTitle('${encodeURIComponent(list.replace(/'/g,"''"))}')`;
  const root=`${site}/_api/web/lists/${selector}`;
  const fields=await this.get<{value:Field[]}>(`${root}/fields?$select=Title,InternalName&$filter=Hidden eq false`,300000);
  const m=mapFields(fields.value);
  const names=Array.from(new Set(['Id',...Object.values(m).filter((v):v is string=>!!v)]));
  const now=new Date().toISOString();
  const dateFilter=[m.start?`(${m.start} eq null or ${m.start} le datetime'${now}')`:'',m.end?`(${m.end} eq null or ${m.end} ge datetime'${now}')`:''].filter(Boolean).join(' and ');
  const order=m.order?`${m.order} asc,Id asc`:'Id asc';
  const result=await this.get<{value:Record<string,unknown>[]}>(`${root}/items?$select=${names.join(',')}&$orderby=${encodeURIComponent(order)}&$top=${max}${dateFilter?'&$filter='+encodeURIComponent(dateFilter):''}`,60000,`${root}/active-items:${names.join(',')}:${max}`);
  return result.value.filter(x=>active(x,m,Date.now())).map(x=>({id:Number(x.Id),title:String(x[m.title] || 'Untitled story'),description:m.description?String(x[m.description] || ''):'',url:safeUrl(x[m.url],site),thumbnail:m.thumbnail?thumbnailUrl(x[m.thumbnail],site):''})).filter(x=>!!x.url);
 }
}
