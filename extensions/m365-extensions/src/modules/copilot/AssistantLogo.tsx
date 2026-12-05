import * as React from 'react';

/** A compact four-point sparkle in the Dev Stories brand palette. */
export const AssistantLogo: React.FC<{idPrefix: string}> = ({idPrefix}) => {
  const gradient = 'ds-sparkle-' + idPrefix;
  return <svg className="ds-assistant-logo" viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
    <defs><linearGradient id={gradient} x1="11" y1="9" x2="55" y2="57" gradientUnits="userSpaceOnUse"><stop stopColor="#5265ed"/><stop offset=".36" stopColor="#a245df"/><stop offset=".7" stopColor="#ef528c"/><stop offset="1" stopColor="#ff986b"/></linearGradient></defs>
    <path d="M32 3C29 21 21 29 3 32c18 3 26 11 29 29 3-18 11-26 29-29C43 29 35 21 32 3Z" fill={'url(#' + gradient + ')'}/>
    <path d="M32 4C29 21 21 29 4 32" stroke="white" strokeOpacity=".35" strokeWidth=".8" strokeLinecap="round"/>
  </svg>;
};
