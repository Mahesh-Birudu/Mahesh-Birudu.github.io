import {graphfi,SPFx} from '@pnp/graph';
import '@pnp/graph/users';import '@pnp/graph/photos';import '@pnp/graph/cloud-communications';import '@pnp/graph/batching';
import {AadTokenProviderFactory} from '@microsoft/sp-http';
import {ServiceScope} from '@microsoft/sp-core-library';
import {PageContext} from '@microsoft/sp-page-context';
import {Profile,Presence,ProfileError} from '../models/Profile';
import {DirectoryData,DirectoryTransport} from './DirectoryData';

/** SPFx authentication adapter. Profile data, TTLs and concurrency are owned by DirectoryData. */
export class ProfileService extends DirectoryData {
 public constructor(scope:ServiceScope){
  const context=scope.consume(PageContext.serviceKey);
  const tenant=context.aadInfo?.tenantId?.toString()||new URL(context.web.absoluteUrl).origin;
  const user=context.user.loginName.toLowerCase();if(!user)throw new Error('An authenticated user is required for directory caching.');
  const graph=graphfi().using(SPFx({aadTokenProviderFactory:scope.consume(AadTokenProviderFactory.serviceKey)}));
  const basic=['id','displayName','userPrincipalName','mail','jobTitle','department','businessPhones','mobilePhone'];
  const transport:DirectoryTransport={
   summary:identity=>graph.users.getById(encodeURIComponent(identity)).select(...basic)<Profile>(),
   details:identity=>graph.users.getById(encodeURIComponent(identity)).select(...basic,'companyName','officeLocation','city','state','country','postalCode','streetAddress')<Profile>(),
   photo:identity=>graph.users.getById(encodeURIComponent(identity)).photos.getBySize('240x240').getBlob(),
   identities:async identities=>{
    const [batch,execute]=graph.batched({maxRequests:20});
    const requests=identities.map(identity=>batch.users.getById(encodeURIComponent(identity)).select('id')<{id:string}>().then(user=>{if(!/^[0-9a-f-]{36}$/i.test(user.id||''))throw new ProfileError(404);return user.id;}));
    const settled=Promise.allSettled(requests);await execute();return settled;
   },
   presence:async identities=>{
    const [batch,execute]=graph.batched({maxRequests:20});
    const requests=identities.map(identity=>batch.users.getById(encodeURIComponent(identity)).presence<Presence>());
    // Attach rejection handlers before execute: partial failures must not become unhandled rejections.
    const settled=Promise.allSettled(requests);await execute();return settled;
   }
  };
  super(transport,tenant+'|'+user);
 }
}
