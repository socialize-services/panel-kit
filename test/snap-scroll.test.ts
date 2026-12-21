import { describe, expect, it } from "vitest";
import { snapTarget } from "../src/snap-scroll";

// Each number is a screen's bottom edge in the viewport, in page order, on a
// window 800 tall: [800, 1600, 2400] is the page at its top.
describe("which screen one wheel turn goes to", () => {
  it("moves one screen down, or one up", () => {
    expect(snapTarget([800, 1600, 2400], 120)).toBe(1);
    expect(snapTarget([0, 800, 1600], -120)).toBe(0);
    expect(snapTarget([0, 800, 1600], 120)).toBe(2);
  });

  it("counts a screen with a sliver left showing as gone", () => {
    expect(snapTarget([6, 806, 1606], 120)).toBe(2);
    expect(snapTarget([9, 809, 1609], 120)).toBe(1);
  });

  it("lets the browser scroll past the first and last screens", () => {
    expect(snapTarget([800, 1600], -120)).toBeNull();
    expect(snapTarget([-800, 0, 800], 120)).toBeNull();
    expect(snapTarget([-1600, -800], 120)).toBeNull();
    expect(snapTarget([], 120)).toBeNull();
  });

  it("does nothing for a wheel that did not move", () => {
    expect(snapTarget([800, 1600], 0)).toBeNull();
  });
});
