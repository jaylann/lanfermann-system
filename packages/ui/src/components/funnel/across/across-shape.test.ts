import { describe, expect, it } from "vitest";

import {
  type Band,
  bankLine,
  banksOf,
  type Fall,
  fallCorners,
  fallShape,
  lightShape,
  past,
  type Piece,
  pieceBox,
  pieceCorners,
  pieceShape,
  px,
  reachOf,
  seamShape,
  stripShape,
  tongueOf,
  waitingDrop,
  waitingLine,
} from "./across-shape";

type Point = readonly [number, number];
/** The piece's box around a cell so large, as `funnel-river-across.css` lays it. */
const boxOf = (cell: Point, below: number = pieceBox.below, turned = false): Point => {
  const long = pieceBox.before + pieceBox.past;
  return turned
    ? [cell[0] + pieceBox.over + below, cell[1] + long]
    : [cell[0] + long, cell[1] + pieceBox.over + below];
};
const length = (text: string, of: number) => {
  const [, share = "0", sign = "+", rest = "0"] =
    /^calc\((-?[\d.]+)% ([+-]) (-?[\d.]+)px\)$/.exec(text) ?? [];
  if (text.startsWith("calc"))
    return (Number(share) / 100) * of + Number(`${sign}1`) * Number(rest);
  return text.endsWith("%") ? (Number.parseFloat(text) / 100) * of : Number.parseFloat(text);
};
const pointsIn = (text: string, box: Point): Point[] => {
  const all = text.match(/calc\([^)]*\)|-?[\d.]+(?:px|%)/g) ?? [];
  return Array.from({ length: all.length / 2 }, (_, at) => [
    length(all[2 * at]!, box[0]),
    length(all[2 * at + 1]!, box[1]),
  ]);
};
/** An outline as the points it runs through, in px of a box. */
function trace(outline: string, box: Point): Point[] {
  if (outline.startsWith("polygon")) return pointsIn(outline, box);
  const points: Point[] = [];
  for (const command of outline.replace(/^\w+\(|\)$/g, "").split(/,\s*(?=from|line|curve|close)/)) {
    const [a, b, c] = pointsIn(command, box);
    const last = points.at(-1);
    if (command.startsWith("curve") && last && a && b && c) {
      for (let step = 1; step <= 24; step += 1) {
        const t = step / 24;
        const on = (i: 0 | 1) =>
          (1 - t) ** 3 * last[i] +
          3 * (1 - t) ** 2 * t * b[i] +
          3 * (1 - t) * t ** 2 * c[i] +
          t ** 3 * a[i];
        points.push([on(0), on(1)]);
      }
    } else if (a) points.push(a);
  }
  return points;
}
const kinds = (outline: string) => outline.match(/\b(?:from|line|curve|close)\b/g)!.join(" ");
/** How far a point is from an outline's nearest one. */
const near = ([x, y]: Point, outline: readonly Point[]) => {
  let least = Infinity;
  outline.forEach(([x1, y1], at) => {
    const [x0, y0] = outline[(at || outline.length) - 1]!;
    const [dx, dy] = [x1 - x0, y1 - y0];
    const long = dx * dx + dy * dy;
    const t = long === 0 ? 0 : Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / long));
    least = Math.min(least, Math.hypot(x - x0 - t * dx, y - y0 - t * dy));
  });
  return least;
};

const cell: Point = [120, 240];
const section = (band: Band, more: Partial<Piece> = {}): Piece => ({
  from: band,
  to: band,
  start: px(0),
  end: past(0),
  head: "round",
  foot: "tongue",
  ...more,
});
const falling = (more: Partial<Fall> = {}): Fall => ({
  from: [40, 90],
  at: px(12),
  wide: 50,
  to: 200,
  inner: 12,
  ...more,
});

describe("a stream along its column", () => {
  const bands: Band[] = [
    [0, 200],
    [0, 2],
    [0, 1],
    [30, 41],
  ];
  const heads = ["round", "flat"] as const;
  const feet = ["tongue", "square", "round", "open"] as const;

  it("never leaves the box it is painted in", () => {
    const box = boxOf(cell);
    for (const band of bands)
      for (const head of heads)
        for (const foot of feet)
          for (const inset of [0, 1] as const) {
            for (const [x, y] of trace(pieceShape(section(band, { head, foot }), inset), box)) {
              expect(x).toBeGreaterThanOrEqual(0);
              expect(x).toBeLessThanOrEqual(box[0]);
              expect(y).toBeGreaterThanOrEqual(pieceBox.over + band[0] - 1e-6);
              expect(y).toBeLessThanOrEqual(pieceBox.over + band[1] + 1e-6);
            }
          }
  });

  it("has the same commands whatever it draws, so one moves into another", () => {
    const all = bands.flatMap((band) => [
      kinds(pieceShape(section(band), 0)),
      kinds(pieceShape(section(band, { bend: [px(6), past(-12)], to: [80, 90] }), 1)),
    ]);
    expect(new Set(all).size).toBe(1);
    const blunt = bands.map((band) => kinds(pieceShape(section(band, { foot: "round" }), 0)));
    expect(new Set([...blunt, kinds(pieceShape(section([0, 50], { foot: "open" }), 1))]).size).toBe(
      1,
    );
  });

  it("has an edge of a pixel all round, on a steep slant as well", () => {
    const box = boxOf([72, 160], 40);
    // The arm of a last step: from its slice at the top to a row 150px further down.
    const arm: Piece = {
      from: [20, 34],
      to: [4, 18],
      start: px(0),
      end: past(0),
      bend: [px(6), past(-12)],
      long: 54,
      head: "flat",
      foot: "round",
      hangs: "to",
      tall: 110,
      reach: { below: 40 },
    };
    const tall = boxOf([72, 110], 40);
    const edge = trace(pieceShape(arm, 0), tall);
    // Between its two ends, where the face runs a pixel further on under what is drawn before it.
    const inside = trace(pieceShape(arm, 1), tall).filter(([x]) => x > 6 && x < 66);
    expect(inside.length).toBeGreaterThan(20);
    for (const point of inside) {
      expect(near(point, edge)).toBeGreaterThan(0.72);
      expect(near(point, edge)).toBeLessThan(1.3);
    }
    expect(box[0]).toBe(tall[0]);
  });

  it("stays as wide on a slant as on the level where it is thin", () => {
    const arm = (even: boolean): Piece => ({
      from: [20, 24],
      to: [120, 124],
      start: px(0),
      end: past(0),
      bend: [px(6), past(-12)],
      long: 54,
      even,
      head: "flat",
      foot: "round",
    });
    const box = boxOf([72, 160]);
    const thick = (even: boolean) => {
      const outline = trace(pieceShape(arm(even), 0), box);
      const middle = outline.filter(([x, y]) => y > 60 && y < 90 && x > 0);
      const [left, right] = [middle.slice(0, middle.length / 2), middle.slice(middle.length / 2)];
      return Math.min(...left.map((point) => near(point, right)));
    };
    expect(thick(true)).toBeGreaterThan(3.2);
    expect(thick(false)).toBeLessThan(2);
  });

  it("is counted from the lower end of its cell where its words stand", () => {
    const piece = section([0, 20], {
      to: [6, 26],
      hangs: "to",
      foot: "round",
      reach: { below: 26 },
    });
    const at = (high: number) =>
      Math.max(...trace(pieceShape(piece, 0), boxOf([72, high], 26)).map(([, y]) => y));
    expect(at(140) - at(100)).toBeCloseTo(40);
    expect(at(100)).toBeCloseTo(pieceBox.over + 100 + 26);
  });

  it("is itself turned on its side where the river runs down", () => {
    const piece = section([10, 60]);
    const across = trace(pieceShape(piece, 0), boxOf(cell));
    const down = trace(
      pieceShape({ ...piece, turned: true }, 0),
      boxOf([cell[1], cell[0]], undefined, true),
    );
    down.forEach(([x, y], at) => {
      expect(x).toBeCloseTo(across[at]![1]);
      expect(y).toBeCloseTo(across[at]![0]);
    });
  });

  it("ends in a tongue that is no longer than its box reaches past the line", () => {
    expect(tongueOf([0, 200])).toBe(6);
    expect(tongueOf([0, 10])).toBeCloseTo(1.6);
    expect(tongueOf([0, 0])).toBe(0);
    const [x] = [Math.max(...trace(pieceShape(section([0, 200]), 0), boxOf(cell)).map(([x]) => x))];
    expect(x).toBeCloseTo(pieceBox.before + cell[0] + 6);
  });
});

describe("the box of a stream beside a row", () => {
  it("reaches to where it runs beside its words, and to its slice of the river", () => {
    expect(reachOf(100, [4, 24], [90, 110]).below).toBe(24 + pieceBox.below);
    // The rows add up to less than the river: the slice lies under the row.
    expect(reachOf(30, [4, 14], [60, 120]).below).toBe(90 + pieceBox.below);
  });
});

describe("what lies in a tongue", () => {
  it("catches its light right behind the edge, a pixel wide", () => {
    const band: Band = [0, 120];
    const box = boxOf(cell);
    const light = trace(lightShape(band, past(0)), box);
    const edge = Math.max(...trace(pieceShape(section(band), 0), box).map(([x]) => x));
    expect(Math.min(...light.map(([x]) => x))).toBeCloseTo(pieceBox.before + cell[0]);
    expect(Math.max(...light.map(([x]) => x))).toBeCloseTo(edge + 1);
  });

  it("runs a seam on to the end of the tongue, a pixel wide on whole pixels", () => {
    const seam = trace(seamShape([0, 120], 50), boxOf(cell));
    expect(seam.map(([, y]) => y - pieceBox.over)).toEqual([49, 49, 50, 50]);
    const end = Math.max(...seam.map(([x]) => x)) - pieceBox.before - cell[0];
    expect(end).toBeGreaterThan(4);
    expect(end).toBeLessThanOrEqual(6);
  });
});

describe("a stream that turns off", () => {
  it("lands where its words begin, as wide as it is", () => {
    const outline = trace(fallShape(falling(), 0), boxOf(cell));
    const foot = outline.filter(([, y]) => y > 190);
    const xs = foot.map(([x]) => x - pieceBox.before);
    expect(Math.min(...xs)).toBeCloseTo(12);
    expect(Math.max(...xs)).toBeCloseTo(62);
    expect(Math.max(...outline.map(([, y]) => y))).toBeCloseTo(pieceBox.over + 200);
  });

  it("lands at the lower end of its cell where it hangs from its words, however high that is", () => {
    for (const high of [120, 200, 260]) {
      const box = boxOf([cell[0], high]);
      const hung = falling({ to: 0, hangs: true });
      const outline = trace(fallShape(hung, 0), box);
      expect(Math.max(...outline.map(([, y]) => y))).toBeCloseTo(pieceBox.over + high);
      // All of it but its foot stays where the river is.
      expect(outline.slice(0, 26)).toEqual(
        trace(fallShape(falling({ to: high }), 0), box).slice(0, 26),
      );
      const corners = trace(fallCorners(hung), box);
      expect(Math.max(...corners.map(([, y]) => y))).toBeCloseTo(pieceBox.over + high);
    }
  });

  it("has a face inside its edge", () => {
    const box = boxOf(cell);
    const edge = trace(fallShape(falling(), 0), box);
    for (const point of trace(fallShape(falling(), 1), box).filter(([x]) => x > 2)) {
      expect(near(point, edge)).toBeGreaterThan(0.8);
      expect(near(point, edge)).toBeLessThan(1.3);
    }
  });

  it("has the same commands as a thread and as a flood", () => {
    const all = [
      falling(),
      falling({ from: [0, 2], wide: 2 }),
      falling({ joins: true, at: px(30) }),
    ];
    expect(new Set(all.map((fall) => kinds(fallShape(fall, 0)))).size).toBe(1);
    expect(new Set(all.map((fall) => kinds(fallShape(fall, 1)))).size).toBe(1);
  });

  it("is a dashed line down the middle where its two edges would touch", () => {
    const thin = waitingLine({ from: [38, 40], wide: 2, to: 200, inner: 12 }, 4);
    // Two px thick and in the middle of a whole one, so it lies on two whole pixels.
    expect(thin.banks).toEqual([39]);
    expect(thin.d.startsWith("M-4 39L-12 39")).toBe(true);
    expect(thin.d.endsWith("L1 200")).toBe(true);
    const wide = waitingLine({ from: [38, 58], wide: 20, to: 200, inner: 12 }, 4);
    // Both of its banks begin at the line, unless another dashed line runs along the outer one.
    expect(wide.banks).toEqual([57.5, 38.5]);
    expect(wide.d.startsWith("M-4 38.5L-12 38.5A")).toBe(true);
    expect(wide.d.match(/A/g)).toHaveLength(4);
    const along = waitingLine({ from: [38, 58], wide: 20, to: 200, inner: 12 }, 4, true);
    expect(along.banks).toEqual([57.5]);
    // There it begins where it has left that line by its own thickness.
    expect(/^M(-?[\d.]+) 39.5A/.exec(along.d)?.[1]).toBeDefined();
  });

  it("closes at its end, however thin it is", () => {
    const { d } = waitingLine({ from: [38, 43], wide: 5, to: 200, inner: 12 }, 4);
    // Two quarters of a circle that meet in the middle, and none that runs past the other.
    expect(d).toContain("L4.5 197.5A2 2 0 0 1 2.5 199.5L2.5 199.5A2 2 0 0 1 0.5 197.5");
  });
});

describe("a dashed stream that hangs from its words", () => {
  const all = (drop: ReturnType<typeof waitingDrop>) => drop.bends.map(({ d }) => d);

  it("bends out of the river, falls straight and closes at its foot", () => {
    const drop = waitingDrop({ from: [38, 58], wide: 20, inner: 12 }, 4);
    // Both of its banks begin at the line and lead to where they run straight down.
    expect(all(drop).map((d) => d.split("L")[0])).toEqual(["M-4 38.5", "M-4 57.5"]);
    expect(drop.falls).toEqual([
      { x: 19.5, y: 70 },
      { x: 0.5, y: 70 },
    ]);
    for (const [at, { x, y }] of drop.falls.entries())
      expect(all(drop)[at]!.endsWith(`${x} ${y}`)).toBe(true);
    expect(drop.foot!.d.startsWith("M19.5 0")).toBe(true);
    expect(drop.foot!.d.endsWith("0.5 0")).toBe(true);
  });

  it("is one line down the middle where its two edges would touch, and has no foot", () => {
    const drop = waitingDrop({ from: [38, 40], wide: 2, inner: 12 }, 4);
    expect(all(drop)).toEqual(["M-4 39L-12 39A13 13 0 0 1 1 52"]);
    expect(drop.falls).toEqual([{ x: 1, y: 52 }]);
    expect(drop.foot).toBeNull();
  });

  it("begins where it has left another dashed line that runs along it", () => {
    const [outer] = all(waitingDrop({ from: [38, 58], wide: 20, inner: 12 }, 4, true));
    expect(/^M(-?[\d.]+) 39.5A/.exec(outer!)?.[1]).toBeDefined();
  });
});

describe("a dashed arm of the end", () => {
  const [from, to, bend] = [[60, 80] as const, [96, 116] as const, [6, 60] as const];
  /** The points of a bank in px, `tall` px high as it is drawn. */
  const points = (d: string, tall: number) =>
    [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y) * tall]);

  it("is as wide on its slant as at its ends", () => {
    const [upper, lower] = banksOf(from, to, bend, true);
    expect(upper.shift).toBeCloseTo(-lower.shift);
    expect(upper.shift).toBeGreaterThan(5);
    // However early the one over it falls, it leaves along the river.
    const [, steep] = banksOf(from, [400, 420], bend, true, { bend, tall: 300, shift: -19 });
    expect(steep.shift).toBe(-19);
    // Under another one it falls as early, and stays as wide.
    const [, over] = banksOf([58, 60], [80, 82], bend, true);
    const [up, low] = banksOf(from, to, bend, true, over);
    expect(up.shift).toBeCloseTo(over.shift);
    expect(up.shift - low.shift).toBeCloseTo(upper.shift - lower.shift);
    expect(banksOf(from, to, bend, false).map(({ shift }) => Math.abs(shift))).toEqual([0, 0]);
  });

  it("begins at the line, and beside water only where it is clear of it", () => {
    const [upper] = banksOf(from, to, bend, true);
    // It is drawn from its end back to the line.
    expect(bankLine(upper, 68)).toMatch(/^M68 1L60 1C.* 6 0H0$/);
    const [, over] = banksOf([40, 60], [70, 90], bend, false);
    const [x, y] = points(bankLine(upper, 68, over), upper.tall).at(-1) as [number, number];
    expect(x).toBeGreaterThan(6);
    expect(y).toBeGreaterThan(1);
    expect(y).toBeLessThan(upper.tall);
  });
});

describe("the light under a tongue", () => {
  it("ends a pixel inside its stream, and runs on where the next one has its tone", () => {
    expect(stripShape([10, 30])).toBe("inset(13px 0 calc(100% - 31px) 0)");
    expect(stripShape([10, 30], false, [true, false])).toBe("inset(12px 0 calc(100% - 31px) 0)");
    expect(stripShape([10, 30], true, [false, true])).toBe("inset(0 calc(100% - 32px) 0 13px)");
  });
});

describe("a browser without shape()", () => {
  it("has the same streams cut straight", () => {
    const stream = trace(pieceCorners(section([0, 200])), boxOf(cell));
    const ys = stream.map(([, y]) => y - pieceBox.over);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([0, 200]);
    const fall = trace(fallCorners(falling()), boxOf(cell));
    expect(Math.max(...fall.map(([, y]) => y - pieceBox.over))).toBe(200);
    expect([stream.length, fall.length]).toEqual([8, 8]);
  });
});
