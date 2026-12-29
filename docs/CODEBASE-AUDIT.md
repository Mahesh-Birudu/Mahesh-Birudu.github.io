# Repository content and cleanup audit

This document records the pre-publication audit checkpoint. The user subsequently approved committing and pushing the reviewed corrections and the three verified deletions. Statements below about local changes and cloud state describe that checkpoint; publication results are reported separately.

Scope: the backup repository only, compared with origin/main at 16613ed87c5531b0a5dd866c4684cdd37ec0889d. The audit started with a clean working tree and zero commits ahead/behind after fetching origin. The other checkout was not inspected or changed. Findings and cleanup here are local and are not yet committed or published.

## Verified package inventory

Read directly from all 14 tracked package.json files and the eight SPFx solution configurations. These are this repository's versions, not a claim that every package is the newest available on npm or that newer work in excluded checkouts is included.

| Project | npm | SPFx solution / type |
| --- | --- | --- |
| 00-portfolio | 3.2.2 | No SPPKG |
| extensions/m365-extensions | 1.8.15 | 1.8.15.0 |
| libraries/m365-cache-service | 1.0.0 | No SPPKG |
| libraries/m365-profile-cards | 1.7.1 | 1.7.1.0 |
| libraries/m365-search-brand | 1.0.5 | No SPPKG |
| libraries/m365-search-filters | 1.0.14 | 1.0.14.0 |
| powerapps/ChiruFlix/pcf/ChiruFlixCarousel | 0.1.0 | PCF control |
| powerapps/ChiruFlix/pcf/ChiruFlixMediaCarousel | 0.1.0 | PCF control |
| powerapps/ChiruFlix/pcf/ChiruFlixVideoPlayer | 0.1.1 | PCF control |
| webparts/carousel | 1.0.2 | 1.0.2.0 |
| webparts/information-technology | 1.1.2 | 1.1.0.2 |
| webparts/m365-column-splitter | 2.0.15 | 2.0.15.0 |
| webparts/m365-search-verticals | 1.0.1 | 1.0.1.0 |
| webparts/promoted-cards | 1.0.1 | 1.0.1.0 |

Portfolio advances to 3.2.2 for the guide/link corrections in this audit; its starting inventory above was 3.2.1. No SPFx or PCF source, identity or version changes are required. The exported Power Apps solution's Solution.xml version is 1.0.0.0. PCF ControlManifest.Input.xml versions are Carousel 0.1.1, MediaCarousel 0.1.0 and VideoPlayer 0.1.1; Carousel's npm package remains 0.1.0. These are separate version fields, not an inferred package upgrade.

SPFx runtime/build dependencies: SPFx 1.23.0, React/ReactDOM 17.0.1, Fluent UI 8.125.8, TypeScript 5.8.3, Heft 1.3.3, PnPjs 4.22.0 where used, PnP extensibility 2.2.0 and PDF.js 5.7.284. Node engines require the 22.x line, minimum 22.22.2; project .nvmrc pins 22.23.3. PnP Modern Search 4.25.0 remains the documented integration target, not a locally bundled dependency. Portfolio static build is dependency-free; the development checks use the already-installed dependencies. Each PCF control instead locks React 16.14.0, TypeScript 4.9.5 and pcf-scripts 1.48.2. Do not apply the SPFx React version to PCF controls.

## Corrections

- Updated the root README's stale latest-package table and added IT to the source map.
- Corrected current Carousel, Filters and Brand versions in the setup guide and Filters in the release table.
- Corrected four Profile Cards download/showcase links left over from source-folder migration and its stale current package labels. Retained versioned feature history.
- Matched the setup guide's cache TTLs, entry limit and deferred-detail behavior to DirectoryData.ts and the shared CacheService.
- Ordered clean-checkout build commands to generate assets before type checking; separated utility/PCF scripts from SPFx commands.
- Marked version-pinned historical provisioning scripts as historical, retaining their strict safety guards. Do not run them as a generic latest-version upgrader.
- Gave non-numbered guide sections distinct anchor IDs, rendered third-level headings correctly and made horizontally scrollable command examples keyboard-focusable. The guide now has 23 valid contents destinations without duplicate IDs.
- Made the Promoted Cards documentation link absolute so it works in GitHub, downloaded Markdown and the generated website guide.
- Kept historical video descriptions explicit; no video link was invented or replaced.
- Converted the cache utility README from Windows-1252 to UTF-8 without changing its text, fixing its non-UTF-8 punctuation for GitHub readers.

The current [Add-PnPApp](https://pnp.github.io/powershell/cmdlets/Add-PnPApp.html), [Update-PnPApp](https://pnp.github.io/powershell/cmdlets/Update-PnPApp.html) and [Connect-PnPOnline](https://pnp.github.io/powershell/cmdlets/Connect-PnPOnline.html) syntax was checked against the official PnP PowerShell command documentation. Delegated -Interactive authentication and an existing approved client ID remain the example. No permission approval or SharePoint command was executed.

## Duplicate and cleanup decisions

The starting tracked tree contained 801 files and 42 non-empty SHA-256 duplicate groups. Most duplicates are intentional: separate project scaffolding, download mirrors, source-to-demo images/templates, two supported player routes, and historical/content-addressed worker URLs. Matching bytes do not by themselves justify deleting a file.

Only these three unnecessary files were removed from the working tree:

| Removed | Retained copy / reason |
| --- | --- |
| chiruflix-runtime-validation.msapp | powerapps/ChiruFlix/src/CanvasApps/dev_chiruflix_14923_DocumentUri.msapp |
| chiruflix-validation-current.msapp | chiruflix-registered-carousel.msapp |
| audit-versions.py | Unreferenced historical mutating version rewriter superseded by manifest-validated refresh-downloads.py |

The two app exports were checked byte-for-byte against their retained copies immediately before deletion, and no tracked documentation, script or workflow referenced the deleted names. The obsolete audit-versions.py contained hardcoded old-version rewrites; scripts/portfolio/refresh-downloads.py is the current manifest-validated distribution refresher. All three original files remain available in Git history.

Distinct Canvas revisions, packed reference archives, source YAML, known-good/recovery copies, local tools, installed dependencies and current validation logs were retained. Their necessity cannot be disproved safely, and some contain unique work. No .gitignore changes hide them. Nothing in .git or recovery branches was deleted.

## Link and download checks

Thirty published portfolio routes/downloads returned HTTP 200. Eleven GitHub source paths resolve in the synchronized tracked tree. Markdown-relative links were checked outside code examples. Download package IDs/versions, checksums and source archive contents are verified again after refreshing the corrected documentation. Deliberate package/template mirrors are retained because existing public URLs rely on them.

Private tenant pages, authentication-gated Canvas apps, real Graph/Office behavior and external media playback are not live-validated by this audit. Namespace/schema URLs and example tenant URLs are not treated as public navigation links. Historical reports are preserved as dated evidence, not rewritten as new acceptance claims.

## Publication boundary

No commit, push, public-site publication, Power Apps synchronization or SharePoint deployment was performed by this audit. The cloud repository/site still represents the approved 16613ed release until a separate cleanup publication is approved. The removal list and changed-file diff are reviewable locally; cloud files have not been deleted yet.

## Completed local validation

- Portfolio production build and check: passed, including 97 internal links and all six project/source/demo destinations.
- Portfolio unit tests: 20 passed; search provisioning regression tests: 10 passed.
- Demo TypeScript validation and parsing of all four tracked PowerShell scripts: passed.
- Broad local browser suite: 41 checks passed, zero browser exceptions and zero tenant API requests. Its temporary harness added this updated intranet guide to the usual axe targets: eight views, zero WCAG A/AA violations. The initial extra guide check found a non-focusable scrollable command block; that issue was corrected and the suite passed on rerun.
- Seventeen published-distribution checksum entries, all eight SPPKG manifests/identities and all three ZIP archives verified. No SPPKG binary changed; the refreshed ZIPs carry documentation changes.
- Targeted secret-pattern scan of 547 tracked text files found no private-key blocks, GitHub tokens or AWS access-key patterns. This is not a proof that arbitrary credentials cannot exist or a full historical security scan.
- No SPFx/PCF runtime source, configuration, identity or package was modified, so those solutions were not rebuilt or version-incremented.

Detailed machine results and duplicate hashes remain local under webparts/carousel/temp/repository-content-audit/. The required download mirrors and historical aliases remain in place. Publication still requires approval.
