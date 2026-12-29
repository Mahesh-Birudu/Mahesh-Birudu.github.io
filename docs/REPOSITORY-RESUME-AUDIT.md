# Backup repository resume audit

This is the pre-publication audit snapshot. The user subsequently approved committing the reviewed portfolio changes and pushing main to trigger the existing GitHub Pages workflow. Local/remote SHA and uncommitted-state statements below describe the audit checkpoint, not the eventual publication state.

Scope: `C:\Users\mahit\Github Backup\Mahesh-Birudu.github.io` only. The other checkout was excluded at the user's request. No commit, staging, push, publication or SharePoint deployment was performed.

## Git and publication

Fetched origin without pruning. Local main is `30f90ef87ed24b356cc92c83f68b4dea07171990`; origin/main is `d5269d273ee6a8676165ca716426f64ede58f86e`. Main is one commit ahead and zero behind. There were no remote-only commits to merge. The initial working tree was clean; all current edits remain uncommitted. Recovery branches and existing work were preserved.

The latest existing successful Pages run was [52275178823](https://github.com/Mahesh-Birudu/Mahesh-Birudu.github.io/actions/runs/52275178823), for origin/main. Read-only requests to the public homepage and intranet project returned HTTP 200. The local compact portfolio commit is not published. Publishing requires approval; pushing main would trigger the existing Pages workflow.

## Local portfolio repair (3.2.1)

The public PDF worker differed from the pinned PDF.js 5.7.284 worker, including packed control data inside JavaScript literals. Syntax validation alone did not detect the corruption. An isolated A/B browser run serving the exact pinned worker passed all 41 broad checks, including visible PDF pixels, pagination and zoom.

Restored the worker byte-for-byte, retained its historical URL, added a content-addressed worker URL, and marked worker assets binary in `.gitattributes` to prevent text conversion. Added a SHA-256 regression test. Updated the demo cache key and regenerated both public demo bundles from this checkout's existing components. No SPFx source, GUID, package version, SharePoint configuration or publishing workflow changed.

Expected worker SHA-256: `cd10f3bdfa9bb5eb7632776675385f5948f4b09afe6b8b563b6199aa99d5da52`.

## Validation

- Unit tests: 20 passed, zero failures.
- Demo TypeScript validation: passed.
- Production portfolio build: passed.
- Portfolio checks: 97 local links, project destinations, CSP and build isolation passed.
- Compact portfolio layout runner: 100 checks passed through the host Node runtime, with zero browser exceptions and zero axe violations. The restricted shell CDP run timed out and is not counted as a pass.
- Final broad browser rerun: 41 checks passed against the current production build, including visible PDF pixels, page navigation, zoom, search filters, profile panels, IT carousel, 20 viewport reflow cases and axe checks across seven views. Zero browser exceptions and zero tenant API requests. Earlier direct-import attempts timed out; the successful run used a temporary copy of the same runner with only its repository-root path anchored explicitly. No worker overrides or test assertions were changed. The repository test script remains unchanged.
- Source diff whitespace checks passed outside generated bundles. Generated minified JavaScript includes upstream multiline-string whitespace; this is retained to avoid rewriting literal data. Vendor worker bytes are deliberately preserved exactly.

These checks use local public artifacts and synthetic data, not authenticated SharePoint. Office preview is explicitly simulated. Actual Office embedding and site-template compatibility still need live acceptance testing. No browser-zoom or live SharePoint claim is inferred from viewport reflow checks.

## Verified distribution versions

| Project | npm | Solution |
| --- | --- | --- |
| Carousel | 1.0.2 | 1.0.2.0 |
| Information Technology | 1.1.2 | 1.1.0.2 |
| Column Controller | 2.0.15 | 2.0.15.0 |
| Search Verticals | 1.0.1 | 1.0.1.0 |
| Promoted Cards | 1.0.1 | 1.0.1.0 |
| Cache Service | 1.0.0 | — |
| Profile Cards | 1.7.1 | 1.7.1.0 |
| Search Brand | 1.0.5 | — |
| Search Filters | 1.0.14 | 1.0.14.0 |
| Company Header extension | 1.8.15 | 1.8.15.0 |

Actual manifests match the distribution inventory. All eight downloadable SPPKG files match their local generated packages byte-for-byte; manifest IDs and versions match. All 17 distribution checksum entries passed. Three package/source ZIPs passed integrity and safe-path checks; archived code/configuration/packages match local source. No distribution refresh or SPFx rebuild was necessary. The optional profile-cards-loading.html template is absent in both source and downloads and is not claimed as delivered.

This checkout is current against GitHub, plus the unpushed portfolio commit and this repair. It is not claimed to include newer SPFx work parked in the excluded checkout. No files were imported from or removed from that checkout.

## Approval boundary

Review these local changes before approving any commit or push. No clean-status claim is made: the repair, regression test and this report intentionally remain visible as working-tree changes. A targeted secret-pattern scan of eight changed authored/configuration files found no private-key blocks, GitHub tokens, AWS access keys or quoted credential assignments. This is a limited pattern scan, not a full repository security audit. The added test/build changes contain no document content or tenant API calls.


## Final review evidence

Local evidence is retained under `webparts/carousel/temp/portfolio-resume-audit/final-browser/`: results.json, accessibility.json and captures of home, News, people, documents and IT. This existing temporary-output location is not a proposed commit. The homepage capture visibly retains aligned carousel/Quick Access bottoms and lower-section columns.

The CSS regeneration produced only line-ending differences in components.css; those were removed after byte comparison. Remaining generated bundle changes are the new worker URL and retained upstream multiline-string whitespace. The .gitattributes worker rule disables text conversion for both historical and content-addressed workers.

Modified tracked files: .gitattributes; 00-portfolio/README.md; 00-portfolio/package.json; 00-portfolio/package-lock.json; 00-portfolio/scripts/build-intranet-demo.cjs; intranet demo.html, demo.js and pdf/pdf.worker.js; profile-card demo.js. New intended files: content-addressed worker, tests/pdf-worker.test.mjs and this audit report. No files were staged. HEAD and origin/main remain unchanged.
