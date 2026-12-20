# ChiruFlixCarousel

Reusable React PCF for the ChiruFlix catalog rows. Each instance owns one row, so hover-only navigation is isolated between `NFRow0`, `NFRow1`, and `NFRow2`.

## Catalog input

`ItemsJson` accepts the SharePoint item `ID` and the available `Title`, `Movie`, `Category`, `ThumbnailURL`, `YouTubeURL`, and `Channel` fields. `RowLabel` provides an accessible row name, and `IsActive` disables preview interaction when the row isn't available. Optional `Genre` is displayed only when supplied.

The SharePoint `ID` is the stable record identifier used for selection and the session-only My List/Like state; Canvas callers should include it in every serialized row. The parser retains a title/index fallback for compatibility when callers omit it. Play and More Info publish `SelectedAction` and the selected record outputs; the Canvas app wiring remains pending a successful Canvas Authoring sync.

## Behavior

- Dark circular SVG navigation controls appear only while this row is hovered or keyboard-focused and only when that direction can scroll.
- Cards open a fixed-position portal preview after 350 ms. The portal clamps to the viewport and stays open while the pointer moves between the card and preview.
- Touch users can open/close a preview with the visible Preview button; the horizontal row also supports native touch scrolling.
- Arrow keys scroll the row, Escape closes the preview, and preview actions are keyboard accessible.
- Like and My List state is local to the live PCF instance and resets when it is destroyed. No SharePoint list is modified.

## Local checks

Run `npm install`, `npm test`, `npm run lint`, and `npm run build`. The existing catalog parser tests remain under `../ChiruFlixMediaCarousel`.
