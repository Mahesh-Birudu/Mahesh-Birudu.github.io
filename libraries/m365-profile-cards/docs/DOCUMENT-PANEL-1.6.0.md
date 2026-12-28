# Document details panel 1.6.0

The existing shared SPFx/PnP library now exports DocumentDetailsPanel. The existing
m365-document-details custom element remains the PnP adapter. No new web part,
application identity, search schema or permissions are introduced.

The panel uses Fluent UI Panel and the same SVG artwork and circular close
control as People Directory through BrandedPanelHeader. People retains its
existing dialog lifecycle, avatar and data services.

## Public React API

Import DocumentDetailsPanel, DocumentDetailsModel, DocumentMetadataField and
defaultDocumentMetadata from src/documentDetails (also exported by the SPFx
library entry point).

```tsx
<DocumentDetailsPanel
  document={selectedDocument}
  isOpen={isOpen}
  onDismiss={() => setOpen(false)}
  headerTitle="Document details"
  panelWidth={520}
  enablePreview
  actions={{ view: true, open: true, download: true, copyLink: true }}
  metadataFields={[
    {key: 'date', label: 'Date', property: 'createdDate', format: 'resultDate'},
    {key: 'category', label: 'Document Category', property: 'category'},
    {key: 'custom', label: 'Custom value', property: 'MyManagedProperty'}
  ]}
/>
```

The document model accepts title, url, kind (Document or Page), description,
createdDate, publishedDate, modifiedDate, category, department, owner, status,
confidentiality, keywords, reviewDate, fileType, contentType, siteTitle, webUrl,
parentUrl, previewUrl, viewerUrl and properties (raw custom metadata).
Metadata property names may reference normalized model fields or properties.
Date mappings are configurable in the adapter, including future publication fields.
Review Date is independent of result date. Empty fields are omitted.

Optional favourites is a controlled adapter:
{isFavourite, onToggle(document): Promise<void> | void}. It is absent by default:
this repository has no existing document favourites service.

## PnP binding

The production template is templates/document-results.html. Keep double braces:
PnP's JSONstringify output must be encoded as an HTML attribute.

```handlebars
<m365-document-details
  data-show-summary="true"
  data-document="{{JSONstringify item}}"
  data-field-mappings="{{JSONstringify @root.properties.layoutProperties.documentFieldMappings}}"
  data-metadata-fields="{{JSONstringify @root.properties.layoutProperties.documentMetadataFields}}"
  data-options="{{JSONstringify @root.properties.layoutProperties.documentPanelOptions}}">
  <span>{{item.Title}}</span>
</m365-document-details>
```

data-document is the selected result object; field mappings map normalized model
keys to selected managed properties. data-metadata-fields accepts the metadata
array above. data-options accepts headerTitle, panelWidth, enablePreview and
actions. No executable callbacks are accepted in JSON. Existing legacy
data-title/data-url/etc. attributes remain supported.

The adapter unmounts React when disconnected. Title click, Enter and Space open
the panel and prevent navigation. Fluent UI handles focus trapping, Escape,
overlay dismissal and animation; the title regains focus after dismissal.
One open result dismisses the previous result without replacing search state.

## Exact existing identities

- Extensibility component manifest: e425e0ca-e11c-45c6-80b2-94c5e6b035ae
- SPFx solution: a1fca27b-298d-40e5-b15d-a86d6a3944db
- Release: 1.6.0.0
- Package: sharepoint/solution/m365-profile-cards.sppkg
- Entra public client (authentication only): d71821c6-06bb-493e-86fb-d872f28960e2

In PnP Results startup libraries, enable the existing e425... entry. The screenshot's
Microsoft 365 Profile Cards entry already has this ID: reuse it, updating its
display label to DevStories Search Extensibility, and do not add a second entry
with the same GUID. Its identity and other settings remain intact. If absent, the updater adds one named
DevStories Search Extensibility, enabled On. Other entries and their enabled
states remain unchanged.

## Authenticated previews and actions

Office previews use the result's ServerRedirectedEmbedURL, limited to the current
SharePoint host and native WopiFrame/Doc/embed endpoints. No public viewer is used.
PDF, TXT and raster images use the source URL. Unsupported files/pages, load
errors and a 15-second loading timeout show a fallback. A visible View action
remains available because an iframe load event cannot prove Office rendered
successfully. Tenant frame policies, permissions and sign-in may prevent previews.

View opens the server viewer URL (or Office web=1 source link); Open uses ParentLink
or the containing folder. Only these actions open tabs. Download requests the
source site's native download.aspx endpoint through a hidden iframe, including
repeat downloads; it neither creates sharing links nor bypasses access checks.
Clipboard success is confirmed only after writeText resolves; failure gives a
selectable actual source URL. Document URLs/actions are limited to the current
authenticated SharePoint host, supporting cross-site results on that host.

## Build and update

Only this combined shared/extensibility solution changed. The branding package,
header package, PnP Search binaries and filters need no rebuild or redeployment.

```powershell
Set-Location 'C:\Users\mahit\Github Backup\Mahesh-Birudu.github.io\libraries\m365-profile-cards'
npm run typecheck
npm test
npm run build
npm run package
node --test ../../scripts/search/enhance-document-panel.test.cjs
```

Use scripts/search/Update-DocumentDetailsPanel.ps1 for the existing page.
Do not run the older page-creation deployment script for this enhancement.
The updater changes only the document results template URL, selected properties,
panel options/mappings and library enablement. Queries, refiner connections,
pagination, navigation and other controls remain unchanged. It uploads a
versioned template so the previous template remains available for rollback.

The script writes before/after canvas backups, checks concurrent changes,
overwrites the existing library package in the Metrics Site App Catalog, and
upgrades the app only if CanUpgrade. It never calls Install-PnPApp or recreates a
page. Major-only Site Pages libraries are saved without File.Publish; no versioning
settings are changed. Drafts, checkouts and approval workflows require resolution
through the existing SharePoint process.

## Live acceptance checks

Local URL fixtures cover Metrics, KaveriTravels and MarcusLumber. They do not prove
live search indexing, permissions or preview availability. After deploying, test
one actual document from each site and an older document with empty metadata:

1. Record keyword, selected refiners, page number and scroll position; open/close
   titles with mouse, Enter and Space. The search state must remain unchanged.
2. Check the DevStories header, no avatar, file icon, description and metadata;
   verify Created/Published/Modified fallback and independent Review Date.
3. Check Tab/Shift+Tab trapping, Escape/close/overlay dismissal and focus return.
4. Check View, Open, repeated Download, Copy confirmation and clipboard denial.
5. Check Word, Excel, PowerPoint, PDF, raster image, TXT, unsupported type,
   missing Office embed URL, denied access and blocked/blank preview fallback.
6. Check two consecutive selections, desktop/mobile widths and independent panel
   scrolling. Check existing People panels, News, refiners and pagination.

Read-only search probe (using the existing PnP connection):

```powershell
foreach ($sourceSite in 'metrics','KaveriTravels','MarcusLumber') {
    $query = 'Path:"https://devstories.sharepoint.com/sites/' + $sourceSite + '" IsDocument:true'
    $result = Submit-PnPSearchQuery -Query $query -SelectProperties @(
        'Title','Path','IsDocument','Created','FirstPublishedDate','LastModifiedTime',
        'FileType','ContentType','SiteTitle','SPWebUrl','ParentLink',
        'ServerRedirectedEmbedURL','ServerRedirectedURL',
        'RefinableString100','RefinableString101','RefinableString102',
        'RefinableString103','RefinableString104','RefinableString105',
        'RefinableString106','RefinableDate10'
    ) -MaxResults 3 -Connection $connection
    Write-Host "$sourceSite : $($result.TotalRows) indexed results"
    $result.ResultRows | Select-Object Title,Path,Created,FirstPublishedDate,FileType,ServerRedirectedEmbedURL | Format-List
}
```

Keep backups and the previous SPPKG. To revert the page, restore only its backed-up
CanvasContent1 with Set-PnPListItem and use the same version-aware publishing
workflow. Do not restore over subsequent edits. Package downgrade requires the
existing app-catalog release process; removing the app would disrupt consumers.
