import { describe, expect, it } from "vitest";

import { allAbilities, movesBetweenGroups, ordersByHand } from "./database-view-context";
import type { DatabaseProperty, DatabaseViewConfig } from "./types";

const list: DatabaseViewConfig = { id: "liste", label: "Liste", type: "list" };
const sorted: DatabaseViewConfig = { ...list, sort: { property: "termin", direction: "asc" } };
const status: DatabaseProperty = {
  id: "status",
  label: "Status",
  type: "status",
  options: [{ id: "offen", label: "Offen" }],
};

describe("ordersByHand", () => {
  it("lets records move within a group of an unsorted view", () => {
    expect(ordersByHand(list, allAbilities)).toBe(true);
  });

  it("leaves the place to the sort where the view is sorted", () => {
    expect(ordersByHand(sorted, allAbilities)).toBe(false);
  });

  it("keeps the page's order where reordering is off", () => {
    expect(ordersByHand(list, { ...allAbilities, reorder: false })).toBe(false);
  });
});

describe("movesBetweenGroups", () => {
  it("moves records between the options of a property that may change", () => {
    expect(movesBetweenGroups(status)).toBe(true);
  });

  it("moves nothing where the property is read only or the view is not grouped", () => {
    expect(movesBetweenGroups({ ...status, readOnly: true })).toBe(false);
    expect(movesBetweenGroups(undefined)).toBe(false);
  });
});
