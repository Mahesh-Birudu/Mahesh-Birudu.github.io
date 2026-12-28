import * as React from 'react';import {brandStyle} from '@mahesh/m365-search-brand';import {DataClient} from '../informationTechnology/services/DataClient';import {ITAnnouncementService} from '../informationTechnology/services/ITAnnouncementService';import {useData} from '../informationTechnology/components/common/useData';import {AnnouncementCarousel} from '../informationTechnology/components/AnnouncementCarousel';import '../informationTechnology/styles/informationTechnology.css';
export interface AnnouncementSettings{title:string;siteUrl:string;listName:string;/** Legacy saved property; ignored by the UI. */viewAllUrl?:string;}
export const ITAnnouncements:React.FC<{settings:AnnouncementSettings;data:DataClient}>=({settings:s,data})=>{
 const [revision,setRevision]=React.useState(0);const load=React.useCallback(()=>new ITAnnouncementService(data).latest(s.siteUrl,s.listName),[data,s.siteUrl,s.listName]);const state=useData(load,true,revision);
 const refresh=React.useCallback(()=>{data.invalidate('latest',s.siteUrl,s.listName);setRevision(n=>n+1);},[data,s.siteUrl,s.listName]);
 return <div className="it-root" style={brandStyle() as React.CSSProperties}><AnnouncementCarousel title={s.title} {...state} site={s.siteUrl||data.context.pageContext.web.absoluteUrl} refresh={refresh}/></div>;
};
