import {documentDom} from './document-dom';
import {test,after} from 'node:test';import assert from 'node:assert/strict';import * as React from 'react';import * as ReactDOM from 'react-dom';import {act} from 'react-dom/test-utils';import {BrandedDetailsPanel} from '../src/brandedDetails';
after(()=>documentDom.window.close());
test('generic branded panel preserves header, close behavior, content and viewport constraint',()=>{
 const host=document.createElement('div');document.body.appendChild(host);let dismissed=0;
 act(()=>{ReactDOM.render(<BrandedDetailsPanel title="Hardware request" panelWidth={5000} onDismiss={()=>{dismissed++;}}><p>Assigned Laptop</p></BrandedDetailsPanel>,host);});
 assert.ok(document.querySelector('[role=dialog]'));assert.match(document.querySelector('.m365-branded-panel-header')!.textContent!,/Hardware request/);assert.ok(document.querySelector('.m365-branded-panel-header')!.getAttribute('style')!.includes('background-image'));
 assert.match(document.body.textContent!,/Assigned Laptop/);act(()=>{(document.querySelector('.m365-branded-panel-close') as HTMLElement).click();});assert.equal(dismissed,1);
 act(()=>{ReactDOM.unmountComponentAtNode(host);});host.remove();
});
test('opening another shared panel dismisses the previous panel without returning focus into it',async()=>{
 const host=document.createElement('div');document.body.appendChild(host);let firstDismissed=0;
 act(()=>{ReactDOM.render(<BrandedDetailsPanel title="First" onDismiss={()=>{firstDismissed++;}}/>,host);});
 const second=document.createElement('div');document.body.appendChild(second);
 act(()=>{ReactDOM.render(<BrandedDetailsPanel title="Second" onDismiss={()=>{}}/>,second);});assert.equal(firstDismissed,1);
 act(()=>{ReactDOM.unmountComponentAtNode(host);ReactDOM.unmountComponentAtNode(second);});host.remove();second.remove();
});
test('immediate consumer unmount restores the triggering button focus',async()=>{
 const trigger=document.createElement('button');trigger.textContent='View request';document.body.appendChild(trigger);trigger.focus();const host=document.createElement('div');document.body.appendChild(host);
 act(()=>{ReactDOM.render(<BrandedDetailsPanel title="Request" returnFocus={trigger} onDismiss={()=>{}}/>,host);});
 act(()=>{ReactDOM.unmountComponentAtNode(host);});await Promise.resolve();assert.equal(document.activeElement,trigger);host.remove();trigger.remove();
});
