import { JSDOM } from 'jsdom';
export const documentDom = new JSDOM('<!doctype html><html><body></body></html>', {url:'https://example.test',pretendToBeVisual:true});
// React 17's browser scheduler otherwise captures Node's MessageChannel ports,
// keeping this jsdom test process alive after every component has unmounted.
Object.defineProperty(globalThis,'MessageChannel',{value:undefined,configurable:true,writable:true});
for (const name of ['window','document','HTMLElement','HTMLFormElement','Element','Document','DocumentFragment','CustomEvent','MutationObserver','customElements','self','HTMLDialogElement','Event','MouseEvent','navigator','Node','getComputedStyle','requestAnimationFrame','cancelAnimationFrame'])
 Object.defineProperty(globalThis,name,{value:(documentDom.window as unknown as Record<string,unknown>)[name],configurable:true,writable:true});
documentDom.window.matchMedia = (() => ({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}})) as unknown as typeof documentDom.window.matchMedia;
