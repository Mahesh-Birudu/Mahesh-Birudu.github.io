export interface CardItem { id:number; title:string; description:string; url:string; thumbnail:string; }
export interface Field { Title:string; InternalName:string; }
export interface Mapping { title:string; order?:string; start?:string; end?:string; url:string; thumbnail?:string; description?:string; }
export function safeUrl(value:unknown, base:string):string {
  const raw=typeof value==='string'?value: value && typeof value==='object' && 'Url' in value ? String((value as {Url:unknown}).Url):'';
  if(!raw.trim()) return '';
  try { const u=new URL(raw,base); return /^https?:$/.test(u.protocol)?u.href:''; } catch { return ''; }
}
export function thumbnailUrl(value:unknown,base:string):string {
  if(typeof value==='string' && value.trim().startsWith('{')) {
    try {const v=JSON.parse(value); return safeUrl(v.serverRelativeUrl || (v.serverUrl && v.fileName ? v.serverUrl+'/'+v.fileName : v.Url),base);}catch{return '';}
  }
  return safeUrl(value,base);
}
export function mapFields(fields:Field[]):Mapping {
 const find=(...names:string[]):string|undefined=>fields.find(f=>names.some(n=>n.toLowerCase()===f.InternalName.toLowerCase() || n.toLowerCase()===f.Title.toLowerCase()))?.InternalName;
 const url=find('URL','IntURL','Link'); if(!url)throw new Error('The source list needs a URL column.');
 return {title:find('Title') || 'Title',url,order:find('Display Order','DisplayOrder','IntDisplayOrder'),start:find('Start Date','StartDate','IntStartDate'),end:find('End Date','EndDate','IntEndDate'),thumbnail:find('Thumbnail','IntThumbnailMultiLineText'),description:find('Description','Short Description','IntDescriptionShort')};
}
export function active(item:Record<string,unknown>,m:Mapping,now:number):boolean {
 const start=m.start?item[m.start]:undefined,end=m.end?item[m.end]:undefined;
 return (!start || (Number.isFinite(Date.parse(String(start))) && Date.parse(String(start))<=now)) && (!end || (Number.isFinite(Date.parse(String(end))) && Date.parse(String(end))>=now));
}
