import { describe, expect, it } from "vitest";

import { firstDated, firstShown, matchHint } from "./database-view-search-dock";
import type { DatabaseSection } from "./model";
import { CUSTOMER, KIND, PROPERTIES, STATUS, TAGS } from "./story-data";
import type { DatabaseItem, DatabaseViewConfig } from "./types";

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

  it("is the option of the property the view is grouped by", () => {
    const hint = matchHint(item, PROPERTIES, view({ groupBy: "status", shown: ["art"] }));
    expect(hint?.label).toBe("In Arbeit");
  });

  it("is the first shown status or select where the view is not grouped by one", () => {
    expect(matchHint(item, PROPERTIES, view({ shown: ["kunde", "art", "status"] }))?.label).toBe(
      "Möbel",
    );
    // Grouped by a multi-select: its options are several, so the next one speaks.
    expect(
      matchHint(item, PROPERTIES, view({ groupBy: "hinweise", shown: ["status"] }))?.label,
    ).toBe("In Arbeit");
  });

  it("reads every property in order where the view names none", () => {
    expect(matchHint(item, [CUSTOMER, KIND, STATUS], view({}))?.label).toBe("Möbel");
  });

  it("is nothing where no status or select holds a value", () => {
    const bare: DatabaseItem = { id: "a2", title: "Neu", values: { status: null } };
    expect(matchHint(bare, PROPERTIES, view({ groupBy: "status" }))).toBeUndefined();
    expect(matchHint(item, [CUSTOMER, TAGS], view({}))).toBeUndefined();
    // An id no option has is no hint.
    const stray: DatabaseItem = { id: "a3", title: "Alt", values: { status: "weg" } };
    expect(matchHint(stray, [STATUS], view({}))).toBeUndefined();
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
