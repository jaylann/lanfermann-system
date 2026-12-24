import { describe, expect, it } from "vitest";

import { textWidth } from "@/internal/text-width";

import {
  captionsOf,
  goodUnderName,
  limitsSentence,
  narrowPhrases,
  type Say,
  STEPS,
} from "./captions";
import {
  CLEAR,
  type Columns,
  columnsOf,
  type Limits,
  limitsOf,
  type Place,
  placeOf,
  standingOf,
} from "./limits";
import { pairOf } from "./within-limits-marks";

const less: Limits = { good: { to: 8 }, fair: { to: 16 } };
const more: Limits = { good: { from: 94 }, fair: { from: 88 } };
const range: Limits = { good: { from: 19, to: 23 }, fair: { from: 17, to: 26 } };
const plainRange: Limits = { good: { from: 4, to: 10 } };
const freezer: Limits = { good: { to: -18 }, fair: { to: -15 } };

const verdicts = (limits: Limits, values: number[], max?: number) =>
  values.map((value) => {
    const { verdict, side } = standingOf(value, limits, max);
    return side ? `${verdict} ${side}` : verdict;
  });

describe("where a value stands", () => {
  it("an amount on a limit is within it", () => {
    expect(verdicts(less, [0, 8, 8.01, 16, 16.01])).toEqual([
      "good",
      "good",
      "fair over",
      "fair over",
      "poor over",
    ]);
    expect(verdicts(more, [100, 94, 93.9, 88, 87.9], 100)).toEqual([
      "good",
      "good",
      "fair under",
      "fair under",
      "poor under",
    ]);
  });

  it("a range has an end on either side", () => {
    expect(verdicts(range, [16, 17, 18.9, 19, 23, 26, 27])).toEqual([
      "poor under",
      "fair under",
      "fair under",
      "good",
      "good",
      "fair over",
      "poor over",
    ]);
    expect(verdicts(plainRange, [3, 4, 10, 11])).toEqual([
      "poor under",
      "good",
      "good",
      "poor over",
    ]);
  });

  it("everything past good is poor at once where nothing is fair", () => {
    expect(verdicts({ good: { to: 5 } }, [5, 5.1])).toEqual(["good", "poor over"]);
    // A fair stretch on the other side only is none on this one.
    expect(verdicts({ good: { from: 2, to: 5 }, fair: { to: 9 } }, [1, 6])).toEqual([
      "poor under",
      "fair over",
    ]);
  });

  it("a scale through nought is no share of nought", () => {
    expect(verdicts(freezer, [-30, -18, -17, -12, 4])).toEqual([
      "good",
      "good",
      "fair over",
      "poor over",
      "poor over",
    ]);
  });

  it("its place grows with it and ends at the end of what is drawn", () => {
    const at = [0, 2, 8].map((value) => standingOf(value, less).at);
    expect(at).toEqual([0, 0.25, 1]);
    expect(standingOf(20, less)).toEqual({ verdict: "poor", side: "over", at: 0.5, beyond: false });
    expect(standingOf(24, less).beyond).toBe(false);
    expect(standingOf(900, less)).toMatchObject({ at: 1, beyond: true });
  });

  it("limits of nought are limits, and an area without an end is none", () => {
    expect(verdicts({ good: { to: 0 } }, [0, 1])).toEqual(["good", "poor over"]);
    expect(standingOf(1, { good: { to: 0 } }).at).toBeGreaterThan(0);
    expect(limitsOf({ good: {} })).toBeNull();
    expect(limitsOf(undefined)).toBeNull();
    expect(limitsOf({ good: { from: 0 } })).toMatchObject({ good: { from: 0 } });
  });

  it("an end that is no number is none", () => {
    expect(limitsOf({ good: { to: Number.NaN }, fair: { to: 4 } })).toBeNull();
    expect(limitsOf({ good: { from: 0, to: Infinity }, fair: { from: Number.NaN } })).toEqual({
      good: { from: 0, to: undefined },
      fair: { from: undefined, to: undefined },
    });
  });

  it("fair says nothing on a side good has no end on, or where it ends before good does", () => {
    expect(limitsOf({ good: { to: 8 }, fair: { from: 2, to: 16 } })?.fair).toEqual({
      from: undefined,
      to: 16,
    });
    for (const to of [5, 8]) {
      expect(limitsOf({ good: { to: 8 }, fair: { to } })?.fair?.to).toBeUndefined();
    }
    expect(limitsOf({ good: { from: 8 }, fair: { from: 9 } })?.fair?.from).toBeUndefined();
  });

  it("what adding floats leaves is no step past a limit", () => {
    expect(verdicts({ good: { to: 0.3 } }, [0.1 + 0.2, 0.3001])).toEqual(["good", "poor over"]);
    expect(verdicts({ good: { from: 0.1 } }, [1 - 0.9, 0.0999])).toEqual(["good", "poor under"]);
    expect(verdicts({ good: { to: 0.1 }, fair: { to: 0.3 } }, [0.1 + 0.2])).toEqual(["fair over"]);
  });

  it("a side without a limit is drawn as far as the row's values reach", () => {
    const from50: Limits = { good: { from: 50 } };
    expect(standingOf(71, from50).at).toBeCloseTo(0.21);
    const both = [160, 220].map((value) => standingOf(value, from50, undefined, [160, 220]).at);
    expect(both[0]).toBeCloseTo(110 / 170);
    expect(both[1]).toBe(1);
    expect(standingOf(-60, less, undefined, [-60, 8])).toMatchObject({ at: 0, beyond: false });
    // A value above the most there can be is no better than drawn: the scale gives way.
    expect(standingOf(100, more, 100, [100, 104]).at).toBeCloseTo(0.6);
  });
});

const x = ({ share, px }: Place, width: number) => share * width + px;

describe("where it is drawn", () => {
  const lists: [string, Limits[]][] = [
    ["verdicts", [less, more, { good: { to: 4 } }]],
    ["verdicts without a fair one", [{ good: { to: 4 } }, { good: { from: 9 } }]],
    ["ranges", [plainRange, { good: { to: 5 } }, { good: { from: 50 } }]],
    ["ranges with a middle", [range, freezer, plainRange]],
  ];
  const values = [-1000, -40, -18, -16, 0, 1, 4, 5, 8, 9, 12, 16, 18, 20, 23, 25, 40, 90, 95, 1e6];

  /** The column a verdict has, in shares. */
  const column = (columns: Columns, verdict: string, isLeft: boolean) => {
    const { poorTo, goodFrom, goodTo, fairTo } = columns;
    if (verdict === "good") return [goodFrom, goodTo] as const;
    if (verdict === "fair")
      return isLeft ? ([poorTo, goodFrom] as const) : ([goodTo, fairTo] as const);
    return isLeft ? ([0, poorTo] as const) : ([fairTo, 1] as const);
  };

  it.each(lists)("a mark stands whole in the column of its verdict: %s", (_name, rows) => {
    const columns = columnsOf(rows);
    for (const width of [240, columns.least, 700]) {
      for (const limits of rows) {
        for (const value of values) {
          const standing = standingOf(value, limits);
          const isLeft = columns.sided && standing.side === "under";
          const [from, to] = column(columns, standing.verdict, isLeft);
          const place = x(placeOf(standing, limits, columns), width);
          expect(place).toBeGreaterThanOrEqual(from * width + CLEAR - 0.01);
          expect(place).toBeLessThanOrEqual(to * width - CLEAR + 0.01);
        }
      }
    }
  });

  it("a value past the end keeps room for its arrow", () => {
    const columns = columnsOf([plainRange, range]);
    const place = x(placeOf(standingOf(1000, range), range, columns), columns.least);
    expect(columns.least - place).toBeGreaterThan(CLEAR);
  });

  /** A length of `pairOf` in px, on a plot `width` wide. */
  const px = (length: string, width: number): number => {
    const [, least, one, two] = /^(min|max)\((.+), (.+)\)$/.exec(length) ?? [];
    if (one && two) return Math[least as "min" | "max"](px(one, width), px(two, width));
    return [...length.matchAll(/([+-] )?(-?[\d.]+)(%|px)/g)].reduce(
      (sum, [, sign, amount, unit]) =>
        sum + (sign === "- " ? -1 : 1) * Number(amount) * (unit === "%" ? width / 100 : 1),
      0,
    );
  };

  /** The ring's and the disc's place for two values of one row. */
  const pair = (other: number, value: number, limits: Limits, rows = [limits]) => {
    const columns = columnsOf(rows);
    const stood = (amount: number) => ({
      value: amount,
      ...standingOf(amount, limits, undefined, [other, value]),
    });
    const { ring, disc, isJoined } = pairOf(stood(other), stood(value), limits, columns);
    const at = (length: string | null) => px(length!, columns.least);
    return { ring: at(ring), disc: at(disc), isJoined };
  };

  it.each(lists)(
    "two values are apart, in their order, unless they are the same: %s",
    (_n, rows) => {
      const columns = columnsOf(rows);
      for (const limits of rows) {
        // More is drawn to the left where a list of verdicts asks for more.
        const isReversed = !columns.sided && limits.good.to === undefined;
        for (const other of values) {
          for (const value of values) {
            const { ring, disc } = pair(other, value, limits, rows);
            const apart = isReversed ? ring - disc : disc - ring;
            if (other === value) expect(apart).toBe(0);
            else expect(apart * Math.sign(value - other)).toBeGreaterThanOrEqual(2.49);
          }
        }
      }
    },
  );

  it("two values at the end are joined only where one of them is still drawn at its place", () => {
    const waited: Limits = { good: { to: 45 }, fair: { to: 90 } };
    // The last one that is drawn, and one past it.
    expect(pair(135, 136, waited).disc - pair(135, 136, waited).ring).toBeCloseTo(18);
    expect(pair(136, 135, waited).disc - pair(136, 135, waited).ring).toBeCloseTo(-18);
    expect(pair(135, 136, waited).isJoined).toBe(true);
    expect(pair(260, 1900, waited)).toMatchObject({ isJoined: false });
    expect(pair(1900, 260, waited).isJoined).toBe(false);
    // One past either end.
    expect(pair(2, 60, range).isJoined).toBe(true);
    expect(pair(20, 20, range).isJoined).toBe(false);
    // The same but for what adding floats leaves.
    const noise = pair(0.3, 0.1 + 0.2, { good: { to: 1 } });
    expect(noise.isJoined).toBe(false);
    expect(noise.disc - noise.ring).toBeCloseTo(0);
  });

  it("good is the same place for more is better as for less", () => {
    const columns = columnsOf([less, more]);
    const place = (value: number, limits: Limits, max?: number) =>
      placeOf(standingOf(value, limits, max), limits, columns).share;
    // The best of both at the left end, the limit of both at the right.
    expect(place(0, less)).toBe(0);
    expect(place(100, more, 100)).toBe(0);
    expect(place(8, less)).toBeCloseTo(columns.goodTo);
    expect(place(94, more, 100)).toBeCloseTo(columns.goodTo);
  });

  it("the columns add up, and a list without a fair row has no column for it", () => {
    for (const [, rows] of lists) {
      const { poorTo, goodFrom, goodTo, fairTo } = columnsOf(rows);
      expect([0, poorTo, goodFrom, goodTo, fairTo, 1]).toEqual(
        [0, poorTo, goodFrom, goodTo, fairTo, 1].toSorted((a, b) => a - b),
      );
    }
    expect(columnsOf([{ good: { to: 4 } }])).toMatchObject({ goodTo: 0.6, fairTo: 0.6 });
    expect(columnsOf([])).toMatchObject({ sided: false, hasFair: false });
    expect(columnsOf([null])).toMatchObject({ sided: false, hasFair: false });
  });
});

const say = (unit = ""): Say => ({
  above: "über",
  below: "unter",
  upTo: "bis",
  from: "ab",
  to: "bis",
  noLimit: "keine Grenze",
  good: "gut",
  poor: "schlecht",
  over: "zu warm",
  under: "zu kalt",
  full: (amount) => `${amount}${unit}`,
  bare: String,
  short: (amount) => (amount < 1_000_000 ? `${amount}` : `${amount / 1_000_000} Mio.`),
});

describe("the words of the limits", () => {
  const words = (limits: Limits, list: Limits[], unit?: string) =>
    captionsOf(limits, columnsOf(list), say(unit)).map((one) => one.words);

  it("are the bound each column beside good begins at", () => {
    expect(words(less, [less], " h")).toEqual(["über 8 h", "über 16 h"]);
    expect(words(more, [less, more])).toEqual(["unter 94", "unter 88"]);
    expect(words(range, [range])).toEqual(["unter 19", "unter 17", "über 23", "über 26"]);
  });

  it("say where good ends that all past it is poor, in a row that has no fair stretch", () => {
    const columns = columnsOf([less, { good: { to: 4 } }]);
    expect(captionsOf({ good: { to: 4 } }, columns, say())).toEqual([
      {
        share: columns.goodTo,
        isBefore: false,
        hasTick: false,
        verdict: "schlecht",
        words: "über 4",
      },
    ]);
    expect(words(plainRange, [range, plainRange])).toEqual(["unter 4", "über 10"]);
    const verdicts = (list: Limits[]) =>
      captionsOf(plainRange, columnsOf(list), say()).map(({ verdict }) => verdict);
    expect(verdicts([range, plainRange])).toEqual(["zu kalt", "zu warm"]);
    // Where no row has one, the head over the column says it already.
    expect(verdicts([plainRange])).toEqual([undefined, undefined]);
  });

  it("say so where a side of a range has no limit", () => {
    expect(words({ good: { from: 50 } }, [plainRange])).toEqual(["unter 50", null]);
    expect(words(freezer, [range, freezer])).toEqual([null, "über -18", "über -15"]);
  });

  it("are said shorter in a whole row where one of them has no room, the word goes last", () => {
    const row = (good: number, fair: number, unit: string) => {
      const limits = { good: { to: good }, fair: { to: fair } };
      return words(limits, [limits], unit);
    };
    expect(row(24_000, 280_000, " Stunden")).toEqual(["über 24000", "über 280000"]);
    expect(row(24_000_000, 280_000_000, " €")).toEqual(["über 24 Mio.", "über 280 Mio."]);
    expect(row(2_400_000_001, 28_000_000_001, " €")).toEqual(["2400000001", "28000000001"]);
    // Not round, an amount said short is the longer one: its digits stay.
    expect(row(12_345_678, 123_456_789, " €")).toEqual(["12345678", "123456789"]);
    const stock: Limits = {
      good: { from: 19_000_000, to: 26_000_000 },
      fair: { from: 16_000_000, to: 29_000_000 },
    };
    expect(words(stock, [stock])).toEqual(["19 Mio.", "16 Mio.", "26 Mio.", "29 Mio."]);
  });

  const upTo = (good: number, fair: number) => ({ good: { to: good }, fair: { to: fair } });
  /** What a row says under its plot, `width` px wide: of good, at the tick, and beside the band. */
  const said = (limits: Limits, unit: string, list = [limits], width: number = STEPS.at(-1)!) => {
    const { good, poor, beside } = narrowPhrases(limits, columnsOf(list), say(unit), width);
    return [good.words, poor, beside?.words];
  };

  it("are as short on a phone as they have to be, a row in one form", () => {
    expect(said(upTo(8, 16), " h")).toEqual(["gut bis 8 h", "schlecht über 16 h", undefined]);
    expect(said(more, " %")).toEqual(["gut ab 94 %", "schlecht unter 88 %", undefined]);
    expect(said(upTo(8, 16), " Stunden")).toEqual(["gut bis 8", "schlecht über 16", undefined]);
    expect(said(upTo(24_000_000, 28_000_000), " €")).toEqual([
      "gut bis 24 Mio.",
      "schlecht über 28 Mio.",
      undefined,
    ]);
    // Poor at once: said only where the rows around it have a fair stretch.
    const only: Limits = { good: { to: 4 } };
    expect(said(only, " h")).toEqual(["gut bis 4 h", null, undefined]);
    expect(said(only, " h", [less, only])).toEqual(["gut bis 4 h", null, "schlecht über 4 h"]);
  });

  it("are shorter at a tick before they begin left of it, and keep their unit at good", () => {
    const at = (width: number, limits: Limits, unit: string) => said(limits, unit, [limits], width);
    expect(at(330, upTo(8, 16), " Std.")).toEqual([
      "gut bis 8 Std.",
      "schlecht über 16 Std.",
      undefined,
    ]);
    expect(at(318, upTo(8, 16), " Std.")).toEqual([
      "gut bis 8 Std.",
      "schlecht über 16",
      undefined,
    ]);
    expect(at(318, more, " %")).toEqual(["gut ab 94 %", "schlecht unter 88 %", undefined]);
    expect(at(280, more, " %")).toEqual(["gut ab 94 %", "schlecht unter 88", undefined]);
    expect(at(240, more, " %")).toEqual(["gut ab 94 %", "unter 88", undefined]);
    // Long ones are said short before they lose their zeros, unless they have none to lose.
    expect(at(300, upTo(24_000_000, 28_000_000), " €")).toEqual([
      "gut bis 24 Mio.",
      "über 28 Mio.",
      undefined,
    ]);
    expect(at(300, upTo(24_123_456, 28_123_456), " €")[1]).toBe("über 28123456");
    // Beside the band there is more room than from the tick on.
    const only: Limits = { good: { to: 120 } };
    expect(said(only, " Std.", [less, only], 280)).toEqual([
      "gut bis 120 Std.",
      null,
      "schlecht über 120 Std.",
    ]);
  });

  it("stand under a name with „gut“ at its amount, a long one said short", () => {
    const under = (limits: Limits, unit: string) => goodUnderName(limits, say(unit));
    expect(under(upTo(8, 16), " Std.")).toBe("gut\u00a0bis 8\u00a0Std.");
    expect(under(range, " °C")).toBe("gut\u00a019 bis 23\u00a0°C");
    expect(under(upTo(24_000_000, 28_000_000), " Euro")).toBe("gut\u00a0bis 24\u00a0Mio.");
  });

  it.each(STEPS)("have the room they are said in on a plot of %i px", (width) => {
    const columns = columnsOf([less]);
    const units = ["", " %", " Std.", " km/h", " Kilometer je Stunde"];
    for (const [good, fair] of [
      [8, 16],
      [92.5, 87.5],
      [480, 420],
      [2_400_000, 2_800_000],
    ] as const) {
      const limits =
        good < fair ? upTo(good, fair) : { good: { from: good }, fair: { from: fair } };
      for (const unit of units) {
        const { good: where, poor } = narrowPhrases(limits, columns, say(unit), width);
        expect(textWidth(where.words, 12)).toBeLessThanOrEqual(columns.goodTo * width);
        // Past its tick by a px or two at the most, which is what the room is estimated to.
        expect(textWidth(poor!, 12)).toBeLessThanOrEqual((1 - columns.fairTo) * width + 1.5);
      }
    }
  });

  it("say in a list of ranges the bound at each tick, or that a side is open", () => {
    const said = (limits: Limits, unit: string) => {
      const phrases = narrowPhrases(limits, columnsOf([range, limits]), say(unit));
      const at = phrases.outer.map(({ verdict, words: bound }) => [verdict, bound]);
      return [phrases.good.words, at, phrases.beside?.words];
    };
    expect(said(range, " °C")).toEqual([
      "gut 19 bis 23 °C",
      [
        ["zu kalt", "unter 17"],
        ["zu warm", "über 26"],
      ],
      undefined,
    ]);
    expect(said(freezer, " °C")).toEqual([
      "gut bis -18 °C",
      [["zu warm", "über -15"]],
      "keine Grenze",
    ]);
    const long: Limits = {
      good: { from: 190_000_000, to: 260_000_000 },
      fair: { from: 160_000_000, to: 290_000_000 },
    };
    // Too long to stand beside each other on the smallest phone.
    const at = (width: number, limits: Limits) =>
      narrowPhrases(limits, columnsOf([limits]), say(" €"), width).outer.length;
    expect([at(240, long), at(STEPS.at(-1)!, long), at(240, range)]).toEqual([0, 2, 2]);
    // What a function writes is as long in every form, so its limits have to wait for more width.
    const hours = (amount: number) => `${Math.floor(amount / 60)} h ${amount % 60} min`;
    const written: Say = { ...say(), full: hours, bare: hours, short: hours };
    const times: Limits = { good: { from: 90, to: 135 }, fair: { from: 75, to: 165 } };
    const outerAt = (width: number) =>
      narrowPhrases(times, columnsOf([times]), written, width).outer.length;
    expect([outerAt(260), outerAt(300), outerAt(372)]).toEqual([0, 0, 2]);
    expect(said(long, " €")).toEqual([
      "gut 190 Mio. bis 260 Mio.",
      [
        [undefined, "160 Mio."],
        [undefined, "290 Mio."],
      ],
      undefined,
    ]);
  });

  it("say where good is at the end it has, a range under its middle", () => {
    const columns = columnsOf([range, freezer]);
    const { goodFrom, goodTo } = columns;
    const placed = (limits: Limits, list = columns) => {
      const { share, align } = narrowPhrases(limits, list, say()).good;
      return [share, align];
    };
    expect(placed(range)).toEqual([0.5, "middle"]);
    expect(placed(freezer)).toEqual([goodTo, "end"]);
    expect(placed({ good: { from: 50 } })).toEqual([goodFrom, "start"]);
    // More is better ends at the band's right as well where the columns are verdicts.
    expect(placed(more, columnsOf([more]))).toEqual([0.38, "end"]);
  });

  it("have the room they are said in", () => {
    const columns = columnsOf([range]);
    const room = (columns.fairTo - columns.goodTo) * columns.least;
    for (const { words: said, hasTick } of captionsOf(range, columns, say(" °C"))) {
      if (!hasTick) expect(textWidth(said!, 12)).toBeLessThan(room - 6);
    }
  });

  it("are one sentence for whoever hears the list", () => {
    expect(limitsSentence(less, false, say(" h"))).toBe("gut bis 8 h, schlecht über 16 h");
    expect(limitsSentence(range, true, say(" °C"))).toBe(
      "gut 19 bis 23 °C, zu kalt unter 17 °C, zu warm über 26 °C",
    );
    expect(limitsSentence({ good: { from: 50 } }, true, say())).toBe("gut ab 50");
  });
});
