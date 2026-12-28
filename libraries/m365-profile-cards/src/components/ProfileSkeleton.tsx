import * as React from 'react';
/** Same card/photo/summary classes and row dimensions as the live card. */
export const ProfileSkeleton:React.FC=()=> <article className="m365-profile-card m365-profile-skeleton" aria-hidden="true">
 <div className="m365-profile-photo-frame m365-profile-shimmer"/>
 <div className="m365-profile-summary">
  <h3 className="m365-profile-name"><span className="m365-profile-shimmer m365-profile-skeleton-name"/></h3>
  <p className="m365-profile-title"><span className="m365-profile-shimmer m365-profile-skeleton-title"/></p>
  <p className="m365-profile-line"><span className="m365-profile-shimmer m365-profile-skeleton-line"/></p>
  <p className="m365-profile-line"><span className="m365-profile-shimmer m365-profile-skeleton-line"/></p>
  <div className="m365-profile-card-presence"><span className="m365-profile-shimmer m365-profile-skeleton-presence"/></div>
 </div>
</article>;
