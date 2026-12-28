import * as React from 'react';
import {MessageBar,MessageBarType,Spinner} from '@fluentui/react';

export const Section:React.FC<{
 title:string;loading?:boolean;error?:string;empty?:boolean;viewAll?:string;action?:React.ReactNode;borderedContent?:boolean;
}>=p=>{
 const content=p.loading?<Spinner label="Loading SharePoint content"/>:p.error?<MessageBar messageBarType={MessageBarType.error}>{p.error}</MessageBar>:p.empty?<p className="it-muted">Nothing to display yet.</p>:p.children;
 return <section className="it-section" aria-label={p.title}>
  <div className="it-heading"><h2>{p.title}</h2>{p.viewAll&&<a href={p.viewAll}>View all</a>}{p.action}</div>
  {p.borderedContent?<div className="it-section-content">{content}</div>:content}
 </section>;
};
