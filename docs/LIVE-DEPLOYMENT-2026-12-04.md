# Live intranet UI deployment — 4 December 2026

Ported the approved portfolio assistant, mobile filters, profile spacing, and desktop refiners into the live SPFx solutions. The authenticated Copilot session implementation and existing delegated permissions remain in place; no AI billing or scripted demo responses were enabled.

| Solution | Version | Catalog |
|---|---|---|
| Company header | 1.8.9.0 | Tenant |
| Search filters | 1.0.9.0 | Metrics site |
| Profile cards | 1.5.2.0 | Metrics site |
| Column splitter | 2.0.3.0 | Tenant |
| Search verticals | 1.0.1.0 | Tenant |

All existing component and solution IDs were preserved. Upgraded the installed header, column splitter and verticals apps. Published the search page to refresh component references. Confirmed all five current asset hashes loaded from SharePoint.

Validation: all five projects passed type checking; 79 existing tests passed. Re-ran the 17 filter tests after the final trigger change; all passed. Production builds and packages completed. Live browser checks covered desktop flyout stacking, selection/apply returning the matching person, chip removal restoring the directory, the mobile filter drawer, circular close controls, the bottom chat sheet, conditional send button, and AI placement beside mobile search on home and search pages. Searching for * opened ModernPnp and retained * in the input.

The filter stylesheet includes scoped integration with the repository's own column-controller classes, ensuring correct popup stacking and compact mobile controls while older SharePoint layout manifests are cached. Native SharePoint phone-app rendering was not directly tested; desktop browser responsive testing is recorded separately from native app testing.
