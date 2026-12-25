import { describe, expect, it } from "vitest";

import { dayOf, readExpectation, readingOf, timeOf } from "./reading";
import * as trials from "./story-data";

const base = { from: "2026-11-09", days: 28, expected: 0.12, chance: 0.089 };

describe("readingOf", () => {
  it("lets chance narrow with the root of the days that are counted", () => {
    const { days } = readingOf({ ...base, days: 16, chance: 0.05 });
    expect(days[3]!.edge).toBeCloseTo(0.1, 10);
    expect(days[15]!.edge).toBeCloseTo(0.05, 10);
    // It never widens from one day to the next.
    days.slice(1).forEach((day, index) => expect(day.edge).toBeLessThan(days[index]!.edge));
  });

  it("names the first day on whose evening the expected change is more than chance", () => {
    const { tells, days, size } = readingOf(base);
    expect(tells).toBe(16);
    expect(days[14]!.edge).toBeGreaterThanOrEqual(size);
    expect(days[15]!.edge).toBeLessThan(size);
  });

  it("says after how many days it could be told where its own are too few", () => {
    const { tells, needs } = readingOf(trials.tiny);
    expect(tells).toBeNull();
    expect(needs).toBe(88);
    // The same with exactly so many days, on which chance reaches as far as the root says.
    const asLong = readingOf({ ...trials.tiny, days: 88, chance: 0.125 * Math.sqrt(14 / 88) });
    expect(asLong.tells).toBe(88);
  });

  it("does not let a day nobody counted narrow chance or add up", () => {
    const { days, countedBy, counted, needs } = readingOf(trials.gap);
    expect(counted).toBe(24);
    expect(countedBy(9)).toBe(9);
    expect(countedBy(13)).toBe(9);
    expect(countedBy(14)).toBe(10);
    expect(days[8]!.edge).toBe(days[12]!.edge);
    expect(days.filter(({ missing }) => missing).map(({ n }) => n)).toEqual([10, 11, 12, 13]);
    // Counted without a gap it would be told four days sooner.
    expect(needs).toBe(readingOf({ ...trials.gap, chance: 0.085, measured: [] }).needs + 4);
  });

  it("points up the way that is expected, also where that is a fall", () => {
    const { up, now, outcome } = readingOf(trials.early);
    expect(up).toBe(-1);
    expect(now!.change).toBeCloseTo(0.26, 10);
    expect(outcome).toBe("came");
    expect(readExpectation(trials.early).change).toBeCloseTo(-0.26, 10);
  });

  it("tells the four ways it can come out apart", () => {
    const { came, early, short, opposite, missed, untold } = trials;
    for (const one of [came, early, short]) expect(readingOf(one).outcome).toBe("came");
    expect(readingOf(opposite).outcome).toBe("opposite");
    expect(readingOf(missed).outcome).toBe("missed");
    expect(readingOf(untold).outcome).toBe("untold");
    // While days are left there is no outcome, however clear it is.
    expect(readingOf(trials.long).outcome).toBeNull();
  });

  it("compares what came with what was expected by more than chance only", () => {
    const over = (change: number) =>
      readingOf({ ...base, days: 1, expected: 0.2, chance: 0.05, measured: [change] }).compared;
    expect(over(0.24)).toBe("alike");
    expect(over(0.16)).toBe("alike");
    // Three times as much is not „about as much“, however far chance reaches; nor is it surely more.
    const wide = { ...base, days: 1, expected: 0.06, chance: 0.11 };
    expect(readingOf({ ...wide, measured: [0.16] })).toMatchObject({
      outcome: "came",
      compared: null,
    });
    expect(over(0.26)).toBe("more");
    expect(over(0.1)).toBe("less");
    expect(over(0.05)).toBeNull();
  });

  it("counts since when it is clear without a break", () => {
    const measured = [0.5, 0.4, 0.05, 0.2, 0.2];
    const { since } = readingOf({ ...base, days: 8, chance: 0.1, measured });
    // Beyond chance on its second day as well, but not on the third.
    expect(since).toBe(4);
  });

  it("takes a change that is no figure as a day nobody counted", () => {
    const { days, now } = readingOf({ ...base, measured: [0.1, NaN, null, 0.2] });
    expect(days.slice(0, 4).map(({ missing }) => missing)).toEqual([false, true, true, false]);
    expect(now!.n).toBe(4);
  });

  it("stands what no caller should hand it", () => {
    const still = readingOf({ ...base, expected: 0 });
    expect(still.tells).toBeNull();
    expect(still.needs).toBe(Infinity);
    const sure = readingOf({ ...base, chance: 0, measured: [0.01] });
    expect(sure.tells).toBe(1);
    expect(sure.now!.standing).toBe("with");
    // Told on the first day that was counted, not on one that was not.
    expect(readingOf({ ...base, chance: 0, measured: [null] }).tells).toBe(2);
    // More changes than days: the days decide.
    expect(readingOf({ ...base, days: 2, measured: [0.1, 0.1, 0.9] }).now!.change).toBe(0.1);
  });
});

describe("chance that is given for each day", () => {
  const daily = { ...base, days: 6, chance: [0.3, 0.25, 0.2, 0.15, 0.11, 0.1] };
  const edgesOf = (data: Parameters<typeof readingOf>[0]) =>
    readingOf(data).days.map(({ edge }) => edge);

  it("reaches as far as it is said to on each evening, and not by the root of the days", () => {
    expect(edgesOf(daily)).toEqual(daily.chance);
    expect(readingOf(daily)).toMatchObject({ isKnown: true, byRoot: false, tells: 5, needs: 5 });
    // The one figure for the last day would have it more than twice as wide on the first.
    expect(edgesOf({ ...daily, chance: 0.1 })[0]).toBeCloseTo(0.245, 3);
    // A day nobody counted takes nothing from what is said of the others.
    expect(edgesOf({ ...daily, measured: [0.1, null, 0.1] })).toEqual(daily.chance);
  });

  it("is told from the day on since which it is so to the end", () => {
    const widening = [0.3, 0.1, 0.2, 0.15, 0.11, 0.1];
    expect(readingOf({ ...daily, chance: widening }).tells).toBe(5);
    expect(readingOf({ ...daily, chance: [0.3, 0.1, 0.1, 0.1, 0.1, 0.2] }).tells).toBeNull();
  });

  it("says no number of days where none of them is enough, as nobody can", () => {
    const { tells, needs } = readExpectation({ ...daily, expected: 0.05 });
    expect(tells).toBeNull();
    expect(needs).toBe(Infinity);
  });

  it("takes for a day that is left out the range of the one before", () => {
    expect(edgesOf({ ...daily, chance: [null, 0.3, null, 0.2] })).toEqual([
      ...[0.3, 0.3, 0.3, 0.2, 0.2, 0.2],
    ]);
    for (const chance of [[], [null, NaN]])
      expect(readingOf({ ...daily, chance })).toMatchObject({ isKnown: false, needs: Infinity });
  });

  it("holds each day against its own", () => {
    const measured = [0.28, 0.24, 0.21, 0.16];
    const { now, since } = readingOf({ ...daily, measured });
    expect(now!.standing).toBe("with");
    expect(since).toBe(3);
  });
});

describe("the first day that is judged", () => {
  const week = { ...base, chance: 0.05, judgedFrom: 7 };
  const swing = [0.34, 0.29, 0.24];

  it("gives no verdict before it, however far the first days swing", () => {
    expect(readExpectation({ ...week, judgedFrom: undefined, measured: swing })).toMatchObject({
      ...{ standing: "with", since: "2026-11-09", tells: "2026-11-13" },
    });
    expect(readExpectation({ ...week, measured: swing })).toMatchObject({
      ...{ standing: null, since: null, tells: "2026-11-15" },
    });
  });

  it("counts since when it is clear from there on", () => {
    const measured = Array.from({ length: 9 }, () => 0.3);
    expect(readingOf({ ...week, measured })).toMatchObject({ since: 7, now: { standing: "with" } });
  });

  it("changes nothing where chance takes longer", () => {
    expect(readingOf({ ...base, judgedFrom: 7 }).tells).toBe(readingOf(base).tells);
  });

  it("always judges the last day", () => {
    const measured = Array.from({ length: 28 }, () => 0.3);
    expect(readingOf({ ...week, judgedFrom: 90, measured })).toMatchObject({
      ...{ judgedFrom: 28, tells: 28, since: 28, outcome: "came" },
    });
    for (const odd of [0, -3, NaN])
      expect(readingOf({ ...week, judgedFrom: odd }).judgedFrom).toBe(1);
  });

  it("takes no fewer days than that, where none of its own can tell", () => {
    // Chance alone would let it be told far earlier; the one day that is judged went by uncounted.
    const measured = Array.from({ length: 28 }, (_, day) => (day < 27 ? 0.1 : null));
    const { tells, needs } = readingOf({ ...week, judgedFrom: 28, measured });
    expect(tells).toBeNull();
    expect(needs).toBe(28);
  });

  it("cannot tell where nobody counted a day from there on", () => {
    const measured = Array.from({ length: 28 }, (_, day) => (day < 5 ? 0.3 : null));
    expect(readExpectation({ ...week, measured })).toMatchObject({
      ...{ stage: "done", standing: null, tells: null, outcome: "untold" },
    });
  });
});

describe("chance of which only the least is known", () => {
  const atLeast = { ...base, chance: { atLeast: 0.06 } };

  it("calls a change within it chance, and one outside nothing", () => {
    expect(readExpectation({ ...atLeast, measured: [0.2] })).toMatchObject({ standing: "within" });
    expect(readExpectation({ ...atLeast, measured: [0.5] })).toEqual({
      ...{ stage: "running", day: 1, change: 0.5, needs: Infinity },
      ...{ standing: null, tells: null, since: null, outcome: null },
    });
  });

  it("has a range on each day as any other, given for one or for all", () => {
    const { days, isKnown, isLeast } = readingOf(atLeast);
    expect({ isKnown, isLeast }).toEqual({ isKnown: false, isLeast: true });
    expect(days[27]!.edge).toBeCloseTo(0.06, 12);
    expect(days[6]!.edge).toBeCloseTo(0.12, 12);
    const daily = readingOf({ ...base, days: 3, chance: { atLeast: [0.2, null, 0.1] } });
    expect(daily.days.map(({ edge }) => edge)).toEqual([0.2, 0.2, 0.1]);
    expect(readingOf({ ...base, chance: { atLeast: [] } }).isLeast).toBe(false);
  });
});

describe("where something is not known", () => {
  it("is over, but untold, where nobody counted a day of it", () => {
    const { blank, now, days, countedBy } = readingOf(trials.blank);
    expect(blank).toBe(true);
    expect(now).toBeNull();
    expect(days.every(({ missing }) => missing)).toBe(true);
    // What was expected is drawn along all of its days.
    expect(countedBy(14)).toBe(14);
    expect(readExpectation(trials.blank)).toMatchObject({
      ...{ stage: "done", day: 0, change: null, tells: null, since: null, outcome: null },
    });
  });

  it("gives no verdict where nobody knows how far chance reaches", () => {
    for (const chance of [null, NaN, Infinity]) {
      const measured = Array.from({ length: 28 }, () => 0.5);
      expect(readExpectation({ ...base, chance, measured })).toEqual({
        ...{ stage: "done", day: 28, change: 0.5, needs: Infinity },
        ...{ standing: null, tells: null, since: null, outcome: null },
      });
    }
  });

  it("calls nothing come where no change was expected", () => {
    const measured = Array.from({ length: 28 }, () => 0.5);
    expect(readExpectation({ ...base, expected: 0, measured })).toMatchObject({
      ...{ stage: "done", standing: "with", since: "2026-11-09", outcome: null },
    });
  });

  it("says how many days it takes by the days that were counted until then", () => {
    // Told on its 16th day; what nobody counted later takes nothing from that.
    const measured = Array.from({ length: 22 }, (_, day) => (day > 16 && day < 20 ? null : 0.1));
    const { tells, needs } = readExpectation({ ...base, measured });
    expect(tells).toBe("2026-11-24");
    expect(needs).toBe(16);
  });
});

describe("readExpectation", () => {
  it("answers in the figure's own sign and in ISO dates", () => {
    expect(readExpectation(trials.running)).toEqual({
      ...{ stage: "running", day: 9, standing: "within" },
      change: expect.closeTo(0.07, 10) as number,
      ...{ tells: "2026-11-24", since: null, needs: 16, outcome: null },
    });
    expect(readExpectation(trials.planned)).toMatchObject({
      ...{ stage: "planned", day: 0, change: null, tells: "2026-12-01" },
    });
    expect(readExpectation(trials.opposite)).toMatchObject({
      ...{ stage: "done", standing: "against", since: "2026-10-03", outcome: "opposite" },
    });
  });
});

describe("the days of the calendar", () => {
  it("counts them across a change of the clocks and of the year", () => {
    const data = { ...base, from: "2026-10-20" };
    expect(new Date(timeOf(data.from, 10)).toISOString()).toBe("2026-10-29T00:00:00.000Z");
    expect(dayOf(data.from, "2026-10-29")).toBe(10);
    expect(dayOf("2026-12-30", "2027-01-02")).toBe(4);
    expect(dayOf(data.from, "2026-10-18")).toBe(-1);
  });
});
