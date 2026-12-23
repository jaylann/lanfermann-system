import { describe, expect, it } from "vitest";

import type { GroupStretch } from "@/internal/chart/group";
import { MARK_TIERS } from "@/internal/chart/mark-layout";

import { chipTiers } from "./stretch-marks";

const at = (...middles: readonly number[]): GroupStretch[] =>
  middles.map((middle, index) => ({
    index,
    own: { from: "", to: "" },
    from: index,
    to: index,
    day: "",
    start: middle - 0.005,
    end: middle + 0.005,
  }));
/** Which chips stand in a plot of `width`, and whether they say their day. */
const standing = (placed: readonly GroupStretch[], width: number) => {
  const tier = MARK_TIERS.findLastIndex((least) => least <= width);
  const set = chipTiers(placed).find(({ tiers }) => tiers.includes(tier));
  return set && { dated: set.dated, chips: set.chips.map(({ index }) => index) };
};

describe("the chips over the lanes", () => {
  it("say their day where all have the room, else show their symbol alone", () => {
    const placed = at(0.1, 0.25, 0.6);
    expect(standing(placed, 1000)).toEqual({ dated: true, chips: [0, 1, 2] });
    expect(standing(placed, 390)).toEqual({ dated: false, chips: [0, 1, 2] });
  });

  it("leave out the one that would lie on another, and keep the rest", () => {
    // Two in one week of 47.
    const placed = at(0.1, 0.4, 0.41, 0.6);
    for (const width of [390, 1000, 1200])
      expect(standing(placed, width)).toEqual({ dated: false, chips: [0, 1, 3] });
    expect(standing(at(0.4, 0.41), 1000)?.chips).toEqual([0]);
  });

  it("keep clear of one that is moved in from the edge of the plot", () => {
    // 86px from middle to middle, but the first one's is drawn 30px from the edge.
    expect(standing(at(0.01, 0.096), 1000)?.dated).toBe(false);
    expect(standing(at(0.904, 0.99), 1000)?.dated).toBe(false);
    expect(standing(at(0.01, 0.12), 1000)?.dated).toBe(true);
  });

  it("are none where every other one would be missing", () => {
    const placed = at(...Array.from({ length: 20 }, (_, index) => (index + 0.5) / 20));
    expect(standing(placed, 280)).toBeUndefined();
    expect(standing(placed, 560)?.chips).toHaveLength(20);
    expect(chipTiers([])).toEqual([]);
  });
});
