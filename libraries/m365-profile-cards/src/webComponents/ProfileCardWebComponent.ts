import * as React from 'react';import * as ReactDOM from 'react-dom';
import {BaseWebComponent} from '@pnp/modern-search-extensibility';import {ServiceScope} from '@microsoft/sp-core-library';
import {ProfileService} from '../services/ProfileService';import {ProfileCard,ProfileCardProps} from '../components/ProfileCard';
import {ProfileProvider,profileFromSearch,searchPhotoUrl} from '../models/Profile';import {ProfileSkeleton} from '../components/ProfileSkeleton';import {profileStyles} from '../components/profileStyles';
const providers=new WeakMap<ServiceScope,ProfileProvider>();
function providerFor(scope:ServiceScope):ProfileProvider {
 let provider=providers.get(scope);if(provider)return provider;
 const ready=new Promise<ProfileService>((resolve,reject)=>scope.whenFinished(()=>{try{resolve(new ProfileService(scope));}catch(error){reject(error);}}));
 const current=<T,>(signal:AbortSignal|undefined,load:(service:ProfileService)=>Promise<T>):Promise<T>=>ready.then(service=>{if(signal?.aborted)throw new DOMException('Card is no longer displayed','AbortError');return load(service);});
 provider={getProfile:(id,signal)=>current(signal,service=>service.getProfile(id)),getPhoto:(id,signal)=>current(signal,service=>service.getPhoto(id)),getPresence:(id,signal)=>current(signal,service=>service.getPresence(id)),getProfileDetails:(id,signal)=>current(signal,service=>service.getProfileDetails(id))};
 providers.set(scope,provider);return provider;
}
/** Search metadata paints immediately, even while the service scope/authentication is initializing. */
export class ProfileCardWebComponent extends BaseWebComponent {
 private generation=0;
 public static get observedAttributes():string[]{return ['data-user-id','data-theme-variant','data-profile'];}
 public connectedCallback():void{this.generation++;this.mount();}
 public attributeChangedCallback(_name:string,oldValue:string,newValue:string):void{if(this.isConnected&&oldValue!==newValue)this.mount();}
 private mount():void{
  const scope=this._serviceScope as ServiceScope;
  if(!scope){if(!this.childElementCount)ReactDOM.render(React.createElement('div',{className:'m365-directory-brand'},React.createElement('style',null,profileStyles),React.createElement(ProfileSkeleton)),this);return;}
  const attributes=this.resolveAttributes() as Partial<ProfileCardProps>;const identity=String(attributes.userId||this.getAttribute('data-user-id')||'');
  let row:Record<string,unknown>={};try{const value=JSON.parse(this.getAttribute('data-profile')||'{}');if(value&&typeof value==='object'&&!Array.isArray(value))row=value;}catch{/* Legacy or incomplete attributes retain the metadata fallback. */}
  ReactDOM.render(React.createElement(ProfileCard,{userId:identity,initialProfile:profileFromSearch(row,identity),initialPhotoUrl:searchPhotoUrl(row),themeVariant:attributes.themeVariant,provider:providerFor(scope),key:identity}),this);
 }
 public disconnectedCallback():void{const generation=++this.generation;Promise.resolve().then(()=>{if(!this.isConnected&&generation===this.generation)ReactDOM.unmountComponentAtNode(this);});}
}
export class LegacyProfileCardWebComponent extends ProfileCardWebComponent {}
