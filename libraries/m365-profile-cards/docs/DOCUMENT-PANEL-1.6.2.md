# Document panel UI and authenticated previews — 1.6.2.0

Deploy only the existing shared/extensibility library as **m365-profile-cards.sppkg**.
Keep solution ID a1fca27b-298d-40e5-b15d-a86d6a3944db and manifest GUID
e425e0ca-e11c-45c6-80b2-94c5e6b035ae. No SharePoint page, template, schema,
header, filter or PnP Search package changes are required.

The existing static headerTitle option is retained for API compatibility but no
longer overrides the selected title. The document title appears in the shorter
DevStories artwork header with reserved space for the circular close control;
the duplicate body heading is removed. Four transparent Fluent actions stay on
one row at desktop widths and wrap below 420px. Metadata retains configurable
mappings and empty-field suppression, with bold inline labels and normal values.

## Preview implementation and remaining live limitations

- Office/PDF uses allowlisted native SharePoint WopiFrame/WopiFrame2/Doc/embed
  URLs from ServerRedirectedEmbedURL or ServerRedirectedURL, with embedview action.
  When missing, a same-origin authenticated GET to the source web's
  GetFileByServerRelativePath(...)/ListItemAllFields requests ServerRedirectedEmbedUri.
  It does not guess Office URLs from filenames or create sharing links.
- The native viewer HTML must pass a same-origin authenticated response check,
  HTML content type, attachment/sign-in/error rejection and readable frame-policy
  checks. The browser still enforces all response/nested-frame policies and redirects.
- The old custom iframe sandbox is removed only for these vetted native endpoints.
  It could impose additional restrictions on native Office functionality; removing
  it does not change server CSP, X-Frame-Options, authentication or sensitivity policy.
- Frames remain hidden while verification is pending. A frame load event sends
  Host_PostmessageReady but does not mark preview success. A validated
  App_LoadingStatus message from that frame or its descendants initializes the
  viewer. Both sender window and HTTPS Microsoft/SharePoint origin are checked.
  This is an application initialization signal, not independent proof that every
  page rendered. A blocked, nonforwarding or unverified viewer is removed after
  15 seconds, leaving a compact fallback. Native viewer message forwarding varies;
  a working viewer that exposes no supported signal may conservatively fall back.
- Images use authenticated GET, checked raster-image MIME type and a temporary
  object URL; natural image decode must succeed. URLs are revoked on cleanup.
  TXT uses authenticated GET with text/plain only and escaped React text rendering.
  HTML/script is never injected. Limits: images 20 MiB; TXT 1 MiB; viewer HTML 2 MiB.
- Office/PDF page counts/navigation/zoom come from native controls where available.
  Images/TXT have local zoom and scrolling; all verified previews offer expanded
  viewing/full-screen where the browser permits. There is no duplicate View action
  or permanent error message while content/viewer is displayed.
- **PDF limitations:** raw PDF URLs are no longer framed. A PDF without a validated
  authenticated native viewer gets a compact fallback using the existing View action.
  PDF.js was considered but is not bundled: this environment cannot establish the
  tenant's approved download/sensitivity/worker-CSP policy for those files. No
  speculative raw-byte PDF fallback is used to work around a frame restriction.
- No Graph APIs, new delegated permissions, public Office services, policy changes,
  anonymous links, or application credentials are added. Existing authenticated
  server access decisions remain authoritative.

Implementation follows Microsoft's [WOPI messaging documentation](https://learn.microsoft.com/en-us/microsoft-365/cloud-storage-partner-program/online/scenarios/postmessage),
[ResourcePath guidance](https://learn.microsoft.com/en-us/sharepoint/dev/solution-guidance/supporting-and-in-file-and-folder-with-the-resourcepath-api),
and [ListItem embed URI API](https://learn.microsoft.com/en-us/dotnet/api/microsoft.sharepoint.client.listitem.serverredirectedembeduri?view=sharepoint-csom).
The [Graph preview API](https://learn.microsoft.com/en-us/graph/api/driveitem-preview?view=graph-rest-1.0)
was reviewed but not adopted because this release does not request new file scopes.

**Live status:** no actual authenticated Metrics, KaveriTravels or MarcusLumber
response headers/document rendering were tested here. Automated fixtures verify
routing and failure handling only. Tenant-specific native PDF/Office URLs, nested
frame CSP, viewer readiness messages, labels, cookies and user access still require
browser validation below. A passing test suite is not a claim of working private
SharePoint previews.

## PowerShell commands, in execution order

Use PowerShell 7.4+ with your existing PnP.PowerShell module.
Run each block and inspect its output before continuing.

1. Reuse the authenticated Metrics connection and set the package path.

```powershell
$connection = Get-PnPConnection
$siteUrl = 'https://devstories.sharepoint.com/sites/metrics'
$package = 'C:\Users\mahit\Documents\Codex\2026-12-26\text-important-follow-the-existing-all\outputs\m365-profile-cards.sppkg'
$appId = 'a1fca27b-298d-40e5-b15d-a86d6a3944db'
$targetVersion = [version]'1.6.2.0'
if (!$connection -or $connection.Url.TrimEnd('/') -ne $siteUrl) { throw 'Connect to the existing Metrics site first.' }
if (!(Test-Path -LiteralPath $package -PathType Leaf)) { throw 'Package not found.' }
if ([IO.Path]::GetFileName($package) -cne 'm365-profile-cards.sppkg') { throw 'Keep the canonical package filename.' }
$connection | Select-Object Url,ConnectionType
```

Only if there is no authenticated connection in this PowerShell process:

```powershell
$connection = Connect-PnPOnline -Url 'https://devstories.sharepoint.com/sites/metrics' -Tenant 'devstories.onmicrosoft.com' -ClientId 'd71821c6-06bb-493e-86fb-d872f28960e2' -Interactive -ReturnConnection
```

Then rerun block 1.

2. Validate the existing app before uploading. Do not create/install an app.

```powershell
$existingApp = Get-PnPApp -Identity $appId -Scope Site -Connection $connection -ErrorAction Stop
if (!$existingApp) { throw 'Existing library app not found in the Metrics Site App Catalog.' }
if (!$existingApp.InstalledVersion -or [version]$existingApp.InstalledVersion -eq [version]'0.0.0.0') { throw 'Existing installation not found; stop and inspect the deployment.' }
if ([version]$existingApp.AppCatalogVersion -gt $targetVersion) { throw 'A newer library is already deployed. Do not downgrade.' }
$existingApp | Select-Object Id,Title,AppCatalogVersion,InstalledVersion,CanUpgrade
```

Your current catalog and installed versions should be 1.6.1.0.

3. Validate the package's actual product ID and release.

```powershell
$archive = [IO.Compression.ZipFile]::OpenRead($package)
try {
    $entry = $archive.GetEntry('AppManifest.xml')
    if (!$entry) { throw 'AppManifest.xml missing.' }
    $reader = [IO.StreamReader]::new($entry.Open())
    try { [xml]$manifest = $reader.ReadToEnd() } finally { $reader.Dispose() }
    $productId = $manifest.DocumentElement.GetAttribute('ProductID').Trim('{}')
    $packageVersion = $manifest.DocumentElement.GetAttribute('Version')
    if ($productId -ne $appId -or [version]$packageVersion -ne $targetVersion) {
        throw "Unexpected package: $productId, $packageVersion"
    }
    [pscustomobject]@{File=[IO.Path]::GetFileName($package);ProductId=$productId;Version=$packageVersion}
} finally {
    $archive.Dispose()
}
```

4. Overwrite and publish only the existing library package.

```powershell
Add-PnPApp -Path $package -Scope Site -Overwrite -Publish -Connection $connection -ErrorAction Stop
Get-PnPApp -Identity $appId -Scope Site -Connection $connection |
    Select-Object Id,AppCatalogVersion,InstalledVersion,CanUpgrade
```

The catalog version should now be 1.6.2.0. Keep the filename unchanged; do not
upload a version-suffixed SPPKG as another catalog item.

5. Upgrade the existing installation when required.

```powershell
$app = Get-PnPApp -Identity $appId -Scope Site -Connection $connection
if ([version]$app.AppCatalogVersion -ne $targetVersion) { throw 'Catalog upgrade is not visible yet. Inspect block 4 output.' }
if ($app.CanUpgrade) {
    Update-PnPApp -Identity $appId -Scope Site -Connection $connection -ErrorAction Stop
} elseif ([version]$app.InstalledVersion -ne $targetVersion) {
    throw 'The installation is not current and CanUpgrade is false. Share this output before proceeding.'
} else {
    Write-Host 'Existing library is already at 1.6.2.0.'
}
```

6. Verify both versions.

```powershell
Get-PnPApp -Identity $appId -Scope Site -Connection $connection |
    Select-Object Id,AppCatalogVersion,InstalledVersion,CanUpgrade
```

Expected: AppCatalogVersion 1.6.2.0 and InstalledVersion 1.6.2.0.
If deployment propagation is still in progress, rerun this read-only check.
There are no page, template, publishing, schema, header, filter or PnP Search
package commands in this upgrade.


## Live browser and three-site checks

After upgrading, hard refresh the existing DocumentManagement.aspx. Verify the
header uses the selected title, has no overlap for long names and no duplicate
body heading. Confirm all four actions fit a desktop row and wrap only on narrow
mobile screens. Open/close with mouse, Enter, Space, Escape and overlay; confirm
focus return and unchanged search/refiner/page/scroll state. Check People/News.

For each of Metrics, KaveriTravels and MarcusLumber, test an actual Office file,
PDF, image and TXT where available. Test an older document with missing metadata,
a denied/restricted file, unsupported type and expired session. A missing format
in a site is an untested case, not a pass. Do not change labels or policies to force
previews. Record actual document content, native page/zoom controls, expansion,
fallback timing and all four actions. Confirm no second View button appears.

Use your existing PnP connection to obtain real candidate results:

```powershell
foreach ($sourceSite in 'metrics','KaveriTravels','MarcusLumber') {
    $query = 'Path:"https://devstories.sharepoint.com/sites/' + $sourceSite + '" IsDocument:true'
    $result = Submit-PnPSearchQuery -Query $query -SelectProperties @(
        'Title','Path','FileType','SPWebUrl','ServerRedirectedEmbedURL','ServerRedirectedURL'
    ) -MaxResults 10 -Connection $connection
    Write-Host "$sourceSite : $($result.TotalRows) indexed results"
    $result.ResultRows | Select-Object Title,Path,FileType,SPWebUrl,ServerRedirectedEmbedURL,ServerRedirectedURL | Format-List
}
```

If a preview falls back, select that result and run this read-only browser Console
diagnostic. It reports available viewer response headers; it neither changes the
page nor changes permissions. It does not prove nested-frame content rendered.

```javascript
(async () => {
  const element = document.querySelector('m365-document-details[data-document]');
  const item = JSON.parse(element.getAttribute('data-document'));
  const candidate = item.ServerRedirectedEmbedURL || item.ServerRedirectedURL;
  if (!candidate) { console.log('No indexed viewer URL; inspect the source-site REST preview metadata request in Network.'); return; }
  const url = new URL(candidate, location.href);
  if (url.origin !== location.origin) throw new Error('Use same-origin authenticated diagnostics only.');
  const response = await fetch(url.href, { credentials: 'same-origin', mode: 'same-origin' });
  console.table({ status: response.status, redirected: response.redirected,
    contentType: response.headers.get('content-type'),
    disposition: response.headers.get('content-disposition'),
    frameOptions: response.headers.get('x-frame-options'),
    csp: response.headers.get('content-security-policy') });
  await response.body?.cancel();
})();
```

The diagnostic inspects the first bound result; use the selected result's element
instead when necessary. Browser Network/Console provides the actual native viewer,
REST metadata, authentication and frame-policy failures. Do not share tokens,
cookies, full private file contents or temporary tokenized viewer links.

## Build and test evidence

Run npm run typecheck, npm test, npm run build and npm run package in
C:\Users\mahit\Github Backup\Mahesh-Birudu.github.io\libraries\m365-profile-cards.
The delivered verification JSON/logs record the final results. Tests cover the
unchanged native button and PnP adapter, People regressions, dynamic header,
authenticated cross-site URL fixtures, MIME rejection, frame policies, safe TXT,
image URL cleanup, trusted viewer signals and timeout fallback. The jsdom icon
host warnings are expected; desktop/mobile layout and actual rendering still
need the live checks above.
