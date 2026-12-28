import * as React from 'react';
import {Profile,ProfileProvider,normalizeIdentity} from '../models/Profile';
export function useProfile(identity:string,provider:ProfileProvider,initialProfile?:Profile,initialPhotoUrl?:string){
 const [profile,setProfile]=React.useState<Profile|undefined>(initialProfile);
 const [photoUrl,setPhotoUrl]=React.useState<string|undefined>(initialPhotoUrl);
 const [loading,setLoading]=React.useState(!initialProfile);const [error,setError]=React.useState<string>();const [revision,setRevision]=React.useState(0);
 const seed=JSON.stringify(initialProfile);
 React.useEffect(()=>{
  let active=true,objectUrl:string|undefined;const abort=new AbortController();
  setProfile(initialProfile);setPhotoUrl(initialPhotoUrl);setError(undefined);setLoading(!initialProfile);
  let key:string;try{key=normalizeIdentity(identity);}catch(failure){setLoading(false);setError((failure as Error).message);return;}
  // Metadata fallback is only for legacy templates. Search-seeded cards are usable synchronously.
  if(!initialProfile)void provider.getProfile(key,abort.signal).then(value=>{if(active){setProfile(value);setLoading(false);}},failure=>{if(active){setLoading(false);setError(failure instanceof Error?failure.message:'The profile could not be loaded.');}});
  // Photo loading is independent of metadata/presence and has its own cache/concurrency path.
  if(!initialPhotoUrl)void provider.getPhoto(key,abort.signal).then(photo=>{if(active&&photo?.type.startsWith('image/')){objectUrl=URL.createObjectURL(photo);setPhotoUrl(objectUrl);}},()=>{/* Initials remain usable. */});
  return()=>{active=false;abort.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[identity,provider,revision,seed,initialPhotoUrl]);
 return{profile:initialProfile||profile,photoUrl,loading:initialProfile?false:loading,error,retry:()=>setRevision(value=>value+1)};
}
