# Mahesh Babu Birudu — Portfolio

Public portfolio: https://mahesh-birudu.github.io/

## Source structure

- **src/components/** — Header, Hero, Expertise, Experience, Projects, Contact, Footer and DemoDialog. Expand each named HTML file to edit its section.
- **src/pages/** — main page shell and Microsoft 365 project detail page.
- **src/styles/** and **src/scripts/** — portfolio styles, carousel behavior and project metadata.
- **assets/** — portrait, public résumé and icon licenses.
- **projects/m365-profile-cards/** — synthetic demo, recorded walkthrough and public downloads.
- **scripts/** — dependency-free build, link checks and local preview.
- **.github/workflows/pages.yml** — builds, validates and deploys only 00-portfolio/dist/ to GitHub Pages.

The production React/SPFx source is maintained separately in [../libraries/m365-profile-cards](../libraries/m365-profile-cards/). Its components, services, hooks, tests and configuration belong in that repository.

## Local development

Use Node.js 22 or newer. No npm dependency installation is required.

```sh
npm run build
npm run check
npm run preview
```

Open http://127.0.0.1:4184. Edit the source files and rebuild before refreshing. Add future carousel projects in src/scripts/projects.js.

## Publication

Run these commands from the 00-portfolio/ folder. Commit source changes to main. The Pages workflow builds a clean dist/ artifact, validates links and CSP, and publishes to the existing GitHub Pages address. dist/ is ignored by Git so generated deployment copies do not clutter the repository. Historical public URLs remain usable through generated compatibility files. The repository and website intentionally remain public.

The demo uses synthetic data. Existing videos are historical recordings; the interactive five-view demo and downloadable packages reflect the verified manifest release in docs/RELEASE-2026-12.md. SharePoint deployment and Graph permissions remain explicit administrator responsibilities.

## Complete intranet showcase
The Dev Stories project under projects/dev-stories-intranet contains an integrated production-component demo with an eleven-step guided tour, twelve fictional colleagues, owner-preview editing and a deterministic stock chart. The browser setup guide is generated from ../docs/INTRANET-SETUP.md. Regenerate demo.js with node scripts/build-intranet-demo.cjs after installing ../webparts/carousel dependencies. Regenerate the guide with node scripts/build-intranet-guide.cjs. Generated demo.js/components.css and fonts are committed so the dependency-free Pages build does not need the SPFx toolchain. demo-src is excluded from the published artifact. Public source remains in GitHub.

## December 2026 public release

The public intranet now includes Home, News, Employees Directory, Document Management and Information Technology. See [the manifest-based release audit](../docs/RELEASE-2026-12.md). PDF uses an original public sample; Office is an explicit HTML simulation. All fixtures are synthetic and no tenant API is called. The main project carousel retains its existing projects and adds three dedicated search project pages; its count is data-driven. Run npm run typecheck:demo and npm run demo:build when changing the React adapters, then the normal build/check/test scripts.

For the optional local Edge/axe suite, install portfolio dev dependencies with `npm ci`, build the site and run `npm run test:browser`. `scripts/browser-validation.mjs` also exports `validateBrowser({artifacts: '/absolute/output/path'})` for a host Node runtime when a restricted shell cannot launch browser renderers. Public fixtures only; no authenticated browser profile is used. See `../docs/PORTFOLIO-VALIDATION.md` for results and limitations.

## Compact homepage — 3.2.0

The homepage keeps its existing visual identity with a smaller uncropped portrait, naturally wrapping name, compact hero, and six proportional desktop screenshot previews. Interactive demos and the existing ChiruFlix video remain accessible through their actions. See [measurements, scope and validation](COMPACT-UI-VALIDATION.md). Run `npm run test:layout` for the dedicated responsive, action, touch-swipe and accessibility checks. No SPFx package or SharePoint page is changed by this UI release.

## Portfolio 3.2.1 validation

The PDF.js worker is preserved byte-for-byte and uses a content-addressed URL. See [the repository resume audit](../docs/REPOSITORY-RESUME-AUDIT.md) for validation, verified distribution versions and the approval boundary. Publication uses the existing GitHub Pages workflow after explicit approval.
