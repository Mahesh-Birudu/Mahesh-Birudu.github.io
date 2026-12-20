import {CacheService} from '@mahesh/m365-cache-service';
import {SPHttpClient} from '@microsoft/sp-http';
import {FooterField,FooterGroup,footerFields,groupFooter} from './model';
export class FooterService {
 private cache:CacheService;
 constructor(private client:SPHttpClient,scope:string){this.cache=new CacheService('devstories-footer:'+scope);}
 private get<T>(url:string,ttl:number):Promise<T>{return this.cache.getOrLoad(url,ttl,async()=>{
  const response=await this.client.get(url,SPHttpClient.configurations.v1);
  if(!response.ok)throw new Error('Footer could not be loaded ('+response.status+').');return response.json();
 });}
 async load(site:string):Promise<FooterGroup[]>{
  const root=site.replace(/\/$/,'')+"/_api/web/lists/getByTitle('Footer')";
  const schema=await this.get<{value:FooterField[]}>(root+'/fields?$select=Title,InternalName&$filter=Hidden eq false',300000);
  const fields=footerFields(schema.value);const names=Array.from(new Set(['Id',...Object.values(fields)]));
  let next:string|undefined=root+'/items?$select='+names.join(',')+'&$orderby='+encodeURIComponent(fields.order+' asc,Id asc')+'&$top=200';
  const rows:Record<string,unknown>[]=[];
  while(next){const page: {value:Record<string,unknown>[];'@odata.nextLink'?:string;'odata.nextLink'?:string}=await this.get(next,60000);rows.push(...page.value);const link=page['@odata.nextLink']||page['odata.nextLink'];if(link){const url=new URL(link,site);if(url.origin!==new URL(site).origin||!url.pathname.startsWith(new URL(root).pathname+'/items'))throw new Error('Invalid Footer continuation.');next=url.href;}else next=undefined;}
  return groupFooter(rows,fields,site);
 }
}
