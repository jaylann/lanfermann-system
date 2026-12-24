import { describe, expect, it } from "vitest";

import { textWidthAtMost } from "@/internal/text-width";

import { judge, type TrackRecordChance, type TrackRecordKind } from "./judge";
import {
  acrossCss,
  acrossIn,
  inOrder,
  type Layout,
  layoutOf,
  type Mark,
  reachOf,
  swarm,
  TIERS,
} from "./layout";
import { dozen, drives, exercises, offers, outliers, overYears, unsettled } from "./story-data";

type Sample = {
  name: string;
  data: readonly TrackRecordKind[];
  chance: TrackRecordChance;
  better?: "more" | "less";
  unit?: string;
  tick?: (value: number) => string;
};
const euros = (value: number) => `+${Math.abs(value)} €`;

/** Numbers that look random and are the same in every run. */
function dice(seed: number) {
  let at = seed;
  return () => {
    at = (at * 48271) % 2147483647;
    return at / 2147483647;
  };
}
const thrown = (seed: number): Sample => {
  const next = dice(seed);
  const spread = 10 ** Math.floor(next() * 4);
  const digits = spread === 1 ? 100 : 1;
  const rough = (value: number) => Math.round(value * digits) / digits;
  return {
    name: `thrown ${seed}`,
    chance: [-rough(spread * (0.1 + next())), rough(spread * (0.1 + next()))],
    unit: next() > 0.5 ? "Anmeldungen" : undefined,
    data: Array.from({ length: 1 + Math.floor(next() * 9) }, (_, kind) => ({
      name: `Art ${kind}`,
      tries: Array.from({ length: Math.floor(next() * 28) }, (_, index) => ({
        name: `Versuch ${index}`,
        value: next() < 0.05 ? null : rough((next() - 0.4) * spread * (next() < 0.03 ? 40 : 4)),
        incomplete: next() < 0.05,
        ...(next() < 0.05 && { chance: null }),
      })),
    })),
  };
};

const samples: Sample[] = [
  { name: "drives", data: drives, chance: [-16, 16], unit: "Spenden" },
  { name: "dozen", data: dozen, chance: [-16, 16], unit: "Spenden" },
  { name: "unsettled", data: unsettled, chance: [-16, 16] },
  { name: "outliers", data: outliers, chance: [-16, 16], unit: "Spenden" },
  { name: "over years", data: overYears, chance: [-16, 16] },
  { name: "exercises", data: exercises, chance: [-4, 4], better: "less", unit: "mmHg" },
  { name: "offers", data: offers, chance: [-110, 110], tick: euros },
  {
    name: "hardly any chance",
    data: [
      {
        name: "Aushang",
        tries: [0, 1, 1, -1, 3, 3, 4, 5, -3, 250, 241, 180, -2].map((value) => ({
          name: "Mai",
          value,
        })),
      },
    ],
    chance: [-2, 2],
  },
  { name: "nothing", data: [{ name: "Aushang", tries: [] }], chance: [0, 0] },
  ...Array.from({ length: 60 }, (_, index) => thrown(index + 7)),
];

const signed = (value: number) => `${value > 0 ? "+" : ""}${value}`;
const lay = ({ data, chance, better = "more", unit, tick = signed }: Sample, hidden = false) =>
  layoutOf(judge(data, { chance, better, minTries: 3 }), {
    chance,
    hidden,
    words: () => ({ tick, usual: "Üblich", unit }),
    beyondLabel: tick,
  });

/** The widths a tier may be drawn at: its narrowest, a little more, and where the next one takes over. */
const widthsOf = (layout: Layout, index: number) => {
  const { left, right } = layout.tiers[index]!.scale;
  return [0, 7, 60, 240].map((more) => TIERS[index]!.plot + more - left - right);
};
const boxOf = (mark: Mark, width: number) => {
  const x = acrossIn(mark.x, width);
  return { x, left: x - mark.size / 2, right: x + mark.size / 2, y: mark.y, r: mark.size / 2 };
};

describe.each(samples)("the marks of $name", (sample) => {
  const layout = lay(sample);

  it("never touch each other, at any width of their tier", () => {
    layout.tiers.forEach((tier, index) => {
      for (const width of widthsOf(layout, index))
        for (const { marks } of layout.rows) {
          const boxes = marks.map(({ key }) => boxOf(tier.marks.get(key)!, width));
          boxes.forEach((one, at) => {
            for (const other of boxes.slice(at + 1)) {
              const apart = Math.hypot(one.x - other.x, one.y - other.y) - one.r - other.r;
              expect(apart).toBeGreaterThan(0.9);
            }
          });
        }
    });
  });

  it("stay on the plot and in their row", () => {
    layout.tiers.forEach((tier, index) => {
      for (const width of widthsOf(layout, index))
        layout.rows.forEach(({ marks, judged }) => {
          const height = tier.heights.get(judged.key)!;
          for (const { key } of marks) {
            const mark = tier.marks.get(key)!;
            const { left, right } = boxOf(mark, width);
            expect(left).toBeGreaterThan(-7);
            expect(right).toBeLessThan(width + 7);
            expect(Math.abs(mark.y) + mark.size / 2).toBeLessThanOrEqual(height / 2);
          }
        });
    });
  });

  it("stand where they were measured, 8px beside it at the most", () => {
    layout.tiers.forEach((tier, index) => {
      for (const width of widthsOf(layout, index))
        for (const { marks } of layout.rows)
          for (const { key, tried } of marks) {
            const measured = layout.axis.at(tried.value) * width;
            const away = Math.abs(acrossIn(tier.marks.get(key)!.x, width) - measured);
            expect(away).toBeLessThanOrEqual(8.01);
          }
    });
  });

  it("are clear of the edge of the ground, on their own side of it", () => {
    const { from, to } = layout.ground;
    layout.tiers.forEach((tier, index) => {
      for (const width of widthsOf(layout, index)) {
        // A ground too narrow for a mark can't hold one clear of both edges.
        if ((to - from) * widthsOf(layout, index)[0]! < 12) continue;
        for (const { marks } of layout.rows)
          for (const { key, tried } of marks) {
            const at = layout.axis.at(tried.value);
            const { left, right } = boxOf(tier.marks.get(key)!, width);
            if (at < from) expect(right).toBeLessThan(from * width);
            else if (at > to) expect(left).toBeGreaterThan(to * width);
            else {
              expect(left).toBeGreaterThan(from * width);
              expect(right).toBeLessThan(to * width);
            }
          }
      }
    });
  });

  it("are all there, on the axis or behind a break", () => {
    for (const row of layout.rows) {
      const known = row.judged.tries.filter(({ tried }) => Number.isFinite(tried.value ?? NaN));
      const drawn = inOrder(row);
      expect(new Set(drawn.map(({ key }) => key))).toEqual(new Set(known.map(({ key }) => key)));
      const values = drawn.map(({ tried }) => tried.value);
      expect(values).toEqual(values.toSorted((a, b) => a - b));
    }
  });

  it("leave the figures of the scale apart, inside the figure, with the usual among them", () => {
    layout.tiers.forEach(({ scale }, index) => {
      const { plot } = TIERS[index]!;
      const width = plot - scale.left - scale.right;
      expect(scale.ticks.has(0)).toBe(true);
      const boxes = [...scale.ticks].map((value) => {
        const x = layout.axis.at(value) * width;
        const half =
          textWidthAtMost(value === 0 ? layout.words.usual : layout.words.tick(value), 12) / 2;
        return { from: x - half, to: x + half };
      });
      boxes.forEach(({ from }, at) => {
        if (at > 0) expect(from).toBeGreaterThan(boxes[at - 1]!.to + 9);
      });
      // From 42rem on there is room for half a word beside the plot.
      const past = TIERS[index]!.from >= 42 ? 40 : 20;
      expect(boxes[0]!.from + scale.left).toBeGreaterThan(-past);
      if (scale.unit !== null && scale.unit !== "over") {
        const end = acrossIn(scale.unit, width) + textWidthAtMost(layout.words.unit!, 12);
        expect(end).toBeLessThanOrEqual(width + scale.right + 0.5);
      }
    });
  });
});

describe("a ground hardly wider than a mark", () => {
  it("lets what lies on it stand at its value, on neither side", () => {
    const layout = lay(samples.find(({ name }) => name === "hardly any chance")!);
    for (const tier of layout.tiers)
      for (const { key, tried } of layout.rows[0]!.marks) {
        if (Math.abs(tried.value) > 2) continue;
        const at = layout.axis.at(tried.value);
        expect(tier.marks.get(key)!.x).toEqual({ at, px: 0 });
      }
  });
});

describe("the size of the marks", () => {
  it("is one for all rows, and smaller where a row is crowded", () => {
    expect(lay(samples[0]!).tiers.map(({ disc }) => disc)).toEqual([10, 10, 12]);
    expect(lay(samples[1]!).tiers.map(({ disc }) => disc)).toEqual([8, 8, 10]);
  });

  it("gives every row an even height, and one of thirty tries no more than it needs", () => {
    for (const { heights } of lay(samples[1]!).tiers) {
      expect([...heights.values()].every((height) => height % 2 === 0)).toBe(true);
      expect(Math.max(...heights.values())).toBeLessThan(130);
    }
  });
});

describe("a value far beyond the others", () => {
  it("is one more than two and a half times the next, or two of them", () => {
    expect(reachOf([5, -20, 30, 262])).toBe(30);
    expect(reachOf([5, -20, 30, 75])).toBe(75);
    expect(reachOf([5, 30, -188, 262])).toBe(30);
    expect(reachOf([5, 30, 188, 262, 270])).toBe(270);
    expect(reachOf([0, 0, 40])).toBe(40);
    expect(reachOf([])).toBe(0);
  });

  it("is none where the scale shows it anyway, for the ground's sake", () => {
    expect(reachOf([2, 12], 27)).toBe(12);
    expect(reachOf([3, 20, 48], 27)).toBe(48);
    expect(reachOf([5, 262], 27)).toBe(27);
    const few = (...values: number[]) =>
      lay({
        name: "few",
        data: [{ name: "a", tries: values.map((value) => ({ name: "x", value })) }],
        chance: [-16, 16],
      });
    for (const layout of [few(2, 12), few(4, 2, -3, 14), few(3, 48, 20), few(20, 5)])
      expect(layout.rows.flatMap(({ below, above }) => [...below, ...above])).toEqual([]);
  });

  it("loses its figure where two of them would leave the plot no room", () => {
    const data = [
      { name: "a", tries: [500, 200, -90, 12500].map((value) => ({ name: "x", value })) },
      { name: "b", tries: [120, -11800, 60].map((value) => ({ name: "x", value })) },
    ];
    const long = layoutOf(judge(data, { chance: [-110, 110], better: "more", minTries: 3 }), {
      chance: [-110, 110],
      words: () => ({ tick: (value) => `${value}`, usual: "Üblich" }),
      beyondLabel: (value) => `${value}.000,00 €`,
    });
    expect(long.tiers.map(({ figures }) => figures)).toEqual([false, false, true]);
    long.tiers.forEach(({ scale }, at) =>
      expect(TIERS[at]!.plot - scale.left - scale.right).toBeGreaterThanOrEqual(80),
    );
    expect(lay(samples[3]!).tiers.every(({ figures }) => figures)).toBe(true);
  });

  it("stands on its own side, the outermost first, and leaves the scale to the others", () => {
    const layout = lay(samples[3]!);
    const beyond = layout.rows.map(({ below, above }) =>
      [below, above].map((side) => side.map(({ tried }) => tried.value)),
    );
    expect(beyond.flat(2)).toEqual([262, -188]);
    expect(layout.axis.domain[1]).toBeLessThan(35);
    for (const { scale } of layout.tiers) {
      expect(scale.left).toBeGreaterThan(50);
      expect(scale.right).toBeGreaterThan(50);
    }
  });

  it("makes its row high enough where one kind has two", () => {
    const two = [{ name: "a", tries: [1, 2, 3, 200, 210].map((value) => ({ name: "x", value })) }];
    const layout = lay({ name: "two", data: two, chance: [-1, 1] });
    expect(layout.rows[0]!.above).toHaveLength(2);
    expect(layout.tiers[0]!.heights.get("a")).toBeGreaterThanOrEqual(44);
  });
});

describe("the scale", () => {
  it("names fewer figures where there is less room", () => {
    const figures = lay(samples[0]!).tiers.map(({ scale }) => [...scale.ticks]);
    expect(figures).toEqual([
      [0, 40],
      [-20, 0, 20, 40, 60],
      [-20, 0, 20, 40, 60],
    ]);
  });

  it("puts the unit over the figures where it has no room after the last one", () => {
    const units = (unit: string) =>
      lay({ ...samples[0]!, unit }).tiers.map(({ scale }) =>
        scale.unit === "over" ? "over" : scale.unit && "after",
      );
    expect(units("Spenden")).toEqual(["after", "after", "after"]);
    expect(units("Anmeldungen zum Newsletter")).toEqual(["over", "over", "after"]);
  });

  it("leaves the usual room where it is the scale's start", () => {
    const data = [{ name: "a", tries: [30, 40, 20].map((value) => ({ name: "x", value })) }];
    for (const { scale } of lay({ name: "above", data, chance: [0, 10] }).tiers)
      expect(scale.left).toBeGreaterThanOrEqual(textWidthAtMost("Üblich", 12) / 2 - 6);
  });

  it("puts it there as well where nothing lies above the usual", () => {
    const data = [{ name: "a", tries: [-30, -40, -20].map((value) => ({ name: "x", value })) }];
    const { tiers } = lay({ name: "below", data, chance: [-5, 0], unit: "Tage" });
    expect(tiers.map(({ scale }) => scale.unit)).toEqual(["over", "over", "over"]);
  });

  it("counts whole numbers in whole steps, and shares in their own", () => {
    const of = (values: number[], chance: TrackRecordChance) =>
      lay({
        name: "",
        data: [{ name: "a", tries: values.map((value) => ({ name: "x", value })) }],
        chance,
      }).ticks;
    expect(of([1, 2, 3, -1], [-1, 1]).every(Number.isInteger)).toBe(true);
    expect(of([0.012, 0.031, -0.02], [-0.01, 0.01])).toContain(0.02);
  });

  it("names the usual alone while the amounts are hidden", () => {
    const hidden = lay(samples[0]!, true);
    expect(hidden.ticks).toEqual([0]);
    expect(hidden.tiers.map(({ scale }) => scale.unit)).toEqual([null, null, null]);
  });
});

describe("lanes", () => {
  it("are left only where a mark would touch another, and stand round the middle", () => {
    const spots = (...at: number[]) => at.map((x) => ({ x, size: 10 }));
    expect(swarm(spots(0, 20, 40))).toEqual([0, 0, 0]);
    expect(swarm(spots(0, 5))).toEqual([6, -6]);
    expect(swarm(spots(0, 0, 0))).toEqual([0, -12, 12]);
  });

  it("leave the first one on the row's middle where that is asked for", () => {
    const spots = (...at: number[]) => at.map((x) => ({ x, size: 6 }));
    expect(swarm(spots(0, 20, 22), { onLine: true })).toEqual([0, 0, -8]);
    expect(swarm(spots(0, 0, 0), { onLine: true })).toEqual([0, -8, 8]);
    // Four lanes stand round it, or the row were empty on one side.
    expect(swarm(spots(0, 0, 0, 0), { onLine: true })).toEqual([4, -4, 12, -12]);
  });

  it("are those of the judged marks; one that is not judged gives way", () => {
    const [open, ...judged] = [
      { x: 4, size: 10, aside: true },
      { x: 0, size: 12 },
      { x: 40, size: 12 },
    ];
    expect(swarm([open, ...judged])).toEqual([-14, 0, 0]);
    expect(swarm([open, { ...open }])).toEqual([6, -6]);
    // Not where that makes four lanes: the row were empty on one side.
    const three = [0, 0, 0].map((x) => ({ x, size: 10 }));
    expect(swarm([...three, { x: 4, size: 10, aside: true }])).toEqual([6, -6, 18, -18]);
  });
});

describe("a place across the plot", () => {
  it("is the same in CSS and in numbers", () => {
    expect(acrossCss({ at: 0.5, px: 0 })).toBe("calc(50%)");
    expect(acrossCss({ at: 0.5, px: 0, least: { at: 0.4, px: 8 } })).toBe("max(40% + 8px, 50%)");
    expect(acrossCss({ at: 0.5, px: 0, most: { at: 0.4, px: -8 } })).toBe("min(40% - 8px, 50%)");
    const held = { at: 0.5, px: 0, least: { at: 0.2, px: 4 }, most: { at: 0.6, px: -4 } };
    expect(acrossCss(held)).toBe("clamp(20% + 4px, 50%, 60% - 4px)");
    expect(acrossIn(held, 100)).toBe(50);
    expect(acrossIn({ at: 0.5, px: 0, least: { at: 0.45, px: 8 } }, 100)).toBe(53);
    // Limits that cross, as `clamp()` has it.
    const crossed = { at: 0.5, px: 0, least: { at: 0.5, px: 5 }, most: { at: 0.5, px: -5 } };
    expect(acrossIn(crossed, 100)).toBe(55);
  });
});
