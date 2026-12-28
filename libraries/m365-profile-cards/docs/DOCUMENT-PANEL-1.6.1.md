# Document title activation fix — 1.6.1.0

Deploy only the existing shared/extensibility library using the exact filename
m365-profile-cards.sppkg. The existing DocumentManagement.aspx and its 1.6.0
Handlebars template need no update or republishing. Do not run the 1.6.0 page
update/provisioning scripts for this release.

## Investigation and corrected source

DocumentDetailsWebComponent mounts React directly into the custom element, updates
its props when bound attributes change, and unmounts on disconnect. It adds no
click listeners. The old DocumentDetails title was an anchor relying on React's
delegated click handler to cancel navigation. An earlier host listener that stops
the event before that delegated handler runs leaves the anchor URL actionable.

This failure mode was reproduced with a PnP-like host listener registered before
ReactDOM.render. That test establishes the event-delegation failure mode; it does
not identify the specific listener in the live SharePoint page.

The title is now:

```tsx
const trigger = React.useRef<HTMLButtonElement>(null);
React.useLayoutEffect(() => {
  const button = trigger.current;
  if (!button || !url) return;
  const activate = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
  };
  button.addEventListener('click', activate, true);
  return () => button.removeEventListener('click', activate, true);
}, [url]);

<button ref={trigger} type="button" className="m365-document-title"
  aria-haspopup="dialog" aria-expanded={open}>{title}</button>
```

There is one activation listener, scoped to the button at the target's capture
phase. There is no React onClick, duplicate keyboard handler, href, navigation
fallback or global click interception. Native buttons generate clicks for Enter
and Space. The cleanup runs when the URL/trigger changes or React unmounts.
Invalid document URLs retain the existing noninteractive title.

The existing title colors, typography, hover underline and focus ring are retained;
button defaults are reset and text remains left aligned. Existing panel props,
focus return, metadata, previews, branding and View/Open/Download/Copy actions
remain intact. Only View/Open actions open browser tabs.

The Fluent Panel continues using its existing Layer portal. Regression checks
verify that it mounts outside a clipped/transformed results host, is visible,
uses the standard fixed Layer z-index 1000000, and returns focus after dismissal.
No global z-index override or portal replacement was introduced. Actual live
SharePoint stacking and browser behavior still require the post-upgrade check.

## Exact identities and artifact

| Setting | Value |
| --- | --- |
| Deployable package filename | m365-profile-cards.sppkg |
| Package version | 1.6.1.0 |
| SPFx solution ID | a1fca27b-298d-40e5-b15d-a86d6a3944db |
| Extensibility manifest GUID | e425e0ca-e11c-45c6-80b2-94c5e6b035ae |
| Existing App Catalog scope | Metrics Site |

Canonical source:
C:\Users\mahit\Github Backup\Mahesh-Birudu.github.io\libraries\m365-profile-cards

Canonical build output:
C:\Users\mahit\Github Backup\Mahesh-Birudu.github.io\libraries\m365-profile-cards\sharepoint\solution\m365-profile-cards.sppkg

Delivered package:
C:\Users\mahit\Documents\Codex\2026-12-26\text-important-follow-the-existing-all\outputs\m365-profile-cards.sppkg

## PowerShell commands, in execution order

Use PowerShell 7.4+ with your existing PnP.PowerShell module.
Run each block and inspect its output before continuing.

1. Reuse the authenticated Metrics connection and set the package path.

```powershell
$connection = Get-PnPConnection
$siteUrl = 'https://devstories.sharepoint.com/sites/metrics'
$package = 'C:\Users\mahit\Documents\Codex\2026-12-26\text-important-follow-the-existing-all\outputs\m365-profile-cards.sppkg'
$appId = 'a1fca27b-298d-40e5-b15d-a86d6a3944db'
$targetVersion = [version]'1.6.1.0'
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

Your current catalog and installed versions should be 1.6.0.0.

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

The catalog version should now be 1.6.1.0. Keep the filename unchanged; do not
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
    Write-Host 'Existing library is already at 1.6.1.0.'
}
```

6. Verify both versions.

```powershell
Get-PnPApp -Identity $appId -Scope Site -Connection $connection |
    Select-Object Id,AppCatalogVersion,InstalledVersion,CanUpgrade
```

Expected: AppCatalogVersion 1.6.1.0 and InstalledVersion 1.6.1.0.
If deployment propagation is still in progress, rerun this read-only check.
There are no page, template, publishing, schema, header, filter or PnP Search
package commands in this upgrade.

## Browser verification

Open DocumentManagement.aspx and hard refresh after the app upgrade. The title
must be a BUTTON with type=button, aria-haspopup=dialog and no href. If it is
still an anchor, the old library bundle is still loaded; do not change the page.
Close/reopen the browser tab and confirm both app versions before continuing.

Run this in the browser Console on the existing page:

```javascript
(() => {
  const trigger = document.querySelector('m365-document-details button.m365-document-title');
  if (!trigger) throw new Error('The 1.6.1 button trigger is not loaded.');
  const previousUrl = location.href;
  trigger.click();
  setTimeout(() => {
    const panel = document.querySelector('.m365-document-panel [role="dialog"]') ||
      document.querySelector('[role="dialog"].m365-document-panel');
    const layer = panel?.closest('.ms-Layer');
    console.table({
      trigger: trigger.tagName,
      type: trigger.type,
      hrefPresent: trigger.hasAttribute('href'),
      expanded: trigger.getAttribute('aria-expanded'),
      urlUnchanged: location.href === previousUrl,
      dialogMounted: !!panel,
      display: panel && getComputedStyle(panel).display,
      visibility: panel && getComputedStyle(panel).visibility,
      layerMounted: !!layer,
      layerZIndex: layer && getComputedStyle(layer).zIndex,
      layerOutsideResult: !!layer && !trigger.closest('m365-document-details').contains(layer)
    });
  }, 350);
})();
```

Confirm the panel is visibly above the SharePoint page, independently scrolls,
and closes using Escape, its close button and the overlay. Focus should return
to the title. Test Enter and Space from keyboard focus. Confirm View/Open open
tabs while title, Download and Copy link do not. Check unchanged search terms,
refiners, pagination/scroll, document previews/metadata and People Directory.

## Local validation

Typecheck, production build and packaging passed. The component suite passes 22
tests, including the earlier People Directory regressions plus:

- PnP-like capture-phase anchor routing and earlier delegated-event blockers.
- Real click dispatch, Console-style click(), canceled default and no href.
- Fixed Fluent Layer portal mounting, visibility, z-index and focus return.
- Listener cleanup on trigger replacement and React unmount.
- The registered PnP adapter with actual bound document data, attribute updates
  and disconnect cleanup.

The existing jsdom harness reports icon-registration warnings because it lacks
the SharePoint icon host. Live SharePoint click routing and visual stacking
have not been inspected from this environment; complete the browser check above.

To rebuild from canonical source:

```powershell
Set-Location 'C:\Users\mahit\Github Backup\Mahesh-Birudu.github.io\libraries\m365-profile-cards'
npm run typecheck
npm test
npm run build
npm run package
```
