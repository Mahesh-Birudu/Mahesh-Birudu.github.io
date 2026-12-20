const assert = require("node:assert/strict");
const test = require("node:test");
const { calculatePreviewPosition } = require("../out/tests/previewPosition.js");

test("keeps a centered preview inside the viewport", () => {
  const position = calculatePreviewPosition({
    anchor: { left: 0, top: 40, bottom: 120, width: 240 },
    overlayWidth: 340,
    overlayHeight: 300,
    viewportWidth: 360,
    viewportHeight: 720
  });

  assert.deepEqual(position, { left: 8, top: 128, width: 340, maxHeight: 704 });
});

test("places the preview above the card when there is not room below", () => {
  const position = calculatePreviewPosition({
    anchor: { left: 700, top: 600, bottom: 680, width: 240 },
    overlayWidth: 340,
    overlayHeight: 380,
    viewportWidth: 800,
    viewportHeight: 700
  });

  assert.deepEqual(position, { left: 452, top: 212, width: 340, maxHeight: 684 });
});

test("constrains preview dimensions on a narrow mobile viewport", () => {
  const position = calculatePreviewPosition({
    anchor: { left: 0, top: 10, bottom: 90, width: 160 },
    overlayWidth: 340,
    overlayHeight: 460,
    viewportWidth: 300,
    viewportHeight: 240
  });

  assert.deepEqual(position, { left: 8, top: 8, width: 284, maxHeight: 224 });
});
