import { describe, expect, it } from "vitest";

import { de, en } from "@/locale/messages";

import { newSection, sectionsToCreateIn } from "./abilities";
import { tableFit, tableTitleTrack, tableTrack } from "./column-fit";
import { columnRooms } from "./column-room";
import { columnTrack } from "./database-view-column-resize";
import {
  applyChange,
  canGroupBy,
  groupsOf,
  heldKeys,
  layoutPatch,
  leastWidth,
  matchesFilters,
  matchesQuery,
  minColumnWidth,
  NO_VALUE,
  reflects,
  sectionsOf,
  sortItems,
  starsOf,
  unknownOf,
  valuesForNew,
  visibleItems,
  withGroupValue,
} from "./model";
import { keyName, sectionName } from "./parts";
import type {
  DatabaseChange,
  DatabaseFilter,
  DatabaseGroup,
  DatabaseItem,
  DatabaseProperty,
  DatabaseRatingProperty,
  DatabaseValue,
} from "./types";

const OLD = { word: "k. A.", reason: "Im alten Laden gab es keine Sterne" };
const stars: DatabaseRatingProperty = {
  id: "sterne",
  label: "Sterne",
  type: "rating",
  unknown: ({ values }) => (values.alt === true ? OLD : null),
};
const review = (id: string, sterne?: DatabaseValue): DatabaseItem => ({
  id,
  title: id,
  values: sterne === undefined ? {} : { sterne },
});
const old: DatabaseItem = { id: "alt", title: "alt", values: { sterne: null, alt: true } };
const reviews = [
  review("zwei", 2),
  review("leer", null),
  review("fuenf", 5),
  review("fast", 4.6),
  review("vier", 4),
  old,
  review("eins", 1),
];
const ids = (items: readonly DatabaseItem[]) => items.map(({ id }) => id);
const starsAt = (items: readonly DatabaseItem[], id: string) =>
  items.find((item) => item.id === id)?.values.sterne;

describe("the group of a rating", () => {
  it("is its whole stars", () => {
    expect(heldKeys(stars, 4)).toEqual(["4"]);
    expect(heldKeys(stars, 4.05)).toEqual(["4"]);
    expect(heldKeys(stars, 4.95)).toEqual(["4"]);
    expect(heldKeys(stars, 5)).toEqual(["5"]);
  });

  it("is the one its drawing looks like, also where two decimals make it whole", () => {
    expect(heldKeys(stars, 4.996)).toEqual(["5"]);
    expect(heldKeys(stars, 9)).toEqual(["5"]);
    expect(heldKeys({ ...stars, max: 10 }, 9)).toEqual(["9"]);
  });

  it("is none without a rating, and one of its own for no whole star", () => {
    for (const value of [null, undefined, Number.NaN]) expect(heldKeys(stars, value)).toEqual([]);
    expect(heldKeys(stars, 0)).toEqual(["0"]);
    expect(heldKeys(stars, 0.5)).toEqual(["0"]);
  });
});

describe("the number of stars", () => {
  it("is five unless the property says another, and whole", () => {
    expect(starsOf(stars)).toBe(5);
    expect(starsOf({ ...stars, max: 10 })).toBe(10);
    expect(starsOf({ ...stars, max: 0 })).toBe(1);
  });
});

describe("sorting by stars", () => {
  const sorted = (direction: "asc" | "desc") =>
    ids(sortItems(reviews, [stars], { property: "sterne", direction }));

  it("goes by the number, with the decimals", () => {
    expect(sorted("asc").slice(0, 5)).toEqual(["eins", "zwei", "vier", "fast", "fuenf"]);
    expect(sorted("desc").slice(0, 5)).toEqual(["fuenf", "fast", "vier", "zwei", "eins"]);
  });

  it("puts what has none last either way", () => {
    expect(sorted("asc").slice(-2)).toEqual(["leer", "alt"]);
    expect(sorted("desc").slice(-2)).toEqual(["leer", "alt"]);
  });
});

describe("filtering by stars", () => {
  const passing = (...values: DatabaseFilter["values"]) =>
    ids(reviews.filter((item) => matchesFilters(item, [stars], [{ property: "sterne", values }])));

  it("takes one number of stars or several", () => {
    expect(passing("2")).toEqual(["zwei"]);
    expect(passing("1", "2")).toEqual(["zwei", "eins"]);
  });

  it("finds an average under its whole stars", () => {
    expect(passing("4")).toEqual(["fast", "vier"]);
    expect(passing("5")).toEqual(["fuenf"]);
  });

  it("finds the empty ones, the unknown among them, under none", () => {
    expect(passing(null)).toEqual(["leer", "alt"]);
    expect(passing(null, "1")).toEqual(["leer", "alt", "eins"]);
  });

  it("goes with a sort and a search", () => {
    const view = {
      filters: [{ property: "sterne", values: ["4", "5"] }],
      sort: { property: "sterne", direction: "asc" as const },
    };
    expect(ids(visibleItems(reviews, [stars], view))).toEqual(["vier", "fast", "fuenf"]);
    expect(ids(visibleItems(reviews, [stars], view, "fa"))).toEqual(["fast"]);
  });

  it("is searched by the word for what nobody knows, as a number is", () => {
    expect(matchesQuery(old, [stars], "k. A.")).toBe(true);
    expect(unknownOf(stars, old)).toEqual(OLD);
    expect(unknownOf(stars, review("a", 0))).toBeUndefined();
  });
});

describe("grouping by stars", () => {
  const view = { groupBy: "sterne" };
  const keys = (options?: Parameters<typeof sectionsOf>[3], items = reviews) =>
    sectionsOf(items, [stars], view, options).sections.map(({ key }) => key);

  it("is offered, and a board takes it", () => {
    expect(canGroupBy(stars)).toBe(true);
    expect(layoutPatch([stars], {}, "board")).toMatchObject({ type: "board", groupBy: "sterne" });
  });

  it("puts the empty ones first, then the most stars", () => {
    expect(keys()).toEqual([NO_VALUE, "5", "4", "2", "1"]);
    const { sections } = sectionsOf(reviews, [stars], view);
    expect(sections.map(({ items }) => ids(items))).toEqual([
      ["leer", "alt"],
      ["fuenf"],
      ["fast", "vier"],
      ["zwei"],
      ["eins"],
    ]);
  });

  it("keeps a board's empty columns, but none for no star", () => {
    expect(keys({ keepEmpty: true }, [])).toEqual(["5", "4", "3", "2", "1"]);
    expect(keys({ keepEmpty: true }, [review("a", 0.5)])).toEqual(["5", "4", "3", "2", "1", "0"]);
  });

  it("loses no record, whatever its number", () => {
    const odd = [-1, 0, 0.4, 5, 7, 4.999].map((value, index) => review(`${index}`, value));
    const { sections } = sectionsOf(odd, [stars], view);
    expect(sections.flatMap(({ items }) => ids(items)).toSorted()).toEqual(ids(odd));
  });

  it("hides a group by its stars", () => {
    const hiding = sectionsOf(reviews, [stars], { ...view, hiddenGroups: ["5"] });
    expect(hiding.sections.map(({ key }) => key)).not.toContain("5");
    expect(hiding.hidden.map(({ stars: of }) => of)).toEqual([{ count: 5, max: 5 }]);
  });

  it("has as many groups as stars", () => {
    expect(groupsOf({ ...stars, max: 3 }).map(({ key }) => key)).toEqual([
      NO_VALUE,
      "3",
      "2",
      "1",
      "0",
    ]);
  });

  it("names a group in words", () => {
    const words = de.databaseView;
    const names = groupsOf(stars).map((group) => sectionName({ ...group, items: [] }, words));
    expect(names).toEqual([
      "Ohne Angabe",
      "5 Sterne",
      "4 Sterne",
      "3 Sterne",
      "2 Sterne",
      "1 Stern",
      "0 Sterne",
    ]);
    expect(keyName(stars, "1", en.databaseView)).toBe("1 star");
    expect(keyName(stars, "ohne", words)).toBe("ohne");
  });
});

describe("a change of stars", () => {
  const move = (id: string, value: string | null, from: string): DatabaseChange => ({
    type: "move",
    ids: [id],
    from: [{ id, group: { property: "sterne", value: from } }],
    group: { property: "sterne", value },
    place: { after: null, before: null, index: 0 },
    via: "pointer",
  });

  it("is the group's number, not its text", () => {
    const moved = applyChange(reviews, move("zwei", "4", "2"), [stars]);
    expect(starsAt(moved, "zwei")).toBe(4);
    expect(starsAt(applyChange(reviews, move("zwei", null, "2"), [stars]), "zwei")).toBeNull();
  });

  it("leaves an average as it is in its own group", () => {
    expect(withGroupValue(review("a", 4.6), stars, "4", "4").values.sterne).toBe(4.6);
    expect(withGroupValue(review("a", 4.6), stars, "4", "5").values.sterne).toBe(5);
  });

  it("is reflected once the records stand in the group", () => {
    const change = move("zwei", "4", "2");
    expect(reflects(reviews, change, [stars])).toBe(false);
    expect(reflects(applyChange(reviews, change, [stars]), change, [stars])).toBe(true);
    const taken = move("zwei", null, "2");
    expect(reflects(reviews, taken, [stars])).toBe(false);
    expect(reflects(applyChange(reviews, taken, [stars]), taken, [stars])).toBe(true);
  });

  it("is reflected as a value of a record too", () => {
    const change: DatabaseChange = {
      type: "update",
      ids: ["zwei"],
      patch: { values: { sterne: 3 } },
    };
    expect(reflects(reviews, change, [stars])).toBe(false);
    expect(reflects(applyChange(reviews, change, [stars]), change, [stars])).toBe(true);
  });

  it("starts a new record with the stars of its group, or of the one a filter asks for", () => {
    const group = { property: "sterne", value: "3" };
    expect(valuesForNew([stars], {}, group)).toEqual({ sterne: 3 });
    expect(valuesForNew([stars], {}, { property: "sterne", value: null })).toEqual({
      sterne: null,
    });
    const filters = [{ property: "sterne", values: ["2"] }];
    expect(valuesForNew([stars], { filters }, null)).toEqual({ sterne: 2 });
    const two = [{ property: "sterne", values: ["1", "2"] }];
    expect(valuesForNew([stars], { filters: two }, null)).toEqual({});
  });
});

describe("a column of stars", () => {
  const roomOf = columnRooms({ locale: "de-DE", points: (amount) => amount });

  it("is as wide whatever its records hold", () => {
    const wide = roomOf(stars, [review("a", 5)]);
    expect(roomOf({ ...stars }, [review("a", 1)])).toBe(wide);
    expect(roomOf({ ...stars }, [review("a", null)])).toBe(wide);
    expect(roomOf({ ...stars }, [])).toBe(wide);
  });

  it("is never cut, and holds all its stars at its narrowest", () => {
    expect(tableTrack(stars, false)).toBe("max-content");
    expect(minColumnWidth("rating")).toBe(leastWidth(stars, "filled"));
    // Ten stars of 14px with 2px between, and what stands around a value.
    expect(leastWidth({ ...stars, max: 10 }, "filled")).toBe(158 + 25);
  });

  const fit = (property: DatabaseProperty) =>
    tableFit([{ property, room: roomOf(property, []), least: leastWidth(property, "filled") }], {
      quickKeys: 0,
      scrolls: false,
      widthOf: () => "--w",
    });

  it("lets the title give way on a phone where it comes first, and only there", () => {
    // Ten stars with what stands around them (158 + 25), and the row's end (36).
    expect(fit({ ...stars, max: 10 }).title).toBe("minmax(min(15rem,45%,100% - 13.6875rem),22rem)");
    expect(fit({ id: "zahl", label: "Zahl", type: "number" }).title).toBe(tableTitleTrack);
  });

  it("takes from the title what its stars need, not what its name does", () => {
    const long = { ...stars, label: "Durchschnittliche Kundenbewertung" };
    expect(fit(long).title).toBe(fit(stars).title);
  });

  it("holds a title that was set to the same bound", () => {
    const track = columnTrack("title", 300, { scrolls: false, pins: false });
    expect(track).toBe("minmax(min(300px,15rem,45%,var(--database-view-title-most,100%)),300px)");
    expect(fit({ ...stars, max: 10 }).titleMost).toBe("100% - 13.6875rem");
    expect(fit({ id: "zahl", label: "Zahl", type: "number" }).titleMost).toBeUndefined();
  });
});

describe("a new record outside the groups", () => {
  const rated = [review("fuenf", 5), review("zwei", 2)];
  const view = { groupBy: "sterne" };
  const startsIn = (
    create: boolean | ((group: DatabaseGroup | null) => boolean),
    hidden?: string[],
  ) => {
    const { sections } = sectionsToCreateIn({ create }, rated, [stars], {
      ...view,
      hiddenGroups: hidden,
    });
    return newSection({ create }, sections, stars, hidden);
  };

  it("starts without a rating, never with five stars nobody gave", () => {
    expect(startsIn(true)).toBe(NO_VALUE);
    expect(startsIn(() => true)).toBe(NO_VALUE);
  });

  it("starts where the page lets it, if not there", () => {
    expect(startsIn((group) => group?.value === "4")).toBe("4");
    expect(startsIn(false)).toBeUndefined();
  });

  it("starts nowhere while the group without a rating is hidden", () => {
    expect(startsIn(true, [NO_VALUE])).toBeUndefined();
  });

  it("finds its group there, though it holds no record yet", () => {
    const keys = (started?: string) =>
      sectionsToCreateIn({ create: true }, rated, [stars], view, started).sections.map(
        ({ key }) => key,
      );
    expect(keys()).not.toContain(NO_VALUE);
    expect(keys("5")).not.toContain(NO_VALUE);
    expect(keys(NO_VALUE)[0]).toBe(NO_VALUE);
  });
});
