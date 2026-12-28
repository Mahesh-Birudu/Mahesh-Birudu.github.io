import * as React from 'react';
import {Icon} from '@fluentui/react';
import {BrandedDetailsPanel} from 'm365-profile-cards/branded-details';
export const Badge:React.FC<{status?:string}>=({status})=>{const s=status||'Unknown';return <span className={'it-badge it-status-'+s.replace(/\s+/g,'').toLowerCase()}><Icon iconName={/Outage|Rejected|Failed/.test(s)?'ErrorBadge':/Completed|Resolved|Operational/.test(s)?'CompletedSolid':'Info'}/>{s}</span>;};
export const Details:React.FC<{title:string;onDismiss:()=>void;rows:[string,React.ReactNode][]}>=p=><BrandedDetailsPanel title={p.title} onDismiss={p.onDismiss} className="it-details"><dl>{p.rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'—'}</dd></div>)}</dl></BrandedDetailsPanel>;
