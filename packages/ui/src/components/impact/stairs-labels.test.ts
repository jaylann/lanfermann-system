import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { readImpact } from "./impact";
import {
  type Box,
  boxesOf,
  insetOf,
  LABEL,
  layTiers,
  NAMED,
  PLOT,
  STAIR_TIERS,
  type StairPlaces,
  type StairRoom,
  sumTop,
  wideHeight,
} from "./stairs-labels";
import { curveAt, levelsOf, stairs } from "./stairs-shape";
import { years } from "./story-data";

type Year = Pick<(typeof years)["year"], "data" | "events">;

/** A year's stair as the component hands it on: the levels as shares, and words of a usual length. */
function stairOf({ data, events }: Year, long = 170) {
  const { moved, sums, frame } = readImpact(data, events, { zone: "UTC" });
  const { heights, level } = levelsOf(sums);
  const { steps } = stairs(frame.xs, heights, moved, level);
  const items = moved.map(({ amount }, at) => ({ ...steps[at]!, amount, long }));
  return { items, level };
}

type Stair = ReturnType<typeof stairOf>;

const meet = (a: Box, b: Box) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** Every label of a tier in a figure `width` px wide, with its boxes, and the stair in px. */
function drawn(
  { items, level }: Stair,
  { places, room }: { places: readonly StairPlaces[]; room: StairRoom },
  tier: number,
  width: number,
) {
  const named = tier >= NAMED;
  const plot = width - (named ? PLOT.side : insetOf(items));
  const height = named ? wideHeight(items.length) : PLOT.narrow;
  const steps = items.map((item) => ({
    ...item,
    ...{ foot: item.foot * height, found: item.found * height },
  }));
  const labels = places.flatMap((place, at) => {
    if (place.lost.includes(tier)) return [];
    const side = place.before.includes(tier)
      ? "before"
      : place.named.includes(tier)
        ? "after"
        : null;
    const step = steps[at]!;
    const { box, tie } = boxesOf(step, { y: place.ys[tier]!, side } as const, plot);
    const words =
      side === null
        ? undefined
        : side === "after"
          ? { ...box, left: box.left + LABEL.chip + LABEL.gap }
          : { ...box, right: box.right - LABEL.chip - LABEL.gap };
    return [{ key: step.key, side, box, tie, words }];
  });
  /** How high the drawn stair stands at a place, in px. */
  const heightAt = (x: number) => {
    const share = x / plot;
    const last = steps.findLast(({ start }) => start < share);
    return last ? curveAt(last, share) : level * height;
  };
  return {
    ...{ labels, plot, height, usual: level * height, end: steps.at(-1)!.foot, heightAt },
    /** The highest and the lowest words may reach. */
    ...{ high: -LABEL.head - room.over[tier]!, low: height + PLOT.deep + room.under[tier]! },
  };
}

type Drawn = ReturnType<typeof drawn>;

/** What is wrong with the labels of a stair, in words: nothing, for one that can be read. */
function faultsOf(
  { labels, plot, usual, height, end, heightAt, high, low }: Drawn,
  tier: number,
): string[] {
  const faults: string[] = [];
  const width = plot + (tier >= NAMED ? PLOT.side : LABEL.chip / 2);
  const hangs = usual < height / 2;
  const line = {
    ...{ left: 0, right: plot },
    ...(hangs ? { top: usual - 14, bottom: usual + 1 } : { top: usual - 1, bottom: usual + 12 }),
  };
  const beside: [string, Box][] = [
    ["the usual", { left: plot + 16, right: width, top: usual - 8, bottom: usual + 8 }],
  ];
  if (labels.length > 1) {
    const top = sumTop(end, usual);
    beside.push(["the sum", { left: plot + 16, right: width, top, bottom: top + 40 }]);
  }
  labels.forEach(({ key, box, tie, words, side }, at) => {
    if (words) {
      if (words.left < 0 || words.right > width) faults.push(`${key} is cut`);
      if (words.top < high || words.bottom > low) faults.push(`${key} leaves the room of the plot`);
      if (meet(words, line)) faults.push(`${key} lies on the line of the usual`);
      for (const [name, other] of beside)
        if (meet(words, other)) faults.push(`${key} lies on ${name}`);
      for (let x = words.left; x <= Math.min(plot, words.right); x += 1) {
        const stair = heightAt(x);
        if (stair < words.top + 2 || stair > words.bottom - 2) continue;
        faults.push(`${key} lies on the stair`);
        break;
      }
    }
    labels.forEach((other, turn) => {
      if (turn === at) return;
      if (words && meet(words, other.tie)) faults.push(`${key} is struck by ${other.key}`);
      if (turn < at) return;
      // Two chips are round: their boxes may meet where they don't.
      const far = Math.hypot(tie.left - other.tie.left, middle(box) - middle(other.box));
      const met =
        side === null && other.side === null ? far < LABEL.chip - 0.1 : meet(box, other.box);
      if (met) faults.push(`${key} lies on ${other.key}`);
    });
  });
  return faults;
}
const middle = ({ top, bottom }: Box) => (top + bottom) / 2;

/** A number from 0 to 1 that is always the same for the same seed. */
function dice(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
}

/** A year (or a month) in which each of `parts` brought its amount within its days. */
function yearWith(days: number, parts: readonly { day: number; days: number; amount: number }[]) {
  const at = (day: number) => new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10);
  return {
    data: Array.from({ length: days }, (_, day) => {
      const own = parts.find((part) => day >= part.day && day < part.day + part.days);
      return { at: at(day), value: 100 + (own ? own.amount / own.days : 0), usual: 100 };
    }),
    events: parts.map((part) => ({
      ...{ at: at(part.day), result: "moved" as const, label: "Tag der offenen Tür" },
      ...(part.days > 1 && { to: at(part.day + part.days - 1) }),
    })),
  };
}

describe("the labels of a stair", () => {
  const all = Object.entries(years).filter(([, year]) =>
    year.events.some(({ result }) => result === "moved"),
  );

  /** The faults of a stair at both ends of every tier. */
  const faults = (stair: Stair) => {
    const laid = layTiers(stair.items, stair.level);
    return STAIR_TIERS.flatMap((least, tier) =>
      [Math.max(280, least), (STAIR_TIERS[tier + 1] ?? 1900) - 1].flatMap((width) =>
        faultsOf(drawn(stair, laid, tier, width), tier).map((fault) => `${width}px: ${fault}`),
      ),
    );
  };

  it.each(all)("stand clear of the stair, of each other and of the sum: %s", (_, year) => {
    expect(faults(stairOf(year))).toEqual([]);
  });

  it("do so in any year", () => {
    const roll = dice(605);
    for (let turn = 0; turn < 48; turn++) {
      const days = [30, 90, 180, 365][turn % 4]!;
      // A year of rises, one of falls, and one of both, which goes under the usual and back.
      const sign = [() => 1, () => -1, () => (roll() < 0.5 ? 1 : -1)][turn % 3]!;
      const parts: { day: number; days: number; amount: number }[] = [];
      for (let day = Math.floor(roll() * 9); day < days && parts.length < 14;) {
        const long = Math.min(days - day, roll() < 0.5 ? 1 : 1 + Math.floor((roll() * days) / 20));
        parts.push({ day, days: long, amount: sign() * Math.round(40 + roll() ** 3 * 2000) });
        day += long + Math.floor((roll() * days) / 6);
      }
      const stair = stairOf(yearWith(days, parts), 90 + Math.floor(roll() * 160));
      expect(faults(stair), `the ${turn}th`).toEqual([]);
    }
  });

  it.each([30, 90, 180, 365])("have a chip and words for a single day in %i of them", (days) => {
    for (const parts of [
      [{ day: Math.floor(days / 3), days: 1, amount: 900 }],
      [{ day: Math.floor(days / 3), days: 1, amount: -900 }],
      // At the very start, where a chip stands half out of the plot.
      [{ day: 0, days: 1, amount: 900 }],
      // The second is a low step, which would be gone under its chip.
      [
        { day: Math.floor(days / 5), days: 1, amount: 900 },
        { day: Math.floor(days / 2), days: 1, amount: 90 },
        { day: Math.floor(days * 0.75), days: 1, amount: 400 },
      ],
    ]) {
      const { items, level } = stairOf(yearWith(days, parts));
      for (const { named, lost } of layTiers(items, level).places) {
        expect(lost).toEqual([]);
        expect(named).toEqual(STAIR_TIERS.slice(NAMED).map((_, tier) => tier + NAMED));
      }
    }
  });

  it("give words to what brought more before what brought less, among many", () => {
    const { items, level } = stairOf(years.many);
    const { places } = layTiers(items, level);
    const largest = items
      .map(({ amount }, at) => ({ amount, named: places[at]!.named }))
      .toSorted((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    // The largest of those that went the other way may come before its turn.
    const other = largest.find(({ amount }) => Math.sign(amount) !== Math.sign(largest[0]!.amount));
    const inTurn = largest.filter((own) => own !== other);
    STAIR_TIERS.forEach((_least, tier) => {
      const named = inTurn.map((own) => own.named.includes(tier));
      expect(named.lastIndexOf(true)).toBe(named.filter(Boolean).length - 1);
    });
  });

  it("take the chip of none, among many, from the tier on that has room for all", () => {
    const { items, level } = stairOf(years.many);
    const all = layTiers(items, level).places.flatMap(({ lost }) => lost);
    expect(Math.max(...all)).toBeLessThan(STAIR_TIERS.indexOf(940));
  });

  it("name what went the other way in a year of many", () => {
    const { items, level } = stairOf(years.many);
    const { places } = layTiers(items, level);
    const loss = places[items.findIndex(({ amount }) => amount < 0)]!;
    expect(loss.named).toContain(STAIR_TIERS.indexOf(860));
    expect(loss.named).toContain(STAIR_TIERS.indexOf(940));
  });

  it("leave the crowd of a phone without chips, but for the largest", () => {
    const { items, level } = stairOf(years.many);
    const { places } = layTiers(items, level);
    const shown = places.filter(({ lost }) => !lost.includes(1));
    expect(shown.length).toBeGreaterThan(4);
    expect(shown.length).toBeLessThan(10);
  });

  it("run no line up beside the step of another where the chip has a place without", () => {
    const { items, level } = stairOf(years.year);
    const tier = STAIR_TIERS.indexOf(660);
    const [test, television] = [633, 781].map((amount) =>
      items.findIndex((item) => Math.round(item.amount) === amount),
    );
    const { places } = layTiers(items, level);
    const y = (at: number | undefined) => places[at!]!.ys[tier]! / PLOT.narrow;
    // The first of the two that touch hangs under its step, the second stands over its own.
    expect(y(test)).toBeGreaterThan(items[test!]!.foot);
    expect(y(television)).toBeLessThan(items[television!]!.foot);
  });

  it("names all seven of a year in a card, and none on a phone", () => {
    const { items, level } = stairOf(years.year);
    const { places } = layTiers(items, level);
    const named = (tier: number) => places.filter((own) => own.named.includes(tier)).length;
    expect(named(STAIR_TIERS.indexOf(1040))).toBe(7);
    expect(named(1)).toBe(0);
    // Nor does a chip go missing there.
    expect(places.every(({ lost }) => !lost.includes(1))).toBe(true);
  });

  /** A year that ends high, and one more thing after that. */
  const topped = (last: { day: number; days: number; amount: number }, way = 1) =>
    stairOf(
      yearWith(
        365,
        [
          { day: 30, days: 14, amount: 900 },
          { day: 90, days: 10, amount: 400 },
          { day: 160, days: 8, amount: 500 },
          { day: 310, days: 12, amount: 1700 },
          last,
        ].map((part) => ({ ...part, amount: part.amount * way })),
      ),
      150,
    );

  it("give words to a fall right after the highest step, at every width", () => {
    for (const last of [
      { day: 335, days: 6, amount: -240 },
      { day: 326, days: 1, amount: -700 },
      { day: 350, days: 14, amount: -300 },
    ]) {
      const stair = topped(last);
      const { places, room } = layTiers(stair.items, stair.level);
      expect(places.at(-1)!.named).toEqual(STAIR_TIERS.slice(NAMED).map((_, at) => at + NAMED));
      expect(faults(stair)).toEqual([]);
      expect(Math.max(...room.over)).toBeGreaterThan(0);
      expect(Math.max(...room.under)).toBe(0);
    }
  });

  it("give words to a rise right after the lowest step, at every width", () => {
    const stair = topped({ day: 335, days: 6, amount: -240 }, -1);
    const { places, room } = layTiers(stair.items, stair.level);
    expect(places.at(-1)!.named).toEqual(STAIR_TIERS.slice(NAMED).map((_, at) => at + NAMED));
    expect(faults(stair)).toEqual([]);
    expect(Math.max(...room.under)).toBeGreaterThan(0);
  });

  it("take no more room than there always is where every step has its words", () => {
    for (const year of [years.year, years.falls, years.one]) {
      const { items, level } = stairOf(year, 150);
      const { over, under } = layTiers(items, level).room;
      expect([...over, ...under].every((px) => px === 0)).toBe(true);
    }
  });

  it("are laid out in a moment, also for a crowd", () => {
    const { items, level } = stairOf(years.many);
    const start = performance.now();
    layTiers(items, level);
    expect(performance.now() - start).toBeLessThan(400);
  });

  it("take room from a narrow plot only where one would reach out over its end", () => {
    expect(insetOf([{ x: 0.3 }, { x: 0.9 }])).toBe(0);
    expect(insetOf([{ x: 0.3 }, { x: 0.99 }])).toBe(LABEL.chip / 2);
  });

  it("stand beside words from the tier on that the component shows them in", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/impact.css"), "utf8");
    const [, width] =
      /@custom-variant impact-wide \{\s*@container impact \(width >= (\d+)px\)/.exec(css)!;
    expect(Number(width)).toBe(STAIR_TIERS[NAMED]);
  });

  it("have the widths the stylesheet picks them by", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/impact.css"), "utf8");
    const tiers = [...css.matchAll(/@container impact \(([^)]*)\) \{\s*--y: var\(--y-(\d+)\);/g)];
    expect(tiers.map(([, , tier]) => Number(tier))).toEqual(STAIR_TIERS.map((_, tier) => tier));
    STAIR_TIERS.forEach((least, tier) => {
      const next = STAIR_TIERS[tier + 1];
      expect(tiers[tier]![1]).toBe(
        tier === 0
          ? `width < ${next}px`
          : next
            ? `${least}px <= width < ${next}px`
            : `width >= ${least}px`,
      );
    });
  });
});
