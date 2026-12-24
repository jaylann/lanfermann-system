import { describe, expect, it } from "vitest";

import { changeOf } from "@/components/database-view/model";
import type { DatabaseProperty } from "@/components/database-view/types";
import { type Band, lighthouseBands } from "@/lib/bands";

import { goodWay, scoreChange } from "./score-change";

/** Bands that say which way is good, by that way. */
const BANDS: Record<"up" | "down" | "none", readonly Band[]> = {
  up: lighthouseBands,
  down: [{ upTo: 20, tone: "success" }, { upTo: 50, tone: "warning" }, { tone: "danger" }],
  none: [{ tone: "neutral" }],
};

describe("goodWay", () => {
  it.each(["up", "down", "none"] as const)("reads %s from the ends of the scale", (way) => {
    expect(goodWay(BANDS[way], 0, 100)).toBe(way);
  });

  it("says neither where the good band lies in the middle", () => {
    const middle: Band[] = [{ from: 40, upTo: 60, tone: "success" }, { tone: "danger" }];
    expect(goodWay(middle, 0, 100)).toBe("none");
    // Nor where one end is less bad than the other: past the middle, up is no longer good.
    const uneven: Band[] = [
      { upTo: 39, tone: "danger" },
      { from: 61, tone: "warning" },
      { tone: "success" },
    ];
    expect(goodWay(uneven, 0, 100)).toBe("none");
  });

  it("says neither where an end is neutral or in no band", () => {
    expect(goodWay([{ from: 90, tone: "success" }, { tone: "neutral" }], 0, 100)).toBe("none");
    expect(goodWay([{ from: 90, tone: "success" }], 0, 100)).toBe("none");
    expect(goodWay([], 0, 100)).toBe("none");
  });

  it("goes by the scale's own ends", () => {
    expect(goodWay([{ from: 4, tone: "success" }, { tone: "danger" }], 1, 5)).toBe("up");
    expect(goodWay([{ from: 4, tone: "success" }, { tone: "danger" }], 5, 10)).toBe("none");
    // The good band lies outside the scale: what is left of the bands still says which way.
    expect(goodWay(BANDS.up, 0, 80)).toBe("up");
    expect(goodWay(BANDS.down, 30, 100)).toBe("down");
  });

  it("says neither where there is one band, and passes over a gap between two", () => {
    expect(goodWay([{ tone: "success" }], 0, 100)).toBe("none");
    const gap: Band[] = [
      { from: 90, tone: "success" },
      { upTo: 40, tone: "danger" },
    ];
    expect(goodWay(gap, 0, 100)).toBe("up");
  });
});

describe("scoreChange", () => {
  it("is the difference in points, against an earlier 0 too", () => {
    expect(scoreChange(75, { from: 60 }, "up")).toEqual({
      trend: "up",
      points: 15,
      tone: "positive",
    });
    expect(scoreChange(0, { from: 100 }, "up")).toEqual({
      trend: "down",
      points: -100,
      tone: "negative",
    });
    expect(scoreChange(100, { from: 0 }, "up")?.points).toBe(100);
  });

  it("says nothing where either score is missing", () => {
    expect(scoreChange(75, undefined, "up")).toBeUndefined();
    expect(scoreChange(75, { from: null }, "up")).toBeUndefined();
    expect(scoreChange(75, { from: Number.NaN }, "up")).toBeUndefined();
    expect(scoreChange(null, { from: 60 }, "up")).toBeUndefined();
    expect(scoreChange(Number.NaN, { from: 60 }, "up")).toBeUndefined();
  });

  it("is flat and neither good nor bad under half a point", () => {
    expect(scoreChange(88, { from: 88 }, "up")).toEqual({
      trend: "flat",
      points: 0,
      tone: "neutral",
    });
    expect(scoreChange(88.4, { from: 88 }, "up")?.trend).toBe("flat");
    expect(scoreChange(88.5, { from: 88 }, "up")?.trend).toBe("up");
  });

  it("agrees with a DatabaseView's change in points", () => {
    for (const good of ["up", "down", "none"] as const) {
      const property: DatabaseProperty = {
        id: "score",
        label: "Wertung",
        type: "number",
        decimals: 0,
        change: { from: "before", unit: "points", good },
      };
      for (const value of [0, 49.6, 50, 88.4, 100, null]) {
        for (const from of [0, 50, 88, 88.9, 100, null]) {
          const cell = changeOf(property, { score: value, before: from });
          expect(scoreChange(value, { from }, goodWay(BANDS[good], 0, 100))).toEqual(
            cell && { trend: cell.trend, points: cell.amount, tone: cell.tone },
          );
        }
      }
    }
  });
});
