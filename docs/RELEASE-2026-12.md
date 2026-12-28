# Dev Stories implementation release — December 2026

Versions are read from the repository manifests, not inferred from screenshots or npm filenames.

| Project | npm | SPFx solution |
|---|---|---|
| webparts/carousel | 1.0.2 | 1.0.2.0 |
| webparts/information-technology | 1.1.2 | 1.1.0.2 |
| webparts/m365-column-splitter | 2.0.15 | 2.0.15.0 |
| webparts/m365-search-verticals | 1.0.1 | 1.0.1.0 |
| webparts/promoted-cards | 1.0.1 | 1.0.1.0 |
| libraries/m365-cache-service | 1.0.0 | Utility; bundled by consumers |
| libraries/m365-profile-cards | 1.7.1 | 1.7.1.0 |
| libraries/m365-search-brand | 1.0.5 | Utility; bundled by consumers |
| libraries/m365-search-filters | 1.0.13 | 1.0.13.0 |
| extensions/m365-extensions | 1.8.15 | 1.8.15.0 |

The IT npm package is 1.1.2 while its SharePoint solution is 1.1.0.2. Both are reported explicitly; the deployed solution identity is unchanged.

## Current capabilities

- Column Controller 2.0.15.0: progressive host placement, scoped mutation/lifecycle handling, read/edit restoration, the unchanged homepage 1600px maximum and responsive gutters on four search pages, and a naturally sized gradient behind the search header through the selected description. Filters/results below remain white.
- Profile Cards 1.7.1.0: Search-seeded summaries, independent photos/presence, initials and shimmer, deferred extended details, shared memory-only user/tenant caches, controlled Graph batching and request deduplication. Document metadata, branded slide-outs, PDF worker resources, pagination, zoom and retry are shared.
- PDF: pinned pdfjs-dist 5.7.284 uses flat production worker/CMap/font assets compatible with SharePoint ClientSideAssets. Authenticated bytes, worker readiness, bounded loading and cancellation replace indefinite Rendering PDF states.
- Office: native indexed viewer URLs are preferred; retry resolves current metadata. An optional already-approved delegated Graph provider supports getUrl/postUrl/postParameters. No new Graph file permissions are silently requested. A universal Office failure was not reproduced; do not claim a full live resolution without testing the affected saved page/file combination.
- IT 1.1.0.2: term-driven view-only service tiles, requests, stacked workspace/service health, shared detail panels, latest-five announcement carousel and cache-aware list services.
- News uses the existing reviewed Handlebars template and managed-property mappings. Search filters/verticals and the company header/footer keep their existing configurations.

## Public demo and validation boundary

The public demo contains five views: Home, News, Employees Directory, Document Management and Information Technology. All people, requests, news, documents, photos and service statuses in it are synthetic. It uses local providers; no private tenant API or Graph request is made. PDF rendering is real against an original public sample. Office HTML is explicitly a simulation, not Microsoft's renderer.

The authenticated Home, News, Employees Directory, Document Management and IT pages were inspected read-only on 2026-12-28. Navigation, gradient/container boundaries, refiners, a profile panel and a TXT preview were observed. The IT announcement carousel was not revalidated below the viewport in this inspection. PDF/Office live acceptance was not repeated during this portfolio review. Private screenshots were kept outside the public repository. Prior local controller/PDF tests are not represented as newly deployed SharePoint acceptance.

## Build and publication

Each SPFx project retains its typecheck, test, build and package scripts. The portfolio build is dependency-free and publishes only 00-portfolio/dist through the existing Pages workflow. Regenerating the committed React demo requires the installed carousel/profile dependencies and scripts/build-intranet-demo.cjs. Generated public bundles are intentional distributable demo assets; node_modules and build/recovery folders are not published.

No GitHub workflow deploys these packages to SharePoint. App-catalog deployment requires a deliberate administrator action, appropriate site permissions and reviewed delegated API scopes.

Accessibility follow-up: Search Filters 1.0.14.0 adds the missing group role to the named selected-filter chip container. Portfolio 3.1.0 adjusts supporting text contrast without changing the design.
