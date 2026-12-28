# Portfolio and intranet repository validation — December 2026

This release retains the existing GitHub Pages workflow and SharePoint solution identities. The public portfolio is 3.1.0. All ten intranet project versions are read from manifests in `versions.json`; IT intentionally retains npm 1.1.2 / solution 1.1.0.2. Search Filters moves to 1.0.14.0 for the accessible selected-chip group role.

## Local checks

| Check | Result |
| --- | --- |
| SPFx TypeScript | Passed for all eight solution projects |
| Profile Cards tests | 63 passed |
| Column Controller tests | 40 passed |
| Header/extension tests | 33 passed |
| IT tests | 14 passed |
| Search Filters tests | 21 passed with 90-second process-start timeout |
| Search Verticals tests | 8 passed |
| Promoted Cards tests | 4 passed |
| Carousel tests | 4 passed |
| Shared cache tests | 3 passed |
| Search provisioning tests | 10 passed |
| Portfolio unit tests | 19 passed |
| Portfolio React adapter TypeScript | Passed |
| Portfolio build/link checks | Passed; 97 local HTML links plus project metadata destinations |
| Local Edge browser suite | 41 passed; no browser exceptions or tenant API requests |
| Automated accessibility | No axe WCAG 2 A/AA or 2.1 AA violations on seven checked public views |

The browser suite checks dynamic carousel count, End/Home/arrows, project guides, five demo views, seeded people summaries, profile panels, visible PDF canvas pixels, PDF pagination/zoom, explicitly simulated Office preview, search pagination/refiner Apply, IT latest-five navigation and feedback. Twenty reflow cases cover all five views at 390, 768, 1440 and 1920 CSS pixels. These are viewport tests, not actual browser zoom tests or live SharePoint acceptance. Swipe uses the existing native horizontal scroll/snap behavior; automated synthetic touch gestures were not added.

The default Search Filters test timeout was too short for Windows cold imports; the unchanged 21-test suite passed with `tsx --test --test-timeout=90000 tests/filters.test.tsx`. Test startup, not an assertion, caused the original failure. Isolated Edge launched from the restricted command shell intermittently stalled. Importing the exported `validateBrowser` runner in the host Node runtime completed successfully against the same built files. The runner creates a disposable local fixture profile and never attaches to the user's authenticated browser.

Production build/package passed for Profile Cards, Column Controller, company-header extension, IT, Carousel and Search Filters. The existing unchanged Verticals and Promoted Cards packages were checked against their actual AppManifest versions. All eight packages are refreshed under `00-portfolio/projects/dev-stories-intranet/downloads`, alongside templates, source archives and SHA-256 checksums. No package was deployed to SharePoint.

## Live validation boundary

Before implementing the portfolio changes, the existing portfolio and Dev Stories project were reviewed. The authenticated Home, News, Employees Directory, Document Management and Information Technology SharePoint pages were inspected read-only on 28 December 2026. Layout/navigation/refiners, an employee profile panel and a TXT document preview were observed. Private captures remain outside the public repository.

This review did not repeat PDF/Office acceptance on SharePoint or revalidate the below-viewport IT announcement carousel. The public PDF fixture is original and renders through the real shared renderer. Public Office content is labeled HTML simulation. No claims of live Office resolution, measured tenant performance improvement, or permission enforcement are inferred from this mock demo.

## Repository hygiene

The remote-only ChiruFlix sync commit was fast-forwarded before local changes were reconciled. Existing recovery archives, duplicate backup source and temporary browser/download material were moved intact to the sibling `Mahesh-Birudu.repository-recovery-20261228` directory, outside the repository. Removal from the new tree does not purge historical commits. No force push, new hiding rules, dependency folders, recovery material or tenant credentials are included. `REPOSITORY-AUDIT.json` records the source/archive pattern scan; such scanning is evidence, not a guarantee that every possible secret format is recognized.

Deployment commands and template upload examples are documented in `INTRANET-SETUP.md` and the individual project pages. They require an administrator's deliberate action and approved identity/scopes. They were not executed.
