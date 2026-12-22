import { afterEach, describe, expect, it, vi } from "vitest";

import { firstDayOfWeek, weekByHour } from "./week";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A week whose every cell says where it stands: weekday (0 Monday) times 100 plus the hour. */
const placed = Array.from({ length: 7 }, (_, weekday) =>
  Array.from({ length: 24 }, (_, hour) => weekday * 100 + hour),
);

describe("the first day of the week", () => {
  it("is Monday in German and Sunday in American English", () => {
    expect(firstDayOfWeek("de")).toBe(1);
    expect(firstDayOfWeek("de-DE")).toBe(1);
    expect(firstDayOfWeek("en-US")).toBe(7);
  });

  it("is Monday for a tag that cannot be read", () => {
    expect(firstDayOfWeek("not a tag!")).toBe(1);
  });

  it("falls back to the locale's region where the engine knows no week", () => {
    // A `Locale` without `getWeekInfo` or `weekInfo`, as Firefox has; its likely region is
    // what the tag names, or the United States for a bare `en`.
    class BareLocale {
      constructor(readonly tag: string) {}
      maximize() {
        const [, region] = this.tag.split("-");
        return { region: region ?? (this.tag === "en" ? "US" : undefined) };
      }
    }
    vi.stubGlobal("Intl", { Locale: BareLocale });
    expect(firstDayOfWeek("en-US")).toBe(7);
    expect(firstDayOfWeek("en")).toBe(7);
    expect(firstDayOfWeek("pt-BR")).toBe(7);
    expect(firstDayOfWeek("ja-JP")).toBe(7);
    expect(firstDayOfWeek("ar-EG")).toBe(6);
    expect(firstDayOfWeek("de-DE")).toBe(1);
    expect(firstDayOfWeek("en-GB")).toBe(1);
    expect(firstDayOfWeek("de")).toBe(1);
  });

  it("is Monday where neither the week nor the region can be known", () => {
    class BlankLocale {
      constructor(readonly tag: string) {}
    }
    vi.stubGlobal("Intl", { Locale: BlankLocale });
    expect(firstDayOfWeek("en-US")).toBe(1);
  });
});

describe("a week by hour", () => {
  it("has seven rows from Monday in German, and 24 hours", () => {
    const { rows, columns } = weekByHour(placed, { locale: "de-DE" });
    expect(rows.map((row) => row.label)).toEqual(["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]);
    expect(rows[0]?.name).toBe("Montag");
    expect(rows[6]?.name).toBe("Sonntag");
    expect(rows[0]?.values).toHaveLength(24);
    expect(rows[1]?.values[14]).toBe(114);
    expect(columns).toHaveLength(24);
    expect(columns[14]?.name).toBe("14 Uhr");
  });

  it("names every third hour, without the word after it, and says every hour in full", () => {
    const { columns } = weekByHour(placed, { locale: "de-DE" });
    expect(columns.map((column) => column.label)).toEqual(
      Array.from({ length: 24 }, (_, hour) => (hour % 3 === 0 ? String(hour) : "")),
    );
    expect(columns.every((column) => column.name)).toBe(true);
    expect(new Set(columns.map((column) => column.key)).size).toBe(24);
  });

  it("turns the rows to the first day asked for, keeping each day's values", () => {
    const { rows, columns } = weekByHour(placed, {
      locale: "en-US",
      firstDay: 7,
      labelEvery: 6,
    });
    expect(rows.map((row) => row.label)).toEqual(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
    expect(rows[0]?.values[0]).toBe(600);
    expect(rows[1]?.values[0]).toBe(0);
    expect(columns.map((column) => column.label).filter(Boolean)).toEqual([
      "12 AM",
      "6 AM",
      "12 PM",
      "6 PM",
    ]);
  });

  it("starts on the locale's day when none is asked for", () => {
    expect(weekByHour(placed, { locale: "en-US" }).rows[0]?.label).toBe("Sun");
    expect(weekByHour(placed).rows[0]?.label).toBe("Mo");
  });

  it("leaves a day or an hour it was not given as not yet counted", () => {
    const { rows } = weekByHour([[1, 2]], { locale: "de-DE" });
    expect(rows[0]?.values.slice(0, 3)).toEqual([1, 2, null]);
    expect(rows[1]?.values.every((value) => value === null)).toBe(true);
  });
});

describe("a week by hour while the reader's zone changes under an open page", () => {
  const machine = process.env.TZ;
  afterEach(() => {
    if (machine === undefined) delete process.env.TZ;
    else process.env.TZ = machine;
  });

  it.each(["de-DE", "en-US"])("keeps the names of its days and hours in %s", (locale) => {
    const written = ["America/New_York", "Asia/Tokyo", "America/New_York"].map((zone) => {
      process.env.TZ = zone;
      expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
      return weekByHour(placed, { locale, firstDay: 1, labelEvery: 1 });
    });
    const [first] = written;
    expect(first?.rows[0]?.name).toBe(locale === "de-DE" ? "Montag" : "Monday");
    expect(first?.columns[9]?.name).toBe(locale === "de-DE" ? "9 Uhr" : "9 AM");
    expect(first?.columns[0]?.label).toBe(locale === "de-DE" ? "0" : "12 AM");
    for (const each of written) expect(each).toEqual(first);
  });
});
