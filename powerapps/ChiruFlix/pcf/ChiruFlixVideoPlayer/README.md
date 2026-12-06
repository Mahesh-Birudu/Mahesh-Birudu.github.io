# ChiruFlixVideoPlayer PCF

## Inputs

- `VideoUrl`: bind to the existing SharePoint `YouTubeURL` value.
- `ThumbnailUrl`: bind to the existing SharePoint `ThumbnailURL` value.
- `IsActive`: set true only while the featured hero is active. Setting it false stops and unloads the hosted player frame.

## Outputs

- `IsPlaying`, `IsMuted`, `PlayerState`, `PlayerError`, and `IsReady` report status received from the hosted player.

## Playback behavior

- Uses the separately hosted player at `https://mahesh-birudu.github.io/projects/chiruflix-player/`. The YouTube API script is not loaded by the PCF document.
- Requests user consent before the hosted page initializes YouTube API Services. Consent lasts for the browser tab session when storage is available.
- After consent and player readiness, mutes first and attempts playback after three seconds. Autoplay may still be blocked by the browser or Canvas host.
- Counts the 20-second limit only during YouTube's confirmed `PLAYING` state; `PAUSED` and `BUFFERING` suspend the active-playback timer.
- Keeps the thumbnail visible until a `PLAYING` status arrives and restores it when playback ends, fails, is stopped, or is blocked.
- Provides a PCF mute/unmute button after playback begins. The hosted page uses YouTube's standard controls and reports readiness, state, mute, autoplay-blocked, and player-error events.
- Keeps the hosted iframe stable while the PCF inputs remain unchanged. The control's existing `updateView` comparison prevents repeat React renders for unchanged values; the player no longer resizes/recreates a YouTube player on container scroll.

## Important limitations

- The hosted player and its privacy and terms notices are deployed at `https://mahesh-birudu.github.io/projects/chiruflix-player/`.
- The hosted page validates exact parent origins for `make.powerapps.com`, `apps.powerapps.com`, and the local test server. Confirm the actual Power Apps Studio/runtime origin before deployment; unknown or opaque sandbox origins fail closed.
- The browser's nested iframe permissions policy, Canvas host CSP/sandbox, autoplay policy, YouTube video embedding settings, and referrer handling can still block playback. The iframe requests autoplay permission at both levels but cannot override an ancestor restriction.
- YouTube requires an embedded player viewport of at least 200×200 pixels. Smaller responsive layouts report an error and retain the thumbnail.
- A 20-second active-state timer excludes reported pause/buffering states. Browser timer throttling or a player that reports `PLAYING` while stalled can cause timing variance; Studio preview remains the required runtime test.
- The YouTube iframe's actual crop/letterboxing is controlled by YouTube. The hosted page cannot guarantee edge-to-edge cropping without potentially clipping player elements.
- A local PCF build does not prove playback, Canvas permissions, or scrolling stability in Studio. The live Canvas app has not been modified.
- Microsoft licensing for a PCF that connects to external services remains an environment/user entitlement consideration. Confirm it before deployment.

## Local build

With the existing dependencies, run these from their respective directories:

```powershell
# powerapps\ChiruFlix\pcf\ChiruFlixVideoPlayer
npm run test:youtube-url
npm run build

# 00-portfolio
npm run build
npm run check
npm test
```

Solution packaging/import, hosted deployment, Canvas integration, publish, and Studio runtime verification require separate approval.

## References

- [Microsoft PCF iframe sample](https://learn.microsoft.com/en-us/power-apps/developer/component-framework/sample-controls/iframe-control)
- [Microsoft external-service usage](https://learn.microsoft.com/en-us/power-apps/developer/component-framework/manifest-schema-reference/uses-feature)
- [Microsoft PCF licensing guidance](https://learn.microsoft.com/en-us/power-apps/developer/component-framework/overview#power-apps-component-framework-licensing)
- [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference)
- [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies)
- [YouTube API client identity and Referer requirements](https://developers.google.com/youtube/terms/required-minimum-functionality#embedded-player-api-client-identity)
- [YouTube embedded player parameters](https://developers.google.com/youtube/player_parameters)
- [Chrome autoplay policy](https://developer.chrome.com/blog/autoplay/)
