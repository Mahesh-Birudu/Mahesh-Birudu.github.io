# ChiruFlixMediaCarousel

Local React PCF for horizontal ChiruFlix content rows. This component is not integrated into or imported into the Canvas app.

## Inputs and outputs

- `ItemsJson`: JSON array of catalog records. Supports `Title`, `ID`/`Id`, `ThumbnailURL`, `YouTubeURL`, `Movie`, `Category`, and `Genre` (camel-case aliases are also accepted).
- `IsActive`: set false when the row is unavailable; the active preview is stopped and unloaded.
- `HasActivePreview`: true while a card preview is selected, for gating the hero preview.
- `SelectedItemId`, `SelectedItemTitle`, `SelectedVideoUrl`: updated by the card's Play button for future full-player integration.

The carousel shows dark gradient chevrons only while the row is hovered and more content exists in that direction. Touch users can swipe and use the Preview button. A card preview starts after a 650 ms hover delay; only the selected card mounts the hosted player iframe. The shared hosted player applies consent, muted autoplay, and its 20-second active-playback cap.

For Canvas binding, serialize only the required text fields from the existing catalog. Do not pass credentials or private records. The manifest declares the GitHub Pages player and YouTube as external services, so importing this control can have premium licensing implications.

## Local checks

Run `npm run test:media-items` and `npm run build` after restoring the project dependencies. No dependency installation or solution import has been performed for this local project.
