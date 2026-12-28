#requires -Version 7.4
#requires -Modules PnP.PowerShell
[CmdletBinding()]
param([string]$SiteUrl='https://devstories.sharepoint.com/sites/metrics',[string]$PageName='ModernPnp.aspx',[string]$ResultsInstanceId,[string]$ClientId,[string]$PackagePath=(Join-Path $PSScriptRoot '../../libraries/m365-profile-cards/sharepoint/solution/m365-profile-cards.sppkg'),[switch]$Apply,[switch]$Publish)
$ErrorActionPreference='Stop'
if($ClientId){$connection=Connect-PnPOnline -Url $SiteUrl -Tenant devstories.onmicrosoft.com -ClientId $ClientId -DeviceLogin -ReturnConnection}else{$connection=Get-PnPConnection}
if(!$connection -or $connection.Url.TrimEnd('/') -ne $SiteUrl.TrimEnd('/')){throw 'Connect to the Metrics site in this PowerShell process first.'}
$path=([Uri]$SiteUrl).AbsolutePath.TrimEnd('/')
$backup=Join-Path ([IO.Path]::GetTempPath()) ('DevStories-directory-'+(Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $backup -Force|Out-Null
$item=Get-PnPFile -Url "$path/SitePages/$PageName" -AsListItem -Connection $connection
$original=$item.FieldValues.CanvasContent1
$original|Set-Content (Join-Path $backup 'original-canvas.txt')
& node (Join-Path $PSScriptRoot 'enhance-directory.cjs') (Join-Path $backup 'original-canvas.txt') $SiteUrl (Join-Path $backup 'plan.json') $ResultsInstanceId
if($LASTEXITCODE -ne 0){throw 'Could not safely prepare the employee-page plan. No site changes made.'}
$plan=Get-Content (Join-Path $backup 'plan.json') -Raw|ConvertFrom-Json
Get-PnPFile -Url (([Uri]$plan.templateUrl).AbsolutePath) -AsString -Connection $connection|Set-Content (Join-Path $backup 'original-template.html')
Write-Host "Review plan and backups: $backup"
Write-Host "Existing template target: $($plan.templateUrl)"
if(!$Apply){Write-Host 'Read-only inspection complete. Use -Apply to deploy only profile cards and update this existing page/template.';return}
if($item.FieldValues._UIVersionString -notmatch '\.0$'){throw 'Resolve unpublished page changes before updating this existing page.'}
$archive=[IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $PackagePath))
try{$entry=$archive.Entries|Where-Object FullName -eq 'AppManifest.xml';$reader=[IO.StreamReader]::new($entry.Open());try{[xml]$manifest=$reader.ReadToEnd()}finally{$reader.Dispose()};if($manifest.DocumentElement.GetAttribute('Version') -ne '1.7.0.0' -or $manifest.DocumentElement.GetAttribute('ProductID') -ne 'a1fca27b-298d-40e5-b15d-a86d6a3944db'){throw 'Supply the newly built m365-profile-cards 1.7.0.0 package.'}}finally{$archive.Dispose()}
$now=Get-PnPFile -Url "$path/SitePages/$PageName" -AsListItem -Connection $connection
if($now.FieldValues.CanvasContent1 -cne $original -or "$($now.FieldValues.Modified)" -ne "$($item.FieldValues.Modified)"){throw 'The page changed since inspection. Generate a new plan.'}
# Existing site App Catalog mechanism; no tenant-wide permissions/search/branding settings are changed.
Add-PnPApp -Path $PackagePath -Scope Site -Overwrite -Publish -Connection $connection|Out-Null
$app=Get-PnPApp -Identity 'a1fca27b-298d-40e5-b15d-a86d6a3944db' -Scope Site -Connection $connection
if(!$app.InstalledVersion -or "$($app.InstalledVersion)" -eq '0.0.0.0'){Install-PnPApp -Identity $app.Id -Scope Site -Wait -Connection $connection|Out-Null}elseif($app.CanUpgrade){Update-PnPApp -Identity $app.Id -Scope Site -Connection $connection|Out-Null}
$template=Get-Content (Join-Path $PSScriptRoot '../../libraries/m365-profile-cards/templates/profile-cards.html') -Raw
Add-PnPFile -Content $template -Folder $plan.templateFolder -FileName $plan.templateFile -Connection $connection|Out-Null
Set-PnPListItem -List SitePages -Identity $item.Id -Values @{CanvasContent1=$plan.canvasContent} -Connection $connection|Out-Null
$saved=Get-PnPFile -Url "$path/SitePages/$PageName" -AsListItem -Connection $connection
if($saved.FieldValues.CanvasContent1 -cne $plan.canvasContent){throw "Page read-back mismatch. Backups are in $backup. Do not publish until reviewed."}
if($Publish){Set-PnPPage -Identity $PageName -Publish -Connection $connection|Out-Null}
Write-Host "Updated existing employee directory. Validate desktop/mobile, cold/warm cache, filters, pagination, verticals, edit/read and slide-outs: $SiteUrl/SitePages/$PageName"
