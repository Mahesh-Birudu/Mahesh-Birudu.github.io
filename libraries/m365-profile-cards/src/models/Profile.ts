export interface Profile {
  id: string;
  displayName: string;
  userPrincipalName?: string;
  mail?: string;
  jobTitle?: string;
  department?: string;
  companyName?: string;
  businessPhones?: string[];
  mobilePhone?: string;
  officeLocation?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  streetAddress?: string;
}
export interface ProfileProvider {
  getProfileDetails?(identity:string,signal?:AbortSignal):Promise<Profile>;
  getPresence?(userId: string,signal?:AbortSignal): Promise<Presence>;
  getProfile(identity: string,signal?:AbortSignal): Promise<Profile>;
  getPhoto(identity: string,signal?:AbortSignal): Promise<Blob | undefined>;
}
export interface Presence { availability?: string; activity?: string; }
export function presenceDisplay(presence?: Presence): { state: string; label: string } {
  const states: Record<string, { state: string; label: string }> = {
    Available: { state: 'available', label: 'Available (online)' },
    AvailableIdle: { state: 'away', label: 'Available, idle' },
    Busy: { state: 'busy', label: 'Busy' }, BusyIdle: { state: 'busy', label: 'Busy, idle' },
    DoNotDisturb: { state: 'dnd', label: 'Do not disturb' },
    Away: { state: 'away', label: 'Away' }, BeRightBack: { state: 'away', label: 'Be right back' },
    Offline: { state: 'offline', label: 'Offline / appear offline' }
  };
  const base = states[presence?.availability || ''];
  if (!base) return { state: 'unknown', label: 'Presence unavailable' };
  const activities: Record<string, string> = { InACall: 'In a call', InAMeeting: 'In a meeting', Presenting: 'Presenting', Focusing: 'Focusing', OutOfOffice: 'Out of office' };
  return { state: base.state, label: activities[presence?.activity || ''] || base.label };
}
export class ProfileError extends Error {
  public constructor(public readonly status: number) {
    super(status === 403 || status === 401 ? 'Profile access is unavailable. Ask your administrator to check Microsoft Graph permissions.' : status === 404 ? 'This person could not be found in the directory.' : status === 429 ? 'The directory is busy. Try again shortly.' : 'The profile could not be loaded. Try again.');
    this.name = 'ProfileError';
  }
}
/** Accept an Entra object ID, UPN, or SharePoint membership claim. Never use display name as identity. */
export function normalizeIdentity(value: string): string {
  const identity = (value || '').trim().split('|').pop()!.trim();
  if (!identity || identity.length > 320 || /[\s/\\?\u0000-\u001f]/.test(identity)) throw new Error('A valid user ID or user principal name is required.');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identity) && !/^[^@]+@[^@]+\.[^@]+$/.test(identity)) throw new Error('Use a user principal name or Entra object ID.');
  return identity;
}


/** Only known search fields are mapped; OData metadata and SharePoint profile GUIDs are never Graph IDs. */
export function profileFromSearch(row:Record<string,unknown>,identity:string):Profile|undefined {
 const text=(...keys:string[]):string|undefined=>{for(const key of keys){const value=row[key];if(typeof value==='string'&&value.trim())return value.trim();}return undefined;};
 let id:string;try{id=normalizeIdentity(identity||text('AccountName','UserPrincipalName','WorkEmail')||'');}catch{return undefined;}
 const displayName=text('PreferredName','DisplayName','Title');if(!displayName)return undefined;
 const phone=text('WorkPhone','BusinessPhone');
 return{id,displayName,userPrincipalName:text('UserPrincipalName')||id,mail:text('WorkEmail','Email'),jobTitle:text('JobTitle'),department:text('Department'),companyName:text('Company','CompanyName'),businessPhones:phone?[phone]:undefined,mobilePhone:text('MobilePhone'),officeLocation:text('OfficeNumber','OfficeLocation')};
}
export function searchPhotoUrl(row:Record<string,unknown>):string|undefined {
 const value=row.PictureURL;if(typeof value!=='string'||!value)return undefined;
 try{const url=new URL(value,typeof location==='undefined'?'https://invalid.local':location.href);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password?url.href:undefined;}catch{return undefined;}
}
