import { describe, expect, it } from "vitest";

import { firstDated, firstShown, matchHint } from "./database-view-search-dock";
import type { DatabaseSection } from "./model";
import { CUSTOMER, KIND, PROPERTIES, STATUS, TAGS } from "./story-data";
import { REVIEW_PROPERTIES } from "./story-rating";
import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

describe("matchHint", () => {
  const item: DatabaseItem = {
    id: "a1",
    title: "Esstisch abschleifen",
    values: { status: "arbeit", art: "moebel", hinweise: ["eilt"], kunde: "Familie Brandl" },
  };
  const view = (patch: Partial<DatabaseViewConfig>): DatabaseViewConfig => ({
    id: "v",
    label: "Liste",
    type: "list",
    ...patch,
  });
  /** The hint in a word: an option's name, or the stars of how many there are. */
  const hintOf = (...args: Parameters<typeof matchHint>): string | undefined => {
    const hint = matchHint(...args);
    return hint?.type === "rating" ? `${hint.value}/${hint.max ?? 5}` : hint?.option.label;
  };

  it("is the option of the property the view is grouped by", () => {
    expect(hintOf(item, PROPERTIES, view({ groupBy: "status", shown: ["art"] }))).toBe("In Arbeit");
  });

  it("is the first shown status or select where the view is not grouped by one", () => {
    expect(hintOf(item, PROPERTIES, view({ shown: ["kunde", "art", "status"] }))).toBe("Möbel");
    // Grouped by a multi-select: its options are several, so the next one speaks.
    expect(hintOf(item, PROPERTIES, view({ groupBy: "hinweise", shown: ["status"] }))).toBe(
      "In Arbeit",
    );
  });

  it("reads every property in order where the view names none", () => {
    expect(hintOf(item, [CUSTOMER, KIND, STATUS], view({}))).toBe("Möbel");
  });

  it("is nothing where no status or select holds a value", () => {
    const bare: DatabaseItem = { id: "a2", title: "Neu", values: { status: null } };
    expect(hintOf(bare, PROPERTIES, view({ groupBy: "status" }))).toBeUndefined();
    expect(hintOf(item, [CUSTOMER, TAGS], view({}))).toBeUndefined();
    // An id no option has is no hint.
    const stray: DatabaseItem = { id: "a3", title: "Alt", values: { status: "weg" } };
    expect(hintOf(stray, [STATUS], view({}))).toBeUndefined();
  });

  describe("of a rating", () => {
    const TEN: DatabaseProperty = { id: "zehn", label: "Von zehn", type: "rating", max: 10 };
    const review = (values: DatabaseItem["values"]): DatabaseItem => ({
      id: "r",
      title: "Kruste wie früher",
      values,
    });
    const five = review({ sterne: 5, ware: "brot", antwort: "fertig" });

    it("is the stars where the view is grouped by them, whatever it shows first", () => {
      const grouped = view({ groupBy: "sterne", shown: ["antwort", "sterne"] });
      expect(hintOf(five, REVIEW_PROPERTIES, grouped)).toBe("5/5");
    });

    it("is what stands first among the stars, the statuses and the selects shown", () => {
      expect(hintOf(five, REVIEW_PROPERTIES, view({ shown: ["von", "sterne", "ware"] }))).toBe(
        "5/5",
      );
      expect(hintOf(five, REVIEW_PROPERTIES, view({ shown: ["antwort", "sterne"] }))).toBe(
        "Beantwortet",
      );
      expect(hintOf(five, REVIEW_PROPERTIES, view({ groupBy: "antwort" }))).toBe("Beantwortet");
      expect(hintOf(five, REVIEW_PROPERTIES, view({}))).toBe("5/5");
    });

    it("keeps an average and the number of stars there are", () => {
      expect(hintOf(review({ zehn: 4.6 }), [TEN], view({}))).toBe("4.6/10");
      // No star of five is an answer, not a missing one.
      expect(hintOf(review({ zehn: 0 }), [TEN], view({}))).toBe("0/10");
    });

    it("is the next value where a record has no stars, and nothing where it has none", () => {
      const shown = view({ groupBy: "sterne", shown: ["sterne", "antwort"] });
      for (const sterne of [null, NaN, "5"]) {
        expect(hintOf(review({ sterne, antwort: "offen" }), REVIEW_PROPERTIES, shown)).toBe(
          "Offen",
        );
      }
      expect(hintOf(review({ antwort: "offen" }), REVIEW_PROPERTIES, shown)).toBe("Offen");
      expect(hintOf(review({ sterne: null }), REVIEW_PROPERTIES, shown)).toBeUndefined();
    });
  });
});

describe("firstShown", () => {
  const item = (id: string): DatabaseItem => ({ id, title: id, values: {} });
  const section = (key: string, ids: string[]): DatabaseSection => ({
    key,
    group: null,
    items: ids.map(item),
  });

  it("takes the records group by group, as the view shows them", () => {
    const found = firstShown([section("a", ["x", "y"]), section("b", ["z"])], 5);
    expect(found.map((each) => each.id)).toEqual(["x", "y", "z"]);
  });

  it("stops at the limit", () => {
    const found = firstShown([section("a", ["x", "y"]), section("b", ["z"])], 2);
    expect(found.map((each) => each.id)).toEqual(["x", "y"]);
    expect(firstShown([section("a", ["x"])], 0)).toEqual([]);
  });

  it("takes a record that stands in two groups once", () => {
    const found = firstShown([section("maria", ["x", "y"]), section("jonas", ["x", "z"])], 5);
    expect(found.map((each) => each.id)).toEqual(["x", "y", "z"]);
  });

  it("is empty where nothing is shown", () => {
    expect(firstShown([], 5)).toEqual([]);
    expect(firstShown([section("a", [])], 5)).toEqual([]);
  });
});

describe("firstDated", () => {
  const on = (id: string, termin: string | null): DatabaseItem => ({
    id,
    title: id,
    values: { termin },
  });
  const items = [
    on("gone-early", "2026-12-01"),
    on("later", "2026-12-20T09:00"),
    on("none", null),
    on("today-noon", "2026-12-17T12:00"),
    on("gone-late", "2026-12-16T18:00"),
    on("today", "2026-12-17"),
  ];
  const ids = (limit: number) =>
    firstDated(items, "termin", "2026-12-17", limit).map(({ item }) => item.id);

  it("lists what lies ahead first, the nearest first, then what has gone by, the latest first", () => {
    expect(ids(10)).toEqual(["today", "today-noon", "later", "gone-late", "gone-early", "none"]);
  });

  it("stops at the limit", () => {
    expect(ids(2)).toEqual(["today", "today-noon"]);
  });

  it("gives each match its day, and none to a record without a date", () => {
    const found = firstDated(items, "termin", "2026-12-17", 10);
    expect(found.find(({ item }) => item.id === "later")?.day).toBe("2026-12-20");
    expect(found.find(({ item }) => item.id === "none")?.day).toBeNull();
  });
});
