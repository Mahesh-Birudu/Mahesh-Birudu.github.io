# Dev Stories Intranet & Mahesh Babu Birudu Portfolio

Public portfolio: https://mahesh-birudu.github.io/

The repository contains the complete modular SharePoint intranet source plus the portfolio website. Start with the [complete intranet setup guide](docs/INTRANET-SETUP.md), including people data, delegated Graph scopes, PnP Search connections, owner permissions, company stock API and recovery.

- [Interactive intranet demo](https://mahesh-birudu.github.io/projects/dev-stories-intranet/demo.html)
- [Project showcase and full browser-readable setup guide](https://mahesh-birudu.github.io/projects/dev-stories-intranet/)
- [Original profile-card project](libraries/m365-profile-cards/)

## Project categories

- `webparts/`: SPFx web parts added to modern pages.
- `extensions/`: SPFx extensions such as Application Customizers.
- `libraries/`: PnP Search extensibility libraries, registered custom web components and shared code packages.

See [folder rules and migration map](docs/PROJECT-STRUCTURE.md). Future projects must follow [AGENTS.md](AGENTS.md). The portfolio keeps its public `/projects/` URLs; these are website routes, not the source folder.

## Source map

| Folder | Responsibility |
| --- | --- |
| 00-portfolio/ | Portfolio pages, interactive sandbox, guided tour, public documentation and selected downloads |
| extensions/m365-extensions/ | Company header, user-profile callout, stock drawer/API configuration, cascading menu and owner settings |
| webparts/promoted-cards/ | Scheduled list-driven promoted stories and configurable calls to action |
| webparts/carousel/ | Static configurable carousel, image frame, slide editor and quick access |
| libraries/m365-profile-cards/ | Search-seeded people cards, Graph photos/presence, shared profile and document slide-outs |
| webparts/information-technology/ | IT service tiles, requests, workspace, service health and announcements |
| libraries/m365-search-filters/ | Searchable popup filters, compact Apply/Clear and immediate chip removal |
| webparts/m365-search-verticals/ | Configurable PnP-compatible search categories |
| webparts/m365-column-splitter/ | Configurable grouping/widths for existing page web parts |
| libraries/m365-search-brand/ | Shared brand tokens consumed through local file dependencies |
| docs/INTRANET-SETUP.md | End-to-end deployment, data preparation, configuration and troubleshooting |

## Develop

SPFx projects target Node 22.23.3, SPFx 1.23.0, React 17.0.1, TypeScript 5.8.3 and Heft 1.3.3. Each project's README and committed lockfile define its build. PnP Search integration targets 4.25.0; PnPjs is 4.22.0 where used. For deployable SPFx projects, run npm ci --legacy-peer-deps, npm run build, npm run typecheck, npm test and npm run package in the selected project. Build first on a clean checkout to generate asset declarations. The cache utility has only npm test; the brand utility has no build/package script. PCF controls use their own package scripts and React 16.14.0 / TypeScript 4.9.5; they do not use the SPFx toolchain.

The portfolio has no install step: cd 00-portfolio, npm run build, npm run check, npm run preview. The committed demo bundle uses the production React components with fictional providers. To regenerate it after component changes, install webparts/carousel dependencies and run node 00-portfolio/scripts/build-intranet-demo.cjs from the repository root. Rebuild the guide with node 00-portfolio/scripts/build-intranet-guide.cjs after editing docs/INTRANET-SETUP.md.

## Publication boundaries

GitHub Pages deploys only 00-portfolio/dist. Source is public in this repository, not copied as loose development files into the website artifact. Selected SPPKGs and the deployment archive are intentional downloads. The public demo never authenticates to a tenant and contains no employee records or credentials. Owner preview is a UI simulation, not authorization. In SharePoint, settings writes use permissions and list ACLs; the carousel is saved through page edit/publish.

Suite-bar integration and DOM column rearrangement depend on Microsoft HTML and require regression checks. GitHub workflows validate/build; they do not deploy tenant apps, provision directory data or approve Graph scopes. Do not upload private API keys, tenant exports or generated node_modules/intermediate folders.


## Latest verified SharePoint packages

| Solution | Version |
|---|---|
| Company header | 1.8.15.0 |
| Search filters | 1.0.14.0 |
| Profile cards | 1.7.1.0 |
| Column Controller | 2.0.15.0 |
| Search verticals | 1.0.1.0 |
| Carousel | 1.0.2.0 |
| Promoted Cards | 1.0.1.0 |
| Information Technology | 1.1.0.2 |

Versions above come from the current package manifests; [the December 5 live report](docs/LIVE-DEPLOYMENT-2026-12-05.md) is historical and does not establish deployment of these newer packages. These packages preserve existing component IDs. Reuse requires your own SharePoint configuration and published agent; no paid AI capacity is included.

Shared cache utility: [libraries/m365-cache-service](libraries/m365-cache-service/) (1.0.0); consumed by Promoted Cards 1.0.1.0.

## Current release and public project guides

See the [codebase inventory and cleanup audit](docs/CODEBASE-AUDIT.md) for all fourteen package versions, technology differences, link checks and retained/deleted file decisions.

See [verified versions and validation limits](docs/RELEASE-2026-12.md). Latest layout solution: 2.0.15.0; shared profile/document panels: 1.7.1.0; IT solution: 1.1.0.2. Public guides: [News Search](https://mahesh-birudu.github.io/projects/news-search/), [Document Management](https://mahesh-birudu.github.io/projects/document-management/), and [Information Technology](https://mahesh-birudu.github.io/projects/information-technology/).
