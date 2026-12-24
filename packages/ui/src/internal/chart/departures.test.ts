import { describe, expect, it } from "vitest";

import { usualDepartures } from "./departures";
import type { Stretch } from "./usual";

/** A row's curve: 37px high with a line of 1.5px. */
const row = { room: 35.5, stroke: 1.5 };

const flat = (days: number, value: number) => Array.from({ length: days }, () => value);

const draw = (
  values: (number | null)[],
  usual: number | (number | null)[],
  stretches: Stretch[],
  options: { reach?: number } = {},
) => {
  const level = typeof usual === "number" ? flat(values.length, usual) : usual;
  const { points, stretches: told } = usualDepartures(values, level, stretches, {
    ...row,
    ...options,
  });
  const known = points.filter(({ usual: at }) => at !== null);
  return {
    told,
    /** Where the level lies, in px from the foot. */
    level: known.length > 0 ? (1 - known[0]!.usual!) * row.room : null,
    /** How far each day stands from the level, in px, more upwards. */
    px: points.map(({ y, usual: at }) => (y === null || at === null ? null : (at - y) * row.room)),
  };
};

describe("what stood out, held against a straight level", () => {
  it("stands on the foot for a rise and hangs from the head for a fall", () => {
    expect(draw([10, 10, 15, 10], 10, [{ from: 2, to: 2 }]).level).toBeCloseTo(0, 9);
    expect(draw([10, 10, 5, 10], 10, [{ from: 2, to: 2 }]).level).toBeCloseTo(row.room, 9);
  });

  it("fills its height with twice the usual, and with nothing at all", () => {
    expect(draw([10, 20, 10], 10, [{ from: 1, to: 1 }]).px[1]).toBeCloseTo(row.room, 9);
    expect(draw([10, 0, 10], 10, [{ from: 1, to: 1 }]).px[1]).toBeCloseTo(-row.room, 9);
    expect(draw([10, 15, 10], 10, [{ from: 1, to: 1 }]).px[1]).toBeCloseTo(row.room / 2, 9);
  });

  it("draws a higher one smaller and never cuts it", () => {
    const { px } = draw([10, 100, 55, 10], 10, [{ from: 1, to: 2 }]);
    expect(px[1]).toBeCloseTo(row.room, 9);
    expect(px[2]).toBeCloseTo(row.room / 2, 9);
  });

  it("takes each day as a share of its own usual", () => {
    // A Monday with half the visits of a Sunday, both a half more than usual.
    const { px } = draw([15, 30, 10], [10, 20, 10], [{ from: 0, to: 1 }]);
    expect(px[0]).toBeCloseTo(px[1]!, 9);
  });

  it("lays every ordinary day on the level", () => {
    const { px } = draw([8, 11, 9, 20, 9, 11, 8], 10, [{ from: 3, to: 3 }]);
    expect(px.map((one) => Math.round(one!))).toEqual([0, 0, 0, 36, 0, 0, 0]);
  });

  it("keeps the days that lead in and out, until the line is back", () => {
    const { px } = draw([12, 9, 12, 16, 20, 14, 12, 10, 12], 10, [{ from: 4, to: 4 }]);
    const share = row.room / 10;
    [0, 0, 2, 6, 10, 4, 2, 0, 0].forEach((off, day) => expect(px[day]).toBeCloseTo(off * share, 6));
  });

  it("lays on the level what is off by less than a stroke, and a slight dip inside a rise", () => {
    expect(draw([10, 10.4, 20, 10], 10, [{ from: 2, to: 2 }]).px[1]).toBeCloseTo(0, 9);
    const dip = draw([10, 20, 9.4, 20, 10], 10, [{ from: 1, to: 3 }]);
    expect(dip.px[2]).toBeCloseTo(0, 9);
    expect(dip.level).toBeCloseTo(0, 9);
  });

  it("shows a deep dip inside a rise, and makes room for it", () => {
    const { px, level } = draw([10, 20, 5, 20, 10], 10, [{ from: 1, to: 3 }]);
    expect(px[2]).toBeLessThan(-8);
    expect(level).toBeGreaterThan(8);
  });

  it("puts the level between a rise and a fall, on a whole pixel, and cuts neither", () => {
    for (const [up, down] of [
      [17, 4],
      [31, 1],
      [12, 0],
      [19, 9],
    ] as const) {
      const { px, level } = draw([10, up, 10, down, 10], 10, [
        { from: 1, to: 1 },
        { from: 3, to: 3 },
      ]);
      expect(Math.abs(level! - Math.round(level!)), `${up} and ${down}`).toBeLessThan(1e-9);
      expect(level! + px[1]!).toBeLessThanOrEqual(row.room + 1e-9);
      expect(level! + px[3]!).toBeGreaterThanOrEqual(-1e-9);
    }
  });
});

describe("the reach of a curve", () => {
  it("is in the values' own unit, for a figure that never doubles", () => {
    const pressure = [130, 140, 148, 135, 130];
    const plain = draw(pressure, 130, [{ from: 1, to: 3 }]);
    expect(plain.px[2]).toBeLessThan(5);
    const { px } = draw(pressure, 130, [{ from: 1, to: 3 }], { reach: 20 });
    expect(px[2]).toBeCloseTo((18 / 20) * row.room, 9);
  });

  it("puts two curves on one scale, whatever is usual for each", () => {
    const large = draw([60, 640, 60], 60, [{ from: 1, to: 1 }], { reach: 600 });
    const small = draw([40, 190, 40], 40, [{ from: 1, to: 1 }], { reach: 600 });
    expect(large.px[1]! / small.px[1]!).toBeCloseTo(580 / 150, 6);
  });

  it("is filled and not left by what goes further", () => {
    const { px } = draw([10, 90, 50, 10], 10, [{ from: 1, to: 2 }], { reach: 20 });
    expect(px[1]).toBeCloseTo(row.room, 9);
    expect(px[2]).toBeCloseTo(row.room / 2, 9);
  });

  it("is shared by a rise and a fall in one curve", () => {
    const both: Stretch[] = [
      { from: 1, to: 1 },
      { from: 3, to: 3 },
    ];
    const { px } = draw([130, 145, 130, 115, 130], 130, both, { reach: 20 });
    expect(px[1]! - px[3]!).toBeGreaterThan(row.room - 1.5);
    expect(px[1]! - px[3]!).toBeLessThanOrEqual(row.room + 1e-9);
  });

  it("stays the usual itself with a closed day among the others", () => {
    const usual = [60, 60, 0, 60, 60, 0, 60];
    const { px } = draw([60, 60, 0, 90, 60, 3, 60], usual, [{ from: 2, to: 3 }]);
    expect(px[3]).toBeCloseTo(row.room / 2, 9);
    // As usual where nothing came on a day nothing comes, and where chance explains what came.
    expect([px[2], px[5]]).toEqual([0, 0]);
  });

  it("is the furthest day where a share of the usual says nothing", () => {
    // Usually nothing, and a winter's degrees below nought.
    expect(draw([0, 40, 80, 0], 0, [{ from: 1, to: 2 }]).px).toEqual([
      0,
      expect.closeTo(row.room / 2, 9) as number,
      expect.closeTo(row.room, 9) as number,
      0,
    ]);
    const cold = draw([-4, -4, -12, -4], -4, [{ from: 2, to: 2 }]);
    expect(cold.told[0]!.direction).toBe("less");
    expect(cold.px[2]).toBeCloseTo(-row.room, 9);
  });
});

describe("a small usual", () => {
  /** The heights of a week between two usual ones, in percent of the place. */
  const heights = (usual: number[], week: number[], direction?: Stretch["direction"]) =>
    draw(
      [...usual, ...week, ...usual],
      [...usual, ...usual, ...usual],
      [{ from: 7, to: 13, direction }],
    )
      .px.slice(7, 14)
      .map((one) => Math.round((one! / row.room) * 100));
  const five = flat(7, 5);

  it("draws a rise in amounts, and as much again on the busiest day fills the height", () => {
    expect(heights([1, 1, 2, 1, 1, 3, 1], five)).toEqual([100, 100, 75, 100, 100, 50, 100]);
    expect(heights([1, 1, 1, 1, 1, 4, 1], [3, 1, 1, 1, 1, 8, 1])).toEqual([50, 0, 0, 0, 0, 100, 0]);
  });

  it("does not change its form where half a visit more or a single one makes the difference", () => {
    expect(heights([0, 1, 2, 1, 1, 3, 1], five)).toEqual([100, 80, 60, 80, 80, 40, 80]);
    expect(heights([0.5, 1, 2, 1, 1, 3, 1], five)).toEqual([100, 89, 67, 89, 89, 44, 89]);
    const open = [8, 8, 8, 8, 8, 0, 0];
    expect(heights(open, [11, 11, 11, 11, 11, 0, 0])).toEqual([38, 38, 38, 38, 38, 0, 0]);
    expect(heights(open, [11, 11, 11, 11, 11, 0, 1])).toEqual([38, 38, 38, 38, 38, 0, 13]);
  });

  it("meets the shares of a larger one without a step", () => {
    // Every day by half more, and the quietest usual day a little busier each time: from nought
    // over a handful and a quarter of the busiest to as many as the busiest.
    for (const busiest of [6, 30, 400]) {
      let before: number[] | null = null;
      for (let step = 0; step <= 400; step++) {
        const usual = [
          busiest,
          busiest,
          busiest,
          busiest,
          busiest,
          busiest,
          (busiest * step) / 400,
        ];
        const now = heights(usual, [...flat(6, busiest * 1.5), busiest * 0.8 + usual[6]!]);
        if (before) {
          now.forEach((one, day) => expect(Math.abs(one - before![day]!)).toBeLessThanOrEqual(3));
        }
        before = now;
      }
    }
  });

  it("holds a day that is usually quiet against the busy ones, however large they are", () => {
    const busy = [300, 320, 340, 360, 400, 380];
    const more = busy.map((one) => one * 1.4);
    for (const quiet of [0, 2]) {
      const drawn = heights([...busy, quiet], [...more, 20]);
      expect(drawn.slice(0, 6)).toEqual(flat(6, 40));
      expect(drawn[6]).toBeLessThan(6);
    }
    // A closed day that opened for once.
    expect(heights([...flat(6, 60), 0], flat(7, 90))).toEqual([33, 33, 33, 33, 33, 33, 100]);
  });

  it("keeps the shares of each day from ten a day upwards, a weekend with three times as many", () => {
    const usual = [14, 14, 16, 16, 20, 42, 38];
    expect(
      heights(
        usual,
        usual.map((one) => one * 1.5),
      ),
    ).toEqual(flat(7, 50));
  });

  it("hangs a fall to nothing at its full depth on every day that usually has something", () => {
    expect(heights([1, 1, 2, 1, 1, 3, 1], flat(7, 0))).toEqual(flat(7, -100));
    expect(heights([8, 8, 8, 8, 8, 0, 0], flat(7, 0))).toEqual([
      -100, -100, -100, -100, -100, 0, 0,
    ]);
    // Also where a closed day had someone.
    const { px } = draw([8, 0, 0, 1, 8], [8, 8, 8, 0, 8], [{ from: 1, to: 3 }]);
    expect(px[1]).toBeCloseTo(px[2]!, 9);
    expect(px[1]! / px[3]!).toBeCloseTo(-8, 6);
  });
});

describe("what is not known, and what is not off", () => {
  it("is a gap where a day has no value or no usual, in the level as well", () => {
    const { px } = draw(
      [10, null, 20, 20, Number.NaN],
      [10, 10, 10, null, 10],
      [{ from: 1, to: 3 }],
    );
    expect(px.map((one) => one === null)).toEqual([false, true, false, true, true]);
  });

  it("is the level alone where nothing is off", () => {
    for (const usual of [10, 0]) {
      const { px, level, told } = draw(flat(4, usual), usual, [{ from: 1, to: 2 }]);
      expect(px).toEqual([0, 0, 0, 0]);
      // No colour on a day that is as usual, whatever the caller calls it.
      expect(told).toEqual([]);
      expect(level).toBeCloseTo(0, 9);
    }
  });

  it("draws nothing where no day is known, and nothing of nothing", () => {
    expect(draw([null, null], 10, [{ from: 0, to: 1 }]).px).toEqual([null, null]);
    expect(draw([], 10, [{ from: 0, to: 3 }]).px).toEqual([]);
  });

  it("takes a stretch that ends before it begins, or lies outside the days, for none", () => {
    const quiet = draw([10, 20, 20, 10, 20], 10, []);
    for (const stretch of [
      { from: 2, to: 1 },
      { from: 5, to: 9 },
      { from: -3, to: -1 },
    ]) {
      expect(draw([10, 20, 20, 10, 20], 10, [stretch])).toEqual(quiet);
    }
  });

  it("holds a stretch that reaches past the days", () => {
    expect(draw([20, 20], 10, [{ from: -2, to: 7 }]).px).toEqual([
      expect.closeTo(row.room, 9) as number,
      expect.closeTo(row.room, 9) as number,
    ]);
  });
});

describe("the direction of a stretch", () => {
  it("is that of its larger side, unless the caller says", () => {
    const days = [10, 14, 4, 10];
    expect(draw(days, 10, [{ from: 1, to: 2 }]).told[0]!.direction).toBe("less");
    expect(draw(days, 10, [{ from: 1, to: 2, direction: "more" }]).told[0]!.direction).toBe("more");
  });

  it("is that of the figure beside it, where a busy day outweighs a quiet one", () => {
    // Twice as many on a day of ten, and 40 fewer on a day of a hundred.
    const { told } = draw([10, 20, 60, 10], [10, 10, 100, 10], [{ from: 1, to: 2 }]);
    expect(told[0]!.direction).toBe("less");
  });

  it("leads no further from a stretch that ends on its level", () => {
    const { px } = draw([10, 20, 20, 10, 14, 15, 10], 10, [{ from: 1, to: 3 }]);
    expect(px.slice(3)).toEqual([0, 0, 0, 0]);
  });

  it("leaves the days of another stretch to it", () => {
    const { px } = draw([10, 20, 15, 20, 10], 10, [
      { from: 1, to: 1 },
      { from: 3, to: 3 },
    ]);
    // The day between leads out of the one and into the other.
    expect(px[2]).toBeCloseTo(row.room / 2, 6);
  });
});
