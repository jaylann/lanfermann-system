import { describe, expect, it } from "vitest";

import { dateLevels, daysUnder, periodOf } from "./rate-days";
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
