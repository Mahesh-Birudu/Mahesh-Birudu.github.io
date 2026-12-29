import * as React from 'react';
import {Icon,DefaultButton} from '@fluentui/react';
import {Profile,ProfileProvider} from '../../../../libraries/m365-profile-cards/src/models/Profile';
import {ProfileCard} from '../../../../libraries/m365-profile-cards/src/components/ProfileCard';
import {BrandedDetailsPanel} from '../../../../libraries/m365-profile-cards/src/components/BrandedDetailsPanel';
import {DocumentPreview} from '../../../../libraries/m365-profile-cards/src/components/DocumentDetailsPanel/DocumentPreview';
import {DocumentMetadata} from '../../../../libraries/m365-profile-cards/src/components/DocumentDetailsPanel/DocumentMetadata';
import {defaultDocumentMetadata} from '../../../../libraries/m365-profile-cards/src/components/DocumentDetailsPanel/DocumentDetailsPanel.types';
import {DocumentDetails} from '../../../../libraries/m365-profile-cards/src/models/DocumentDetails';
import {PreviewProvider} from '../../../../libraries/m365-profile-cards/src/services/DocumentPreviewService';
import {brandStyle} from '@mahesh/m365-search-brand';
import {homepageCss,homepageTokens} from '@mahesh/m365-search-brand/homepage';
import {searchPageWidthCss} from '../../../../webparts/m365-column-splitter/src/webparts/columnSplitter/SearchPageWidth';
import {VerticalsView} from '../../../../webparts/m365-search-verticals/src/webparts/searchVerticals/VerticalsView';
import {defaults as verticalDefaults,Vertical} from '../../../../webparts/m365-search-verticals/src/webparts/searchVerticals/model';
import {FilterPanel} from '../../../../libraries/m365-search-filters/src/components/FilterPanel';
import {FilterGroup} from '../../../../libraries/m365-search-filters/src/components/types';
import {HelpServices} from '../../../../webparts/information-technology/src/webparts/informationTechnology/components/HelpServices';
import {MyITRequests} from '../../../../webparts/information-technology/src/webparts/informationTechnology/components/MyITRequests';
import {MyITWorkspace} from '../../../../webparts/information-technology/src/webparts/informationTechnology/components/MyITWorkspace';
import {ITServiceHealth} from '../../../../webparts/information-technology/src/webparts/informationTechnology/components/ITServiceHealth';
import {AnnouncementCarousel} from '../../../../webparts/information-technology/src/webparts/informationTechnology/components/AnnouncementCarousel';
import {Announcement,ITRequest} from '../../../../webparts/information-technology/src/webparts/informationTechnology/models';
import {PromotedCards} from '../../../../webparts/promoted-cards/src/webparts/promotedCards/PromotedCards';

export type SearchView='news'|'people'|'documents'|'it';
const base='/projects/dev-stories-intranet/';
const labels:Record<SearchView,string>={news:'News',people:'Employees Directory',documents:'Document Management',it:'Information Technology'};
const icons:Record<SearchView,string>={news:'News',people:'People',documents:'Document',it:'Devices3'};
const titles=['A more connected workplace','Learning together this month','Digital workplace improvements','Community volunteering day','Meet our service team','Safer ways to work','Building better onboarding','Celebrating a shared milestone'];
export const news=titles.map((title,i)=>({id:i+1,title,image:base+"images/optimized/news-"+String(i+1).padStart(2,"0")+".jpg",department:['Digital Workplace','People & Culture','Operations'][i%3],category:['Company news','Learning','Community'][i%3],description:'Fictional Dev Stories update. Discover practical ideas, team stories and useful resources for your working day.',date:'2026-12-'+String(10+i).padStart(2,'0')}));
const docTitles=['Workplace security guide','New starter handbook','Service budget workbook','Team onboarding presentation','Reporting quick reference','Hybrid working policy','Learning plan','Equipment register','Project briefing','Support checklist','Data protection guidance','Travel policy'];
export const documents:DocumentDetails[]=docTitles.map((title,i)=>{const type=['pdf','docx','xlsx','pptx','txt'][i%5];return {title,url:new URL(base+(type==='pdf'?'fixtures/sample.pdf':type==='txt'?'fixtures/sample.txt':'office-preview.html?type='+type),location.href).href,kind:'Document',fileType:type,description:'Synthetic demonstration document. No tenant documents or employee details are included.',department:i%2?'Operations':'IT',category:['Guidelines','Policy','Template'][i%3],owner:'Demo Content Team',createdDate:'2026-12-01T09:00:00Z',modifiedDate:'2026-12-18T09:00:00Z',status:'Published',confidentiality:'Public demo',siteTitle:'Dev Stories Demo'};});
/** An original two-page public PDF; no tenant file is fetched. */
export function demoPdf():Uint8Array {
 const streams=[`BT /F1 22 Tf 48 730 Td (Dev Stories - sample guide) Tj 0 -42 Td /F1 12 Tf (This is an original public-safe PDF fixture.) Tj 0 -26 Td (Use the page and zoom controls to explore.) Tj 0 -26 Td (No tenant data or employee details are included.) Tj ET`, `BT /F1 22 Tf 48 730 Td (Working together) Tj 0 -42 Td /F1 12 Tf (1. Find a document or colleague.) Tj 0 -26 Td (2. Refine the synthetic search results.) Tj 0 -26 Td (3. Open the shared branded detail panel.) Tj ET`];
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>',...streams.flatMap((stream,i)=>['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 7 0 R >> >> /Contents '+(i===0?4:6)+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream']),'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 let text='%PDF-1.7\n';const offsets=[0];objects.forEach((value,i)=>{offsets.push(text.length);text+=(i+1)+' 0 obj\n'+value+'\nendobj\n';});const xref=text.length;text+='xref\n0 8\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';return new TextEncoder().encode(text);
}
const mockPreview:PreviewProvider={prepare:async(item,signal)=>{if(signal.aborted)throw new DOMException('Aborted','AbortError');if(item.fileType==='pdf')return {kind:'pdf',data:demoPdf(),identity:{fileUrl:item.url,webUrl:location.origin,uniqueId:'11111111-1111-4111-8111-111111111111'}};if(item.fileType==='txt')return {kind:'text',text:'Dev Stories public sample\n\nThis document contains only synthetic information.\nUse search, filters, pagination and detail controls to explore.'};return {kind:'frame',url:new URL(base+'office-preview.html?type='+encodeURIComponent(item.fileType||'docx'),location.href).href,method:'GET',strategy:'native'};}};
const announcements:Announcement[]=Array.from({length:5},(_,i)=>({Id:i+1,Title:['Collaboration service update','Planned network maintenance','Storage guidance published','Security awareness session','Service desk improvements'][i],ActivityID:'DEMO-A'+(i+1),ActivityType:i===1?'Scheduled Maintenance':'General Announcement',ActivityDescription:'Synthetic service notice for the public portfolio. Open the detail panel to see its status and scope.',AffectedServices:[['Microsoft Teams','Corporate Network','OneDrive','Microsoft Entra ID','Service Desk'][i]],AffectedRegions:['Demo region'],ActivityStatus:i===1?'In Progress':'Completed',ServiceHealthStatus:i===1?'Scheduled Maintenance':'Operational',LastUpdated:'2026-12-18T09:00:00Z',AnnouncementImage:{Url:new URL(base+'carousel-backdrop.svg',location.href).href}}));
const requests:ITRequest[]=Array.from({length:6},(_,i)=>({Id:i+1,Title:['Laptop setup','Software request','Monitor request','Password support','VPN access','Headset request'][i],RequestID:'DEMO-R'+(100+i),RequestType:i%2?'Service':'Hardware',RequestStatus:['Completed','Pending Approval','Completed','Resolved','In Progress','Submitted'][i],Priority:i%2?'Normal':'Medium',RequestedBy:{Title:'Alex Morgan (fictional)'},AssignedTo:{Title:'Demo Service Team'},AssignedItem:i%2?[]:[i===0?'Laptop':'Monitor'],AssetID:'DEMO-ASSET-'+i,RequestedDate:'2026-12-12T10:00:00Z',RequestDescription:'Synthetic request. No ticket is created or changed by this demo.'}));
export const PublicDocumentPanel:React.FC<{item:DocumentDetails;close:()=>void}>=({item,close})=>{
 const [copy,setCopy]=React.useState('');const office=!['pdf','txt'].includes(item.fileType||'');
 return <BrandedDetailsPanel title={item.title} onDismiss={close} closeLabel="Close document details" panelWidth={760}>
  <p>{item.description}</p><div className="m365-document-actions"><DefaultButton text="View" iconProps={{iconName:'OpenInNewWindow'}} href={item.url} target="_blank" rel="noopener noreferrer"/><DefaultButton text="Open" iconProps={{iconName:'OpenFolderHorizontal'}} href={item.url} target="_blank" rel="noopener noreferrer"/><a className="public-download" href={base+'fixtures/'+(item.fileType==='pdf'?'sample.pdf':'sample.txt')} download><Icon iconName="Download"/>Download sample</a><DefaultButton text="Copy link" iconProps={{iconName:'Copy'}} onClick={()=>{void navigator.clipboard.writeText(item.url).then(()=>setCopy('Link copied'),()=>setCopy('Copy the URL from View.'));}}/></div>
  {copy&&<p role="status">{copy}</p>}{office&&<p className="public-note">Office preview is a synthetic HTML simulation. Production uses authenticated Microsoft 365 viewers; this demo does not validate their behavior. Download returns a plain-text sample.</p>}
  <DocumentPreview links={{file:item.url,view:item.url}} document={item} title={item.title} service={mockPreview}/><DocumentMetadata document={item} fields={defaultDocumentMetadata}/>
 </BrandedDetailsPanel>;
};
export const HomeLower:React.FC=()=>{const load=React.useCallback(async()=>[{id:1,title:'A connected workplace',description:'An original fictional client story about improving everyday collaboration.',url:'#news',thumbnail:base+'images/optimized/promoted-01.jpg'}],[]);return <div className="CanvasZone" data-ds-home-row><div className="public-home-lower m365-page-columns"><section><div className="public-home-news-heading"><h2>News</h2><a href="#news" className="public-news-see-all">See all</a></div><div className="public-news-grid">{news.slice(0,6).map(n=><article key={n.id}><img src={n.image} alt="" width={1280} height={720} loading="lazy" decoding="async"/><h3><a href="#news">{n.title}</a></h3><p>{n.description}</p></article>)}</div></section><PromotedCards editMode={false} load={load} settings={{siteUrl:location.origin,listId:'synthetic-only',webpartTitle:'Growing our business',webpartSubtitle:'Latest fictional client story',buttonLabel:'View story',ctaLabel:'Explore more news',ctaLink:'#news',maxItems:1,openInNewTab:false}}/></div></div>;};
export const SearchExperience:React.FC<{view:SearchView;query:string;people:Profile[];provider:ProfileProvider;navigate:(view:SearchView)=>void}>=({view,query,people,provider,navigate})=>{
 const [selected,setSelected]=React.useState<string[]>([]),[draft,setDraft]=React.useState<string[]>([]),[filtersVisible,setFiltersVisible]=React.useState(true),[page,setPage]=React.useState(1),[sort,setSort]=React.useState('newest'),[documentItem,setDocument]=React.useState<DocumentDetails>(),[story,setStory]=React.useState<typeof news[number]>(),[service,setService]=React.useState(''),[revision,setRevision]=React.useState(0);
 React.useEffect(()=>{setSelected([]);setDraft([]);setPage(1);setDocument(undefined);setStory(undefined);},[view]);React.useEffect(()=>setPage(1),[query,selected,sort]);
 const source=view==='people'?people:view==='news'?news:view==='it'?documents.filter(d=>d.department==='IT'):documents;
 const choices=Array.from(new Set(source.map(x=>'department'in x?String(x.department):''))).filter(Boolean);
 const group:FilterGroup={filterName:'department',displayName:'Department',isMulti:true,showCount:true,expandByDefault:false,canApply:JSON.stringify(draft)!==JSON.stringify(selected),canClear:selected.length>0,values:choices.map(value=>({name:value,value,selected:draft.includes(value),count:source.filter(x=>x.department===value).length}))};
 const term=query.trim()==='*'?'':query.trim().toLowerCase();let results=source.filter(x=>Object.values(x).filter(v=>typeof v==='string').join(' ').toLowerCase().includes(term)&&(!selected.length||selected.includes(String(x.department))));if(sort==='title')results=results.slice().sort((a,b)=>String('displayName'in a?a.displayName:a.title).localeCompare(String('displayName'in b?b.displayName:b.title)));
 const pageSize=view==='people'?6:5,pages=Math.max(1,Math.ceil(results.length/pageSize)),current=Math.min(page,pages),shown=results.slice((current-1)*pageSize,current*pageSize);
 const rows:Vertical[]=(Object.keys(labels) as SearchView[]).map(key=>({key,tabName:labels[key],tabValue:key,iconName:icons[key],isLink:false,linkUrl:'',openBehavior:'Self',showLinkIcon:false,description:key==='people'?'Find people across the directory. Search by role, department or location.':'Browse '+labels[key].toLowerCase()+' across the intranet. Search by keyword or use the filters.'}));
 const options={...verticalDefaults(),verticals:rows};
 return <section data-ds-search-layout style={{...homepageTokens(),...brandStyle()} as React.CSSProperties} className="public-search"><style>{searchPageWidthCss}</style>
  <div className="CanvasZone" data-ds-search-row data-ds-search-banner-row><VerticalsView options={options} rows={rows} selected={rows.find(r=>r.key===view)} baseUrl={location.href} onSelect={key=>navigate(key as SearchView)}/></div>
  <div className="CanvasZone public-search-controls" data-ds-search-row><button className="public-filter-toggle" type="button" onClick={()=>setFiltersVisible(v=>!v)} aria-expanded={filtersVisible}><Icon iconName="Filter"/>{filtersVisible?'Hide Filters':'Show Filters'}</button></div>
  <div className="CanvasZone" data-ds-search-row><div className={'public-results-layout'+(!filtersVisible?' no-filters':'')+(view==='it'?' with-it':'')}>
   {filtersVisible&&<aside data-tour="filters" aria-label="Search filters"><FilterPanel filters={[group]} onChange={(_,value,checked)=>setDraft(old=>checked?[...old,value.value]:old.filter(x=>x!==value.value))} onApply={()=>setSelected(draft)} onClear={()=>{setSelected([]);setDraft([]);}}/></aside>}
   <section data-tour="results" aria-label={labels[view]+' results'}><div className="public-result-heading"><p role="status">{results.length} results {term&&'for '+query}</p><label>Sort by <select aria-label="Sort results" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest</option><option value="title">Title</option></select></label></div>
    <div className={view==='people'?'public-people-grid':view==='news'?'public-news-grid':'public-document-list'}>
    {shown.map((entry,index)=>view==='people'?<ProfileCard key={(entry as Profile).id} userId={(entry as Profile).id} initialProfile={entry as Profile} provider={provider}/>:view==='news'?<article key={(entry as typeof news[number]).id} className="public-news-card"><img src={(entry as typeof news[number]).image} alt="" width={1280} height={720} loading="lazy" decoding="async"/><small>{(entry as typeof news[number]).category}</small><h2><button onClick={()=>setStory(entry as typeof news[number])}>{(entry as typeof news[number]).title}</button></h2><p>{(entry as typeof news[number]).description}</p><time>{(entry as typeof news[number]).date}</time></article>:<article className="m365-document-result" key={(entry as DocumentDetails).title}><h2><button className="public-result-link" onClick={()=>setDocument(entry as DocumentDetails)}>{(entry as DocumentDetails).title}</button></h2><p>{(entry as DocumentDetails).description}</p><small><Icon iconName="Document"/> {(entry as DocumentDetails).fileType?.toUpperCase()} · {(entry as DocumentDetails).category} · {entry.department}</small></article>)}
    </div>{!shown.length&&<p>No matching results. Clear the filters or try another keyword.</p>}
    <nav className="public-pagination" aria-label="Search pagination"><button disabled={current<=1} onClick={()=>setPage(n=>n-1)} aria-label="Previous results page"><Icon iconName="ChevronLeft"/></button><span>Page {current} of {pages}</span><button disabled={current>=pages} onClick={()=>setPage(n=>n+1)} aria-label="Next results page"><Icon iconName="ChevronRight"/></button></nav>
   </section>
   {view==='it'&&<aside className="it-root public-it" aria-label="IT workspace"><HelpServices title="How can we help you?" loading={false} limit={6} items={['Access request','Password support','Raise IT ticket','Report security issue','Request hardware','Request software'].map((title,i)=>({id:'demo-'+i,title,description:'',icon:['Permissions','Permissions','Repair','Shield','Devices3','AppIconDefault'][i],url:'#demo-link',newTab:false}))}/><div className="public-service-launchers">{['Access request','Raise IT ticket'].map(title=><button key={title} onClick={()=>setService(title)}>{title} demo</button>)}</div><MyITRequests title="My IT Requests" loading={false} limit={5} items={requests} viewAll="#it"/><MyITWorkspace title="My IT Workspace" loading={false} items={requests} historyLimit={6} assetLimit={3}/><ITServiceHealth title="IT Service Health" loading={false} items={announcements} choices={['Microsoft Teams','Corporate Network','OneDrive','Microsoft Entra ID','Service Desk']} refresh={()=>setRevision(r=>r+1)}/><AnnouncementCarousel key={revision} title="IT Announcements" loading={false} items={announcements} site={location.origin} refresh={()=>setRevision(r=>r+1)}/></aside>}
  </div></div>
  {documentItem&&<PublicDocumentPanel item={documentItem} close={()=>setDocument(undefined)}/>}{story&&<BrandedDetailsPanel title={story.title} closeLabel="Close news details" onDismiss={()=>setStory(undefined)}><p>{story.description}</p><p>Department: {story.department}</p><p>Published: {story.date}</p><p>This original story is fictional and public-safe.</p></BrandedDetailsPanel>}{service&&<BrandedDetailsPanel title={service} onDismiss={()=>setService('')}><p>This is a simulated service destination. No request is sent or saved.</p></BrandedDetailsPanel>}
 </section>;
};

export const PublicFeedback: React.FC<{
    close: () => void
}> = ({close}) => {

    const [rating, setRating] = React.useState(0);
    const [positive, setPositive] = React.useState<string[]>([]);
    const [negative, setNegative] = React.useState<string[]>([]);
    const [comments, setComments] = React.useState('');
    const [sent, setSent] = React.useState(false);

    const faces = ['😞', '🙁', '😐', '🙂', '😄'];

    const labels = [
        'Very poor',
        'Poor',
        'Average',
        'Good',
        'Excellent'
    ];

    const positives = [
        'AI agent helpful',
        'Easy to find what I needed',
        'Easy to navigate',
        'Information is relevant to me'
    ];

    const negatives = [
        'AI agent issues',
        'Broken links',
        'Bug or defect',
        'Hard to find what I need'
    ];

    const toggle = (
        value: string,
        setter: React.Dispatch<React.SetStateAction<string[]>>
    ): void => {
        setter(old =>
            old.includes(value)
                ? old.filter(item => item !== value)
                : [...old, value]
        );
    };

    return (
        <BrandedDetailsPanel
            title="Feedback & ideas"
            onDismiss={close}
        >
            <div className="ds-public-feedback">

                {sent ? (
                    <div role="status" className="ds-feedback-success">
                        <span aria-hidden="true">✓</span>
                        <h2>Thank you for your feedback!</h2>
                        <p>
                            Your sample feedback was acknowledged.
                            No information was transmitted or stored.
                        </p>
                        <DefaultButton
                            text="Close"
                            onClick={close}
                        />
                    </div>
                ) : (
                    <form onSubmit={event => {
                        event.preventDefault();
                        if (rating) setSent(true);
                    }}>

                        <p>Help us make your intranet experience better.</p>

                        <fieldset>
                            <legend>
                                How was your experience today?
                            </legend>

                            <div className="ds-feedback-ratings">
                                {faces.map((face, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        aria-pressed={rating === index + 1}
                                        onClick={() => setRating(index + 1)}
                                    >
                                        <span aria-hidden="true">{face}</span>
                                        {labels[index]}
                                    </button>
                                ))}
                            </div>
                        </fieldset>

                        <fieldset>
                            <legend>What worked well?</legend>
                            <p>Select all that apply</p>

                            <div className="ds-feedback-chips">
                                {positives.map(item => (
                                    <button
                                        key={item}
                                        type="button"
                                        aria-pressed={positive.includes(item)}
                                        onClick={() => toggle(item, setPositive)}
                                    >
                                        {item}
                                    </button>
                                ))}
                            </div>
                        </fieldset>

                        <fieldset>
                            <legend>What could we improve?</legend>
                            <p>Select all that apply</p>

                            <div className="ds-feedback-chips">
                                {negatives.map(item => (
                                    <button
                                        key={item}
                                        type="button"
                                        aria-pressed={negative.includes(item)}
                                        onClick={() => toggle(item, setNegative)}
                                    >
                                        {item}
                                    </button>
                                ))}
                            </div>
                        </fieldset>

                        <label className="ds-feedback-comment">
                            Anything else you would like to share?

                            <textarea
                                rows={5}
                                maxLength={1000}
                                value={comments}
                                placeholder="Share your suggestions..."
                                onChange={event =>
                                    setComments(event.target.value)
                                }
                            />
                        </label>

                        <p className="ds-feedback-privacy">
                            Public demonstration only. Your feedback
                            is not transmitted or persisted.
                        </p>

                        <div className="ds-feedback-actions">

                            <button
                                type="submit"
                                disabled={!rating}
                            >
                                Submit feedback
                            </button>

                            <DefaultButton
                                text="Cancel"
                                onClick={close}
                            />

                        </div>
                    </form>
                )}
            </div>
        </BrandedDetailsPanel>
    );
};
