const fs=require('fs');const {readCanvas}=require('../../../scripts/search/search-pages.cjs');
const [input,output]=process.argv.slice(2);const controls=readCanvas(fs.readFileSync(input,'utf8')).canvas;
const results=controls.filter(c=>c.webPartData?.properties?.dataSourceKey==='SharePointSearch');const filters=controls.filter(c=>Array.isArray(c.webPartData?.properties?.filtersConfiguration));
if(results.length!==1||filters.length!==1)throw Error('Document Management must contain one configured PnP Search Results / Filters pair.');
fs.writeFileSync(output,JSON.stringify({results:results[0].webPartData,filters:filters[0].webPartData},null,2));
