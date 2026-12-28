import * as React from 'react';
import {Icon,getIcon} from '@fluentui/react';
import {ServiceTerm} from '../models';
import {Section} from './common/Section';

const ServiceImage:React.FC<{term:ServiceTerm}>=({term})=>{
 const [failed,setFailed]=React.useState(false);
 React.useEffect(()=>setFailed(false),[term.image]);
 return term.image&&!failed?<img className="it-service-image" src={term.image} alt="" loading="lazy" onError={()=>setFailed(true)}/>:<Icon iconName={getIcon(term.icon)?term.icon:'Help'} aria-hidden="true"/>;
};
// View-only counterpart of Carousel.tsx's Quick Access Icon/span tile markup.
// Do not import Carousel: its component also owns the homepage editing experience.
export const HelpServices:React.FC<{title:string;items:ServiceTerm[];limit:number;loading:boolean;error?:string}>=p=><Section borderedContent title={p.title} loading={p.loading} error={p.error} empty={!p.items.length}>
 <div className="it-services">{p.items.slice(0,p.limit).map(term=>{
  const content=<><ServiceImage term={term}/><span>{term.title}</span></>;
  return term.url?<a className="it-service-tile" key={term.id} href={term.url} target={term.newTab?'_blank':undefined} rel={term.newTab?'noopener noreferrer':undefined}>{content}</a>:<div className="it-service-tile" key={term.id} role="link" aria-disabled="true" aria-label={term.title+' (unavailable)'} tabIndex={0}>{content}</div>;
 })}</div>
</Section>;
