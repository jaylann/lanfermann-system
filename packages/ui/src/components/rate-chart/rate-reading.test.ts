import { describe, expect, it } from "vitest";

import {
  asideOf,
  courseOf,
  dateLevels,
  FIGURE,
  FIGURE_TIERS,
  figuresOf,
  MANY,
  OUT,
  placesOf,
  type RateStretch,
  runsOf,
  says,
} from "./rate-reading";
import { busy, holes, months, shop, tiny, weeks } from "./story-data";

const zone = "Europe/Berlin";
const read = (data: readonly RateStretch[], more = {}) => courseOf(data, { zone, ...more });

describe("a course read from its counts", () => {
  it("holds every stretch against the share of all of them", () => {
    const { usual, stretches } = read(shop);
    expect(usual).toBeCloseTo(0.0784, 3);
    expect(stretches.map(({ verdict }) => verdict).filter((one) => one !== "within")).toEqual([
      "above",
      "above",
      "below",
      "below",
    ]);
  });

  it("holds it against the usual the caller names", () => {
    const { usual, stretches } = read(shop, { usual: 0.2 });
    expect(usual).toBe(0.2);
    expect(stretches.every(({ verdict }) => verdict === "below")).toBe(true);
  });

  it("takes a usual that is no share for none", () => {
    const own = read(shop).usual;
    for (const usual of [Number.NaN, Infinity, -Infinity, -0.1, 1.2])
      expect(read(shop, { usual }).usual).toBe(own);
    expect(read(shop, { usual: 0 }).usual).toBe(0);
    expect(read(shop, { usual: 1 }).usual).toBe(1);
  });

  it("has no usual with one stretch, unless it is named", () => {
    expect(read(shop.slice(0, 1)).usual).toBeNull();
    expect(read([...shop.slice(0, 1), holes[1]!]).usual).toBeNull();
    expect(read([]).usual).toBeNull();
    const [one] = read(shop.slice(0, 1), { usual: 0.05 }).stretches;
    expect([one!.left, one!.right, one!.verdict]).toEqual([0, 1, "above"]);
  });

  it("keeps nought, not known, too few and still being counted apart", () => {
    const { stretches } = read(holes, { incomplete: true });
    expect(stretches[1]).toMatchObject({ share: null, room: null, verdict: "unknown" });
    expect(stretches[4]).toMatchObject({ part: 2, whole: 9, room: null, verdict: "few" });
    expect(stretches[7]).toMatchObject({ share: 0, verdict: "below" });
    expect(stretches.map(({ open }) => open).lastIndexOf(false)).toBe(10);
    expect(stretches[11]).toMatchObject({ open: true, verdict: "within" });
    expect(stretches.filter(says)).toHaveLength(9);
  });

  it("takes what is no number for not known", () => {
    const broken = [
      ...shop.slice(0, 3),
      { from: "2026-04-13", to: "2026-05-10", part: Number.NaN, whole: 40 },
    ];
    expect(read(broken).stretches[3]).toMatchObject({ part: null, whole: null });
  });

  it("scales to every share and every room, and stands half way up with neither", () => {
    const { stretches, domain } = read(shop);
    for (const { share, room } of stretches) {
      for (const value of [share!, room!.low, room!.high]) {
        expect(value).toBeGreaterThanOrEqual(domain[0]);
        expect(value).toBeLessThanOrEqual(domain[1]);
      }
    }
    const few = [
      { from: "2026-01-01", part: 1, whole: 8 },
      { from: "2026-02-01", part: 0, whole: 8 },
    ];
    const { usual, domain: around } = read(few);
    expect((around[0] + around[1]) / 2).toBeCloseTo(usual!);
  });
});

describe("where stretches stand", () => {
  it("is as wide as they are long, side by side", () => {
    const { stretches } = read([
      { from: "2026-01-05", to: "2026-01-11", part: 5, whole: 90 },
      { from: "2026-01-12", to: "2026-01-25", part: 9, whole: 200 },
      { from: "2026-01-26", to: "2026-02-01", part: 4, whole: 80 },
    ]);
    expect(stretches.map(({ left, right }) => [left, right])).toEqual([
      [0, 0.25],
      [0.25, 0.75],
      [0.75, 1],
    ]);
    expect(stretches.map(({ goesOn }) => goesOn)).toEqual([false, true, true]);
  });

  it("needs no last day where a stretch is a unit of the calendar", () => {
    const { stretches, clock } = read(months);
    expect(clock.interval).toBe("month");
    const days = stretches.map(({ start, end }) => (end - start) / 86_400_000);
    expect(days).toEqual([30, 31, 30, 31, 31, 30, 31, 30]);
  });

  it("lets a month counted from the 12th on end with the 11th, also the last", () => {
    const { stretches } = read(
      ["2026-01-12", "2026-02-12", "2026-03-12", "2026-04-12"].map((from) => ({
        from,
        part: 5,
        whole: 90,
      })),
    );
    expect(stretches.map(({ start, end }) => Math.round((end - start) / 86_400_000))).toEqual([
      31, 28, 31, 30,
    ]);
    expect(stretches.map(({ goesOn }) => goesOn)).toEqual([false, true, true, true]);
    const days = new Intl.DateTimeFormat("de", { dateStyle: "short", timeZone: zone });
    expect(stretches.map(({ last }) => days.format(last!))).toEqual([
      "11.02.26",
      "11.03.26",
      "11.04.26",
      "11.05.26",
    ]);
  });

  it("ends a first month that is no whole one where the next begins", () => {
    const { stretches } = read([
      { from: "2026-05-12", part: 5, whole: 90 },
      ...months.filter(({ from }) => String(from) > "2026-05-31"),
    ]);
    expect(stretches[0]!.end).toBe(stretches[1]!.start);
    expect(stretches[0]!.last).not.toBeNull();
    expect(stretches[1]!.last).toBeNull();
  });

  it("sorts them, and counts a day the clocks change as a day", () => {
    const { stretches } = read([shop[11]!, ...shop.slice(0, 11)]);
    expect(stretches.map(({ own }) => own)).toEqual(shop);
    for (const { left, right } of stretches) expect(right - left).toBeCloseTo(1 / 12, 10);
  });

  it("breaks where a stretch is left out, as where one is not known", () => {
    const without = read(holes.filter(({ whole }) => whole !== null)).stretches;
    const withNull = read(holes).stretches;
    const ends = (list: typeof without) =>
      runsOf(list.filter(says)).map((run) => [run[0]!.left, run.at(-1)!.right]);
    expect(ends(without)).toEqual(ends(withNull));
    expect(ends(without)).toHaveLength(3);
  });

  it("lets two that overlap meet where the later one begins", () => {
    const { stretches } = read([
      { from: "2026-01-05", to: "2026-01-20", part: 5, whole: 90 },
      { from: "2026-01-12", to: "2026-01-18", part: 9, whole: 200 },
    ]);
    expect(stretches[0]!.right).toBe(stretches[1]!.left);
  });
});

describe("the ground among many", () => {
  const course = read(weeks);
  const width = ({ room }: (typeof course.stretches)[number]) => room!.high - room!.low;

  it("is evened out, and still says what each stretch is", () => {
    expect(course.stretches.length).toBeGreaterThan(MANY);
    const alone = course.stretches.map(
      (one) => courseOf([one.own], { zone, usual: course.usual! }).stretches[0]!,
    );
    course.stretches.forEach((one, index) => {
      expect(one.verdict).toBe(alone[index]!.verdict);
      const { low, high } = one.room!;
      if (one.verdict === "within") {
        expect(one.share!).toBeGreaterThanOrEqual(low);
        expect(one.share!).toBeLessThanOrEqual(high);
      } else if (one.verdict === "above") expect(one.share!).toBeGreaterThanOrEqual(high);
      else expect(one.share!).toBeLessThanOrEqual(low);
    });
    const steps = (list: typeof alone) =>
      list.slice(1).reduce((sum, one, at) => sum + Math.abs(width(one) - width(list[at]!)), 0);
    expect(steps([...course.stretches])).toBeLessThan(steps(alone) / 2);
  });

  it("never bends the ground to one stretch: it is evened out on both sides, or its own", () => {
    const { usual } = course;
    course.stretches.forEach((one) => {
      const own = courseOf([one.own], { zone, usual: usual! }).stretches[0]!.room!;
      const { low, high } = one.room!;
      if (low !== own.low) expect(high).not.toBe(own.high);
    });
  });

  it("leaves one counted on ten times as many its own", () => {
    const [before, one] = [course.stretches[57]!, course.stretches[58]!];
    expect(one.own.whole).toBe(2900);
    expect(width(one)).toBeLessThan(width(before) / 2);
  });
});

describe("what happened", () => {
  const at = (day: string, until?: string) => ({ at: day, until, label: day });

  it("belongs to the stretch that holds its day, also where they are not equally long", () => {
    const course = read([
      { from: "2026-01-05", to: "2026-01-11", part: 5, whole: 90 },
      { from: "2026-01-12", to: "2026-02-08", part: 9, whole: 200 },
      { from: "2026-02-09", to: "2026-02-15", part: 4, whole: 80 },
    ]);
    const { flags } = placesOf(
      [at("2026-01-11"), at("2026-01-12"), at("2026-02-08"), at("2026-02-15")],
      course,
    );
    expect(flags.map(({ index, markers }) => [index, markers.length])).toEqual([
      [0, 1],
      [1, 2],
      [2, 1],
    ]);
  });

  it("is left out before the first stretch and after the last", () => {
    const { flags } = placesOf([at("2026-01-18"), at("2026-12-21"), at("2026-01-19")], read(shop));
    expect(flags).toHaveLength(1);
    expect(flags[0]!.markers[0]!.label).toBe("2026-01-19");
  });

  it("keeps the day it happened, which a stretch of weeks is not", () => {
    const { flags } = placesOf([at("2026-02-03")], read(shop));
    expect(flags[0]!.markers[0]!.at).toBe("2026-02-03");
  });

  it("covers every stretch a span reaches", () => {
    const { spans } = placesOf([at("2026-02-20", "2026-04-20")], read(shop));
    expect(spans[0]).toMatchObject({ from: 1, to: 3, startsBefore: false, endsAfter: false });
    const [open] = placesOf([at("2025-12-01", "2027-02-01")], read(shop)).spans;
    expect(open).toMatchObject({ from: 0, to: 11, startsBefore: true, endsAfter: true });
  });
});

describe("the figures in the plot", () => {
  const height = 190;
  const place = ({ domain: [low, high] }: ReturnType<typeof read>) => {
    const up = (share: number) => (share - low) / (high - low);
    return up;
  };

  it("name the furthest of each run beyond chance, on its own side", () => {
    const course = read(shop);
    const figures = figuresOf(course.stretches, place(course), height);
    expect(figures.map(({ one, side }) => [one.index, side]).toSorted()).toEqual(
      [
        [1, "above"],
        [3, "above"],
        [5, "below"],
        [8, "below"],
      ].toSorted(),
    );
  });

  it("never lie on the ground of a neighbour, nor on one another", () => {
    for (const data of [shop, holes, weeks, months, tiny, busy]) {
      const course = read(data);
      const up = place(course);
      const figures = figuresOf(course.stretches, up, height);
      /** From where to where one reaches across a plot `width` px wide. */
      const box = ({ one, free }: (typeof figures)[number], width: number) => {
        const middle = one.x * width + asideOf(free, width);
        return [middle - FIGURE / 2, middle + FIGURE / 2] as const;
      };
      for (const width of [240, ...FIGURE_TIERS.slice(1), 1200]) {
        const shown = figures.filter(({ tier }) => FIGURE_TIERS[tier]! <= width);
        for (const [index, figure] of shown.entries()) {
          const { one, side } = figure;
          const [from, to] = box(figure, width);
          expect(from).toBeGreaterThanOrEqual(-0.01);
          expect(to).toBeLessThanOrEqual(width + 0.01);
          // Its mark is over or under it.
          expect(one.x * width).toBeGreaterThanOrEqual(from - 0.01);
          expect(one.x * width).toBeLessThanOrEqual(to + 0.01);
          for (const other of course.stretches) {
            const at = other.x * width;
            if (!other.room || at < from + 0.01 || at > to - 0.01) continue;
            const way = side === "above" ? 1 : -1;
            const edge = way * up(side === "above" ? other.room.high : other.room.low);
            expect(edge * height).toBeLessThanOrEqual(way * up(one.share!) * height + OUT + 0.01);
          }
          for (const other of shown.slice(index + 1)) {
            const level = Math.abs(up(one.share!) - up(other.one.share!)) * height;
            if (other.side !== side || level > 20) continue;
            const [a, b] = box(other, width);
            expect(b <= from + 0.01 || a >= to - 0.01).toBe(true);
          }
        }
      }
    }
  });

  it("stand aside where the ground comes up on one side of their mark", () => {
    const course = read(holes, { incomplete: true });
    const { free, tier } = figuresOf(course.stretches, place(course), height).find(
      ({ one }) => one.index === 10,
    )!;
    expect(FIGURE_TIERS[tier]).toBeLessThanOrEqual(640);
    expect(asideOf(free, Math.max(240, FIGURE_TIERS[tier]!))).toBeLessThan(0);
    expect(asideOf(free, 2000)).toBe(0);
  });
});

describe("the first days under a rate", () => {
  const at = (levels: readonly number[], width: number) =>
    levels.flatMap((level, index) => (level <= width ? [index] : []));

  it("stand at an even step where nothing happened", () => {
    expect(at(dateLevels(12), 0)).toEqual([0, 4, 8]);
    expect(at(dateLevels(12), 2)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(at(dateLevels(12), 3)).toHaveLength(12);
    expect(dateLevels(4)).toEqual([0, 0, 0, 0]);
    expect(dateLevels(0)).toEqual([]);
  });

  it("name the stretches something happened in first, and never stand closer for it", () => {
    const levels = dateLevels(12, [0, 1, 2, 5, 8, 11]);
    expect(at(levels, 0)).toEqual([0, 5, 11]);
    expect(at(levels, 1)).toEqual([0, 5, 8, 11]);
    expect(at(levels, 2)).toEqual([0, 2, 5, 8, 11]);
  });
});
