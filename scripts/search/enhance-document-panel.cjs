const fs = require('node:fs');
const crypto = require('node:crypto');
const {readCanvas,writeCanvas} = require('./search-pages.cjs');
const manifestId = 'e425e0ca-e11c-45c6-80b2-94c5e6b035ae';
const mappings = {
 title:'Title',url:'Path',description:'RefinableString105',category:'RefinableString100',
 department:'RefinableString101',owner:'RefinableString102',status:'RefinableString103',
 confidentiality:'RefinableString104',keywords:'RefinableString106',reviewDate:'RefinableDate10',
 createdDate:'Created',publishedDate:'FirstPublishedDate',modifiedDate:'LastModifiedTime',
 fileType:'FileType',contentType:'ContentType',siteTitle:'SiteTitle',webUrl:'SPWebUrl',
 parentUrl:'ParentLink',previewUrl:'ServerRedirectedEmbedURL',viewerUrl:'ServerRedirectedURL'
};
function enhance(source, templateUrl) {
 const canvas = readCanvas(source).canvas;
 const results = canvas.filter(c => c.webPartData?.properties?.dataSourceProperties && 'externalTemplateUrl' in c.webPartData.properties);
 if (results.length !== 1) throw new Error('Expected one existing PnP Search Results component. No controls changed.');
 const p = results[0].webPartData.properties;
 if (p.selectedLayoutKey !== 'ResultsCustom' || p.layoutRenderType !== 'Handlebars') throw new Error('Existing custom Handlebars results layout required.');
 const selected = p.dataSourceProperties.selectedProperties || [];
 if (!Array.isArray(selected)) throw new Error('Unexpected selectedProperties format.');
 const existingMappings = p.layoutProperties?.documentFieldMappings || {};
 const merged = {...mappings,...existingMappings};
 p.dataSourceProperties.selectedProperties = [...new Set([...selected,'IsDocument',...Object.values(merged)])];
 p.layoutProperties = {...p.layoutProperties,documentFieldMappings:merged,
   documentPanelOptions:{headerTitle:'Document details',panelWidth:520,enablePreview:true,...p.layoutProperties?.documentPanelOptions}};
 const libraries = p.extensibilityLibraryConfiguration || [];
 const own = libraries.filter(x => String(x.id).toLowerCase() === manifestId);
 if (own.length > 1) throw new Error('Duplicate existing manifest entries; resolve before applying.');
 if (own[0]) { own[0].enabled = true; own[0].name = 'DevStories Search Extensibility'; } // Reuse the same entry/GUID, changing only its display label and enablement.
 else libraries.push({uniqueId:crypto.randomUUID(),name:'DevStories Search Extensibility',id:manifestId,enabled:true,sortIdx:libraries.length+1});
 p.extensibilityLibraryConfiguration = libraries;
 p.externalTemplateUrl = templateUrl;
 // No query, refiner, vertical, pagination, heading or page-layout changes.
 return writeCanvas(source,canvas);
}
module.exports = {enhance,mappings,manifestId};
if (require.main === module) {
 const [input,output,url] = process.argv.slice(2);
 if (!input || !output || !url) throw new Error('Usage: node enhance-document-panel.cjs input-canvas output-canvas template-url');
 fs.writeFileSync(output,enhance(fs.readFileSync(input,'utf8'),url),'utf8');
}
