# Compact portfolio UI — 3.2.0

This update is limited to the portfolio. No SharePoint page, SPFx source, library, solution version, deployment package or publishing workflow was changed.

## Causes and corrections

- The hero's forced name break, 67px heading, 440px fixed-height/cropped portrait and accumulated spacing produced a 576px desktop hero. The name now wraps naturally, the portrait uses its original intrinsic ratio, and one responsive grid/spacing definition replaces the conflicting hero rules.
- The carousel embedded complete applications inside half-width iframes. Those applications correctly switched to narrow layouts, then overflowed the 420px preview height. Six high-resolution desktop captures now use proportional `object-fit: contain` previews. Existing interactive demos remain separate actions; ChiruFlix also keeps its recorded walkthrough.
- Shared compact action sizing reuses the existing Fluent SVGs and official GitHub icon. Descriptions are shorter. Slides stretch to the same natural height and reflow on mobile. Reduced-motion behavior remains honored.

## Measured desktop change

At a 1440 × 1000 CSS-pixel viewport:

| Measurement | Before | After |
| --- | --- | --- |
| Hero height | 575.98px | 369.86px |
| Name heading height | 139.34px | 51.52px |
| Portrait displayed size | 418 × 440px, cropped | 248 × 309.88px, original ratio |
| Carousel slide height | 422px | 317.56px |
| Expertise section top | 729.98px | 523.86px |

Hero height decreases 35.8%; carousel height decreases 24.7%. Existing header/content boundaries remain 1180px including their established gutters. The portrait source file and quality are unchanged. ChiruFlix reuses the existing public published-app screenshot; only its native host scrollbar is excluded from the new preview. The five intranet previews are actual desktop captures of the public synthetic demos at 1440 × 810.

## Checks

- Production build and link/CSP/build-isolation checks pass, including all six project, source and demo destinations.
- Existing 19 unit tests pass. Configured React adapter TypeScript validation and JS/module syntax checks pass. There is no separate portfolio lint script.
- 100 dedicated layout checks pass: six slides individually at 320, 390, 650, 768, 1024, 1280, 1440 and 1920 CSS pixels; equal heights; contained previews; uncropped portrait; reachable actions; working local action URLs/résumé; Home/End/arrows; real touch swipe; and axe WCAG 2 A/AA and 2.1 AA with no violations.
- Native Edge zoom was exercised at 50%, 67%, 75%, 80%, 90%, 100%, 110%, 125%, 150%, 175% and 200% using browser controls against the local production build. Hero, image proportions, gutters, preview/description flow and action accessibility were inspected. At high zoom, ordinary page scrolling reaches all content; at 200% the carousel stacks. The test tab was restored to 100%. These checks are distinct from viewport emulation.
- Before/after screenshots cover the hero and each of the six slides. The before captures use the exact original commit's root markup/CSS/scripts with the unchanged demo assets.

The older broad five-view demo suite did not complete: its PDF-canvas case timed out in two runs, and one retry timed out on its initial carousel End assertion. The dedicated layout suite independently passes keyboard navigation and real swipe. No demo renderer or SPFx code was changed to address an out-of-scope PDF failure; the broad suite is not reported as passed for this update.

## Reproducing checks

Run `npm run build`, `npm run check`, `npm test`, and `npm run typecheck:demo` from this folder with the existing development dependencies available. `npm run test:layout` runs the optional local Edge/axe layout suite; it uses the repository's already-installed browser test dependencies and does not add a runtime dependency. In a restricted host, import `scripts/portfolio-layout-validation.mjs` and call its exported `validateLayout({artifacts: '/absolute/output/path'})`. `captureLayout` and `capturePreviews` export reproducible screenshots. The regular dependency-free GitHub Pages build remains unchanged.
