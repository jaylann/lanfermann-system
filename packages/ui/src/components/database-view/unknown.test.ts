import { describe, expect, it, vi } from "vitest";

import { columnRooms, textRoom } from "./column-room";
import { formatValueChange } from "./database-view-value";
import {
  changeOf,
  gatherUnknown,
  matchesFilters,
  pointDecimals,
  sortItems,
  unknownOf,
  visibleItems,
} from "./model";
import { formatDatabaseNumber } from "./number-text";
import { readNumber } from "./property-editor";
import type { DatabaseItem, DatabaseNumberProperty, DatabaseValue } from "./types";

const plain = (text: string) => text.replaceAll(/\s/g, " ");
const FEW = { word: "zu wenige", reason: "Unter 10 Klicks im Zeitraum" };
const rate: DatabaseNumberProperty = {
  id: "rate",
  label: "Klickrate",
  type: "number",
  format: "percent",
  readOnly: true,
  change: { from: "davor" },
  unknown: ({ values }) => (values.grund === "wenige" ? FEW : null),
};
const page = (
  id: string,
  value: DatabaseValue,
  more: DatabaseItem["values"] = {},
): DatabaseItem => ({
  id,
  title: id,
  values: { rate: value, ...more },
});
const few = (id: string, value: DatabaseValue = null) => page(id, value, { grund: "wenige" });

describe("unknownOf", () => {
  it("says why a number is missing", () => {
    expect(unknownOf(rate, few("a"))).toEqual(FEW);
    expect(unknownOf(rate, { id: "a", title: "A", values: { grund: "wenige" } })).toEqual(FEW);
    expect(unknownOf(rate, few("a", Number.NaN))).toEqual(FEW);
  });

  it("is not asked where there is a number, a 0 too", () => {
    const unknown = vi.fn(() => FEW);
    for (const value of [0, -0, 0.0008]) {
      expect(unknownOf({ ...rate, unknown }, page("a", value))).toBeUndefined();
    }
    expect(unknown).not.toHaveBeenCalled();
  });

  it("waits while the number is on its way", () => {
    expect(unknownOf(rate, { ...few("a"), pending: ["rate"] })).toBeUndefined();
    expect(unknownOf(rate, { ...few("a"), pending: ["klicks"] })).toEqual(FEW);
  });

  it("is nothing where the page has no word", () => {
    expect(unknownOf(rate, page("a", null))).toBeUndefined();
    expect(unknownOf({ ...rate, unknown: undefined }, few("a"))).toBeUndefined();
    expect(unknownOf({ id: "rate", label: "Rate", type: "text" }, few("a"))).toBeUndefined();
  });
});

describe("gatherUnknown", () => {
  const NONE = { word: "k. A.", reason: "Wird nicht gemessen" };
  const SILENT = { word: "k. A.", reason: "Die Quelle hat nicht geantwortet" };
  const said = (id: string, unknown: typeof FEW | null): DatabaseNumberProperty => ({
    id,
    label: id,
    type: "number",
    unknown: () => unknown,
  });
  const record: DatabaseItem = { id: "a", title: "a", values: { known: 0 } };
  const gathered = (properties: DatabaseNumberProperty[]) =>
    gatherUnknown(properties, record).map(({ unknown, properties: of }) => [
      unknown,
      of.map(({ id }) => id),
    ]);

  it("puts values with the same word and reason together, in the order they come in", () => {
    expect(
      gathered([said("a", NONE), said("b", FEW), said("known", NONE), said("c", NONE)]),
    ).toEqual([
      [NONE, ["a", "c"]],
      [FEW, ["b"]],
    ]);
  });

  it("keeps the same word for another reason apart, and another word for the same reason", () => {
    const other = { ...NONE, word: "fehlt" };
    expect(gathered([said("a", NONE), said("b", SILENT), said("c", other)])).toEqual([
      [NONE, ["a"]],
      [SILENT, ["b"]],
      [other, ["c"]],
    ]);
  });

  it("is empty where nothing is unknown", () => {
    expect(gathered([said("known", NONE), said("empty", null)])).toEqual([]);
  });
});

describe("a view with unknown numbers", () => {
  const items = [
    few("wenige"),
    page("null", 0),
    page("leer", null),
    page("hoch", 0.02, { davor: 0.01 }),
    page("klein", 0.0004, { davor: 0.0008 }),
  ];
  const ids = (direction: "asc" | "desc", by?: "change") =>
    sortItems(items, [rate], { property: "rate", direction, by }).map(({ id }) => id);

  it("sorts them last in both directions, with the empty ones", () => {
    expect(ids("asc")).toEqual(["null", "klein", "hoch", "wenige", "leer"]);
    expect(ids("desc")).toEqual(["hoch", "klein", "null", "wenige", "leer"]);
  });

  it("sorts them last by the change as well, whatever the earlier number", () => {
    const [first, ...rest] = items;
    const known = { ...first!, values: { ...first!.values, davor: 0.5 } };
    const by = (direction: "asc" | "desc") =>
      sortItems([known, ...rest], [{ ...rate, decimals: 2 }], {
        property: "rate",
        direction,
        by: "change",
      }).map(({ id }) => id);
    expect(by("asc")).toEqual(["klein", "hoch", "wenige", "null", "leer"]);
    expect(by("desc")).toEqual(["hoch", "klein", "wenige", "null", "leer"]);
  });

  it("filters them as empty", () => {
    const empty = [{ property: "rate", values: [null] }];
    expect(items.filter((item) => matchesFilters(item, [rate], empty)).map(({ id }) => id)).toEqual(
      ["wenige", "leer"],
    );
  });

  it("passes over their word and their reason in the search", () => {
    const found = (query: string) =>
      visibleItems([few("a"), page("b", 0), page("c", null)], [rate], {}, query).map(
        ({ id }) => id,
      );
    expect(found("a")).toEqual(["a"]);
    expect(found("zu wenige")).toEqual([]);
    expect(found("zeitraum")).toEqual([]);
  });

  it("finds a path by „/a“, and not every n/a", () => {
    const none = { ...rate, unknown: () => ({ word: "n/a", reason: "Not measured" }) };
    const items = [page("home", null), page("/about", null), page("/team", 0.1)];
    expect(visibleItems(items, [none], {}, "/a").map(({ id }) => id)).toEqual(["/about"]);
  });

  it("keeps its column as wide as the word", () => {
    const room = (item: DatabaseItem, property = rate) =>
      columnRooms({ locale: "de-DE", points: (amount) => `${amount} Pkt.` })(property, [item]);
    expect(room(few("a"))).toBeGreaterThanOrEqual(textRoom(FEW.word) + 8);
    expect(room(few("a"))).toBe(room(few("a"), { ...rate, readOnly: false }));
    expect(room(page("a", null))).toBeLessThanOrEqual(1);
    expect(room(few("a", 0))).toBe(room(page("a", 0)));
    expect(room({ ...few("a"), pending: ["rate"] })).toBe(
      room({ ...page("a", null), pending: ["rate"] }),
    );
  });
});

describe("decimals", () => {
  const write = (more: Partial<DatabaseNumberProperty>, value: number, locale = "de-DE") =>
    plain(formatDatabaseNumber(value, { ...more, locale }));

  it("writes a share with exactly as many as asked for", () => {
    const two = { format: "percent", decimals: 2 } as const;
    expect(write(two, 0.0008)).toBe("0,08 %");
    expect(write(two, 0.0008, "en-GB")).toBe("0.08%");
    expect(write(two, 0.0004)).toBe("0,04 %");
    expect(write(two, 0.005)).toBe("0,50 %");
    expect(write(two, 0.9995)).toBe("99,95 %");
    expect(write(two, 0)).toBe("0,00 %");
    expect(write(two, 0.12)).toBe("12,00 %");
  });

  it("changes nothing where none are given", () => {
    expect(write({ format: "percent" }, 0.0008)).toBe("0,1 %");
    expect(write({ format: "percent" }, 0.254)).toBe("25 %");
    expect(write({ format: "money" }, 1234.5)).toBe("1.234,50 €");
    expect(write({}, 8.4371)).toBe("8,437");
  });

  it("holds for a plain number and an amount", () => {
    expect(write({ decimals: 1 }, 8.4371)).toBe("8,4");
    expect(write({ decimals: 1 }, 6)).toBe("6,0");
    expect(write({ decimals: 1 }, 1250, "en-GB")).toBe("1,250.0");
    expect(write({ decimals: 0 }, 6.1)).toBe("6");
    expect(write({ format: "money", decimals: 0 }, 117_074.4)).toBe("117.074 €");
    expect(write({ format: "money", decimals: 4 }, 0.0042)).toBe("0,0042 €");
    expect(write({ format: "money", decimals: 4 }, 2)).toBe("2,0000 €");
  });

  it("holds for the seconds of a length of time under a minute", () => {
    const load = { format: "duration", unit: "ms", decimals: 1 } as const;
    expect(write(load, 2000)).toBe("2,0 s");
    expect(write(load, 1230)).toBe("1,2 s");
    expect(write(load, 1230, "en-GB")).toBe("1.2 s");
    expect(write(load, 940)).toBe("0,9 s");
    expect(write(load, 20)).toBe("< 0,1 s");
    expect(write(load, 0)).toBe("0,0 s");
    expect(write(load, 754_000)).toBe("12 min 34 s");
    expect(write({ format: "duration", decimals: 0 }, 2.4)).toBe("2 s");
    expect(write({ format: "duration" }, 2)).toBe("2 s");
  });

  it("writes a 0 for a 0 alone: what is too small for its last decimal says so", () => {
    expect(write({ format: "percent" }, 0.0004)).toBe("< 0,1 %");
    expect(write({ format: "percent", decimals: 2 }, 0.00004)).toBe("< 0,01 %");
    expect(write({ format: "percent", decimals: 2 }, 0.00004, "en-GB")).toBe("< 0.01%");
    expect(write({ format: "percent", decimals: 0 }, 0.004)).toBe("< 1 %");
    expect(write({}, 0.0004)).toBe("< 0,001");
    expect(write({ decimals: 0 }, 0.4)).toBe("< 1");
    expect(write({ format: "money" }, 0.004)).toBe("< 0,01 €");
    expect(write({ format: "money", decimals: 0 }, 0.4)).toBe("< 1 €");
    expect(write({ format: "money", currency: "JPY" }, 0.4)).toBe("< 1 ¥");
  });

  it("rounds as before from half of the last decimal on", () => {
    expect(write({ format: "percent" }, 0.0005)).toBe("0,1 %");
    expect(write({ format: "percent", decimals: 2 }, 0.00005)).toBe("0,01 %");
    expect(write({ format: "money" }, 0.005)).toBe("0,01 €");
  });

  it("says the same of a number just below 0", () => {
    expect(write({ format: "percent", decimals: 2 }, -0.00004)).toBe("> -0,01 %");
    expect(write({ decimals: 1 }, -0.04)).toBe("> -0,1");
  });

  it("writes 0 for what adding floats leaves of one, and never a minus before it", () => {
    for (const format of ["plain", "percent"] as const) {
      const sign = format === "percent" ? " %" : "";
      for (const none of [0, -0, 0.1 + 0.2 - 0.3, 0.3 - 0.1 - 0.2]) {
        expect(write({ format }, none)).toBe(`0${sign}`);
        expect(write({ format, decimals: 2 }, none)).toBe(`0,00${sign}`);
      }
    }
  });

  it("writes the change of a share as finely, and at least to a tenth", () => {
    const change = (decimals: number | undefined, now: number, before: number) => {
      const property = { ...rate, decimals };
      const made = changeOf(property, { rate: now, davor: before });
      if (!made) throw new Error("no change");
      const text = formatValueChange(
        made,
        "de-DE",
        (amount) => `${amount} Pkt.`,
        pointDecimals(property),
      );
      return [made.trend, text];
    };
    expect(change(undefined, 0.0008, 0.0004)).toEqual(["flat", "0 Pkt."]);
    expect(change(2, 0.0008, 0.0004)).toEqual(["up", "+0,04 Pkt."]);
    expect(change(2, 0.00081, 0.0008)).toEqual(["flat", "0,00 Pkt."]);
    expect(change(2, 0.012, 0.007)).toEqual(["up", "+0,50 Pkt."]);
    expect(change(0, 0.052, 0.05)).toEqual(["up", "+0,2 Pkt."]);
  });
});

describe("readNumber", () => {
  it("reads a share typed with its sign, without a float's long tail", () => {
    expect(readNumber("0,08 %", "de-DE", true)).toBe(0.0008);
    expect(readNumber("0,07%", "de-DE", true)).toBe(0.0007);
    expect(readNumber("0.08%", "en-GB", true)).toBe(0.0008);
    expect(readNumber("-1.250,5\u00a0%", "de-DE", true)).toBe(-12.505);
    expect(readNumber("%", "de-DE", true)).toBeNull();
  });

  it("reads one without the sign as the share itself", () => {
    expect(readNumber("0,0008", "de-DE", true)).toBe(0.0008);
    expect(readNumber("30 %", "de-DE")).toBe(30);
  });
});
