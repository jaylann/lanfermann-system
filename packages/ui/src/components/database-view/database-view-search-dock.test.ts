import { describe, expect, it } from "vitest";

import { DEFAULT_DOCK_KEYS, firstShown, matchHint, searchKeys } from "./database-view-search-dock";
import type { DatabaseSection } from "./model";
import { CUSTOMER, KIND, PROPERTIES, STATUS, TAGS } from "./story-data";
import type { DatabaseItem, DatabaseViewConfig } from "./types";

describe("searchKeys", () => {
  it("takes the fallback when nothing is given", () => {
    expect(searchKeys(undefined, DEFAULT_DOCK_KEYS)).toEqual(["f", "/"]);
    expect(searchKeys(undefined, [])).toEqual([]);
  });

  it("takes one key as a list of one, and several as they are", () => {
    expect(searchKeys("/", DEFAULT_DOCK_KEYS)).toEqual(["/"]);
    expect(searchKeys(["/", "mod+k"], DEFAULT_DOCK_KEYS)).toEqual(["/", "mod+k"]);
  });

  it("turns every key off with false, and an empty list stays empty", () => {
    expect(searchKeys(false, DEFAULT_DOCK_KEYS)).toEqual([]);
    expect(searchKeys([], DEFAULT_DOCK_KEYS)).toEqual([]);
  });
});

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
