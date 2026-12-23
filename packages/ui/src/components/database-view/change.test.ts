import { describe, expect, it } from "vitest";

import { formatValueChange } from "./database-view-value";
import { changeOf, pointDecimals, sortItems } from "./model";
import { formatDatabaseNumber } from "./number-text";
import type { DatabaseItem, DatabaseNumberProperty, DatabaseProperty } from "./types";

const VIEWS: DatabaseProperty = {
  id: "views",
  label: "Aufrufe",
  type: "number",
  change: { from: "before" },
};
const RATE: DatabaseProperty = { ...VIEWS, format: "percent" };
const COST: DatabaseProperty = {
  ...VIEWS,
  format: "money",
  change: { from: "before", good: "down" },
};
const PLAIN: DatabaseProperty = { id: "views", label: "Aufrufe", type: "number" };

const points = (amount: string) => `${amount} Pkt.`;
/** Intl writes a no-break space before a unit; the tests read it as a plain one. */
const plain = (text: string) => text.replaceAll("\u00a0", " ").replaceAll("\u202f", " ");

describe("a number's change", () => {
  it("is relative to the earlier number", () => {
    const change = changeOf(VIEWS, { views: 1317, before: 2191 });
    expect(change).toMatchObject({ trend: "down", kind: "relative", tone: "negative" });
    expect(change?.amount).toBeCloseTo(-0.3989, 3);
    expect(changeOf(VIEWS, { views: 150, before: 100 })).toMatchObject({
      trend: "up",
      amount: 0.5,
      tone: "positive",
    });
  });

  it("is a difference in points for a share", () => {
    const change = changeOf(RATE, { views: 0.0268, before: 0.034 });
    expect(change).toMatchObject({ trend: "down", kind: "points", tone: "negative" });
    expect(change?.amount).toBeCloseTo(-0.72, 5);
    // A share may rise from nothing: points have no earlier number to divide by.
    expect(changeOf(RATE, { views: 0.02, before: 0 })).toMatchObject({ trend: "up", amount: 2 });
  });

  it("says nothing without an earlier number, or against an earlier 0", () => {
    expect(changeOf(VIEWS, { views: 842 })).toBeUndefined();
    expect(changeOf(VIEWS, { views: 842, before: null })).toBeUndefined();
    expect(changeOf(VIEWS, { views: 5, before: 0 })).toBeUndefined();
    expect(changeOf(VIEWS, { views: null, before: 12 })).toBeUndefined();
    expect(changeOf(VIEWS, { views: Number.NaN, before: 12 })).toBeUndefined();
    expect(changeOf(PLAIN, { views: 5, before: 4 })).toBeUndefined();
  });

  it("is flat where it rounds to nothing", () => {
    expect(changeOf(VIEWS, { views: 1, before: 1 })).toEqual({
      trend: "flat",
      amount: 0,
      kind: "relative",
      tone: "neutral",
    });
    expect(changeOf(VIEWS, { views: 100_004, before: 100_000 })?.trend).toBe("flat");
    expect(changeOf(RATE, { views: 0.0501, before: 0.0498 })?.trend).toBe("flat");
  });

  it("takes its tone from which way is good", () => {
    expect(changeOf(COST, { views: 4.2, before: 5.6 })?.tone).toBe("positive");
    expect(changeOf(COST, { views: 5.6, before: 4.2 })?.tone).toBe("negative");
    const neither: DatabaseProperty = { ...VIEWS, change: { from: "before", good: "none" } };
    expect(changeOf(neither, { views: 5.6, before: 4.2 })).toMatchObject({
      trend: "up",
      tone: "neutral",
    });
  });

  it("is relative to the size of a negative earlier number", () => {
    expect(changeOf(VIEWS, { views: -50, before: -100 })).toMatchObject({
      trend: "up",
      amount: 0.5,
    });
  });
});

describe("a change as it is written", () => {
  it("keeps a decimal under a hundred percent", () => {
    expect(plain(formatValueChange({ amount: -0.3989, kind: "relative" }, "de-DE", points))).toBe(
      "-39,9 %",
    );
    expect(plain(formatValueChange({ amount: 0.42, kind: "relative" }, "de-DE", points))).toBe(
      "+42 %",
    );
    expect(plain(formatValueChange({ amount: 1.564, kind: "relative" }, "de-DE", points))).toBe(
      "+156 %",
    );
    expect(plain(formatValueChange({ amount: 0, kind: "relative" }, "de-DE", points))).toBe("0 %");
  });

  it("writes points with their word", () => {
    expect(formatValueChange({ amount: -0.72, kind: "points" }, "de-DE", points)).toBe("-0,7 Pkt.");
    expect(formatValueChange({ amount: 1.82, kind: "points" }, "en-GB", points)).toBe("+1.8 Pkt.");
  });
});

describe("a change in points", () => {
  const score = (more: Partial<DatabaseNumberProperty> = {}): DatabaseNumberProperty => ({
    id: "views",
    label: "Punktzahl",
    type: "number",
    change: { from: "before", unit: "points" },
    ...more,
  });
  const change = (property: DatabaseProperty, now: number, before: number | null) =>
    changeOf(property, { views: now, before });
  const written = (property: DatabaseProperty, now: number, before: number, locale = "de-DE") => {
    const made = change(property, now, before);
    if (!made) throw new Error("no change");
    return plain(formatValueChange(made, locale, points, pointDecimals(property)));
  };

  it("is the difference itself", () => {
    expect(change(score(), 75, 60)).toEqual({
      trend: "up",
      amount: 15,
      kind: "difference",
      tone: "positive",
    });
    expect(written(score(), 75, 60)).toBe("+15");
    expect(written(score(), 57, 60)).toBe("-3");
  });

  it("is written with the digits the number has", () => {
    expect(written(score(), 75.5, 60.25)).toBe("+15,25");
    expect(written(score(), 75.5, 60.25, "en-US")).toBe("+15.25");
    expect(written(score(), 0.3, 0.1)).toBe("+0,2");
    expect(written(score({ decimals: 1 }), 75, 60)).toBe("+15,0");
    expect(written(score({ decimals: 1 }), 4.6, 4.9)).toBe("-0,3");
    expect(written(score({ decimals: 0 }), 75.4, 60.1)).toBe("+15");
    expect(written(score(), 4200, 1000)).toBe("+3.200");
  });

  it("is there against an earlier 0, which has no percent, but not against none", () => {
    expect(written(score(), 15, 0)).toBe("+15");
    expect(written(score(), 0, 15)).toBe("-15");
    expect(change(score(), 15, null)).toBeUndefined();
    expect(change(VIEWS, 15, 0)).toBeUndefined();
  });

  it("is flat where it is written as nothing", () => {
    expect(change(score({ decimals: 1 }), 4.62, 4.6)).toMatchObject({
      trend: "flat",
      amount: 0,
      tone: "neutral",
    });
    expect(written(score({ decimals: 1 }), 4.62, 4.6)).toBe("0,0");
    expect(change(score(), 0.1 + 0.2, 0.3)?.trend).toBe("flat");
    expect(change(score(), 4.62, 4.6)?.trend).toBe("up");
  });

  it("takes its tone from which way is good, as a change in percent does", () => {
    const errors = score({ change: { from: "before", unit: "points", good: "down" } });
    expect(change(errors, 3, 5)).toMatchObject({ trend: "down", tone: "positive" });
    expect(change(errors, 5, 3)).toMatchObject({ trend: "up", tone: "negative" });
  });

  it("is for a plain number: a share stays in percentage points, the rest in percent", () => {
    expect(change(score({ format: "plain" }), 75, 60)?.kind).toBe("difference");
    expect(written(score({ format: "percent" }), 0.75, 0.6)).toBe("+15 Pkt.");
    expect(written(score({ format: "money" }), 75, 60)).toBe("+25 %");
    expect(written(score({ format: "duration" }), 75, 60)).toBe("+25 %");
  });

  it("stays in percent where nobody asks, or asks for it", () => {
    expect(written(VIEWS, 75, 60)).toBe("+25 %");
    expect(written(score({ change: { from: "before", unit: "percent" } }), 75, 60)).toBe("+25 %");
  });

  it("is sorted by the difference, not by its share", () => {
    const rows: DatabaseItem[] = [
      { id: "small", title: "small", values: { views: 12, before: 6 } },
      { id: "large", title: "large", values: { views: 90, before: 60 } },
      { id: "fell", title: "fell", values: { views: 50, before: 60 } },
      { id: "from-none", title: "from-none", values: { views: 15, before: 0 } },
      { id: "new", title: "new", values: { views: 70 } },
    ];
    const order = (property: DatabaseProperty) =>
      sortItems(rows, [property], { property: "views", direction: "desc", by: "change" }).map(
        ({ id }) => id,
      );
    expect(order(score())).toEqual(["large", "from-none", "small", "fell", "new"]);
    expect(order(VIEWS)).toEqual(["small", "large", "fell", "from-none", "new"]);
  });
});

describe("a number in its format", () => {
  const number = (format: "percent" | "duration", unit?: "ms") =>
    ({ id: "n", label: "N", type: "number", format, unit }) as const;

  it("keeps a tenth of a small share", () => {
    expect(plain(formatDatabaseNumber(0.0268, { ...number("percent"), locale: "de-DE" }))).toBe(
      "2,7 %",
    );
    expect(plain(formatDatabaseNumber(0.25, { ...number("percent"), locale: "de-DE" }))).toBe(
      "25 %",
    );
    expect(plain(formatDatabaseNumber(0.254, { ...number("percent"), locale: "de-DE" }))).toBe(
      "25 %",
    );
  });

  it("writes a length of time from seconds or milliseconds", () => {
    expect(plain(formatDatabaseNumber(754, { ...number("duration"), locale: "de-DE" }))).toBe(
      "12 min 34 s",
    );
    expect(
      plain(formatDatabaseNumber(1480, { ...number("duration", "ms"), locale: "de-DE" })),
    ).toBe("1,5 s");
    expect(plain(formatDatabaseNumber(820, { ...number("duration", "ms"), locale: "en-GB" }))).toBe(
      "820 ms",
    );
  });
});

describe("sorting by the change", () => {
  const item = (id: string, views: number | null, before: number | null): DatabaseItem => ({
    id,
    title: id,
    values: { views, before },
  });
  const items = [
    item("rose", 150, 100),
    item("new", 842, null),
    item("fell", 60, 100),
    item("none", null, null),
    item("same", 100, 100),
  ];
  const ids = (direction: "asc" | "desc", by?: "change") =>
    sortItems(items, [VIEWS], { property: "views", direction, by }).map(({ id }) => id);

  it("puts the biggest drop first, and what has no change last", () => {
    expect(ids("asc", "change")).toEqual(["fell", "same", "rose", "new", "none"]);
    expect(ids("desc", "change")).toEqual(["rose", "same", "fell", "new", "none"]);
  });

  it("sorts by the number without it", () => {
    expect(ids("asc")).toEqual(["fell", "same", "rose", "new", "none"]);
    expect(ids("desc")).toEqual(["new", "rose", "same", "fell", "none"]);
  });
});
