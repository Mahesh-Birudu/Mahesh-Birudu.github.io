import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateCopilotConfig} from '../src/modules/copilot/config';
const site='https://devstories.sharepoint.com/sites/metrics';

test('agent links reject executable URLs, other tenants, lookalike domains and credentials',()=>{
  for(const agentUrl of ['javascript:alert(1)','http://devstories.sharepoint.com/agent','https://evil.sharepoint.com/agent','https://m365copilot.com.evil.example/agent','https://user:pass@m365copilot.com/agent','https://m365copilot.com/agent?token=secret','https://m365copilot.com/agent?api_key=secret']){
    assert.throws(()=>validateCopilotConfig({agentUrl},site));
  }
  assert.equal(validateCopilotConfig({agentUrl:site+'/SiteAssets/DevStories.agent'},site).agentUrl,site+'/SiteAssets/DevStories.agent');
  assert.equal(validateCopilotConfig({agentUrl:'https://m365.cloud.microsoft/chat/?agentId=example'},site).agentUrl,'https://m365.cloud.microsoft/chat/?agentId=example');
  assert.equal(validateCopilotConfig({agentUrl:''},site).agentUrl,'');
});

test('launcher provides in-panel chat without a redirect and restores keyboard focus',async()=>{
  const {JSDOM}=await import('jsdom');const React=await import('react');const ReactDOM=await import('react-dom');const {act,Simulate}=await import('react-dom/test-utils');const {CopilotLauncher}=await import('../src/modules/copilot/CopilotLauncher');
  const dom=new JSDOM('<!doctype html><body><main></main></body>',{pretendToBeVisual:true});
  for(const name of ['window','document','HTMLElement','Element','Node','Event','MouseEvent'])Object.defineProperty(globalThis,name,{value:(dom.window as unknown as Record<string,unknown>)[name],writable:true,configurable:true});
  Object.assign(dom.window.HTMLDialogElement.prototype,{showModal(){this.setAttribute('open','');this.focus();},close(){this.removeAttribute('open');}});
  const container=dom.window.document.querySelector('main')!;
  act(()=>{ReactDOM.render(React.createElement(CopilotLauncher,{config:{agentUrl:''},siteUrl:site}),container);});
  const trigger=container.querySelector('button')!;
  act(()=>{Simulate.click(trigger);});
  assert.match(dom.window.document.body.textContent||'',/Authenticated chat is not configured/);
  assert.doesNotMatch(container.textContent||'',/Configure agent/);
  const panel=dom.window.document.querySelector('dialog')!;
  assert.equal(dom.window.document.activeElement,panel);
  act(()=>{Simulate.keyDown(panel,{key:'Escape'});});
  assert.equal(dom.window.document.querySelector('dialog'),null);
  assert.equal(dom.window.document.activeElement,trigger);
  act(()=>{ReactDOM.render(React.createElement(CopilotLauncher,{config:{agentUrl:'https://m365copilot.com/agent'},siteUrl:site}),container);Simulate.click(trigger);});
  assert.equal(container.querySelector('a'),null);assert.ok(dom.window.document.querySelector('textarea'));
  act(()=>{ReactDOM.unmountComponentAtNode(container);});dom.window.close();
});

test('chat sends only on user action, displays real replies and shows failures without inventing answers',async()=>{
  const {JSDOM}=await import('jsdom');const React=await import('react');const ReactDOM=await import('react-dom');const {act,Simulate}=await import('react-dom/test-utils');const {ChatPanel}=await import('../src/modules/copilot/ChatPanel');
  const dom=new JSDOM('<!doctype html><body><main></main></body>',{pretendToBeVisual:true});
  for(const name of ['window','document','HTMLElement','Element','Node','Event','MouseEvent'])Object.defineProperty(globalThis,name,{value:(dom.window as unknown as Record<string,unknown>)[name],writable:true,configurable:true});
  const container=dom.window.document.querySelector('main')!;const calls:string[]=[];
  const session={reset:()=>{},send:async(question:string,receive:(reply:{id:string;text:string})=>void)=>{calls.push(question);if(question==='Restricted')throw new Error('Access requires administrator approval.');receive({id:'reply-1',text:'Read the [policy](https://devstories.sharepoint.com/policy). <script>alert(1)</script>'});}};
  act(()=>{ReactDOM.render(React.createElement(ChatPanel,{createSession:()=>session}),container);});
  assert.equal(calls.length,0);
  const input=container.querySelector('textarea')!;
  act(()=>{Simulate.change(input,{target:{value:'Leave policy'}} as unknown as Parameters<typeof Simulate.change>[1]);});
  await act(async()=>{Simulate.submit(container.querySelector('form')!);});
  assert.deepEqual(calls,['Leave policy']);assert.match(container.textContent||'',/Read the/);assert.equal(container.querySelectorAll('script').length,0);
  const source=container.querySelector('a')!;assert.equal(source.href,'https://devstories.sharepoint.com/policy');assert.equal(source.rel,'noopener noreferrer');
  act(()=>{Simulate.click(Array.from(container.querySelectorAll('button')).find(button=>button.textContent?.endsWith('New chat'))!);Simulate.change(input,{target:{value:'Restricted'}} as unknown as Parameters<typeof Simulate.change>[1]);});
  await act(async()=>{Simulate.submit(container.querySelector('form')!);});
  assert.match(container.querySelector('[role=alert]')?.textContent||'',/administrator approval/);assert.equal(container.querySelector('.ds-chat-message-assistant'),null);
  act(()=>{ReactDOM.unmountComponentAtNode(container);});dom.window.close();
});
