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
  numberFilter,
  ownBand,
  reflects,
  sectionsOf,
  shownProperties,
  unknownsOf,
  valuesForNew,
  withoutHidden,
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

describe("an unknown number that goes by an id", () => {
  const WORDS = {
    de: { wenige: "zu wenige", ausfall: "k. A." },
    en: { wenige: "too few", ausfall: "n/a" },
  };
  const IDS = { wenige: "few", ausfall: "none-yet" };
  const VERDICTS = ["gut", "grenzwertig", "schlecht"];
  /** The humidity as a page in one language has it, with ids or as before without. */
  const said = (language: "de" | "en", ids = true): DatabaseNumberProperty => ({
    ...HUMIDITY,
    unknown: ({ values }) => {
      const why = values.grund;
      if (why !== "wenige" && why !== "ausfall") return null;
      return { ...(ids && { id: IDS[why] }), word: WORDS[language][why], reason: "Darum" };
    },
  });
  const found = (property: DatabaseNumberProperty, value: string) =>
    ids(
      ROOM_ITEMS.filter((room) =>
        matchesFilters(room, [property], [{ property: property.id, values: [value] }]),
      ),
    );
  const grouped = (property: DatabaseNumberProperty, hiddenGroups: string[] = []) => {
    const { sections, hidden } = sectionsOf(ROOM_ITEMS, [property], {
      groupBy: property.id,
      hiddenGroups,
    });
    const names = (list: typeof sections) =>
      list.map((section) => [section.key, sectionName(section, property, en)]);
    const noBand = names(sections).filter(([key]) => !VERDICTS.includes(key!));
    return { sections: noBand, hidden: names(hidden) };
  };

  it("is found by it in either language, and named in the page's", () => {
    for (const language of ["de", "en"] as const) {
      const property = said(language);
      expect(found(property, "unknown:few")).toEqual(["r4", "r10"]);
      expect(grouped(property, ["unknown:none-yet"])).toEqual({
        sections: [
          ["unknown:few", WORDS[language].wenige],
          [NO_VALUE, "Not set"],
        ],
        hidden: [["unknown:none-yet", WORDS[language].ausfall]],
      });
    }
  });

  it("is still found by its word, where the view was kept before there was an id", () => {
    const property = said("de");
    expect(found(property, "unknown:zu wenige")).toEqual(["r4", "r10"]);
    const { sections, hidden } = grouped(property, ["unknown:zu wenige", "gut"]);
    expect(sections.map(([key]) => key)).toEqual(["unknown:none-yet", NO_VALUE]);
    expect(hidden).toEqual([
      ["gut", "Gut"],
      ["unknown:few", "zu wenige"],
    ]);
  });

  it("goes by its word without one, as ever", () => {
    expect(found(said("en", false), "unknown:too few")).toEqual(["r4", "r10"]);
    expect(found(said("en", false), "unknown:few")).toEqual([]);
  });

  it("is named by a record out of sight where it is hidden and none in sight has it", () => {
    const { hidden } = sectionsOf(
      ROOM_ITEMS.slice(0, 2),
      [said("en")],
      { groupBy: "feuchte", hiddenGroups: ["unknown:few"] },
      { items: ROOM_ITEMS },
    );
    expect(hidden.map((section) => sectionName(section, said("en"), en))).toEqual(["too few"]);
  });

  it("is shown again by either key it may have been hidden by", () => {
    const [few] = sectionsOf(ROOM_ITEMS, [said("de")], {
      groupBy: "feuchte",
      hiddenGroups: ["unknown:zu wenige"],
    }).hidden;
    const words = unknownsOf(said("de"), ROOM_ITEMS);
    expect(withoutHidden(["gut", "unknown:zu wenige"], few!.key, words)).toEqual(["gut"]);
    expect(withoutHidden(["unknown:few", "gut"], few!.key, words)).toEqual(["gut"]);
    expect(withoutHidden(undefined, few!.key, words)).toEqual([]);
  });

  it("stands once in the filter, ticked, where the view asks by the word", () => {
    const { asked, groups } = numberFilter(said("de"), ROOM_ITEMS, ["unknown:zu wenige", "gut"]);
    expect(asked).toEqual(["unknown:few", "gut"]);
    expect(groups.filter(({ unknown }) => unknown).map(({ key }) => key)).toEqual([
      "unknown:none-yet",
      "unknown:few",
    ]);
    // A word of another language names nothing here, but can still be taken away.
    expect(numberFilter(said("en"), ROOM_ITEMS, ["unknown:zu wenige"]).asked).toEqual([
      "unknown:zu wenige",
    ]);
  });

  it("leaves out what no record names yet, while the records are on their way", () => {
    const entries = (waiting: boolean) => {
      const { asked, groups } = numberFilter(said("de"), [], ["unknown:few", "gut"], waiting);
      return { asked, unknown: groups.flatMap(({ unknown }) => unknown ?? []) };
    };
    // It is still asked for, so that a tick set meanwhile takes nothing away.
    expect(entries(true)).toEqual({ asked: ["unknown:few", "gut"], unknown: [] });
    expect(entries(false).unknown).toEqual(["few"]);
  });

  describe("shared by two words", () => {
    const shared: DatabaseNumberProperty = {
      ...HUMIDITY,
      unknown: (room) => {
        const own = said("de").unknown?.(room);
        return own ? { ...own, id: "none" } : null;
      },
    };
    const words = unknownsOf(shared, ROOM_ITEMS);

    it("is one group, and hidden whichever of the words it was kept by", () => {
      expect(grouped(shared).sections).toEqual([
        ["unknown:none", "k. A."],
        [NO_VALUE, "Not set"],
      ]);
      for (const key of ["unknown:k. A.", "unknown:zu wenige", "unknown:none"]) {
        expect(grouped(shared, [key]), key).toEqual({
          sections: [[NO_VALUE, "Not set"]],
          hidden: [["unknown:none", "k. A."]],
        });
        expect(withoutHidden([key, "gut"], "unknown:none", words), key).toEqual(["gut"]);
      }
    });

    it("is one entry in the filter, ticked by either word", () => {
      for (const key of ["unknown:k. A.", "unknown:zu wenige"]) {
        const { asked, groups } = numberFilter(shared, ROOM_ITEMS, [key]);
        expect(asked, key).toEqual(["unknown:none"]);
        expect(
          groups.filter(({ unknown }) => unknown).map(({ key }) => key),
          key,
        ).toEqual(["unknown:none"]);
      }
    });
  });

  it("is shown again alone where two ids share the word it was hidden by", () => {
    const words = [
      { key: "unknown:a", word: "k. A." },
      { key: "unknown:b", word: "k. A." },
    ];
    expect(withoutHidden(["unknown:k. A."], "unknown:a", words)).toEqual(["unknown:b"]);
  });
});

describe("the filter's entry for the empty ones", () => {
  const offers = (
    property: DatabaseNumberProperty,
    items: readonly DatabaseItem[],
    asked: DatabaseFilter["values"] = [],
  ) => numberFilter(property, items, asked).groups.some(({ key }) => key === NO_VALUE);
  const room = (id: string) => ROOM_ITEMS.filter((item) => item.id === id);

  it("is there while a record is empty without a word", () => {
    expect(offers(HUMIDITY, ROOM_ITEMS)).toBe(true);
    expect(offers(HUMIDITY, room("r9"))).toBe(true);
  });

  it("is not where every empty one has a word, or none is empty", () => {
    const said = ROOM_ITEMS.filter(({ id }) => id !== "r9");
    expect(offers(HUMIDITY, said)).toBe(false);
    expect(offers(HUMIDITY, room("r1"))).toBe(false);
  });

  it("does not count a number that is still on its way", () => {
    const waiting = room("r9").map((item) => ({ ...item, pending: ["feuchte"] }));
    expect(offers(HUMIDITY, waiting)).toBe(false);
  });

  it("stays where the view asks for it, to be taken away", () => {
    expect(offers(HUMIDITY, room("r1"), [null])).toBe(true);
  });

  it("stays where a number has no words, and where the list would be empty", () => {
    expect(offers({ ...HUMIDITY, unknown: undefined }, room("r1"))).toBe(true);
    expect(offers({ ...plain, unknown: () => null }, [])).toBe(true);
    expect(offers({ ...plain, unknown: () => null }, [item(1)])).toBe(false);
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
