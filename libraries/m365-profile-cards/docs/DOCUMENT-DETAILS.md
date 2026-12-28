# Reusable document details

For release 1.6.0, use [DocumentDetailsPanel](DOCUMENT-PANEL-1.6.0.md).
The legacy attribute API below remains supported; the current production template
uses a JSON result object and configurable physical managed-property mappings.

Release 1.5.3 adds `m365-document-details` to the existing PnP extensibility library. It does not add a standalone search web part or change either existing People element. Library identity remains `e425e0ca-e11c-45c6-80b2-94c5e6b035ae`; solution identity and Graph permission requests remain unchanged.

## Reuse in PnP templates

Enable the existing profile library in the consuming Search Results instance, then use:

```html
<m365-document-details
  data-title="{{item.Title}}"
  data-url="{{item.Path}}"
  data-description="{{item.IntranetDescription}}"
  data-is-document="{{item.IsDocument}}"
  data-created-date="{{item.Created}}"
  data-published-date="{{item.FirstPublishedDate}}"
  data-modified-date="{{item.LastModifiedTime}}"
  data-category="{{item.IntranetCategory}}"
  data-department="{{item.IntranetDepartment}}">
</m365-document-details>
```

The default is a clickable title that opens the slide-out. Add `data-show-summary="true"` to render a complete vertical result row with description, metadata and horizontal divider. `templates/document-results.html` uses the existing PnP pagination element and its configured page size.

Other optional attributes: `data-owner`, `data-status`, `data-confidentiality`, `data-keywords`, and `data-review-date`. Consumers must include the corresponding managed properties in their search selected-properties configuration. Metadata is supplied by the caller; the component makes no additional search or Graph requests.

## Reuse from React

`src/documentDetails.ts` exports `DocumentDetails`, `DocumentDetailsPanel`, and their TypeScript prop/model types. The same React controls are also exported by the PnP library entry point for consumers loading the existing library with SPComponentLoader. Pass a `document` model and optional `showSummary` to the full control. The panel accepts the model, URL, close callback, and element to receive focus when closed.

Use the matching React 17 runtime already used by these projects. Native modal behavior supplies focus containment and Escape handling. Close restores focus to the invoking title. The panel is 520 px on desktop and fits the viewport on small screens. Colors, font and focus indicators consume the existing search-brand package.

## Date behavior

Documents use `createdDate` with label **Created**. Pages use `publishedDate` with label **Published**. When that value is missing or invalid, `modifiedDate` is used with label **Modified**. Missing dates are omitted. The existing News convention of displaying calendar dates in UTC is retained. Review Date is shown separately and is never used as a publication-date fallback.

The provisioning config maps these inputs to `Created`, `FirstPublishedDate`, and `LastModifiedTime`. All three managed-property names are configurable. No site columns, search-schema properties, or crawled mappings are created.

## Validation

Run the existing `npm run typecheck`, `npm test`, `npm run build`, and `npm run package` commands. The component tests cover URL schemes, encoded metadata, date selection, title click, close/Escape, and focus return. Existing People tests remain in the same test run.
