const fs=require('node:fs');const {readCanvas,writeCanvas}=require('./search-pages.cjs');
const selectedProperties=['AccountName','PreferredName','JobTitle','Department','WorkEmail','WorkPhone','OfficeNumber','PictureURL'];
function enhanceDirectory(source,siteUrl,instanceId){
 const parsed=readCanvas(source),canvas=JSON.parse(JSON.stringify(parsed.canvas));
 const matches=canvas.filter(control=>{const p=control.webPartData?.properties;return p?.dataSourceKey==='SharePointSearch'&&(instanceId?control.webPartData.instanceId===instanceId:(p.dataSourceProperties?.selectedProperties||[]).includes('AccountName')||/m365-profile-(?:details|card)/.test(p.inlineTemplateContent||''));});
 if(matches.length!==1)throw Error('Identify the existing employee Search Results instance; expected exactly one. Supply ResultsInstanceId if needed.');
 const target=matches[0],p=target.webPartData.properties;
 if(!p.extensibilityLibraryConfiguration?.some(lib=>lib.id==='e425e0ca-e11c-45c6-80b2-94c5e6b035ae'&&lib.enabled!==false))throw Error('Enable the existing profile-cards extensibility library on this Results web part first.');
 if(!p.externalTemplateUrl)throw Error('Configure the existing Site Assets external employee template first.');
 const url=new URL(p.externalTemplateUrl,siteUrl+'/');if(url.origin!==new URL(siteUrl).origin||!url.pathname.toLowerCase().includes('/siteassets/'))throw Error('Employee template must already be in this tenant\'s Site Assets library.');
 if(!Array.isArray(p.dataSourceProperties.selectedProperties))throw Error('Inspect the existing selectedProperties format before updating the page.');
 p.dataSourceProperties.selectedProperties=[...new Set([...(p.dataSourceProperties.selectedProperties||[]),...selectedProperties])];
 url.searchParams.set('v','1.7.0');p.externalTemplateUrl=url.href;
 // The same custom layout consumes data-content and placeholder-content. No undocumented loading property.
 const targetIndex=canvas.indexOf(target);const before=parsed.canvas.filter((c,i)=>i!==targetIndex),after=canvas.filter((c,i)=>i!==targetIndex);if(JSON.stringify(before)!==JSON.stringify(after))throw Error('An unrelated control changed.');
 const decoded=decodeURIComponent(url.pathname),index=decoded.lastIndexOf('/');
 return{instanceId:target.webPartData.instanceId,templateFolder:decoded.slice(0,index),templateFile:decoded.slice(index+1),templateUrl:url.href,selectedProperties:p.dataSourceProperties.selectedProperties,canvasContent:writeCanvas(source,canvas)};
}
module.exports={enhanceDirectory,selectedProperties};
if(require.main===module){const [input,siteUrl,output,id]=process.argv.slice(2);fs.writeFileSync(output,JSON.stringify(enhanceDirectory(fs.readFileSync(input,'utf8'),siteUrl,id),null,2));}
