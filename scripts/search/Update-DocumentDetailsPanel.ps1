#requires -Version 7.4
#requires -Modules PnP.PowerShell
[CmdletBinding()]
param(
 [Parameter(Mandatory)]$Connection,
 [string]$PackagePath = (Join-Path $PSScriptRoot '../../libraries/m365-profile-cards/sharepoint/solution/m365-profile-cards.sppkg'),
 [string]$BackupDirectory = (Join-Path ([IO.Path]::GetTempPath()) ('DevStories-panel-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))),
 [switch]$Apply
)
$ErrorActionPreference = 'Stop'
$site = 'https://devstories.sharepoint.com/sites/metrics'
$path = '/sites/metrics/SitePages/DocumentManagement.aspx'
$appId = 'a1fca27b-298d-40e5-b15d-a86d6a3944db'
if (!$Connection -or $Connection.Url.TrimEnd('/') -ne $site) { throw 'Supply the existing Metrics PnP connection.' }
$null = Get-Command node -ErrorAction Stop
$item = Get-PnPFile -Url $path -AsListItem -Connection $Connection
$file = Get-PnPFile -Url $path -AsFileObject -Connection $Connection
$null = Get-PnPProperty -ClientObject $file -Property CheckOutType,Level -Connection $Connection
if ("$($file.CheckOutType)" -ne 'None') { throw 'Resolve the page checkout in SharePoint before applying.' }
$list = Get-PnPList -Identity SitePages -Includes EnableMinorVersions,EnableModeration,ForceCheckout -Connection $Connection
if ($list.ForceCheckout) { throw 'This library requires checkout. Use the normal page editing and publishing workflow.' }
if ($list.EnableModeration) { throw 'Content approval is enabled. Use the existing approval workflow; this script does not approve pages.' }
if ($list.EnableMinorVersions -and "$($file.Level)" -ne 'Published') { throw 'Resolve the existing page draft before applying.' }
$app = Get-PnPApp -Identity $appId -Scope Site -Connection $Connection
if (!$app) { throw 'The existing library app must already be in the Metrics site App Catalog. No application will be created.' }
New-Item -ItemType Directory -Path $BackupDirectory -Force | Out-Null
$original = [string]$item.FieldValues.CanvasContent1
if (!$original) { throw 'Existing modern page canvas not found.' }
$before = Join-Path $BackupDirectory 'DocumentManagement-before.html'
$after = Join-Path $BackupDirectory 'DocumentManagement-after.html'
[IO.File]::WriteAllText($before,$original)
$templateName = 'DocumentManagement-results-1.6.0.html'
$templateUrl = "$site/SiteAssets/$templateName"
& node (Join-Path $PSScriptRoot 'enhance-document-panel.cjs') $before $after $templateUrl
if ($LASTEXITCODE -ne 0) { throw 'Could not generate the in-place page update.' }
$updated = [IO.File]::ReadAllText($after)
Write-Host "Original canvas and reviewable updated canvas: $BackupDirectory"
Write-Host "Minor versions: $($list.EnableMinorVersions); App Catalog version: $($app.AppCatalogVersion)"
if (!$Apply) { Write-Host 'Inspection complete; rerun with -Apply to deploy this update.'; return }
$archive = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $PackagePath))
try {
 $entry = $archive.Entries | Where-Object FullName -Match '(^|/)AppManifest.xml$' | Select-Object -First 1
 if (!$entry) { throw 'Package AppManifest.xml missing.' }
 $reader = [IO.StreamReader]::new($entry.Open())
 try { [xml]$manifest = $reader.ReadToEnd() } finally { $reader.Dispose() }
 if ($manifest.DocumentElement.GetAttribute('Version') -ne '1.6.0.0' -or $manifest.DocumentElement.GetAttribute('ProductID').Trim('{}') -ne $appId) { throw 'Expected the existing library identity, release 1.6.0.0.' }
} finally { $archive.Dispose() }
$fresh = Get-PnPFile -Url $path -AsListItem -Connection $Connection
if ([string]$fresh.FieldValues.CanvasContent1 -cne $original -or $fresh.FieldValues.Modified -ne $item.FieldValues.Modified) { throw 'Page changed during inspection. Generate a fresh plan.' }
Add-PnPApp -Path $PackagePath -Scope Site -Overwrite -Publish -Connection $Connection | Out-Null
$app = Get-PnPApp -Identity $appId -Scope Site -Connection $Connection
if ($app.CanUpgrade) { Update-PnPApp -Identity $appId -Scope Site -Connection $Connection | Out-Null }
# No Install-PnPApp: retain existing application deployment/tenant availability.
$template = Join-Path $PSScriptRoot '../../libraries/m365-profile-cards/templates/document-results.html'
Add-PnPFile -Path $template -Folder '/sites/metrics/SiteAssets' -NewFileName $templateName -Connection $Connection | Out-Null
$fresh = Get-PnPFile -Url $path -AsListItem -Connection $Connection
if ([string]$fresh.FieldValues.CanvasContent1 -cne $original) { throw 'Page changed while the package deployed. Regenerate the plan.' }
Set-PnPListItem -List SitePages -Identity $item.Id -Values @{CanvasContent1=$updated} -Connection $Connection | Out-Null
if ($list.EnableMinorVersions) {
 $file = Get-PnPFile -Url $path -AsFileObject -Connection $Connection
 $file.Publish('Document details panel 1.6.0')
 Invoke-PnPQuery -Connection $Connection
} else { Write-Host 'Major versions only: saved the page without calling File.Publish. Library settings unchanged.' }
$saved = Get-PnPFile -Url $path -AsListItem -Connection $Connection
if ([string]$saved.FieldValues.CanvasContent1 -cne $updated) { throw "Read-back mismatch. Original canvas retained at $before." }
[pscustomobject]@{Page=$path;Version=$saved.FieldValues._UIVersionString;Package='1.6.0.0';CanvasVerified=$true;Backup=$before}
Write-Host 'Configuration verified. Complete the browser/search checks in the deployment guide.'
