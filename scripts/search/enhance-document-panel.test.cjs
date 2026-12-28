const {test} = require('node:test');
const assert = require('node:assert/strict');
const {enhance,manifestId} = require('./enhance-document-panel.cjs');
const {readCanvas} = require('./search-pages.cjs');
function fixture() { return [{id:'heading',innerHTML:'<h1>Document Management</h1>'},{id:'results',webPartData:{properties:{
 selectedLayoutKey:'ResultsCustom',layoutRenderType:'Handlebars',externalTemplateUrl:'/old.html',
 dataSourceProperties:{selectedProperties:['Title','Path'],queryTemplate:'unchanged',refinementFilters:'unchanged'},
 extensibilityLibraryConfiguration:[{id:'default',enabled:false},{id:manifestId,name:'Microsoft 365 Profile Cards',enabled:true}],
 paging:{itemsCountPerPage:10},layoutProperties:{existing:true}
 }}},{id:'filters',webPartData:{properties:{filtersConfiguration:[{filterName:'IntranetCategory'}]}}}]; }
test('in-place updater changes only results binding, properties and library enablement',()=>{
 const before=fixture(),after=readCanvas(enhance(JSON.stringify(before),'/new.html')).canvas;
 assert.deepEqual(after[0],before[0]);assert.deepEqual(after[2],before[2]);
 const p=after[1].webPartData.properties;
 assert.equal(p.dataSourceProperties.queryTemplate,'unchanged');assert.equal(p.dataSourceProperties.refinementFilters,'unchanged');
 assert.deepEqual(p.paging,{itemsCountPerPage:10});
 assert.equal(p.extensibilityLibraryConfiguration.length,2);
 assert.deepEqual(p.extensibilityLibraryConfiguration[0],before[1].webPartData.properties.extensibilityLibraryConfiguration[0]);
 assert.equal(p.extensibilityLibraryConfiguration[1].name,'DevStories Search Extensibility');
 assert.equal(p.extensibilityLibraryConfiguration[1].id,manifestId);
 assert.ok(p.dataSourceProperties.selectedProperties.includes('RefinableDate10'));
 assert.equal(p.layoutProperties.documentFieldMappings.description,'RefinableString105');
 assert.equal(p.layoutProperties.existing,true);
 assert.equal(enhance(JSON.stringify(after),'/new.html'),JSON.stringify(after));
});
test('rejects duplicate manifest configuration and ambiguous or unsupported results layout',()=>{
 const input=fixture();input[1].webPartData.properties.extensibilityLibraryConfiguration.push({id:manifestId});
 assert.throws(()=>enhance(JSON.stringify(input),'/new'),/Duplicate/);
 assert.throws(()=>enhance('[]','/new'),/Expected one/);
});
test('encoded SharePoint HTML is preserved outside updated web-part attributes',()=>{
 const input=fixture();
 const escape=x=>JSON.stringify(x).replaceAll('&','&amp;').replaceAll('"','&quot;');
 const html='<section class="original">'+input.map(c=>'<div data-sp-controldata="'+escape({id:c.id})+'"'+(c.webPartData?' data-sp-webpartdata="'+escape(c.webPartData)+'"':'')+'></div>').join('')+'</section>';
 const output=enhance(html,'/new');
 assert.ok(output.startsWith('<section class="original">'));
 assert.equal(readCanvas(output).canvas.length,3);
 assert.equal(readCanvas(output).canvas[2].webPartData.properties.filtersConfiguration[0].filterName,'IntranetCategory');
});
