export interface FooterField {Title:string;InternalName:string;}
export interface FooterLink {id:number;title:string;url?:string;}
export interface FooterGroup {label:string;links:FooterLink[];}
export function footerFields(fields:FooterField[]):{title:string;order:string;url:string;group:string}{
 const find=(label:string):string=>{const field=fields.find(f=>f.Title.trim().toLowerCase()===label.toLowerCase());if(!field||!/^\w+$/.test(field.InternalName))throw new Error('Footer column missing: '+label);return field.InternalName;};
 return {title:find('Title'),order:find('Sort Order'),url:find('URL'),group:find('Group Header')};
}
export function footerUrl(value:unknown,site:string):string|undefined{
 const raw=typeof value==='string'?value:typeof value==='object'&&value!==null?String((value as {Url?:string}).Url||''):'';
 if(!raw.trim()||/[\u0000-\u001f]/.test(raw))return undefined;
 try{const url=new URL(raw,site+'/');return ['https:','http:','mailto:','tel:'].includes(url.protocol)?url.href:undefined;}catch{return undefined;}
}
export function groupFooter(rows:Record<string,unknown>[],fields:ReturnType<typeof footerFields>,site:string):FooterGroup[]{
 const rank=(r:Record<string,unknown>):number=>{const v=r[fields.order];return v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))?Number(v):Number.MAX_SAFE_INTEGER;};
 const groups:FooterGroup[]=[];const byLabel=new Map<string,FooterGroup>();
 for(const row of [...rows].sort((a,b)=>rank(a)-rank(b)||Number(a.Id)-Number(b.Id))){
  const title=String(row[fields.title]||'').trim();if(!title)continue;
  const label=String(row[fields.group]||'').trim();let group=byLabel.get(label);
  if(!group){group={label,links:[]};groups.push(group);byLabel.set(label,group);}
  group.links.push({id:Number(row.Id),title,url:footerUrl(row[fields.url],site)});
 }
 return groups;
}
export function isMetricsPage(site:string,path:string):boolean{
 const web=new URL(site);return web.origin==='https://devstories.sharepoint.com'&&web.pathname.replace(/\/$/,'').toLowerCase()==='/sites/metrics'&&(/^\/sites\/metrics\/sitepages\/[^/]+\.aspx$/i.test(path)||/^\/sites\/metrics\/?$/i.test(path));
}
