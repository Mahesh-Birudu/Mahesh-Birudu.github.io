/** Worker errors do not reject PDF.js promises when an external port is used. */
export function createPdfWorker(url:string,onError?:(code:string)=>void):{port:Worker;ready:Promise<void>;dispose:()=>void} {
 const target=new URL(url,window.location.href);
 const wrapper=target.origin===window.location.origin?undefined:URL.createObjectURL(new Blob(['import '+JSON.stringify(target.href)+';'],{type:'text/javascript'}));
 let port:Worker;
 try{port=new Worker(wrapper||target.href,{type:'module',name:'DevStories-PDF'});}catch(error){if(wrapper)URL.revokeObjectURL(wrapper);throw error;}
 let disposed=false,settled=false,failed=false,resolve!:()=>void,reject!:(error:Error)=>void;
 const ready=new Promise<void>((yes,no)=>{resolve=yes;reject=no;});
 // A rejection after disposal must never become an unhandled rejection.
 void ready.catch(()=>undefined);
 const fail=():void=>{if(disposed||failed)return;failed=true;window.clearTimeout(timer);if(!settled){settled=true;reject(new Error('pdf-worker-unavailable'));}onError?.('pdf-worker-unavailable');};
 const message=(event:MessageEvent):void=>{if(event.data?.action==='ready'&&!settled){settled=true;window.clearTimeout(timer);resolve();}};
 port.addEventListener('message',message);port.addEventListener('error',fail);port.addEventListener('messageerror',fail);
 const timer=window.setTimeout(fail,10000);
 return {port,ready,dispose:()=>{if(disposed)return;disposed=true;window.clearTimeout(timer);port.removeEventListener('message',message);port.removeEventListener('error',fail);port.removeEventListener('messageerror',fail);port.terminate();if(wrapper)URL.revokeObjectURL(wrapper);if(!settled){settled=true;reject(new Error('cancelled'));}}};
}
