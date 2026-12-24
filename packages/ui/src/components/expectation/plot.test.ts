import { describe, expect, it } from "vitest";

import { SIZE } from "@/internal/chart/path";

import { apart, lineOf, momentOf, plotOf, toldArea } from "./plot";
import { readingOf } from "./reading";
import * as trials from "./story-data";

const all = Object.entries(trials).filter(
  (entry): entry is [string, trials.Trial] => typeof entry[1] === "object",
);

/** Every number of a path, in pairs. */
const pointsOf = (path: string) =>
  [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => ({
    x: Number(x) / SIZE,
    y: Number(y) / SIZE,
  }));

describe.each(all)("the plot of „%s“", (_, trial) => {
  const reading = readingOf(trial);
  const plot = plotOf(reading, 1.06, 220);
  const [line, area] = [lineOf(reading, plot), toldArea(reading, plot)];

  it("keeps everything it draws in its box", () => {
    for (const { x, y } of [plot.ground, ...plot.fade, line, area].flatMap(pointsOf)) {
      expect(x).toBeGreaterThanOrEqual(-1e-6);
      expect(x).toBeLessThanOrEqual(1 + 1e-6);
      expect(y).toBeGreaterThanOrEqual(-1e-6);
      expect(y).toBeLessThanOrEqual(1 + 1e-6);
    }
  });

  it("ends on the last day at the change itself, and at 0 on none", () => {
    const { days, size } = reading;
    expect(plot.x(0)).toBe(0);
    expect(plot.x(days.length)).toBe(1);
    expect(plot.at(days.length, size)).toEqual({ x: 1, y: plot.y(size) });
    // Where chance is not known there is no edge to draw.
    if (!reading.isKnown && !reading.isLeast) return expect(plot.edge(1)).toBe(0);
    expect(plot.edge(1)).toBeCloseTo(days.at(-1)!.edge, 12);
    // What a day's change is held against and the edge that is drawn are the same place.
    for (const { n, edge, missing } of days)
      if (!missing) expect(edge * plot.x(n)).toBeCloseTo(plot.edge(plot.x(n)), 10);
  });

  it("lays the line of as before on one whole pixel, large and in a row", () => {
    for (const height of [36, 160, 220]) {
      const at = plotOf(reading, 1.1, height).y(0) * height;
      expect(at % 1).toBeCloseTo(0.5, 6);
      expect(at).toBeLessThan(height);
    }
  });

  it("marks one day, on a line that is there", () => {
    const moment = momentOf(reading, plot);
    if (!moment) return;
    expect(moment.at.x).toBe(plot.x(moment.n));
    if (moment.standing === "within") {
      // On the expected line, a little outside of chance.
      expect(moment.at.y).toBeCloseTo(plot.y(reading.size * moment.at.x), 12);
      expect(moment.at.y).toBeLessThanOrEqual(plot.y(plot.edge(moment.at.x)));
    } else {
      // On its own line, where its colour begins.
      expect(moment.n).toBe(reading.since);
      expect(moment.standing).toBe(reading.now!.standing);
    }
  });
});

describe("plotOf", () => {
  it("draws only the side that is hoped for before anything is measured", () => {
    const { ground } = plotOf(readingOf(trials.planned), 1, 220);
    expect(Math.max(...pointsOf(ground).map(({ y }) => y))).toBeCloseTo(219.5 / 220, 4);
    expect(plotOf(readingOf(trials.running), 1, 220).y(0)).toBeLessThan(0.7);
  });

  it("leads on to the last day once chance says something, and not before", () => {
    expect(plotOf(readingOf(trials.running), 1, 220).leads).toBe(true);
    expect(plotOf(readingOf(trials.fresh), 1, 220).leads).toBe(false);
    expect(plotOf(readingOf(trials.came), 1, 220).leads).toBe(false);
  });

  it("cuts where days are missing, once per run of them, and not at an end", () => {
    const cutsOf = (measured: (number | null)[]) =>
      plotOf(readingOf({ ...trials.running, days: 10, measured }), 1, 220).cuts;
    expect(cutsOf([0, 0, null, null, 0, null, 0])).toEqual([2 / 7, 3 / 7]);
    expect(cutsOf([null, 0, 0])).toEqual([]);
    // Nothing follows them yet.
    expect(cutsOf([0, 0, null, null])).toEqual([]);
    expect(cutsOf([0, 0, 0, 0, 0, 0, 0, 0, 0, null])).toEqual([]);
  });

  it("stands no expected change, no chance and none that is known", () => {
    for (const odd of [
      { expected: 0 },
      { chance: 0 },
      { expected: 0, chance: 0 },
      { chance: null },
      { chance: null, expected: 0, measured: [] },
    ]) {
      const reading = readingOf({ ...trials.running, ...odd });
      const plot = plotOf(reading, 1.06, 220);
      expect(plot.ground).not.toMatch(/NaN|Infinity/);
      expect(lineOf(reading, plot)).not.toMatch(/NaN|Infinity/);
    }
  });
});

describe("the ground", () => {
  const widthAt = (path: string, share: number) => {
    const at = pointsOf(path).filter(({ x }) => Math.abs(x - share) < 1e-3);
    return Math.max(...at.map(({ y }) => y)) - Math.min(...at.map(({ y }) => y));
  };

  it("goes from evening to evening where chance is given for each day", () => {
    const chance = [0.2, 0.2, 0.2, 0.1];
    const reading = readingOf({ ...trials.running, days: 4, chance, measured: [0.1] });
    const plot = plotOf(reading, 1, 220);
    // The third day reaches further than the last one: 0.15 of the total against 0.1.
    [0.05, 0.1, 0.15, 0.1].forEach((edge, index) =>
      expect(plot.edge((index + 1) / 4)).toBeCloseTo(edge, 12),
    );
    expect(widthAt(plot.ground, 0.75)).toBeGreaterThan(widthAt(plot.ground, 1));
    expect(plot.y(0.15)).toBeCloseTo(0, 1);
    expect(plot.fade).toEqual([]);
  });

  it("is drawn as well where chance is said to be gone in the end", () => {
    const chance = [0.2, 0.1, 0.05, 0];
    const reading = readingOf({ ...trials.running, days: 4, chance, measured: [0.1] });
    const plot = plotOf(reading, 1, 220);
    expect(plot.edge(0.5)).toBeCloseTo(0.05, 12);
    expect(widthAt(plot.ground, 0.5)).toBeGreaterThan(0);
    expect(widthAt(plot.ground, 1)).toBe(0);
  });

  it("runs out where only the least of chance is known, from the widest in", () => {
    const { ground, fade } = plotOf(readingOf(trials.least), 1.06, 220);
    const widths = [...fade, ground].map((path) => widthAt(path, 1));
    expect(widths).toHaveLength(6);
    expect(widths).toEqual(widths.toSorted((a, b) => b - a));
    expect(new Set(widths).size).toBe(6);
  });

  it("leads nowhere before the first day that is judged, nor from the least of chance", () => {
    expect(plotOf(readingOf(trials.hasty), 1, 220).leads).toBe(false);
    expect(plotOf(readingOf({ ...trials.hasty, judgedFrom: 1 }), 1, 220).leads).toBe(true);
    expect(plotOf(readingOf(trials.judged), 1, 220).leads).toBe(true);
    expect(plotOf(readingOf(trials.least), 1, 220).leads).toBe(false);
  });
});

describe("toldArea", () => {
  /** From where to where it is coloured across the plot, or null for nowhere. */
  const toldOf = (trial: Partial<trials.Trial>) => {
    const reading = readingOf({ ...trials.running, ...trial });
    const across = pointsOf(toldArea(reading, plotOf(reading, 1.06, 220))).map(({ x }) => x);
    return across.length ? [Math.min(...across), Math.max(...across)] : null;
  };

  it("lies beyond chance on either side, up to the last day that was counted", () => {
    for (const trial of [trials.came, trials.opposite]) expect(toldOf(trial)![1]).toBeCloseTo(1, 6);
    expect(toldOf(trials.turning)![1]).toBeCloseTo(17 / 28, 4);
    expect(toldOf(trials.running)).toBeNull();
  });

  it("leaves out what left chance and came back", () => {
    const days = { days: 4, chance: 0.1, expected: 0.2 };
    expect(toldOf({ ...days, measured: [0.3, 0.3, 0.01] })).toBeNull();
    // From where the line walks out of it, on the way to the third day.
    const [from] = toldOf({ ...days, measured: [0.3, 0.01, 0.2, 0.2] })!;
    expect(from).toBeGreaterThan(0.5);
    expect(from).toBeLessThanOrEqual(0.75);
  });
});

describe("apart", () => {
  it("keeps words a line apart, in their order and inside the plot", () => {
    const at = apart(
      [
        { key: "a", at: 5 },
        { key: "b", at: 12 },
        { key: "c", at: 214 },
        { key: "d", at: 216 },
      ],
      220,
      20,
    );
    expect([...at.values()]).toEqual([10, 30, 200, 220]);
  });

  it("leaves words where they are wanted where nothing is in their way", () => {
    const wanted = [
      { key: "a", at: 40 },
      { key: "b", at: 90 },
    ];
    expect([...apart(wanted, 220, 20)]).toEqual([
      ["a", 40],
      ["b", 90],
    ]);
  });
});
