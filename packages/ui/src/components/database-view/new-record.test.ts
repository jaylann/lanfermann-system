import { describe, expect, it } from "vitest";

import { CALENDAR_SECTION } from "./database-view-context";
import { sectionsOf } from "./model";
import { type NewRecordScope, newRecordStart } from "./new-record";
import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

const MODEL: DatabaseProperty = {
  id: "modell",
  label: "Modell",
  type: "select",
  options: [
    { id: "schnell", label: "Schnell" },
    { id: "gruendlich", label: "Gründlich" },
  ],
};
const TEAM: DatabaseProperty = {
  id: "team",
  label: "Team",
  type: "select",
  options: [{ id: "buero", label: "Büro" }],
};
const START: DatabaseProperty = { id: "start", label: "Start", type: "date", time: true };
const PROPERTIES = [MODEL, TEAM, START];

const ITEMS: DatabaseItem[] = [
  { id: "p1", title: "Rechnungen prüfen", values: { modell: "schnell" } },
  { id: "p2", title: "Angebote schreiben", values: { modell: "gruendlich" } },
  { id: "p3", title: "Post sortieren", values: { modell: "schnell" } },
];

const scopeOf = (view: DatabaseViewConfig, extra: Partial<NewRecordScope> = {}) => ({
  properties: PROPERTIES,
  view,
  sections: sectionsOf(ITEMS, PROPERTIES, view, { keepEmpty: true }).sections,
  visible: ITEMS,
  ...extra,
});

describe("newRecordStart", () => {
  const board: DatabaseViewConfig = {
    id: "tafel",
    label: "Tafel",
    type: "board",
    groupBy: "modell",
  };

  it("starts a record with its group's value, at its place in the group", () => {
    const start = newRecordStart({ section: "schnell", index: 1 }, scopeOf(board));
    expect(start.values).toEqual({ modell: "schnell" });
    expect(start.place).toEqual({ after: "p1", before: "p3", index: 1 });
  });

  it("puts one at a group's foot after its last record", () => {
    const start = newRecordStart({ section: "gruendlich", index: 1 }, scopeOf(board));
    expect(start.place).toEqual({ after: "p2", before: null, index: 1 });
  });

  it("adds the page's values and a filter's one value", () => {
    const filtered = { ...board, filters: [{ property: "team", values: ["buero"] }] };
    const start = newRecordStart(
      { section: "schnell", index: 0 },
      scopeOf(filtered, { newItemValues: { team: null, notiz: "Entwurf" } }),
    );
    expect(start.values).toEqual({ modell: "schnell", team: "buero", notiz: "Entwurf" });
    expect(start.place).toEqual({ after: null, before: "p1", index: 0 });
  });

  it("starts one in a view without groups at the start", () => {
    const list: DatabaseViewConfig = { id: "alle", label: "Alle", type: "list" };
    const start = newRecordStart({ section: "all", index: 0 }, scopeOf(list));
    expect(start.values).toEqual({});
    expect(start.place).toEqual({ after: null, before: "p1", index: 0 });
  });

  it("starts one in no group where its section has gone", () => {
    const start = newRecordStart({ section: "weg", index: 3 }, scopeOf(board));
    expect(start.values).toEqual({});
    expect(start.place).toEqual({ after: null, before: null, index: 0 });
  });

  it("writes a calendar's day and time into its date, after every record in sight", () => {
    const calendar: DatabaseViewConfig = {
      id: "kalender",
      label: "Kalender",
      type: "calendar",
      calendar: { date: "start", span: "week" },
    };
    const start = newRecordStart(
      { section: CALENDAR_SECTION, index: 0, at: "2026-12-21T09:30" },
      scopeOf(calendar, { newItemValues: { modell: "schnell" } }),
    );
    expect(start.values).toEqual({ modell: "schnell", start: "2026-12-21T09:30" });
    expect(start.place).toEqual({ after: "p3", before: null, index: 3 });
  });
});
