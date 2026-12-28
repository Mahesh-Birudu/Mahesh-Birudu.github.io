import {DataClient} from './DataClient';
import {Announcement} from '../models';
const fields='Id,Title,ActivityID,ActivityType,AnnouncementImage,ActivityDescription,AffectedRegions,AffectedServices,StartDate,ExpectedCompletionDate,ActualCompletionDate,ActivityStatus,ServiceHealthStatus,ImpactDescription,LastUpdated,EmailMessageID,ConversationID,SourceEmail';
export class ITAnnouncementService {
  constructor(private readonly data:DataClient){}
  // The carousel intentionally reads one response only, regardless of nextLink.
  async latest(site:string,list:string):Promise<Announcement[]>{
    const page=await this.data.get<{value:Announcement[]}>(this.data.root(site,list)+'/items?$select='+fields+'&$orderby=Created desc,Id desc&$top=5','latest');
    return page.value.slice(0,5);
  }
  load(site:string,list:string):Promise<Announcement[]>{return this.data.all<Announcement>(this.data.root(site,list)+'/items?$select='+fields+'&$orderby=LastUpdated desc,Id desc&$top=500','health');}
  async choices(site:string,list:string):Promise<string[]>{const f=await this.data.get<{Choices:string[]|{results:string[]}}>(this.data.root(site,list)+"/fields/getByInternalNameOrTitle('AffectedServices')?$select=Choices",'choices');return Array.isArray(f.Choices)?f.Choices:f.Choices.results;}
}
