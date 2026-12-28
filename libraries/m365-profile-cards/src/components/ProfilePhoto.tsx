import * as React from 'react';
export const ProfilePhoto:React.FC<{name:string;url?:string}>=({name,url})=>{
 const [state,setState]=React.useState<{url?:string;loaded:boolean;failed:boolean}>({loaded:false,failed:false});
 const loaded=state.url===url&&state.loaded,failed=state.url===url&&state.failed;
 const initials=name.split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase();
 return <div className="m365-profile-photo-frame">
  <span className="m365-profile-initials" aria-hidden="true" style={{visibility:loaded&&!failed?'hidden':undefined}}>{initials}</span>
  {url&&!failed&&<img className="m365-profile-photo" src={url} alt="" style={{opacity:loaded?1:0}} onLoad={()=>setState({url,loaded:true,failed:false})} onError={()=>setState({url,loaded:false,failed:true})}/>}
 </div>;
};
