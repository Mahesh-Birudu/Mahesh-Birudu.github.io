import {DataClient} from './DataClient';
import {ServiceTerm,safeUrl} from '../models';
interface Term{id:string;displayName?:string;labels?:{name:string;isDefault?:boolean;languageTag?:string}[];localizedNames?:{name:string;languageTag?:string}[];descriptions?:{description:string;languageTag?:string}[];properties?:{key:string;value:string}[];localProperties?:{properties:{key:string;value:string}[]}[];}
const label=(t:Term)=>{const labels=t.labels||t.localizedNames||[];return(labels.find(x=>x.languageTag?.toLowerCase()===navigator.language.toLowerCase())||labels.find(x=>'isDefault' in x&&x.isDefault)||labels[0])?.name||t.displayName||'';};
export class TermStoreService {
  constructor(private readonly data:DataClient){}
  async load(setName='IT',parentName='',groupName='Channel'):Promise<ServiceTerm[]>{
    const site=this.data.context.pageContext.web.absoluteUrl;const root=site+'/_api/v2.1/termStore';const guid=/^[\da-f]{8}-[\da-f-]{27}$/i;
    let setId=setName;
    if(!guid.test(setId)){
      const groups=await this.data.all<Term>(root+'/groups');const matches=groups.filter(g=>label(g).toLowerCase()===groupName.toLowerCase()||g.id===groupName);
      if(matches.length!==1)throw new Error('Configure the unique Channel term group name or GUID.');
      const sets=await this.data.all<Term>(root+'/groups/'+matches[0].id+'/sets');const found=sets.filter(t=>label(t).toLowerCase()===setName.toLowerCase());
      if(found.length!==1)throw new Error('Configure the IT term set name or GUID.');setId=found[0].id;
    }
    const base=root+'/sets/'+encodeURIComponent(setId);let parent=parentName.trim();
    if(parent&&!guid.test(parent)){const roots=await this.data.all<Term>(base+'/children');const matches=roots.filter(t=>label(t).toLowerCase()===parent.toLowerCase());if(matches.length!==1)throw new Error('Parent term not found. Configure its GUID or leave blank for root services.');parent=matches[0].id;}
    const terms=await this.data.all<Term>(base+(parent?'/terms/'+encodeURIComponent(parent):'')+'/children');
    return Promise.all(terms.map(async term=>{
      const full=await this.data.get<Term>(base+'/terms/'+term.id);const props:Record<string,string>={};
      [...(full.properties||[]),...(full.localProperties||[]).flatMap(p=>p.properties||[])].forEach(p=>props[p.key.replace(/[\s_-]/g,'').toLowerCase()]=p.value);
      return{id:term.id,title:props.title||label(full)||label(term),description:props.description||(full.descriptions?.find(d=>d.languageTag?.toLowerCase()===navigator.language.toLowerCase())||full.descriptions?.[0])?.description||'',icon:props.iconname||props.icon||'Help',image:safeUrl(props.imageurl||props.image||props.thumbnailurl,site),url:safeUrl(props.destinationurl||props.url||props.linkurl,site),newTab:['true','1','yes','_blank'].includes((props.openinnewtab||props.newtab||props.target||'').toLowerCase())};
    }));
  }
}
