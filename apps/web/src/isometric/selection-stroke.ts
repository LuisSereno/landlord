/** Convert a screen-space target width into Graphics world units for the current camera zoom. */
export function selectionStrokeWidth(screenPixels: number, zoom: number): number {
  if (!Number.isFinite(screenPixels) || screenPixels <= 0) {
    throw new RangeError("screenPixels must be a positive finite number");
  }
  if (!Number.isFinite(zoom) || zoom <= 0) {
    throw new RangeError("zoom must be a positive finite number");
  }
  return screenPixels / zoom;
}
