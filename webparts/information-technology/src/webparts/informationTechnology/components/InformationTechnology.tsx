import * as React from 'react';
import {Settings,ITRequest,Announcement,ServiceTerm,safeUrl} from '../models';
import {DataClient} from '../services/DataClient';import {ITRequestService} from '../services/ITRequestService';import {ITAnnouncementService} from '../services/ITAnnouncementService';import {TermStoreService} from '../services/TermStoreService';
import {HelpServices} from './HelpServices';import {MyITRequests} from './MyITRequests';import {MyITWorkspace} from './MyITWorkspace';import {ITServiceHealth} from './ITServiceHealth';import {useData} from './common/useData';import {brandStyle} from '@mahesh/m365-search-brand';import '../styles/informationTechnology.css';
export const InformationTechnology:React.FC<{settings:Settings;data:DataClient}>=({settings:s,data})=>{
 const [revision,setRevision]=React.useState(0);
 const requests=React.useCallback(()=>new ITRequestService(data).load(s.requestSite,s.requestList),[data,s.requestSite,s.requestList]);
 const announcements=React.useCallback(()=>new ITAnnouncementService(data).load(s.announcementSite,s.announcementList),[data,s.announcementSite,s.announcementList]);
 const terms=React.useCallback(()=>new TermStoreService(data).load(s.termSet,s.parentTerm,s.termGroup),[data,s.termSet,s.parentTerm,s.termGroup]);
 const choices=React.useCallback(()=>new ITAnnouncementService(data).choices(s.announcementSite,s.announcementList),[data,s.announcementSite,s.announcementList]);
 const r=useData<ITRequest>(requests,s.showRequests||s.showWorkspace);const a=useData<Announcement>(announcements,s.showHealth,revision);const t=useData<ServiceTerm>(terms,s.showHelp);const c=useData<string>(choices,s.showHealth);
 const refresh=React.useCallback(()=>{data.invalidate('health',s.announcementSite,s.announcementList);setRevision(x=>x+1);},[data,s.announcementSite,s.announcementList]);const base=data.context.pageContext.web.absoluteUrl;
 return <div className="it-root" style={brandStyle() as React.CSSProperties}>{s.showHelp&&<HelpServices title={s.helpTitle} {...t} limit={s.maxTerms}/ >}{s.showRequests&&<MyITRequests title={s.requestsTitle} {...r} limit={s.maxRequests} viewAll={safeUrl(s.requestsViewAll,base)}/>}{s.showWorkspace&&<MyITWorkspace title={s.workspaceTitle} {...r} historyLimit={s.historyLimit} assetLimit={s.assetLimit}/ >}{s.showHealth&&<ITServiceHealth title={s.healthTitle} {...a} choices={c.items} choiceError={c.error} refresh={s.refreshEnabled?refresh:undefined}/>}</div>;
};
