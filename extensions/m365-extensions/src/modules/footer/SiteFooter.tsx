import * as React from 'react';
import {FooterGroup} from './model';
import './footer.css';
export function SiteFooter({groups,site,error}:{groups:FooterGroup[];site:string;error?:string}):React.ReactElement{
 const [logoFailed,setLogoFailed]=React.useState(false);
 return <footer className="ds-site-footer" aria-label="Dev Stories footer"><div className="ds-site-footer-inner">
  <div className="ds-site-footer-brand"><a href={site} aria-label="Dev Stories home">{logoFailed?<strong>Dev Stories</strong>:<img src={site+'/SiteAssets/Devstories.svg'} alt="Dev Stories" onError={()=>setLogoFailed(true)}/>}</a><p>© {new Date().getFullYear()} Dev Stories. All rights reserved.</p></div>
  <nav className="ds-site-footer-groups" aria-label="Footer links">{groups.map((group,index)=><section key={group.label||'ungrouped'} aria-labelledby={group.label?'ds-footer-group-'+index:undefined} aria-label={group.label?undefined:'Other links'}>{group.label&&<h2 id={'ds-footer-group-'+index}>{group.label}</h2>}<ul>{group.links.map(link=><li key={link.id}>{link.url?<a href={link.url}>{link.title}</a>:<span>{link.title}</span>}</li>)}</ul></section>)}{error&&<p role="status" className="ds-site-footer-status">{error}</p>}</nav>
 </div></footer>;
}
