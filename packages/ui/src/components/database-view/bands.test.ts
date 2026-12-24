import { describe, expect, it, vi } from "vitest";

import { type Band, lighthouseBands } from "@/lib/bands";
import { de, en, type Messages } from "@/locale/messages";

import {
  abilitiesIn,
  mayCreate,
  newSection,
  resolveAbilities,
  sectionsToCreateIn,
} from "./abilities";
import { movesBetweenGroups, takesMoves } from "./database-view-context";
import {
  alwaysSet,
  applyChange,
  bandShown,
  bandsOf,
  canGroupBy,
  layoutPatch,
  matchesFilters,
  newView,
  NO_BAND,
  NO_VALUE,
  ownBand,
  reflects,
  sectionsOf,
  shownProperties,
  valuesForNew,
} from "./model";
import { groupChoices, keyName, sectionName } from "./parts";
import { HUMIDITY, ROOM_ITEMS, ROOM_PROPERTIES, SENSOR, WARMTH } from "./story-bands";
import type {
  DatabaseChange,
  DatabaseFilter,
  DatabaseItem,
  DatabaseNumberProperty,
  DatabaseProperty,
} from "./types";

const score: DatabaseNumberProperty = {
  id: "wert",
  label: "Wert",
  type: "number",
  bands: lighthouseBands,
};
const item = (wert: number | null, more: DatabaseItem["values"] = {}): DatabaseItem => ({
  id: "a",
  title: "a",
  values: { wert, ...more },
});
/** The band a record is shown in, as a cell asks for it. */
const shown = (property: DatabaseNumberProperty, of: DatabaseItem) =>
  bandShown(property, of.values[property.id], ownBand(property, of))?.key;

describe("the key of a band", () => {
  const keys = (bands: readonly Band[]) => bandsOf({ bands }).map(({ key }) => key);

  it("is its id, or its tone, counted where a tone comes again", () => {
    expect(keys(lighthouseBands)).toEqual(["success", "warning", "danger"]);
    expect(keys([{ tone: "danger" }, { tone: "success" }, { tone: "danger" }])).toEqual([
      "danger",
      "success",
      "danger-2",
    ]);
    expect(keys([{ tone: "danger" }, { id: "danger", tone: "warning" }])).toEqual([
      "danger-2",
      "danger",
    ]);
  });

  it("is one for two ranges with the same id", () => {
    expect(
      keys([
        { id: "aus", upTo: 1, tone: "danger" },
        { id: "aus", from: 9, tone: "danger" },
      ]),
    ).toEqual(["aus", "aus"]);
  });
});

describe("the band a number is shown in", () => {
  it("goes by the number where the record says nothing", () => {
    expect([95, 60, 10].map((wert) => shown(score, item(wert)))).toEqual([
      "success",
      "warning",
      "danger",
    ]);
  });

  it("goes by the record where that says it, against the range", () => {
    const own = { ...score, band: () => "danger" };
    expect(shown(own, item(95))).toBe("danger");
  });

  it("is none for null and for an id the list does not hold", () => {
    expect(shown({ ...score, band: () => null }, item(95))).toBeUndefined();
    expect(shown({ ...score, band: () => "gibt es nicht" }, item(95))).toBeUndefined();
    expect(shown({ ...score, bands: undefined, band: () => "success" }, item(95))).toBeUndefined();
  });

  it("is not asked of a record without a number", () => {
    const band = vi.fn(() => "danger");
    expect(shown({ ...score, band }, item(null))).toBeUndefined();
    expect(shown({ ...score, band }, item(Number.NaN))).toBeUndefined();
    expect(band).not.toHaveBeenCalled();
  });

  it("is none where the record was to be asked and nobody handed its answer over", () => {
    expect(bandShown({ ...score, band: () => "danger" }, 95)).toBeUndefined();
  });

  it("is the worst of three measurements, and asked again of the record as it stands", () => {
    const room = ROOM_ITEMS.find(({ id }) => id === "r2")!;
    expect(shown(HUMIDITY, room)).toBe("schlecht");
    const dried = { ...room, values: { ...room.values, dritte: 0.5 } };
    expect(shown(HUMIDITY, dried)).toBe("gut");
  });
});

describe("a choice that always has a value", () => {
  it("is one the page says so of", () => {
    expect(alwaysSet(SENSOR)).toBe(true);
    expect(alwaysSet({ ...SENSOR, required: undefined } as typeof SENSOR)).toBe(false);
    expect(alwaysSet(score)).toBe(false);
  });
});

const plain: DatabaseNumberProperty = { id: "wert", label: "Wert", type: "number" };
const ids = (items: readonly DatabaseItem[]) => items.map(({ id }) => id);
const names = (properties: readonly DatabaseProperty[]) => properties.map(({ id }) => id);
const FEW = "unknown:zu wenige";
const FAILED = "unknown:k. A.";

describe("filtering by a band", () => {
  const found = (property: DatabaseNumberProperty, ...values: DatabaseFilter["values"]) =>
    ids(
      ROOM_ITEMS.filter((room) =>
        matchesFilters(room, [property], [{ property: property.id, values }]),
      ),
    );

  it("finds the records by the band they say, not by the number's range", () => {
    expect(found(HUMIDITY, "gut")).toEqual(["r1", "r5"]);
    expect(found(HUMIDITY, "schlecht")).toEqual(["r2", "r6"]);
    expect(found(HUMIDITY, "grenzwertig", "gut")).toEqual(["r1", "r3", "r5", "r8"]);
  });

  it("finds them by the range where nothing else is said, by the tone of a band without an id", () => {
    expect(found(WARMTH, "success")).toEqual(["r1", "r2", "r4", "r5", "r10"]);
    expect(found(WARMTH, "danger")).toEqual(["r6"]);
    expect(found(WARMTH, "danger-2")).toEqual(["r8"]);
  });

  it("finds the unknown ones by their word", () => {
    expect(found(HUMIDITY, FEW)).toEqual(["r4", "r10"]);
    expect(found(HUMIDITY, FAILED, "gut")).toEqual(["r1", "r5", "r7"]);
  });

  it("finds every empty one under none, as before, with a word or without", () => {
    expect(found(HUMIDITY, null)).toEqual(["r4", "r7", "r9", "r10"]);
    expect(found({ ...HUMIDITY, unknown: undefined, bands: undefined }, null)).toEqual([
      "r4",
      "r7",
      "r9",
      "r10",
    ]);
  });

  it("finds a number in no band by a key of its own", () => {
    const top: DatabaseNumberProperty = { ...score, bands: [{ from: 90, tone: "success" }] };
    const at = (wert: number | null, value: string | null) =>
      matchesFilters(item(wert), [top], [{ property: "wert", values: [value] }]);
    expect(at(50, NO_BAND)).toBe(true);
    expect(at(50, null)).toBe(false);
    expect(at(95, NO_BAND)).toBe(false);
    expect(at(null, NO_BAND)).toBe(false);
  });

  it("finds nothing by a band in a number that has none", () => {
    const by = (value: string) =>
      matchesFilters(item(50), [plain], [{ property: "wert", values: [value] }]);
    expect([by("success"), by(NO_BAND)]).toEqual([false, false]);
  });
});

describe("grouping by a band", () => {
  const view = { groupBy: "feuchte" };
  const keys = (options?: Parameters<typeof sectionsOf>[3], items = ROOM_ITEMS) =>
    sectionsOf(items, [HUMIDITY], view, options).sections.map(({ key }) => key);

  it("is offered where a number has bands or words, and nowhere else", () => {
    expect(canGroupBy(HUMIDITY)).toBe(true);
    expect(canGroupBy({ ...plain, unknown: () => null })).toBe(true);
    expect(canGroupBy(plain)).toBe(false);
    expect(canGroupBy({ ...plain, bands: [] })).toBe(false);
  });

  it("goes by the bands in their order, then the words, the empty ones last", () => {
    const { sections } = sectionsOf(ROOM_ITEMS, [HUMIDITY], view);
    expect(sections.map(({ key, items }) => [key, ids(items)])).toEqual([
      ["gut", ["r1", "r5"]],
      ["grenzwertig", ["r3", "r8"]],
      ["schlecht", ["r2", "r6"]],
      [FAILED, ["r7"]],
      [FEW, ["r4", "r10"]],
      [NO_VALUE, ["r9"]],
    ]);
    expect(keys({}, ROOM_ITEMS.toReversed())).toEqual(keys());
  });

  it("keeps a board's empty bands, but no other empty group", () => {
    expect(keys({ keepEmpty: true }, [])).toEqual(["gut", "grenzwertig", "schlecht"]);
  });

  it("keeps a number in no band apart from the empty ones", () => {
    const top: DatabaseNumberProperty = { ...score, bands: [{ from: 90, tone: "success" }] };
    const of = [item(null), item(50), item(95)];
    const { sections } = sectionsOf(of, [top], { groupBy: "wert" });
    expect(sections.map(({ key }) => key)).toEqual(["success", NO_BAND, NO_VALUE]);
  });

  it("is one group for two ranges with the same id", () => {
    const apart: DatabaseNumberProperty = {
      ...score,
      bands: [
        { id: "aus", upTo: 10, tone: "danger", label: "Außerhalb" },
        { from: 10, upTo: 20, tone: "success" },
        { id: "aus", from: 20, tone: "danger" },
      ],
    };
    const { sections } = sectionsOf([item(5), item(15), item(25)], [apart], { groupBy: "wert" });
    expect(sections.map(({ key, items }) => [key, items.length])).toEqual([
      ["aus", 2],
      ["success", 1],
    ]);
    expect(sectionName(sections[0]!, apart, de)).toBe("Außerhalb");
  });

  it("still lists a hidden word that no record in sight has", () => {
    const { hidden } = sectionsOf([], [HUMIDITY], { ...view, hiddenGroups: [FEW, "gut"] });
    expect(hidden.map(({ key }) => key)).toEqual(["gut", FEW]);
  });

  it("names its groups and a filter's values in the page's language", () => {
    const said = (property: DatabaseNumberProperty, messages: Messages) =>
      ["success", "warning", NO_BAND, FEW, "weg"].map((key) => keyName(property, key, messages));
    expect(said(score, de)).toEqual(["Gut", "Mittel", "Andere Werte", "zu wenige", "weg"]);
    expect(said(score, en)).toEqual(["Good", "Fair", "Other values", "zu wenige", "weg"]);
    const known = { ...plain, unknown: () => null };
    expect([keyName(known, NO_BAND, de), keyName(known, NO_BAND, en)]).toEqual([
      "Mit Wert",
      "With a value",
    ]);
    const { sections } = sectionsOf(ROOM_ITEMS, [HUMIDITY], view);
    expect(sections.map((section) => sectionName(section, HUMIDITY, de))).toEqual([
      "Gut",
      "Grenzwertig",
      "Schlecht",
      "k. A.",
      "zu wenige",
      "Ohne Angabe",
    ]);
  });

  it("names the one run of a view that names a property it cannot be grouped by", () => {
    const { sections } = sectionsOf(ROOM_ITEMS, [plain], { groupBy: "wert" });
    expect(sections.map((section) => sectionName(section, plain, de))).toEqual(["Ohne Angabe"]);
  });

  it("keeps the number on its rows and cards, as the group says only the band", () => {
    expect(names(shownProperties(ROOM_PROPERTIES, view))).toContain("feuchte");
    expect(names(shownProperties(ROOM_PROPERTIES, { groupBy: "etage" }))).not.toContain("etage");
    expect(layoutPatch(ROOM_PROPERTIES, { ...view, shown: ["feuchte"] }, "board")).toEqual({
      type: "board",
    });
  });

  it("stays off a view made from one it was taken off, as no group had said it", () => {
    const from = { id: "a", label: "A", type: "table", ...view, shown: ["etage"] } as const;
    const made = (groupBy: string) =>
      newView(ROOM_PROPERTIES, { ...from, groupBy }, { id: "b", label: "B", type: "list" })?.shown;
    expect(made("feuchte")).toEqual(["etage"]);
    expect(made("fuehler")).toEqual(["fuehler", "etage"]);
  });

  it("is not what a board starts with where a choice can make its columns", () => {
    expect(layoutPatch(ROOM_PROPERTIES, {}, "board")?.groupBy).toBe("fuehler");
    expect(layoutPatch([HUMIDITY], {}, "board")?.groupBy).toBe("feuchte");
  });
});

describe("a band and what is written", () => {
  const view = { groupBy: "feuchte" };

  it("takes no record from another band", () => {
    expect(movesBetweenGroups(HUMIDITY)).toBe(false);
    expect(groupChoices(HUMIDITY, "filled", null)).toEqual([]);
  });

  it("writes no number when a record changes its place in its band", () => {
    const change: DatabaseChange = {
      type: "move",
      ids: ["r5"],
      from: [{ id: "r5", group: { property: "feuchte", value: "gut" } }],
      group: { property: "feuchte", value: "gut" },
      place: { after: null, before: "r1", index: 0 },
      via: "keyboard",
    };
    const next = applyChange(ROOM_ITEMS, change, [HUMIDITY]);
    expect(ids(next).slice(0, 2)).toEqual(["r5", "r1"]);
    expect(next[0]?.values).toEqual(ROOM_ITEMS[4]?.values);
    expect(reflects(next, change, [HUMIDITY])).toBe(true);
    expect(reflects(ROOM_ITEMS, change, [HUMIDITY])).toBe(false);
  });

  it("gives a new record no number, whatever the filter or the group", () => {
    const filters = [{ property: "feuchte", values: ["gut"] }];
    const group = { property: "feuchte", value: "gut" };
    expect(valuesForNew([HUMIDITY], { filters }, group)).toEqual({});
  });

  it("starts a new record in the group without one, where the page takes records", () => {
    const can = abilitiesIn(resolveAbilities(undefined, false), HUMIDITY);
    const { sections } = sectionsToCreateIn(can, ROOM_ITEMS, [HUMIDITY], view);
    expect(sections.filter(({ group }) => mayCreate(can, group)).map(({ key }) => key)).toEqual([
      NO_VALUE,
    ]);
    expect(newSection(can, sections, HUMIDITY)).toBe(NO_VALUE);
    const none = abilitiesIn(resolveAbilities({ create: false }, false), HUMIDITY);
    expect(none.create).toBe(false);
  });

  it("neither makes nor takes a record without a choice where every record has one", () => {
    const can = abilitiesIn(resolveAbilities(undefined, false), SENSOR);
    expect(mayCreate(can, { property: SENSOR.id, value: null })).toBe(false);
    expect(mayCreate(can, { property: SENSOR.id, value: "haar" })).toBe(true);
    expect(mayCreate(can, null)).toBe(true);
    expect(takesMoves(SENSOR, NO_VALUE)).toBe(false);
    expect(takesMoves(SENSOR, "haar")).toBe(true);
    expect(takesMoves({ ...SENSOR, required: undefined } as typeof SENSOR, NO_VALUE)).toBe(true);
    expect(takesMoves(HUMIDITY, "gut")).toBe(false);
  });

  it("leaves the abilities of every other view as they are", () => {
    const can = resolveAbilities(undefined, false);
    expect(abilitiesIn(can, { ...SENSOR, required: undefined } as typeof SENSOR)).toBe(can);
    expect(abilitiesIn(can, plain)).toBe(can);
    expect(abilitiesIn(can, undefined)).toBe(can);
  });
});
