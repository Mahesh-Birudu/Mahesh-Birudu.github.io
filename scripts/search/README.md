# Document Management search provisioning

> Historical provisioning tools: the original create-page script pins Profile Cards 1.5.3.0 and Header 1.8.15.0; the panel-update script targets its named 1.6.0 template. They are not general-purpose upgraders for the current 1.7.1.0 library. For an existing page, follow the [current setup and upgrade guide](../../docs/INTRANET-SETUP.md), keep page/query configuration, and upload the current package to the existing catalog scope. The strict historical version checks are intentionally retained.

For the existing page's 1.6.0 panel enhancement, use
Update-DocumentDetailsPanel.ps1 and enhance-document-panel.cjs. These update
only the existing document results configuration. See the library's
docs/DOCUMENT-PANEL-1.6.0.md. Do not rerun page creation for that enhancement.

This extends the existing DevStories search pages. The source base is the latest local repository in `C:\Users\mahit\Github Backup\Mahesh-Birudu.github.io`; older Codex copies were compared before editing. No earlier page provisioning script was found in the inspected local copies, so this script reads the actual current page canvases instead of recreating their layout from assumptions.

`search-pages.cjs` adds a Document Management link to the existing All people/News navigation and clones the News canvas for DocumentManagement.aspx. It preserves the existing section positions, Show/Hide filters control, custom M365 filters, native keyword DynamicProperty, filter/result references, paging configuration, typography and responsive layout controls. It refuses unknown or disconnected source configurations. Every original control except the navigation is compared before producing the plan.

The new page changes its title, description, selected result properties, content query, custom result template and text refiners. The existing Pages are only changed to add the navigation link. The header extension's existing routing function is extended so keyword searches on DocumentManagement.aspx remain there; People and News routing remains the same.

## Configuration

`document-management.config.json` contains the destination URL, document content-type query, date properties and the aliases found in the user's IntranetSearchConfig.xml export. Confirm the content query and aliases against the live tenant search probe. The script does not import or modify search schema.

Text refiners: Category, Department, Owner, Status, Confidentiality and Keywords. Description is rendered as content. Review Date is shown in the slide-out and is never interpreted as publication metadata. The existing custom filter panel's date-range limitations are retained; this change does not introduce a new date-range filter implementation.

Dates are configurable: documents use Created, pages use FirstPublishedDate, and both fall back to LastModifiedTime. The UI labels the selected date Created, Published or Modified accordingly.

## Build

Use the repository's existing Node 22/SPFx 1.23/Heft process for both affected projects:

```powershell
Set-Location libraries/m365-profile-cards
npm ci
npm run typecheck
npm test
npm run build
npm run package

Set-Location ../../extensions/m365-extensions
npm ci
npm run typecheck
npm test
npm run build
npm run package
```

From the repository root, run `node --test scripts/search/search-pages.test.cjs`. The plan tests cover unchanged People/News controls, native keyword/filter/pagination connections, navigation idempotency, and unsupported-layout rejection. Tests use representative saved configuration shapes; they are not a substitute for reading the actual live page.

Expected new packages are profile library **1.5.3.0** and header **1.8.15.0**. Do not deploy old SPPKGs left by failed builds. The deployment script checks the AppManifest version of each supplied package.

## Inspect and deploy

Use an existing PnP connection in the same PowerShell session, or pass the application's public client ID with `-ClientId` for device-code authentication, which was verified against DevStories during implementation. Do not place credentials in source files. The supplied DevStories client ID is `d71821c6-06bb-493e-86fb-d872f28960e2`.

```powershell
# Run from the repository root. This exports originals and a plan without modifying pages.
./scripts/search/Deploy-DocumentManagement.ps1 -ClientId 'd71821c6-06bb-493e-86fb-d872f28960e2'

# Apply after successful production builds and inspection of the generated plan.
./scripts/search/Deploy-DocumentManagement.ps1 `
  -ClientId 'd71821c6-06bb-493e-86fb-d872f28960e2' `
  -PackagePath './libraries/m365-profile-cards/sharepoint/solution/m365-profile-cards.sppkg' `
  -HeaderPackagePath './extensions/m365-extensions/sharepoint/solution/m365-company-header.sppkg' `
  -Apply
```

Confirm the actual header SPPKG filename in `extensions/m365-extensions/config/package-solution.json`; use that path if it differs from the example. Existing DocumentManagement.aspx is not overwritten without the explicit `-UpdateExistingDocumentPage` switch.

Original canvases and the plan are saved to a timestamped temporary directory (or `-BackupDirectory`). The script refuses unpublished source pages and rechecks them before writing. It deploys the existing profile solution through the active Metrics site catalog and the existing header solution through the tenant catalog, preserving identities, customizer registration, and permissions. It uploads DocumentManagement-results.html to SiteAssets, clones the existing page, updates navigation, publishes, and reads back the canvases. If page updates fail, it attempts to restore original navigation canvases. A newly created document page is retained for inspection on failure rather than deleted. Catalog package updates are not automatically rolled back.

## Live checks still required after deployment

- Navigate among All people, News, and Document Management; confirm active tab colors/icons.
- Verify native keyword Enter and the search button stay on the selected content page.
- Confirm document metadata, date labels/fallbacks, dividers, empty results and paging.
- Open/close the document slide-out by mouse and keyboard; verify Escape and focus restoration.
- Apply, clear and combine refiners; check counts and pagination after filtering.
- Inspect desktop and mobile widths, Show/Hide filters, drawer focus and content spacing.
- Recheck People cards/profile slide-out and News queries/cards/refiners.

API references: [PnP SearchQuery](https://pnp.github.io/powershell/cmdlets/Submit-PnPSearchQuery.html), [SharePoint search schema](https://learn.microsoft.com/en-us/sharepoint/manage-search-schema).
