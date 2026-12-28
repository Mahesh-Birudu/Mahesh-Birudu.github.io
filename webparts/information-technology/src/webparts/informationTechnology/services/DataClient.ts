import {WebPartContext} from '@microsoft/sp-webpart-base';
import {SPHttpClient} from '@microsoft/sp-http';
import {spfi,SPFx} from '@pnp/sp';
import '@pnp/sp/webs';
import '@pnp/sp/site-users/web';
import {CacheService} from '@mahesh/m365-cache-service';

export type DataCategory='requests'|'latest'|'health'|'terms'|'choices'|'user';
export const cacheSeconds:Record<DataCategory,number>={requests:120,latest:300,health:120,terms:1800,choices:1800,user:1800};
export class DataClient {
  public readonly cache:CacheService;
  private readonly user:string;
  constructor(public readonly context:WebPartContext,private readonly durations:Partial<Record<DataCategory,number>>={}){
    this.user=context.pageContext.user.loginName.toLowerCase();
    this.cache=new CacheService('devstories.it.v2|'+new URL(context.pageContext.web.absoluteUrl).origin+'|'+this.user);
  }
  site(value:string):string{
    const site=new URL(value||this.context.pageContext.web.absoluteUrl);
    if(site.origin!==new URL(this.context.pageContext.web.absoluteUrl).origin||!['https:','http:'].includes(site.protocol))throw new Error('Choose a source site in this SharePoint tenant.');
    return site.href.replace(/\/$/,'');
  }
  private key(category:DataCategory,url:string):string{return category+'|'+url+'|user='+this.user;}
  private ttl(category:DataCategory):number{return Math.max(0,this.durations[category]??cacheSeconds[category])*1000;}
  private async fetch<T>(url:string):Promise<T>{
    if(new URL(url).origin!==new URL(this.context.pageContext.web.absoluteUrl).origin)throw new Error('Invalid SharePoint endpoint.');
    const response=await this.context.spHttpClient.get(url,SPHttpClient.configurations.v1);
    if(!response.ok)throw new Error(`SharePoint returned ${response.status}. Check source configuration and read permissions.`);
    return response.json();
  }
  get<T>(url:string,category:DataCategory='terms'):Promise<T>{return this.cache.getOrLoad(this.key(category,url),this.ttl(category),()=>this.fetch<T>(url));}
  all<T>(url:string,category:DataCategory='terms'):Promise<T[]>{
    return this.cache.getOrLoad(this.key(category,url),this.ttl(category),async()=>{
      const result:T[]=[];let next:string|undefined=url;
      while(next){const page:{value:T[];'@odata.nextLink'?:string;'odata.nextLink'?:string}=await this.fetch(next);result.push(...page.value);const link=page['@odata.nextLink']||page['odata.nextLink'];next=link?new URL(link,url).href:undefined;}
      return result;
    });
  }
  root(site:string,list:string):string{return this.site(site)+"/_api/web/lists/getByTitle('"+encodeURIComponent(list.replace(/'/g,"''"))+"')";}
  invalidate(category:DataCategory,site:string,list?:string):void{this.cache.invalidate(category+'|'+(list?this.root(site,list):this.site(site)));}
  async userId(site:string):Promise<number>{return this.cache.getOrLoad(this.key('user',this.site(site)),this.ttl('user'),async()=>{const u=await spfi(this.site(site)).using(SPFx(this.context)).web.currentUser.select('Id')();return u.Id;});}
}
