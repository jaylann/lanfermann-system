import { describe, expect, it } from "vitest";

import { tabular, textWidth } from "@/internal/text-width";

import { dateLevels, daysUnder, periodOf, type RateDay } from "./rate-days";
import { courseOf } from "./rate-reading";
import { months, shop } from "./story-data";

const under = (from: readonly string[]) =>
  daysUnder(
    courseOf(
      from.map((day) => ({ from: day, part: 9, whole: 200 })),
      { zone: "Europe/Berlin" },
    ),
    [],
    "de-DE",
  ).map(({ text }) => text);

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

  it("are days, or the unit where that says it", () => {
    const zone = "Europe/Berlin";
    const texts = (data: typeof shop) =>
      daysUnder(courseOf(data, { zone }), [], "de-DE").map(({ text }) => text);
    expect(texts(shop).slice(0, 2)).toEqual(["19. Jan.", "16. Feb."]);
    expect(texts(months).slice(0, 2)).toEqual(["Apr", "Mai"]);
    expect(under(["2026-05-12", "2026-06-01", "2026-07-01"])).toEqual(["12. Mai", "Jun", "Jul"]);
    expect(under(["2026-11-12", "2026-12-12", "2027-01-12"])).toEqual([
      "12. Nov.",
      "12. Dez.",
      "12. Jan. 27",
    ]);
  });

  it("name the day where the hours of another one begin", () => {
    const hours = Array.from({ length: 7 }, (_, index) =>
      new Date(Date.UTC(2026, 10, 12, 5 + index * 6)).toISOString(),
    );
    expect(under(hours)).toEqual([
      "06:00",
      "12:00",
      "18:00",
      "13. Nov.",
      "06:00",
      "12:00",
      "18:00",
    ]);
  });
});

describe("the room between the first days", () => {
  const DAY = 86_400_000;
  /** Stretches of so many days each, one after the other. */
  const spans = (start: string, lengths: readonly number[]) => {
    let from = Date.parse(`${start}T00:00Z`);
    return lengths.map((days) => {
      const [day, end] = [from, from + days * DAY];
      from = end;
      const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
      return { from: iso(day), to: iso(end - DAY), part: 9, whole: 200 };
    });
  };
  /** So many stretches of so many days each, the last of them (or the first) cut short. */
  const lasting = (start: string, count: number, days: number, short?: "first" | "last") => {
    const cut = short === "first" ? 0 : short === "last" ? count - 1 : -1;
    const lengths = Array.from({ length: count }, (_, index) =>
      index === cut ? Math.ceil(days / 6) : days,
    );
    return spans(start, lengths);
  };
  const datesOf = (data: Parameters<typeof courseOf>[0], locale = "de-DE", first: number[] = []) =>
    daysUnder(courseOf(data, { zone: "Europe/Berlin" }), first, locale);
  const shown = (days: readonly RateDay[], width: number) =>
    days.filter(({ from }) => from * 16 <= width);
  /** The least room between two of these days in a plot of this width, drawn as `RateDates` does. */
  const room = (days: readonly Omit<RateDay, "from">[], width: number) => {
    let [end, least] = [-Infinity, Infinity];
    for (const { x, text } of days) {
      const wide = textWidth(tabular(text), 12);
      const from = Math.max(0, Math.min(width - wide, x * width - wide / 2));
      least = Math.min(least, from - end);
      end = from + wide;
    }
    return least;
  };

  const courses = [2, 3, 4, 5, 6, 8, 9, 10, 12, 14].flatMap((count) =>
    [1, 7, 14, 28, 45].flatMap((days) =>
      [undefined, "first", "last"].flatMap((short) =>
        ["2026-01-19", "2026-08-03", "2026-10-12"].map((start) => ({
          name: `${count} times ${days} from ${start}, ${short} short`,
          data: lasting(start, count, days, short as "first" | "last" | undefined),
          count,
        })),
      ),
    ),
  );

  it("is 6px at any width, and never leaves a single one", () => {
    const wrong: string[] = [];
    for (const { name, data, count } of courses)
      for (const locale of ["de-DE", "en", "fr"])
        for (const first of [[], [count - 1], [0, 1, count - 2]]) {
          const days = datesOf(data, locale, first);
          for (let width = 220; width <= 1300; width += 12) {
            const some = shown(days, width);
            if (room(some, width) < 6) wrong.push(`${name}, ${locale} at ${width}: too near`);
            if (some.length < Math.min(count, 2)) wrong.push(`${name}, ${locale} at ${width}: one`);
          }
        }
    expect(wrong).toEqual([]);
  });

  it("is there between stretches of any length, with two days at the least and each new year", () => {
    const wrong: string[] = [];
    // Lengths of 1 to 80 days that follow no order, the same at every run.
    let seed = 7;
    const next = (most: number) => (seed = (seed * 48271) % 2147483647) % most;
    for (let course = 0; course < 600; course++) {
      const lengths = Array.from({ length: 2 + next(13) }, () => 1 + next(course % 2 ? 80 : 30));
      const start = new Date(Date.UTC(2026, next(12), 1 + next(28))).toISOString().slice(0, 10);
      const first = [...lengths.keys()].filter(() => next(4) === 0);
      const data = spans(start, lengths);
      const days = datesOf(data, "de-DE", first);
      const turns = data.filter(
        ({ from }, index) => index > 0 && from.slice(0, 4) !== data[index - 1]!.from.slice(0, 4),
      );
      const name = `${lengths.join(" ")} from ${start}, ${first.join(" ")} first`;
      for (const width of [220, 260, 304, 352, 416, 480, 576, 640, 768, 1024, 1290]) {
        const some = shown(days, width);
        if (room(some, width) < 6) wrong.push(`${name} at ${width}: too near`);
        if (some.length < 2) wrong.push(`${name} at ${width}: one`);
        // A second one in the same plot can be too near to the first.
        if (turns.length === 1 && !some.some(({ text }) => /27$/.test(text)))
          wrong.push(`${name} at ${width}: no year`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("goes to what happened and to a new year before the days beside them", () => {
    const texts = (data: ReturnType<typeof spans>, first: number[], width: number) =>
      shown(datesOf(data, "de-DE", first), width).map(({ text }) => text);
    const begun = spans("2026-01-19", [14, 14, 2]);
    expect(texts(begun, [2], 220)).toEqual(["19. Jan.", "16. Feb."]);
    const quarters = spans("2026-01-19", [90, 90, 90, 90, 90, 45]);
    expect(texts(quarters, [5], 352)).toEqual([
      "19. Jan.",
      "19. Apr.",
      "18. Juli",
      "16. Okt.",
      "14. Jan. 27",
    ]);
  });

  it("changes nothing where the days had it", () => {
    const wrong: string[] = [];
    // A new year is named first of all, which moves the others' levels.
    for (const { name, data, count } of courses.filter(({ data }) => data.at(-1)!.from < "2027"))
      for (const first of [[], [count - 1]]) {
        const levels = dateLevels(count, first);
        const days = datesOf(data, "de-DE", first);
        const { stretches } = courseOf(data, { zone: "Europe/Berlin" });
        for (const [level, width] of [220, 304, 352, 576].entries()) {
          const wanted = stretches.filter(({ index }) => levels[index]! <= level);
          const all = days.filter((day) => wanted.some(({ x }) => x === day.x));
          // One that is missing here has no room at the widest plot either.
          if (all.length < Math.max(2, wanted.length) || room(all, width) < 6) continue;
          const texts = (some: readonly RateDay[]) => some.map(({ text }) => text).join(", ");
          if (texts(shown(days, width)) !== texts(all)) wrong.push(`${name} at ${width}`);
        }
      }
    expect(wrong).toEqual([]);
  });

  it("is made by every second day until there is room for all, and not by leaving out one here and there", () => {
    const every = datesOf(shop);
    expect(shown(every, 580).map(({ text }) => text)).toEqual([
      "19. Jan.",
      "16. März",
      "11. Mai",
      "6. Juli",
      "31. Aug.",
      "26. Okt.",
    ]);
    expect(shown(every, 640)).toHaveLength(12);
    expect(shown(datesOf(shop, "en"), 580)).toHaveLength(12);
  });

  it("is made by the neighbour of a stretch that has only begun", () => {
    const days = datesOf(lasting("2026-01-19", 9, 28, "last"), "de-DE", [8]);
    const texts = shown(days, 640).map(({ text }) => text);
    expect(texts).toHaveLength(8);
    expect(texts.slice(-2)).toEqual(["6. Juli", "31. Aug."]);
    expect(shown(days, 1000)).toHaveLength(9);
  });
});

describe("a stretch as its days", () => {
  it("is written to where it ends, and by its unit where that says it", () => {
    const zone = "Europe/Berlin";
    const written = (data: typeof shop) => {
      const { stretches, clock } = courseOf(data, { zone });
      return periodOf(stretches[0]!, clock, { locale: "de-DE", withYear: false });
    };
    const counts = { part: 9, whole: 200 };
    expect(written(shop)).toBe("19. Jan. – 15. Feb.");
    expect(written(months)).toBe("April 2026");
    expect(
      written([
        { from: "2026-01-01", ...counts },
        { from: "2026-04-01", ...counts },
      ]),
    ).toBe("1. Jan. – 31. März");
    expect(
      written([
        { from: "2026-11-12T08:00", to: "2026-11-12T11:00", ...counts },
        { from: "2026-11-12T12:00", to: "2026-11-12T15:00", ...counts },
      ]),
    ).toMatch(/^12\. Nov\., 08:00\s?–\s?12:00/);
  });
});
