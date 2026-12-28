import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tinyPdf} from './fixtures/tinyPdf';
test('the pinned PDF.js parser renders actual two-page PDF content and supports scaled viewports',async()=>{
 const {createCanvas,DOMMatrix,Path2D,ImageData}=await import('@napi-rs/canvas');
 Object.assign(globalThis,{DOMMatrix,Path2D,ImageData});
 // The legacy entry supplies Node 22's missing Promise.try compatibility.
 // It uses the same pinned PDF.js parser/renderer as the browser build.
 const api=await import('pdfjs-dist/legacy/build/pdf.mjs');assert.equal(api.version,'5.7.284');
 const loading=api.getDocument({data:tinyPdf(),useWasm:false,useSystemFonts:true});
 try{
  const pdf=await loading.promise;assert.equal(pdf.numPages,2);
  for(const pageNumber of [1,2]){
   const page=await pdf.getPage(pageNumber),viewport=page.getViewport({scale:1});
   assert.equal(page.getViewport({scale:2}).width,viewport.width*2);
   const canvas=createCanvas(200,200),context=canvas.getContext('2d');
   await page.render({canvas:canvas as unknown as HTMLCanvasElement,canvasContext:context as unknown as CanvasRenderingContext2D,viewport}).promise;
   const pixel=Array.from(context.getImageData(70,130,1,1).data);
   assert.deepEqual(pixel,pageNumber===1?[0,0,255,255]:[255,0,0,255]);
   page.cleanup();
  }
 }finally{await loading.destroy();}
});

test('external PDF worker reports asynchronous failure once and releases its port',async()=>{
 const {createPdfWorker}=await import('../src/components/DocumentDetailsPanel/pdfWorker');
 const originalWindow=globalThis.window,originalWorker=globalThis.Worker;
 let instance:FakeWorker,errors=0;
 class FakeWorker extends EventTarget {terminated=false;constructor(){super();instance=this;}terminate():void{this.terminated=true;}}
 Object.assign(globalThis,{window:{location:{href:'https://example.test/page',origin:'https://example.test'},setTimeout,clearTimeout},Worker:FakeWorker});
 try{
  const resource=createPdfWorker('https://example.test/pdf.worker.js',()=>errors++);
  instance!.dispatchEvent(new Event('error'));instance!.dispatchEvent(new Event('error'));
  await assert.rejects(resource.ready,/pdf-worker-unavailable/);assert.equal(errors,1);
  resource.dispose();resource.dispose();assert.equal(instance!.terminated,true);
 }finally{Object.assign(globalThis,{window:originalWindow,Worker:originalWorker});}
});
test('production PDF resources use flat filenames compatible with SharePoint ClientSideAssets',async()=>{
 const {createRequire}=await import('node:module'),require=createRequire(import.meta.url);
 const configure=require('../config/spfx-customize-webpack.js'),configuration={module:{rules:[] as any[]},plugins:[]};configure(configuration);
 assert.equal(configuration.module.rules[0].generator.filename,'pdf.worker-5.7.284.[contenthash].js');
 assert.equal(configuration.module.rules[1].generator.filename,'[name][ext]');
});
