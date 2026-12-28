import workerAsset from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?devstories-pdf-worker';
const maps=require.context('pdfjs-dist/cmaps',false,/\.bcmap$/);
const fonts=require.context('pdfjs-dist/standard_fonts',false,/\.(pfb|ttf)$/);
// Keep resource names stable within a pinned version: PDF.js requests known
// CMap/font filenames relative to these package-local bases.
const directory=(context:__WebpackModuleApi.RequireContext):string=>{
  const resource=context(context.keys()[0]) as string;
  return new URL(resource,window.location.href).href.replace(/[^/]+$/,'');
};
export const pdfResourceUrls=():{worker:string;cMaps:string;fonts:string}=>({
  worker:new URL(workerAsset,window.location.href).href,cMaps:directory(maps),fonts:directory(fonts)
});
export {createPdfWorker} from './pdfWorker';
