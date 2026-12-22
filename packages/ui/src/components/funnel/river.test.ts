import { describe, expect, it } from "vitest";

import { openSteps, type RiverFlow, riverLines, type RiverStretch, unnamedPart } from "./river";
import { glintShape, sectionShape } from "./river-shape";

const flow = (steps: Record<string, number>, joins = true): RiverFlow => ({
  steps: Object.entries(steps).map(([key, value]) => ({ key, value })),
  joins,
});
const wide = ({ from }: RiverStretch) => from[1] - from[0];
const all = (lines: ReturnType<typeof riverLines>) => lines.flatMap((line) => line.stretches);
/** How wide a step begins, wherever it does. */
const widthOf = (
  lines: ReturnType<typeof riverLines>,
  stream: RiverStretch["stream"],
  step: number,
) => wide(all(lines).find((each) => each.stream === stream && each.step === step)!);

const web = flow({ page: 1_000, downloads: 700 });
const store = flow({ page: 3_000, downloads: 2_400 });
const joined = flow({ all: 3_100, activations: 2_800, purchases: 400 });

describe("the scale of a river", () => {
  it("is one for every door and for what they join", () => {
    const lines = riverLines([web, store], joined, true);
    const per = widthOf(lines, 0, 0) / 1_000;
    expect(widthOf(lines, 1, 0)).toBeCloseTo(3_000 * per);
    expect(widthOf(lines, 1, 1)).toBeCloseTo(2_400 * per);
    expect(widthOf(lines, "joined", 0)).toBeCloseTo(3_100 * per);
    expect(widthOf(lines, "joined", 2)).toBeCloseTo(400 * per);
  });

  it("lets the widest line fill the river, but for the room between two streams", () => {
    const [first] = riverLines([web, store], joined, true);
    expect(first!.stretches[0]!.from[0]).toBe(0);
    expect(first!.stretches[1]!.from[1]).toBe(1);
    expect(wide(first!.stretches[0]!) + wide(first!.stretches[1]!)).toBeCloseTo(0.95);
  });

  it("takes impressions off it, which would leave the rest a thread", () => {
    const lines = riverLines(
      [flow({ impressions: 500_000, clicks: 5_000, downloads: 700 }), store],
      joined,
      true,
    );
    const [first] = lines;
    expect(first!.stretches[0]!.open).toBe(true);
    expect(widthOf(lines, 0, 1) / widthOf(lines, 0, 2)).toBeCloseTo(5_000 / 700);
    expect(all(lines).filter((each) => each.open)).toHaveLength(1);
  });

  it("keeps a large first step on it where the rest can still be read", () => {
    const lines = riverLines([], flow({ visits: 640, tries: 24, purchases: 0 }), false);
    expect(all(lines).some((each) => each.open)).toBe(false);
    expect(widthOf(lines, "joined", 1) / widthOf(lines, "joined", 0)).toBeCloseTo(24 / 640);
  });

  it("keeps it on where taking it off would not help", () => {
    const doors = [
      flow({ visits: 2_310, page: 57, downloads: 158 }),
      flow({ page: 2_140, downloads: 311 }),
    ];
    const lines = riverLines(doors, flow({ all: 640, activations: 402, purchases: 37 }), true);
    expect(all(lines).some((each) => each.open)).toBe(false);
  });

  it("never lets a step that counts anything vanish, and draws nothing for none", () => {
    const lines = riverLines([], flow({ visits: 9_000, asked: 9_000, bought: 1 }), false);
    expect(widthOf(lines, "joined", 2)).toBeGreaterThan(0.01);
    expect(all(riverLines([], flow({ visits: 0, asked: 0 }), false))).toEqual([]);
    expect(all(riverLines([], flow({ visits: Number.NaN, asked: -4 }), false))).toEqual([]);
  });
});

describe("a flow's first steps", () => {
  it("are out of proportion at more than five times all that follows, with two steps left", () => {
    expect(openSteps([500_000, 5_000, 700])).toBe(1);
    expect(openSteps([900_000, 90_000, 5_000, 700])).toBe(2);
    expect(openSteps([500, 101, 90])).toBe(0);
    expect(openSteps([500_000, 700])).toBe(0);
    expect(openSteps([500, 0, 0])).toBe(0);
  });
});

describe("the lines of a river", () => {
  it("put equal steps of two doors on one, and a step of one door before the next both have", () => {
    const lines = riverLines(
      [flow({ clicks: 90, page: 80, downloads: 40 }), flow({ page: 60, downloads: 30 })],
      flow({ all: 70 }),
      true,
    );
    expect(lines.map((line) => line.doors)).toEqual([
      [0, null],
      [1, 0],
      [2, 1],
      [null, null],
    ]);
    expect(lines.map((line) => line.joined)).toEqual([null, null, null, 0]);
  });

  it("never run a door upwards where two have the same steps in another order", () => {
    const lines = riverLines(
      [flow({ clicks: 90, page: 80 }), flow({ page: 60, clicks: 30 })],
      flow({ all: 70 }),
      true,
    );
    for (const side of [0, 1]) {
      const steps = lines.map((line) => line.doors[side]).filter((step) => step != null);
      expect(steps).toEqual([0, 1]);
    }
  });

  it("keep every stream inside the river, however little its door counts", () => {
    const small = () => flow({ page: 3, downloads: 1 });
    const lines = riverLines([store, small(), small(), small()], flow({ all: 2_403 }), false);
    for (const { from, to } of all(lines)) {
      for (const [start, end] of [from, to]) {
        expect(start).toBeGreaterThanOrEqual(0);
        expect(end).toBeLessThanOrEqual(1);
      }
    }
  });

  it("let two doors begin on the top one where their first steps are out of proportion", () => {
    const lines = riverLines(
      [
        flow({ seen: 500_000, clicks: 5_000, page: 1_000, downloads: 700 }),
        flow({ shown: 20_000, page: 3_000, downloads: 2_400 }),
      ],
      joined,
      true,
    );
    expect(lines[0]!.doors).toEqual([0, 0]);
    // On its way past the clicks the store is as wide as the page views it leads to.
    const past = lines[1]!.stretches[1]!;
    expect(past).toMatchObject({ stream: 1, step: 1, foot: "on", open: false });
    expect(lines[0]!.stretches[1]!.foot).toBe("tongue");
  });

  it("stand one after the other without a second door beside, the first stream running past", () => {
    const lines = riverLines([web, store, flow({ page: 300, downloads: 90 })], joined, false);
    expect(lines).toHaveLength(9);
    expect(lines[2]!.stretches.map((each) => each.stream)).toEqual([0, 1]);
    // Every stream keeps its bank towards the figures.
    const banks = all(lines)
      .filter((each) => each.stream === 1)
      .map((each) => each.from[1]);
    expect(new Set(banks).size).toBe(1);
  });
});

describe("where the doors join", () => {
  it("their streams fill the joined river side by side", () => {
    const lines = riverLines([web, store], joined, true);
    const [left, right] = lines[1]!.stretches;
    const river = lines[2]!.stretches[0]!;
    expect(left!.to[0]).toBeCloseTo(river.from[0]);
    expect(left!.to[1]).toBeCloseTo(right!.to[0]);
    expect(right!.to[1]).toBeCloseTo(river.from[1]);
    expect(left!.foot).toBe("tongue");
    expect(left!.below).toMatchObject({ stream: "joined", step: 0 });
  });

  it("what no door names wells up between them, out of nothing", () => {
    const lines = riverLines([web, store], flow({ all: 4_000, purchases: 400 }), true);
    const rest = all(lines).find((each) => each.stream === "rest")!;
    expect(wide(rest)).toBe(0);
    expect((rest.to[1] - rest.to[0]) / widthOf(lines, "joined", 0)).toBeCloseTo(900 / 4_000);
    expect(unnamedPart([web, store], flow({ all: 4_000 }))).toBe(900);
  });

  it("what no door names wells up apart from the first of several doors, not out of it", () => {
    const three = [web, store, flow({ page: 900, downloads: 200 })];
    const lines = riverLines(three, flow({ all: 5_000, purchases: 400 }), false);
    const last = lines.findLast((line) => line.joined === null)!;
    const start = (stream: RiverStretch["stream"]) =>
      last.stretches.find((each) => each.stream === stream)!.from[0];
    expect(start("rest")).toBeLessThan(start(0));
  });

  it("a handful no door names has no stream of its own, but is counted", () => {
    const lines = riverLines([web, store], flow({ all: 3_150 }), true);
    expect(all(lines).some((each) => each.stream === "rest")).toBe(false);
    expect(unnamedPart([web, store], flow({ all: 3_150 }))).toBe(50);
  });

  it("a door that leads elsewhere ends with its last step, before the next line", () => {
    const lines = riverLines([web, flow({ sent: 500, clicked: 90 }, false)], joined, true);
    const last = all(lines)
      .filter((each) => each.stream === 1)
      .at(-1)!;
    expect(last).toMatchObject({ step: 1, foot: "end", below: null });
    expect(last.short).toBeGreaterThan(0);
    expect(unnamedPart([web, flow({ sent: 500 }, false)], joined)).toBe(2_400);
  });

  it("no door that joins leaves the joined flow a beginning of its own", () => {
    const lines = riverLines([flow({ sent: 500 }, false)], joined, false);
    expect(lines.at(-3)!.stretches[0]!.starts).toBe(true);
  });
});

describe("a section's outline", () => {
  const section = {
    from: [0, 0.6],
    to: [0, 0.4],
    starts: false,
    foot: "tongue",
    short: 0,
  } as const;
  const commands = (shape: string) => shape.match(/\b(from|line|curve|close)\b/g);

  it("has the same commands however it begins and ends, so one can turn into the other", () => {
    const usual = commands(sectionShape(section, 0));
    expect(commands(sectionShape({ ...section, starts: true }, 1))).toEqual(usual);
    expect(commands(sectionShape({ ...section, foot: "on" }, 1))).toEqual(usual);
    expect(commands(sectionShape({ ...section, foot: "end" }, 0))).toEqual(usual);
  });

  it("holds no number a browser cannot read", () => {
    for (const to of [
      [0, 0.4],
      [0.2, 0.2],
      [0.1, 0.11],
    ] as const) {
      const cut = sectionShape({ ...section, to }, 1) + glintShape(to);
      expect(cut).not.toMatch(/NaN|Infinity|undefined|e-\d/);
    }
  });

  it("draws the face inside the edge: a pixel in at both banks", () => {
    expect(sectionShape(section, 0)).toContain("from 0% ");
    expect(sectionShape(section, 1)).toContain("from 1px ");
    expect(sectionShape(section, 1)).toContain("calc(60% + -1px)");
  });
});
