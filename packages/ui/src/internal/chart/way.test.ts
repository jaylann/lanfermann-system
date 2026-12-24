import { describe, expect, it } from "vitest";

import {
  laneTier,
  linesOf,
  nextValues,
  partsAt,
  placeWords,
  readWay,
  type WayRow,
  wayValues,
} from "./way";

const row = (values: Partial<WayRow>): WayRow => ({
  value: null,
  ahead: null,
  low: null,
  high: null,
  next: null,
  without: null,
  risen: null,
  ...values,
});

/** Three measured rows and four ahead, on a way from 60 down to 40. */
const rows = [
  ...[80, 70, 60].map((value) => row({ value })),
  ...[55, 50, 45, 40].map((ahead) => row({ ahead, low: ahead - 5, high: ahead + 10 })),
];
const more = { target: 90, side: "more" as const };

describe("readWay", () => {
  it("reads today, where it goes, between what, and what is not there", () => {
    expect(readWay(rows, more)).toMatchObject({
      ...{ today: 2, now: 60, end: 40, range: [35, 50], target: 90, lift: null },
      ...{ passing: [], extra: null, reached: null },
    });
  });

  it("has nothing to say without a single value", () => {
    expect(readWay([row({ ahead: 3 })], more)).toBeUndefined();
    expect(readWay([], more)).toBeUndefined();
  });

  it("knows no end where no row after today has an estimate, and then no step", () => {
    const way = readWay([row({ value: 4, ahead: 9 }), row({ value: 5 })], { ...more, lift: 3 });
    expect(way).toMatchObject({ today: 1, end: null, range: null, lift: null });
  });

  it("takes a range the wrong way round, and none of which one end is missing", () => {
    const end = (low: number | null, high: number | null) =>
      readWay([row({ value: 4 }), row({ ahead: 5, low, high })], more)?.range;
    expect(end(9, 2)).toEqual([2, 9]);
    expect(end(null, 9)).toBeNull();
    expect(end(0, 0)).toEqual([0, 0]);
  });

  it("reads what a step adds from its own last value before the amount it is given", () => {
    const own = rows.map((each) => ({ ...each, next: each.ahead === 40 ? 70 : each.ahead }));
    expect(readWay(own, { ...more, lift: 5 })?.lift).toBe(30);
    expect(readWay(rows, { ...more, lift: 5 })?.lift).toBe(5);
    expect(readWay(rows, { ...more, lift: 0 })?.lift).toBe(0);
  });

  it("finds the run that stands on another level, and what it adds today", () => {
    const rising = [
      row({ value: 5 }),
      row({ value: 6, without: 6 }),
      row({ value: 9, without: 5 }),
      row({ value: 5, without: 5 }),
      row({ value: 8, without: 4 }),
    ];
    expect(readWay(rising, more)).toMatchObject({ passing: [{ from: 2, to: 4 }], extra: 4 });
  });

  it("ends a rise with its level, and says nothing of it today", () => {
    const over = [row({ value: 9, without: 5 }), row({ value: 6, without: 6 }), row({ value: 6 })];
    expect(readWay(over, more)).toMatchObject({ passing: [{ from: 0, to: 0 }], extra: null });
  });

  it("ends a rise with two days on its level, though the level is given on every day", () => {
    const flat = row({ value: 6, without: 6 });
    const rise = row({ value: 9, without: 5 });
    const days = [flat, rise, flat, rise, flat, flat, flat, rise, flat];
    expect(readWay(days, more)?.passing).toEqual([
      { from: 1, to: 3 },
      { from: 7, to: 7 },
    ]);
  });

  it("lets a rise of a single day set off from the days beside it, which have no level", () => {
    const day = [row({ value: 5 }), row({ value: 9, without: 5 }), row({ value: 6 })];
    const way = readWay(day, more)!;
    expect(way.passing).toEqual([{ from: 1, to: 1 }]);
    expect(way.rows.map(({ without }) => without)).toEqual([5, 5, 6]);
  });

  describe("where an estimate sets off from", () => {
    /** A rise of 160 today, over a level of 480. */
    const risen = [row({ value: 480, without: 480 }), row({ value: 640, without: 480 })];
    const from = (...ahead: (Partial<WayRow> | number)[]) =>
      readWay(
        [
          ...risen,
          ...ahead.map((day) => row(typeof day === "number" ? { ahead: day } : { ...day })),
        ],
        more,
      )?.sets;

    it("is today's figure where the rise is still in the estimate, however fast it goes", () => {
      expect(from(600, 560, 520)).toBe(640);
      // Nearer to the level by tomorrow, and yet no level: from there it would climb and fall again.
      expect(from(540, 485, 482)).toBe(640);
      expect(from(522, 485)).toBe(640);
    });

    it("is the level where the estimate begins with at most a quarter of the rise, or under it", () => {
      expect(from(520, 500)).toBe(480);
      expect(from(481, 470)).toBe(480);
      expect(from(420, 400)).toBe(480);
    });

    it("is the level wherever it says beside it what is left of the rise", () => {
      expect(from({ ahead: 560, risen: 630 }, { ahead: 570, risen: 600 })).toBe(480);
    });

    it("tells a fall the same way", () => {
      const fallen = [row({ value: 480, without: 480 }), row({ value: 320, without: 480 })];
      const sets = (ahead: number) => readWay([...fallen, row({ ahead })], more)?.sets;
      expect([sets(420), sets(450), sets(500)]).toEqual([320, 480, 480]);
    });
  });

  it("names the row from which on it stays at the target, not the first that touches it", () => {
    const values = [80, 95, 70, 92, 91].map((value) => row({ value }));
    expect(readWay(values, more)?.reached).toBe(3);
    expect(readWay([...values, row({ ahead: 80 })], more)?.reached).toBeNull();
    expect(readWay([row({ value: 95 }), row({ value: 96 })], more)?.reached).toBeNull();
    expect(readWay(rows, { target: 50, side: "less" })?.reached).toBe(4);
  });
});

describe("wayValues", () => {
  it("holds the ends of the range, the step's end and a little over the target", () => {
    const values = wayValues(readWay(rows, { ...more, lift: 70 })!);
    expect(Math.max(...values)).toBe(110);
    expect(Math.min(...values)).toBe(35);
    expect(values).toContain(94.5);
  });
});

describe("the way with a step", () => {
  const xs = rows.map((_, index) => index / 6);
  const high = (value: number) => value * 2;
  const way = (lift: number) => readWay(rows, { ...more, lift })!;

  it("sets off on the first way and ends the step's amount away from it", () => {
    const next = nextValues(way(20), xs);
    expect(next.slice(0, 3)).toEqual([null, null, null]);
    expect(next[3]! - 55).toBeGreaterThanOrEqual(0);
    expect(next[3]! - 55).toBeLessThan(10);
    expect(next[6]).toBe(60);
  });

  it("is a line of its own only where its end stands clear of the first", () => {
    expect(partsAt(way(3), nextValues(way(3), xs), high)).toBeNull();
    expect(partsAt(way(4), nextValues(way(4), xs), high)).not.toBeNull();
    expect(partsAt(way(-20), nextValues(way(-20), xs), high)).toBe(2);
    expect(
      partsAt(
        readWay(rows, more)!,
        rows.map(() => null),
        high,
      ),
    ).toBeNull();
  });

  it("sets off from the point before where the first one apart is already far off", () => {
    const steep = [row({ value: 40 }), row({ ahead: 40 }), row({ ahead: 40, next: 90 })];
    const way = readWay(steep, more)!;
    expect(partsAt(way, nextValues(way, [0, 0.5, 1]), (value) => value)).toBe(1);
    // With nothing between, from today.
    const only = readWay([steep[0]!, steep[2]!], more)!;
    expect(partsAt(only, nextValues(only, [0, 1]), (value) => value)).toBe(0);
  });

  it("keeps the caller's own values, and fills none in between them", () => {
    const own = rows.map((each, index) => ({ ...each, next: index > 4 ? 60 : null }));
    const next = nextValues(readWay(own, more)!, xs);
    expect(next).toEqual([null, null, null, null, null, 60, 60]);
  });
});

describe("placeWords", () => {
  const high = { aim: 20, answer: 96, ends: 38, range: 20, rise: 0 };
  const apart = (places: ReturnType<typeof placeWords>, of = high) => {
    const boxes = (["aim", "answer", "ends", "range", "rise"] as const)
      .filter((name) => of[name] > 0)
      .map((name) => [places[name], places[name] + of[name]] as const)
      .sort((one, other) => one[0] - other[0]);
    return boxes.every(([, end], index) => end <= (boxes[index + 1]?.[0] ?? Infinity));
  };

  it("puts the target's words on its line, the end's on its own, the answer between", () => {
    const places = placeWords({ target: 54, end: 191, height: 340 }, high);
    expect(places).toMatchObject({ aim: 44, answer: 75, ends: 181, range: 219 });
    expect(places.foot).toBe(239);
  });

  it("never lays one group on another, wherever the two lines stand", () => {
    for (const rise of [0, 20])
      for (let target = 0; target <= 340; target += 5)
        for (let end = 0; end <= 340; end += 5) {
          const all = { ...high, rise };
          const places = placeWords({ target, end, height: 340 }, all);
          expect(apart(places, all), `${target} ${end}`).toBe(true);
          expect(places.aim).toBe(target - 10);
          expect(Math.min(places.answer, places.ends, places.range)).toBeGreaterThanOrEqual(-10);
        }
  });

  it("keeps the end's words at its line where the distance is too short for the answer", () => {
    const places = placeWords({ target: 85, end: 107, height: 340 }, high);
    expect(places).toMatchObject({ aim: 75, ends: 97, range: 135, answer: 165 });
  });

  it("keeps the answer beside the distance where nothing is said at the end", () => {
    const unsaid = { ...high, answer: 100, ends: 0, range: 0 };
    expect(placeWords({ target: 54, end: 138, height: 340 }, unsaid).answer).toBe(74);
  });

  it("puts what it may be over the end's words where the target's stand close under them", () => {
    expect(placeWords({ target: 85, end: 55, height: 340 }, high)).toMatchObject({
      ...{ range: 12, ends: 32, aim: 75, answer: 105 },
    });
    // With both lines at the top, everything goes under the target.
    expect(placeWords({ target: 10, end: 5, height: 340 }, high)).toMatchObject({
      ...{ aim: 0, ends: 22, range: 60, answer: 90 },
    });
  });

  it("measures a distance over the target in its middle as well", () => {
    const places = placeWords({ target: 280, end: 60, height: 340 }, high);
    expect(places).toMatchObject({ ends: 50, range: 88, answer: 122, aim: 270 });
  });

  it("puts the answer over the rest where the target stands too near the foot", () => {
    const places = placeWords({ target: 300, end: 250, height: 340 }, high);
    expect(places.answer).toBe(114);
    expect(Math.min(places.ends, places.range) - places.answer).toBe(106);
  });
});

describe("the widths of words", () => {
  it("counts the lines of a column", () => {
    expect(linesOf("+148 € mit dem nächsten Schritt", 224)).toBe(1);
    expect(linesOf("+148 € mit dem Verkauf von Gutscheinen an Stammgäste", 224)).toBe(2);
    expect(linesOf("", 224)).toBe(1);
  });

  it("names a rise over the plot only from where it ends before today's line", () => {
    const text = "nach dem Fernsehbeitrag +1.170 €";
    const now = "Heute 5.930 €";
    expect(laneTier({ text, now, today: 0.56, beside: 284 })).toBe(48);
    expect(laneTier({ text, now, today: 0.56, beside: 0 })).toBe(42);
    expect(laneTier({ text, now, today: 0.1, beside: 284 })).toBeUndefined();
    // Nor where today's own words stand before the line.
    expect(laneTier({ text, now, today: 1, beside: 284 })).toBeUndefined();
  });
});
