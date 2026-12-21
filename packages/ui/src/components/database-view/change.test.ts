import { describe, expect, it } from "vitest";

import { formatValueChange, formatValueNumber } from "./database-view-value";
import { changeOf, sortItems } from "./model";
import type { DatabaseItem, DatabaseProperty } from "./types";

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

describe("a number in its format", () => {
  const number = (format: "percent" | "duration", unit?: "ms") =>
    ({ id: "n", label: "N", type: "number", format, unit }) as const;

  it("keeps a tenth of a small share", () => {
    expect(plain(formatValueNumber(number("percent"), 0.0268, "de-DE"))).toBe("2,7 %");
    expect(plain(formatValueNumber(number("percent"), 0.25, "de-DE"))).toBe("25 %");
    expect(plain(formatValueNumber(number("percent"), 0.254, "de-DE"))).toBe("25 %");
  });

  it("writes a length of time from seconds or milliseconds", () => {
    expect(plain(formatValueNumber(number("duration"), 754, "de-DE"))).toBe("12 min 34 s");
    expect(plain(formatValueNumber(number("duration", "ms"), 1480, "de-DE"))).toBe("1,5 s");
    expect(plain(formatValueNumber(number("duration", "ms"), 820, "en-GB"))).toBe("820 ms");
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
