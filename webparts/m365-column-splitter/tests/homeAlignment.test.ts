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
 const canvas=dom.window.document.createElement('main');canvas.className='CanvasComponent';while(dom.window.document.body.firstChild)canvas.append(dom.window.document.body.firstChild);dom.window.document.body.append(canvas);
 const doc=dom.window.document,zone=doc.querySelector<HTMLElement>('.CanvasZone')!,controller=doc.getElementById('controller')!;
 const box=(left:number,width:number)=>({left,right:left+width,width,top:0,bottom:0,height:0,x:left,y:0,toJSON:()=>({})});zone.getBoundingClientRect=()=>box(0,1280);
 const alignment=new HomePageAlignment(controller);alignment.start();const hero=doc.createElement('section');hero.className='ds-carousel';hero.innerHTML='<div class="ds-carousel-story"></div><div class="ds-carousel-quick"></div>';canvas.append(hero);
 hero.querySelector<HTMLElement>('.ds-carousel-story')!.getBoundingClientRect=()=>box(56,400);hero.querySelector<HTMLElement>('.ds-carousel-quick')!.getBoundingClientRect=()=>box(900,324);
 await new Promise(resolve=>setTimeout(resolve,50));assert.equal(zone.style.paddingLeft,'56px');assert.equal(zone.style.paddingRight,'56px');alignment.dispose();dom.window.close();
});


test('restores native alignment styles before editing and reapplies after returning to read mode',async()=>{
 const dom=new JSDOM('<main class="CanvasComponent"><section class="ds-carousel"><div class="ds-carousel-story"></div><div class="ds-carousel-quick"></div></section><div class="CanvasZone" style="padding:0 16px"><div class="CanvasSection"><div id="controller"></div></div></div></main>',{pretendToBeVisual:true,url:'https://example.test/Page.aspx'});
 const doc=dom.window.document,zone=doc.querySelector<HTMLElement>('.CanvasZone')!,box=(left:number,width:number)=>({left,right:left+width,width,top:0,bottom:0,height:0,x:left,y:0,toJSON:()=>({})});zone.getBoundingClientRect=()=>box(0,1280);doc.querySelector<HTMLElement>('.ds-carousel-story')!.getBoundingClientRect=()=>box(56,400);doc.querySelector<HTMLElement>('.ds-carousel-quick')!.getBoundingClientRect=()=>box(900,324);
 const before=zone.getAttribute('style'),push=dom.window.history.pushState;const alignment=new HomePageAlignment(doc.getElementById('controller')!);alignment.start();assert.equal(zone.style.paddingLeft,'56px');
 dom.window.history.pushState({},'','?Mode=Edit');assert.equal(zone.getAttribute('style'),before);dom.window.history.replaceState({},'','?Mode=Read');await new Promise(resolve=>setTimeout(resolve,50));assert.equal(zone.style.paddingLeft,'56px');alignment.dispose();assert.equal(zone.getAttribute('style'),before);assert.equal(dom.window.history.pushState,push);dom.window.close();
});

test('homepage tokens initialize before carousel; late hero and navigation cleanly opt in/out',async()=>{
 const dom=new JSDOM('<main class="CanvasComponent" style="color:red"><div class="CanvasZone"><div id="controller"></div></div></main>',{pretendToBeVisual:true,url:'https://devstories.sharepoint.com/sites/metrics/SitePages/Home%281%29.aspx'});
 const doc=dom.window.document,canvas=doc.querySelector<HTMLElement>('main')!,controller=doc.getElementById('controller')!,alignment=new HomePageAlignment(controller,{maxWidth:1600,columnGap:28});alignment.start();
 assert.ok(canvas.hasAttribute('data-ds-home-layout'));assert.equal(canvas.style.getPropertyValue('--ds-home-max'),'1600px');assert.equal(doc.querySelectorAll('style').length,1);
 const hero=doc.createElement('div');hero.className='CanvasZone';hero.innerHTML='<div class="ds-carousel-frame"><section class="ds-carousel"></section></div>';canvas.prepend(hero);
 await new Promise(resolve=>setTimeout(resolve,40));assert.ok(hero.hasAttribute('data-ds-home-hero'));assert.equal(doc.querySelectorAll('style').length,1);
 dom.window.history.pushState({},'','?Mode=Edit');assert.equal(doc.querySelector('[data-ds-home-layout]'),null);assert.equal(canvas.getAttribute('style'),'color:red');
 dom.window.history.replaceState({},'','?Mode=Read');await new Promise(resolve=>setTimeout(resolve,40));assert.ok(canvas.hasAttribute('data-ds-home-layout'));
 dom.window.history.pushState({},'','/sites/metrics/SitePages/ModernPnp.aspx');await new Promise(resolve=>setTimeout(resolve,40));assert.equal(doc.querySelector('[data-ds-home-layout]'),null);assert.equal(doc.querySelectorAll('style').length,1);assert.ok(doc.querySelector('[data-ds-search-layout]'));
 alignment.dispose();dom.window.close();
});

test('homepage path and configuration are bounded and do not affect other pages',async()=>{
 const {isHomepage,homepageTokens}=await import('@mahesh/m365-search-brand/homepage');
 assert.equal(isHomepage('/sites/metrics/SitePages/Home(1).aspx'),true);assert.equal(isHomepage('/sites/other/SitePages/Home(1).aspx'),false);assert.equal(isHomepage('/sites/metrics/SitePages/Home.aspx'),false);
 assert.equal(homepageTokens({maxWidth:0,columnGap:NaN})['--ds-home-max'],'1600px');assert.equal(homepageTokens({maxWidth:1800,columnGap:40})['--ds-home-gap'],'40px');
});

test('search pages opt in immediately and preserve configured columns, late parts and authoring',async()=>{
 const {isSearchPage,searchPageWidthCss}=await import('../src/webparts/columnSplitter/SearchPageWidth');
 for(const page of ['News','ModernPnp','DocumentManagement','InformationTechnology']){
  const dom=new JSDOM('<main class="CanvasComponent" style="color:red"><div class="CanvasZone" id="top"><div class="ControlZone" id="vertical-host"></div><div class="ControlZone" id="hide">Hide Filters</div></div><div class="CanvasZone" id="content"><div id="controller"><div class="m365-page-columns" style="grid-template-columns:25% 75%"></div></div></div></main>',{pretendToBeVisual:true,url:'https://devstories.sharepoint.com/sites/metrics/SitePages/'+page+'.aspx'});
  const doc=dom.window.document,canvas=doc.querySelector<HTMLElement>('main')!,alignment=new HomePageAlignment(doc.getElementById('controller')!);alignment.start();
  assert.ok(isSearchPage(doc.location.pathname));assert.ok(canvas.hasAttribute('data-ds-search-layout'));assert.equal(doc.querySelectorAll('[data-ds-search-row]').length,2);assert.equal(canvas.style.getPropertyValue('--ds-home-max'),'1600px');assert.equal(doc.querySelector('style')!.textContent,searchPageWidthCss);
  doc.getElementById('vertical-host')!.innerHTML='<section class="m365-verticals"><div class="m365-verticals-banner"></div></section>';
  await new Promise(resolve=>setTimeout(resolve,40));assert.ok(doc.getElementById('top')!.hasAttribute('data-ds-search-banner-row'));assert.ok(doc.getElementById('hide')!.hasAttribute('data-ds-search-inset'));
  assert.equal(doc.querySelector<HTMLElement>('.m365-page-columns')!.style.gridTemplateColumns,'25% 75%');assert.equal(doc.querySelectorAll('style').length,1);
  dom.window.history.pushState({},'','?Mode=Edit');assert.equal(doc.querySelector('[data-ds-search-layout]'),null);assert.equal(canvas.getAttribute('style'),'color:red');assert.equal(doc.querySelectorAll('style').length,0);
  dom.window.history.replaceState({},'','?Mode=Read');await new Promise(resolve=>setTimeout(resolve,40));assert.ok(canvas.hasAttribute('data-ds-search-layout'));
  dom.window.history.pushState({},'','/sites/metrics/SitePages/Unrelated.aspx');await new Promise(resolve=>setTimeout(resolve,40));assert.equal(doc.querySelectorAll('style').length,0);assert.equal(doc.querySelector('[data-ds-search-row]'),null);assert.equal(canvas.getAttribute('style'),'color:red');
  alignment.dispose();dom.window.close();
 }
 assert.equal(isSearchPage('/sites/other/SitePages/News.aspx'),false);assert.equal(isSearchPage('/sites/metrics/SitePages/Home(1).aspx'),false);assert.equal(isSearchPage('/sites/metrics/SitePages/News.aspx/other'),false);assert.equal(isSearchPage('%bad'),false);
});
test('shared horizontal extraction preserves the entire working homepage CSS byte-for-byte',async()=>{
 const {createHash}=await import('node:crypto'),{homepageCss,responsiveContentCss}=await import('@mahesh/m365-search-brand/homepage');
 assert.equal(createHash('sha256').update(homepageCss).digest('hex'),'ec663118282c175dc965ab0c94610d7f721caeaae9d6bd88ff9b2a99166127ce');
 const rule=responsiveContentCss('.example'),home=homepageCss.match(/\[data-ds-home-layout\] \[data-ds-home-row\]\{([^}]+)\}/)![1];
 for(const declaration of home.split(';').filter(value=>/^(box-sizing|width|max-width|margin-inline):/.test(value)))assert.ok(rule.includes(declaration));
});
