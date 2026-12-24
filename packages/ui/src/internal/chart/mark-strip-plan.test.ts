import { describe, expect, it } from "vitest";

import { keyMarkers } from "./group";
import { MOST_NAMED, NAME_TIERS } from "./mark-names";
import {
  daysOf,
  type MarksLook,
  marksLook,
  nearestDay,
  planStrip,
  raisedDays,
  STRIP,
  stripHeight,
  walkDays,
} from "./mark-strip-plan";
import { type ChartMarker, placeMarkers } from "./markers";
import { chartClock, type TimeInterval } from "./time";

const DAY = 86_400_000;
/** The days of a chart from 1 November 2026 on. */
const daysFrom = (count: number, first = Date.UTC(2026, 10, 1)) =>
  Array.from({ length: count }, (_, day) => first + day * DAY);

function plan(
  markers: readonly ChartMarker[],
  {
    look = "names",
    times = daysFrom(30),
    interval = "day",
    before,
  }: { look?: MarksLook; times?: number[]; interval?: TimeInterval; before?: number } = {},
) {
  const clock = { ...chartClock([]), interval, zone: "UTC" };
  const xs = times.map((_, index) => index / (times.length - 1));
  return {
    xs,
    strip: planStrip(
      placeMarkers(keyMarkers(markers), times, clock),
      { times, xs, clock, before },
      look,
      "de-DE",
    ),
  };
}

/** The day beside the first name, in the widest plot. */
const named = (strip: ReturnType<typeof plan>["strip"]) => strip.names.at(-1)!.names[0]!.date;

const main = { at: "2026-11-10T00:00Z", label: "Neue Website", minor: false };
const small = { at: "2026-11-10T00:00Z", label: "Suche", minor: true };
const later = { at: "2026-11-20T00:00Z", label: "Bericht" };

describe("how a chart's marks stand", () => {
  it("is as ever where a chart asks for nothing", () => {
    expect(marksLook(undefined, undefined)).toBeUndefined();
    expect(marksLook([], undefined)).toBeUndefined();
    expect(marksLook([{ at: 0, label: "Neue Website" }], undefined)).toBeUndefined();
    // What a marker did, or a short name, asks for no strip.
    expect(
      marksLook([{ at: 0, label: "Neue Website", short: "Website", value: "+3" }], undefined),
    ).toBeUndefined();
  });

  it("is a strip with names once a marker says whether it counts", () => {
    expect(marksLook([later, { ...later, minor: true }], undefined)).toBe("names");
    expect(marksLook([{ ...later, minor: false }], undefined)).toBe("names");
    expect(marksLook([later], undefined, "under")).toBe("names");
  });

  it("is what the chart says before that", () => {
    expect(marksLook([small], "chips")).toBe("chips");
    expect(marksLook([later], "names")).toBe("names");
  });
});

describe("the plan of a strip", () => {
  it("has a notch for every day, and a chip and a line only for what counts", () => {
    const { strip } = plan([main, small, { ...later, minor: true }]);
    expect(strip.flags.map(({ index }) => index)).toEqual([9, 19]);
    expect(strip.told.map(({ index, markers }) => [index, markers.length])).toEqual([[9, 1]]);
    expect(strip.ruled).toEqual(strip.told);
    // Its chip counts the other one of its day.
    for (const { marks } of strip.chips)
      expect(marks.map(({ markers }) => markers.length)).toEqual([2]);
  });

  it("takes a marker for one that counts unless it says otherwise", () => {
    expect(plan([later]).strip.told).toHaveLength(1);
  });

  it("draws no lines through the plot and no names where more than twelve days count", () => {
    const many = Array.from({ length: MOST_NAMED + 1 }, (_, day) => ({
      at: Date.UTC(2026, 10, 1 + day * 2),
      label: "Neue Website",
    }));
    const { strip } = plan(many);
    expect(strip.told).toHaveLength(MOST_NAMED + 1);
    expect(strip.ruled).toHaveLength(0);
    expect(strip.names).toEqual([{ tiers: NAME_TIERS.map((_, tier) => tier), rows: 0, names: [] }]);
    expect(strip.listed).toBeUndefined();
    expect(plan(many.slice(1)).strip.ruled).toHaveLength(MOST_NAMED);
  });

  it("counts names, of which a day may have several, not days", () => {
    const day = Array.from({ length: MOST_NAMED + 1 }, () => later);
    const { strip } = plan([main, ...day]);
    expect(strip.listed).toBeUndefined();
    expect(strip.names.every(({ names }) => names.length === 0)).toBe(true);
    expect(strip.ruled).toHaveLength(2);
    expect(plan([main, ...day.slice(2)]).strip.listed).toHaveLength(MOST_NAMED);
  });

  it("names nothing where a chart wants the chips alone", () => {
    const { strip } = plan([main, later], { look: "chips" });
    expect(strip.names.flatMap(({ names }) => names)).toHaveLength(0);
    expect(strip.listed).toBeUndefined();
    expect(strip.ruled).toHaveLength(2);
  });

  it("leaves a span without a flag to its ground alone", () => {
    const until = "2026-11-14T00:00Z";
    const { strip } = plan([
      { ...small, until },
      { ...later, until: "2026-11-24T00:00Z", flag: false },
    ]);
    expect(strip.spans.map(({ from, to }) => [from, to])).toEqual([[9, 13]]);
  });

  it("writes a day short, and in the list with its year where there are two", () => {
    const { strip } = plan([main]);
    expect(named(strip)).toBe("10. Nov.");
    expect(strip.listed![0]!.date).toBe("10. Nov.");
    const turn = plan([main], { times: daysFrom(90) }).strip;
    expect(named(turn)).toBe("10. Nov.");
    expect(turn.listed![0]!.date).toBe("10. Nov. 2026");
  });

  it("writes a marker's own day where a point stands for longer", () => {
    // Four weeks to a point, from 1 November on.
    const times = daysFrom(1000).filter((_, day) => day % 28 === 0);
    const { strip } = plan([main, later], { times, interval: "week" });
    expect(strip.told.map(({ index }) => index)).toEqual([0]);
    expect(strip.listed!.map(({ date }) => date)).toEqual(["10. Nov. 2026", "20. Nov. 2026"]);
    expect(strip.told[0]!.markers.map((marker) => strip.dayOf(marker, 0))).toEqual([
      "10. Nov.",
      "20. Nov.",
    ]);
    // What happened on the point's own day, or says no day of its own, is written as the point.
    const first = plan([{ ...main, at: times[0]! }], { times, interval: "week" }).strip;
    expect(first.dayOf(first.told[0]!.markers[0]!, 0)).toBeUndefined();
    expect(named(first)).toBe("1. Nov.");
    // One that says its day keeps it, also on the first of a month; one that says a month has none.
    const months = Array.from({ length: 12 }, (_, month) => Date.UTC(2026, month, 1));
    const dates = (at: string) => {
      const { strip } = plan([{ ...main, at }], { times: months, interval: "month" });
      return [named(strip), strip.dayOf(strip.told[0]!.markers[0]!, strip.told[0]!.index)];
    };
    expect(dates("2026-06-01T00:00Z")).toEqual(["1. Juni", "1. Juni"]);
    expect(dates("2026-06")).toEqual(["Jun", undefined]);
  });

  it("lists the marks of a longer point by their day, and one day's as the caller gave them", () => {
    const months = Array.from({ length: 12 }, (_, month) => Date.UTC(2026, month, 1));
    const given = [
      { at: "2026-10-30", label: "Neue Website" },
      { at: "2026-10-09T18:00Z", label: "Lesung" },
      { at: "2026-10-21", label: "Bericht" },
      { at: "2026-10-09", label: "Suche" },
    ];
    const { strip } = plan(given, { times: months, interval: "month" });
    const [october] = strip.told;
    const labels = (markers: readonly ChartMarker[]) => markers.map(({ label }) => label);
    const byDay = ["Lesung", "Suche", "Bericht", "Neue Website"];
    expect(labels(strip.inOrder(october!.markers))).toEqual(byDay);
    expect(labels(strip.listed!.map(({ marker }) => marker))).toEqual(byDay);
    // The chip shows the symbols of the first ones as given: what explains the figures goes first.
    expect(labels(october!.markers)).toEqual(labels(given));
    // So does the list under a raised chip.
    const clock = { ...chartClock([]), interval: "month" as const, zone: "UTC" };
    const places = placeMarkers(keyMarkers(given), months, clock);
    const raised = raisedDays(places, { times: months, xs: months, clock }, "de-DE");
    expect(labels(raised.inOrder(places.flags[0]!.markers))).toEqual(byDay);
    // A span goes by its first day, also where it is given back to front.
    const back = [given[1]!, { at: "2026-10-28", until: "2026-10-05", label: "Umbau" }];
    const spans = plan(back, { times: months, interval: "month" }).strip;
    expect(labels(spans.inOrder(spans.told[0]!.markers))).toEqual(["Umbau", "Lesung"]);
  });

  it("leaves the marks of a chart of days as they are given", () => {
    // Days without a point fall to the nearest one: the 5th holds two of the week that is missing.
    const times = daysFrom(30).filter((_, day) => day < 5 || day > 10);
    const given = [
      { at: "2026-11-07", label: "Lesung" },
      { at: "2026-11-06", label: "Neue Website" },
    ];
    const { strip } = plan(given, { times });
    expect(strip.told).toHaveLength(1);
    const names = strip.inOrder(strip.told[0]!.markers).map(({ label }) => label);
    expect(names).toEqual(["Lesung", "Neue Website"]);
  });

  it("writes from when to when something lasted, beside its name as well", () => {
    const until = "2026-11-14T00:00Z";
    const { strip } = plan([
      { ...main, until },
      { ...later, until: "2027-01-03T00:00Z" },
    ]);
    const [first, last] = strip.told.map(({ markers }) => markers[0]!);
    expect(strip.dayOf(first!, 9)).toBe("10.–14.\u00a0Nov.");
    // Also where it goes on after the last point, and on any day in between; with the years it is in.
    expect(strip.dayOf(last!, 24)).toBe("20.\u00a0Nov.\u00a02026\u00a0– 3.\u00a0Jan.\u00a02027");
    expect(strip.listed![0]!.date).toBe("10.–14.\u00a0Nov.");
    // Its name says it without the year, as any other: which it is the axis says.
    expect(strip.names.at(-1)!.names.map(({ date }) => date)).toContain("10.–14.\u00a0Nov.");
  });

  it("writes the hours of what lasted a few on a chart of hours", () => {
    const from = Date.UTC(2026, 10, 1);
    const week = Array.from({ length: 7 * 24 }, (_, hour) => from + hour * 3_600_000);
    const outage = { at: "2026-11-02T14:00Z", until: "2026-11-02T16:00Z", label: "Ausfall" };
    const fair = { at: "2026-11-03T00:00Z", until: "2026-11-05T00:00Z", label: "Messe" };
    const dates = (markers: ChartMarker[], times: number[]) => {
      const { strip } = plan(markers, { times, interval: "hour" });
      return strip.listed!.map(({ date }) => date.replaceAll("\u00a0", " "));
    };
    expect(dates([outage, fair], week)).toEqual(["2. Nov., 14:00–16:00 Uhr", "3.–5. Nov."]);
    expect(dates([outage], week.slice(24, 48))).toEqual(["14:00–16:00 Uhr"]);
  });

  it("writes the day it is given over any other", () => {
    const { strip } = plan([main]);
    const [marker] = strip.told[0]!.markers;
    expect(strip.dayOf(marker!, 9)).toBeUndefined();
    expect(strip.dayOf({ ...marker!, on: "Pfingsten" }, 9)).toBe("Pfingsten");
  });

  it("keeps a name off a side without an axis", () => {
    const at = { ...main, at: "2026-11-05T00:00Z", label: "Ein langer Name", minor: false };
    const near = { ...at, at: "2026-11-05T00:00Z" };
    const wide = (before?: number) => plan([at, near], { before }).strip.names.at(-1)!;
    expect(wide().names.length).toBeGreaterThan(0);
    expect(wide(0).names.every(({ before, x }) => !before || x * 1500 > 180)).toBe(true);
  });

  it("is a row higher for each row of names, and low without a chip", () => {
    expect(stripHeight()).toBe(40);
    expect(stripHeight(3)).toBe(100);
    expect(STRIP.bare).toBeLessThan(stripHeight());
  });
});

describe("reading a strip", () => {
  const marks = [2, 5, 9, 20].map((day) => ({
    at: Date.UTC(2026, 10, 1 + day),
    label: "Neue Website",
    minor: day === 5,
  }));
  const { strip, xs } = plan(marks);

  it("takes in every day between the first and the last of a chip", () => {
    expect(daysOf(strip, [2, 9])).toEqual([2, 5, 9]);
    expect(daysOf(strip, [20])).toEqual([20]);
  });

  it("finds the day something happened on that is nearest", () => {
    expect(nearestDay(strip, xs, 0)).toBe(2);
    expect(nearestDay(strip, xs, xs[7]! + 0.001)).toBe(9);
    expect(nearestDay(strip, xs, 1)).toBe(20);
    expect(nearestDay(plan([]).strip, xs, 0.5)).toBeUndefined();
  });

  it("walks from one such day to the next, and stays on the last", () => {
    expect(walkDays(strip, "PageDown", 5)).toBe(9);
    expect(walkDays(strip, "PageUp", 9)).toBe(5);
    expect(walkDays(strip, "PageUp", 7)).toBe(5);
    expect(walkDays(strip, "PageDown", 20)).toBe(20);
    expect(walkDays(strip, "PageUp", 2)).toBe(2);
    // From nowhere: from the end, where a year is read first.
    expect(walkDays(strip, "PageUp", null)).toBe(20);
    expect(walkDays(strip, "PageDown", null)).toBe(20);
    // Read past the last one, or before the first, a day is not given up for one behind it.
    expect(walkDays(strip, "PageDown", 25)).toBe(25);
    expect(walkDays(strip, "PageUp", 0)).toBe(0);
    expect(walkDays(strip, "ArrowLeft", 9)).toBeUndefined();
    expect(walkDays(plan([]).strip, "PageUp", 9)).toBeUndefined();
  });
});
