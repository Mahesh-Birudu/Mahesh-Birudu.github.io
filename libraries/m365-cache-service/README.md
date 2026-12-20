# Shared cache service — 1.0.0

Ordinary JavaScript utility package; no SPFx component or separately deployed SPPKG. Import CacheService from @mahesh/m365-cache-service through a relative file dependency. Scope each instance by tenant and signed-in user. Keys must include the source site, list and query options. A shared in-memory registry deduplicates in-flight calls across bundles/instances; successful values expire by TTL. Rejections are never cached. Invalidate a source prefix after edits or manual refresh. Pending responses cannot repopulate an invalidated entry. Each scope is bounded to 100 entries by default. Data is not persisted in localStorage/sessionStorage or shared between browser tabs. Consumers must treat cached objects as read-only.

Promoted Cards uses five-minute list/schema caches and a one-minute item cache. Schedule expiry is rechecked on each read. Newly scheduled/edited content becomes available on the next read after TTL, or immediately after manual refresh. TTL does not itself poll or refresh the displayed card. Cache keys include the user identity; caching does not replace SharePoint permissions.

Run node --test tests/*.test.cjs.
