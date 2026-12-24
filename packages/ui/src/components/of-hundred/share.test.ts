import { describe, expect, it } from "vitest";

import { apportion, countOf, hasPicture, type MarkKind, shareOf } from "./share";

const sum = (counts: readonly number[]) => counts.reduce((all, count) => all + count, 0);

/** The marks of one kind, 0 where there are none. */
const marks = (share: ReturnType<typeof shareOf>, kind: MarkKind) =>
  share.runs.find((run) => run.kind === kind)?.count ?? 0;

const drawn = ({ runs }: ReturnType<typeof shareOf>) => (hasPicture(runs) ? countOf(runs) : 0);

describe("apportion", () => {
  it("adds up to the total, whatever the amounts", () => {
    for (let a = 0; a <= 40; a += 1) {
      for (let b = 0; b <= 40; b += 3) {
        const c = 97 - a - b;
        const counts = apportion([a, b, c], 100);
        expect(sum(counts)).toBe(100);
        // None is further than one from its exact share, but for the one that gave way.
        expect(Math.abs((counts[1] ?? 0) - (b / 97) * 100)).toBeLessThan(1.01);
      }
    }
  });

  it("gives the marks left over to the largest remainders", () => {
    // 33.3 each, and 47.4, 31.6, 21.1.
    expect(apportion([1, 1, 1], 100)).toEqual([34, 33, 33]);
    expect(apportion([9, 6, 4], 100)).toEqual([47, 32, 21]);
  });

  it("gives one to what there is any of, from the largest, and none to what there is none of", () => {
    expect(apportion([4000, 1], 100)).toEqual([99, 1]);
    expect(apportion([1, 9000, 1], 100)).toEqual([1, 98, 1]);
    expect(apportion([0, 12], 100)).toEqual([0, 100]);
    expect(apportion([0, 0], 100)).toEqual([0, 0]);
  });
});

describe("shareOf", () => {
  it("gives each of up to a hundred things its mark, and says the real figures", () => {
    for (const [value, of] of [
      [5, 9],
      [1, 100],
      [99, 100],
      [43, 57],
    ] as const) {
      const share = shareOf({ value, of });
      expect(share).toMatchObject({ figure: value, whole: of, rate: false, rare: false });
      expect(marks(share, "lit")).toBe(value);
      expect(marks(share, "rest")).toBe(of - value);
    }
  });

  it("draws more than a hundred as a hundred, and the parts add up to the figure", () => {
    for (let value = 12; value < 1177; value += 7) {
      const parts = [Math.floor(value / 3), value - Math.floor(value / 3)] as const;
      const open = Math.min(1177 - value, 90);
      const share = shareOf({ value, of: 1177, parts, open });
      expect(drawn(share)).toBe(100);
      expect(share).toMatchObject({ whole: 100, rate: true });
      expect(marks(share, "lit") + marks(share, "later")).toBe(share.figure);
    }
  });

  it("is never full while one is missing, and never empty while one is there", () => {
    expect(shareOf({ value: 899, of: 900 }).figure).toBe(99);
    expect(marks(shareOf({ value: 899, of: 900 }), "rest")).toBe(1);
    expect(marks(shareOf({ value: 300, of: 900, open: 1 }), "open")).toBe(1);
  });

  it("tells less than one of a hundred as one in so many, in two digits", () => {
    expect(shareOf({ value: 7, of: 3350 })).toMatchObject({
      figure: 1,
      whole: 480,
      rate: true,
      rare: true,
    });
    // One mark for the one, and as many as the sentence is out of.
    expect(drawn(shareOf({ value: 7, of: 3350 }))).toBe(480);
    expect(marks(shareOf({ value: 7, of: 3350 }), "lit")).toBe(1);
    // Exactly one of a hundred is still one of a hundred.
    expect(shareOf({ value: 9, of: 900 })).toMatchObject({ figure: 1, whole: 100, rare: false });
  });

  it("says a single one of many as it is, with nothing scaled", () => {
    const share = shareOf({ value: 1, of: 315 });
    expect(share).toMatchObject({ figure: 1, whole: 315, rate: false, rare: true });
    expect(drawn(share)).toBe(315);
  });

  it("draws nothing past a thousand marks", () => {
    expect(drawn(shareOf({ value: 1, of: 1000 }))).toBe(1000);
    expect(shareOf({ value: 3, of: 20_000 }).whole).toBe(6700);
    expect(drawn(shareOf({ value: 3, of: 20_000 }))).toBe(0);
    expect(shareOf({ value: 0, of: 1400 })).toMatchObject({ figure: 0, whole: 1400 });
    expect(drawn(shareOf({ value: 0, of: 1400 }))).toBe(0);
  });

  it("counts what all of too many to draw are made of", () => {
    const share = shareOf({ value: 1400, of: 1400, parts: [900, 500] });
    expect(share).toMatchObject({ divided: true });
    expect([marks(share, "lit"), marks(share, "later"), drawn(share)]).toEqual([900, 500, 0]);
  });

  it("gives each of a value above its whole a mark, and the parts of it theirs", () => {
    for (const [value, of] of [
      [14, 9],
      [101, 100],
      [386, 340],
      [1000, 3],
      [5, 0],
    ] as const) {
      const parts = [value - 2, 2] as const;
      const share = shareOf({ value, of, parts });
      expect(share).toMatchObject({ figure: value, whole: of, rate: false, divided: true });
      expect(drawn(share)).toBe(value);
      expect([marks(share, "lit"), marks(share, "later")]).toEqual(parts);
      // Without parts they are all of one kind, and nobody is undecided or left over.
      expect(shareOf({ value, of, open: 4 }).runs).toEqual([{ kind: "lit", count: value }]);
    }
    expect(drawn(shareOf({ value: 1480, of: 1210, parts: [1105, 375] }))).toBe(0);
    expect(shareOf({ value: 14, of: 9, parts: [8, 5] })).toMatchObject({ divided: false });
  });

  it("says and draws none and all as they are", () => {
    expect(shareOf({ value: 0, of: 315 })).toMatchObject({
      figure: 0,
      whole: 315,
      rate: false,
      runs: [{ kind: "rest", count: 315 }],
    });
    expect(shareOf({ value: 620, of: 620 }).runs).toEqual([{ kind: "lit", count: 620 }]);
    // All of them in two parts: the real counts, not the hundredths.
    expect(shareOf({ value: 620, of: 620, parts: [401, 219] }).runs).toEqual([
      { kind: "lit", count: 401 },
      { kind: "later", count: 219 },
    ]);
  });

  it("stays a share while some have not decided", () => {
    // Nobody yet, but it is no nought to end on.
    expect(shareOf({ value: 0, of: 460, open: 460 })).toMatchObject({
      figure: 0,
      whole: 100,
      rate: true,
      runs: [{ kind: "open", count: 100 }],
    });
    // Less than one of a hundred beside them: one mark, and the figure says it is less.
    const little = shareOf({ value: 2, of: 460, open: 431, parts: [1, 1] });
    expect(little).toMatchObject({ under: true, whole: 100, divided: false });
    expect(marks(little, "lit")).toBe(1);
  });

  it("marks what is less than one of a hundred as a trace, whatever kind it is", () => {
    const traces = (share: ReturnType<typeof shareOf>) =>
      share.runs.filter((run) => run.trace).map((run) => run.kind);
    expect(traces(shareOf({ value: 859, of: 860 }))).toEqual(["rest"]);
    expect(traces(shareOf({ value: 300, of: 860, open: 2 }))).toEqual(["open"]);
    expect(traces(shareOf({ value: 301, of: 860, parts: [2, 299] }))).toEqual(["lit"]);
    expect(traces(shareOf({ value: 2, of: 460, open: 431 }))).toEqual(["lit"]);
    // Each mark one thing: a single one is a full one.
    expect(traces(shareOf({ value: 1, of: 100 }))).toEqual([]);
    expect(traces(shareOf({ value: 9, of: 900 }))).toEqual([]);
  });

  it("divides nothing by parts that do not add up to it", () => {
    for (const parts of [
      [100, 50],
      [200, 200],
    ] as const) {
      const share = shareOf({ value: 301, of: 860, parts });
      expect(share.divided).toBe(false);
      expect(marks(share, "lit")).toBe(35);
    }
  });

  it("does not divide a single mark between two parts", () => {
    const share = shareOf({ value: 11, of: 860, parts: [6, 5] });
    expect(share).toMatchObject({ figure: 1, divided: false });
    expect(marks(share, "lit")).toBe(1);
    expect(marks(share, "later")).toBe(0);
    // Where only one of the two holds anything, the one mark is its own.
    expect(shareOf({ value: 11, of: 860, parts: [0, 11] })).toMatchObject({ divided: true });
    expect(marks(shareOf({ value: 11, of: 860, parts: [0, 11] }), "later")).toBe(1);
  });

  it("draws amounts that cannot be: too many undecided, below nought, no number", () => {
    expect(shareOf({ value: -3, of: 9 })).toMatchObject({ figure: 0 });
    expect(drawn(shareOf({ value: 5, of: 9, open: 40 }))).toBe(9);
    expect(shareOf({ value: 0, of: 0 }).runs).toEqual([]);
    expect(shareOf({ value: Number.NaN, of: 9 }).runs).toEqual([{ kind: "rest", count: 9 }]);
  });
});
