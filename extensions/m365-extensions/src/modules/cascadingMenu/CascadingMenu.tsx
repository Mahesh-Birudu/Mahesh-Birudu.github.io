import {ProfileCallout} from '../userProfileCallout/ProfileCallout';
import {MenuGroup} from '../../extensions/companyHeader/model';
import * as React from 'react';
import {Icon} from '@fluentui/react/lib/Icon';
import {MenuItem} from './model';
import {MenuEditor} from './MenuEditor';

export const CascadingMenu:React.FC<{items:MenuItem[];profileName?:string;profileGroups?:MenuGroup[];profileLoading?:boolean;siteUrl?:string;onSearch?:(query:string)=>void;onSave?:(items:MenuItem[])=>Promise<void>}>=({items,onSave,siteUrl,onSearch,profileName,profileGroups,profileLoading})=>{
 const [profileOpen,setProfileOpen]=React.useState(false);const [mobileOpen,setMobileOpen]=React.useState(false);const [query,setQuery]=React.useState(()=>new URLSearchParams(window.location.search).get('k')||new URLSearchParams(window.location.search).get('q')||'');const mobileTrigger=React.useRef<HTMLButtonElement>(null);
 const [active,setActive]=React.useState('');
 const panel=React.useRef<HTMLElement>(null);
 const [panelHeight,setPanelHeight]=React.useState(440);
 const [panelBounds,setPanelBounds]=React.useState<{left:number;width:number}>();
 React.useLayoutEffect(()=>{if(!active)return;const fit=():void=>{const nav=root.current,list=nav?.querySelector('.ds-menu-main');const first=list?.firstElementChild,last=list?.lastElementChild;if(nav&&first&&last){const n=nav.getBoundingClientRect(),f=first.getBoundingClientRect(),l=last.getBoundingClientRect();if(l.right>f.left){const left=Math.max(12,f.left),right=Math.min(window.innerWidth-12,l.right);setPanelBounds({left:left-n.left,width:Math.max(0,right-left)});}}const top=panel.current?.getBoundingClientRect().top;if(top!==undefined)setPanelHeight(Math.max(48,Math.min(440,window.innerHeight-top-12)));};fit();const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(fit):undefined;const list=root.current?.querySelector('.ds-menu-main');if(list)observer?.observe(list);window.addEventListener('resize',fit);window.addEventListener('scroll',fit,true);return()=>{observer?.disconnect();window.removeEventListener('resize',fit);window.removeEventListener('scroll',fit,true);};},[active,items]);
 const [editing,setEditing]=React.useState(false);
 const [expanded,setExpanded]=React.useState<string[]>([]);
 const root=React.useRef<HTMLElement>(null),edit=React.useRef<HTMLButtonElement>(null);
 const triggers=React.useRef<Record<string,HTMLButtonElement|null>>({});
 const close=(restore=false):void=>{if(restore)triggers.current[active]?.focus();setActive('');setExpanded([]);};
 React.useEffect(()=>{const outside=(e:PointerEvent):void=>{if(!root.current?.contains(e.target as Node)){setActive('');setExpanded([]);}};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
 const top=items.filter(i=>!i.parentId),selected=top.find(i=>i.id===active);
 const children=(id:string):MenuItem[]=>items.filter(i=>i.parentId===id);
 const link=(item:MenuItem):React.ReactNode=>{const nested=children(item.id),open=expanded.includes(item.id);return <li key={item.id}>{nested.length?<><button type="button" className="ds-mega-expand" aria-expanded={open} onClick={()=>setExpanded(v=>open?v.filter(id=>id!==item.id):[...v,item.id])}><Icon iconName={item.icon}/><span>{item.label}</span><Icon iconName={open?'ChevronUp':'ChevronDown'}/></button>{open&&<ul className="ds-mega-nested">{nested.map(link)}</ul>}</>:<a href={item.url} onClick={()=>close()}><Icon iconName={item.icon}/><span>{item.label}</span></a>}</li>;};
 if(!items.length&&!onSave)return null;
 const groups=selected?children(selected.id):[];
 const leaves=groups.filter(group=>!children(group.id).length);
 const columns=groups.filter(group=>children(group.id).length).map(group=>({group,rows:children(group.id)}));
 if(leaves.length)columns.unshift({group:{id:'direct-links',parentId:active,label:'Explore',url:'',icon:'Link'},rows:leaves});
 const firstDestination=selected?.url||items.find(i=>{let current:MenuItem|undefined=i;while(current?.parentId&&current.parentId!==active)current=items.find(p=>p.id===current!.parentId);return current?.parentId===active&&!!i.url;})?.url;
 return <nav ref={root} className={"ds-intranet-menu ds-mega-nav"+(mobileOpen?" ds-mobile-open":"")} aria-label="Intranet navigation" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();setProfileOpen(false);close(true);if(mobileOpen){setMobileOpen(false);mobileTrigger.current?.focus();}}}}>
  <div className="ds-mobile-menu-bar"><button ref={mobileTrigger} type="button" className="ds-mobile-menu-toggle" aria-label={mobileOpen?"Close intranet navigation":"Open intranet navigation"} aria-expanded={mobileOpen} aria-controls="ds-mobile-accordion" onClick={()=>{setMobileOpen(!mobileOpen);close();}}><Icon iconName={mobileOpen?"Cancel":"GlobalNavButton"}/><span>Menu</span></button><form role="search" aria-label="Search intranet" onSubmit={event=>{event.preventDefault();const value=query.trim();if(!value)return;if(onSearch)onSearch(value);else window.location.assign((siteUrl||window.location.origin).replace(/\/$/,'')+'/SitePages/ModernPnp.aspx?q='+encodeURIComponent(value)+'&k='+encodeURIComponent(value));}}><input type="search" aria-label="Search intranet" placeholder="Search intranet" value={query} onChange={event=>setQuery(event.target.value)}/><button type="submit" aria-label="Search intranet content"><Icon iconName="Search"/></button></form>{!window.location.pathname.toLowerCase().includes('modernpnp.aspx')&&<div id="ds-mobile-ai-slot"/>}{profileName&&<div className="ds-mobile-profile"><button type="button" aria-label="Open profile links" aria-expanded={profileOpen} onClick={()=>{setProfileOpen(!profileOpen);}}><Icon iconName="Contact"/></button>{profileOpen&&<ProfileCallout name={profileName} groups={profileGroups||[]} loading={!!profileLoading}/>}</div>}</div>
  <ul id="ds-mobile-accordion" className="ds-mobile-accordion">{top.map(link)}</ul>
  <ul id="ds-mobile-navigation" className="ds-menu-main">{top.map((item,index)=>{const hasChildren=children(item.id).length>0,open=active===item.id;return <li key={item.id} className={open?'ds-menu-open':''}>{hasChildren?<button ref={node=>{triggers.current[item.id]=node;}} type="button" aria-expanded={open} aria-controls={'ds-mega-'+item.id} onClick={()=>{setActive(open?'':item.id);setExpanded([]);}} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setActive(item.id);window.setTimeout(()=>root.current?.querySelector<HTMLElement>('.ds-mega-panel a,.ds-mega-panel button')?.focus(),0);}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const next=top[(index+(e.key==='ArrowRight'?1:top.length-1))%top.length];triggers.current[next.id]?.focus();}}}><Icon iconName={item.icon}/><span>{item.label}</span><Icon iconName="ChevronDown"/></button>:<a href={item.url}><Icon iconName={item.icon}/><span>{item.label}</span></a>}</li>;})}</ul>
  {onSave&&<button type="button" ref={edit} className="ds-menu-edit" onClick={()=>{close();setEditing(true);}}><Icon iconName="Edit"/>Edit</button>}
  {selected&&<section ref={panel} style={{maxHeight:panelHeight,...(panelBounds?{left:panelBounds.left,width:panelBounds.width,maxWidth:'none',transform:'none'}:{})}} id={'ds-mega-'+selected.id} className="ds-mega-panel" aria-label={selected.label+' menu'}>
   <div className="ds-mega-panel-heading"><span className="ds-mega-label">{selected.label}</span><button type="button" aria-label="Close navigation menu" onClick={()=>close(true)}><Icon iconName="Cancel"/></button></div>
   <div className="ds-mega-grid"><aside className="ds-mega-feature">{selected.imageUrl?<img src={selected.imageUrl} alt={selected.imageAlt||''}/>:<div className="ds-mega-art" aria-hidden="true"><Icon iconName={selected.icon}/><span>DEV STORIES</span></div>}<div className="ds-mega-feature-caption">{firstDestination?<a href={firstDestination} onClick={()=>close()}><span>Browse {selected.label}</span><Icon iconName="Forward"/></a>:<span>{selected.label}</span>}</div></aside>
    <div className="ds-mega-columns" style={{gridTemplateColumns:`repeat(${Math.min(3,Math.max(1,columns.length))},minmax(0,1fr))`}}>{columns.map(({group,rows})=>{return <section key={group.id} className="ds-mega-column"><h3>{group.url?<a href={group.url} onClick={()=>close()}>{group.label}<Icon iconName="Forward"/></a>:group.label}</h3>{rows.length>0&&<ul>{rows.map(link)}</ul>}</section>;})}</div>
   </div>
  </section>}
  {editing&&onSave&&<MenuEditor items={items} onSave={onSave} onClose={()=>{setEditing(false);edit.current?.focus();}}/>}
 </nav>;
};
