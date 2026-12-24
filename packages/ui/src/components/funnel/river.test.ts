import { describe, expect, it } from "vitest";

import {
  courseOf,
  openSteps,
  type RiverFlow,
  riverLines,
  type RiverStretch,
  unnamedPart,
} from "./river";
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

  it("keeps every step on it where all count the same thing", () => {
    const stock = { stock: 1_284, checked: 171, repaired: 96, sold: 22 };
    const opened = (lines: ReturnType<typeof riverLines>) =>
      all(lines).filter((each) => each.open).length;
    expect(opened(riverLines([], flow(stock), false))).toBe(1);
    const lines = riverLines([], flow(stock), false, true);
    expect(opened(lines)).toBe(0);
    expect(widthOf(lines, "joined", 0)).toBe(1);
    expect(widthOf(lines, "joined", 1)).toBeCloseTo(171 / 1_284);
    expect(widthOf(lines, "joined", 2)).toBeCloseTo(96 / 1_284);
    // In doors as well, whose steps then keep their own lines.
    const doors = [flow({ seen: 500_000, clicks: 5_000, page: 1_000, downloads: 700 }), store];
    expect(opened(riverLines(doors, joined, true))).toBe(1);
    const beside = riverLines(doors, joined, true, true);
    expect(opened(beside)).toBe(0);
    expect(widthOf(beside, 0, 0)).toBeCloseTo(0.95);
    // A hundredth of it is a thread, and still there.
    expect(widthOf(beside, 0, 1)).toBeGreaterThan(0.01);
    expect(widthOf(beside, 0, 1)).toBeLessThan(0.05);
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

  it("their streams fill it together where it counts more than they do, and the rest is a number", () => {
    const more = flow({ all: 4_000, purchases: 400 });
    const lines = riverLines([web, store], more, true);
    const [left, right] = lines[1]!.stretches;
    const river = lines[2]!.stretches[0]!;
    expect(lines[1]!.stretches).toHaveLength(2);
    expect(left!.to[0]).toBeCloseTo(river.from[0]);
    expect(left!.to[1]).toBeCloseTo(right!.to[0]);
    expect(right!.to[1]).toBeCloseTo(river.from[1]);
    // Each keeps its part of what the doors bring.
    expect((left!.to[1] - left!.to[0]) / wide(river)).toBeCloseTo(700 / 3_100);
    expect(unnamedPart([web, store], more)).toBe(900);
  });

  it("the joined flow begins by itself where the doors bring it nothing", () => {
    const none = () => flow({ page: 50, downloads: 0 });
    const lines = riverLines([none(), none()], flow({ all: 30, purchases: 4 }), true);
    expect(lines[2]!.stretches[0]!.starts).toBe(true);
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

describe("steps whose width is no count", () => {
  /** A flow by its steps' names; a step is a count, `null`, `false` or its share of the usual. */
  type Step = number | null | false | { share: number };
  const mixed = (steps: Record<string, Step>, joins = true): RiverFlow => ({
    steps: Object.entries(steps).map(([key, step]) =>
      typeof step === "object" && step !== null
        ? { key, value: 7, width: step.share }
        : { key, value: step },
    ),
    joins,
  });
  const share = (width: number) => ({ share: width });
  const inside = (lines: ReturnType<typeof riverLines>) => {
    for (const line of lines) {
      for (const [start, end] of [
        ...line.stretches.flatMap(({ from, to }) => [from, to]),
        ...line.beds.map((bed) => bed.band),
      ]) {
        expect(start).toBeGreaterThanOrEqual(-1e-9);
        expect(end).toBeLessThanOrEqual(1 + 1e-9);
      }
    }
  };

  it("a share of the usual fills that share of the river, whatever the step counts", () => {
    const lines = riverLines([], mixed({ shown: share(1), clicked: share(0.25) }), false);
    expect(widthOf(lines, "joined", 0)).toBe(1);
    expect(widthOf(lines, "joined", 1)).toBe(0.25);
    // Beds of one kind that follow each other are one.
    expect(lines[0]!.beds[0]).toMatchObject({
      is: "share",
      band: [0, 1],
      opens: true,
      ends: false,
    });
    expect(lines[1]!.beds[0]).toMatchObject({ opens: false, ends: true });
  });

  it("a small share keeps a thread, none runs dry, and one over the usual fills the river", () => {
    const steps = mixed({ a: share(1), b: share(0.001), c: share(2), d: share(0) });
    const lines = riverLines([], steps, false);
    expect(widthOf(lines, "joined", 1)).toBeGreaterThan(0.01);
    expect(widthOf(lines, "joined", 1)).toBeLessThan(0.05);
    expect(widthOf(lines, "joined", 2)).toBe(1);
    expect(lines[2]!.stretches[0]!.foot).toBe("on");
    expect(lines[3]!.stretches).toEqual([]);
  });

  it("the counts beside it keep their one scale", () => {
    const lines = riverLines([], mixed({ a: 1_000, b: share(0.4), c: 250 }), false);
    expect(widthOf(lines, "joined", 0)).toBe(1);
    expect(widthOf(lines, "joined", 2)).toBe(0.25);
  });

  it("water ends above a step without any, and begins anew below it", () => {
    for (const none of [null, false] as const) {
      const lines = riverLines([], mixed({ a: 800, b: none, c: 400, d: 100 }), false);
      expect(lines[0]!.stretches[0]).toMatchObject({ foot: "end", below: null, to: [0, 1] });
      expect(lines[1]!.stretches).toEqual([]);
      expect(lines[1]!.beds[0]!.is).toBe(none === null ? "unknown" : "dry");
      expect(lines[2]!.stretches[0]).toMatchObject({ starts: true, foot: "tongue" });
    }
  });

  it("an unknown first step takes the large one after it no less off the scale", () => {
    const doors = [
      mixed({ seen: null, clicks: 5_000, downloads: 700 }),
      flow({ shown: 500_000, page: 3_000, downloads: 2_400 }),
    ];
    const lines = riverLines(doors, joined, true);
    // The two first steps stand on one line, though one is unknown and the other off the scale.
    expect(lines[0]!.doors).toEqual([0, 0]);
    expect(lines[0]!.stretches).toHaveLength(1);
    expect(lines[0]!.stretches[0]!.open).toBe(true);
    inside(lines);
  });

  it("equal steps stand on one line, also beside a step off the scale of the other door", () => {
    const doors = [
      flow({ shown: 100_000, page: 1_000, downloads: 700 }),
      mixed({ page: null, downloads: 2_400 }),
    ];
    const lines = riverLines(doors, joined, true);
    expect(lines.slice(0, 3).map((line) => line.doors)).toEqual([
      [0, null],
      [1, 0],
      [2, 1],
    ]);
  });

  it("a width that is no finite number is none: what has no usual keeps its count", () => {
    expect(courseOf({ value: 31, width: 31 / 0 })).toBe("count");
    expect(courseOf({ value: 0, width: 0 / 0 })).toBe("count");
    expect(courseOf({ value: null, width: -Infinity })).toBe("unknown");
  });

  it("a door has a bed as wide on every line, which the other one leaves free", () => {
    const doors = [
      mixed({ shown: share(1), clicked: share(0.4), downloads: 700 }),
      flow({ shown: 9_000, clicked: 3_000, downloads: 2_400 }),
    ];
    const lines = riverLines(doors, joined, true);
    expect(lines[0]!.beds[0]!.band).toEqual(lines[1]!.beds[0]!.band);
    const [, bed] = lines[0]!.beds[0]!.band;
    expect(lines[0]!.stretches[1]!.from[0]).toBeGreaterThan(bed);
    expect(widthOf(lines, 0, 1)).toBeCloseTo(0.4 * bed);
    inside(lines);
  });

  /**
   * The first place where one door's water or bed lies on another's, looked for all the way down.
   * A stream keeps its width for the first 30 % of a row and then bends as its outline does
   * (`river-shape.ts`); a bed is as wide down to where it ends.
   */
  const overlap = (lines: ReturnType<typeof riverLines>) => {
    for (const [row, { stretches, beds }] of lines.entries()) {
      for (let step = 0; step <= 20; step++) {
        const t = step / 20;
        const down = 0.3 + 0.7 * (1.5 * t * (1 - t) + t ** 3);
        const bent = 3 * t ** 2 - 2 * t ** 3;
        const across = [
          ...stretches.map(({ stream, from, to }) => ({
            stream,
            band: from.map((edge, side) => edge + (to[side]! - edge) * bent),
          })),
          ...beds.filter(({ is, until }) => is !== "dry" && down <= until),
        ];
        for (const one of across) {
          for (const two of across) {
            const shared = Math.min(one.band[1], two.band[1]) - Math.max(one.band[0], two.band[0]);
            if (one.stream !== two.stream && shared > 1e-9) return { row, down, one, two };
          }
        }
      }
    }
    return null;
  };

  it("a stream that widens leaves the other door what still stands beside it", () => {
    const large = flow({ seen: 120, basket: 640 });
    const doors: Record<string, Step>[] = [
      { seen: null, loaded: false },
      { seen: 700, loaded: false },
      { seen: share(0.7), loaded: false },
      { seen: null, basket: 3 },
      { seen: 700, basket: null },
      { seen: share(0.7), basket: 3 },
    ];
    for (const door of doors) {
      const lines = riverLines([large, mixed(door)], flow({ orders: 60 }), true);
      expect(overlap(lines), JSON.stringify(door)).toBeNull();
      inside(lines);
      // It still widens, on the one scale.
      expect(widthOf(lines, 0, 1) / widthOf(lines, 0, 0)).toBeCloseTo(640 / 120);
    }
  });

  it("no door lies on another one anywhere, whatever stands in them", () => {
    let seed = 547;
    const random = () => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed / 2_147_483_647;
    };
    const one = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!;
    const step = (): Step => {
      const width = one([0, 0.004, 1, 1.4, random()]);
      const counted = Math.floor(random() * one([2, 100, 10_000, 1_000_000]));
      return one<Step>([null, false, share(width), counted, counted, counted]);
    };
    const steps = (most: number) => {
      const names = ["a", "b", "c", "d", "e", "f"].filter(() => random() < 0.6).slice(0, most);
      if (random() < 0.3) names.reverse();
      return mixed(Object.fromEntries(names.map((name) => [name, step()])));
    };
    for (let run = 0; run < 3_000; run++) {
      const count = one([2, 2, 3, 4]);
      const doors = Array.from({ length: count }, () => steps(5)).filter(
        (door) => door.steps.length > 0,
      );
      const into = steps(3);
      // Where all is counted, a door that ends early beside no joined flow may still lie on one.
      if ([...doors, into].every((from) => from.steps.every((each) => courseOf(each) === "count")))
        continue;
      const lines = riverLines(doors, into, doors.length === 2);
      const found = overlap(lines);
      expect(found, found ? JSON.stringify([doors, into]) : "").toBeNull();
      inside(lines);
    }
  });

  it("three doors have a lane each, whatever stands in them", () => {
    const doors = [
      mixed({ a: share(1), b: share(0.2) }),
      mixed({ a: null, b: 300 }),
      mixed({ a: 9_000, b: false }),
    ];
    const lines = riverLines(doors, joined, false);
    inside(lines);
    const [first, second] = [0, 1].map(
      (side) => lines.flatMap((line) => line.beds).find((each) => each.stream === side)!.band,
    );
    expect(second![0]).toBeGreaterThan(first![1]);
    // One that counts next to nothing is a thread, which the counted ones give up.
    const thin = [flow({ a: 1, b: 90_000 }), mixed({ a: null }), flow({ a: 21 })];
    inside(riverLines(thin, flow({ all: 60 }), false));
  });

  it("only a door whose last step has water brings any to where they join", () => {
    const doors = [flow({ page: 100, downloads: 70 }), mixed({ page: 90, downloads: null })];
    const lines = riverLines(doors, joined, true);
    expect(lines[1]!.stretches).toHaveLength(1);
    const river = lines[2]!.stretches[0]!;
    expect(lines[1]!.stretches[0]!.to[0]).toBeCloseTo(river.from[0]);
    expect(lines[1]!.stretches[0]!.to[1]).toBeCloseTo(river.from[1]);
    // How many came through no door is not known either.
    expect(unnamedPart(doors, joined)).toBe(0);
    expect(unnamedPart([web, store], mixed({ all: null }))).toBe(0);
    // Its bed ends on the way down where the other stream crosses to the mouth, else before the line.
    expect(lines[1]!.beds[0]).toMatchObject({ until: 0.5, short: 0 });
    const alone = [flow({ page: 100, downloads: 0 }), doors[1]!];
    expect(riverLines(alone, joined, true)[1]!.beds[0]).toMatchObject({ until: 1, short: 12 });
  });

  it("nothing begins before its own line, beside a door with a step between", () => {
    const right = (last: Step) => [
      flow({ clicked: 60, loaded: 50, downloads: 40 }),
      mixed({ clicked: 90, downloads: last }),
    ];
    // A counted step runs from the line after the one before it, an unknown one from its own.
    const counted = riverLines(right(80), joined, true);
    expect(counted[1]!.stretches.map((each) => each.stream)).toEqual([0, 1]);
    const lines = riverLines(right(null), joined, true);
    expect(lines[0]!.stretches[1]).toMatchObject({ foot: "end", short: 0 });
    expect(lines[1]!.stretches.map((each) => each.stream)).toEqual([0]);
    expect(lines[1]!.beds).toEqual([]);
    expect(lines[2]!.beds[0]).toMatchObject({ stream: 1, opens: true });
    // Nor does the water after an unknown step.
    const after = riverLines(
      [flow({ page: 9, loaded: 8, downloads: 5 }), mixed({ page: null, downloads: 7 })],
      joined,
      true,
    );
    expect(after[1]!.stretches.map((each) => each.stream)).toEqual([0]);
    expect(after[2]!.stretches[1]).toMatchObject({ stream: 1, starts: true });
  });

  it("a door's bed ends where its stream bends to the others", () => {
    const doors = [mixed({ page: share(1), all: share(0.2) }), mixed({ page: share(0.5) })];
    const last = riverLines(doors, joined, true).findLast((line) => line.joined === null)!;
    expect(last.beds.map((bed) => bed.until)).toEqual([0.3, 0.3]);
  });

  it("two unknown steps in a row have one bed, and a dry one parts them", () => {
    const beds = (from: Record<string, Step>) =>
      riverLines([], mixed(from), false).flatMap((line) =>
        line.beds.filter((bed) => bed.is === "unknown").map(({ opens, ends }) => [opens, ends]),
      );
    expect(beds({ a: 5, b: null, c: null, d: 4 })).toEqual([
      [true, false],
      [false, true],
    ]);
    expect(beds({ a: null, b: false, c: null })).toEqual([
      [true, true],
      [true, true],
    ]);
  });

  it("no stream leads into a joined flow that begins unknown", () => {
    const lines = riverLines([web, store], mixed({ all: null, activations: 90 }), true);
    for (const stretch of lines[1]!.stretches) {
      expect(stretch).toMatchObject({ foot: "end", below: null });
      expect(stretch.to).toEqual(stretch.from);
    }
    expect(lines[3]!.stretches[0]!.starts).toBe(true);
  });

  it("the tone keeps to the light half where widths are shares, and a step may have its own", () => {
    const steps = mixed({ a: share(1), b: share(1), c: share(1) });
    const deep = (from: RiverFlow) => all(riverLines([], from, false)).map((each) => each.deep);
    expect(Math.max(...deep(steps))).toBeLessThan(0.5);
    expect(deep(steps)[2]).toBeGreaterThan(deep(steps)[0]!);
    const own = { ...steps, steps: steps.steps.map((s, at) => (at === 1 ? { ...s, deep: 3 } : s)) };
    expect(deep(own)[1]).toBe(1);
    // One that is no number, as 0 of 0, is as if left out.
    const none = steps.steps.map((s, at) => (at === 1 ? { ...s, deep: Number.NaN } : s));
    expect(deep({ ...steps, steps: none })).toEqual(deep(steps));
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
