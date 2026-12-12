import { describe, expect, it } from "vitest";
import { selectionStrokeWidth } from "./selection-stroke";

describe("selectionStrokeWidth", () => {
  it.each([0.5, 1, 2, 2.5])("keeps a %s zoom selection at the same screen width", (zoom) => {
    const target = 3;
    const worldWidth = selectionStrokeWidth(target, zoom);
    expect(worldWidth * zoom).toBeCloseTo(target, 10);
  });

  it("rejects widths or zooms that cannot describe a visible stroke", () => {
    expect(() => selectionStrokeWidth(0, 1)).toThrow(RangeError);
    expect(() => selectionStrokeWidth(2, 0)).toThrow(RangeError);
    expect(() => selectionStrokeWidth(Number.NaN, 1)).toThrow(RangeError);
  });
});
