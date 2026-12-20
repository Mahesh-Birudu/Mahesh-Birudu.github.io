/** Session cache of labels already returned by SharePoint search. No extra requests. */
const labels=new Map<string,string>();
export const taxonomyLabelsChanged='m365-taxonomy-labels-changed';
export function rememberTaxonomyLabels(value:string):boolean{
 let changed=false;
 for(const part of value.split(';')){
  const match=/^L0\|#0?([a-f0-9]{8}-[a-f0-9-]{27})\|(.+)$/i.exec(part.trim());
  if(match&&labels.get(match[1].toLowerCase())!==match[2]){
   if(labels.size>=2000)labels.delete(labels.keys().next().value!);
   labels.set(match[1].toLowerCase(),match[2]);changed=true;
  }
 }
 return changed;
}
export function taxonomyLabel(value:string):string|undefined{
 const id=/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i.exec(value);
 return id?labels.get(id[0].toLowerCase()):undefined;
}
