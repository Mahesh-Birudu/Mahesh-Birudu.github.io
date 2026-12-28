import * as React from 'react';
import {Announcement,date,plain,values} from '../models';
import {Details} from './common/Details';
export const AnnouncementDetails:React.FC<{item:Announcement;close:()=>void}>=({item:a,close})=><Details title={a.Title} onDismiss={close} rows={[
 ['Activity ID',a.ActivityID],['Activity type',a.ActivityType],['Description',plain(a.ActivityDescription)],['Regions',values(a.AffectedRegions).join(', ')],['Services',values(a.AffectedServices).join(', ')],['Start date',date(a.StartDate)],['Expected completion',date(a.ExpectedCompletionDate)],['Actual completion',date(a.ActualCompletionDate)],['Activity status',a.ActivityStatus],['Service health',a.ServiceHealthStatus],['Impact',plain(a.ImpactDescription)],['Last updated',date(a.LastUpdated)]
]}/>;
