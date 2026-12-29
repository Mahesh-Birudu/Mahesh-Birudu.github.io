# Dev Stories intranet — complete setup and operations guide

This guide describes the source published with the portfolio, not a tenant provisioning service. Replace example paths with your own tenant/site. The public tour uses fictional people and deterministic stock values; it never signs in or calls Microsoft 365. GitHub publication does not deploy SharePoint packages or approve permissions.

## 1. What you are installing

| Component | Folder | Package version | Purpose |
| --- | --- | --- | --- |
| Company header, profile menu, stock, cascading navigation | extensions/m365-extensions | 1.8.15.0 | Application Customizer with modules and owner settings |
| Home carousel | webparts/carousel | 1.0.2.0 | Static page properties, inline editor, image frame and quick links |
| People profile cards | libraries/m365-profile-cards | 1.7.1.0 | PnP extensibility library, Graph profiles/photos/presence, right slide-out |
| Search filters | libraries/m365-search-filters | 1.0.14.0 | Searchable popup options, Apply/Clear and selected chips |
| Search verticals | webparts/m365-search-verticals | 1.0.1.0 | Configurable tabs and PnP dynamic-data source |
| Page Column Controller | webparts/m365-column-splitter | 2.0.15.0 | Groups existing web parts by container name and percentage |
| IT department | webparts/information-technology | 1.1.0.2 | Term-driven services, requests, workspace, health and announcements |
| Promoted Cards | webparts/promoted-cards | 1.0.1.0 | Scheduled list-driven stories |
| Shared cache | libraries/m365-cache-service | 1.0.0 | User-scoped memory cache; bundled by consumers |
| Shared brand tokens | libraries/m365-search-brand | 1.0.5 | Local package consumed by sibling projects; no SPPKG |

The validated integration target is PnP Modern Search 4.25.0, SPFx 1.23.0, React 17.0.1, TypeScript 5.8.3, Heft 1.3.3 and Node 22.x (local verification: 22.24.0). PnPjs is 4.22.0 where used. These are pinned project versions, not a recommendation to upgrade unrelated tenants to whatever is newest. Keep sibling folders together because file dependencies resolve relatively.

## 2. Prerequisites and responsibilities

- A SharePoint Online development site, tenant or site app catalog, page editing rights and site-owner access for configuration.
- An administrator who can deploy reviewed SPFx packages and approve the requested delegated Microsoft Graph access.
- A directory administrator/data owner who maintains people's organization and contact attributes.
- Node 22.x (local verification: 22.24.0) and npm 10.9.9 for reproducible builds. Heft is installed per project; do not use Gulp for these projects.
- Test first on a separate page. Keep the previous packages, page versions and Site Assets templates for rollback.

The header's native Microsoft suite-bar adapter and the column controller's page rearrangement depend on Microsoft DOM structure. They are not supported Microsoft customization APIs. The supported SPFx Top placeholder hosts the cascading menu. Organization branding is configured separately through Microsoft 365 settings. A fully flash-free first frame before SPFx loads cannot be guaranteed.

## 3. Build the complete source

Clone the repository and keep libraries/, extensions/ and webparts/ together. Each project is independently buildable. The shared brand package has no separate runtime deployment.

```powershell
cd libraries/m365-profile-cards
npm ci --legacy-peer-deps
npm run build
npm run typecheck
npm test
npm run package
```

Repeat in libraries/m365-search-filters, webparts/m365-search-verticals and extensions/m365-extensions. Build Promoted Cards and IT from their webparts folders too; IT requires the profile-card producer dependencies and shared build output. For m365-column-splitter use npm ci --legacy-peer-deps, then its typecheck/test/build/package scripts. For the carousel run the same commands in webparts/carousel. Output is each project's sharepoint/solution/*.sppkg. Use committed package-lock.json files and the supported Node line. Do not put node_modules or build intermediates into source control.

## 4. Deployment order

1. Deploy PnP Modern Search 4.25.0 from its official release to the app catalog. Verify its version before connecting these custom libraries; older 4.16 packages are not this target.
2. Deploy the profile-card and filter library SPPKGs. Keep existing IDs when upgrading so page registrations remain valid.
3. Deploy the search-vertical and column-controller SPPKGs.
4. Deploy the company-header package. Its Feature Framework custom action registers Application Customizer 35a551d5-1d37-4355-b541-97fdbcc326d5 for the installed site. Avoid duplicate manual registration. Keep all-sites availability unchecked when you intend site-scoped installation.
5. Deploy the carousel SPPKG. Install/add each app on the intended site where required. After an upgrade, check both catalog version and installed-site version.
6. If the automatic upload deployment dialog stalls, refresh the catalog, select the uploaded package and use Files → Deploy. Do not assume the uploaded version means the new assets are deployed.
7. Approve only the reviewed Graph requests below. Upload the two external templates to Site Assets, then configure pages and publish.

## 5. People data — where details actually come from

There are two separate paths. SharePoint Search discovers matching people and provides refiner values. Microsoft Graph hydrates a selected person's profile, photo and current presence. The UserProfileLinks list only drives account-menu links; it is not the employee database.

Have your directory administrator maintain the authoritative user record in Microsoft Entra ID. For synchronized accounts, change attributes in the authoritative upstream directory when appropriate. In Entra admin center, use Users → All users → select user → Properties to review job/contact information according to your permissions. Changes do not necessarily reach every Microsoft 365 service or the SharePoint search index immediately.

| Visible detail | Graph field/source | Setup note |
| --- | --- | --- |
| Name | displayName | Human-readable name; never use it as an identity key |
| Role | jobTitle | Empty values display a fallback |
| Department | department | Keep department naming consistent for filtering |
| Company | companyName | Optional organization label |
| Work email | mail, fallback userPrincipalName | Demo addresses end in example.test |
| Work telephone | businessPhones | Array; displayed numbers remain clickable |
| Mobile | mobilePhone | Optional; follow your organization's visibility policy |
| Office | officeLocation | Office label, separate from city/country |
| Location/address | streetAddress, city, state, postalCode, country | Only values populated in the directory appear |
| Portrait | Graph user photo | Missing/inaccessible images use initials |
| Availability | Graph presence | Live state, not an indexed search filter |

The provider selects these fields explicitly. Additional custom attributes, manager trees, skills, expertise or organizational charts are not automatically implemented; add the Graph projection, model and display rows deliberately if needed. Do not promise fields the tenant has not populated.

Use a stable Entra object ID, UPN or SharePoint membership claim in AccountName. The normalizer strips the membership prefix. A display name, blank identity or arbitrary profile URL is not a valid Graph user key.

## 6. Graph permissions and data handling

The profile package requests delegated User.Read.All, ProfilePhoto.Read.All and Presence.Read.All. Review these in SharePoint Admin Center → Advanced → API access with an appropriate administrator. Approval is organization-specific and is not performed by the GitHub demo. It is not an app-only directory export and no client secret belongs in this code.

The production provider uses the signed-in SPFx service scope. The shared CacheService uses tenant/authenticated-user scope and a 200-entry directory cache. Metadata and details have five-minute TTLs; photos and identity resolution have fifteen-minute TTLs; presence has a thirty-second TTL. Failed requests are evicted. Extended details load when the profile panel opens. The public portfolio swaps in a synthetic provider with no Microsoft Graph connection. A 401/403 indicates an access problem; unknown presence is not evidence that someone is offline. Respect your organization's policy on exposing mobile/address data.

## 7. Create the home page

Create or edit a modern page such as /sites/intranet/SitePages/Home.aspx. Add Dev Stories Carousel in a one-column or full-width area supported by the site. Remove unused empty sidebars only after checking their contents.

In page edit mode, site owners see the carousel's Edit control. Manage Slides (up to 12), Quick access (up to 12), then Playback. Set slide label, heading, description, image URL and alt description, button text and destination. Reorder with arrows. Supply a Background image URL to replace the packaged Dev Stories backdrop; blank uses the bundled image frame around the white panel.

Autoplay defaults off; if enabled choose 5–30 seconds. Hover/focus and pause controls stop rotation, and reduced-motion preferences are respected. Save changes in the editor, then publish the SharePoint page. Cancel discards the draft. Sample quick links are placeholders until you enter real destinations. Published readers cannot see the carousel editor.

## 8. Configure the company header and profile menu

Create a list named UserProfileLinks on the same site. Use the exact internal field names below; renaming a display label after creation does not necessarily change its internal name.

| Field | Type | Example |
| --- | --- | --- |
| Title | Single line of text | View intranet profile |
| Url | Hyperlink | Your profile/help page URL |
| GroupByText | Single line of text | Get help, or blank |

Blank GroupByText values render direct links. Repeated nonblank groups render one expandable group containing their links, in item ID order. Populate examples such as Profile, People directory and three Get help links. Give intended readers Read access to the list. Broken/unsafe URLs are omitted.

Company logo and Microsoft suite theme are organization settings, separate from the custom menu. The extension appends INTRANET beside the company logo and mounts the custom stock/profile controls in the isolated adapter. Menu links under the suite bar are configured through the right-side Edit button. Fresh installs start empty; owners may load sample links, then replace URLs before saving. Up to four levels and 150 links are supported. In the wide mega menu, main items become tabs and their immediate children become column headings. Deeper groups expand within a column. Owners can set a featured image URL, image description and menu introduction on each main item. Existing saved menus remain valid.

## 9. Owner settings and Microsoft selector recovery

Owner access is not a hardcoded group name. The extension checks Manage Web plus Manage Permissions and repeats the check before settings writes. The DevStoriesExtensionSettings list stores NavigationConfig, MenuConfig and StockConfig JSON in a Configuration multiline field. The owner migration sets unique list permissions; qualifying owner assignments retain control while non-owner write assignments are reduced to Read. Inspect the resulting ACLs and test with a real member account before production rollout. Do not manually make this list writable to members.

The profile-menu gear opens Navigation configuration. Named headings explain the Microsoft bar, brand label, native site header, app rail and hub row. Defaults include #O365_NavHeader, #O365_HeaderRightRegion, #O365_MainLink_Me, #CenterRegion, #O365_SuiteBranding_container, #O365_MainLink_TenantLogo_container, #spSiteHeader, #sp-appBar and .ms-HubNav.

Use F12 → element picker (Ctrl+Shift+C) to select the real element. Prefer a stable #id over a generated class; otherwise use a unique .class. Test targets before Save. The hub row may not exist at mobile widths. If Microsoft changes nesting rather than names, a developer may need to repair the adapter. If the menu cannot mount, an owner can repair NavigationConfig directly in the settings list. Keep a copy first. The extension property disableSuiteIntegration=true is the rollback switch for the suite adapter. Public selector configuration is cached per site to apply earlier on refresh; no profile records or secrets are stored in that cache.

## 10. Configure stock details

Select the ticker to open the stock slide-out. Owners see Configure stock API. The IBM reference feed is a public daily demo, subject to provider limits; it is not a real-time company feed. The portfolio's DVS chart is entirely fictional and makes no API request.

For your own company choose Company API/proxy, then enter company name, symbol, ISO currency, public HTTPS proxy URL and source/frequency label. Test & save validates the symbol, numeric values and dated history before persisting. The endpoint must permit CORS and return the normalized shape below. Put provider-specific mapping, private keys and authentication on your server, not in the browser or settings list.

```json
{"quote":{"symbol":"COMPANY","price":123.45,"change":1.23,"percent":1.01,"date":"2026-10-20"},"history":[{"date":"2026-10-19","close":122.22},{"date":"2026-10-20","close":123.45}]}
```

The graph and ticker reuse the normalized data. Failed validation leaves the active configuration unchanged. The source/frequency label should state any delay. The UI is informational and does not execute stock transactions.

## 11. Build the people search page

Add M365 Search Verticals, PnP Search Results and PnP Search Filters to a modern page. Use SharePoint Search as the Results data source and the Local People Results source appropriate to the PnP configuration. Select at minimum AccountName; typical fields include PreferredName, WorkEmail, JobTitle, WorkPhone, Company, UserName and Path.

Connect the query to your search box, or use Page environment → Query string → Query parameters → k with default *. With the custom verticals, the validated query template is {searchTerms} {verticals.value}. Configure each vertical value as a deliberate query restriction; a tab label alone does not create a data source. Connect Results to the custom vertical source property pnpSearchVerticalsWebPart. Ensure all Results instances have explicit connections and visibility rules.

Upload libraries/m365-profile-cards/templates/profile-cards.html to Site Assets. In Results enable extensibility library e425e0ca-e11c-45c6-80b2-94c5e6b035ae, keep the built-in library enabled, choose Custom layout and enter the external template URL. The template emits m365-profile-details with data-user-id from AccountName; React renders the card and slide-out. Enable paging, then publish.

The search index and Graph can temporarily disagree after a profile edit. Confirm the raw search result AccountName and refiner values before treating a missing result as a React defect. Account visibility and security trimming remain server responsibilities.

## 12. Connect searchable filter dropdowns

Enable filter library 9547b485-2a8a-43e9-88a4-9aa8e121d1d2 on the Search Filters web part itself. Choose M365 Soft filter panel (or use templates/soft-filters.html in Site Assets) and M365 Soft checkbox options for supported checkbox refiners. Connect Filters to the intended Results instance, and enable the reciprocal Results → Filters connection.

Configure actual refinable managed properties for Job title, Department, Company or Office. These are display labels, not guaranteed schema property names. A Graph field being visible does not make it searchable/refinable. Inspect your tenant schema, crawled-property mappings and returned refiners; use an administrator for any schema/reindex work. Use OR within one field and AND across fields for the normal directory setup. Presence is not a search refiner.

The dropdown contains option search, a scroll area sized for roughly ten rows and compact Apply/Clear buttons. Selection order remains stable. Checkbox changes are draft until Apply. Clear operates on applied filters. Removing a selected chip updates results immediately through the PnP integration. Test selection, apply, clear, chip removal, empty results, paging, query changes and browser back/forward. The optional clear-on-vertical-change flag is off in the validated site because PnP left stale refiner UI with that combination; verify the behavior in your environment.

## 13. Optional configurable columns

For a supported native layout, prefer normal SharePoint sections. The optional M365 Page Column Controller rearranges existing web-part DOM nodes; use it only after testing with your parts and native connections.

In Manage columns select actual web-part instances and enter container name, width, column order and stack order. Two parts named Filter stack in one container. Filter = 20% and Results = 80% totals 100% per unique container; the repeated Filter rows do not each consume another 20%. Names and widths are configurable, not built-in presets. Pick a visibility target and button labels. Validate narrow screens and Restore original layout. Edit mode restores native positions. Class fallbacks CanvasSection and ControlZone are configurable but cannot guarantee compatibility with future Microsoft markup.

## 14. Acceptance checklist and rollback

- Owner: configure menu, selectors, stock and carousel; publish and reload to confirm persistence.
- Member/visitor: use links, filters, people profiles and ticker; verify configuration controls and settings writes are unavailable.
- People: test complete fields, missing photos, missing optional fields, denied Graph access, presence unavailable and different identities.
- Search: verify keyword + vertical + refiner combinations, per-field OR, cross-field AND, Apply/Clear, immediate chip removal and paging.
- UI: test keyboard focus, Escape/close/backdrop behavior, mobile stacking, ten-row scrolling and reduced motion.
- Operations: confirm loaded asset hashes/installed versions after upgrades. Re-run tests on Microsoft/PnP changes.
- Recovery: restore page version for content, restore Site Assets templates, redeploy previous package and repair saved settings from your backup. Disable the DOM suite integration if Microsoft markup breaks it. No GitHub action automatically deploys to your tenant.

## 15. Troubleshooting

| Symptom | Check |
| --- | --- |
| Old UI after uploading | Catalog Deploy completed, site app upgraded, loaded asset version/hash, normal refresh |
| Blank cards or unknown custom element | Library installed, Results library GUID enabled, template URL, AccountName identity |
| Profile 401/403 | Delegated Graph approvals and signed-in user/tenant access |
| Person is searchable but details missing | Search identity versus Graph record, field projection, empty attributes |
| Updated department not in dropdown | Authoritative profile data, search indexing delay, refinable managed-property mapping |
| No portrait | Missing/inaccessible photo; initials are expected |
| Presence unavailable | Scope, unsupported account, throttling; do not label it offline automatically |
| Filter values show but results ignore them | Reciprocal PnP connections and correct Results instance |
| Header disappears after Microsoft update | Owner selector test, settings JSON repair, nesting change requiring adapter repair |
| Thin/gapped old carousel frame | Upgrade to 1.0.1.0 and deploy packaged background SVG asset |
| Owner button visible unexpectedly | Actual Manage Web/Manage Permissions rights and settings-list ACL; a group name is not the check |

## Official references

- [SPFx compatibility](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/compatibility)
- [Deploy Application Customizers](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/extensions/get-started/serving-your-extension-from-sharepoint)
- [Manage Entra user profile information](https://learn.microsoft.com/en-us/entra/fundamentals/how-to-manage-user-profile-info)
- [Microsoft Graph permissions reference](https://learn.microsoft.com/en-us/graph/permissions-reference)
- [PnP Modern Search documentation](https://microsoft-search.github.io/pnp-modern-search/)
- [PnP custom filter controls](https://microsoft-search.github.io/pnp-modern-search/extensibility/custom_filter_control/)

Source inspection and project behavior were reviewed on 2026-10-25. Administrative interfaces and provider availability can change; verify permissions and compatibility before adopting a different version.

The header mega menu in 1.8.15.0 uses a compact photo tile, grouped links, a 1200px width limit and a viewport-aware scroll area. Existing menu settings stay compatible; direct child links are grouped under Explore. Owners can replace the featured image through Edit.

The suite header displays INTRANET | Dev Stories, centers the brand-outlined native search, hides Next steps, Feedback and Help, and positions native Settings beside stock. Owners can update each corresponding Microsoft selector in Navigation configuration. Settings stays inside Microsoft's own event container.


## Intranet assistant update

The company-header package now contains the compact branded in-page chat panel with Fluent UI controls and a growing composer. Setup and security boundaries are documented in extensions/m365-extensions/docs/COPILOT-SETUP.md. Live AI replies require authorized Copilot Studio capacity; the verified tenant has no credits and paid billing remains disabled.


## Optional Promoted Cards web part

Promoted Cards is a separate list-driven web part, version **1.0.1.0**, in webparts/promoted-cards/. It is included in the refreshed complete intranet download bundle. Build and deploy its own SPPKG; follow [its setup instructions](https://github.com/Mahesh-Birudu/Mahesh-Birudu.github.io/blob/main/webparts/promoted-cards/README.md) for the PromotedCards list schema, scheduling and thumbnail URLs.


### Column controller 2.0.15.0 — per-web-part spacing

After Stack order, set independent top, bottom, left and right padding in pixels for each assigned web part (0–200). Blank keeps its existing padding; zero removes that side. Padding does not affect the controller or entire column and original styles are restored in edit/recovery mode. Under Visibility control, enable Show Restore original layout button only when needed; it is hidden by default, including existing saved configurations. Automatic edit-mode restoration remains enabled.


## Metrics site footer (1.8.15.0)

The footer is implemented as part of the existing SPFx company-header Application Customizer (version 1.8.15.0). No separate footer package is required.

Upload the Dev Stories logo to SiteAssets/Devstories.svg.

Create a SharePoint list named Footer with Title (single line of text), Sort Order (Number), URL (Hyperlink or text), and Group Header (single line of text).

Links are grouped by Group Header and ordered by Sort Order followed by item ID. Group headings are retained for accessibility but hidden visually by the existing CSS. Blank or unsafe URLs render as text.

The shared cache service caches field metadata for five minutes and list results for one minute. Cache entries are scoped to the source site and user.

Create a list named Feedback Form with Title, Feedback Rating (Number), Feedback Positives (multi-value Managed Metadata), Feedback Negatives (multi-value Managed Metadata), Feedback Comments (multiple lines of text), and Feedback PageUrl (Hyperlink or text).

Configure a Feedback term set containing Positives and Negatives parent terms with their respective child options. The feedback service discovers field internal names, term set IDs and available term labels dynamically.

The Feedback Panel uses Fluent UI React and supports five emoji ratings, multiple positive and negative selections, comments, validation and submission status.

Feedback is submitted through SPHttpClient using the SharePoint AddValidateUpdateItemUsingPath REST endpoint. The page URL excludes query parameters and fragments. SharePoint records the submitting user.

Ensure users can read Footer items and taxonomy terms, and create items in Feedback Form. Review feedback list permissions to protect submitted feedback from unauthorized access.

This source release restricts footer rendering to the configured Metrics site and its modern pages. For another site, adapt the site restriction and validate placeholder availability and page layout.

Build and package the existing company-header solution, preserving its solution and component IDs. Upload the updated SPPKG to the appropriate App Catalog and upgrade the installed application.

Validate footer positioning, responsive layout, keyboard accessibility, logo rendering, link navigation, feedback submission and the existing header before production rollout.

The public portfolio demo reuses the footer design and grouping model with fictional data. Feedback interactions are simulated locally; no SharePoint or Graph API calls are made by the demo footer.

## 16. Current search, documents and IT rollout

See [the verified December release manifest](https://github.com/Mahesh-Birudu/Mahesh-Birudu.github.io/blob/main/docs/RELEASE-2026-12.md) for all ten actual project versions. Column Controller is 2.0.15.0 and Profile Cards is 1.7.1.0. The IT solution is 1.1.0.2 (npm 1.1.2).

Keep existing page queries, refiners and column assignments. Enable the same Column Controller on News.aspx, ModernPnp.aspx, DocumentManagement.aspx and InformationTechnology.aspx. It reuses the homepage sizing, keeps the header gradient through the selected description, and restores authoring layout in edit mode. Its route scope is currently the Metrics page paths; adapt and retest that explicit scope for another site.

The reviewed News template is SiteAssets/News/news-results.html. It preserves the existing custom metadata bindings, including RefinableString54/55/59 and the configured Channel/Article Importance fields. Do not replace mappings or queries blindly. The document templates live in libraries/m365-profile-cards/templates/document-results.html and SiteAssets/InformationTechnology/document-results.html; selected properties must include Path, FileType, SPWebUrl, ServerRedirectedEmbedURL and ServerRedirectedURL. Directory templates seed the visible Search fields and provide an initial loading skeleton.

```powershell
Connect-PnPOnline -Url 'https://yourtenant.sharepoint.com/sites/intranet' -ClientId '<existing-approved-client-id>' -Interactive
# Upload only after reviewing the target site's existing configuration.
Resolve-PnPFolder -SiteRelativePath 'SiteAssets/News'
Add-PnPFile -Path './SiteAssets/News/news-results.html' -Folder 'SiteAssets/News' -NewFileName 'news-results.v20261228.html'
# Select the versioned template in the existing PnP Results custom layout; preserve its query and refiners.
Add-PnPApp -Path './m365-column-splitter.sppkg' -Scope Tenant -Overwrite -Publish
Add-PnPApp -Path './m365-profile-cards.sppkg' -Scope Tenant -Overwrite -Publish
```

These are deployment instructions, not actions performed by the portfolio. Use the existing catalog scope, inspect catalog and installed versions, update already-installed apps when required, and retain previous packages/templates for rollback. IT requires its existing My IT Requests and IT Announcements list schemas and the IT term-set properties documented in webparts/information-technology/README.md. Public demo links are synthetic substitutes for those destinations.

## 17. Preview and performance troubleshooting

For a PDF, check that the worker asset URL is flat at ClientSideAssets, returns JavaScript, and matches PDF.js 5.7.284. Verify the file response is authenticated PDF bytes rather than a sign-in page. Retry is bounded; document switching cancels work. For Office, check security-trimmed Search viewer fields and try the native View link. Iframe transport success alone does not prove document rendering. A Graph file-preview fallback may need separately approved delegated file permissions; the standard package does not request those scopes automatically.

CacheService is memory-only, scoped by tenant/authenticated user, with separate profile/photo/presence TTLs and failed-request eviction. Do not persist document bytes or temporary preview URLs in localStorage. Seed name/job/department from Search rather than waiting for Graph; fetch extended details when the profile opens. In public previews, APIs and authentication are mocked and Office is a labeled simulation.

## 18. Validation status and limits

Five live pages were inspected read-only on 2026-12-28. Profile slide-out and TXT rendering were observed. A complete live PDF/Office retest was not performed in this review. The public demo cannot establish tenant permissions, search indexing, real presence, Graph throttling or Office embedding compatibility. Run the repository checks and repeat acceptance with an authenticated restricted account after an authorized SharePoint deployment. No SharePoint deployment is part of publishing this portfolio.

