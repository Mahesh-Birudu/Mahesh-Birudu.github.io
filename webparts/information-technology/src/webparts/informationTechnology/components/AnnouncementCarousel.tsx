import * as React from 'react';
import {Icon,IconButton} from '@fluentui/react';
import {Announcement,imageUrl,plain,values} from '../models';
import {Section} from './common/Section';import {Badge} from './common/Details';import {AnnouncementDetails} from './ITAnnouncements';
const Landscape:React.FC<{item:Announcement;site:string}>=({item,site})=>{
 const image=imageUrl(item.AnnouncementImage,site);const [failed,setFailed]=React.useState(false);
 React.useEffect(()=>setFailed(false),[image]);
 return image&&!failed?<img className="it-carousel-image" src={image} alt="" onError={()=>setFailed(true)}/>:<div className="it-carousel-placeholder"><Icon iconName="Megaphone"/><span>Announcement image unavailable</span></div>;
};
export const AnnouncementCarousel:React.FC<{title:string;items:Announcement[];loading:boolean;error?:string;site:string;refresh?:()=>void}>=p=>{
 const [index,setIndex]=React.useState(0);const [selected,setSelected]=React.useState<Announcement>();
 const items=p.items.slice(0,5);const current=Math.min(index,Math.max(0,items.length-1));const item=items[current];
 const move=(step:number)=>setIndex(i=>(Math.min(i,items.length-1)+step+items.length)%items.length);
 React.useEffect(()=>{setIndex(0);},[p.items]);
 return <Section title={p.title} loading={p.loading} error={p.error} empty={!items.length} action={p.refresh&&<IconButton iconProps={{iconName:'Refresh'}} ariaLabel="Refresh announcements" onClick={p.refresh} disabled={p.loading}/>}>
 {item&&<div className="it-carousel" role="region" aria-roledescription="carousel" aria-label={p.title} tabIndex={0} onKeyDown={event=>{
  // Do not steal keyboard events from the details dialog, which is rendered in a portal.
  if(!(event.currentTarget as HTMLElement).contains(event.target as Node))return;
  if(event.key==='ArrowRight'){event.preventDefault();move(1);}else if(event.key==='ArrowLeft'){event.preventDefault();move(-1);}else if(event.key==='Home'){event.preventDefault();setIndex(0);}else if(event.key==='End'){event.preventDefault();setIndex(items.length-1);}
 }}>
  <div role="group" aria-roledescription="slide" aria-label={(current+1)+' of '+items.length}>
   <button className="it-carousel-card" onClick={()=>setSelected(item)} aria-label={'Read announcement: '+item.Title}>
    <Landscape key={item.Id} item={item} site={p.site}/>
    <div className="it-carousel-content"><small>{item.ActivityType}</small><h3>{item.Title}</h3><p className="it-carousel-description">{plain(item.ActivityDescription)}</p><Badge status={item.ActivityStatus}/><p>{values(item.AffectedRegions).join(', ')||'Regions not specified'}</p></div>
   </button>
  </div>
  <div className="it-carousel-controls"><IconButton iconProps={{iconName:'ChevronLeft'}} ariaLabel="Previous announcement" disabled={items.length<2} onClick={()=>move(-1)}/><div className="it-carousel-dots" role="group" aria-label="Choose announcement">{items.map((a,i)=><button key={a.Id} type="button" className={'it-carousel-dot'+(i===current?' is-active':'')} aria-label={'Show announcement '+(i+1)+': '+a.Title} aria-current={i===current?'true':undefined} onClick={()=>setIndex(i)}/>)}</div><IconButton iconProps={{iconName:'ChevronRight'}} ariaLabel="Next announcement" disabled={items.length<2} onClick={()=>move(1)}/></div>
  <span className="it-sr-only" aria-live="polite" aria-atomic="true">Announcement {current+1} of {items.length}: {item.Title}</span>
 </div>}{selected&&<AnnouncementDetails item={selected} close={()=>setSelected(undefined)}/>}
 </Section>;
};
