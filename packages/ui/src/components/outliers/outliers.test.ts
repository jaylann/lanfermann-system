import { describe, expect, it } from "vitest";

import {
  drawnChance,
  foldOf,
  isJudged,
  isOutside,
  type OutlierPart,
  ranked,
  rateDigits,
  unstopped,
} from "./outliers";

const part = (name: string, more: Partial<OutlierPart> = {}): OutlierPart => ({
  name,
  of: 100,
  rate: 0.5,
  others: 0.5,
  chance: [0.4, 0.6],
  ...more,
});
const stands = (...parts: OutlierPart[]) => ranked(parts).map(({ stand }) => stand);

describe("how a part stands to the others", () => {
  it("differs only past what chance allows", () => {
    expect(stands(part("a", { rate: 0.61 }))).toEqual(["more"]);
    expect(stands(part("a", { rate: 0.39 }))).toEqual(["less"]);
    expect(stands(part("a", { rate: 0.6 }))).toEqual(["within"]);
    expect(stands(part("a", { rate: 0.4 }))).toEqual(["within"]);
  });

  it("is what the caller says it is, on the side its rate is on", () => {
    expect(stands(part("a", { rate: 0.6, unusual: true }))).toEqual(["more"]);
    expect(stands(part("a", { rate: 0.4, unusual: true }))).toEqual(["less"]);
    expect(stands(part("a", { rate: 0.61, unusual: false }))).toEqual(["within"]);
    // One that is just like the others is on no side, and one without a range can't be judged.
    expect(stands(part("a", { unusual: true }))).toEqual(["within"]);
    expect(stands(part("a", { rate: 0.7, chance: null, unusual: true }))).toEqual(["few"]);
    expect(stands(part("a", { rate: null, unusual: true }))).toEqual(["unknown"]);
  });

  it("draws a range that agrees with what the caller says", () => {
    const range = (more: Partial<OutlierPart>) =>
      drawnChance(ranked([part("a", more)]).find(isJudged)!).map((value) =>
        Number(value.toFixed(6)),
      );
    expect(range({ rate: 0.6, unusual: true })).toEqual([-0.1, 0.1]);
    expect(range({ rate: 0.58, unusual: true })).toEqual([-0.1, 0.08]);
    expect(range({ rate: 0.42, unusual: true })).toEqual([-0.08, 0.1]);
    expect(range({ rate: 0.65, unusual: false })).toEqual([-0.1, 0.15]);
    expect(range({ rate: 0.55, unusual: false })).toEqual([-0.1, 0.1]);
    // A range beside the others' rate is still one, not turned inside out.
    expect(range({ rate: 0.51, chance: [0.52, 0.6], unusual: true })).toEqual([0.01, 0.01]);
    expect(ranked([part("a", { rate: 0.6, unusual: true })])[0]!.worth).toBeCloseTo(10);
    expect(ranked([part("a", { rate: 0.65, unusual: false })])[0]!.worth).toBeNull();
  });

  it("keeps nought, too few and not known apart", () => {
    expect(stands(part("a", { rate: 0 }))).toEqual(["less"]);
    expect(stands(part("a", { rate: 0, chance: null }))).toEqual(["few"]);
    expect(stands(part("a", { rate: null }))).toEqual(["unknown"]);
    expect(stands(part("a", { rate: Number.NaN }))).toEqual(["unknown"]);
    expect(stands(part("a", { others: null }))).toEqual(["few"]);
    expect(stands(part("a", { of: 0 }))).toEqual(["few"]);
  });

  it("is worth the distance times the size, or what the caller says", () => {
    const worth = (more: Partial<OutlierPart>) =>
      ranked([part("a", { rate: 0.7, ...more })])[0]!.worth;
    expect(worth({})).toBeCloseTo(20);
    expect(worth({ worth: 412.5 })).toBe(412.5);
    expect(worth({ worth: null })).toBeNull();
  });

  it("is worth nothing where it may be chance", () => {
    expect(ranked([part("a", { rate: 0.55, worth: 90 })])[0]!.worth).toBeNull();
  });
});

describe("a range that stops at nought or at all", () => {
  const range = (others: number, low: number, high: number, rate = others): OutlierPart => ({
    name: `${others} ${low} ${high}`,
    of: 90,
    rate,
    others,
    chance: [low, high],
  });
  const arms = (data: readonly OutlierPart[]) =>
    unstopped(ranked(data)).map(({ low, high }) =>
      [low, high].map((one) => Number(one?.toFixed(6))),
    );

  it("goes on as far as on its other side, and the others stay", () => {
    expect(arms([range(0.02, 0, 0.05), range(0.1, 0.06, 0.15), range(0.97, 0.9, 1)])).toEqual([
      [-0.03, 0.03],
      [-0.04, 0.05],
      [-0.07, 0.07],
    ]);
    // Both ways as far as the widest that has an end of its own.
    expect(arms([range(0.4, 0, 1), range(0.4, 0.3, 0.6)])).toEqual([
      [-0.2, 0.2],
      [-0.1, 0.2],
    ]);
  });

  it("is an end like any other where a rate may go past it", () => {
    // Orders per visit may be over one, a margin under nought.
    expect(arms([range(0.9, 0.7, 1), range(1.2, 1.1, 1.4)])[0]).toEqual([-0.2, 0.1]);
    expect(arms([range(0.05, 0, 0.09), range(-0.1, -0.2, 0.1)])[0]).toEqual([-0.05, 0.04]);
  });
});

describe("the order they are read in", () => {
  it("goes by worth, then by size, and the unknown come last", () => {
    const names = ranked([
      part("unknown", { rate: null, of: 900 }),
      part("few", { chance: null }),
      part("small within", { of: 50 }),
      part("large within", { of: 500 }),
      part("a little", { rate: 0.62 }),
      part("the most, down", { rate: 0.1 }),
    ]).map(({ key }) => key);
    expect(names).toEqual([
      "the most, down",
      "a little",
      "large within",
      "small within",
      "few",
      "unknown",
    ]);
  });

  it("leaves equal ones in the caller's order", () => {
    expect(ranked([part("b"), part("a"), part("c")]).map(({ key }) => key)).toEqual([
      "b",
      "a",
      "c",
    ]);
  });

  it("does not turn the caller's list round", () => {
    const data = [part("b"), part("a", { rate: 0.9 })];
    ranked(data);
    expect(data[0]!.name).toBe("b");
  });
});

describe("the fold", () => {
  const outside = Array.from({ length: 3 }, (_, i) => part(`o${i}`, { rate: 0.9 }));
  const within = Array.from({ length: 20 }, (_, i) => part(`w${i}`));
  const few = [part("f", { chance: null }), part("u", { rate: null })];
  const rows = ranked([...outside, ...within, ...few]);

  it("shows every row once, whatever is folded", () => {
    for (const least of [0, 1, 3, 5, 24, 25, 90]) {
      const { shown, folded, hidden } = foldOf(rows, least);
      const all = [...shown, ...folded].flatMap((section) => section.rows);
      expect(all).toEqual(rows);
      expect(folded.flatMap((section) => section.rows)).toHaveLength(hidden);
    }
  });

  it("never folds one away that differs", () => {
    expect(
      foldOf(rows, 0)
        .folded.flatMap((section) => section.rows)
        .some(isOutside),
    ).toBe(false);
    expect(foldOf(rows, 0).hidden).toBe(22);
  });

  it("names a kind once, also where the fold runs through it", () => {
    const heads = (least: number) => {
      const { shown, folded } = foldOf(rows, least);
      return [...shown, ...folded].filter(({ head }) => head).map(({ kind }) => kind);
    };
    expect(heads(0)).toEqual(["within", "unjudged"]);
    expect(heads(5)).toEqual(["within", "unjudged"]);
  });

  it("leaves those within chance to the sentence over them where nothing differs", () => {
    const { shown, folded } = foldOf(ranked([...within, ...few]), 5);
    expect([...shown, ...folded].map(({ kind, head }) => [kind, head])).toEqual([
      ["within", false],
      ["within", false],
      ["unjudged", true],
    ]);
  });

  it("does not fold a single row away", () => {
    expect(foldOf(ranked([...outside, part("w")]), 3).hidden).toBe(0);
    expect(foldOf([], 5)).toEqual({ shown: [], folded: [], hidden: 0 });
  });
});

describe("rateDigits", () => {
  it("writes tiny rates with more decimals", () => {
    const digits = (rate: number) => rateDigits(ranked([part("a", { rate, others: rate })]));
    expect([0.46, 0.02, 0.004, 0.0004].map(digits)).toEqual([1, 1, 2, 3]);
    expect(rateDigits([])).toBe(1);
    expect(digits(0)).toBe(1);
  });
});

it("draws only what can be judged", () => {
  const drawn = ranked([part("a"), part("b", { rate: 0.9 }), part("c", { rate: null })]).filter(
    isJudged,
  );
  expect(drawn.map(({ key }) => key)).toEqual(["b", "a"]);
});
