import {test} from 'node:test';import * as assert from 'node:assert/strict';import {JSDOM} from 'jsdom';import {HomePageAlignment} from '../src/webparts/columnSplitter/HomePageAlignment';
test('matches carousel content edges and quick-access width, then restores native styles',()=>{
 const dom=new JSDOM('<section class="ds-carousel"><div class="ds-carousel-story"></div><div class="ds-carousel-quick"></div></section><div class="CanvasZone" style="padding: 0px 16px"><div class="CanvasZoneSectionContainer" style="max-width:1236px"><div class="CanvasSection"><div data-automation-id="CanvasControl"><div id="controller"><div class="m365-page-columns"><section></section><section></section></div></div></div></div></div></div>',{pretendToBeVisual:true});
 const doc=dom.window.document;const box=(left:number,width:number)=>({left,right:left+width,width,top:0,bottom:0,height:0,x:left,y:0,toJSON:()=>({})});
 const zone=doc.querySelector<HTMLElement>('.CanvasZone')!,wrapper=doc.querySelector<HTMLElement>('.CanvasZoneSectionContainer')!,controller=doc.getElementById('controller')!;
 zone.getBoundingClientRect=()=>box(0,1920);doc.querySelector<HTMLElement>('.ds-carousel-story')!.getBoundingClientRect=()=>box(56,400);doc.querySelector<HTMLElement>('.ds-carousel-quick')!.getBoundingClientRect=()=>box(1300,564);
 const before=zone.getAttribute('style');const alignment=new HomePageAlignment(controller);alignment.start();assert.equal(zone.style.paddingLeft,'56px');assert.equal(zone.style.paddingRight,'56px');assert.equal(wrapper.style.maxWidth,'none');assert.match(doc.querySelector<HTMLElement>('.m365-page-columns')!.style.gridTemplateColumns,/564px/);alignment.dispose();assert.equal(zone.getAttribute('style'),before);assert.equal(wrapper.style.maxWidth,'1236px');dom.window.close();
});

test('aligns when the carousel is rendered after the controller',async()=>{
 const dom=new JSDOM('<div class="CanvasZone"><div class="CanvasZoneSectionContainer"><div class="CanvasSection"><div data-automation-id="CanvasControl"><div id="controller"></div></div></div></div></div>',{pretendToBeVisual:true});
 const doc=dom.window.document,zone=doc.querySelector<HTMLElement>('.CanvasZone')!,controller=doc.getElementById('controller')!;
 const box=(left:number,width:number)=>({left,right:left+width,width,top:0,bottom:0,height:0,x:left,y:0,toJSON:()=>({})});zone.getBoundingClientRect=()=>box(0,1280);
 const alignment=new HomePageAlignment(controller);alignment.start();const hero=doc.createElement('section');hero.className='ds-carousel';hero.innerHTML='<div class="ds-carousel-story"></div><div class="ds-carousel-quick"></div>';doc.body.append(hero);
 hero.querySelector<HTMLElement>('.ds-carousel-story')!.getBoundingClientRect=()=>box(56,400);hero.querySelector<HTMLElement>('.ds-carousel-quick')!.getBoundingClientRect=()=>box(900,324);
 await new Promise(resolve=>setTimeout(resolve,50));assert.equal(zone.style.paddingLeft,'56px');assert.equal(zone.style.paddingRight,'56px');alignment.dispose();dom.window.close();
});
