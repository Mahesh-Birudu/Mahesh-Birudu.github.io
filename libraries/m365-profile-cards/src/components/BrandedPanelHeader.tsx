import * as React from 'react';
import { ProfileIcon } from './ProfileIcon';
import { profileBanner } from './profileBanner';

/** Shared DevStories artwork and close control; People can supply its existing avatar slot. */
export const BrandedPanelHeader: React.FC<{
  title: string; closeLabel: string; onDismiss: () => void; autoFocus?: boolean;
}> = ({ title, closeLabel, onDismiss, autoFocus = true, children }) => <header
  className="m365-profile-panel-banner m365-branded-panel-header" style={{ backgroundImage: 'url("' + profileBanner + '")' }}>
  <span className="m365-profile-panel-eyebrow">{title}</span>
  <button className="m365-profile-close m365-branded-panel-close" type="button" autoFocus={autoFocus}
    aria-label={closeLabel} onClick={onDismiss}><ProfileIcon name="ChromeClose"/></button>
  {children}
</header>;
