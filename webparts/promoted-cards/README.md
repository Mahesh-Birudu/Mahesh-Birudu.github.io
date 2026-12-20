# Promoted Cards — 1.0.1.0

Standalone SPFx web part. Source layout and card treatment adapted from the user-supplied reference; no CGI packages or content-type IDs are required. Uses the repository-pinned SPFx 1.23.0 / React 17.0.1 toolchain, not a claim of the latest upstream SPFx release.

## Build and deploy

Use Node 22.23.3. Run `npm ci --legacy-peer-deps`, `npm run typecheck`, `npm test`, `npm run build`, then `npm run package`. Upload `sharepoint/solution/dev-stories-promoted-cards.sppkg` to the tenant App Catalog and deploy. Add **Promoted Cards** to a modern page, configure the source and publish the page. This package requests no additional API permissions.

## Configure your list

Default source: https://devstories.sharepoint.com/sites/metrics, list **PromotedCards**. The property pane discovers ordinary custom lists; there is no organization-specific content-type restriction.

| Column | Type | Purpose |
| --- | --- | --- |
| Title | Single line text | Card heading |
| URL | Hyperlink or text | Required destination URL |
| Thumbnail | Hyperlink, image, or plain text | Image URL (not HTML). For your existing Hyperlink column, paste the image URL. Prefer an image uploaded to Site Assets that all readers can access. |
| Display Order | Number | Lowest number appears first; ID breaks ties |
| Start Date | Date/time | Optional inclusive start instant; blank means no start restriction |
| End Date | Date/time | Optional inclusive end instant; blank means no expiry |
| Description | Multiple lines, plain text, optional | Card summary; add this column if summaries are needed |

Reference internal names `IntURL`, `IntDisplayOrder`, `IntStartDate`, `IntEndDate`, `IntThumbnailMultiLineText` and `IntDescriptionShort` are recognized too. This implementation reads descriptions directly from the list, avoiding per-document cross-site metadata calls and avoiding a dependency on `IntDescriptionShort` in another library. A Description column and one illustrative ChiruFlix story were added to the supplied list during setup.

Number of cards defaults to one (maximum six). Heading, subtitle, card button label, optional view-more label/link and new-tab behavior are editable. Date filtering is performed on SharePoint using UTC instants and verified again on the client. Reload to refresh content/schedule; no continuous polling or persistent cache. Source schema and items load once per source/configuration change; text styling changes do not refetch. Use indexed schedule/order columns for large lists and respect SharePoint list-view thresholds.

Only HTTP(S) links are rendered. React escapes text. Images use empty alternative text because the adjacent heading describes the story. Keyboard focus, loading/error messages, forced colors and narrow columns are supported. Read mode hides an empty scheduled list; edit mode explains how to configure it.

Sample data is clearly illustrative. Replace the thumbnail and URL with your approved content before publishing. Installing this package does not create or alter lists or permissions.


Promoted Cards consumes the shared package in libraries/m365-cache-service via its file dependency. Schema/list requests are cached for five minutes, item requests for one minute, scoped by tenant and signed-in user. Manual refresh clears the cache and reloads cards. This is in-memory caching, with no persistent storage.
