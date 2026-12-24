import { describe, expect, it } from "vitest";

import {
  type ChartMarker,
  flagLook,
  hasFlag,
  placeMarkers,
  sayMarked,
  stretchEnd,
} from "./markers";
import { type ChartClock, type TimeInterval, toTime } from "./time";

/** The clock of a chart read where the test runs. */
const local = (interval: TimeInterval): ChartClock => ({ interval, zone: undefined, read: toTime });

const day = (year: number, month: number, date: number, hours = 0, minutes = 0) =>
  new Date(year, month - 1, date, hours, minutes).getTime();

/** Ten days, 10 to 19 November 2026. */
const tenDays = Array.from({ length: 10 }, (_, index) => day(2026, 11, 10 + index));
const months = [day(2026, 9, 1), day(2026, 10, 1), day(2026, 11, 1)];
const weeks = [day(2026, 11, 2), day(2026, 11, 9), day(2026, 11, 16)];

const mark = (at: ChartMarker["at"], rest: Partial<ChartMarker> = {}): ChartMarker => ({
  at,
  label: typeof at === "string" ? at : String(at),
  ...rest,
});

const flagsOf = (places: ReturnType<typeof placeMarkers>) =>
  places.flags.map(({ index, markers }) => [index, markers.map((marker) => marker.label)]);

describe("the stretch a point stands for", () => {
  it("runs to the next one on the calendar", () => {
    expect(stretchEnd(day(2026, 11, 14, 9), "hour")).toBe(day(2026, 11, 14, 10));
    expect(stretchEnd(day(2026, 11, 14), "day")).toBe(day(2026, 11, 15));
    expect(stretchEnd(day(2026, 11, 9), "week")).toBe(day(2026, 11, 16));
    expect(stretchEnd(day(2026, 1, 1), "month")).toBe(day(2026, 2, 1));
    expect(stretchEnd(day(2026, 2, 1), "month")).toBe(day(2026, 3, 1));
    expect(stretchEnd(day(2026, 1, 1), "year")).toBe(day(2027, 1, 1));
  });

  it("keeps a day a day across the change to summer time", () => {
    // Wherever the tests run, the next local midnight is the end, 23 or 25 hours on.
    expect(stretchEnd(day(2026, 3, 29), "day")).toBe(day(2026, 3, 30));
    expect(stretchEnd(day(2026, 10, 25), "day")).toBe(day(2026, 10, 26));
  });
});

describe("grouping markers by the chart's interval", () => {
  it("puts everything of one day on that day's point, whatever the hour", () => {
    const places = placeMarkers(
      [
        mark(day(2026, 11, 14, 0, 5), { label: "Version 2.3" }),
        mark(day(2026, 11, 14, 23, 50), { label: "Pressebericht" }),
        mark("2026-11-15", { label: "Preis gesenkt" }),
      ],
      tenDays,
      local("day"),
    );
    expect(flagsOf(places)).toEqual([
      [4, ["Version 2.3", "Pressebericht"]],
      [5, ["Preis gesenkt"]],
    ]);
  });

  it("groups a whole month on a chart of months, and a week on one of weeks", () => {
    const byMonth = placeMarkers(
      [mark("2026-10-03"), mark("2026-10-31"), mark("2026-11-01")],
      months,
      local("month"),
    );
    expect(flagsOf(byMonth)).toEqual([
      [1, ["2026-10-03", "2026-10-31"]],
      [2, ["2026-11-01"]],
    ]);

    const byWeek = placeMarkers(
      [mark("2026-11-09"), mark("2026-11-15"), mark("2026-11-16")],
      weeks,
      local("week"),
    );
    expect(flagsOf(byWeek)).toEqual([
      [1, ["2026-11-09", "2026-11-15"]],
      [2, ["2026-11-16"]],
    ]);
  });

  it("orders flags from left to right and keeps the caller's order inside one", () => {
    const places = placeMarkers(
      [
        mark("2026-11-18", { label: "b" }),
        mark("2026-11-11", { label: "c" }),
        mark("2026-11-18", { label: "a" }),
      ],
      tenDays,
      local("day"),
    );
    expect(flagsOf(places)).toEqual([
      [1, ["c"]],
      [8, ["b", "a"]],
    ]);
  });

  it("gives a day no point stands for to the nearest point", () => {
    // The 13th and 14th are missing: the 13th is nearer the 12th, the 14th nearer the 15th.
    const gappy = tenDays.filter((_, index) => index !== 3 && index !== 4);
    const places = placeMarkers([mark("2026-11-13"), mark("2026-11-14")], gappy, local("day"));
    expect(flagsOf(places)).toEqual([
      [2, ["2026-11-13"]],
      [3, ["2026-11-14"]],
    ]);
  });
});

describe("points further apart than one unit", () => {
  it("stand for as many units as they stand apart: a quarter on a chart read by month", () => {
    const quarters = [day(2026, 1, 1), day(2026, 4, 1), day(2026, 7, 1), day(2026, 10, 1)];
    const places = placeMarkers(
      [
        mark("2026-03-01", { label: "März" }),
        mark("2026-06-30", { label: "Juni" }),
        mark("2026-11-15", { label: "November" }),
        mark("2027-01-01", { label: "Danach" }),
      ],
      quarters,
      local("month"),
    );
    expect(flagsOf(places)).toEqual([
      [0, ["März"]],
      [1, ["Juni"]],
      [3, ["November"]],
    ]);
  });

  it("hold six hours where the points stand six hours apart", () => {
    const sixHourly = [0, 6, 12, 18].map((hours) => day(2026, 11, 18, hours));
    const places = placeMarkers(
      [
        mark(day(2026, 11, 18, 5, 30), { label: "früh" }),
        mark(day(2026, 11, 18, 23), { label: "spät" }),
      ],
      sixHourly,
      local("hour"),
    );
    expect(flagsOf(places)).toEqual([
      [0, ["früh"]],
      [3, ["spät"]],
    ]);
  });
});

describe("points that are not at the start of their unit", () => {
  it("stand for the unit that holds them, and a month never runs into the next", () => {
    // Evening points, as a month written at midnight UTC reads west of Greenwich: the first is
    // January's, the second February's, as their labels say.
    const evenings = [day(2026, 1, 31, 19), day(2026, 2, 28, 19)];
    const places = placeMarkers(
      [
        mark("2026-01-05", { label: "Kursstart" }),
        mark("2026-02-10", { label: "Preise angepasst" }),
        mark("2026-03-02", { label: "März" }),
      ],
      evenings,
      local("month"),
    );
    expect(flagsOf(places)).toEqual([
      [0, ["Kursstart"]],
      [1, ["Preise angepasst"]],
    ]);
    expect(stretchEnd(day(2026, 1, 31, 19), "month")).toBe(day(2026, 2, 1));
  });
});

describe("markers outside the data's range", () => {
  it("are not drawn, before the first point or after the last one's stretch", () => {
    const places = placeMarkers(
      [
        mark(day(2026, 11, 9, 23, 59), { label: "before" }),
        mark(day(2026, 11, 10), { label: "first" }),
        mark(day(2026, 11, 19, 23, 59), { label: "last" }),
        mark(day(2026, 11, 20), { label: "after" }),
        mark("no date at all", { label: "unreadable" }),
      ],
      tenDays,
      local("day"),
    );
    expect(flagsOf(places)).toEqual([
      [0, ["first"]],
      [9, ["last"]],
    ]);
  });

  it("are none on a chart without points", () => {
    const places = placeMarkers([mark("2026-11-14")], [], local("day"));
    expect(places.flags).toEqual([]);
    expect(places.at(0)).toEqual([]);
  });
});

describe("spans", () => {
  const whole = { startsBefore: false, endsAfter: false };

  it("cover their points, both ends included, and flag where they start", () => {
    const campaign = mark("2026-11-12", { until: "2026-11-15", label: "Herbstkampagne" });
    const places = placeMarkers([campaign], tenDays, local("day"));
    expect(places.spans).toEqual([{ from: 2, to: 5, marker: campaign, ...whole }]);
    expect(flagsOf(places)).toEqual([[2, ["Herbstkampagne"]]]);
    expect(places.at(1)).toEqual([]);
    expect(places.at(2)).toEqual([campaign]);
    expect(places.at(5)).toEqual([campaign]);
    expect(places.at(6)).toEqual([]);
  });

  it("are cut to the range, and left out where they miss it", () => {
    const early = mark("2026-11-01", { until: "2026-11-11", label: "early" });
    const late = mark("2026-11-18", { until: "2026-12-31", label: "late" });
    const before = mark("2026-10-01", { until: "2026-11-09", label: "before" });
    const places = placeMarkers([early, late, before], tenDays, local("day"));
    expect(places.spans).toEqual([
      { from: 0, to: 1, marker: early, startsBefore: true, endsAfter: false },
      { from: 8, to: 9, marker: late, startsBefore: false, endsAfter: true },
    ]);
  });

  it("read the same with their ends the wrong way round", () => {
    const backwards = mark("2026-11-15", { until: "2026-11-12" });
    expect(placeMarkers([backwards], tenDays, local("day")).spans).toEqual([
      { from: 2, to: 5, marker: backwards, ...whole },
    ]);
  });

  it("share a flag with a moment on their first point, and list it on every point", () => {
    const release = mark("2026-11-12", { label: "Version 2.3" });
    const campaign = mark("2026-11-12", { until: "2026-11-14", label: "Kampagne" });
    const press = mark("2026-11-13", { label: "Pressebericht" });
    const places = placeMarkers([release, campaign, press], tenDays, local("day"));
    expect(flagsOf(places)).toEqual([
      [2, ["Version 2.3", "Kampagne"]],
      [3, ["Pressebericht"]],
    ]);
    expect(places.at(3)).toEqual([campaign, press]);
  });

  it("go without a flag where they say so, and still lie over every point", () => {
    const period = mark("2026-11-12", { until: "2026-11-14", label: "Zeitraum", flag: false });
    const places = placeMarkers([period], tenDays, local("day"));
    expect(places.spans).toEqual([{ from: 2, to: 4, marker: period, ...whole }]);
    expect(places.flags).toEqual([]);
    expect(places.at(2)).toEqual([period]);
    expect(places.at(4)).toEqual([period]);
  });

  it("leave the flag on their first point to what happened there, and are named after it", () => {
    const period = mark("2026-11-12", { until: "2026-11-14", quiet: true, flag: false });
    const release = mark("2026-11-12", { label: "Version 2.3", tone: 2 });
    const places = placeMarkers([period, release], tenDays, local("day"));
    expect(places.flags).toEqual([{ index: 2, markers: [release], moments: [release] }]);
    expect(places.at(2)).toEqual([release, period]);
  });

  it("have a flag with it left out, or true; a moment has one whatever it says", () => {
    const spans = [mark("2026-11-11", { until: "2026-11-12", flag: true })];
    const moments = [mark("2026-11-15", { flag: false }), mark("2026-11-17", { flag: false })];
    const unread = mark("2026-11-18", { until: "bald", flag: false });
    const places = placeMarkers([...spans, ...moments, unread], tenDays, local("day"));
    expect(places.flags.map(({ index }) => index)).toEqual([1, 5, 7, 8]);
    for (const marker of [...spans, ...moments, unread]) expect(hasFlag(marker)).toBe(true);
  });

  it("are a moment where their end cannot be read", () => {
    const places = placeMarkers([mark("2026-11-12", { until: "bald" })], tenDays, local("day"));
    expect(places.spans).toEqual([]);
    expect(flagsOf(places)).toEqual([[2, ["2026-11-12"]]]);
  });
});

describe("what the keys say of a day", () => {
  const release = mark("2026-11-12", { kind: "Release", label: "Version 2.3", value: "+620 €" });
  const interview = mark("2026-11-12", { label: "Interview" });
  const period = mark("2026-11-10", { until: "2026-11-19", label: "Zeitraum", flag: false });

  it("sets a period without a flag apart from what happened", () => {
    expect(sayMarked([release, interview, period], "Ereignisse")).toEqual([
      "Ereignisse: Release: Version 2.3 (+620 €), Interview",
      "Zeitraum",
    ]);
  });

  it("names the period alone where nothing happened, and nothing of an empty day", () => {
    expect(sayMarked([period], "Ereignisse")).toEqual(["Ereignisse: Zeitraum"]);
    expect(sayMarked([interview], "Ereignisse")).toEqual(["Ereignisse: Interview"]);
    expect(sayMarked([], "Ereignisse")).toEqual([]);
  });
});

describe("the look of a flag", () => {
  it("is quiet only where every marker is, and toned only where all share the tone", () => {
    expect(flagLook([mark(1, { quiet: true }), mark(2, { quiet: true })]).quiet).toBe(true);
    expect(flagLook([mark(1, { quiet: true }), mark(2)]).quiet).toBe(false);
    expect(flagLook([mark(1, { tone: 2 }), mark(2, { tone: 2 })]).tone).toBe(2);
    expect(flagLook([mark(1, { tone: 2 }), mark(2, { tone: 3 })]).tone).toBeUndefined();
    expect(flagLook([mark(1, { tone: "muted" }), mark(2)]).tone).toBeUndefined();
  });
});
