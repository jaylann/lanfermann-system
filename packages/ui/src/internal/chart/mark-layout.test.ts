import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Flag02Icon, News01Icon, Rocket01Icon, Tag01Icon } from "@hugeicons/core-free-icons";
import { describe, expect, it } from "vitest";

import {
  countOf,
  facesOf,
  layMarks,
  MARK,
  MARK_TIERS,
  type MarkLayout,
  markWidth,
} from "./mark-layout";
import type { ChartMarker, MarkerFlag } from "./markers";

type Listed = ChartMarker & { key: number };

const release: ChartMarker = { at: 0, label: "Version 2.3", icon: Tag01Icon };
const press: ChartMarker = { at: 0, label: "Bericht", icon: News01Icon };
const launch: ChartMarker = { at: 0, label: "Start", icon: Rocket01Icon };
const plain: ChartMarker = { at: 0, label: "Notiz" };

/** Flags on the days of a chart of `count` days, each with the markers it is given. */
function flagsOn(count: number, days: Record<number, readonly ChartMarker[]>) {
  let key = 0;
  const flags = Object.entries(days).map(([index, markers]): MarkerFlag<Listed> => {
    const on = markers.map((marker) => ({ ...marker, key: key++ }));
    return { index: Number(index), markers: on, moments: on };
  });
  const xs = Array.from({ length: count }, (_, index) => index / (count - 1));
  return { flags, xs };
}

const at = (layouts: readonly MarkLayout<Listed>[], tier: number) =>
  layouts.find(({ tiers }) => tiers.includes(tier))!.marks;
const daysOf = (layouts: readonly MarkLayout<Listed>[], tier: number) =>
  at(layouts, tier).map(({ days }) => days.map(({ index }) => index));
const WIDEST = MARK_TIERS.length - 1;

describe("what a mark shows", () => {
  it("shows up to three different symbols side by side", () => {
    expect(facesOf([release, press, launch])).toEqual({ shown: [release, press, launch], more: 0 });
  });

  it("counts several of one kind beside its one symbol", () => {
    const faces = facesOf([release, release, release]);
    expect(faces.shown).toEqual([release]);
    expect(countOf(faces)).toBe("3");
  });

  it("shows the first two different ones and counts the rest", () => {
    const faces = facesOf([release, release, press, launch]);
    expect(faces.shown).toEqual([release, press]);
    expect(countOf(faces)).toBe("+2");
  });

  it("takes markers without a symbol for one kind", () => {
    expect(countOf(facesOf([plain, plain]))).toBe("2");
    // The flag they are drawn with is not told apart from one the caller names.
    expect(facesOf([plain, { ...plain, icon: Flag02Icon }]).shown).toHaveLength(2);
  });

  it("is a round chip with one symbol, and wider with each more", () => {
    expect(markWidth([release])).toBe(MARK.side);
    expect(markWidth([release, press])).toBe(MARK.side + MARK.symbol + MARK.gap);
    expect(markWidth([release, release])).toBeGreaterThan(MARK.side);
  });
});

describe("the marks over a plot", () => {
  it("has none without flags", () => {
    expect(layMarks([], [0, 1])).toEqual([]);
  });

  it("covers every width once", () => {
    const { flags, xs } = flagsOn(90, { 10: [release], 12: [press], 40: [launch], 41: [plain] });
    const tiers = layMarks(flags, xs).flatMap(({ tiers: of }) => of);
    expect(tiers.toSorted((a, b) => a - b)).toEqual(MARK_TIERS.map((_, tier) => tier));
  });

  it("joins days whose marks would touch, and parts them where there is room", () => {
    const { flags, xs } = flagsOn(30, { 10: [release], 12: [press] });
    const layouts = layMarks(flags, xs);
    // Two days are 14px apart in a plot of 200px and 83px in one of 1200px.
    expect(daysOf(layouts, 0)).toEqual([[10, 12]]);
    expect(daysOf(layouts, WIDEST)).toEqual([[10], [12]]);
  });

  it("joins on where the wider mark reaches the one before it", () => {
    const { flags, xs } = flagsOn(101, { 50: [release], 53: [press], 55: [launch, plain] });
    // At 1000px: 30px and 20px apart. The last two touch; joined, they reach the first.
    expect(daysOf(layMarks(flags, xs), MARK_TIERS.indexOf(1000))).toEqual([[50, 53, 55]]);
  });

  it("never lets two touch, at any width of a tier", () => {
    const { flags, xs } = flagsOn(90, {
      0: [release],
      3: [press, launch],
      4: [release, release],
      20: [plain],
      24: [release, press, launch, plain],
      60: [press],
      61: [press],
      86: [release, press],
      88: [launch],
      89: [release],
    });
    const layouts = layMarks(flags, xs);
    MARK_TIERS.forEach((from, tier) => {
      const to = MARK_TIERS[tier + 1] ?? 2000;
      for (let width = from; width < to; width += 7) {
        const boxes = at(layouts, tier).map((mark) => {
          const half = markWidth(mark.markers) / 2;
          const inset = half - MARK.over;
          const middle = Math.min(width - inset, Math.max(inset, mark.x * width));
          return [middle - half, middle + half] as const;
        });
        boxes.slice(1).forEach(([left], index) => {
          expect(left - boxes[index]![1]).toBeGreaterThanOrEqual(MARK.apart - 0.001);
        });
        // None reaches further past the plot than one centred on its first or last day.
        expect(Math.min(...boxes.map(([left]) => left))).toBeGreaterThanOrEqual(-MARK.over);
        expect(Math.max(...boxes.map(([, right]) => right))).toBeLessThanOrEqual(width + MARK.over);
      }
    });
  });

  it("shows the caller's first markers, whatever day they are on", () => {
    const { xs } = flagsOn(60, {});
    const deploy = { ...plain, key: 1 };
    const first = { ...release, key: 0 };
    const [layout] = layMarks(
      [
        { index: 10, markers: [deploy], moments: [deploy] },
        { index: 11, markers: [first], moments: [first] },
      ],
      xs,
    );
    expect(layout!.marks[0]!.markers.map(({ key }) => key)).toEqual([0, 1]);
  });

  it("draws a bracket only where a day lies past the mark's underside", () => {
    const { flags, xs } = flagsOn(90, { 10: [release], 11: [press], 60: [release], 64: [release] });
    const [close, far] = at(layMarks(flags, xs), MARK_TIERS.indexOf(560));
    // A day apart, both lines come out of the chip; four days apart they do not.
    expect(close).toMatchObject({ bracket: false });
    expect(far?.bracket ?? true).toBe(true);
  });
});

describe("marks of a year in which some things count for less", () => {
  const note: ChartMarker = { ...plain, minor: true };
  /** Eight that count among sixty, three of them close together, and nine things on one day. */
  const { flags: all, xs } = flagsOn(355, {
    13: [note],
    27: [launch, note],
    33: [note, note],
    59: [note],
    61: [press],
    90: [note, note],
    127: [release, ...Array.from({ length: 8 }, () => note)],
    160: [note],
    191: [plain, note],
    230: [note],
    256: [launch],
    260: [note, note],
    310: [note],
    333: [press],
    335: [note],
    338: [plain],
    345: [note, note],
    352: [release],
    354: [note],
  });
  const told = all.flatMap((flag) => {
    const markers = flag.markers.filter(({ minor }) => !minor);
    return markers.length > 0 ? [{ ...flag, markers, moments: markers }] : [];
  });
  const layouts = layMarks(told, xs, all);
  const drawn = ({ x, shift, markers }: ReturnType<typeof at>[number], width: number) => {
    const half = markWidth(markers) / 2;
    const inset = half - MARK.over;
    return { half, middle: Math.min(width - inset, Math.max(inset, x * width)) + shift };
  };

  it("never leaves out a count: a mark says how much there is on and between its days", () => {
    MARK_TIERS.forEach((_, tier) => {
      for (const { days, markers } of at(layouts, tier)) {
        const [first, last] = [days[0]!.index, days.at(-1)!.index];
        const there = all
          .filter(({ index }) => index >= first && index <= last)
          .reduce((sum, flag) => sum + flag.markers.length, 0);
        const faces = facesOf(markers);
        const count = countOf(faces);
        // The number beside one symbol of a kind is all of them, else it is what comes on top.
        const said =
          count?.startsWith("+") === false ? faces.more : faces.shown.length + faces.more;
        expect(said).toBe(there);
        if (there > 1) expect(count !== undefined || faces.shown.length === there).toBe(true);
      }
    });
  });

  it("gives way a few px for a count, with its line still under it, and never touches", () => {
    let aside = 0;
    MARK_TIERS.forEach((from, tier) => {
      const to = MARK_TIERS[tier + 1] ?? 2000;
      for (let width = from; width < to; width += 7) {
        const marks = at(layouts, tier).map((mark) => ({ mark, ...drawn(mark, width) }));
        for (const { mark, half, middle } of marks) {
          expect(Math.abs(mark.shift)).toBeLessThanOrEqual(MARK.aside);
          expect(middle - half).toBeGreaterThanOrEqual(-MARK.over - 0.001);
          expect(middle + half).toBeLessThanOrEqual(width + MARK.over + 0.001);
          if (mark.shift !== 0) aside++;
          if (mark.days.length === 1)
            expect(Math.abs(middle - mark.x * width)).toBeLessThanOrEqual(
              half - MARK.round + 0.001,
            );
        }
        marks.slice(1).forEach(({ half, middle }, index) => {
          const before = marks[index]!;
          expect(middle - half - before.middle - before.half).toBeGreaterThanOrEqual(
            MARK.apart - 0.001,
          );
        });
      }
    });
    expect(aside).toBeGreaterThan(0);
  });

  it("never touches where the caller's order is not that of the days, and marks say what they did", () => {
    const icons = [release, press, launch];
    let state = 7;
    const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 200; round++) {
      const keys = Array.from({ length: 8 }, (_, key) => key).toSorted(() => random() - 0.5);
      const flags = keys
        .map((key): MarkerFlag<Listed> => {
          const value = random() < 0.6 ? "+1.620 €".slice(Math.floor(random() * 6)) : undefined;
          const marker = { ...icons[Math.floor(random() * 3)]!, key, minor: false, value };
          return { index: Math.floor(random() * 355), markers: [marker], moments: [marker] };
        })
        .filter((flag, at, every) => every.findIndex(({ index }) => index === flag.index) === at)
        .toSorted((a, b) => a.index - b.index);
      const laid = layMarks(flags, xs, flags);
      MARK_TIERS.forEach((width, tier) => {
        const boxes = at(laid, tier).map((mark) => drawn(mark, width));
        boxes.slice(1).forEach(({ half, middle }, index) => {
          const before = boxes[index]!;
          expect(middle - half - before.middle - before.half).toBeGreaterThanOrEqual(
            MARK.apart - 0.001,
          );
        });
      });
    }
  });

  it("joins the two nearest where giving way is not enough", () => {
    const near = flagsOn(101, { 30: [release, note], 45: [press, note], 57: [launch, note] });
    const some = near.flags.map((flag) => ({ ...flag, markers: flag.markers.slice(0, 1) }));
    // At 280px: 42px and 34px apart, and each is 45px wide with its count.
    expect(daysOf(layMarks(some, near.xs, near.flags), MARK_TIERS.indexOf(280))).toEqual([
      [30],
      [45, 57],
    ]);
  });

  it("has a bracket over every mark of several days, at every width", () => {
    MARK_TIERS.forEach((_, tier) => {
      for (const { days, bracket } of at(layouts, tier)) expect(bracket).toBe(days.length > 1);
    });
  });

  it("stands every mark on its day where nothing counts for less", () => {
    for (const { marks } of layMarks(told, xs))
      for (const { shift } of marks) expect(shift).toBe(0);
  });
});

it("has the same tiers in the styles, each shown at its own widths", () => {
  const css = readFileSync(join(import.meta.dirname, "../../styles/chart.css"), "utf8");
  const block = css.slice(
    css.indexOf("@utility chart-marks"),
    css.indexOf("@keyframes chart-mark-drop"),
  );
  const rules = [...block.matchAll(/@container \(([^)]*)\) \{\s*&\[data-tiers~="(\d+)"\]/g)];
  expect(rules.map(([, , tier]) => Number(tier))).toEqual(MARK_TIERS.map((_, tier) => tier));
  rules.forEach(([, query], tier) => {
    const [from, to] = [MARK_TIERS[tier]!, MARK_TIERS[tier + 1]];
    expect(query).toBe(
      tier === 0
        ? `width < ${to}px`
        : to === undefined
          ? `width >= ${from}px`
          : `${from}px <= width < ${to}px`,
    );
  });
});
