> Current release: 1.1.0.2. See [verified release notes](../../docs/RELEASE-2026-12.md) for the full suite, performance/layout changes and local-versus-live validation limits.

# Information Technology 1.1.0.2

One SPFx 1.23 solution with two web parts: Information Technology (services, personal requests, workspace/assets/history and service health), and IT Announcements (latest-five carousel). The original main web part GUID and solution ID are preserved; no deployment is performed by the build.

## Shared branded panel

```tsx
import { BrandedDetailsPanel } from 'm365-profile-cards/branded-details';
```

The `file:../../libraries/m365-profile-cards` dependency exposes a supported package subpath, TypeScript declarations and a lightweight compiled CommonJS distribution. `npm run build` in that library emits the SPFx library, declarations and the generic panel distribution. `prepare:shared` stages only the public built JS, declarations and manifest for offline builds with existing dependencies; it copies no library source, React or Fluent UI. Normal local-package links use the producer directly. React/ReactDOM are SPFx externals, and the panel distribution externalizes React, Fluent UI and the existing branding package. Existing document preview code is not included in the IT panel entry point.

Build order (existing installed dependencies):

```powershell
Set-Location 'C:\Users\mahit\Github Backup\Mahesh-Birudu.github.io\libraries\m365-cache-service'
npm test
Set-Location '..\m365-profile-cards'
npm run typecheck
npm test
npm run build
npm run package
Set-Location '..\..\webparts\information-technology'
npm run typecheck
npm test
npm run build
npm run package
npm run preview:build
```

The generic panel shares the existing document banner, tokens, close control, viewport width limit, focus trap, dismissal and trigger-focus restoration. Its active-panel registry also works across bundles. Request, asset/history, announcement and service details use it. Explicit business-field mappings exclude OData/internal metadata. DocumentActions, previews, favourites, downloads and metadata remain inside DocumentDetailsPanel, which now wraps this shell.

## Cache and data retrieval

DataClient imports `CacheService` directly from the unchanged `@mahesh/m365-cache-service`; the local re-export was removed. Both web parts use `devstories.it.v2|<tenant-origin>|<login>` scopes. Keys contain category, full source endpoint (site, list and query) and user. Source-web user IDs remain resolved with PnP JS; requests retain server-side RequestedById filtering and pagination.

| Category | Default TTL |
| --- | ---: |
| IT requests | 120 seconds |
| Latest announcements | 300 seconds |
| Service health | 120 seconds |
| Term Store | 1800 seconds |
| Choice fields | 1800 seconds |

Requests, workspace counts, assigned assets and history share one retrieved request dataset. Carousel queries use `$orderby=Created desc,Id desc&$top=5`, fetch one response and never follow nextLink. Health queries fetch the full paginated dataset, independent of carousel display limits. Refresh invalidates only the selected category/source/list prefix; it leaves requests, taxonomy and choices intact. Missing or contradictory unresolved incident health yields Unknown rather than Operational. Expected completion dates never automatically resolve an incident.

## Taxonomy and carousel

Help Services defaults to Channel term group / IT term set root terms. Group/set IDs or names and optional parent are configurable. Titles, descriptions, image URLs, destinations and new-tab settings come from term data/custom properties. Recognized property names ignore case, spaces, hyphens and underscores: Title, Description, ImageUrl/Image/ThumbnailUrl, DestinationUrl/Url/LinkUrl, OpenInNewTab/NewTab/Target, IconName/Icon. Missing or failed images use Fluent icons; absent destinations stay unlinked. For existing saved pages using the old Channel-set / IT-parent configuration, select the IT set and clear the parent if required; no saved page is edited automatically.

The independent carousel displays one landscape slide with activity type, title, short description, status and affected regions. It supports previous/next buttons, clickable dots, Left/Right/Home/End keys and live slide announcements. It has loading, empty, error and missing-image states and opens the shared branded details panel. No carousel dependencies or autoplay were introduced.

## Packages and scope

- `sharepoint/solution/information-technology.sppkg`: 1.1.0.2, both IT web parts.
- `../../libraries/m365-profile-cards/sharepoint/solution/m365-profile-cards.sppkg`: 1.6.4.0, existing SPFx/PnP library with backward-compatible panel extraction.

No deployment script was executed, no SharePoint data/schema/page was changed, and unrelated pre-existing repository changes were retained. Authentication and live SharePoint behavior were not tested in this enhancement task. Existing search/Site Assets work is unchanged. The old deployment helper is not upgraded or run here; adding the separate carousel to a live page requires a later authorized page configuration.


## UI revision 1.1.0.1

Workspace and Service Health now stack at full width. All section wrappers are transparent and borderless with consistent 24px vertical spacing. Help Services adopts the homepage Carousel Quick Access view-mode tiles, with dynamic images/icons and accessible unavailable links; no editing UI is imported. The carousel header keeps title/Refresh only and ignores legacy View all values. Data services and shared libraries are unchanged. The npm project version is 1.1.1 (three-part SemVer); the SPFx solution/package version is 1.1.0.1.


## UI revision 1.1.0.2

The four main IT sections opt into Section's reusable content-only border wrapper. It matches the announcement card's 1px shared border color and shared radius, with 20px internal padding (16px on mobile). Headings, View all and Refresh remain outside; the existing 18px heading gap and 24px section spacing are retained. The announcements carousel and its single card border are unchanged. npm version: 1.1.2; SPFx solution: 1.1.0.2.
