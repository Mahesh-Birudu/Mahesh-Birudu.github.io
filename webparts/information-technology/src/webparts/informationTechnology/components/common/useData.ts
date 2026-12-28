import * as React from 'react';
export function useData<T>(load:()=>Promise<T[]>,enabled=true,revision=0):{items:T[];loading:boolean;error?:string}{
 const [state,set]=React.useState<{items:T[];loading:boolean;error?:string}>({items:[],loading:enabled});
 React.useEffect(()=>{let live=true;if(!enabled){set({items:[],loading:false});return;}set({items:[],loading:true});load().then(items=>{if(live)set({items,loading:false});},e=>{if(live)set({items:[],loading:false,error:e instanceof Error?e.message:'Content unavailable.'});});return()=>{live=false;};},[load,enabled,revision]);return state;
}
