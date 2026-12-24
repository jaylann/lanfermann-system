import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

import { de, en } from "@/locale/messages";

import {
  dateFormatter,
  formatClock,
  formatDate,
  formatDuration,
  formatMoney,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  numberFormatter,
  toTime,
} from "./format";

/** Intl writes a no-break space before a unit; the tests read it as a plain one. */
const plain = (text: string) => text.replaceAll(" ", " ").replaceAll(" ", " ");

const at = (year: number, month: number, date: number, hours = 0, minutes = 0) =>
  new Date(year, month - 1, date, hours, minutes).getTime();

describe("numbers", () => {
  it("writes German numbers", () => {
    expect(formatNumber(1234.5)).toBe("1.234,5");
    expect(formatNumber(12_480, { minimumFractionDigits: 2 })).toBe("12.480,00");
  });

  it("never writes a minus before what rounds to zero", () => {
    expect(formatNumber(-0.0001, { maximumFractionDigits: 2 })).toBe("0");
    expect(plain(formatMoney(-0.001))).toBe("0,00 €");
    expect(plain(formatPercent(-0.001))).toBe("0 %");
    expect(formatNumber(-3)).toBe("-3");
  });

  it("writes money with cents, or whole where asked", () => {
    expect(plain(formatMoney(1234.5))).toBe("1.234,50 €");
    expect(plain(formatMoney(117_074, { maximumFractionDigits: 0 }))).toBe("117.074 €");
    expect(plain(formatMoney(12, { currency: "USD" }))).toBe("12,00 $");
  });

  it("takes a percent as a share", () => {
    expect(plain(formatPercent(0.38))).toBe("38 %");
    expect(plain(formatPercent(0.998, { maximumFractionDigits: 1 }))).toBe("99,8 %");
    expect(plain(formatPercent(0.12, { signDisplay: "exceptZero" }))).toBe("+12 %");
  });

  it("writes in another language when asked", () => {
    expect(formatNumber(1234.5, { locale: "en-US" })).toBe("1,234.5");
    expect(formatNumber(1234.5, { locale: new Intl.Locale("en-US") })).toBe("1,234.5");
  });

  it("keeps one format per kind", () => {
    expect(numberFormatter("de-DE", { style: "percent" })).toBe(
      numberFormatter("de-DE", { style: "percent" }),
    );
  });
});

describe("dates", () => {
  it("writes a German date", () => {
    expect(formatDate(new Date(2026, 10, 30, 14, 5))).toBe("30. Nov. 2026");
    expect(formatDate(at(2026, 3, 1))).toBe("1. März 2026");
    expect(formatDate("2026-11-30T14:05:00+01:00", { timeZone: "Europe/Berlin" })).toBe(
      "30. Nov. 2026",
    );
  });

  it("writes in another language when asked", () => {
    expect(formatDate(new Date(2026, 10, 30), { locale: "en-US" })).toBe("Nov 30, 2026");
    expect(formatDate("2026-11-30", { locale: new Intl.Locale("en-US") })).toBe("Nov 30, 2026");
  });

  it("writes the time of day when asked", () => {
    const moment = Date.UTC(2026, 10, 30, 13, 5);
    expect(formatDate(moment, { withTime: true, timeZone: "Europe/Berlin" })).toBe(
      "30. Nov. 2026, 14:05",
    );
  });

  it("writes a date without a time as that day in every time zone", () => {
    expect(formatDate("2026-11-30")).toBe("30. Nov. 2026");
    for (const timeZone of ["America/Los_Angeles", "UTC", "Pacific/Kiritimati"]) {
      expect(formatDate("2026-11-30", { timeZone })).toBe("30. Nov. 2026");
      expect(formatDate("2026-11-30", { timeZone, withTime: true })).toBe("30. Nov. 2026");
    }
  });

  it("reads a time written without a zone in the time zone it is given", () => {
    for (const timeZone of ["America/Los_Angeles", "UTC", "Pacific/Kiritimati"]) {
      expect(formatDate("2026-11-30T14:05", { timeZone, withTime: true })).toBe(
        "30. Nov. 2026, 14:05",
      );
    }
  });

  it("writes a moment as the day it falls on in the time zone it is given", () => {
    // 23:30 in UTC is half past midnight in Berlin and the afternoon in Los Angeles.
    const late = Date.UTC(2026, 10, 30, 23, 30);
    expect(formatDate(late, { timeZone: "UTC" })).toBe("30. Nov. 2026");
    expect(formatDate(late, { timeZone: "Europe/Berlin" })).toBe("1. Dez. 2026");
    expect(formatDate("2026-12-01T00:30:00+01:00", { timeZone: "America/Los_Angeles" })).toBe(
      "30. Nov. 2026",
    );
  });

  it("says nothing for what is no date", () => {
    expect(formatDate("kein Datum")).toBe("");
    expect(formatDate("2026-02-30")).toBe("");
    expect(formatDate(Number.NaN)).toBe("");
  });
});

describe("relative time", () => {
  const now = at(2026, 11, 21, 14, 0);
  const said = (value: number, options = {}) => formatRelativeTime(value, { now, ...options });

  it("says a moment under a minute away in words", () => {
    expect(said(now - 20_000)).toBe("gerade eben");
    expect(said(now)).toBe("gerade eben");
    expect(said(now + 20_000)).toBe("gleich");
  });

  it("counts minutes under an hour, never rounding up to the next", () => {
    expect(said(at(2026, 11, 21, 13, 55))).toBe("vor 5 Minuten");
    expect(said(now - 59 * 60_000 - 59_000)).toBe("vor 59 Minuten");
    expect(said(at(2026, 11, 21, 14, 5))).toBe("in 5 Minuten");
    expect(said(at(2026, 11, 21, 13, 55), { style: "short" })).toBe("vor 5 Min.");
  });

  it("counts hours within the day", () => {
    expect(said(at(2026, 11, 21, 10, 30))).toBe("vor 3 Stunden");
    expect(said(at(2026, 11, 21, 0, 5))).toBe("vor 13 Stunden");
    expect(said(at(2026, 11, 21, 18, 0))).toBe("in 4 Stunden");
  });

  it("counts days by the calendar", () => {
    const night = at(2026, 11, 21, 1, 0);
    expect(formatRelativeTime(at(2026, 11, 20, 22, 0), { now: night })).toBe("gestern");
    // Under an hour it is still minutes, across midnight too.
    expect(formatRelativeTime(at(2026, 11, 20, 23, 50), { now: at(2026, 11, 21, 0, 30) })).toBe(
      "vor 40 Minuten",
    );
    expect(said(at(2026, 11, 19, 9, 0))).toBe("vorgestern");
    expect(said(at(2026, 11, 18, 9, 0))).toBe("vor 3 Tagen");
    expect(said(at(2026, 11, 15, 9, 0))).toBe("vor 6 Tagen");
    expect(said(at(2026, 11, 22, 9, 0))).toBe("morgen");
    expect(said(at(2026, 11, 24, 9, 0))).toBe("in 3 Tagen");
  });

  it("writes the date from a week on, with the year when it is another", () => {
    expect(said(at(2026, 11, 14, 9, 0))).toBe("14. Nov.");
    expect(formatRelativeTime(at(2026, 12, 20), { now: at(2027, 1, 2, 10) })).toBe("20. Dez. 2026");
    expect(formatRelativeTime(at(2026, 12, 31, 22), { now: at(2027, 1, 2, 10) })).toBe(
      "vorgestern",
    );
  });

  it("does not miscount the day the clocks change", () => {
    // 29 March 2026 has 23 hours in Central Europe.
    expect(formatRelativeTime(at(2026, 3, 28, 22), { now: at(2026, 3, 29, 12) })).toBe("gestern");
    const berlin = { timeZone: "Europe/Berlin" };
    expect(
      formatRelativeTime(Date.UTC(2026, 2, 28, 21), { now: Date.UTC(2026, 2, 29, 10), ...berlin }),
    ).toBe("gestern");
  });

  it("takes a day of the calendar as that day in the time zone it is given", () => {
    for (const timeZone of ["America/Los_Angeles", "UTC", "Pacific/Kiritimati"]) {
      const options = { now: "2026-11-30T12:00", timeZone };
      expect(formatRelativeTime("2026-11-29", options)).toBe("gestern");
      expect(formatRelativeTime("2026-12-01", options)).toBe("morgen");
      expect(formatRelativeTime("2026-11-20", options)).toBe("20. Nov.");
    }
  });

  it("counts the days in the time zone it is given", () => {
    // 21:00 and 00:30 in Berlin, two days; 20:00 and 23:30 in UTC, one.
    const now = Date.UTC(2026, 10, 20, 23, 30);
    const then = Date.UTC(2026, 10, 20, 20, 0);
    expect(formatRelativeTime(then, { now, timeZone: "Europe/Berlin" })).toBe("gestern");
    expect(formatRelativeTime(then, { now, timeZone: "UTC" })).toBe("vor 3 Stunden");
  });

  it("takes its words, and another language's own", () => {
    expect(said(now - 1000, { justNow: "soeben" })).toBe("soeben");
    expect(said(now + 1000, { soon: "sofort" })).toBe("sofort");
    expect(said(now - 1000, { locale: "en", justNow: "a moment ago" })).toBe("a moment ago");
    expect(said(at(2026, 11, 20, 9), { locale: "en-US" })).toBe("yesterday");
    // A language the kit has no table for says what `Intl` says, both ways.
    const french = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" }).format(0, "second");
    expect(said(now - 1000, { locale: "fr-FR" })).toBe(french);
    expect(said(now + 1000, { locale: "fr-FR" })).toBe(french);
  });

  it("says under a minute in the words of the locale table", () => {
    expect(said(now - 1000, { locale: "en-US" })).toBe(en.relativeTime.justNow);
    expect(said(now + 1000, { locale: "en-US" })).toBe(en.relativeTime.soon);
    expect(en.relativeTime).toEqual({ justNow: "just now", soon: "soon" });
    expect(said(now - 1000, { locale: new Intl.Locale("en-GB") })).toBe("just now");
    expect(said(now + 1000, { locale: "de-AT" })).toBe(de.relativeTime.soon);
    expect(said(now - 1000)).toBe(de.relativeTime.justNow);
    // A minute on, the words are `Intl`'s again.
    expect(said(now - 60_000, { locale: "en-US" })).toBe("1 minute ago");
  });

  it("reads ISO strings and says nothing for what is no moment", () => {
    expect(formatRelativeTime("2026-11-20", { now })).toBe("gestern");
    expect(toTime("2026-11-20")).toBe(at(2026, 11, 20));
    // A month or a year without a day starts at local midnight too, not at midnight in UTC.
    expect(toTime("2026-11")).toBe(at(2026, 11, 1));
    expect(toTime("2026")).toBe(at(2026, 1, 1));
    expect(formatRelativeTime("kein Datum", { now })).toBe("");
  });
});

describe("formatClock", () => {
  it("writes minutes and seconds under an hour", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(42_000)).toBe("0:42");
    expect(formatClock(59_000)).toBe("0:59");
    expect(formatClock(60_000)).toBe("1:00");
    expect(formatClock(12 * 60_000 + 5000)).toBe("12:05");
    expect(formatClock(3_599_000)).toBe("59:59");
  });

  it("counts whole seconds down", () => {
    expect(formatClock(59_999)).toBe("0:59");
    expect(formatClock(999)).toBe("0:00");
  });

  it("puts the hours in front from an hour on", () => {
    expect(formatClock(3_600_000)).toBe("1:00:00");
    expect(formatClock(3_723_000)).toBe("1:02:03");
    expect(formatClock(36_000_000)).toBe("10:00:00");
  });

  it("reads a negative span and what is no number as the start", () => {
    expect(formatClock(-5000)).toBe("0:00");
    expect(formatClock(Number.NaN)).toBe("0:00");
    expect(formatClock(Number.POSITIVE_INFINITY)).toBe("0:00");
  });
});

describe("formatDuration", () => {
  const nb = "\u00a0";
  it("writes a span in its two largest units", () => {
    expect(formatDuration(3)).toBe(`3${nb}s`);
    expect(formatDuration(42)).toBe(`42${nb}s`);
    expect(formatDuration(720)).toBe(`12${nb}min`);
    expect(formatDuration(754)).toBe(`12${nb}min 34${nb}s`);
    expect(formatDuration(3900)).toBe(`1${nb}h 5${nb}min`);
    expect(formatDuration(187_200)).toBe(`2${nb}d 4${nb}h`);
  });

  it("keeps a tenth under ten seconds and milliseconds under one", () => {
    expect(formatDuration(2.4)).toBe(`2,4${nb}s`);
    expect(formatDuration(2.4, { locale: "en-GB" })).toBe(`2.4${nb}s`);
    expect(formatDuration(0.85)).toBe(`850${nb}ms`);
    expect(formatDuration(0.9996)).toBe(`1${nb}s`);
    expect(formatDuration(9.97)).toBe(`10${nb}s`);
  });

  it("rounds to the smaller unit before it splits", () => {
    expect(formatDuration(59.7)).toBe(`1${nb}min`);
    expect(formatDuration(3570)).toBe(`1${nb}h`);
    expect(formatDuration(3599)).toBe(`1${nb}h`);
    expect(formatDuration(86_399)).toBe(`1${nb}d`);
  });

  it("keeps the seconds' decimals where they are asked for", () => {
    const write = (seconds: number, decimals: number) => formatDuration(seconds, { decimals });
    expect(write(2, 1)).toBe(`2,0${nb}s`);
    expect(write(1.23, 1)).toBe(`1,2${nb}s`);
    expect(write(42, 1)).toBe(`42,0${nb}s`);
    expect(write(0.95, 2)).toBe(`0,95${nb}s`);
    expect(write(2.4, 0)).toBe(`2${nb}s`);
    expect(formatDuration(2, { decimals: 1, locale: "en-GB" })).toBe(`2.0${nb}s`);
  });

  it("does not write what is too short for them as nothing", () => {
    expect(formatDuration(0.02, { decimals: 1 })).toBe(`<${nb}0,1${nb}s`);
    expect(formatDuration(0.4, { decimals: 0 })).toBe(`<${nb}1${nb}s`);
    expect(formatDuration(0, { decimals: 1 })).toBe(`0,0${nb}s`);
    expect(formatDuration(-5, { decimals: 1 })).toBe(`0,0${nb}s`);
  });

  it("stays in two whole units from a minute on, with decimals or without", () => {
    expect(formatDuration(59.94, { decimals: 1 })).toBe(`59,9${nb}s`);
    expect(formatDuration(59.96, { decimals: 1 })).toBe(`1${nb}min`);
    expect(formatDuration(59.96, { decimals: 2 })).toBe(`59,96${nb}s`);
    for (const seconds of [60, 60.4, 754, 3599, 3900, 187_200]) {
      expect(formatDuration(seconds, { decimals: 1 })).toBe(formatDuration(seconds));
    }
  });

  it("writes nothing below zero", () => {
    expect(formatDuration(0)).toBe(`0${nb}s`);
    expect(formatDuration(-5)).toBe(`0${nb}s`);
    expect(formatDuration(Number.NaN)).toBe(`0${nb}s`);
  });
});

describe("the spaces of a date, whichever ICU writes it", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const range = [new Date(Date.UTC(2026, 11, 21)), new Date(Date.UTC(2026, 11, 27))] as const;
  const versions = { plain: " ", thin: "\u2009", "narrow no-break": "\u202f" };

  it.each(Object.entries(versions))("are plain where ICU writes %s ones", async (_name, space) => {
    /** What another ICU would write, in each of the four ways to ask it. */
    class OtherFormat extends Intl.DateTimeFormat {
      override format() {
        return `9:30${space}AM`;
      }
      override formatToParts(): Intl.DateTimeFormatPart[] {
        return [{ type: "literal", value: space }];
      }
      override formatRange() {
        return `Dec 21${space}–${space}27`;
      }
      override formatRangeToParts(): Intl.DateTimeRangeFormatPart[] {
        return [{ type: "literal", value: `${space}–${space}`, source: "shared" }];
      }
    }
    vi.stubGlobal("Intl", Object.create(Intl, { DateTimeFormat: { value: OtherFormat } }));
    vi.resetModules();
    const { dateFormatter: formatter } = await import("./format");
    const written = formatter("en-US");
    expect(written.format(range[0])).toBe("9:30 AM");
    expect(written.formatToParts(range[0])).toEqual([{ type: "literal", value: " " }]);
    expect(written.formatRange(...range)).toBe("Dec 21 – 27");
    expect(written.formatRangeToParts(...range)).toEqual([
      { type: "literal", value: " – ", source: "shared" },
    ]);
  });

  it("are plain in what this runtime writes, in German and in English", () => {
    const options = { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" } as const;
    const across = [new Date(Date.UTC(2026, 11, 28)), new Date(Date.UTC(2027, 0, 3))] as const;
    const german = dateFormatter("de-DE", options);
    expect(german.formatRange(...range)).toBe("21.–27. Dez. 2026");
    expect(german.formatRange(...across)).toBe("28. Dez. 2026 – 3. Jan. 2027");
    const english = dateFormatter("en-US", options);
    expect(english.formatRange(...range)).toBe("Dec 21 – 27, 2026");
    expect(english.formatRange(...across)).toBe("Dec 28, 2026 – Jan 3, 2027");
    expect(formatDate("2026-11-30T14:05", { locale: "en-US", withTime: true })).toBe(
      "Nov 30, 2026, 02:05 PM",
    );
  });

  it("leave a number's own spaces alone", () => {
    expect(formatPercent(0.38)).toBe("38\u00a0%");
    expect(formatNumber(1234567, { locale: "fr-FR" })).toBe("1\u202f234\u202f567");
  });

  it("can be written without the formatter, as `Intl` allows", () => {
    const months = dateFormatter("de-DE", { month: "long", timeZone: "UTC" });
    // eslint-disable-next-line @typescript-eslint/unbound-method -- that it is bound is the point
    expect(range.map(months.format)).toEqual(["Dezember", "Dezember"]);
  });

  it("come from this one place: nothing else in the library makes a format for dates", () => {
    const src = fileURLToPath(new URL("..", import.meta.url));
    const own = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file) && !/\.(test|stories)\.tsx?$|story-/.test(file))
      .filter((file) =>
        /Intl\.DateTimeFormat\(|\.toLocale(?:Date|Time)String\(/.test(
          readFileSync(`${src}/${file}`, "utf8"),
        ),
      );
    expect(own.sort()).toEqual([
      // Reads the numbers of a time zone, and writes nothing.
      "internal/wall-time.ts",
      // „14:05“ in a window that is never drawn on a server.
      "slides/player/views/presenter.tsx",
    ]);
  });
});
