import { describe, expect, it } from "vitest";

import type { ChartIncomplete } from "@/internal/chart/incomplete";

import {
  countingFrom,
  courseOf,
  isLevel,
  MANY,
  openFrom,
  placesOf,
  type RateStretch,
  reaching,
  runsOf,
  says,
} from "./rate-reading";
import { busy, holes, months, repairs, shop, weeks } from "./story-data";

const zone = "Europe/Berlin";
const read = (data: readonly RateStretch[], more = {}) => courseOf(data, { zone, ...more });
/** With what is still being counted of it, as the chart reads it. */
const counting = (data: readonly RateStretch[], incomplete: ChartIncomplete) => {
  const course = read(data);
  return countingFrom(course, openFrom(course, incomplete));
};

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

  it("takes a usual that was counted as well, with a wider ground", () => {
    const usual = { part: 146, whole: 1860 };
    const [exact, counted] = [read(shop, { usual: 146 / 1860 }), read(shop, { usual })];
    expect(counted.usual).toBe(exact.usual);
    counted.stretches.forEach(({ room }, index) => {
      const { low, high } = exact.stretches[index]!.room!;
      expect(room!.low).toBeLessThan(low);
      expect(room!.high).toBeGreaterThan(high);
    });
    const clear = ({ stretches }: typeof exact) =>
      stretches.flatMap(({ index, verdict }) => (verdict === "within" ? [] : [index]));
    // 73 of 1.180 lay a hair past chance beside an exact usual: beside a counted one it is chance.
    expect(clear(exact)).toEqual([1, 3, 5, 8]);
    expect(clear(counted)).toEqual([1, 3, 5]);
    // Few that were counted before say little, and none nothing.
    expect(clear(read(shop, { usual: { part: 1, whole: 12 } }))).toEqual(shop.map((_, at) => at));
    expect(read(shop, { usual: { part: 1, whole: 12 } }).stretches[0]!.verdict).toBe("few");
    for (const none of [
      { part: 0, whole: 0 },
      { part: Number.NaN, whole: 8 },
    ])
      expect(read(shop, { usual: none }).usual).toBe(read(shop).usual);
  });

  it("widens the ground for a usual on about so many as so many counts would", () => {
    const on = (about: number, rate = 0.08) => read(shop, { usual: { rate, about } });
    const drawn = ({ usual, stretches, domain }: ReturnType<typeof read>) => ({
      ...{ usual, domain },
      stretches: stretches.map(({ room, verdict }) => ({ room, verdict })),
    });
    // Where the estimate happens to come to whole cases it is the same as these, down to too few.
    for (const [part, whole] of [
      [160, 2000],
      [40, 500],
      [8, 100],
      [2, 25],
    ] as const)
      expect(drawn(on(whole, part / whole))).toEqual(drawn(read(shop, { usual: { part, whole } })));
    // The fewer there are the wider, and on a sea of them it is as good as exact.
    const width = (course: ReturnType<typeof read>, at = 0) => {
      const { low, high } = course.stretches[at]!.room!;
      return high - low;
    };
    expect(width(on(300))).toBeGreaterThan(width(on(1200)));
    expect(width(on(1200))).toBeGreaterThan(width(read(shop, { usual: 0.08 })));
    expect(width(on(1e12))).toBeCloseTo(width(read(shop, { usual: 0.08 })), 6);
    expect(on(1200).usual).toBe(0.08);
  });

  it("takes an estimate for no usual where it rests on nobody or is no share", () => {
    const own = read(shop).usual;
    for (const usual of [
      { rate: 0.08, about: 0 },
      { rate: 0.08, about: 0.3 },
      { rate: 0.08, about: Number.NaN },
      { rate: 0.08, about: -40 },
      { rate: 1.2, about: 400 },
      { rate: Number.NaN, about: 400 },
    ])
      expect(read(shop, { usual }).usual).toBe(own);
    expect(read(repairs, { share: false, usual: { rate: 1.2, about: 400 } }).usual).toBe(1.2);
  });

  it("takes counts that are no share, over 100 % as well", () => {
    const { usual, share, stretches, domain } = read(repairs, { share: false });
    expect(share).toBe(false);
    expect(usual).toBeGreaterThan(1);
    expect(domain[1]).toBeGreaterThan(1.5);
    expect(stretches.map(({ verdict }) => verdict)).toEqual([
      ...["within", "within", "within", "within", "above", "above"],
      ...["within", "within", "below", "below"],
    ]);
    // Below 100 % as well: the same counts have more room than a share has.
    const [asShare, asCounts] = [read(busy), read(busy, { share: false })];
    asCounts.stretches.forEach(({ room }, index) => {
      expect(room!.high - room!.low).toBeGreaterThan(
        asShare.stretches[index]!.room!.high - asShare.stretches[index]!.room!.low,
      );
    });
    // The usual may be over it, too, by itself or counted.
    expect(read(repairs, { share: false, usual: 1.5 }).usual).toBe(1.5);
    expect(read(shop, { usual: 1.5 }).usual).toBe(read(shop).usual);
    const counted = { usual: { part: 9, whole: 8 } };
    expect(read(repairs, { share: false, ...counted }).usual).toBe(1.125);
    expect(read(shop, counted).usual).toBe(read(shop).usual);
  });

  it("draws no wider room for too few than it would of its own", () => {
    const three = { from: "2026-12-21", part: 0, whole: 3, unusual: true };
    const { stretches, domain } = read([...shop, three]);
    expect(stretches.at(-1)).toMatchObject({ verdict: "below", share: 0 });
    // Of three visits chance would allow half of them, and the others would lie flat under that.
    expect(domain[1]).toBeLessThan(0.2);
  });

  it("leaves the others as they are where one stretch has more than its whole", () => {
    // One order more than visits in a last week that has just begun turns nothing round.
    const verdicts = read(shop).stretches.map(({ verdict }) => verdict);
    const later = read([...shop, { from: "2026-12-21", part: 2, whole: 1 }]);
    expect(later.share).toBe(true);
    expect(later.stretches.map(({ verdict }) => verdict)).toEqual([...verdicts, "few"]);
  });

  it("takes the caller's verdict, and lets the ground give way to it", () => {
    const told = (index: number, unusual: boolean, data = shop) =>
      read(data.map((one, at) => (at === index ? { ...one, unusual } : one)));
    const own = read(shop);
    // The third is 9.8 %, within chance; the second 13.2 %, beyond it.
    const [raised, calmed] = [told(2, true).stretches[2]!, told(1, false).stretches[1]!];
    expect([own.stretches[2]!.verdict, raised.verdict]).toEqual(["within", "above"]);
    expect(raised.room).toEqual({ low: own.stretches[2]!.room!.low, high: raised.share });
    expect([own.stretches[1]!.verdict, calmed.verdict]).toEqual(["above", "within"]);
    expect(calmed.room).toEqual({ low: own.stretches[1]!.room!.low, high: calmed.share });
    expect(told(11, true).stretches[11]).toMatchObject({ verdict: "below" });
    expect(told(11, true).stretches[11]!.room!.low).toBe(own.stretches[11]!.share);
    // One that agrees changes nothing, nor does it for any other.
    expect(told(1, true)).toMatchObject({
      domain: own.domain,
      stretches: own.stretches.map(({ room, verdict }) => ({ room, verdict })),
    });
    // Too few stay too few, unless the page says that it is unusual; and nobody knows the unknown.
    expect(told(4, false, holes).stretches[4]).toMatchObject({ verdict: "few", room: null });
    expect(told(4, true, holes).stretches[4]!.verdict).toBe("above");
    expect(told(1, true, holes).stretches[1]!.verdict).toBe("unknown");
  });

  it("has no usual with one stretch, unless it is named", () => {
    expect(read(shop.slice(0, 1)).usual).toBeNull();
    expect(read([...shop.slice(0, 1), holes[1]!]).usual).toBeNull();
    const none = { from: "2026-02-16", to: "2026-03-15", part: 0, whole: 0 };
    expect(read([...shop.slice(0, 1), none]).usual).toBeNull();
    expect(read([]).usual).toBeNull();
    const [one] = read(shop.slice(0, 1), { usual: 0.05 }).stretches;
    expect([one!.left, one!.right, one!.verdict]).toEqual([0, 1, "above"]);
  });

  it("keeps nought, not known, too few and still being counted apart", () => {
    const { stretches } = counting(holes, true);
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

describe("a level beside the usual", () => {
  it("widens the scale only where it lies past it", () => {
    const course = read(shop);
    const [low, high] = course.domain;
    expect(reaching(course, 0.1)).toBe(course);
    expect(reaching(course, undefined)).toBe(course);
    expect(reaching(course, 0.2).domain).toEqual([low, 0.2]);
    expect(reaching(course, 0).domain).toEqual([0, high]);
    expect(reaching(course, 0.2).stretches).toBe(course.stretches);
  });

  it("is a rate as the course's own are", () => {
    const [share, counts] = [read(shop), read(repairs, { share: false })];
    expect([0, 0.3, 1].every((value) => isLevel(value, share))).toBe(true);
    // 9 is meant as percent: it would draw the course flat.
    expect([9, -0.1, Number.NaN, Infinity, undefined].some((one) => isLevel(one, share))).toBe(
      false,
    );
    expect(isLevel(1.4, counts)).toBe(true);
    expect(isLevel(Infinity, counts)).toBe(false);
  });
});

describe("what is still being counted", () => {
  const open = (data: readonly RateStretch[], incomplete: ChartIncomplete) =>
    counting(data, incomplete).stretches.flatMap((one) => (one.open ? [one.index] : []));
  const span = (from: string, to?: string) => ({ from, to, part: 9, whole: 200 });

  it("is the last one, the last few, or none", () => {
    expect(open(shop, true)).toEqual([11]);
    expect(open(shop, { last: 2 })).toEqual([10, 11]);
    expect(open(shop, false)).toEqual([]);
    expect(open(shop, { from: "2027-06-01" })).toEqual([]);
  });

  it("begins with the stretch a moment lies in, by where that really ends", () => {
    // April names no last day: it ends where May begins.
    const quarter = [
      span("2026-01-01", "2026-03-31"),
      span("2026-04-01"),
      span("2026-05-01", "2026-05-31"),
    ];
    expect(open(quarter, { from: "2026-05-15" })).toEqual([2]);
    const longer = [
      span("2026-01-01", "2026-01-07"),
      span("2026-01-08", "2026-01-14"),
      span("2026-01-15", "2026-02-28"),
    ];
    expect(open(longer, { from: "2026-02-20" })).toEqual([2]);
    // Counted from the 12th on, March runs to the 11th of April.
    const twelfths = [span("2026-02-12"), span("2026-03-12")];
    expect(open(twelfths, { from: "2026-04-05" })).toEqual([1]);
  });

  it("begins after a hole with the next one", () => {
    const course = [span("2026-01-05", "2026-01-11"), span("2026-01-26", "2026-02-01")];
    expect(open(course, { from: "2026-01-15" })).toEqual([1]);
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

  it("ends a year from April on with March, also around a leap day", () => {
    const { stretches } = read(
      ["2026-04-01", "2027-04-01", "2028-04-01"].map((from) => ({ from, part: 5, whole: 90 })),
    );
    expect(stretches.map(({ end }) => new Date(end).toISOString().slice(0, 10))).toEqual([
      "2027-04-01",
      "2028-04-01",
      "2029-04-01",
    ]);
  });

  it("knows its last day wherever it is not one whole unit", () => {
    const last = (from: readonly string[], more: Partial<RateStretch> = {}) =>
      read(
        from.map((day, index) => ({ from: day, part: 5, whole: 90, ...(index === 2 && more) })),
      ).stretches.map((one) => one.last && new Date(one.last).toISOString().slice(0, 10));
    expect(last(["2026-04-01", "2026-05-01", "2026-06-01"])).toEqual([null, null, null]);
    expect(last(["2026-04-01", "2026-05-01", "2026-06-01"], { to: "2026-06-18" })).toEqual([
      "2026-04-30",
      "2026-05-31",
      "2026-06-18",
    ]);
    expect(last(["2026-01-01", "2026-04-01", "2026-07-01"])).toEqual([
      "2026-03-31",
      "2026-06-30",
      "2026-09-30",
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

  it("belongs to its own of two that begin in one month", () => {
    const from = ["2026-05-01", "2026-05-12", "2026-06-01", "2026-07-01", "2026-08-01"];
    const course = read(from.map((day) => ({ from: day, part: 9, whole: 200 })));
    const { flags } = placesOf([at("2026-05-03"), at("2026-05-12"), at("2026-06-30")], course);
    expect(flags.map(({ index }) => index)).toEqual([0, 1, 2]);
  });

  it("belongs to the nearer of two where it lies in a hole between them", () => {
    const course = read([
      { from: "2026-01-01", to: "2026-03-31", part: 5, whole: 90 },
      { from: "2026-04-11", to: "2026-04-17", part: 9, whole: 200 },
      { from: "2026-04-18", to: "2026-04-24", part: 4, whole: 80 },
    ]);
    const { flags } = placesOf([at("2026-04-02"), at("2026-04-09")], course);
    expect(flags.map(({ index, markers }) => [index, markers[0]!.label])).toEqual([
      [0, "2026-04-02"],
      [1, "2026-04-09"],
    ]);
    expect(placesOf([at("kein Tag")], course).flags).toEqual([]);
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
