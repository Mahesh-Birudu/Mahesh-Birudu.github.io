export interface PreviewPositionInput {
  anchor: {
    left: number;
    top: number;
    bottom: number;
    width: number;
  };
  overlayWidth: number;
  overlayHeight: number;
  viewportWidth: number;
  viewportHeight: number;
}

export interface PreviewPosition {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
}

const VIEWPORT_GUTTER = 8;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

export function calculatePreviewPosition(input: PreviewPositionInput): PreviewPosition {
  const availableWidth = Math.max(0, input.viewportWidth - VIEWPORT_GUTTER * 2);
  const availableHeight = Math.max(0, input.viewportHeight - VIEWPORT_GUTTER * 2);
  const width = Math.min(input.overlayWidth, availableWidth);
  const height = Math.min(input.overlayHeight, availableHeight);
  const maxLeft = Math.max(VIEWPORT_GUTTER, input.viewportWidth - width - VIEWPORT_GUTTER);
  const maxTop = Math.max(VIEWPORT_GUTTER, input.viewportHeight - height - VIEWPORT_GUTTER);
  const left = clamp(
    input.anchor.left + input.anchor.width / 2 - width / 2,
    VIEWPORT_GUTTER,
    maxLeft
  );
  const belowTop = input.anchor.bottom + VIEWPORT_GUTTER;
  const top =
    belowTop + height <= input.viewportHeight - VIEWPORT_GUTTER
      ? belowTop
      : clamp(input.anchor.top - height - VIEWPORT_GUTTER, VIEWPORT_GUTTER, maxTop);

  return { left, top, width, maxHeight: availableHeight };
}
