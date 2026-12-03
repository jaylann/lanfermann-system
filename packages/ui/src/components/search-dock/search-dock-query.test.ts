import { describe, expect, it } from "vitest";

import {
  addToken,
  apply,
  completion,
  isActive,
  isSearching,
  type Matcher,
  parseTyped,
  removeToken,
  sameSearch,
  type SearchDockFilter,
  type SearchDockRecent,
  suggest,
  summary,
  toggleToken,
  tokenLabel,
  tokenText,
  typedName,
} from "./search-dock-query";

/** Letters compared by their base, as Base UI's `useFilter` does with `sensitivity: "base"`. */
const collator = new Intl.Collator("de", { usage: "sort", sensitivity: "base" });
const m: Matcher = {
  startsWith: (item, query) => collator.compare(item.slice(0, query.length), query) === 0,
  contains: (item, query) => {
    for (let at = 0; at + query.length <= item.length; at += 1) {
      if (collator.compare(item.slice(at, at + query.length), query) === 0) return true;
    }
    return false;
  },
};

const folder: SearchDockFilter = {
  key: "folder",
  label: "Ordner",
  aliases: ["mappe"],
  options: [
    { value: "test", label: "Test" },
    { value: "angebote", label: "Angebote", keywords: ["Offerten"] },
    { value: "gaertnerei", label: "Gärtnerei Moser" },
  ],
};
const never: SearchDockFilter = { key: "never", label: "Nie geklickt" };
const archive: SearchDockFilter = { key: "archive", label: "Archiv" };
const tag: SearchDockFilter = {
  key: "tag",
  label: "Schlagwort",
  multiple: true,
  options: [
    { value: "kunde", label: "Kunde" },
    { value: "intern", label: "Intern" },
  ],
};
const filters = [folder, never, archive, tag];

const empty = { text: "", tokens: [] };
const recent: SearchDockRecent[] = [
  { id: "1", text: "mimi", tokens: [] },
  { id: "2", text: "Angebot Moser", tokens: [{ key: "folder", value: "angebote" }] },
  { id: "3", text: "", tokens: [] },
  { id: "4", text: "rechnung", tokens: [] },
  { id: "5", text: "mietvertrag", tokens: [] },
];

describe("parseTyped", () => {
  it("reads a filter's label, key or alias before a colon, in any case and accent", () => {
    expect(parseTyped("ordner:te", filters, m)).toEqual({ filter: folder, partial: "te" });
    expect(parseTyped("FOLDER:", filters, m)).toEqual({ filter: folder, partial: "" });
    expect(parseTyped("Mappe: Ang", filters, m)).toEqual({ filter: folder, partial: "Ang" });
  });

  it("is words when the head is no filter, has a space, or the filter has no choices", () => {
    expect(parseTyped("termin:morgen", filters, m)).toBeNull();
    expect(parseTyped("neuer ordner:test", filters, m)).toBeNull();
    expect(parseTyped("archiv:", filters, m)).toBeNull();
    expect(parseTyped(":test", filters, m)).toBeNull();
    expect(parseTyped("ordner", filters, m)).toBeNull();
  });
});

describe("tokens", () => {
  it("replaces the choice of a filter that takes one and adds to one that takes several", () => {
    const one = addToken(
      [{ key: "folder", value: "test" }],
      { key: "folder", value: "angebote" },
      filters,
    );
    expect(one).toEqual([{ key: "folder", value: "angebote" }]);
    const two = addToken(
      [{ key: "tag", value: "kunde" }],
      { key: "tag", value: "intern" },
      filters,
    );
    expect(two).toEqual([
      { key: "tag", value: "kunde" },
      { key: "tag", value: "intern" },
    ]);
  });

  it("leaves a filter that is already on as it is", () => {
    const tokens = [{ key: "never" }];
    expect(addToken(tokens, { key: "never" }, filters)).toBe(tokens);
  });

  it("turns a filter off and toggles it", () => {
    const tokens = [{ key: "never" }, { key: "folder", value: "test" }];
    expect(removeToken(tokens, { key: "never" })).toEqual([{ key: "folder", value: "test" }]);
    expect(toggleToken(tokens, { key: "never" }, filters)).toEqual([
      { key: "folder", value: "test" },
    ]);
    expect(toggleToken([], { key: "never" }, filters)).toEqual([{ key: "never" }]);
    expect(isActive(tokens, { key: "folder", value: "test" })).toBe(true);
    expect(isActive(tokens, { key: "folder" })).toBe(false);
  });

  it("reads a token as its filter and choice, and an unknown one as its value", () => {
    expect(tokenLabel({ key: "folder", value: "test" }, filters)).toEqual({
      name: "Ordner",
      value: "Test",
    });
    expect(tokenLabel({ key: "never" }, filters)).toEqual({ value: "Nie geklickt" });
    expect(tokenLabel({ key: "old", value: "x" }, filters)).toEqual({ value: "x" });
    expect(tokenText({ key: "folder", value: "gaertnerei" }, filters)).toBe(
      "Ordner Gärtnerei Moser",
    );
  });

  it("writes a filter by its label, or by its key where the label has a space", () => {
    expect(typedName(folder)).toBe("ordner");
    expect(typedName(never)).toBe("never");
  });
});

describe("suggest", () => {
  it("offers the searches made before while nothing is typed, at most three", () => {
    const groups = suggest({ value: empty, filters, recent, m });
    expect(groups.map((group) => group.value)).toEqual(["recent"]);
    // The empty search is no search.
    expect(groups[0]?.items.map((row) => row.label)).toEqual(["mimi", "Angebot Moser", "rechnung"]);
  });

  it("offers nothing when nothing is typed and nothing was searched", () => {
    expect(suggest({ value: empty, filters, m })).toEqual([]);
  });

  it("offers only the free choices of a filter after its name and colon", () => {
    const groups = suggest({
      value: { text: "ordner:", tokens: [{ key: "folder", value: "test" }] },
      filters,
      recent,
      items: [{ value: "a", label: "Angebot" }],
      m,
    });
    expect(groups.map((group) => group.value)).toEqual(["filters"]);
    expect(groups[0]?.items.map((row) => row.id)).toEqual([
      "option:folder=angebote",
      "option:folder=gaertnerei",
    ]);
  });

  it("finds a choice by its keywords and by its letters' base", () => {
    const by = (text: string) =>
      suggest({ value: { text, tokens: [] }, filters, m })[0]?.items.map((row) => row.id);
    expect(by("ordner:offer")).toEqual(["option:folder=angebote"]);
    expect(by("ordner:gart")).toEqual(["option:folder=gaertnerei"]);
  });

  it("offers filters by name, choices by their words, then the past and what was found", () => {
    const groups = suggest({
      value: { text: "in", tokens: [] },
      filters,
      recent: [{ id: "9", text: "Intern Moser", tokens: [] }],
      items: [{ value: "a", label: "Rechnung Innenausbau" }],
      m,
    });
    expect(groups.map((group) => group.value)).toEqual(["filters", "recent", "items"]);
    expect(groups[0]?.items.map((row) => row.id)).toEqual(["option:tag=intern"]);
    expect(groups[2]?.items.map((row) => row.kind)).toEqual(["item"]);
  });

  it("offers a filter whose name begins with the words, and one without choices that is off", () => {
    const groups = suggest({ value: { text: "arch", tokens: [] }, filters, m });
    expect(groups[0]?.items.map((row) => row.id)).toEqual(["toggle:archive"]);
    const on = suggest({ value: { text: "arch", tokens: [{ key: "archive" }] }, filters, m });
    expect(on).toEqual([]);
    const named = suggest({ value: { text: "ord", tokens: [] }, filters, m });
    expect(named[0]?.items[0]).toMatchObject({ kind: "filter", id: "filter:folder" });
  });

  it("keeps each group to its limit", () => {
    const many = Array.from({ length: 9 }, (_, n) => ({ value: `${n}`, label: `Treffer ${n}` }));
    const groups = suggest({ value: { text: "tr", tokens: [] }, filters, items: many, m });
    expect(groups.find((group) => group.value === "items")?.items).toHaveLength(5);
  });

  it("does not offer the search that stands in the field as one made before", () => {
    const groups = suggest({ value: { text: "mimi", tokens: [] }, filters, recent, m });
    expect(groups.find((group) => group.value === "recent")).toBeUndefined();
  });
});

describe("apply and completion", () => {
  const value = { text: "ord", tokens: [{ key: "never" }] };

  it("writes a filter's name, turns a choice on, takes a search, and leaves an item alone", () => {
    const [filterRow] = suggest({ value, filters, m })[0]?.items ?? [];
    expect(filterRow && apply(filterRow, value, filters)).toEqual({
      text: "ordner:",
      tokens: [{ key: "never" }],
    });
    const recentRow = suggest({ value: empty, filters, recent, m })[0]?.items[1];
    expect(recentRow && apply(recentRow, value, filters)).toEqual({
      text: "Angebot Moser",
      tokens: [{ key: "folder", value: "angebote" }],
    });
    const itemRow = suggest({ value, filters, items: [{ value: "x", label: "X" }], m }).at(-1)
      ?.items[0];
    expect(itemRow && apply(itemRow, value, filters)).toBeNull();
  });

  it("completes the highlighted filter, and nothing for a search or an item", () => {
    const [row] = suggest({ value, filters, m })[0]?.items ?? [];
    expect(completion(row, value, filters, m)?.text).toBe("ordner:");
    const recentRow = suggest({ value: empty, filters, recent, m })[0]?.items[0];
    expect(completion(recentRow, empty, filters, m)).toBeNull();
  });

  it("completes the one filter a word begins, and the one choice after a colon", () => {
    expect(completion(undefined, { text: "ord", tokens: [] }, filters, m)?.text).toBe("ordner:");
    expect(completion(undefined, { text: "ordner:ang", tokens: [] }, filters, m)).toEqual({
      text: "",
      tokens: [{ key: "folder", value: "angebote" }],
    });
  });

  it("leaves Tab alone where more than one would fit, or nothing is typed", () => {
    expect(completion(undefined, { text: "ordner:", tokens: [] }, filters, m)).toBeNull();
    expect(completion(undefined, empty, filters, m)).toBeNull();
    expect(completion(undefined, { text: "zwei worte", tokens: [] }, filters, m)).toBeNull();
  });
});

describe("summary and comparing", () => {
  const quote = (text: string) => `„${text}“`;

  it("sums a search up as the words in quotes and each filter", () => {
    expect(
      summary(
        { text: " mimi ", tokens: [{ key: "folder", value: "test" }, { key: "never" }] },
        filters,
        quote,
      ),
    ).toEqual(["„mimi“", "Ordner Test", "Nie geklickt"]);
    expect(summary({ text: "", tokens: [{ key: "archive" }] }, filters, quote)).toEqual(["Archiv"]);
  });

  it("takes two searches with the same words and filters in another order as the same", () => {
    const a = { text: "mimi", tokens: [{ key: "never" }, { key: "archive" }] };
    const b = { text: "mimi ", tokens: [{ key: "archive" }, { key: "never" }] };
    expect(sameSearch(a, b)).toBe(true);
    expect(sameSearch(a, { ...b, tokens: [{ key: "never" }] })).toBe(false);
    expect(isSearching(empty)).toBe(false);
    expect(isSearching({ text: " ", tokens: [{ key: "never" }] })).toBe(true);
  });
});
