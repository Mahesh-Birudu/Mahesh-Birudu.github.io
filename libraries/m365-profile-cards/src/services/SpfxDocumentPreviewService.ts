import {CacheService} from '@mahesh/m365-cache-service';
import {PageContext} from '@microsoft/sp-page-context';
import { ServiceScope } from '@microsoft/sp-core-library';
import { SPHttpClient } from '@microsoft/sp-http';
import { DocumentPreviewService } from './DocumentPreviewService';
const services=new WeakMap<ServiceScope,DocumentPreviewService>();
export function spfxDocumentPreviewService(scope:ServiceScope):DocumentPreviewService {
  let service=services.get(scope);if(service)return service;
  const client=scope.consume(SPHttpClient.serviceKey);
  const page=scope.consume(PageContext.serviceKey),user=page.user.loginName;
  const cache=user?new CacheService('document-preview.v1|'+(page.aadInfo?.tenantId?.toString()||page.site.absoluteUrl)+'|'+user.toLowerCase(),100):undefined;
  service=new DocumentPreviewService(async(url,init)=>{
    // SPHttpClient supplies authenticated SharePoint requests and cross-web
    // request digests for the read-only GetWOPIFrameUrl POST method.
    return await client.fetch(url,SPHttpClient.configurations.v1,{...init,headers:init.headers as Record<string,string>}) as unknown as Response;
  },undefined,cache);
  services.set(scope,service);return service;
}
