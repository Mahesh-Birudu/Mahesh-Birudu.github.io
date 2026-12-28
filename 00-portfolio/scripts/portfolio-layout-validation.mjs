import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';import path from 'node:path';
const require=createRequire(import.meta.url),__dirname=path.dirname(fileURLToPath(import.meta.url)),env=typeof process==='object'?process.env:{};
const fs=require('node:fs/promises'),http=require('node:http'),cp=require('node:child_process');
const repo=path.resolve(__dirname,'../..'),site=path.join(repo,'00-portfolio/dist');
const req=require('node:module').createRequire(path.join(repo,'webparts/m365-column-splitter/package.json')),WebSocket=req('ws');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function withPage(options,run){
 const artifacts=options.artifacts||env.BROWSER_ARTIFACTS||path.join(require('node:os').tmpdir(),'dev-stories-public-browser');
 await fs.mkdir(artifacts,{recursive:true});
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff':'font/woff','.pdf':'application/pdf','.txt':'text/plain','.bcmap':'application/octet-stream','.ttf':'font/ttf','.pfb':'application/octet-stream','.sppkg':'application/octet-stream','.zip':'application/zip'};
 const server=http.createServer(async(request,response)=>{try{const url=new URL(request.url,'http://localhost');let file=path.resolve(site,'.'+decodeURIComponent(url.pathname));if(file!==site&&!file.startsWith(site+path.sep)){response.writeHead(403);response.end();return;}if(url.pathname.endsWith('/'))file=path.join(file,'index.html');if(options.overrides?.[url.pathname])file=options.overrides[url.pathname];const data=await fs.readFile(file);response.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');response.end(data);}catch{response.writeHead(404);response.end('Not found');}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const port=server.address().port;
 const debug=http.createServer();await new Promise(resolve=>debug.listen(0,'127.0.0.1',resolve));const debugPort=debug.address().port;await new Promise(resolve=>debug.close(resolve));
 const edgePath=env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
 await fs.mkdir(path.join(require('node:os').tmpdir(),'portfolio-layout-edge-'+debugPort),{recursive:true});
 // Disposable local fixture browser only; never attaches to the user's authenticated profile.
 const edge=cp.spawn(edgePath,['--headless=new','--disable-extensions','--no-sandbox','--no-first-run','--disable-gpu','--remote-debugging-port='+debugPort,'--user-data-dir='+path.join(require('node:os').tmpdir(),'portfolio-layout-edge-'+debugPort),'--window-size=1440,1100','about:blank'],{windowsHide:true,stdio:'ignore'});let socket;
 const results=[],errors=[],requests=[],accessibility=[];
 try{
  let target;for(let n=0;n<60;n++){try{target=await(await fetch('http://127.0.0.1:'+debugPort+'/json/new?about:blank',{method:'PUT'})).json();if(target.webSocketDebuggerUrl)break;}catch{await sleep(150);}}
  if(!target?.webSocketDebuggerUrl)throw Error('Edge did not expose a page target. Check local browser execution permissions.');
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject);});
  let id=0;const pending=new Map();socket.on('message',raw=>{const value=JSON.parse(raw);if(value.id){const item=pending.get(value.id);if(item){pending.delete(value.id);clearTimeout(item.timer);value.error?item.reject(value.error):item.resolve(value.result);}}else if(value.method==='Runtime.exceptionThrown')errors.push(value.params.exceptionDetails.exception?.description||value.params.exceptionDetails.text);else if(value.method==='Network.requestWillBeSent')requests.push(value.params.request.url);});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const next=++id,timer=setTimeout(()=>{pending.delete(next);reject(Error('CDP timeout '+method));},60000);pending.set(next,{resolve,reject,timer});socket.send(JSON.stringify({id:next,method,params}));});
  const evaluate=async expression=>{const value=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(value.exceptionDetails)throw Error(value.exceptionDetails.exception?.description||value.exceptionDetails.text);return value.result.value;};
  const until=async(expression,timeout=20000)=>{const start=Date.now();while(Date.now()-start<timeout){if(await evaluate(expression))return;await sleep(100);}throw Error('Timed out '+expression+'\n'+await evaluate('document.body.innerText.slice(0,400)'));};
  const navigate=async route=>{console.log("Testing "+route);await send('Page.navigate',{url:'http://127.0.0.1:'+port+route});await until("document.readyState==='complete'");};
  const check=async(name,expression)=>{if(!await evaluate(expression))throw Error('Failed '+name);results.push({name,passed:true});};
  const clickText=async text=>evaluate(`(()=>{const button=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(text)});if(!button)throw Error('Missing control '+${JSON.stringify(text)});button.click();})()`);
  await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  console.log('Local fixture server '+port+'; isolated Edge CDP '+debugPort);
  return await run({send,evaluate,navigate,until,check,results,errors,requests,artifacts,port});
 }finally{if(socket?.readyState===1){socket.send(JSON.stringify({id:999999,method:'Browser.close'}));socket.close();}server.close();edge.kill();}
}
const clean=async b=>{await b.evaluate('document.fonts.ready.then(()=>true)');await b.evaluate('Promise.all([...document.images].filter(i=>i.complete).map(i=>i.decode().catch(()=>{}))).then(()=>true)');};
const screenshot=async(b,name)=>{await clean(b);await fs.writeFile(path.join(b.artifacts,name+'.png'),Buffer.from((await b.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})).data,'base64'));};
export async function captureLayout(options={}){return withPage(options,async b=>{
 await b.send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});await b.navigate('/');await b.until("document.querySelectorAll('.project-slide').length===6");await clean(b);
 const metrics=await b.evaluate(`(()=>{const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {width:r.width,height:r.height,top:r.top,bottom:r.bottom};};return {hero:box('.intro-section'),portrait:box('.portrait-panel img'),heading:box('h1'),expertise:box('.expertise-section'),slide:box('.project-slide'),imageSource:document.querySelector('.portrait-panel img').getAttribute('src')};})()`);
 await screenshot(b,'hero');await b.evaluate("document.getElementById('projects').scrollIntoView({block:'center',behavior:'instant'})");for(let i=0;i<6;i++){await b.evaluate(`document.getElementById('project-track').scrollTo({left:document.querySelector('.project-slide').getBoundingClientRect().width*${i},behavior:'instant'})`);await b.until(`document.getElementById('project-counter').textContent==='0${i+1} / 06'`);await screenshot(b,'slide-'+(i+1));}
 await fs.writeFile(path.join(b.artifacts,'metrics.json'),JSON.stringify(metrics,null,2));console.log(JSON.stringify(metrics));return metrics;
 });}
export async function capturePreviews(options={}){return withPage(options,async b=>{
 await b.send('Emulation.setDeviceMetricsOverride',{width:1440,height:810,deviceScaleFactor:1,mobile:false});
 for(const view of ['home','people','news','documents','it']){await b.navigate('/projects/dev-stories-intranet/demo.html?embed=1#'+view);await b.until(view==='home'?"document.querySelector('.ds-carousel')!==null":"document.querySelector('.public-results-layout')!==null");await b.evaluate("document.documentElement.style.scrollbarWidth='none'");await screenshot(b,view);}
 // Reuse the published app capture, excluding only its native host scrollbar.
 await b.send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await b.navigate('/projects/chiruflix/actual-app.jpg');await b.until('document.images.length===1&&document.images[0].complete');
 await fs.writeFile(path.join(b.artifacts,'chiruflix.png'),Buffer.from((await b.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,clip:{x:0,y:0,width:1264,height:720,scale:1}})).data,'base64'));
 });}

export async function validateLayout(options={}){return withPage(options,async b=>{
 const measurements=[];
 for(const width of [320,390,650,768,1024,1280,1440,1920]){
  await b.send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});await b.navigate('/');await b.until("document.querySelectorAll('.project-slide').length===6");await clean(b);
  await b.check('page reflow '+width,'document.documentElement.scrollWidth<=innerWidth');
  await b.check('original uncropped portrait '+width,"(()=>{const i=document.querySelector('.portrait-panel img');return Math.abs(i.clientWidth/i.clientHeight-i.naturalWidth/i.naturalHeight)<.01&&getComputedStyle(i).objectFit==='contain'})()");
  await b.check('no iframe previews '+width,"!document.querySelector('.project-visual iframe')");
  await b.check('equal slide heights '+width,"(()=>{const h=[...document.querySelectorAll('.project-slide')].map(x=>x.getBoundingClientRect().height);return Math.max(...h)-Math.min(...h)<1})()");
  await b.evaluate("document.getElementById('projects').scrollIntoView({block:'center',behavior:'instant'})");
  for(let i=0;i<6;i++){
   await b.evaluate(`document.getElementById('project-track').scrollTo({left:document.querySelector('.project-slide').getBoundingClientRect().width*${i},behavior:'instant'})`);await b.until(`document.getElementById('project-counter').textContent==='0${i+1} / 06'`);
   await b.until(`document.querySelectorAll('.project-visual img')[${i}].complete`);
   await b.check('complete slide '+(i+1)+' at '+width,`(()=>{const c=document.querySelectorAll('.project-slide')[${i}],r=c.getBoundingClientRect(),p=c.querySelector('.project-content'),pr=p.getBoundingClientRect(),img=c.querySelector('img');return img.naturalWidth>=1200&&getComputedStyle(img).objectFit==='contain'&&p.scrollWidth<=p.clientWidth+1&&pr.top>=r.top&&pr.bottom<=r.bottom&&[...p.querySelectorAll('a,button')].every(a=>{const b=a.getBoundingClientRect();return b.left>=r.left&&b.right<=r.right&&b.height>=39})})()`);
  }
  measurements.push(await b.evaluate("({width:innerWidth,heroHeight:document.querySelector('.intro-section').getBoundingClientRect().height,slideHeights:[...document.querySelectorAll('.project-slide')].map(x=>x.getBoundingClientRect().height)})"));
 }
 await b.send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await b.navigate('/');await b.until("document.querySelectorAll('.project-slide').length===6");
 await b.check('desktop one-line name',"(()=>{const h=document.querySelector('h1');return h.clientHeight<parseFloat(getComputedStyle(h).lineHeight)*1.2})()");
 await b.check('Expertise visible at desktop 100%',"document.querySelector('.expertise-section').getBoundingClientRect().top<innerHeight-100");
 await b.check('all six have project source and demo actions',"[...document.querySelectorAll('.project-links')].every(p=>p.querySelectorAll('a').length===3&&[...p.querySelectorAll('a')].every(a=>a.querySelector('svg')))");
 await b.evaluate("document.getElementById('project-track').focus();document.getElementById('project-track').dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}))");await b.until("document.getElementById('project-counter').textContent==='06 / 06'");b.results.push({name:'keyboard End navigation',passed:true});
 await b.evaluate("document.getElementById('project-track').dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}))");await b.until("document.getElementById('project-counter').textContent==='01 / 06'");
 await b.evaluate("document.getElementById('project-next').click()");await b.until("document.getElementById('project-counter').textContent==='02 / 06'");await b.evaluate("document.getElementById('project-prev').click()");await b.until("document.getElementById('project-counter').textContent==='01 / 06'");b.results.push({name:'arrows and keyboard Home navigation',passed:true});
 const actions=await b.evaluate("[...document.querySelectorAll('.project-links a')].map(a=>({href:a.getAttribute('href'),text:a.textContent})).concat([{href:document.querySelector('.hero-actions [download]').getAttribute('href')}])");
 for(const action of actions){const url=new URL(action.href,'http://127.0.0.1:'+b.port);if(url.origin!=='http://127.0.0.1:'+b.port)continue;const response=await fetch(url);if(!response.ok)throw Error('Broken action '+url.pathname);b.results.push({name:'working action '+url.pathname+url.hash,passed:true});}
 await b.send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:true});await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});await b.navigate('/');await b.until("document.querySelectorAll('.project-slide').length===6");await b.evaluate("document.getElementById('projects').scrollIntoView({block:'start',behavior:'instant'})");
 const point=await b.evaluate("(()=>{const r=document.querySelector('.project-visual').getBoundingClientRect();return{x:Math.min(innerWidth-25,r.right-20),y:Math.min(innerHeight-30,r.top+r.height/2)}})()");
 await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});for(let n=1;n<=12;n++){await b.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x-260*n/12,y:point.y}]});await sleep(25);}await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await b.until("document.getElementById('project-counter').textContent==='02 / 06'");b.results.push({name:'native touch swipe advances a project',passed:true});
 await b.send('Emulation.setTouchEmulationEnabled',{enabled:false});await b.send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await b.navigate('/');await b.until("document.querySelectorAll('.project-slide').length===6");
 const axe=await fs.readFile(require.resolve('axe-core/axe.min.js',{paths:[path.join(repo,'00-portfolio')]}),'utf8');await b.evaluate(axe);const audit=await b.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}).then(r=>({violations:r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),passes:r.passes.length}))");if(audit.violations.length)throw Error('Accessibility '+JSON.stringify(audit.violations));b.results.push({name:'axe WCAG A/AA homepage',passed:true});if(b.errors.length)throw Error('Browser exceptions '+JSON.stringify(b.errors));
 const result={checks:b.results,measurements,accessibility:audit,browserExceptions:b.errors,scope:'Local production portfolio; viewport tests are separate from native Edge zoom validation.'};await fs.writeFile(path.join(b.artifacts,'layout-results.json'),JSON.stringify(result,null,2));console.log('Passed '+b.results.length+' portfolio layout checks');return result;
 });}

if(typeof process==='object'&&process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))validateLayout().catch(error=>{console.error(error);process.exitCode=1;});
