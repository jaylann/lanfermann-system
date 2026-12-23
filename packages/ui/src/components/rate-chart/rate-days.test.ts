import { describe, expect, it } from "vitest";

import { dateLevels, daysUnder } from "./rate-days";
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
});
