## 1.7.0

- Render search metadata immediately with dimensioned branded skeletons and a pre-library fallback.
- Load photos/presence independently, defer extended details, and preserve the branded panel.
- Reuse scoped CacheService TTLs, bounded concurrency and batched identity/presence lookups.
- Remove duplicate per-card style work; retain initials during photo decoding and preserve cards across DOM reparenting.
- Add cold/warm before/after benchmarks, regression tests and a scoped existing-page deployment plan.

## 1.6.4

- Extract reusable BrandedDetailsPanel; preserve DocumentDetailsPanel API, previews and actions.
- Expose the lightweight branded-details package subpath with external React/Fluent UI.
- Add generic panel banner, dismissal, coexistence and focus-restoration regression tests.

# 1.6.3

- Replace message-gated Office preview visibility with native authenticated frames and explicit transport/readiness diagnostics.
- Add reusable DocumentPreviewService with source-web/file/list identity resolution, native GetWOPIFrameUrl recovery and optional Graph GET/POST preview response handling.
- Render authenticated PDFs through lazy PDF.js 5.7.284 with page navigation/count, zoom, expansion, cancellation and a packaged worker/CMaps/fonts.
- Inject the existing SPFx SPHttpClient through PnP ServiceScope. No additional permission requests, page changes or public document viewers.
- Remove the standalone file-type icon and preserve the working title button, metadata, TXT/image preview, branding and actions.

# 1.6.2

- Use the actual selected title in the compact branded header, preserving the 1.6.1 native button trigger.
- Add compact transparent actions, inline metadata labels and responsive preview expansion/zoom controls.
- Validate authenticated media types, native viewer URLs, permissions responses and frame policies; discover missing embed URLs from the source site's existing REST metadata.
- Remove raw PDF/TXT iframes and duplicate preview View buttons. Unverified viewers time out to a compact fallback.
- Preserve existing IDs, permissions, package filename and page configuration. Live tenant preview validation remains required.

# 1.6.1

- Replace document title anchors with semantic buttons, preserving title styling and ARIA state.
- Handle activation once at the button before ancestor delegated listeners; remove the listener on replacement/unmount.
- Add PnP-like event-interception, portal visibility/stacking and adapter lifecycle regression coverage.
- Keep existing IDs, template, page configuration and package filename m365-profile-cards.sppkg.

# 1.6.0

- Add a reusable Fluent UI DocumentDetailsPanel with authenticated previews, four actions and configurable metadata.
- Share the existing DevStories header artwork and close control with People Directory.
- Keep the existing custom element, manifest, solution identity and permissions.
- Add a guarded in-place update script for the existing Document Management page.

# 1.3.1

- Pin nested Handlebars to 4.7.10 to remove critical dependency alerts.
- Document remaining upstream build-tool audit findings.

# 1.3.0

- Migrated from Gulp to Heft.
- SPFx 1.23.0 runtime matches PnP Modern Search 4.25.0.
- Node 22.23.3, TypeScript 5.8.3, PnPjs 4.22.0 and extensibility 2.2.0.
- React remains 17.0.1 as required by SPFx.

## 1.4.0
- Use the shared m365-search-brand package for colors and typography consistent with search filters. Requires the sibling branding project when building from source.
