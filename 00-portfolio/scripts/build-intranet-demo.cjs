const fs=require('node:fs'),path=require('node:path');
const repo=path.resolve(__dirname,'../..'),root=path.join(repo,'00-portfolio/projects/dev-stories-intranet');
const modules=path.join(repo,'webparts/carousel/node_modules'),esbuild=require(path.join(modules,'esbuild'));
const aliases={react:path.join(modules,'react'),'react-dom':path.join(modules,'react-dom'),'@mahesh/m365-search-brand/homepage':path.join(repo,'libraries/m365-search-brand/homepage.js'),'@mahesh/m365-search-brand':path.join(repo,'libraries/m365-search-brand/index.js'),'m365-profile-cards/branded-details':path.join(repo,'libraries/m365-profile-cards/src/brandedDetails.ts')};
const cssFiles=['webparts/m365-column-splitter/src/webparts/columnSplitter/pageLayout.css','webparts/carousel/src/webparts/carousel/carousel.css','extensions/m365-extensions/src/extensions/companyHeader/header.css','extensions/m365-extensions/src/modules/copilot/copilot.css','webparts/m365-search-verticals/src/webparts/searchVerticals/verticals.css','webparts/promoted-cards/src/webparts/promotedCards/promotedCards.css','webparts/information-technology/src/webparts/informationTechnology/styles/informationTechnology.css'];
fs.writeFileSync(path.join(root,'components.css'),cssFiles.map(name=>fs.readFileSync(path.join(repo,name),'utf8').replaceAll("./assets/carousel-backdrop.svg","./carousel-backdrop.svg").replaceAll('./assets/menu-workplace.jpg','./menu-workplace.jpg')).join('\n'));
const pdf=path.dirname(require.resolve('pdfjs-dist/package.json',{paths:[path.join(repo,'libraries/m365-profile-cards')]}));
const resources=path.join(root,'pdf');fs.mkdirSync(resources,{recursive:true});
const workerVersion=JSON.parse(fs.readFileSync(path.join(pdf,'package.json'),'utf8')).version;
if(workerVersion!=='5.7.284')throw Error('Review the public PDF worker pin before changing PDF.js versions.');
const workerBytes=fs.readFileSync(path.join(pdf,'legacy/build/pdf.worker.min.mjs'));
const workerHash=require('node:crypto').createHash('sha256').update(workerBytes).digest('hex');
const workerFilename='pdf.worker-'+workerVersion+'-'+workerHash.slice(0,12)+'.js';
// Keep the historical URL valid; current bundles use a content-addressed worker.
fs.writeFileSync(path.join(resources,'pdf.worker.js'),workerBytes);
fs.writeFileSync(path.join(resources,workerFilename),workerBytes);
for(const folder of ['cmaps','standard_fonts'])for(const name of fs.readdirSync(path.join(pdf,folder)))if(/\.(bcmap|pfb|ttf)$/.test(name)||name.startsWith('LICENSE'))fs.copyFileSync(path.join(pdf,folder,name),path.join(resources,name));
fs.copyFileSync(path.join(pdf,'LICENSE'),path.join(resources,'PDFJS-LICENSE.txt'));
const plugins=[{name:'public-demo-resources',setup(build){
 build.onLoad({filter:/pdfResources\.ts$/},args=>({loader:'ts',resolveDir:path.dirname(args.path),contents:`export {createPdfWorker} from './pdfWorker';export const pdfResourceUrls=()=>({worker:new URL('/projects/dev-stories-intranet/pdf/${workerFilename}',location.origin).href,cMaps:new URL('/projects/dev-stories-intranet/pdf/',location.origin).href,fonts:new URL('/projects/dev-stories-intranet/pdf/',location.origin).href});`}));
 build.onLoad({filter:/ChatPanel\.tsx$/},args=>({loader:'tsx',contents:fs.readFileSync(args.path,'utf8').replace('initializeIcons(undefined,',"initializeIcons('/projects/dev-stories-intranet/fonts/',")}));
}}];
(async()=>{
 await esbuild.build({entryPoints:[path.join(root,'demo-src/main.tsx')],outfile:path.join(root,'demo.js'),bundle:true,minify:true,target:'es2022',nodePaths:[modules],alias:aliases,loader:{'.css':'empty'},plugins,define:{'process.env.NODE_ENV':'"production"'},legalComments:'eof'});
 const profileEntry=path.join(repo,'libraries/m365-profile-cards/preview/main.ts');
 await esbuild.build({stdin:{contents:fs.readFileSync(profileEntry,'utf8').replace('initializeIcons();',"initializeIcons('/projects/dev-stories-intranet/fonts/');"),resolveDir:path.dirname(profileEntry),loader:'ts'},outfile:path.join(repo,'00-portfolio/projects/m365-profile-cards/demo.js'),bundle:true,minify:true,target:'es2022',nodePaths:[modules],alias:aliases,define:{'process.env.NODE_ENV':'"production"'},legalComments:'eof'});
 console.log('Built five-view synthetic intranet and current employee demo using production components.');
})().catch(error=>{console.error(error);process.exitCode=1;});
