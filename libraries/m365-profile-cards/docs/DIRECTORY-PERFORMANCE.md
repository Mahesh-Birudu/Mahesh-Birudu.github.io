# Employee Directory — progressive loading (1.7.0)

## Root cause and scope

The previous Handlebars template passed only AccountName. Every card waited for a full Graph user projection before showing its name; photo and presence calls followed that profile response. ProfileService maintained separate local promise maps, presence had no shared TTL, and every React card inserted the full stylesheet. The initial PnP placeholder was a text line rather than card-sized content. These dependencies caused blank/undersized result areas, visible Loading profile text, duplicate work and abrupt transitions.

Only **m365-profile-cards.sppkg 1.7.0.0** and the **existing employee Site Assets Handlebars template** require updating. The cache library, branding library, filters, verticals and recently fixed column controller remain unchanged and need no redeployment. No new page, web part or project was created. Nothing was deployed by this task.

The updated current-page Search rows immediately provide PreferredName, JobTitle, Department, WorkEmail, WorkPhone and OfficeNumber. Static fallback cards paint before the custom library initializes. The supported PnP placeholder-content template renders one skeleton per configured page slot; subsequent PnP queries preserve the platform's normal results overlay. This works once the PnP web part/template itself initializes; it does not inject a separate page-wide preloader.

Photo/presence work runs independently of visible metadata. Initials remain until photos decode or when images are missing. Extended Graph fields are loaded on opening the existing branded slide-out. Per-card styles are replaced by one shared document stylesheet. Custom elements retain their React tree during connected DOM reparenting, while real removals cancel deferred provider work, clear presence timers and revoke photo object URLs.

## Cache and API behavior

- The existing shared CacheService is reused unchanged and scoped by tenant plus authenticated login. No local value/promise cache remains in ProfileService.
- Metadata and extended details: 5 minutes. Photo blobs and Entra-ID resolution: 15 minutes. Presence: 30 seconds. Failure promises are evicted; absent/denied photos are not negatively cached. Unknown/denied presence is not treated as offline.
- At most four Graph HTTP operations are admitted concurrently. Compatible identity and presence lookups are grouped in batches of at most 20. Presence requires an Entra GUID; UserProfile_GUID is never treated as that GUID. Minimal GUID lookups are batched/cached when only a UPN is available.
- Per-operation throttling failures receive bounded, Retry-After-aware service retry handling, while other cards continue. PnP's established Graph transport/authentication behavior is preserved.
- Only currently rendered result rows request enrichment. No directory-wide fetch, next-page prefetch or eager full-profile projection occurs. Deferred scope work checks cancellation; already-started shared requests may complete into the scoped cache so another consumer is not canceled.

## Measured local comparison

Controlled benchmark of the **actual pre-change and updated React components/service logic**, 12 synthetic employees, including 3 missing photos. Search delay 120 ms, metadata 450 ms, photo 120 ms, identity batch 80 ms, presence 180 ms. Cold and same-session warm component remounts were measured. This is **not a measurement of the live SharePoint page** and is not a statistically representative production latency claim. JSDOM measures card DOM/data availability and network-enrichment settlement; actual browser image decode/paint time is not measured.

| Scenario | Search response* | First card | Enrichment settled | Graph HTTP / logical operations |
| --- | ---: | ---: | ---: | ---: |
| before / cold | 136.3 ms | 823.7 ms | 1112.1 ms | 36 / 36 |
| before / warm | 121.4 ms | 276.2 ms | 467.1 ms | 12 / 12 |
| after / cold | 123 ms | 189 ms | 719 ms | 14 / 36 |
| after / warm | 123.6 ms | 147.3 ms | 297.1 ms | 3 / 3 |

*Search response is elapsed since the synthetic navigation start, with the same fixed search delay; differences reflect local scheduling/CPU overhead. Search backend query time was not optimized or claimed faster.

The cold initial skeleton appeared in 22.2 ms in this run; warm in 15.7 ms. Search-seeded cards make zero full metadata requests and zero extended-detail requests during initial render. Graph batching reduces HTTP roundtrips, not individual Graph API quota operations: cold logical operations remain 36. Warm requests drop to 3 because the 3 missing-photo failures are intentionally retried rather than cached.

Reproduce locally from this project using the delivered source-only baseline file:

```powershell
npm run perf:directory -- 'C:\path\to\employee-directory-before-source.json'
```

For live acceptance, record the before/after page in Edge DevTools Network + Performance while authenticated. Test a cold session (reload with cache disabled), a same-session warm query, filters/clear, paging, keywords, back/forward, verticals and edit/read/save/publish. Record the Search REST request duration, first visible employee frame, Graph physical requests and final photo/presence completion. Export HAR/Performance traces without sharing auth headers or tokens. This environment had no active PnP connection and could not access the authenticated page, so live first-paint and Graph counts remain to be captured.

## Deployment commands — existing page only

Use the existing Entra/PnP application and the existing site App Catalog process, in a single PowerShell 7.4+ process. No new Graph permission scope is requested; existing User.Read.All, ProfilePhoto.Read.All and Presence.Read.All approvals remain applicable.

```powershell
Set-Location 'C:\Users\mahit\Github Backup\Mahesh-Birudu.github.io'
Import-Module PnP.PowerShell
Connect-PnPOnline -Url 'https://devstories.sharepoint.com/sites/metrics' -Tenant 'devstories.onmicrosoft.com' -ClientId '<existing-PnP-client-id>' -DeviceLogin

# Read-only preflight: export current canvas and discover the ACTUAL template URL.
.\scripts\search\Update-EmployeeDirectory.ps1

# Review the generated plan/backups, then update only the profile library,
# existing template and selected Search fields on ModernPnp.aspx (leave draft).
.\scripts\search\Update-EmployeeDirectory.ps1 -Apply

# After browser acceptance, publish the existing page:
Set-PnPPage -Identity 'ModernPnp.aspx' -Publish
```

The update script backs up the canvas and current template, refuses unpublished page changes, verifies package identity/version and checks for concurrent page edits. It uploads `libraries/m365-profile-cards/templates/profile-cards.html` to the existing template's actual folder/file, versions that URL with `v=1.7.0`, and adds the required selected Search properties. Query/KQL, source, sorting, filters, dynamic connections, verticals and controller configuration are retained. If more than one People Results instance is found, supply `-ResultsInstanceId '<existing-instance-guid>'` from the exported page. No undocumented PnP loading-template property is set. A failed/partial apply should be inspected using the backup before publishing or retrying.

## Validation

TypeScript passed. Profile/document/preview/panel/progressive regression suite: 56 passed. Unchanged shared cache suite: 3 passed. Existing-page provisioning-plan tests: 2 passed. PowerShell syntax validation passed. Production profile-library build/package and synthetic preview build passed. No shared cache, brand, IT solution or column-controller build was required.

Supported behavior references: [PnP placeholder-content templates](https://microsoft-search.github.io/pnp-modern-search/extensibility/templating/#work-with-placeholders), [Microsoft Graph JSON batching](https://learn.microsoft.com/en-us/graph/json-batching), [presence requires an Entra GUID](https://learn.microsoft.com/en-us/graph/api/presence-get?view=graph-rest-1.0).
