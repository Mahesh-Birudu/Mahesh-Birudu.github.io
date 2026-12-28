#requires -Version 7.4
#requires -Modules PnP.PowerShell
[CmdletBinding()]
param([string]$SiteUrl='https://devstories.sharepoint.com/sites/metrics',[string]$ClientId,[string]$DepartmentManagedProperty,[switch]$Apply,[switch]$Publish)
$ErrorActionPreference='Stop'
$project=Split-Path $PSScriptRoot -Parent
$repo=Resolve-Path (Join-Path $project '../..')
$name='InformationTechnology.aspx'
$componentId='f1b3c6c9-1fba-4961-b673-94b78d09691c'
$solutionId='da5d6124-f0e6-480b-a878-ab270da9cb08'
if($ClientId){$c=Connect-PnPOnline -Url $SiteUrl -Tenant devstories.onmicrosoft.com -ClientId $ClientId -DeviceLogin -ReturnConnection}else{$c=Get-PnPConnection}
if(!$c -or $c.Url.TrimEnd('/') -ne $SiteUrl.TrimEnd('/')){throw 'Connect to the Metrics site using Connect-PnPOnline first.'}
$path=([Uri]$SiteUrl).AbsolutePath.TrimEnd('/')
$work=Join-Path $project 'temp/it-deployment';New-Item -ItemType Directory -Path $work -Force|Out-Null
$requestFields=@('Title','RequestID','RequestType','RequestedBy','RequestStatus','Priority','RequestDescription','AssignedTo','AssignedItem','AssetID','RequestedDate','ResolvedDate','ResolutionComments')
$announcementFields=@('Title','ActivityID','ActivityType','AnnouncementImage','ActivityDescription','AffectedRegions','AffectedServices','StartDate','ExpectedCompletionDate','ActualCompletionDate','ActivityStatus','ServiceHealthStatus','ImpactDescription','LastUpdated','EmailMessageID','ConversationID','SourceEmail')
foreach($entry in @(@{List='My IT Requests';Fields=$requestFields},@{List='IT Announcements';Fields=$announcementFields})){
 $fields=Get-PnPField -List $entry.List -Connection $c
 foreach($field in $entry.Fields){if($field -notin $fields.InternalName){throw "Missing existing field $($entry.List).$field"}}
}
$requests=Get-PnPListItem -List 'My IT Requests' -PageSize 500 -Fields $requestFields -Connection $c
$announcements=Get-PnPListItem -List 'IT Announcements' -PageSize 500 -Fields $announcementFields -Connection $c
$me=Get-PnPProperty -ClientObject (Get-PnPWeb -Connection $c) -Property CurrentUser -Connection $c
$personal=@($requests|Where-Object {$_.FieldValues.RequestedBy.LookupId -eq $me.Id})
$open=@($personal|Where-Object {$_.FieldValues.RequestStatus -in @('Submitted','In Progress')}).Count
$pending=@($personal|Where-Object {$_.FieldValues.RequestStatus -in @('Pending Approval','Approved')}).Count
$resolved=@($personal|Where-Object {$_.FieldValues.RequestStatus -in @('Resolved','Completed')}).Count
Write-Host "Current-user requests: $($personal.Count); open=$open pending=$pending resolved=$resolved. Announcements: $(@($announcements).Count)"
$termGroup = Get-PnPTermGroup -Identity 'Channel' -Connection $c

$terms = @(
    Get-PnPTermSet -TermGroup $termGroup.Id -Connection $c |
    Where-Object Name -eq 'IT'
)

if ($terms.Count -ne 1) {
    throw 'Unable to resolve the unique IT term set.'
}

$itTerms = @(
    Get-PnPTerm `
        -TermGroup $termGroup.Id `
        -TermSet $terms[0].Id `
        -Connection $c
)

if ($itTerms.Count -eq 0) {
    throw 'No IT service terms found.'
}

$props = @{
    termSet = "$($terms[0].Id)"
    parentTerm = ''
}

Write-Host "IT term set: $($terms[0].Id)" -ForegroundColor Green
Write-Host "IT service terms: $($itTerms.Count)" -ForegroundColor Green

# Use actual list forms instead of assuming their URL names.
$props.requestsViewAll=([Uri]::new([Uri]$SiteUrl,(Get-PnPList -Identity 'My IT Requests' -Includes DefaultViewUrl -Connection $c).DefaultViewUrl)).AbsoluteUri
$props.announcementsViewAll=([Uri]::new([Uri]$SiteUrl,(Get-PnPList -Identity 'IT Announcements' -Includes DefaultViewUrl -Connection $c).DefaultViewUrl)).AbsoluteUri
$knowledge=$null
try{
 $ct=@(Get-PnPContentType -Connection $c|Where-Object Name -eq 'IntranetDocuments')
 if($ct.Count -ne 1){throw 'The actual IntranetDocuments content type ID could not be uniquely verified.'}
 $departmentFields=@(Get-PnPField -Connection $c|Where-Object {$_.InternalName -eq 'IntranetDepartment'})
 if($departmentFields.Count -ne 1){throw 'Verify the Department site column and pass a mapped managed property after inspecting the schema.'}
 $schema=[string](Get-PnPSearchConfiguration -Scope Site -Connection $c)
 $schema|Set-Content (Join-Path $work 'search-schema.xml')
 $config=Get-Content (Join-Path $repo 'scripts/search/document-management.config.json') -Raw|ConvertFrom-Json
 if(!$DepartmentManagedProperty){$DepartmentManagedProperty=$config.fields.department}
 if($DepartmentManagedProperty -notmatch '^[A-Za-z][A-Za-z0-9_]*$'){throw 'Invalid managed property name.'}
  # Validate the managed property using actual search results.
 $query = 'ContentTypeId:' + $ct[0].StringId +
          '* AND ' + $DepartmentManagedProperty + ':"IT"'

 $probe = Submit-PnPSearchQuery `
     -Query $query `
     -SelectProperties @(
         'Title',
         'Path',
         'ContentTypeId',
         $DepartmentManagedProperty
     ) `
     -MaxResults 5 `
     -Connection $c

 $probe | ConvertTo-Json -Depth 12 |
     Set-Content (Join-Path $work 'search-probe.json')

 if ($probe.TotalRows -lt 1) {
     throw 'No indexed IT documents found for live search validation.'
 }

 foreach ($row in $probe.ResultRows) {
     if ($row[$DepartmentManagedProperty] -ne 'IT') {
         throw 'Unexpected Department value in search results.'
     }

     if (-not ([string]$row['ContentTypeId']).StartsWith(
         $ct[0].StringId,
         [System.StringComparison]::OrdinalIgnoreCase
     )) {
         throw 'Unexpected content type in search results.'
     }
 }

 Write-Host "Managed property verified: $DepartmentManagedProperty" -ForegroundColor Green
 Write-Host "Indexed IT documents: $($probe.TotalRows)" -ForegroundColor Green

 $source=Get-PnPFile -Url "$path/SitePages/DocumentManagement.aspx" -AsListItem -Connection $c
 $source.FieldValues.CanvasContent1|Set-Content (Join-Path $work 'source-canvas.txt')
 & node (Join-Path $PSScriptRoot 'prepare-knowledge-hub.cjs') (Join-Path $work 'source-canvas.txt') (Join-Path $work 'knowledge.json')
 if($LASTEXITCODE -ne 0){throw 'Could not reuse the existing Document Management controls.'}
 $knowledge=Get-Content (Join-Path $work 'knowledge.json') -Raw|ConvertFrom-Json -AsHashtable
 $rp=$knowledge.results.properties
 $rp.dataSourceProperties.queryTemplate='{searchTerms} ('+$query+')'
 $rp.useDefaultQueryText=$true;$rp.defaultQueryText='*';$rp.useInputQueryText=$true
 $rp.useVerticals=$false;$rp.selectedVerticalKeys=@()
 $rp.externalTemplateUrl="$SiteUrl/SiteAssets/InformationTechnology/document-results.html"
 $rp.inlineTemplateContent='';$rp.selectedLayoutKey='ResultsCustom';$rp.layoutRenderType='Handlebars'
 $rp.dataSourceProperties.selectedProperties=@($rp.dataSourceProperties.selectedProperties)+@('FileType','LastModifiedTime',$DepartmentManagedProperty)|Select-Object -Unique
 $knowledge.filters.properties.filtersConfiguration=@($knowledge.filters.properties.filtersConfiguration|Where-Object {$_.filterName -ne 'Department' -and $_.displayName -ne 'Department'})
 Write-Host "Verified Knowledge Hub query: $query. Indexed rows: $($probe.TotalRows)"
}catch{Write-Warning "Knowledge Hub deferred: $($_.Exception.Message)";$knowledge=$null}
if(!$Apply){Write-Host 'Read-only preflight finished. Use -Apply to deploy only this solution and create the new draft page.';return}
$package=Join-Path $project 'sharepoint/solution/information-technology.sppkg'
if(!(Test-Path $package)){throw 'Build and package the new solution first.'}
if(Get-PnPPage -Identity $name -Connection $c -ErrorAction SilentlyContinue){throw 'InformationTechnology.aspx already exists. Inspect it before any update; this script will not overwrite it.'}
Add-PnPApp -Path $package -Scope Site -Overwrite -Publish -Connection $c|Out-Null
$app=Get-PnPApp -Identity $solutionId -Scope Site -Connection $c
if(!$app.InstalledVersion -or "$($app.InstalledVersion)" -eq '0.0.0.0'){Install-PnPApp -Identity $solutionId -Scope Site -Wait -Connection $c|Out-Null}elseif($app.CanUpgrade){Update-PnPApp -Identity $solutionId -Scope Site -Connection $c|Out-Null}
$folder=Resolve-PnPFolder -SiteRelativePath 'SiteAssets/InformationTechnology' -Connection $c
foreach($file in @('document-results.html','information-technology.css')){Add-PnPFile -Path (Join-Path $repo "SiteAssets/InformationTechnology/$file") -Folder "$path/SiteAssets/InformationTechnology" -Connection $c|Out-Null}
$page=Add-PnPPage -Name $name -Title 'Information Technology' -LayoutType Article -Connection $c
Add-PnPPageSection -Page $name -SectionTemplate OneColumn -Order 1 -Connection $c
Add-PnPPageWebPart -Page $name -Component $componentId -Section 1 -Column 1 -WebPartProperties ($props|ConvertTo-Json -Depth 10) -Connection $c
if($knowledge){
 Add-PnPPageSection -Page $name -SectionTemplate TwoColumnLeft -Order 2 -Connection $c
 Add-PnPPageWebPart -Page $name -Component $knowledge.filters.id -Section 2 -Column 1 -WebPartProperties ($knowledge.filters.properties|ConvertTo-Json -Depth 100) -Connection $c
 Add-PnPPageWebPart -Page $name -Component $knowledge.results.id -Section 2 -Column 2 -WebPartProperties ($knowledge.results.properties|ConvertTo-Json -Depth 100) -Connection $c
 $targetItem=Get-PnPFile -Url "$path/SitePages/$name" -AsListItem -Connection $c
 $targetItem.FieldValues.CanvasContent1|Set-Content (Join-Path $work 'new-canvas.txt')
 $knowledge|ConvertTo-Json -Depth 100|Set-Content (Join-Path $work 'configured-knowledge.json')
 & node (Join-Path $PSScriptRoot 'connect-knowledge-hub.cjs') (Join-Path $work 'new-canvas.txt') (Join-Path $work 'configured-knowledge.json') (Join-Path $work 'connected-canvas.txt')
 if($LASTEXITCODE -ne 0){throw 'Draft exists, but PnP connections could not be verified. Inspect before publishing.'}
 $connected=Get-Content (Join-Path $work 'connected-canvas.txt') -Raw
 Set-PnPListItem -List SitePages -Identity $targetItem.Id -Values @{CanvasContent1=$connected} -Connection $c|Out-Null
 $readback=Get-PnPFile -Url "$path/SitePages/$name" -AsListItem -Connection $c
 if($readback.FieldValues.CanvasContent1 -cne $connected){throw 'Knowledge Hub canvas read-back failed.'}
}
$saved=Get-PnPPageComponent -Page $name -Connection $c
if(@($saved|Where-Object {$_.WebPartId -eq $componentId}).Count -ne 1){throw 'Read-back failed: expected one Information Technology web part.'}
Write-Host "Draft created and web-part presence verified: $SiteUrl/SitePages/$name"
Write-Host 'Validate current-user data, actual announcement images, responsive layout, term properties, slide-outs, document previews and Copy Link in the browser.'
Write-Host 'Native search must be configured for this page using the existing site search owner; do not change tenant/site search routing for this POC. Existing q/k query-string connection is retained from Document Management.'
if($Publish){Set-PnPPage -Identity $name -Publish -Connection $c|Out-Null;Write-Host 'Page published. Browser acceptance remains required.'}
