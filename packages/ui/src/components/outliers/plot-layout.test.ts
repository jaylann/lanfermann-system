import { describe, expect, it } from "vitest";

import { linesIn, textWidthAtMost } from "@/internal/text-width";
import { threadPoints } from "@/internal/thread";

import { courses, seedArgs } from "./outlier-story-data";
import { isJudged, isOutside, type Judged, type OutlierPart, ranked, unstopped } from "./outliers";
import {
  discSizes,
  GAP,
  groundOf,
  heightsOf,
  isLoose,
  markNear,
  MOST_LINES,
  type PlotLayout,
  plotLayout,
  TIERS,
} from "./plot-layout";
import { fallOf, TIE } from "./plot-threads";

/** The same numbers in every run. */
function dice(seed: number) {
  let state = seed;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

const NAMES = [
  "Aachen",
  "Fotografieren mit dem Smartphone",
  "Töpfern",
  "Rechtschreibung und Zeichensetzung für den Beruf",
  "Selbstverteidigungskurs",
  "Schwimmen",
  "Bad Neuenahr-Ahrweiler",
  "Lüneburg, Am Sande",
];

/** Many parts around one rate, some of them really off it. */
function sample(seed: number, count: number, outliers: number, base = 0.4): Judged[] {
  const next = dice(seed);
  const parts = Array.from({ length: count }, (_, at): OutlierPart => {
    const of = Math.round(40 * 10 ** (next() * 2.2));
    const others = base * (0.97 + next() * 0.06);
    const swing = 2.58 * Math.sqrt((others * (1 - others)) / of);
    const off = at < outliers ? (1.1 + next() * 2) * (next() > 0.4 ? 1 : -1) : next() * 1.8 - 0.9;
    return {
      key: String(at),
      name: NAMES[at % NAMES.length]!,
      of,
      rate: Math.min(1, Math.max(0, others + off * swing)),
      others,
      chance: [Math.max(0, others - swing), Math.min(1, others + swing)],
    };
  });
  return ranked(parts).filter(isJudged);
}

const HEIGHT = 440;
const layoutOf = (parts: readonly Judged[], height = HEIGHT, unit = "Plätze") =>
  plotLayout(parts, {
    height,
    wordsOf: (held) => ({
      amount: `+${Math.round(Math.abs(held.worth ?? 0))}`,
      unit,
      name: held.part.name,
      rate: "31,0 % statt 48,5 %",
    }),
    middle: "Die anderen",
    measure: "Belegt",
    tick: (value) => `${Math.round(value * 100)} Pkt.`,
  });

const SIDES = ["niedriger", "höher"] as const;
/** The same without a scale: the two sides are named in its place. */
const unscaled = (parts: readonly Judged[]) =>
  plotLayout(unstopped(parts).filter(isJudged), {
    height: HEIGHT,
    wordsOf: ({ part: { name } }) => ({ amount: "000000", unit: "Plätze", name, rate: "höher" }),
    middle: "Die anderen",
    measure: "Belegt",
    sides: SIDES,
  });

const samples = Array.from({ length: 40 }, (_, at) => ({
  seed: at + 1,
  count: [2, 3, 8, 25, 54, 200][at % 6]!,
  outliers: [0, 1, 2, 5, 9, 25][(at * 5) % 6]!,
  base: [0.4, 0.05, 0.9, 0.015][at % 4]!,
}));

/** How wide the plot is in a tier: at its narrowest, somewhere in it, and at its widest. */
function plotWidths({ tiers }: PlotLayout, tier: number) {
  const { left, right } = tiers[tier]!;
  const from = TIERS[tier]!.from - left - right;
  const to = (TIERS[tier + 1]?.from ?? 1000) - left - right;
  return [from, Math.round((from + to) / 2), to] as const;
}

type Box = { left: number; right: number; top: number; bottom: number };
const meet = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** The labels of a tier as boxes in px from the plot's corner, where the plot is `plot` px wide. */
function labelBoxes(layout: PlotLayout, tierAt: number, plot: number) {
  const { large } = TIERS[tierAt]!;
  const { labels, left, right } = layout.tiers[tierAt]!;
  return layout.discs.flatMap((disc) => {
    const label = labels.get(disc.key);
    if (!label) return [];
    const more = disc.held.stand === "more";
    const { thread, first } = label;
    const begins = thread ? thread.lean - TIE : disc.size / 2 + GAP;
    const room = (more ? 1 - disc.x : disc.x) * plot + (more ? right : left) - begins;
    const { name } = disc.held.part;
    const amount = `+${Math.round(Math.abs(disc.held.worth ?? 0))}`;
    const [size, line] = large ? [13.5, 20] : [12, 16];
    const before = large && !first ? textWidthAtMost(amount, 13.5) + 8 : 0;
    const lines = Math.min(MOST_LINES, linesIn(name, size, room - before));
    const height = lines * line + (first ? (large ? 48 : 20) : 0);
    const width = Math.min(room, before + textWidthAtMost(name, size));
    const start = disc.x * plot + (more ? 1 : -1) * begins;
    const top = label.y - (thread ? (thread.up ? height : 0) : height / 2);
    return [
      {
        key: disc.key,
        name,
        left: more ? start : start - width,
        right: more ? start + width : start,
        top,
        bottom: top + height,
        thread:
          thread &&
          threadPoints(0, thread.lean, fallOf(thread, disc.size / 2)).map(
            ([x, y]) => [disc.x * plot + (more ? x : -x), disc.y + y] as const,
          ),
      },
    ];
  });
}

describe("the plot's marks", () => {
  it.each(samples)("stand inside it, on the side they are on (%o)", (one) => {
    const layout = layoutOf(sample(one.seed, one.count, one.outliers, one.base));
    const nought = layout.axis.at(0);
    for (const { x, y, size } of [...layout.dots, ...layout.discs]) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y - size / 2).toBeGreaterThanOrEqual(0);
      expect(y + size / 2).toBeLessThanOrEqual(HEIGHT);
    }
    for (const { x, held } of layout.discs) {
      if (held.stand === "more") expect(x).toBeGreaterThan(nought);
      else expect(x).toBeLessThan(nought);
    }
  });

  it("stand higher the more they were counted on", () => {
    const { down, sizeAt } = heightsOf([12, 90, 40_000], 400);
    expect(down(40_000)).toBeLessThan(down(90));
    expect(down(90)).toBeLessThan(down(12));
    expect(down(12)).toBeLessThan(400);
    expect(sizeAt(down(90))).toBeCloseTo(90);
  });

  it("stand in the middle where they are all as large, and near it where they nearly are", () => {
    // Its room above is larger, for the first name's three lines.
    expect(heightsOf([70, 70], 400).down(70)).toBeCloseTo((38 + 374) / 2);
    expect(isLoose([70, 70])).toBe(true);
    expect(isLoose([10, 60])).toBe(false);
    const { down } = heightsOf([100, 110], 400);
    expect(Math.abs(down(110) - down(100))).toBeLessThan(40);
  });

  it("have an area that is what they are worth", () => {
    const [first, second] = discSizes(
      ranked([
        { name: "a", of: 400, rate: 0.9, others: 0.5, chance: [0.4, 0.6], worth: -400 },
        { name: "b", of: 400, rate: 0.9, others: 0.5, chance: [0.4, 0.6], worth: 100 },
      ]).filter(isOutside),
    );
    expect(first).toBe(36);
    expect(second).toBe(18);
  });

  it("are seen however little they are worth, and also where nobody knows what", () => {
    const small = (more: Partial<OutlierPart>) =>
      discSizes(
        ranked([
          { name: "a", of: 9, rate: 0.9, others: 0.5, chance: [0.4, 0.6], worth: 90_000 },
          { name: "b", of: 9, rate: 0.9, others: 0.5, chance: [0.4, 0.6], ...more },
        ]).filter(isOutside),
      )[1];
    expect(small({ worth: 1 })).toBe(8);
    expect(small({ worth: null })).toBe(8);
    expect(small({ worth: 1, incomplete: true })).toBe(12);
  });
});

/** Where one side of the outline is at a height: `ground` runs down its low side and up its high one. */
const edgeAt = (points: PlotLayout["ground"], y: number) => {
  const next = Math.max(
    1,
    points.findIndex((point) => point[1] >= y),
  );
  const [[x0, y0], [x1, y1]] = [points[next - 1]!, points[next]!];
  return y1 === y0 ? x1 : x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
};

/** Both sides of the outline, each from the top down. */
const sidesOf = ({ ground }: Pick<PlotLayout, "ground">) => ({
  lows: ground.slice(0, ground.length / 2),
  highs: ground.slice(ground.length / 2).toReversed(),
});

describe("the ground of chance", () => {
  it.each(samples)("holds who is within chance, and nobody else (%o)", (one) => {
    const parts = sample(one.seed, one.count, one.outliers, one.base);
    const heights = heightsOf(
      parts.map(({ part }) => part.of),
      HEIGHT,
    );
    const { at } = groundOf(parts, heights);
    for (const held of parts) {
      const { low, high } = at(heights.down(held.part.of));
      if (held.stand === "more") expect(held.gap).toBeGreaterThan(high);
      else if (held.stand === "less") expect(held.gap).toBeLessThan(low);
      else {
        expect(held.gap).toBeLessThanOrEqual(high + 1e-9);
        expect(held.gap).toBeGreaterThanOrEqual(low - 1e-9);
      }
    }
  });

  it.each(samples)("is drawn as it is worked out, also between its steps (%o)", (one) => {
    const parts = sample(one.seed, one.count, one.outliers, one.base);
    const { ground, axis } = layoutOf(parts);
    const { down } = heightsOf(
      parts.map(({ part }) => part.of),
      HEIGHT,
    );
    const { lows, highs } = sidesOf({ ground });
    for (const { gap, stand, part } of parts) {
      const [x, y] = [axis.at(gap), down(part.of)];
      if (stand === "more") expect(x).toBeGreaterThan(edgeAt(highs, y));
      else if (stand === "less") expect(x).toBeLessThan(edgeAt(lows, y));
      else {
        expect(x).toBeLessThanOrEqual(edgeAt(highs, y) + 1e-6);
        expect(x).toBeGreaterThanOrEqual(edgeAt(lows, y) - 1e-6);
      }
    }
  });

  it("lies around the others also where their rate is below nought", () => {
    const parts = ranked(
      [40, 90, 200, 700].map((of, at): OutlierPart => ({
        name: `${at}`,
        of,
        rate: -0.05 + at / 200,
        others: -0.05,
        chance: [-0.05 - 0.4 / Math.sqrt(of), -0.05 + 0.4 / Math.sqrt(of)],
      })),
    ).filter(isJudged);
    const { at } = groundOf(parts, heightsOf([40, 90, 200, 700], HEIGHT));
    for (let y = 0; y <= HEIGHT; y += 20) {
      expect(at(y).low).toBeLessThan(0);
      expect(at(y).high).toBeGreaterThan(0);
    }
  });

  it("narrows towards those that were counted most", () => {
    const parts = sample(3, 54, 7);
    const { at } = groundOf(
      parts,
      heightsOf(
        parts.map(({ part }) => part.of),
        HEIGHT,
      ),
    );
    const widths = [0, 110, 220, 330, 440].map((y) => at(y).high - at(y).low);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
  });

  it("goes straight up where the caller asks for a least distance as well as for chance", () => {
    // Chance alone or a quarter of the others' rate, whichever is further.
    const least = 0.09 / 4;
    const parts = ranked(
      Array.from({ length: 80 }, (_, at): OutlierPart => {
        const of = Math.round(60_000 * Math.exp(-at / 12) + 60);
        const reach = Math.max(least, 2.58 * Math.sqrt((0.09 * 0.91) / of));
        return {
          name: `${at}`,
          of,
          rate: 0.09,
          others: 0.09,
          chance: [0.09 - reach, 0.09 + reach],
        };
      }),
    ).filter(isJudged);
    const heights = heightsOf(
      parts.map(({ part }) => part.of),
      HEIGHT,
    );
    const { at } = groundOf(parts, heights);
    for (const { part, high } of parts) {
      const drawn = at(heights.down(part.of)).high;
      expect(drawn / high).toBeGreaterThan(0.95);
      // A little wider at the corner between the two, which is drawn round.
      expect(drawn / high).toBeLessThan(1.2);
    }
    for (const y of [0, 40, 80, 120]) expect(at(y).high / least).toBeCloseTo(1, 1);
  });

  it("is no wavy line where few parts have ranges far off each other", () => {
    const parts = ranked(
      [340, 212, 205, 180, 96].map((of, at): OutlierPart => {
        const others = [0.24, 0.16, 0.2, 0.2, 0.2][at]!;
        const reach = 1.96 * Math.sqrt(others / of);
        return {
          name: `${at}`,
          of,
          rate: others,
          others,
          chance: [others - reach, others + reach],
        };
      }),
    ).filter(isJudged);
    const { at } = groundOf(
      parts,
      heightsOf(
        parts.map(({ part }) => part.of),
        HEIGHT,
      ),
    );
    const widths = Array.from({ length: 23 }, (_, step) => at(step * 20).high);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
  });

  it("never reaches below a rate of nought", () => {
    const parts = sample(5, 30, 2, 0.015);
    const { at } = groundOf(
      parts,
      heightsOf(
        parts.map(({ part }) => part.of),
        HEIGHT,
      ),
    );
    const most = Math.max(...parts.map(({ part }) => part.others!));
    for (let y = 0; y <= HEIGHT; y += 20) expect(at(y).low).toBeGreaterThanOrEqual(-most - 1e-9);
  });

  it("has its corner where it stops at a rate of nought", () => {
    const parts = sample(5, 30, 2, 0.015);
    const { ground } = layoutOf(parts);
    const lows = ground.slice(0, ground.findIndex(([, y]) => y === HEIGHT) + 1);
    const stop = lows.at(-1)![0];
    const corner = lows.findIndex(([x]) => x === stop);
    expect(corner).toBeGreaterThan(1);
    // Up to there it is still on its way: the last step before it is as steep as those above it.
    const steep = (at: number) =>
      (lows[at]![0] - lows[at - 1]![0]) / (lows[at]![1] - lows[at - 1]![1]);
    expect(steep(corner) / steep(corner - 1)).toBeCloseTo(1, 0);
  });

  /** A few parts of nearly one size, or of any, with ranges of every kind a caller may have. */
  const few = (seed: number): OutlierPart[] => {
    const next = dice(seed * 7919);
    const [base, apart] = [10 ** (1 + next() * 4), 10 ** (next() * 4 - 3)];
    return Array.from({ length: 1 + Math.floor(next() * 6) }, (_, at): OutlierPart => {
      const of = Math.max(1, Math.round(base * (1 + apart * next())));
      const others = 0.002 + next() * 0.6;
      // By chance alone, or by a rule of the caller's own that has nothing to do with the size.
      const reach =
        next() < 0.5 ? 1.96 * Math.sqrt((others * (1 - others)) / of) : others * (0.02 + next());
      const [low, high] = [reach * (0.2 + next()), reach * (0.2 + next())];
      return {
        name: `${at}`,
        of,
        rate: Math.max(0, others + (next() * 4 - 2) * reach),
        others,
        chance: [Math.max(0, others - low), others + high],
      };
    });
  };
  /** How often the widest distance that is counted fits between nought and the scale's end. */
  const overOf = (parts: readonly OutlierPart[]) => {
    const judged = ranked(parts).filter(isJudged);
    const counted = judged.flatMap(({ gap, low, high }) => [gap, low, high].map(Math.abs));
    return Math.max(...layoutOf(judged).axis.domain.map(Math.abs)) / Math.max(...counted);
  };

  it("never carries the scale's ends past what is counted, however few or alike the parts", () => {
    for (let seed = 1; seed <= 1500; seed++) {
      expect(overOf(few(seed)), `the parts of ${seed}`).toBeLessThan(3);
    }
  });

  it.each<[string, OutlierPart[]]>([
    [
      "two of nearly one size, the smaller one's range the wider",
      [
        { name: "a", of: 640, rate: 0.31, others: 0.12, chance: [0.08, 0.16] },
        { name: "b", of: 610, rate: 0.12, others: 0.31, chance: [0.22, 0.4] },
      ],
    ],
    [
      "the same, the larger one's the wider",
      [
        { name: "a", of: 640, rate: 0.12, others: 0.31, chance: [0.22, 0.4] },
        { name: "b", of: 636, rate: 0.31, others: 0.12, chance: [0.08, 0.16] },
      ],
    ],
    [
      "two of one size",
      [
        { name: "a", of: 640, rate: 0.31, others: 0.12, chance: [0.08, 0.16] },
        { name: "b", of: 640, rate: 0.12, others: 0.31, chance: [0.22, 0.4] },
      ],
    ],
    ["one", [{ name: "a", of: 640, rate: 0.31, others: 0.12, chance: [0.08, 0.16] }]],
    [
      "one that has hardly a range beside one that has",
      [
        { name: "a", of: 640, rate: 0.12, others: 0.12, chance: [0.12, 0.120001] },
        { name: "b", of: 620, rate: 0.31, others: 0.31, chance: [0.22, 0.4] },
      ],
    ],
    [
      "ranges that don't hold the others' own rate",
      [
        { name: "a", of: 640, rate: 0.31, others: 0.12, chance: [0.14, 0.16] },
        { name: "b", of: 620, rate: 0.12, others: 0.31, chance: [0.33, 0.4] },
      ],
    ],
  ])("stays believable at sizes nobody has: %s", (_, parts) => {
    expect(overOf(parts)).toBeLessThan(2.5);
    const judged = ranked(parts).filter(isJudged);
    const heights = heightsOf(
      judged.map(({ part }) => part.of),
      HEIGHT,
    );
    const { at } = groundOf(judged, heights);
    const wide = (y: number) => at(y).high - at(y).low;
    const largest = Math.max(...parts.map(({ of }) => of));
    const smallest = Math.min(...parts.map(({ of }) => of));
    // Over the largest part it is about as wide as beside it or narrower, under the smallest one wider:
    // never faster than the sizes change.
    const [top, end] = [heights.down(largest), heights.down(smallest)];
    expect(wide(0) / wide(top)).toBeLessThan(1.1);
    expect(wide(0) / wide(top)).toBeGreaterThan(largest / heights.sizeAt(0) / 1.1);
    expect(wide(HEIGHT) / wide(end)).toBeGreaterThan(0.9);
    expect(wide(HEIGHT) / wide(end)).toBeLessThan((smallest / heights.sizeAt(HEIGHT)) * 1.1);
  });

  it("ends at a part on the edge of its range that the caller calls unusual", () => {
    const parts = sample(8, 25, 2).map(({ part }) => part);
    const { others, chance, of } = parts.find(({ of }) => of > 200 && of < 2000)!;
    const edge = (unusual?: boolean) => {
      const own = { name: "edge", of, others, chance, rate: chance![1], unusual };
      const judged = ranked([...parts, own]).filter(isJudged);
      const { ground, axis, discs, dots } = layoutOf(judged);
      const mark = [...discs, ...dots].find(({ key }) => key === "edge")!;
      const down = heightsOf(
        judged.map(({ part }) => part.of),
        HEIGHT,
      ).down(of);
      const { highs } = sidesOf({ ground });
      return {
        isDisc: "meets" in mark,
        inside: axis.at(chance![1] - others!) <= edgeAt(highs, down),
      };
    };
    expect(edge()).toEqual({ isDisc: false, inside: true });
    expect(edge(true)).toEqual({ isDisc: true, inside: false });
  });

  it("measures nothing where every rate is the others' and has no range", () => {
    // Nobody complained anywhere.
    const parts = [900, 410, 95].map((of, at): OutlierPart => ({
      name: `${at}`,
      of,
      rate: 0,
      others: 0,
      chance: [0, 0],
    }));
    const { axis, ticks, dots } = layoutOf(ranked(parts).filter(isJudged));
    expect(axis.at(0)).toBeCloseTo(0.5);
    expect(ticks.map(({ value }) => value)).toEqual([0]);
    expect(dots.map(({ x }) => x)).toEqual([0.5, 0.5, 0.5]);
  });

  it("does not fill the plot from side to side", () => {
    for (const one of samples) {
      const { ground } = layoutOf(sample(one.seed, one.count, one.outliers, one.base));
      const xs = ground.map(([x]) => x);
      // One side may end where a rate of nought does, which is the plot's own end.
      expect(Math.max(...xs)).toBeLessThan(1);
    }
  });
});

describe("the names beside the discs", () => {
  it.each(samples)("lie on nothing, at any width (%o)", (one) => {
    const layout = layoutOf(sample(one.seed, one.count, one.outliers, one.base));
    TIERS.forEach((_, tier) => {
      for (const plot of plotWidths(layout, tier)) {
        const labels = labelBoxes(layout, tier, plot);
        labels.forEach((label, at) => {
          for (const other of labels.slice(at + 1)) {
            expect(meet(label, other), `${label.name} on ${other.name}, ${plot}px`).toBe(false);
          }
          for (const { key, x, y, size } of layout.discs) {
            if (key === label.key) continue;
            const half = size / 2;
            const disc = {
              left: x * plot - half,
              right: x * plot + half,
              top: y - half,
              bottom: y + half,
            };
            // Its letters: a line is 4px higher than they are, above and below.
            const letters = { ...label, top: label.top + 4, bottom: label.bottom - 4 };
            expect(meet(letters, disc), `${label.name} on a disc, ${plot}px`).toBe(false);
          }
        });
      }
    });
  });

  it.each(samples)("are told apart where one takes several lines (%o)", (one) => {
    const layout = layoutOf(sample(one.seed, one.count, one.outliers, one.base));
    TIERS.forEach((_, tier) => {
      const [plot] = plotWidths(layout, tier);
      const boxes = labelBoxes(layout, tier, plot);
      boxes.forEach((box, at) => {
        for (const other of boxes.slice(at + 1)) {
          const beside = box.left < other.right && other.left < box.right;
          if (!beside || Math.max(...[box, other].map((one) => one.bottom - one.top)) <= 20)
            continue;
          const between = Math.max(box.top - other.bottom, other.top - box.bottom);
          expect(between, `${box.name} and ${other.name}`).toBeGreaterThanOrEqual(5);
        }
      });
    });
  });

  it.each(samples)("keep off the ground of chance (%o)", (one) => {
    const layout = layoutOf(sample(one.seed, one.count, one.outliers, one.base));
    const half = layout.ground.length / 2;
    const [lows, highs] = [layout.ground.slice(0, half), layout.ground.slice(half)];
    TIERS.forEach((_, at) => {
      for (const plot of plotWidths(layout, at)) {
        for (const label of labelBoxes(layout, at, plot)) {
          const rows = (side: typeof lows) =>
            side.filter(([, y]) => y >= label.top && y <= label.bottom).map(([x]) => x * plot);
          const on = rows(highs).some((x, row) => label.left < x && label.right > rows(lows)[row]!);
          expect(on, `${label.name}, ${plot}px`).toBe(false);
        }
      }
    });
  });

  it.each(samples)("stay inside the figure (%o)", (one) => {
    const layout = layoutOf(sample(one.seed, one.count, one.outliers, one.base));
    TIERS.forEach(({ plot: least }, tier) => {
      const { left, right } = layout.tiers[tier]!;
      const [plot] = plotWidths(layout, tier);
      expect(plot).toBeGreaterThanOrEqual(least);
      for (const label of labelBoxes(layout, tier, plot)) {
        expect(label.left).toBeGreaterThanOrEqual(-left - 0.5);
        expect(label.right).toBeLessThanOrEqual(plot + right + 0.5);
        expect(label.top).toBeGreaterThanOrEqual(0);
        expect(label.bottom).toBeLessThanOrEqual(HEIGHT);
      }
    });
  });

  it.each(samples)("are nearer to their own disc than to one over or under it (%o)", (one) => {
    const layout = layoutOf(sample(one.seed, one.count, one.outliers, one.base));
    TIERS.forEach((_, tier) => {
      const [plot] = plotWidths(layout, tier);
      for (const { key, top, bottom, thread } of labelBoxes(layout, tier, plot)) {
        const own = layout.discs.find((disc) => disc.key === key)!;
        // The first one's lines are of three heights, and one on a thread is tied to its disc.
        if (own === layout.discs[0] || thread) continue;
        for (const other of layout.discs) {
          const isOver = Math.abs(other.x - own.x) * plot < 24;
          const isApart = Math.abs(other.y - own.y) >= (other.size + own.size) / 2;
          if (other === own || !isOver || !isApart) continue;
          for (const line of [top + 8, bottom - 8]) {
            expect(Math.abs(line - own.y)).toBeLessThan(Math.abs(line - other.y) + 2);
          }
        }
      }
    });
  });

  it("name the one that is worth the most, also on a phone", () => {
    for (const one of samples.filter(({ count, outliers }) => outliers <= count / 4)) {
      const layout = layoutOf(sample(one.seed, one.count, one.outliers, one.base));
      const first = layout.discs[0];
      if (!first) continue;
      for (const { labels } of layout.tiers) expect(labels.has(first.key)).toBe(true);
    }
  });
});

describe("the names that hang on a thread", () => {
  /** Discs beside each other at one height, more of them than have room for a name beside them. */
  const beside = Array.from({ length: 40 }, (_, seed) => {
    const next = dice((seed + 1) * 104_729);
    const parts = Array.from({ length: 18 }, (_, at): OutlierPart => {
      const of = at < 6 ? Math.round(380 + next() * 60) : Math.round(90 * 10 ** (next() * 1.4));
      const others = 0.5;
      const swing = 2.58 * Math.sqrt(0.25 / of);
      const off = at < 6 ? (1.1 + next() * 3) * (next() > 0.3 ? 1 : -1) : next() * 1.8 - 0.9;
      return {
        name: NAMES[at % NAMES.length]!,
        key: String(at),
        of,
        rate: Math.min(1, Math.max(0, others + off * swing)),
        others,
        chance: [others - swing, others + swing],
      };
    });
    return { seed, layout: layoutOf(ranked(parts).filter(isJudged)) };
  });
  const everywhere = [
    ...beside,
    ...samples.map((one) => ({
      seed: 100 + one.seed,
      layout: layoutOf(sample(one.seed, one.count, one.outliers, one.base)),
    })),
  ];

  it("are those that have no place beside their disc, in a wide plot only", () => {
    const judged = ranked(seedArgs.data).filter(isJudged);
    const { discs, tiers } = layoutOf(judged);
    tiers.forEach(({ labels }, at) => {
      const hung = [...labels].filter(([, { thread }]) => thread).map(([key]) => key);
      if (!TIERS[at]!.large) expect(hung).toEqual([]);
      else {
        expect(labels.size).toBe(discs.length);
        expect(hung).toEqual(["Gelbe Birne", "Schwarze Krim, zweite Aussaat", "Harzfeuer"]);
      }
    });
  });

  it("write the first one like the others where it is too large for any place", () => {
    const judged = ranked(courses).filter(isJudged);
    const { discs, tiers } = layoutOf(judged, HEIGHT, "Buchungen");
    const firsts = tiers.map(({ labels }) => labels.get(discs[0]!.key));
    expect(firsts.map((label) => label?.first)).toEqual([true, true, true, false, true]);
    expect(tiers[3]!.labels.size).toBe(discs.length);
  });

  it("stand off the ground where a part of its own verdict cuts a notch into it", () => {
    for (let seed = 1; seed <= 200; seed++) {
      // Ranges of 99 in 100, and a page that already calls unusual what 95 of 100 would leave out.
      const parts = sample(seed, 40, 4).map(({ part }) => {
        const [low, high] = part.chance!;
        const off = part.rate! - part.others!;
        const allowed = (off > 0 ? high - part.others! : part.others! - low) * (1.96 / 2.58);
        return { ...part, unusual: Math.abs(off) > allowed };
      });
      const layout = layoutOf(ranked(parts).filter(isJudged));
      const { lows, highs } = sidesOf(layout);
      TIERS.forEach((_, tier) => {
        for (const plot of plotWidths(layout, tier))
          for (const { name, left, right, top, bottom } of labelBoxes(layout, tier, plot))
            for (let y = top + 4; y <= bottom - 4; y += 4) {
              const isOn = right > edgeAt(lows, y) * plot + 1 && left < edgeAt(highs, y) * plot - 1;
              expect(isOn, `${name} of ${seed}, ${plot}px`).toBe(false);
            }
      });
    }
  });

  it("take with them a name that stands right under their disc and would read as its own", () => {
    // Hidden amounts: beside its disc „Harzfeuer“ has room for its name alone, right under the disc of
    // „Berner Rose“, whose own hangs over it on a thread.
    const parts = ranked(seedArgs.data).filter(isJudged);
    const { labels } = plotLayout(parts, {
      height: HEIGHT,
      wordsOf: ({ part: { name } }, first) => ({
        amount: first ? "8888888" : "",
        unit: "Keimlinge",
        name,
        rate: "53,5 % statt 74,4 %",
      }),
      middle: "Die anderen",
      measure: "Gekeimt",
      tick: String,
    }).tiers[3]!;
    expect(labels.get("Berner Rose")!.thread?.up).toBe(true);
    expect(labels.get("Harzfeuer")!.thread?.up).toBe(false);
  });

  it("bend gently: a short thread that leans is a hook", () => {
    for (const { layout } of everywhere)
      for (const { labels } of layout.tiers)
        for (const { thread } of labels.values())
          if (thread?.lean)
            expect(thread.length - Math.abs(thread.lean)).toBeGreaterThanOrEqual(12);
  });

  it("lie on nothing, and neither does their thread, at any width", () => {
    let hung = 0;
    let bent = 0;
    for (const { seed, layout } of everywhere) {
      const { lows, highs } = sidesOf(layout);
      TIERS.forEach((_, tier) => {
        for (const plot of plotWidths(layout, tier)) {
          const boxes = labelBoxes(layout, tier, plot);
          for (const { key, name, thread, ...box } of boxes) {
            if (!thread) continue;
            hung++;
            if (thread[0]![0] !== thread.at(-1)![0]) bent++;
            const where = `${name} of ${seed}, ${plot}px`;
            // It ties the two together: from the disc's edge to the words, a little inside of them.
            const own = layout.discs.find((disc) => disc.key === key)!;
            const [from, to] = [thread[0]!, thread.at(-1)!];
            expect(Math.hypot(from[0] - own.x * plot, from[1] - own.y)).toBeCloseTo(own.size / 2);
            expect(Math.min(Math.abs(to[1] - box.top), Math.abs(to[1] - box.bottom))).toBeLessThan(
              1,
            );
            expect(to[0], where).toBeGreaterThan(box.left);
            expect(to[0], where).toBeLessThan(box.right);

            for (const other of boxes) {
              if (other.key === key) continue;
              expect(meet(box, other), `${where} on ${other.name}`).toBe(false);
              for (const [x, y] of thread) {
                const at = { left: x - 1, right: x + 1, top: y - 1, bottom: y + 1 };
                expect(meet(at, other), `the thread of ${where} on ${other.name}`).toBe(false);
              }
            }
            for (const disc of layout.discs) {
              if (disc.key === key) continue;
              const away = (x: number, y: number) =>
                Math.hypot(disc.x * plot - x, disc.y - y) - disc.size / 2;
              const nearest = away(
                Math.min(box.right, Math.max(box.left, disc.x * plot)),
                Math.min(box.bottom, Math.max(box.top, disc.y)),
              );
              expect(nearest, `${where} on a disc`).toBeGreaterThan(4);
              for (const [x, y] of thread)
                expect(away(x, y), `the thread of ${where} on a disc`).toBeGreaterThan(2);
            }
            for (const [x, y] of [
              ...thread,
              [box.left, box.top],
              [box.right, box.bottom],
            ] as const) {
              const isOn = x > edgeAt(lows, y) * plot && x < edgeAt(highs, y) * plot;
              expect(isOn, `${where} on the ground`).toBe(false);
            }
          }
        }
      });
    }
    // There are enough of both kinds for this to say something.
    expect(hung).toBeGreaterThan(200);
    expect(bent).toBeGreaterThan(20);
  });
});

describe("the scale under the plot", () => {
  // The ranges of these samples stop at nought, and those near one at all.
  it.each(samples)("draws no end of the ground without it, and else the same (%o)", (one) => {
    const parts = sample(one.seed, one.count, one.outliers, one.base);
    const [layout, scaled] = [unscaled(parts), layoutOf(parts)];
    const isStopped = ({ ground }: PlotLayout) =>
      sidesOf({ ground }).lows.some(([x, y], at, all) => {
        const before = all[at - 1];
        return before && x === before[0] && y > before[1];
      });
    expect(isStopped(layout)).toBe(false);
    const isOpen = unstopped(parts).every(
      ({ low, high }, at) => low === parts[at]!.low && high === parts[at]!.high,
    );
    if (isOpen && !isStopped(scaled)) {
      expect([layout.ground, layout.dots, layout.discs]).toEqual([
        ...[scaled.ground, scaled.dots, scaled.discs],
      ]);
    }
    const { lows, highs } = sidesOf(layout);
    for (const { held, x, y } of layout.dots) {
      expect(x, held.key).toBeGreaterThan(edgeAt(lows, y) - 0.01);
      expect(x, held.key).toBeLessThan(edgeAt(highs, y) + 0.01);
    }
  });

  it.each(samples)("names the two sides without it (%o)", (one) => {
    const layout = unscaled(sample(one.seed, one.count, one.outliers, one.base));
    // One of them may have no room beside the middle, in no tier: then it is left out.
    expect([0, -1, 1]).toEqual(expect.arrayContaining(layout.ticks.map(({ value }) => value)));
    expect(layout.ticks.every(({ x }) => x === layout.axis.at(0))).toBe(true);
    expect(layout.ticks.length).toBeGreaterThan(1);
    const width = (value: number) =>
      textWidthAtMost(value === 0 ? "Die anderen" : SIDES[value < 0 ? 0 : 1], 12);
    TIERS.forEach((_, tier) => {
      const { ticks, left, right } = layout.tiers[tier]!;
      for (const plot of plotWidths(layout, tier)) {
        const words = layout.ticks
          .filter(({ value }) => ticks.has(value))
          .map(({ value, x, aside }) => ({
            from: x * plot + aside - width(value) / 2,
            to: x * plot + aside + width(value) / 2,
          }))
          .sort((a, b) => a.from - b.from);
        expect(words[0]!.from).toBeGreaterThanOrEqual(-left);
        expect(words.at(-1)!.to).toBeLessThanOrEqual(plot + right);
        words.slice(1).forEach(({ from }, at) => expect(from - words[at]!.to).toBeGreaterThan(8));
      }
    });
  });

  it.each(samples)("has room for each word it shows, and a measure (%o)", (one) => {
    const layout = layoutOf(sample(one.seed, one.count, one.outliers, one.base));
    TIERS.forEach((_, tier) => {
      const { ticks, left, right, measure } = layout.tiers[tier]!;
      const shown = layout.ticks.filter(({ value }) => ticks.has(value));
      expect(shown.some(({ value }) => value === 0)).toBe(true);
      // On the smallest phone the word in the middle may leave no room for a mark on either side.
      if (tier > 0) expect(shown.length).toBeGreaterThan(1);
      for (const plot of plotWidths(layout, tier)) {
        const boxes = shown.map(({ value, x }) => {
          const word = value === 0 ? "Die anderen" : `${Math.round(value * 100)} Pkt.`;
          const half = textWidthAtMost(word, 12) / 2;
          return { left: x * plot - half, right: x * plot + half, top: 0, bottom: 1 };
        });
        const end = plot + right;
        if (measure) {
          boxes.push({ left: end - textWidthAtMost("Belegt", 12), right: end, top: 0, bottom: 1 });
        }
        boxes.forEach((box, at) => {
          expect(box.left).toBeGreaterThanOrEqual(-left - 0.1);
          expect(box.right).toBeLessThanOrEqual(end + 0.1);
          for (const other of boxes.slice(at + 1)) expect(meet(box, other)).toBe(false);
        });
      }
    });
  });
});

describe("discs on nearly the same spot", () => {
  const near = (name: string, of: number, rate: number): OutlierPart => ({
    name,
    of,
    rate,
    others: 0.45,
    chance: [0.42, 0.48],
  });
  const discsOf = (...parts: OutlierPart[]) =>
    layoutOf(ranked([near("Gitarre", 9000, 0.4), ...parts]).filter(isJudged)).discs.slice(1);

  it("are moved apart in height until both are seen, and only as far as that", () => {
    const [first, second] = discsOf(near("a", 480, 0.65), near("b", 479, 0.65));
    expect(second!.x).toBeCloseTo(first!.x);
    expect(Math.abs(second!.y - first!.y)).toBe(6);
  });

  it("stay where they are when both are seen already", () => {
    const [first, second] = discsOf(near("a", 480, 0.65), near("b", 420, 0.65));
    const { down } = heightsOf([9000, 420], HEIGHT);
    expect(first!.y).toBe(Math.round(down(480)));
    expect(second!.y).toBe(Math.round(down(420)));
  });
});

describe("the mark a pointer means", () => {
  const marks = [
    { key: "large", x: 0.5, y: 50, size: 36 },
    { key: "on it", x: 0.56, y: 50, size: 8 },
    { key: "far", x: 0.9, y: 50, size: 6 },
  ];
  const at = (x: number, y = 50, reach = 8) => markNear(marks, { x, y }, 100, reach)?.key;

  it("is the nearest within reach, or none", () => {
    expect(at(35)).toBe("large");
    expect(at(84)).toBe("far");
    expect(at(78)).toBeUndefined();
    expect(at(78, 50, 22)).toBe("far");
  });

  it("is the smaller one where it lies on a larger", () => {
    expect(at(57)).toBe("on it");
    expect(at(45)).toBe("large");
  });
});
