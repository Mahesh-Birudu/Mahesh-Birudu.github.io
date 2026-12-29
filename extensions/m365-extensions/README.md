> Current package: 1.8.15.0. Versioned feature headings below describe historical additions; see docs/RELEASE-2026-12.md for current suite versions.

# Dev Stories extensions

## Metrics site footer — version 1.8.12.0

The existing Application Customizer also renders a responsive Bottom-placeholder footer on modern Metrics pages. Its logo is `/sites/metrics/SiteAssets/Devstories.svg`. The `Footer` list supplies Title, Sort Order, URL and Group Header; display names are resolved to internal field names. Headings display once per trimmed group, links follow numeric Sort Order then Id, and groups follow their first sorted item. Blank or unsafe URLs render plain text. Blank groups have no visible heading. No list data is rewritten.

The footer imports `@mahesh/m365-cache-service` from `libraries/m365-cache-service`. Metadata is cached for five minutes and item pages for one minute in user-scoped memory, with concurrent request deduplication. Navigation reads use cached content until expiry; there is no background polling or persistent storage. Reloading the browser starts fresh. The footer remains independent of `disableSuiteIntegration`; existing header behavior is retained. The existing solution and component IDs are preserved.



## Compact sparkle launcher — version 1.7.1.0

The launcher uses a clean four-point sparkle with a coral/red/charcoal gradient, replacing the previous multi-shape AI logo. The transparent button is 52px square on desktop and 44px on mobile, with a 32px icon in the panel heading. Its accessible name, tooltip, focus restoration and saved agent connection are retained. Reduced-motion preferences are respected. Both package and component versions are built together before deployment to avoid stale SPFx manifests.

The existing extension now includes a bottom-right Ask Dev Stories launcher with a responsive panel, keyboard focus restoration and owner-only agent connection settings. It opens the configured authenticated Microsoft agent host in a new tab; the conversation is not embedded in this panel. Until a published agent is connected, it explicitly shows Agent not connected yet. No AI backend or licensing is bundled. See [agent setup and security requirements](docs/COPILOT-SETUP.md). Build/package output remains sharepoint/solution/m365-company-header.sppkg and retains the installed solution identity. This package includes the current header changes in this working tree as well as the launcher; public downloads are versioned separately and their manifests must be checked before deployment.

One SPFx Application Customizer package, with separate feature subprojects under src/modules:

- suiteNavigation: isolated Microsoft suite-bar integration and lifecycle recovery.
- userProfileCallout: list-driven direct links and grouped dropdowns.
- stock: configurable company feed, validation, compact ticker, configuration form, and reusable right-side chart drawer.

src/extensions/companyHeader contains the SPFx registration and feature orchestration. The existing package identity is retained to upgrade the installed app instead of creating a duplicate.

## Compatibility and rollback
The suite-bar integration is unsupported by Microsoft and depends on documented-in-code DOM IDs, not generated CSS classes. Microsoft can change those IDs or the layout. The adapter observes navigation rebuilds, removes its own styles and controls on disposal, and leaves the native bar alone when the required anchors are absent. This reduces risk; it is not a guarantee against Microsoft changes. Extension property disableSuiteIntegration=true disables it. The native account button and SharePoint product label are hidden only while the custom controls are mounted; disposing restores them. No second Top-placeholder header is rendered.

## Toolchain
SPFx 1.23.0, PnPjs 4.22.0, React 17.0.1, Fluent UI 8.125.8, TypeScript 5.8.3, Heft 1.3.3, Node 22.23.3. Direct versions match the recent search projects.

## Profile callout
Current-site UserProfileLinks needs Title, Url (hyperlink), and GroupByText columns. Blank groups render direct links; matching group labels form dropdowns. Rows retain ID order, unsafe URLs are rejected, and list permissions apply. listTitle is configurable in extension properties.

## Company stock configuration
Click the stock ticker, then Configure stock API. Both configuration buttons are shown only to users with owner-level Manage Web and Manage Permissions rights. The server rechecks these rights before saving. Enter company name, symbol, ISO currency, public HTTPS API or server-side proxy URL, and source/frequency label. Test & save verifies the returned symbol, quote values, and dated history before saving. A failed test leaves current settings in place. Returning to Reference demo (IBM) restores the public daily demonstration feed.

Settings are stored as a StockConfig row in the current site's DevStoriesExtensionSettings list, Configuration multiline column. The list uses unique permissions. Existing owner-level assignments retain control; non-owner write assignments are downgraded to Read. Readers can load settings, but SharePoint blocks direct list/API writes by members. The owner migration runs when the updated extension initializes for an owner. No private keys belong in this list. Provider-specific response mapping, authentication, and private keys must remain in a server-side proxy. The browser requests omit cookies and authorization headers; the endpoint must permit CORS and return JSON.

Expected response (illustration only):

```json
{"quote":{"symbol":"COMPANY","price":123.45,"change":1.23,"percent":1.01,"date":"2026-10-20"},"history":[{"date":"2026-10-19","close":122.22},{"date":"2026-10-20","close":123.45}]}
```

All company labels, prices, currency formatting, and chart values use the configured feed. IBM is reference demo data, not the customer's company stock. Data is loaded on page initialization or saving settings; it is not streamed. The IBM demo requests use a fifteen-minute in-memory cache.

## Build and deploy
npm ci; npm run build; npm run package. Deploy sharepoint/solution/m365-company-header.sppkg to the catalog and upgrade the app on Metrics. Version 1.5.1.0 retains the existing solution/component IDs. It is not tenant-wide activation. npm test runs validation and adapter lifecycle tests. Preview: npm run preview:build; npm run preview (port 4187).


## Owner navigation settings
Open the custom profile menu and select the gear button, Configure navigation. The form configures nine Microsoft IDs or classes without changing code. Use one simple #id or .class selector per target, then Test targets. All targets must match exactly one element and the expected container structure before Save is allowed. Restore defaults resets only the form until saved.

The Note in the form explains F12, Ctrl+Shift+C, selecting the element in browser Developer Tools, and preferring stable IDs over hashed classes. Navigation settings are stored as NavigationConfig in DevStoriesExtensionSettings. If Microsoft changes the host IDs so the menu cannot mount, owners can edit that list's Configuration JSON directly to repair the selectors. A developer may still be needed if Microsoft changes the navigation structure rather than just selectors.

## Intranet menu and hidden site header — version 1.3.0.0
The menu bar uses the supported SPFx Top placeholder and appears immediately below the Microsoft bar. A fresh site starts with no links; only owners see Edit on the right. Owners can add main/child items, select a parent, choose a Fluent icon, enter URLs, reorder siblings, and remove branches. Up to four levels and 150 items are supported. Load sample links prepares four sample dropdowns in the editor; Save menu publishes them. Sample links are examples and should be replaced for production.

MenuConfig is stored in the same owner-protected settings list. Non-owners can use published links but cannot edit them. Parent items open a dropdown; leaf items navigate to their URL. On narrower screens nested menus expand within the dropdown to avoid horizontal overflow.

Owner profile settings now group selectors into Microsoft top navigation, Branding — INTRANET label, and Hidden SharePoint site section. Company logo container controls where INTRANET is appended. Native site header and navigation defaults to #spSiteHeader, which hides the site title/navigation/logo/group-membership strip without hiding page editing commands. The selector remains owner-configurable. Suite-bar/site-header DOM integration remains unsupported by Microsoft; own controls are removed and native visibility restored on disposal.


## Additional hidden sections — version 1.4.0.0
Owner navigation configuration now includes separate headings for Hidden app rail — Discover / Publish / Build / OneDrive (#sp-appBar), and Hidden hub navigation — Metrics / Add link (.ms-HubNav). Both accept replacement simple IDs or classes without code changes. Existing saved configurations automatically receive these defaults while preserving previous settings.

The hub row is only rendered at wider breakpoints. Test targets reports when it is absent at the current screen size; check its selector on a desktop-width page. The adapter watches for responsive navigation rebuilds and hides the row when it appears. The app rail is removed from the layout rather than leaving its sidebar/bottom-bar space. Hiding is scoped to these targets and reversed on disposal. Page authoring commands remain available.

## Startup visibility — version 1.4.1.0
The adapter starts synchronously when the Application Customizer initializes, before settings-list requests and owner permission migration. Public navigation selectors are cached per web in localStorage so an owner's replacement selectors can be applied immediately on later refreshes. SharePoint settings refresh the cache on load/save; storage failures fall back to defaults. No user records or stock credentials are cached here. Owner migration continues in the background. This removes the settings-network delay, but SPFx cannot control frames rendered before its extension bundle executes; a completely flash-free first browser frame is not guaranteed.

## Flush page frame — version 1.4.2.0
The Microsoft .sp-pageLayout-horizontalNav frame inside #spPageChromeAppDiv has zero outer margin, border and corner radius, and no shadow. This removes the top/right gutter below the suite bar while retaining the intranet menu's internal padding and authoring commands. The rule lives in the adapter's disposable style and is removed when the extension is disabled/disposed.

## Wide mega menu — version 1.5.0.0
The four main categories open a full-width panel with a featured image and grouped link columns. In Edit, root items configure the image URL, accessible image description and introduction. Immediate children form column headings; deeper groups expand in their column, retaining the existing four-level structure. Existing MenuConfig entries remain compatible. Escape closes the panel and restores focus; arrow keys move between category buttons.

## Compact mega menu - version 1.5.1.0
The dropdown is capped at 1200px and fits the available viewport height. The left image tile has an overlaid caption; standalone child links share an Explore column. Nested groups, configured URLs, images and owner-only editing are preserved. A packaged fictional workplace photo is used when no owner image is set.

The suite header displays INTRANET | Dev Stories, centers the brand-outlined native search, hides Next steps, Feedback and Help, and positions native Settings beside stock. Owners can update each corresponding Microsoft selector in Navigation configuration. Settings stays inside Microsoft's own event container.


### In-panel agent chat (1.8.0)
The branded launcher now hosts a composer and ephemeral conversation. CopilotSdkSession uses browser fetch/SSE with the Microsoft Agents SDK conversation protocol and the verified App-channel connection URL. It uses SPFx AadTokenProvider for the signed-in user; no shared secret, anonymous endpoint, transcript storage, or automatic action retry is used. Closing the panel or New chat drops its local conversation. Service-side retention follows tenant policies. Only text and HTTPS Markdown links are rendered; adaptive cards and attachment uploads are not supported.

The package requests Power Platform API delegated CopilotStudio.Copilots.Invoke. A SharePoint administrator must review and approve it in API access. Approval applies to the tenant SPFx shared principal, so review other trusted SPFx solutions as part of the decision. Users also need agent sharing permissions and available Copilot capacity. No capacity purchase is included. End-to-end live responses must be verified after consent; the tenant previously reported exhausted credits.


### Compact chat panel (1.8.3)
Chat is 360px wide and capped at 480px height; width and height shrink with the viewport. A 60px heading, Fluent UI close/send/add/lock/info icons, growing one-line composer, scrollable message area and short footer keep controls visible on small screens. Existing branding is retained. This layout update does not enable paid AI capacity.


## Mobile header — version 1.8.8

On screens up to 700px, the extension keeps Menu, intranet search, the branded assistant and the profile dropdown together. The duplicate suite-bar search button and extension profile button are hidden only while the custom mobile search exists. Desktop controls remain available. Search submits both q and k to your site’s SitePages/ModernPnp.aspx page and retains the entered value, including *. On mobile home and search pages the assistant sits beside the intranet search box.

The SharePoint mobile app supplies native navigation and may display its own floating search control; SPFx page CSS cannot reliably remove native app controls. Test both a mobile browser and the actual app. To keep the configuration list out of the native site menu, open UserProfileLinks → List settings → List name, description and navigation, set Display this list on the Quick Launch to No, then Save. Keep Read access for employees so their profile dropdown can load; hiding navigation is not a security boundary. For another tenant, configure the destination search page and agent, and retain existing SharePoint permission checks. No paid AI capacity is enabled by this UI release.


## Current live UI — 1.8.10

The desktop launcher uses the portfolio circular gradient treatment. The chat opens as a compact desktop dialog and a flush bottom sheet on mobile, with short prompts, a signed-in user greeting, and a send arrow shown after typing. Existing authenticated agent invocation, permission checks and capacity requirements remain unchanged. The mobile filter drawer now includes global option search, Reset and Show results; the desktop toggle includes a funnel and state chevron. See [the deployment verification](../../docs/LIVE-DEPLOYMENT-2026-12-05.md) for versions and validation.


### Footer placement compatibility

SharePoint renders its Bottom placeholder outside the modern page scroll region. To keep the footer after page content, the extension places only its own footer host at the end of `[data-automation-id="contentScrollRegion"]`. A mutation observer reattaches it after navigation rebuilds, and disposal removes its host and observer. No native content is moved or styled. If the scroll region is absent, the Bottom placeholder is the fallback. This stable data attribute is still SharePoint markup and must be checked after Microsoft layout updates.
