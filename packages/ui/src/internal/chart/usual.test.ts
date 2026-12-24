import { describe, expect, it } from "vitest";

import { linePath, SIZE } from "./path";
import {
  type Direction,
  type Stretch,
  usualPaint,
  type UsualPoint,
  usualPoints,
  usualShape,
  usualTones,
} from "./usual";

type XY = [number, number];
type Segment = { from: XY; near: XY; far: XY; to: XY };

/** A path as its subpaths, each a list of cubics (a straight as a cubic with controls on it). */
function segments(path: string): Segment[][] {
  const result: Segment[][] = [];
  let at: XY = [0, 0];
  for (const [, command, args] of path.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (args!.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    if (command === "M") {
      result.push([]);
      at = [n[0]!, n[1]!];
    } else if (command === "L" || command === "C") {
      const to: XY = command === "L" ? [n[0]!, n[1]!] : [n[4]!, n[5]!];
      const near: XY =
        command === "L"
          ? [at[0] + (to[0] - at[0]) / 3, at[1] + (to[1] - at[1]) / 3]
          : [n[0]!, n[1]!];
      const far: XY =
        command === "L"
          ? [at[0] + (2 * (to[0] - at[0])) / 3, at[1] + (2 * (to[1] - at[1])) / 3]
          : [n[2]!, n[3]!];
      result[result.length - 1]!.push({ from: at, near, far, to });
      at = to;
    }
  }
  return result;
}

/** The height of an open path at `x`, both in units of the box; null where it is not drawn. */
function heightAt(path: string, x: number): number | null {
  for (const { from, near, far, to } of segments(path).flat()) {
    if (x < from[0] - 1e-6 || x > to[0] + 1e-6 || to[0] === from[0]) continue;
    const t = (x - from[0]) / (to[0] - from[0]);
    const u = 1 - t;
    return u ** 3 * from[1] + 3 * u * u * t * near[1] + 3 * u * t * t * far[1] + t ** 3 * to[1];
  }
  return null;
}

/** The area of closed shapes, by Green's theorem on their cubics, in shares of the box. */
function sizeOf(path: string): number {
  let sum = 0;
  for (const sub of segments(path)) {
    let shape = 0;
    const steps = 200;
    for (const { from, near, far, to } of sub) {
      let last = from;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        const at = [0, 1].map(
          (axis) =>
            u ** 3 * from[axis]! +
            3 * u * u * t * near[axis]! +
            3 * u * t * t * far[axis]! +
            t ** 3 * to[axis]!,
        ) as XY;
        shape += (last[0] * at[1] - at[0] * last[1]) / 2;
        last = at;
      }
    }
    sum += Math.abs(shape);
  }
  return sum / SIZE ** 2;
}

const spike = [30, 34, 28, 31, 33, 290, 120, 84, 60, 32, 29, 35];
const level = [31, 31, 31, 32, 32, 32, 32, 33, 33, 33, 33, 33];

/** The areas of one stretch on either side of its level: a stretch fills only its own. */
const sidesOf = (values: (number | null)[], usual: (number | null)[], from: number, to: number) => {
  const area = (direction: Direction) =>
    shapeOf(values, usual, [{ from, to, direction }]).stretches[0]!.area;
  return { more: area("more"), less: area("less") };
};

const shapeOf = (
  values: (number | null)[],
  usual: (number | null)[],
  stretches: Stretch[],
  curve: "smooth" | "linear" = "smooth",
) => usualShape(usualPoints(values, usual), stretches, curve);

describe("the points of a small curve", () => {
  it("fills the plot with the lowest and the highest of both lines", () => {
    const points = usualPoints([0, 50, 100], [20, 20, 200]);
    expect(points.map(({ x }) => x)).toEqual([0, 0.5, 1]);
    expect(points[0]!.y).toBe(1);
    expect(points[2]!.usual).toBe(0);
  });

  it("keeps what is not known apart from nought", () => {
    const points = usualPoints([null, 0, Number.NaN], [5, null, 5]);
    expect(points.map(({ y }) => y === null)).toEqual([true, false, true]);
    expect(points.map(({ usual }) => usual === null)).toEqual([false, true, false]);
  });

  it("stands in the middle where all is the same, and where there is one", () => {
    expect(usualPoints([4, 4], [4, 4]).map(({ y }) => y)).toEqual([0.5, 0.5]);
    expect(usualPoints([4], [null])).toEqual([{ x: 0.5, y: 0.5, usual: null }]);
    expect(usualPoints([], [])).toEqual([]);
  });
});

describe("a line cut into its stretches", () => {
  it("is the very line the charts draw", () => {
    const points = usualPoints(spike, level);
    const whole = linePath(points.map(({ x, y }) => (y === null ? null : { x, y })));
    const shape = usualShape(points, [{ from: 5, to: 8 }]);
    const pieces = shape.quiet + shape.stretches.map(({ line }) => line).join("");
    for (let x = 0; x <= SIZE; x += 3.7) {
      expect(heightAt(pieces, x)).toBeCloseTo(heightAt(whole, x)!, 0);
    }
  });

  it("without a stretch is all quiet, however far it runs from its level", () => {
    const shape = shapeOf(spike, level, []);
    expect(shape.stretches).toEqual([]);
    expect(segments(shape.quiet)).toHaveLength(1);
    expect(segments(shape.quiet)[0]).toHaveLength(spike.length - 1);
  });

  it("meets without a kink: one point and one direction at every joint", () => {
    const shape = shapeOf(spike, level, [{ from: 5, to: 8 }]);
    const [lead, tail] = segments(shape.quiet);
    const own = segments(shape.stretches[0]!.line)[0]!;
    const slope = ([a, b]: XY, [c, d]: XY) => (d - b) / (c - a);
    const joints = [
      [lead![lead!.length - 1]!, own[0]!],
      [own[own.length - 1]!, tail![0]!],
    ] as const;
    for (const [before, after] of joints) {
      expect(before.to).toEqual(after.from);
      const [into, out] = [slope(before.far, before.to), slope(after.from, after.near)];
      // Two decimals in the path, so a slope read back from it is a little rough.
      expect(Math.abs(Math.atan(into) - Math.atan(out))).toBeLessThan(0.02);
    }
  });

  it("starts and ends a stretch where the line crosses its level", () => {
    const { stretches, usual } = shapeOf(spike, level, [{ from: 5, to: 8 }]);
    const [{ line, start, end }] = stretches as [(typeof stretches)[0]];
    // Day 4 is a little over its level and day 9 a little under it.
    expect(start).toBeCloseTo(4 / 11, 5);
    expect(end).toBeGreaterThan(8 / 11);
    expect(end).toBeLessThan(9 / 11);
    expect(heightAt(line, end * SIZE)).toBeCloseTo(heightAt(usual, end * SIZE)!, 1);
  });

  it("draws one day from foot to foot", () => {
    const { stretches } = shapeOf([10, 10, 90, 10, 10], [12, 12, 12, 12, 12], [{ from: 2, to: 2 }]);
    const [{ start, end, area, direction }] = stretches as [(typeof stretches)[0]];
    expect(direction).toBe("more");
    expect(start).toBeGreaterThan(0.25);
    expect(start).toBeLessThan(0.5);
    expect(end - 0.5).toBeCloseTo(0.5 - start, 6);
    expect(sizeOf(area)).toBeGreaterThan(0.1);
  });

  it("covers a stretch's first and last days where the line does not come back", () => {
    // A stretch cut out of a rise: the days around it stand even further off.
    const { stretches } = shapeOf([80, 50, 52, 90], [10, 10, 10, 10], [{ from: 1, to: 2 }]);
    expect(stretches[0]!.start).toBeCloseTo(1 / 6, 6);
    expect(stretches[0]!.end).toBeCloseTo(5 / 6, 6);
  });

  it("takes in the whole way to a day the line is mostly back on", () => {
    // 30 is still over the level of 10: no crossing, but the way there is part of the rise.
    const { stretches } = shapeOf(
      [30, 30, 90, 80, 30, 30],
      [10, 10, 10, 10, 10, 10],
      [{ from: 2, to: 3 }],
    );
    expect(stretches[0]!.start).toBeCloseTo(1 / 5, 6);
    expect(stretches[0]!.end).toBeCloseTo(4 / 5, 6);
  });

  it("stops at the edges of the plot", () => {
    const { stretches, quiet } = shapeOf([80, 90, 70], [10, 10, 10], [{ from: -3, to: 9 }]);
    expect(stretches[0]!.start).toBe(0);
    expect(stretches[0]!.end).toBe(1);
    expect(quiet).toBe("");
  });

  it("parts two stretches side by side at the crossing between them, else half way", () => {
    const flip = shapeOf(
      [80, 80, 80, 10, 10, 10],
      [50, 50, 50, 50, 50, 50],
      [
        { from: 0, to: 2 },
        { from: 3, to: 5 },
      ],
    );
    expect(flip.stretches.map(({ direction }) => direction)).toEqual(["more", "less"]);
    expect(flip.stretches[0]!.end).toBeCloseTo(flip.stretches[1]!.start, 6);
    expect(flip.quiet).toBe("");
    const same = shapeOf(
      [80, 80, 90, 95, 80, 80],
      [50, 50, 50, 50, 50, 50],
      [
        { from: 3, to: 5 },
        { from: 0, to: 2 },
      ],
    );
    // Each keeps the place it was handed in.
    expect(same.stretches.map(({ index }) => index)).toEqual([1, 0]);
    expect(same.stretches[0]!.end).toBeCloseTo(0.5, 6);
    expect(same.stretches[1]!.start).toBeCloseTo(0.5, 6);
  });

  it("gives a point that two stretches name to the first", () => {
    const { stretches } = shapeOf(
      [80, 80, 80, 80],
      [10, 10, 10, 10],
      [
        { from: 0, to: 2 },
        { from: 1, to: 3 },
      ],
    );
    expect(stretches[0]!.end).toBeCloseTo(stretches[1]!.start, 6);
    expect(stretches[1]!.start).toBeCloseTo(2.5 / 3, 6);
  });

  it("begins a stretch where the one before it ends on the level", () => {
    const points = usualPoints([60, 100, 60, 20, 30], [60, 60, 60, 60, 60], [0, 100]);
    const [up, down] = usualShape(points, [
      { from: 1, to: 2 },
      { from: 3, to: 4 },
    ]).stretches;
    expect(up!.end).toBeCloseTo(0.5, 9);
    expect(down!.start).toBeCloseTo(0.5, 9);
  });

  it("goes straight when asked to, and still meets on the line", () => {
    const { quiet, stretches } = shapeOf(
      [0, 0, 10, 0, 0],
      [5, 5, 5, 5, 5],
      [{ from: 2, to: 2 }],
      "linear",
    );
    expect(stretches[0]!.line).toBe("M375,500L500,0L625,500");
    expect(quiet).toBe("M0,1000L250,1000L375,500M625,500L750,1000L1000,1000");
    expect(stretches[0]!.area).toBe("M375,500L500,0L625,500L625,500L500,500L375,500Z");
  });
});

describe("the area between a line and its level", () => {
  it("is what lies between the two, on either side of a crossing", () => {
    // Two days over, two under, on straight lines: the areas are triangles and can be worked out.
    for (const direction of ["more", "less"] as const) {
      const { stretches } = shapeOf(
        [5, 10, 0, 5],
        [5, 5, 5, 5],
        [{ from: 0, to: 3, direction }],
        "linear",
      );
      expect(sizeOf(stretches[0]!.area)).toBeCloseTo((0.5 * 0.5) / 2, 6);
    }
  });

  it("keeps the days under the level out of a rise", () => {
    const [values, usual] = [
      [10, 60, 4, 70, 10],
      [10, 10, 10, 10, 10],
    ];
    const { stretches, ground } = shapeOf(values, usual, [{ from: 1, to: 3 }]);
    const [{ direction, area }] = stretches as [(typeof stretches)[0]];
    expect(direction).toBe("more");
    expect(segments(area)).toHaveLength(2);
    // Nor are they filled in grey: the line alone shows them.
    expect(ground).toBe("");
    expect(sizeOf(sidesOf(values, usual, 1, 3).less)).toBeLessThan(sizeOf(area));
  });

  it("adds up: both sides together are the whole distance between the lines", () => {
    const points = usualPoints(spike, level);
    const { stretches, usual, quiet } = usualShape(points, [{ from: 0, to: 11 }]);
    expect(quiet).toBe("");
    const [{ line }] = stretches as [(typeof stretches)[0]];
    const { more, less } = sidesOf(spike, level, 0, 11);
    let sum = 0;
    const step = 0.5;
    for (let x = step / 2; x < SIZE; x += step) {
      sum += Math.abs(heightAt(line, x)! - heightAt(usual, x)!) * step;
    }
    expect(sizeOf(more) + sizeOf(less)).toBeCloseTo(sum / SIZE ** 2, 3);
  });

  it("takes the caller's word for the side, and else that of the larger area", () => {
    const [values, usual] = [
      [10, 60, 4, 70, 10],
      [10, 10, 10, 10, 10],
    ];
    const told = shapeOf(values, usual, [{ from: 1, to: 3, direction: "less" }]).stretches[0]!;
    const own = shapeOf(values, usual, [{ from: 1, to: 3 }]).stretches[0]!;
    expect(told.direction).toBe("less");
    expect(own.direction).toBe("more");
    expect(sizeOf(told.area)).toBeLessThan(sizeOf(own.area));
  });

  it("never leaves the plot", () => {
    const wild = [0, 1000, 3, 0, 0, 640, 2, 2, 900, 0];
    const usual = [40, 60, 55, 300, 20, 20, 31, 90, 40, 41];
    const {
      stretches,
      usual: drawn,
      base,
      quiet,
      ground,
    } = shapeOf(wild, usual, [
      { from: 1, to: 1 },
      { from: 3, to: 5 },
      { from: 8, to: 9 },
    ]);
    const paths = [drawn, base, quiet, ground, ...stretches.flatMap((one) => [one.line, one.area])];
    for (const path of paths) {
      for (const value of (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(SIZE);
      }
      expect(path).not.toMatch(/NaN|Infinity/);
    }
  });
});

describe("the ground of chance under the line", () => {
  // The day before the rise and the days after it are over their level too, as they mostly are.
  const values = [40, 41, 52, 60, 150, 212, 131, 88, 71, 58, 39];
  const usual = values.map(() => 41);

  it("runs on where a stretch ends while the line is still off its level", () => {
    const { ground, stretches } = shapeOf(values, usual, [{ from: 4, to: 6 }]);
    const [{ start, end, area }] = stretches as [(typeof stretches)[0]];
    // The stretch is cut at a day; the body it is part of begins before it and ends after it.
    const body = segments(ground).find((sub) => sub.some(({ to }) => to[1] < 10))!;
    const xs = body.flatMap(({ from, to }) => [from[0], to[0]]);
    expect(Math.min(...xs) / SIZE).toBeLessThan(start - 0.05);
    expect(Math.max(...xs) / SIZE).toBeGreaterThan(end + 0.05);
    expect(sizeOf(ground)).toBeGreaterThan(sizeOf(area));
  });

  it("is there for the bodies of a stretch only, not for every ordinary day off its level", () => {
    expect(shapeOf(values, usual, []).ground).toBe("");
    // The first day is a little under its level, a body of its own no stretch is part of.
    const { ground } = shapeOf(values, usual, [{ from: 4, to: 6 }]);
    expect(segments(ground)).toHaveLength(1);
  });

  it("is not needed where the stretch closes on its level by itself", () => {
    expect(shapeOf([10, 10, 90, 10, 10], [12, 12, 12, 12, 12], [{ from: 2, to: 2 }]).ground).toBe(
      "",
    );
  });
});

describe("the level under a stretch alone", () => {
  it("runs from foot to foot of the body a stretch is part of", () => {
    const values = [40, 41, 52, 60, 150, 212, 131, 88, 71, 39, 40];
    const { base, ground, usual } = shapeOf(
      values,
      values.map(() => 41),
      [{ from: 4, to: 6 }],
    );
    const foot = segments(ground)[0]!.flatMap(({ from, to }) => [from[0], to[0]]);
    expect(segments(base)).toHaveLength(1);
    expect(segments(base)[0]![0]!.from[0]).toBeCloseTo(Math.min(...foot), 1);
    expect(segments(base)[0]!.at(-1)!.to[0]).toBeCloseTo(Math.max(...foot), 1);
    expect(segments(usual)[0]![0]!.from[0]).toBe(0);
  });

  it("is a day wide under a day that stands alone", () => {
    const { base } = shapeOf([10, null, 70, null, 12], [10, 10, 10, 10, 10], [{ from: 2, to: 2 }]);
    const [run] = segments(base) as [Segment[]];
    expect([run[0]!.from[0], run.at(-1)!.to[0]]).toEqual([375, 625]);
  });

  it("joins where two stretches share a body, and is nothing without a stretch", () => {
    const values = [10, 60, 70, 60, 70, 60, 10];
    const usual = values.map(() => 12);
    expect(shapeOf(values, usual, []).base).toBe("");
    const { base } = shapeOf(values, usual, [
      { from: 1, to: 2 },
      { from: 4, to: 5 },
    ]);
    expect(segments(base)).toHaveLength(1);
  });
});

describe("what is still being counted", () => {
  const values = [40, 42, 39, 96, 120, 88];
  const usual = values.map(() => 41);
  const points = usualPoints(values, usual);

  it("parts the line at the last point that is final, inside a stretch", () => {
    const { stretches, quietOpen } = usualShape(points, [{ from: 3, to: 5 }], "smooth", 5);
    const [{ line, open }] = stretches as [(typeof stretches)[0]];
    // Written from the last day back, so a dash begins on it.
    expect(segments(open)[0]![0]!.from[0]).toBe(SIZE);
    expect(segments(open)[0]!.at(-1)!.to).toEqual(segments(line)[0]!.at(-1)!.to);
    expect(segments(open)[0]!.at(-1)!.to[0]).toBe(800);
    expect(quietOpen).toBe("");
  });

  it("parts the quiet line as well, and leaves the areas whole", () => {
    const final = usualShape(points, [{ from: 3, to: 3 }]);
    const counting = usualShape(points, [{ from: 3, to: 3 }], "smooth", 4);
    expect(final.quietOpen).toBe("");
    expect(segments(counting.quietOpen)[0]![0]!.from[0]).toBe(SIZE);
    expect(counting.ground).toBe(final.ground);
    expect(counting.stretches[0]!.area).toBe(final.stretches[0]!.area);
  });

  it("may take in the whole line", () => {
    const { quiet, quietOpen } = usualShape(points, [], "smooth", 0);
    expect(quiet).toBe("");
    expect(segments(quietOpen)[0]).toHaveLength(5);
  });
});

describe("what is not known", () => {
  it("breaks the line and the area at a gap", () => {
    const { stretches, quiet } = shapeOf(
      [10, 60, null, 70, 60, 10],
      [10, 10, 10, 10, 10, 10],
      [{ from: 1, to: 4 }],
    );
    const [{ line, area }] = stretches as [(typeof stretches)[0]];
    expect(segments(line)).toHaveLength(2);
    expect(segments(area)).toHaveLength(2);
    expect(heightAt(line + quiet, 400)).toBeNull();
  });

  it("draws no area where nobody knows what is usual, and keeps the line", () => {
    const { stretches, usual } = shapeOf(
      [10, 60, 70, 60, 10],
      [null, null, null, null, null],
      [{ from: 1, to: 3, direction: "more" }],
    );
    const [{ line, area, start, end }] = stretches as [(typeof stretches)[0]];
    expect(usual).toBe("");
    expect(area).toBe("");
    expect(line).not.toBe("");
    // Half a day on either side: no crossing is known.
    expect(start).toBeCloseTo(0.125, 6);
    expect(end).toBeCloseTo(0.875, 6);
  });

  it("begins the area where the level begins to be known", () => {
    const { stretches, usual } = shapeOf(
      [60, 60, 60, 60, 60],
      [null, null, 10, 10, 10],
      [{ from: 0, to: 4 }],
    );
    expect(segments(usual)[0]![0]!.from[0]).toBe(500);
    expect(segments(stretches[0]!.area)[0]![0]!.from[0]).toBe(500);
  });

  it("marks a value no line reaches, with its side where it is in a stretch", () => {
    const { lone, stretches, quiet } = shapeOf(
      [10, null, 70, null, 12],
      [10, 10, 10, 10, 10],
      [{ from: 2, to: 2 }],
    );
    expect(lone.map(({ x, direction }) => [x, direction])).toEqual([
      [0, null],
      [0.5, "more"],
      [1, null],
    ]);
    expect(stretches[0]!.line).toBe("");
    expect(quiet).toBe("");
  });

  it("draws nothing of nothing", () => {
    const empty = {
      usual: "",
      base: "",
      ground: "",
      quiet: "",
      quietOpen: "",
      stretches: [],
      lone: [],
    };
    expect(usualShape([], [{ from: 0, to: 3 }])).toEqual(empty);
    const unknown: UsualPoint[] = [0, 0.5, 1].map((x) => ({ x, y: null, usual: null }));
    expect(usualShape(unknown, [{ from: 0, to: 2 }])).toEqual(empty);
  });

  it("has no area where the line is its level", () => {
    const { stretches } = shapeOf([5, 5, 5], [5, 5, 5], [{ from: 1, to: 1 }]);
    expect(stretches[0]!.area).toBe("");
  });
});

describe("the colour of a stretch", () => {
  it("is green for more and red for less, unless told otherwise", () => {
    expect(usualPaint("more").text).toBe("text-success");
    expect(usualPaint("less").text).toBe("text-danger");
  });

  it("is Indigo for more and still red for less in the other set", () => {
    expect(usualPaint("more", "more", "accent").text).toBe("text-accent");
    expect(usualPaint("less", "more", "accent").text).toBe("text-danger");
  });

  it.each(["status", "accent"] as const)(
    "changes places in %s where less is good news",
    (colors) => {
      expect(usualPaint("less", "less", colors)).toBe(usualPaint("more", "more", colors));
      expect(usualPaint("more", "less", colors)).toBe(usualPaint("less", "more", colors));
    },
  );

  it.each(["status", "accent"] as const)("is no hue in %s where neither side is", (colors) => {
    expect(usualPaint("more", "neither", colors).text).toBe("text-fg");
    expect(usualPaint("less", "neither", colors)).toBe(usualTones[colors].neither);
  });

  it("draws a line, an area and a figure in one colour", () => {
    for (const tones of Object.values(usualTones)) {
      for (const { ink, fill } of Object.values(tones)) expect(fill).toContain(ink);
    }
  });
});
