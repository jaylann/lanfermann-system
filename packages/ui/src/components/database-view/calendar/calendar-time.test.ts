import { describe, expect, it } from "vitest";

import type { DatabaseItem } from "../types";
import {
  addDays,
  daysBetween,
  daysInSight,
  entriesByDay,
  inSight,
  isDay,
  isoWeek,
  momentOf,
  monthFrom,
  monthInSight,
  monthTop,
  monthWeeks,
  onDay,
  startOfWeek,
  stepPeriod,
  timeOfMinutes,
  valueOf,
  weekdayOf,
  weekFrom,
} from "./calendar-time";
import { periodTitle } from "./calendar-words";

const item = (id: string, termin: string | null): DatabaseItem => ({
  id,
  title: id,
  values: { termin },
});

describe("days", () => {
  it("knows a day that exists from one that does not", () => {
    expect(isDay("2026-12-21")).toBe(true);
    expect(isDay("2026-02-30")).toBe(false);
    expect(isDay("21.12.2026")).toBe(false);
    expect(isDay(null)).toBe(false);
  });

  it("counts days across months, years and clock changes", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    // The night the clocks go forward in Germany: still one day.
    expect(addDays("2026-03-28", 1)).toBe("2026-03-29");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30");
    expect(daysBetween("2026-12-17", "2027-01-04")).toBe(18);
  });

  it("starts a week on Monday", () => {
    expect(weekdayOf("2026-12-21")).toBe(0);
    expect(weekdayOf("2026-12-20")).toBe(6);
    expect(startOfWeek("2026-12-17")).toBe("2026-12-14");
    expect(startOfWeek("2026-12-14")).toBe("2026-12-14");
  });

  it("numbers weeks as ISO 8601 does", () => {
    expect(isoWeek("2026-12-17")).toBe(51);
    expect(isoWeek("2026-12-31")).toBe(53);
    expect(isoWeek("2027-01-03")).toBe(53);
    expect(isoWeek("2027-01-04")).toBe(1);
    expect(isoWeek("2024-12-30")).toBe(1);
  });
});

describe("monthWeeks", () => {
  it("holds every week with a day of the month, and no other", () => {
    const december = monthWeeks("2026-12-17");
    expect(december).toHaveLength(5);
    expect(december[0]?.[0]).toBe("2026-11-30");
    expect(december.at(-1)?.[6]).toBe("2027-01-03");
  });

  it("is four weeks for a February that starts on a Monday, six where a month starts late", () => {
    expect(monthWeeks("2027-02-10")).toHaveLength(4);
    expect(monthWeeks("2026-08-10")).toHaveLength(6);
  });
});

describe("periods", () => {
  it("steps by a month, a week or a day", () => {
    expect(stepPeriod("month", "2026-12-17", 1)).toBe("2027-01-17");
    expect(stepPeriod("week", "2026-12-17", -1)).toBe("2026-12-10");
    expect(stepPeriod("day", "2026-12-31", 1)).toBe("2027-01-01");
  });

  it("keeps the month's last day where the next month is shorter", () => {
    expect(stepPeriod("month", "2027-01-31", 1)).toBe("2027-02-28");
    expect(stepPeriod("month", "2027-03-31", -1)).toBe("2027-02-28");
  });

  it("says which days are drawn", () => {
    expect(daysInSight("month", "2026-12-17")).toEqual({ from: "2026-11-30", to: "2027-01-03" });
    expect(daysInSight("week", "2026-12-17")).toEqual({ from: "2026-12-14", to: "2026-12-20" });
    expect(daysInSight("day", "2026-12-17")).toEqual({ from: "2026-12-17", to: "2026-12-17" });
  });

  it("counts a month's own days as in sight, not its neighbours'", () => {
    expect(inSight("month", "2026-12-17", "2026-12-01")).toBe(true);
    expect(inSight("month", "2026-12-17", "2026-11-30")).toBe(false);
    expect(inSight("week", "2026-12-17", "2026-12-20")).toBe(true);
    expect(inSight("week", "2026-12-17", "2026-12-21")).toBe(false);
  });

  it("writes a period's title", () => {
    const week = (number: number) => `KW ${number}`;
    expect(periodTitle("month", "2026-12-17", "de-DE", week)).toBe("Dezember 2026");
    expect(periodTitle("day", "2026-12-17", "de-DE", week)).toBe("Donnerstag, 17. Dezember 2026");
    expect(periodTitle("week", "2026-12-17", "de-DE", week)).toMatch(
      /^14\..*20\. Dez\. 2026 · KW 51$/,
    );
  });

  it("keeps a week where two fingers left it, for as long as the day is among its seven", () => {
    expect(weekFrom("2026-12-17")).toBe("2026-12-14");
    expect(weekFrom("2026-12-17", null)).toBe("2026-12-14");
    expect(weekFrom("2026-12-17", "2026-12-16")).toBe("2026-12-16");
    expect(weekFrom("2026-12-22", "2026-12-16")).toBe("2026-12-16");
    // A day before or after the seven is shown in its own week, from Monday.
    expect(weekFrom("2026-12-23", "2026-12-16")).toBe("2026-12-21");
    expect(weekFrom("2026-12-15", "2026-12-16")).toBe("2026-12-14");
    expect(weekFrom("2026-12-17", "kein Tag")).toBe("2026-12-14");
  });

  it("draws a week from the day it starts on", () => {
    expect(daysInSight("week", "2026-12-17", "2026-12-16")).toEqual({
      from: "2026-12-16",
      to: "2026-12-22",
    });
    expect(inSight("week", "2026-12-17", "2026-12-22", "2026-12-16")).toBe(true);
    expect(inSight("week", "2026-12-17", "2026-12-15", "2026-12-16")).toBe(false);
    // A month and a day have no first day of their own.
    expect(daysInSight("day", "2026-12-17", "2026-12-16")).toEqual({
      from: "2026-12-17",
      to: "2026-12-17",
    });
    expect(inSight("month", "2026-12-17", "2026-12-01", "2026-12-16")).toBe(true);
  });

  it("starts a month's rows at its first week, or so that the day is in sight", () => {
    expect(monthTop("2026-12-17", 5)).toBe("2026-11-30");
    expect(monthTop("2026-12-31", 5)).toBe("2026-11-30");
    // Three rows do not reach the 31st from the month's first week: its week is the last row.
    expect(monthTop("2026-12-31", 3)).toBe("2026-12-14");
    expect(monthTop("2026-12-17", 1)).toBe("2026-12-14");
    // August 2026 has six weeks; five rows end a week before the 31st.
    expect(monthTop("2026-08-31", 5)).toBe("2026-08-03");
  });

  it("keeps a month's rows where the scroll left them while the day is in one of them", () => {
    expect(monthFrom("2026-12-17", 5)).toBe("2026-11-30");
    expect(monthFrom("2026-12-17", 5, "2026-12-14")).toBe("2026-12-14");
    expect(monthFrom("2027-01-17", 5, "2026-12-14")).toBe("2026-12-14");
    expect(monthFrom("2027-01-18", 5, "2026-12-14")).toBe("2026-12-28");
    expect(monthFrom("2026-12-13", 5, "2026-12-14")).toBe("2026-11-30");
    // Rows start on a Monday.
    expect(monthFrom("2026-12-17", 5, "2026-12-16")).toBe("2026-11-30");
  });

  it("names a scrolled month after the month that fills most of its rows", () => {
    expect(monthInSight("2026-11-30", 5)).toBe("2026-12");
    // 14 December to 17 January: eighteen days of December, seventeen of January.
    expect(monthInSight("2026-12-14", 5)).toBe("2026-12");
    expect(monthInSight("2026-12-21", 5)).toBe("2027-01");
    expect(monthInSight("2026-12-28", 5)).toBe("2027-01");
    // One row with four days of December and three of January.
    expect(monthInSight("2026-12-28", 1)).toBe("2026-12");
  });

  it("draws a month as the rows in sight where they are told", () => {
    expect(daysInSight("month", "2026-12-17", "2026-12-14", 5)).toEqual({
      from: "2026-12-14",
      to: "2027-01-17",
    });
    expect(daysInSight("month", "2026-12-17", null, 6)).toEqual({
      from: "2026-11-30",
      to: "2027-01-10",
    });
    expect(inSight("month", "2026-12-17", "2027-01-10", "2026-12-14", 5)).toBe(true);
    expect(inSight("month", "2026-12-17", "2026-12-01", "2026-12-14", 5)).toBe(false);
  });

  it("names a week's days, and its number only while they are one calendar week", () => {
    const week = (number: number) => `KW ${number}`;
    const title = (first: string | undefined, short = false) =>
      periodTitle("week", "2026-12-17", "de-DE", week, short, first);
    expect(title("2026-12-14")).toMatch(/^14\..*20\. Dez\. 2026 · KW 51$/);
    expect(title("2026-12-16")).toMatch(/^16\..*22\. Dez\. 2026$/);
    expect(title("2026-12-16")).not.toContain("KW");
    expect(title(undefined, true)).toMatch(/^14\..*20\. Dez\. · KW 51$/);
    expect(title("2026-12-16", true)).toMatch(/^16\..*22\. Dez\.$/);
    // The number is the week's own, also where the day shown is given as another.
    expect(periodTitle("week", "2027-01-03", "de-DE", week, false, "2026-12-28")).toMatch(
      /2027 · KW 53$/,
    );
  });
});

describe("date values", () => {
  it("reads a day, and a day with a time", () => {
    expect(momentOf("2026-12-17")).toEqual({ day: "2026-12-17", time: null });
    expect(momentOf("2026-12-17T09:30")).toEqual({ day: "2026-12-17", time: "09:30" });
  });

  it("reads nothing from what is no date", () => {
    expect(momentOf(null)).toBeNull();
    expect(momentOf("")).toBeNull();
    expect(momentOf("2026-12-17T")).toBeNull();
    expect(momentOf("2026-12-17T25:00")).toBeNull();
    expect(momentOf("2026-12-17T09:30T10:00")).toBeNull();
    expect(momentOf(["2026-12-17"])).toBeNull();
  });

  it("keeps the time when a value moves to another day", () => {
    expect(onDay("2026-12-17T09:30", "2026-12-21")).toBe("2026-12-21T09:30");
    expect(onDay("2026-12-17", "2026-12-21")).toBe("2026-12-21");
    expect(onDay(null, "2026-12-21")).toBe("2026-12-21");
  });

  it("writes a value from its parts, the time kept within the day", () => {
    expect(valueOf("2026-12-17", "09:30")).toBe("2026-12-17T09:30");
    expect(valueOf("2026-12-17", null)).toBe("2026-12-17");
    expect(timeOfMinutes(9 * 60 + 15)).toBe("09:15");
    expect(timeOfMinutes(-5)).toBe("00:00");
    expect(timeOfMinutes(24 * 60 + 5)).toBe("23:59");
  });
});

describe("entriesByDay", () => {
  it("puts records on their days and sets those without a date apart", () => {
    const { byDay, undated } = entriesByDay(
      [item("a", "2026-12-17T10:00"), item("b", null), item("c", "2026-12-18"), item("d", "x")],
      "termin",
    );
    expect([...byDay.keys()]).toEqual(["2026-12-17", "2026-12-18"]);
    expect(undated.map((one) => one.id)).toEqual(["b", "d"]);
  });

  it("orders a day: those without a time first, then by time, equals as given", () => {
    const { byDay } = entriesByDay(
      [
        item("late", "2026-12-17T15:00"),
        item("early", "2026-12-17T07:15"),
        item("day", "2026-12-17"),
        item("early2", "2026-12-17T07:15"),
        item("day2", "2026-12-17"),
      ],
      "termin",
    );
    expect(byDay.get("2026-12-17")?.map((entry) => entry.item.id)).toEqual([
      "day",
      "day2",
      "early",
      "early2",
      "late",
    ]);
  });
});
