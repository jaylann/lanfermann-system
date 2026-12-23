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
