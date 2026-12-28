# Document previews 1.6.3.0

Deploy only m365-profile-cards.sppkg to the existing Metrics Site App Catalog.
Solution product ID: a1fca27b-298d-40e5-b15d-a86d6a3944db.
Extensibility manifest GUID: e425e0ca-e11c-45c6-80b2-94c5e6b035ae.
The existing page, template, metadata mappings, filters and header extension do
not need reconfiguration. No new permission requests are added.

## What caused the previous fallback

The 1.6.2 implementation required an indexed embed URL or one list-item metadata
property, fetched viewer HTML as a same-origin request, and hid the iframe until a
forwarded WOPI readiness message arrived. Each step could exclude a valid native
viewer: search properties can be empty, the metadata query alone lacks a full
file identity, a browser iframe can follow an authorized Office redirect that a
same-origin fetch cannot, and SharePoint's wrapper need not forward Office messages.
PDF had no local renderer and fell back when native embedding failed.

These are code-level failure causes. No trace from your authenticated tenant was
captured here, so this is not a claim that a particular live HTTP failure was proven.

## Reusable service and source identity

DocumentPreviewService is exported from src/documentDetails.ts and the existing
library entry. Its public contract is prepare(document, AbortSignal). It accepts
an authenticated PreviewRequest transport and an optional GraphPreviewClient.
It has no dependency on PnP templates or React. The PnP adapter obtains the existing
SPFx ServiceScope, waits for it to finish, and injects SPHttpClient through
SpfxDocumentPreviewService. Other React/SPFx consumers can inject their own provider
through DocumentDetailsPanel.previewService. Disconnected elements ignore stale
initialization and unmount React.

Only the selected, open panel requests file data. Search Path, FileType, SPWebUrl,
UniqueId, ServerRedirectedEmbedURL and ServerRedirectedURL are inputs where returned.
No assumption is made that UniqueId or preview properties were selected/indexed.
The adapter retains the raw result properties; source REST fills missing identity.

The source web is taken from SPWebUrl or resolved with
SP.Web.GetWebUrlFromPageUrl. If discovery is unavailable, a collection-root path
is used; nested webs without successful discovery/SPWebUrl remain a live limitation.
GetFileByServerRelativePath requests UniqueId, ServerRelativeUrl and expanded
ListItemAllFields/Id, ServerRedirectedEmbedUri and ParentList/Id. The canonical path
must match the requested file (case-insensitively). File identity is validated
through the current user's source-site access; it is not inferred from a title.
If an optional expanded property is rejected with HTTP 400, the service retries
minimal File metadata and separately resolves the available list identity.
401/403 failures stop the relevant strategy. No anonymous links are created.

## File strategies

**DOC/DOCX/XLS/XLSX/PPT/PPTX:** after identity resolution, use a returned native embed
URL, or request the source list item's GetWOPIFrameUrl through authenticated
SPHttpClient POST. If the method supplies no URL, construct the native source-web
WopiFrame.aspx URL with the verified file UniqueId and embedview action.
The iframe uses that authenticated native endpoint, with no public Office viewer,
HTML prefetch requirement or readiness-message visibility gate.

Frames are visible during loading. A load event records frame-loaded transport
evidence; a checked WOPI message can record office-app-ready. Neither is reported
as independently verified document pixels. Native page/slide controls remain
inside Microsoft's viewer. Visible access errors can be detected for same-origin
responses; cross-origin native errors and nested CSP restrictions need browser
inspection. A frame that never loads times out. Preview not visible? allows the
user to replace a blocked frame with a compact fallback.

**PDF:** 1.6.2 native embedding has already failed your live PDF test, so the default
PDF strategy is now local rendering. Fetch the verified source file by
GetFileById(UniqueId)/$value using SPHttpClient; require application/pdf or
application/octet-stream and a PDF signature. Read at most 50 MiB. HTTP denial,
sign-in HTML, invalid PDF, encryption/IRM or renderer errors produce fallback;
there is no policy relaxation or alternate anonymous download route.

PDF.js 5.7.284 is pinned. The renderer component and legacy-compatible parser are
lazy chunks. Each document gets a dedicated module worker and loading task.
Page navigation, actual page count, fit-width/zoom, scroll and expand/full-screen
controls render actual PDF pages to canvas. The viewer does not execute embedded
PDF actions/scripts or add download/print controls.

The Heft-supported config/spfx-customize-webpack.js hook emits the versioned,
hashed worker as a normal SPFx asset, avoiding an unsupported worker entry in the
SPFx component manifest. CMaps, standard fonts and license notices are included.
The worker and parser come from the same pinned dependency. Resource URLs use
webpack's script-derived public path. If SharePoint serves assets through its CDN,
a same-origin module-worker wrapper imports only that packaged worker; browser
worker-src/script-src and CDN CORS still apply. No third-party runtime CDN is used.
WebAssembly decoding is disabled; PDFs needing optional advanced image decoders,
passwords or unsupported fonts/features may fail or render imperfectly.

**TXT/images:** preserve authenticated plain-text and raster-image loading.
TXT is MIME-checked and rendered as escaped React text (1 MiB maximum). Raster
images are MIME-checked, decoded and displayed through a temporary object URL
(20 MiB maximum). SVG/HTML previews remain excluded. Images and TXT retain zoom,
scroll and expand controls.

Closing the panel immediately unmounts the preview, aborts reads, cancels canvas
rendering, destroys loading/worker tasks, terminates workers and revokes object URLs.
SPHttpClient transports receive the abort signal; stale completions are ignored
even if a host transport cannot cancel its underlying network operation.

## Graph preview: optional, not silently enabled

The existing manifest has User.Read.All, ProfilePhoto.Read.All and Presence.Read.All.
These are not file-preview scopes. Microsoft documents delegated Files.Read as
the minimum for driveItem preview; site/list discovery endpoints can require
additional site/file read access. Any proposed scope set and endpoint permissions
must be reviewed and approved before integrating an actual delegated Graph client.
This release does not add scopes, acquire Graph file tokens, request consent or
enable the Graph strategy in the deployed adapter.

An already approved GraphPreviewClient can be injected into DocumentPreviewService.
The optional strategy resolves the source Graph site, resolves the verified list
item's driveItem (including parentReference.driveId), and calls
/drives/{driveId}/items/{itemId}/preview. It supports either getUrl in the iframe
or postUrl with decoded application/x-www-form-urlencoded postParameters in a
hidden POST form targeted only at that iframe. Duplicate parameters are retained.
POST failure becomes fallback. Temporary viewer links/parameters are not cached,
logged or shared. Only HTTPS Microsoft business viewer hosts are accepted.

## Validation and live acceptance

The delivered report separates local tests from live results. Tests cover the
six Office extensions across Metrics/KaveriTravels/MarcusLumber URL/HTTP fixtures,
source identity recovery, missing properties, denied responses, safe text/images,
PDF bytes and limits, cancellation, optional Graph identity/GET/POST handling,
button events, metadata and People regressions.

A separate test parses and renders an original two-page PDF using the pinned
PDF.js renderer and native canvas, verifying blue/red pixels, page count and zoom
viewports. This proves local rendering for that PDF, not authenticated tenant
access or browser worker policy. Production package inspection checks worker,
lazy chunks, CMaps, font assets and notices. Automated tests do not prove live
Office/PDF rendering or tenant permissions.

Run the delivered Browser-Preview-Diagnostics-1.6.3.js in the browser Console on
DocumentManagement.aspx. Open the target result first. It reports present/missing
search fields, source identity, HTTP status/types, native preview URL, readable
frame headers, runtime evidence and PDF canvas/worker-related capabilities.
It performs read-only authenticated diagnostic requests and never changes the page.

For each actual source site, test DOC/DOCX, XLS/XLSX, PPT/PPTX, PDF, TXT and images
where available. Record unavailable fixture types as untested. Visually confirm
the correct document content, native Office controls, PDF page count/navigation,
zoom, expansion and scroll. Check restricted/labelled files, expired sign-in,
large/encrypted PDFs and missing properties. Do not weaken policy to force a pass.
Check opening/closing via mouse/keyboard, focus return, unchanged search terms,
refiners, pagination/scroll, People Directory and News. No authenticated tenant
preview has been validated from this build environment.

## Build and references

Use the existing Node 22.22.2+ / npm / PowerShell 7.4+ process. Project .npmrc uses
install-links=true so the local branding package is installed without requiring
Windows symlink privileges. Run npm ci, npm run typecheck, npm test, npm run build,
and npm run package. The deployment artifact remains
sharepoint/solution/m365-profile-cards.sppkg.

References: [Microsoft driveItem preview](https://learn.microsoft.com/en-us/graph/api/driveitem-preview?view=graph-rest-1.0),
[SharePoint GetWOPIFrameUrl](https://learn.microsoft.com/en-us/previous-versions/office/sharepoint-visio/jj246933%28v%3Doffice.15%29),
[ResourcePath API](https://learn.microsoft.com/en-us/sharepoint/dev/solution-guidance/supporting-and-in-file-and-folder-with-the-resourcepath-api),
[WOPI messages](https://learn.microsoft.com/en-us/microsoft-365/cloud-storage-partner-program/online/scenarios/postmessage),
[PDF.js](https://mozilla.github.io/pdf.js/).
