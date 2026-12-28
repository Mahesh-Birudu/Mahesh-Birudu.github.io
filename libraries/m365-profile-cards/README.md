> Current release: 1.7.1.0. See [verified release notes](../../docs/RELEASE-2026-12.md) for the full suite, performance/layout changes and local-versus-live validation limits.

# Microsoft 365 Profile Cards — React + PnPjs

Version 1.7.0. A registered PnP Modern Search custom element mounts React components. Microsoft Graph requests use PnPjs with the signed-in SPFx service scope; no tenant URL, credentials or app secret is embedded.

Release 1.6.3 adds source-site identity resolution, native Office preview recovery and a lazy, packaged PDF.js viewer. See [the technical and deployment guide](docs/DOCUMENT-PANEL-1.6.3.md). Deploy only m365-profile-cards.sppkg. Existing page settings and permissions remain unchanged. Graph preview is an optional injected provider and is not enabled or consented by this release.

Release 1.6.2 adds the selected document title to a compact branded header, transparent inline actions, label/value metadata rows and authenticated preview validation. See [the 1.6.2 upgrade and preview limitations](docs/DOCUMENT-PANEL-1.6.2.md). No page/template change is required.

Release 1.6.1 replaces the document title anchor with a semantic button and a scoped native activation listener. See [the library-only upgrade guide](docs/DOCUMENT-PANEL-1.6.1.md). Deploy only m365-profile-cards.sppkg; the existing page/template configuration remains valid.

The reusable Fluent UI DocumentDetailsPanel and existing m365-document-details adapter support authenticated previews, actions and configurable metadata. See [the 1.6.0 technical and deployment guide](docs/DOCUMENT-PANEL-1.6.0.md). Existing People Directory retains its dialog, data services and branding.

```text
src/
  components/
    ProfileCard.tsx             Card composition, loading/retry and slide-out state
    ProfileDetailsDialog.tsx    Accessible native dialog rendered by React
    PresenceBadge.tsx           Teams status presentation
    ProfilePhoto.tsx            Photo and initials fallback
    profileStyles.ts            Scoped component styles
  hooks/
    useProfile.ts               Profile/photo loading and object URL cleanup
    usePresence.ts              Presence refresh and timer cleanup
  services/ProfileService.ts   PnPjs Graph integration and memory cache
  models/Profile.ts            Interfaces, identity validation and presence mapping
  webComponents/
    ProfileCardWebComponent.ts  BaseWebComponent → React mount/unmount
  libraries/profileCards/
    ProfileCardsLibrary.ts     Named custom element registration
```

## Handlebars

Upload `templates/profile-cards.html` to Site Assets. Each search result uses:

```handlebars
<m365-profile-details
  data-user-id="{{item.AccountName}}"
  data-theme-variant="{{JSONstringify @root.theme}}">
</m365-profile-details>
```

React owns card, photo, presence and dialog markup. No `js-profile-*` placeholders or imperative field hydration remain. The template retains grid layout, empty state and PnP pagination. The previous `m365-profile-card` tag remains a compatibility alias, but its old child HTML is replaced by React. Do not expect arbitrary child Handlebars markup to control the React internals.

## Build and test

Compatibility target: PnP Modern Search 4.25.0, SPFx runtime/build rig 1.23.0, extensibility 2.2.0, Heft 1.3.3, PnPjs 4.22.0, Node 22.23.3, npm 10.9.9, TypeScript 5.8.3 and React 17.0.1. Use the exact React version required by SPFx. SPFx 1.23.2 is newer, but the current PnP Search release targets 1.23.0; do not silently change its runtime references. Node 24/26, TypeScript 7 and React 19 are not this SPFx target's supported stack.

```powershell
npm ci
npm run typecheck
npm test
npm run preview:build
npm run preview
npm run build
npm run package
```

Package: `sharepoint/solution/m365-profile-cards.sppkg` (solution version 1.5.1.0). See [setup](docs/SETUP.md), [presence](docs/TEAMS-PRESENCE.md), [architecture](docs/ARCHITECTURE.md) and [validation](VALIDATION.md).

The public browser demo uses these same React components with `MockProfileProvider`; it never authenticates against Microsoft 365. Its profiles and Teams states are synthetic. The video records the previous visual version; use the interactive React demo to review 1.5.1.

## Upgrade

Replace the package in the app catalog, update the installed site app if requested, keep the library GUID registered in PnP Search Results, and replace the external Handlebars template with this version. Existing Graph permission approvals must still be present. GitHub publication does not install the package or update Site Assets in a tenant.

## Downloads and demo

- [SPFx package 1.5.1.0](../../00-portfolio/libraries/m365-profile-cards/downloads/m365-profile-cards.sppkg)
- [Buildable source snapshot](../../00-portfolio/libraries/m365-profile-cards/downloads/source.zip)
- [Captioned visual walkthrough — 1.1.0](../../00-portfolio/libraries/m365-profile-cards/media/demo.mp4)
- Compiled demo is in [the portfolio showcase](../../00-portfolio/libraries/m365-profile-cards/); editable React preview source is in [preview](preview/); run the preview commands above for the interactive version.

This folder contains the SPFx project. Website pages, demo media and downloadable artifacts are under ../../00-portfolio/.


## Toolchain

Build and packaging use **Heft**, not Gulp. The rig is configured in `config/rig.json`; TypeScript extends the SPFx Heft rig. `npm test` runs the project’s Node-based React behavior tests through tsx. No global Gulp or Heft installation is required.

```powershell
nvm use 22.23.3
npm ci
npm run typecheck
npm test
npm run preview:build
npm run build
npm run package
```

Upgrade the installed PnP Modern Search package to 4.25.0 before deploying this 1.5.1 library into a tenant previously using 4.16.0. GUIDs and Graph scopes remain unchanged. This repository publication does not deploy into SharePoint.

Sources: [Microsoft SPFx compatibility](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/compatibility), [Heft migration](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/toolchain/migrate-gulptoolchain-hefttoolchain-manual), [PnP compatibility](https://microsoft-search.github.io/pnp-modern-search/extensibility/extensibility_compatibility_matrix/).

### Directory layout (1.5.0)
The results use responsive, photo-led cards. Selecting a photo or name opens a native accessible dialog styled as a full-height right-side panel. Escape, the close button, and the backdrop dismiss it; focus returns to the originating card. Profile data, photos and Teams presence still come from the existing Graph/PnP provider. Missing photos use initials.

The decorative SVG banner is bundled locally and uses #cb202d, #2d2d2d and #f4f4f2. Detail rows use Fluent UI icons. All layout selectors belong to this component; no SharePoint canvas selectors are changed. The Handlebars template continues to render `<m365-profile-details>` directly.
## Reusable document details

Release 1.5.3 adds the reusable `m365-document-details` custom element and exported React document slide-out. See [Document details](docs/DOCUMENT-DETAILS.md) for reuse, date rules, and the vertical results template. Existing People custom elements and identities are unchanged.

## Shared branded details panel (1.6.4)

`import { BrandedDetailsPanel } from 'm365-profile-cards/branded-details'` is the supported lightweight React entry point for other SPFx projects. Pass `title`, `onDismiss`, optional `isOpen`, `returnFocus`, `panelWidth`, `closeLabel`, `className` and children. It reuses the document panel banner, styling, focus management and dismissal. DocumentDetailsPanel retains its existing API and all document actions. `npm run build` emits declarations plus `shared/branded-details.js`; `npm run build:shared` regenerates that distribution alone. The JS externalizes React, ReactDOM, Fluent UI and the shared branding package. Consumers use the local npm package dependency and SPFx's shared React runtime, never source-file imports. IT's `prepare:shared` supports offline builds by staging only the public compiled distribution and declarations.


## Progressive employee directory (1.7.0)

Search Results now seeds the card's name, title, department, email and phone from its current page of results. The same card/grid CSS generates the PnP first-load skeleton and pre-library fallback markup. React no longer repeats the full stylesheet per employee or displays Loading profile text. Photos load independently, keep initials until decoding completes, and fade in without changing the 145px photo frame. Presence loads asynchronously; additional Graph fields are requested only when opening the existing branded profile panel. Legacy templates retain a basic-metadata shimmer fallback.

ProfileService uses the unchanged shared CacheService, scoped by AAD tenant ID (or tenant origin) and authenticated login. TTLs: metadata/details 5 minutes, photos and Entra-ID lookup 15 minutes, presence 30 seconds. Failed requests are evicted; missing photos remain initials and are not negatively cached. Pending requests deduplicate across provider instances. Graph HTTP concurrency is bounded to four; compatible ID lookups and presence operations coalesce into JSON batches of at most 20. Presence uses Entra GUIDs, never SharePoint UserProfile_GUID. A bounded retry respects Retry-After for throttled operations; individual failures do not block other cards. Deferred requests receive cancellation signals when a result leaves the page. Connected DOM moves preserve the custom element's React tree, avoiding flicker during column-controller placement.

Only m365-profile-cards.sppkg 1.7.0.0 and the existing employee Handlebars template need updating. Cache, brand, column controller, filters and verticals do not require redeployment. See docs/DIRECTORY-PERFORMANCE.md for measured local results and exact PowerShell commands. No live deployment was performed in this task.
