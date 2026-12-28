#requires -Version 7.4
#requires -Modules PnP.PowerShell
[CmdletBinding()]
param(
    [string]$ConfigPath = (Join-Path $PSScriptRoot 'document-management.config.json'),
    [string]$PackagePath,
    [string]$HeaderPackagePath,
    [string]$ClientId,
    [switch]$Apply,
    [switch]$UpdateExistingDocumentPage,
    [string]$BackupDirectory = (Join-Path ([IO.Path]::GetTempPath()) ('DevStories-search-' + (Get-Date -Format 'yyyyMMdd-HHmmss')))
)
$ErrorActionPreference = 'Stop'
$config = Get-Content -Raw -LiteralPath $ConfigPath | ConvertFrom-Json
if ($ClientId) { $connection = Connect-PnPOnline -Url $config.siteUrl -Tenant $config.tenant -ClientId $ClientId -DeviceLogin -ReturnConnection }
else { $connection = Get-PnPConnection }
if (!$connection -or $connection.Url.TrimEnd('/') -ne $config.siteUrl.TrimEnd('/')) { throw 'Connect to the configured Metrics site in this PowerShell session first.' }
New-Item -ItemType Directory -Path $BackupDirectory -Force | Out-Null
$sitePath = ([Uri]$config.siteUrl).AbsolutePath.TrimEnd('/')
function Get-PageSnapshot([string]$Name) {
    $item = Get-PnPFile -Url "$sitePath/SitePages/$Name" -AsListItem -Connection $connection
    $fields = $item.FieldValues
    if (!$fields.CanvasContent1) { throw "No modern-page canvas found on $Name." }
    [pscustomobject]@{ itemId = $item.Id; title = $fields.Title;
        canvasJson = $fields.CanvasContent1; description = $fields.Description; promotedState = $fields.PromotedState;
        version = $fields._UIVersionString; modified = "$($fields.Modified)" }
}
$snapshots = [ordered]@{ people = Get-PageSnapshot $config.peoplePage; news = Get-PageSnapshot $config.newsPage }
$existing = Get-PnPListItem -List SitePages -Query "<View><Query><Where><Eq><FieldRef Name='FileLeafRef'/><Value Type='Text'>$($config.documentPage)</Value></Eq></Where></Query></View>" -Connection $connection
if ($existing) {
    if (!$UpdateExistingDocumentPage) { throw 'DocumentManagement.aspx already exists. Inspect it and explicitly use -UpdateExistingDocumentPage to update it.' }
    $snapshots.document = Get-PageSnapshot $config.documentPage
}
$inputPath = Join-Path $BackupDirectory 'original-pages.json'
$planPath = Join-Path $BackupDirectory 'provisioning-plan.json'
$snapshots | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $inputPath -Encoding utf8
& node (Join-Path $PSScriptRoot 'search-pages.cjs') $inputPath $ConfigPath $planPath
if ($LASTEXITCODE -ne 0) { throw 'Could not prepare a plan from the existing search pages. No pages were changed.' }
$plan = Get-Content -Raw -LiteralPath $planPath | ConvertFrom-Json
Write-Host "Reviewable page plan and original configuration: $BackupDirectory"
if (!$Apply) { Write-Host 'Read-only inspection completed. Use -Apply and the newly built package path to deploy.'; return }
# Reject old packages; a failed build must never deploy previously generated artifacts.
function Assert-PackageVersion([string]$Path, [string]$Version) {
    if (!$Path -or !(Test-Path -LiteralPath $Path -PathType Leaf)) { throw "Supply the newly built package for release $Version." }
    $archive = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Path))
    try {
        $manifest = $archive.Entries | Where-Object FullName -Match '(^|/)AppManifest.xml$' | Select-Object -First 1
        if (!$manifest) { throw 'The package has no AppManifest.xml.' }
        $reader = [IO.StreamReader]::new($manifest.Open())
        try { [xml]$appManifest = $reader.ReadToEnd() } finally { $reader.Dispose() }
        if ($appManifest.DocumentElement.GetAttribute('Version') -ne $Version) { throw "The package is not release $Version." }
    } finally { $archive.Dispose() }
}
Assert-PackageVersion $PackagePath '1.5.3.0'
Assert-PackageVersion $HeaderPackagePath '1.8.15.0'
foreach ($key in $snapshots.Keys) {
    if ($snapshots[$key].version -notmatch '\.0$') { throw "The $key source page has unpublished changes. Publish or resolve them before applying this plan." }
}
$selected = @('Title','Path','IsDocument') + @($config.dateProperties.PSObject.Properties.Value) + @($config.fields.PSObject.Properties.Value)
$probe = Submit-PnPSearchQuery -Query $config.contentQuery -SourceId $config.resultSourceId -SelectProperties $selected -Refiners (($config.refiners.property) -join ',') -MaxResults 5 -Connection $connection
$probeRows = @($probe.ResultRows | Where-Object { $_.Path } | ForEach-Object {
    $row = [ordered]@{}
    foreach ($property in $selected) { $row[$property] = $_[$property] }
    $row
})
@{ query=$config.contentQuery; totalRows=@($probe.TotalRows)[0]; rows=$probeRows } | ConvertTo-Json -Depth 15 | Set-Content -LiteralPath (Join-Path $BackupDirectory 'search-probe.json') -Encoding utf8
$templatePath = Join-Path $PSScriptRoot '../../libraries/m365-profile-cards/templates/document-results.html'
$template = Get-Content -Raw -LiteralPath $templatePath
$fieldDefaults = @{ description='IntranetDescription';category='IntranetCategory';department='IntranetDepartment';owner='IntranetOwner';status='IntranetStatus';confidentiality='IntranetConfidentiality';keywords='IntranetKeywords';reviewDate='IntranetReviewDate' }
foreach ($key in $fieldDefaults.Keys) { $template = $template.Replace('{{item.'+$fieldDefaults[$key]+'}}', '{{item.'+$config.fields.$key+'}}') }
$template = $template.Replace('{{item.Created}}', '{{item.'+$config.dateProperties.created+'}}')
$template = $template.Replace('{{item.FirstPublishedDate}}', '{{item.'+$config.dateProperties.published+'}}')
$template = $template.Replace('{{item.LastModifiedTime}}', '{{item.'+$config.dateProperties.modified+'}}')
function Publish-SearchPage([string]$Name) {
    $file = Get-PnPFile -Url "$sitePath/SitePages/$Name" -AsFileObject -Connection $connection
    $file.Publish('Document Management search navigation and configuration')
    Invoke-PnPQuery -Connection $connection
}
# Recheck original source versions immediately before the first write.
foreach ($page in $plan.pages) {
    $now = Get-PageSnapshot $page.page
    if ($now.canvasJson -cne $page.original.canvasJson -or $now.modified -ne $page.original.modified) { throw "$($page.page) changed since inspection. Generate a new plan." }
}
if ($snapshots.document) {
    $now = Get-PageSnapshot $config.documentPage
    if ($now.canvasJson -cne $snapshots.document.canvasJson) { throw 'Document Management changed since inspection. Generate a new plan.' }
}
$changed = [Collections.Generic.List[object]]::new()
function Update-ExistingApp([string]$Identity, [string]$Scope) {
    $app = Get-PnPApp -Identity $Identity -Scope $Scope -Connection $connection
    if (!$app) { throw "App $Identity was not found in the $Scope catalog after publishing." }
    if (!$app.InstalledVersion -or "$($app.InstalledVersion)" -eq '0.0.0.0') {
        Install-PnPApp -Identity $Identity -Scope $Scope -Wait -Connection $connection | Out-Null
    } elseif ($app.CanUpgrade) {
        Update-PnPApp -Identity $Identity -Scope $Scope -Connection $connection | Out-Null
    }
}
try {
    # Same active Metrics site-app-catalog process documented for the existing profile library.
    Add-PnPApp -Path $PackagePath -Scope Site -Overwrite -Publish -Connection $connection | Out-Null
    Update-ExistingApp 'a1fca27b-298d-40e5-b15d-a86d6a3944db' 'Site'
    # Retain the existing header/customizer registration and all existing permissions.
    Add-PnPApp -Path $HeaderPackagePath -Scope Tenant -Overwrite -Publish -Connection $connection | Out-Null
    Update-ExistingApp 'b823ce09-3f1a-48c4-b960-3b6d63536de9' 'Tenant'
    Add-PnPFile -Content $template -Folder "$sitePath/SiteAssets" -FileName 'DocumentManagement-results.html' -Connection $connection | Out-Null
    if (!$plan.existingDocument) {
        Copy-PnPFile -SourceUrl "$sitePath/SitePages/$($config.newsPage)" -TargetUrl "$sitePath/SitePages/$($config.documentPage)" -Force -Connection $connection
    }
    $target = Get-PnPFile -Url "$sitePath/SitePages/$($config.documentPage)" -AsListItem -Connection $connection
    Set-PnPListItem -List SitePages -Identity $target.Id -Values @{Title=$config.title;Description=$config.description;PromotedState=0;CanvasContent1=$plan.document.canvasContent} -Connection $connection | Out-Null
    foreach ($page in $plan.pages) {
        $changed.Add($page)
        Set-PnPListItem -List SitePages -Identity $page.itemId -Values @{CanvasContent1=$page.canvasContent} -Connection $connection | Out-Null
    }
    Publish-SearchPage $config.documentPage
    foreach ($page in $plan.pages) { Publish-SearchPage $page.page }
    foreach ($page in @($plan.pages) + @($plan.document)) {
        $saved = Get-PageSnapshot $page.page
        $expected = $page.canvasContent
        $actual = $saved.canvasJson
        if ($actual -cne $expected) { throw "Read-back verification failed for $($page.page)." }
    }
    Write-Host "Published and verified page configuration: $($config.siteUrl)/SitePages/$($config.documentPage)"
    Write-Host 'Finish live desktop/mobile checks: all three tabs, native keyword search, filters, pagination, document slide-out, and People/News regression checks.'
} catch {
    foreach ($page in $changed) {
        try { Set-PnPListItem -List SitePages -Identity $page.itemId -Values @{CanvasContent1=$page.original.canvasJson} -Connection $connection | Out-Null; Publish-SearchPage $page.page }
        catch { Write-Warning "Could not restore $($page.page). Restore the original-pages.json backup in $BackupDirectory." }
    }
    if ($snapshots.document) {
        try { Set-PnPListItem -List SitePages -Identity $target.Id -Values @{CanvasContent1=$snapshots.document.canvasJson;Title=$snapshots.document.title;Description=$snapshots.document.description;PromotedState=$snapshots.document.promotedState} -Connection $connection | Out-Null; Publish-SearchPage $config.documentPage }
        catch { Write-Warning 'Could not restore the previous Document Management canvas. Use the saved backup.' }
    }
    throw
}
