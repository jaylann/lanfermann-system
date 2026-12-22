import { describe, expect, it } from "vitest";

import {
  applyChange,
  calendarWithSpan,
  clampWidth,
  COLUMN_STEP,
  COLUMN_STEP_LARGE,
  duplicateView,
  groupKey,
  hideProperty,
  layoutPatch,
  leastWidth,
  matchesFilters,
  matchesQuery,
  MAX_COLUMN_WIDTH,
  minColumnWidth,
  newView,
  NO_VALUE,
  patchView,
  placeAt,
  propertyNotes,
  reflects,
  removeView,
  sectionsOf,
  shownProperties,
  showProperty,
  sortItems,
  stepTarget,
  valuesForNew,
  visibleItems,
  withGroupValue,
  withWidth,
} from "./model";
import type {
  DatabaseChange,
  DatabaseItem,
  DatabaseOption,
  DatabaseProperty,
  DatabaseViewConfig,
} from "./types";

const status: DatabaseProperty = {
  id: "status",
  label: "Status",
  type: "status",
  options: [
    { id: "anfrage", label: "Anfrage", phase: "todo" },
    { id: "arbeit", label: "In Arbeit", phase: "doing" },
    { id: "fertig", label: "Abgeschlossen", phase: "done" },
  ],
};
const people: DatabaseProperty = {
  id: "wer",
  label: "Zuständig",
  type: "person",
  multiple: true,
  people: [
    { id: "maria", name: "Maria Huber" },
    { id: "jonas", name: "Jonas Weiß" },
  ],
};
const due: DatabaseProperty = { id: "fällig", label: "Fällig", type: "date" };
const sum: DatabaseProperty = { id: "betrag", label: "Betrag", type: "number", format: "money" };
const done: DatabaseProperty = { id: "bezahlt", label: "Bezahlt", type: "checkbox" };
const note: DatabaseProperty = { id: "notiz", label: "Notiz", type: "text" };
const properties = [status, people, due, sum, done, note];

const item = (id: string, title: string, values: DatabaseItem["values"] = {}): DatabaseItem => ({
  id,
  title,
  values,
});

const items: DatabaseItem[] = [
  item("a", "Esstisch abschleifen", { status: "arbeit", wer: ["maria"], betrag: 480 }),
  item("b", "Küchenfronten lackieren", { status: "anfrage", fällig: "2026-12-10" }),
  item("c", "Treppe ölen", { status: "arbeit", wer: ["jonas", "maria"], notiz: "Größe prüfen" }),
  item("d", "Schrank aufbauen", { status: null, betrag: 120, bezahlt: true }),
  item("e", "Fenster einpassen", { status: "fertig", fällig: "2026-12-01" }),
];
const ids = (list: readonly DatabaseItem[]) => list.map((entry) => entry.id);

describe("search", () => {
  it("finds every word anywhere, ignoring case and accents", () => {
    expect(matchesQuery(items[0]!, properties, "esstisch")).toBe(true);
    expect(matchesQuery(items[2]!, properties, "grosse treppe")).toBe(true);
    expect(matchesQuery(items[2]!, properties, "maria")).toBe(true);
    expect(matchesQuery(items[0]!, properties, "in arbeit")).toBe(true);
    expect(matchesQuery(items[1]!, properties, "treppe")).toBe(false);
    expect(matchesQuery(items[1]!, properties, "  ")).toBe(true);
  });
});

describe("filters", () => {
  it("passes a record holding any of the values, and the empty ones for null", () => {
    const filter = [{ property: "status", values: ["arbeit", null] }];
    expect(
      items.filter((entry) => matchesFilters(entry, properties, filter)).map((e) => e.id),
    ).toEqual(["a", "c", "d"]);
  });

  it("reads several people and a checkbox", () => {
    expect(matchesFilters(items[2]!, properties, [{ property: "wer", values: ["jonas"] }])).toBe(
      true,
    );
    expect(matchesFilters(items[0]!, properties, [{ property: "wer", values: ["jonas"] }])).toBe(
      false,
    );
    expect(matchesFilters(items[3]!, properties, [{ property: "bezahlt", values: [true] }])).toBe(
      true,
    );
    expect(matchesFilters(items[0]!, properties, [{ property: "bezahlt", values: [false] }])).toBe(
      true,
    );
  });

  it("lets an empty filter through", () => {
    expect(matchesFilters(items[0]!, properties, [{ property: "status", values: [] }])).toBe(true);
  });
});

describe("sorting", () => {
  it("keeps the given order without a sort", () => {
    expect(ids(sortItems(items, properties, null))).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("orders options by their place and puts the empty ones last either way", () => {
    expect(ids(sortItems(items, properties, { property: "status", direction: "asc" }))).toEqual([
      "b",
      "a",
      "c",
      "e",
      "d",
    ]);
    expect(ids(sortItems(items, properties, { property: "status", direction: "desc" }))).toEqual([
      "e",
      "a",
      "c",
      "b",
      "d",
    ]);
  });

  it("orders titles the German way, numbers and dates by value", () => {
    expect(ids(sortItems(items, properties, { property: "title", direction: "asc" }))).toEqual([
      "a",
      "e",
      "b",
      "d",
      "c",
    ]);
    expect(ids(sortItems(items, properties, { property: "betrag", direction: "desc" }))).toEqual([
      "a",
      "d",
      "b",
      "c",
      "e",
    ]);
    expect(ids(sortItems(items, properties, { property: "fällig", direction: "asc" }))).toEqual([
      "e",
      "b",
      "a",
      "c",
      "d",
    ]);
  });
});

describe("what a view shows", () => {
  it("filters, searches and sorts, but keeps what was just made", () => {
    const view = { filters: [{ property: "status", values: ["arbeit"] }], sort: null };
    expect(ids(visibleItems(items, properties, view))).toEqual(["a", "c"]);
    expect(ids(visibleItems(items, properties, view, "treppe"))).toEqual(["c"]);
    expect(ids(visibleItems(items, properties, view, "treppe", new Set(["b"])))).toEqual([
      "b",
      "c",
    ]);
  });

  it("shows every property but the grouping one unless told", () => {
    expect(shownProperties(properties, { groupBy: "status" }).map((p) => p.id)).toEqual([
      "wer",
      "fällig",
      "betrag",
      "bezahlt",
      "notiz",
    ]);
    expect(
      shownProperties(properties, { shown: ["fällig", "nichts", "wer"] }).map((p) => p.id),
    ).toEqual(["fällig", "wer"]);
  });

  it("hides one property from what a view shows, in its order", () => {
    expect(hideProperty(properties, { groupBy: "status" }, "betrag")).toEqual([
      "wer",
      "fällig",
      "bezahlt",
      "notiz",
    ]);
  });

  it("keeps the place of a property the page does not hand in right now", () => {
    const view = { shown: ["weg", "fällig", "fern", "wer", "fort"] };
    expect(hideProperty(properties, view, "fällig")).toEqual(["weg", "fern", "wer", "fort"]);
    expect(showProperty(properties, view, "betrag")).toEqual([
      "weg",
      "fällig",
      "betrag",
      "fern",
      "wer",
      "fort",
    ]);
    // Hidden and shown again, and nothing the page knows left.
    expect(showProperty(properties, { shown: ["weg", "fern"] }, "wer")).toEqual([
      "wer",
      "weg",
      "fern",
    ]);
  });

  it("shows a property after the one it follows among the properties, keeping the view's order", () => {
    expect(showProperty(properties, { groupBy: "status" }, "status")).toEqual([
      "status",
      "wer",
      "fällig",
      "betrag",
      "bezahlt",
      "notiz",
    ]);
    expect(showProperty(properties, { shown: ["status", "fällig", "notiz"] }, "betrag")).toEqual([
      "status",
      "fällig",
      "betrag",
      "notiz",
    ]);
    expect(showProperty(properties, { shown: ["notiz", "wer"] }, "fällig")).toEqual([
      "notiz",
      "wer",
      "fällig",
    ]);
    expect(showProperty(properties, { shown: ["wer"] }, "wer")).toEqual(["wer"]);
  });

  it("leaves what a view shows as it is when the hidden one is not shown", () => {
    expect(hideProperty(properties, { shown: ["fällig", "wer"] }, "status")).toEqual([
      "fällig",
      "wer",
    ]);
    expect(hideProperty(properties, { shown: [] }, "status")).toEqual([]);
  });
});

describe("layouts", () => {
  it("changes only the type of a list or a table", () => {
    expect(layoutPatch(properties, { groupBy: null }, "table")).toEqual({ type: "table" });
    expect(layoutPatch(properties, { groupBy: "status" }, "list")).toEqual({ type: "list" });
  });

  it("keeps a board's grouping where a board can show it", () => {
    expect(layoutPatch(properties, { groupBy: "wer" }, "board")).toEqual({ type: "board" });
  });

  it("takes a kept grouping out of the properties a board's cards show", () => {
    expect(
      layoutPatch(properties, { groupBy: "status", shown: ["status", "wer"] }, "board"),
    ).toEqual({ type: "board", shown: ["wer"] });
  });

  it("groups a board by the first property it can be grouped by, every group shown", () => {
    expect(layoutPatch(properties, { groupBy: null }, "board")).toEqual({
      type: "board",
      groupBy: "status",
      hiddenGroups: [],
    });
    expect(layoutPatch(properties, { groupBy: "fällig" }, "board")).toEqual({
      type: "board",
      groupBy: "status",
      hiddenGroups: [],
    });
  });

  it("takes the new grouping out of the properties a board's cards show", () => {
    expect(
      layoutPatch(properties, { groupBy: null, shown: ["status", "wer", "fällig"] }, "board"),
    ).toEqual({ type: "board", groupBy: "status", hiddenGroups: [], shown: ["wer", "fällig"] });
  });

  it("keeps a calendar's date property that is absent right now", () => {
    const away = { calendar: { date: "weg", span: "week" as const } };
    expect(layoutPatch(properties, away, "calendar")).toEqual({ type: "calendar" });
    expect(calendarWithSpan(properties, away, "day")).toEqual({ date: "weg", span: "day" });
    // One that is there but holds no dates gives way.
    const wrong = { calendar: { date: "wer" } };
    expect(calendarWithSpan(properties, wrong, "day")).toEqual({ date: "fällig", span: "day" });
    expect(calendarWithSpan(properties, {}, "week")).toEqual({ date: "fällig", span: "week" });
    expect(calendarWithSpan([sum], {}, "week")).toBeNull();
  });

  it("makes no board where nothing can make its columns", () => {
    expect(layoutPatch([due, sum, note], { groupBy: null }, "board")).toBeNull();
  });
});

describe("groups", () => {
  it("gives one run when the view is not grouped", () => {
    const { sections } = sectionsOf(items, properties, {});
    expect(sections).toHaveLength(1);
    expect(sections[0]!.group).toBeNull();
  });

  it("puts each record into its option's group, the empty group first while it holds any", () => {
    const { sections } = sectionsOf(items, properties, { groupBy: "status" }, { keepEmpty: true });
    expect(sections.map((section) => [section.key, ids(section.items)])).toEqual([
      [NO_VALUE, ["d"]],
      ["anfrage", ["b"]],
      ["arbeit", ["a", "c"]],
      ["fertig", ["e"]],
    ]);
  });

  it("leaves empty groups out of a list but keeps a board's columns", () => {
    const few = items.filter((entry) => entry.values.status === "arbeit");
    expect(sectionsOf(few, properties, { groupBy: "status" }).sections.map((s) => s.key)).toEqual([
      "arbeit",
    ]);
    expect(
      sectionsOf(few, properties, { groupBy: "status" }, { keepEmpty: true }).sections.map(
        (s) => s.key,
      ),
    ).toEqual(["anfrage", "arbeit", "fertig"]);
  });

  it("puts a record with two people into both groups and hides groups apart", () => {
    const { sections, hidden } = sectionsOf(
      items,
      properties,
      { groupBy: "wer", hiddenGroups: [groupKey("jonas")] },
      { keepEmpty: true },
    );
    expect(sections.map((section) => [section.key, ids(section.items)])).toEqual([
      [NO_VALUE, ["b", "d", "e"]],
      ["maria", ["a", "c"]],
    ]);
    expect(hidden.map((section) => [section.key, ids(section.items)])).toEqual([["jonas", ["c"]]]);
  });
});

describe("group values", () => {
  it("replaces one value", () => {
    expect(withGroupValue(items[0]!, status, "arbeit", "fertig").values.status).toBe("fertig");
    expect(withGroupValue(items[0]!, status, "arbeit", null).values.status).toBeNull();
  });

  it("gives up the value a record came from for the new one, in its place", () => {
    expect(withGroupValue(items[2]!, people, "jonas", "maria").values.wer).toEqual(["maria"]);
    expect(withGroupValue(items[2]!, people, "maria", null).values.wer).toEqual(["jonas"]);
    expect(withGroupValue(items[1]!, people, null, "jonas").values.wer).toEqual(["jonas"]);
    const three = {
      ...people,
      people: [...(people.type === "person" ? people.people : []), { id: "eva", name: "Eva Roth" }],
    };
    expect(withGroupValue(items[2]!, three, "jonas", "eva").values.wer).toEqual(["eva", "maria"]);
  });

  it("starts a new record in its group and in a filter that names one value", () => {
    expect(
      valuesForNew(
        properties,
        { filters: [{ property: "bezahlt", values: [true] }] },
        {
          property: "status",
          value: "arbeit",
        },
      ),
    ).toEqual({ bezahlt: true, status: "arbeit" });
    expect(
      valuesForNew(properties, { filters: [{ property: "wer", values: ["maria"] }] }, null),
    ).toEqual({ wer: ["maria"] });
    expect(
      valuesForNew(
        properties,
        { filters: [{ property: "status", values: ["arbeit", "fertig"] }] },
        null,
      ),
    ).toEqual({});
  });
});

describe("moving with the keys", () => {
  const runs = [
    { key: "anfrage", ids: ["b"] },
    { key: "arbeit", ids: ["a", "c"] },
    { key: "fertig", ids: ["e"] },
  ];

  it("steps within a group, and in a list into the next group at its edge", () => {
    expect(stepTarget(runs, { section: "arbeit", id: "a" }, "down", "vertical")).toEqual({
      section: "arbeit",
      index: 1,
    });
    expect(stepTarget(runs, { section: "arbeit", id: "c" }, "down", "vertical")).toEqual({
      section: "fertig",
      index: 0,
    });
    expect(stepTarget(runs, { section: "arbeit", id: "a" }, "up", "vertical")).toEqual({
      section: "anfrage",
      index: 1,
    });
    expect(stepTarget(runs, { section: "anfrage", id: "b" }, "up", "vertical")).toBeNull();
  });

  it("on a board stays in the column up and down, and goes across at the same height", () => {
    expect(stepTarget(runs, { section: "arbeit", id: "c" }, "down", "horizontal")).toBeNull();
    expect(stepTarget(runs, { section: "arbeit", id: "c" }, "right", "horizontal")).toEqual({
      section: "fertig",
      index: 1,
    });
    expect(stepTarget(runs, { section: "arbeit", id: "a" }, "left", "horizontal")).toEqual({
      section: "anfrage",
      index: 0,
    });
    expect(stepTarget(runs, { section: "fertig", id: "e" }, "right", "horizontal")).toBeNull();
  });

  it("goes to the top and the bottom of its group", () => {
    expect(stepTarget(runs, { section: "arbeit", id: "c" }, "top", "horizontal")).toEqual({
      section: "arbeit",
      index: 0,
    });
    expect(stepTarget(runs, { section: "arbeit", id: "c" }, "bottom", "horizontal")).toBeNull();
  });
});

describe("places", () => {
  it("names the neighbours of a place", () => {
    expect(placeAt(["a", "b", "c"], 0)).toEqual({ after: null, before: "a", index: 0 });
    expect(placeAt(["a", "b", "c"], 2)).toEqual({ after: "b", before: "c", index: 2 });
    expect(placeAt(["a", "b", "c"], 9)).toEqual({ after: "c", before: null, index: 3 });
    expect(placeAt([], 0)).toEqual({ after: null, before: null, index: 0 });
  });
});

describe("changes", () => {
  it("adds a record after its neighbour, before it, or at the end", () => {
    const fresh = item("f", "Tür kürzen");
    const after = applyChange(
      items,
      { type: "create", item: fresh, place: placeAt(["a", "c"], 1) },
      properties,
    );
    expect(ids(after)).toEqual(["a", "f", "b", "c", "d", "e"]);
    const before = applyChange(
      items,
      { type: "create", item: fresh, place: { after: null, before: "c", index: 0 } },
      properties,
    );
    expect(ids(before)).toEqual(["a", "b", "f", "c", "d", "e"]);
    const end = applyChange(
      items,
      { type: "create", item: fresh, place: placeAt([], 0) },
      properties,
    );
    expect(ids(end).at(-1)).toBe("f");
  });

  it("updates several records at once and deletes", () => {
    const updated = applyChange(
      items,
      { type: "update", ids: ["a", "b"], patch: { values: { status: "fertig" } } },
      properties,
    );
    expect(updated.filter((entry) => entry.values.status === "fertig").map((e) => e.id)).toEqual([
      "a",
      "b",
      "e",
    ]);
    expect(updated[0]!.values.betrag).toBe(480);
    const renamed = applyChange(
      items,
      { type: "update", ids: ["c"], patch: { title: "Treppe wachsen" } },
      properties,
    );
    expect(renamed[2]!.title).toBe("Treppe wachsen");
    expect(ids(applyChange(items, { type: "delete", ids: ["b", "d"] }, properties))).toEqual([
      "a",
      "c",
      "e",
    ]);
  });

  it("moves a block into another group between its neighbours", () => {
    const move: DatabaseChange = {
      type: "move",
      ids: ["c", "a"],
      from: [
        { id: "c", group: { property: "status", value: "arbeit" } },
        { id: "a", group: { property: "status", value: "arbeit" } },
      ],
      group: { property: "status", value: "anfrage" },
      place: placeAt(["b"], 1),
      via: "pointer",
    };
    const next = applyChange(items, move, properties);
    expect(ids(next)).toEqual(["b", "c", "a", "d", "e"]);
    expect(next.filter((entry) => entry.values.status === "anfrage").map((e) => e.id)).toEqual([
      "b",
      "c",
      "a",
    ]);
    expect(reflects(next, move, properties)).toBe(true);
    expect(reflects(items, move, properties)).toBe(false);
  });

  it("keeps a moved record where it stood when it has no neighbours", () => {
    const move: DatabaseChange = {
      type: "move",
      ids: ["c"],
      group: { property: "status", value: null },
      place: placeAt([], 0),
      via: "menu",
    };
    const next = applyChange(items, move, properties);
    expect(ids(next)).toEqual(ids(items));
    expect(next[2]!.values.status).toBeNull();
  });

  it("reorders within one run", () => {
    const move: DatabaseChange = {
      type: "move",
      ids: ["e"],
      place: placeAt(["a", "b", "c", "d"], 1),
      via: "keyboard",
    };
    const next = applyChange(items, move, properties);
    expect(ids(next)).toEqual(["a", "e", "b", "c", "d"]);
    expect(reflects(next, move, properties)).toBe(true);
    expect(reflects(items, move, properties)).toBe(false);
  });

  it("tells whether the records show a change", () => {
    const update: DatabaseChange = {
      type: "update",
      ids: ["c"],
      patch: { values: { wer: ["maria"] } },
    };
    expect(reflects(items, update, properties)).toBe(false);
    expect(reflects(applyChange(items, update, properties), update, properties)).toBe(true);
    const create: DatabaseChange = {
      type: "create",
      item: item("f", "Neu"),
      place: placeAt([], 0),
    };
    expect(reflects(items, create, properties)).toBe(false);
    expect(reflects(applyChange(items, create, properties), create, properties)).toBe(true);
    const remove: DatabaseChange = { type: "delete", ids: ["a"] };
    expect(reflects(items, remove, properties)).toBe(false);
    expect(reflects(applyChange(items, remove, properties), remove, properties)).toBe(true);
  });
});

describe("views made and edited in the switch", () => {
  const list: DatabaseViewConfig = {
    id: "liste",
    label: "Liste",
    type: "list",
    groupBy: "status",
    shown: ["status", "wer", "fällig"],
    sort: { property: "fällig", direction: "asc" },
    filters: [{ property: "wer", values: ["maria"] }],
    hiddenGroups: ["fertig"],
  };
  const board: DatabaseViewConfig = {
    id: "board",
    label: "Board",
    type: "board",
    groupBy: "status",
  };
  const views = [board, list];

  it("starts a new list from the view's filters, sort and properties, not its grouping", () => {
    expect(newView(properties, list, { id: "n", label: "Meine", type: "list" })).toEqual({
      id: "n",
      label: "Meine",
      type: "list",
      shown: ["status", "wer", "fällig"],
      sort: { property: "fällig", direction: "asc" },
      filters: [{ property: "wer", values: ["maria"] }],
    });
  });

  it("groups a new board by the property asked for, leaving it off the cards", () => {
    const made = newView(properties, list, {
      id: "n",
      label: "Nach Person",
      type: "board",
      groupBy: "wer",
    });
    expect(made?.groupBy).toBe("wer");
    expect(made?.shown).toEqual(["status", "fällig"]);
    expect(made?.hiddenGroups).toBeUndefined();
  });

  it("groups a new board by the first property that can, where none or a wrong one is asked for", () => {
    const plain: DatabaseViewConfig = { id: "p", label: "P", type: "list" };
    expect(newView(properties, plain, { id: "n", label: "B", type: "board" })).toEqual({
      id: "n",
      label: "B",
      type: "board",
      groupBy: "status",
      hiddenGroups: [],
    });
    expect(
      newView(properties, plain, { id: "n", label: "B", type: "board", groupBy: "fällig" })
        ?.groupBy,
    ).toBe("status");
  });

  it("shows a board's grouping again in a view made from it, and leaves it off a board's cards", () => {
    const cards: DatabaseViewConfig = { ...board, shown: ["wer", "fällig"] };
    expect(newView(properties, cards, { id: "n", label: "L", type: "list" })?.shown).toEqual([
      "status",
      "wer",
      "fällig",
    ]);
    expect(
      newView(properties, cards, { id: "n", label: "B", type: "board", groupBy: "status" })?.shown,
    ).toEqual(["wer", "fällig"]);
  });

  it("makes no board where no property can make its columns", () => {
    expect(newView([due, note], list, { id: "n", label: "B", type: "board" })).toBeNull();
  });

  it("changes one view and keeps the others as they are", () => {
    const next = patchView(views, "liste", { label: "Alle" });
    expect(next.map((view) => view.label)).toEqual(["Board", "Alle"]);
    expect(next[0]).toBe(board);
    expect(patchView(views, "fehlt", { label: "X" })).toEqual(views);
  });

  it("puts a copy right after its original, under its own id and name", () => {
    const next = duplicateView(views, "board", { id: "kopie", label: "Board (Kopie)" });
    expect(next.map((view) => view.id)).toEqual(["board", "kopie", "liste"]);
    expect(next[1]).toEqual({ ...board, id: "kopie", label: "Board (Kopie)" });
    expect(duplicateView(views, "fehlt", { id: "x", label: "X" })).toEqual(views);
  });

  it("removes a view and names its neighbour after it, or before it at the end", () => {
    const three = [
      ...views,
      { id: "drei", label: "Drei", type: "list" } satisfies DatabaseViewConfig,
    ];
    expect(removeView(three, "board")).toEqual({ views: [list, three[2]], neighbour: "liste" });
    expect(removeView(three, "drei")).toEqual({ views: [board, list], neighbour: "liste" });
  });

  it("keeps the last view, and refuses an id that is no view's", () => {
    expect(removeView([board], "board")).toBeNull();
    expect(removeView(views, "fehlt")).toBeNull();
  });

  it("carries the column widths into a view made from one, and into its copy", () => {
    const wide: DatabaseViewConfig = { ...list, widths: { title: 320, wer: 140 } };
    expect(newView(properties, wide, { id: "n", label: "T", type: "table" })?.widths).toEqual({
      title: 320,
      wer: 140,
    });
    expect(newView(properties, list, { id: "n", label: "T", type: "table" })).not.toHaveProperty(
      "widths",
    );
    expect(duplicateView([wide], "liste", { id: "k", label: "K" })[1]?.widths).toEqual(wide.widths);
  });
});

describe("column widths", () => {
  it("keeps a width between its type's minimum and the maximum, in whole px", () => {
    expect(clampWidth(minColumnWidth("text"), 212.4)).toBe(212);
    expect(clampWidth(minColumnWidth("text"), 212.5)).toBe(213);
    expect(clampWidth(minColumnWidth("text"), 10)).toBe(minColumnWidth("text"));
    expect(clampWidth(minColumnWidth("text"), -40)).toBe(minColumnWidth("text"));
    expect(clampWidth(minColumnWidth("text"), 5000)).toBe(MAX_COLUMN_WIDTH);
    expect(clampWidth(minColumnWidth("text"), minColumnWidth("text"))).toBe(minColumnWidth("text"));
    expect(clampWidth(minColumnWidth("text"), MAX_COLUMN_WIDTH)).toBe(MAX_COLUMN_WIDTH);
  });

  it("gives the title more room at the least than a tick", () => {
    expect(clampWidth(minColumnWidth("title"), 0)).toBe(160);
    expect(clampWidth(minColumnWidth("checkbox"), 0)).toBe(64);
    expect(minColumnWidth("title")).toBeGreaterThan(minColumnWidth("date"));
  });

  it("keeps several options a word and the count, and a symbol after a dot its room", () => {
    const themes = (options: DatabaseOption[]): DatabaseProperty => ({
      id: "themen",
      label: "Themen",
      type: "multiSelect",
      options,
    });
    const plain = [{ id: "team", label: "Team" }];
    const pictured = [...plain, { id: "haus", label: "Haus", src: "data:," }];
    expect(leastWidth(status, "dot")).toBe(96);
    expect(leastWidth(themes(plain), "dot")).toBe(120);
    expect(leastWidth(themes(pictured), "filled")).toBe(120);
    expect(leastWidth(themes(pictured), "dot")).toBe(136);
  });

  it("has a minimum below the maximum for every kind of column", () => {
    const kinds = [
      "title",
      "status",
      "select",
      "multiSelect",
      "person",
      "date",
      "text",
      "url",
      "checkbox",
      "number",
    ] as const;
    for (const kind of kinds) {
      expect(minColumnWidth(kind)).toBeGreaterThan(0);
      expect(minColumnWidth(kind)).toBeLessThan(MAX_COLUMN_WIDTH);
    }
  });

  it("reads what is no number as the minimum, and what has no end as the maximum", () => {
    expect(clampWidth(minColumnWidth("date"), Number.NaN)).toBe(minColumnWidth("date"));
    expect(clampWidth(minColumnWidth("date"), Number.NEGATIVE_INFINITY)).toBe(
      minColumnWidth("date"),
    );
    expect(clampWidth(minColumnWidth("date"), Number.POSITIVE_INFINITY)).toBe(MAX_COLUMN_WIDTH);
  });

  it("sets one column's width and keeps the others, without changing the view", () => {
    const view: Pick<DatabaseViewConfig, "widths"> = { widths: { title: 320 } };
    expect(withWidth(view, "wer", 140)).toEqual({ title: 320, wer: 140 });
    expect(withWidth(view, "title", 200)).toEqual({ title: 200 });
    expect(view.widths).toEqual({ title: 320 });
    expect(withWidth({}, "title", 200)).toEqual({ title: 200 });
  });

  it("gives a column back to its automatic width", () => {
    expect(withWidth({ widths: { title: 320, wer: 140 } }, "wer", null)).toEqual({ title: 320 });
    expect(withWidth({ widths: { title: 320 } }, "title", null)).toEqual({});
    expect(withWidth({}, "wer", null)).toEqual({});
  });

  it("steps by less than the narrowest column is wide", () => {
    expect(COLUMN_STEP).toBeLessThan(COLUMN_STEP_LARGE);
    expect(COLUMN_STEP_LARGE).toBeLessThanOrEqual(minColumnWidth("checkbox"));
  });
});

describe("propertyNotes", () => {
  it("says the hint before what the change is held against, and nothing where there is neither", () => {
    const change = { from: "betragDavor", context: "Gegenüber dem Vormonat" };
    expect(propertyNotes({ ...sum, hint: "Letzte 30 Tage", change })).toEqual([
      "Letzte 30 Tage",
      "Gegenüber dem Vormonat",
    ]);
    expect(propertyNotes({ ...sum, change })).toEqual(["Gegenüber dem Vormonat"]);
    expect(propertyNotes({ ...sum, hint: change.context, change })).toEqual([change.context]);
    expect(propertyNotes({ ...status, hint: "Von der Werkstatt" })).toEqual(["Von der Werkstatt"]);
    expect(propertyNotes({ ...sum, hint: "" })).toEqual([]);
    expect(propertyNotes(status)).toEqual([]);
  });
});
