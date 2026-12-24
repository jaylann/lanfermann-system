/**
 * What a `SearchDock` searches for, as data: the text and the filters (tokens), what is
 * suggested for them, what Tab completes, and how the closed dock sums it up. Plain functions,
 * no hooks, so they are tested without a page.
 *
 * Matching is the caller's: a `Matcher` compares letters the way the page's language does
 * (Base UI's `useFilter` set to `sensitivity: "base"`, so „gart“ finds „Gärtnerei“).
 */
import type { ReactNode } from "react";

import type { FileThumbProps } from "@/components/file-thumb/file-thumb";
import type { IconSvgElement } from "@/components/icon/icon";

/**
 * One filter that is on. `value` is the option chosen („test“ for the folder Test); a filter
 * that is only on or off („Nie geklickt“) has none.
 */
export type SearchDockToken = { key: string; value?: string };

/** What is searched for: the words typed, and the filters that are on. */
export type SearchDockValue = { text: string; tokens: readonly SearchDockToken[] };

/** One of the choices of a filter: a folder, a state. */
export type SearchDockFilterOption = {
  value: string;
  /** As it reads on the chip and in the suggestions: „Test“. */
  label: string;
  /** Other words that find it. */
  keywords?: readonly string[];
};

/** A filter the page offers. */
export type SearchDockFilter = {
  /** Its key in the page's address and the value: `folder`. Also typed before a colon. */
  key: string;
  /** Its name as it reads: „Ordner“. Typed before a colon as well: `ordner:test`. */
  label: string;
  /** More names that may be typed before the colon. */
  aliases?: readonly string[];
  /** A 16px symbol for its suggestions. */
  icon?: IconSvgElement;
  /** Its choices. Without any it is only on or off, and its label is the chip. */
  options?: readonly SearchDockFilterOption[];
  /** Whether several of its choices may be on at once. Otherwise a new one replaces the old. */
  multiple?: boolean;
};

/** A search that was made before, as the caller keeps it (from `onSubmit`). */
export type SearchDockRecent = SearchDockValue & { id: string };

/**
 * The picture of a suggestion (`SearchDockItem.thumb`): what a `FileThumb` needs to draw a file.
 * Only these four fields reach the page, so a file's own record can be passed whole.
 */
export type SearchDockThumb = Pick<FileThumbProps, "kind" | "src" | "name" | "type">;

/** Something the search found that can be gone to at once: a row of the list. */
export type SearchDockItem = {
  value: string;
  label: string;
  /**
   * The language of the label as a BCP 47 tag („de“), where it may differ from the page's: a
   * title written before the app changed its language. It goes on the label alone, so a screen
   * reader speaks it in that language; the prefix, the detail and the action are the page's.
   */
  lang?: string;
  /** What leads up to it, muted before the label: a folder. */
  prefix?: string;
  /** A 16px symbol before the label: what kind of thing it is. */
  icon?: IconSvgElement;
  /**
   * A small picture in the symbol's place, for a file whose look tells it apart better than its
   * name: an image's own address in `src`, the file's name and MIME type for the quiet checker
   * under a picture that may be see-through. A file without a picture shows its kind's symbol on
   * the well, and so does one whose picture does not load. Drawn as a `FileThumb` at 24px, which
   * fills its square; with it, `icon` is not shown.
   */
  thumb?: SearchDockThumb;
  /**
   * A quieter fact at the row's end. With a mouse the action takes its place while the row is
   * highlighted; assistive tech hears it still.
   */
  detail?: ReactNode;
  /** What Enter does with it, shown on the row while it is highlighted: „Öffnen“. */
  action?: string;
};

/** Compares letters as the page's language does. Base UI's `useFilter` gives one. */
export type Matcher = {
  contains: (item: string, query: string) => boolean;
  startsWith: (item: string, query: string) => boolean;
};

/** One row of the suggestions, by what taking it does. */
export type Suggestion =
  /** Writes the filter's name and a colon, so its choices are suggested next. */
  | { kind: "filter"; id: string; label: string; filter: SearchDockFilter }
  /** Turns one choice of a filter on. */
  | {
      kind: "option";
      id: string;
      label: string;
      filter: SearchDockFilter;
      option: SearchDockFilterOption;
    }
  /** Turns a filter without choices on. */
  | { kind: "toggle"; id: string; label: string; filter: SearchDockFilter }
  /** Takes a search made before. */
  | { kind: "recent"; id: string; label: string; recent: SearchDockRecent }
  /** Goes to something the search found. */
  | { kind: "item"; id: string; label: string; item: SearchDockItem };

export type SuggestionGroupName = "filters" | "recent" | "items";

/** A group of suggestions, as Base UI's grouped `items` take it (`value` and `items`). */
export type SuggestionGroup = { value: SuggestionGroupName; items: Suggestion[] };

/** How many of each are suggested at most. */
export const suggestionLimits = { filters: 5, options: 8, recent: 3, items: 5 } as const;

/** The same name, the way the page's language compares letters: „Ordner“ is „ordner“. */
function same(m: Matcher, a: string, b: string) {
  return a.length > 0 && m.startsWith(a, b) && m.startsWith(b, a);
}

/** Every name a filter may be typed by. */
function namesOf(filter: SearchDockFilter) {
  return [filter.label, filter.key, ...(filter.aliases ?? [])];
}

/**
 * The name a filter is written with before its colon: its label in small letters, or its key
 * where the label has a space in it („Nie geklickt“).
 */
export function typedName(filter: SearchDockFilter): string {
  return /\s/.test(filter.label) ? filter.key : filter.label.toLocaleLowerCase();
}

/**
 * The filter whose choices are being typed, and what has been typed of the choice: `ordner:te`
 * is the filter Ordner and „te“. Only the whole text counts, and only a filter with choices:
 * „Termin: morgen“ in the middle of a search is words.
 */
export function parseTyped(
  text: string,
  filters: readonly SearchDockFilter[],
  m: Matcher,
): { filter: SearchDockFilter; partial: string } | null {
  const colon = text.indexOf(":");
  if (colon <= 0) return null;
  const head = text.slice(0, colon).trim();
  if (head === "" || /\s/.test(head)) return null;
  const filter = filters.find(
    (each) => each.options !== undefined && namesOf(each).some((name) => same(m, name, head)),
  );
  return filter ? { filter, partial: text.slice(colon + 1).trimStart() } : null;
}

/** Whether this filter (with this choice) is on. */
export function isActive(tokens: readonly SearchDockToken[], token: SearchDockToken): boolean {
  return tokens.some((each) => each.key === token.key && each.value === token.value);
}

/** A key for React and for comparing tokens: `folder=test`. */
export function tokenKey(token: SearchDockToken): string {
  return token.value === undefined ? token.key : `${token.key}=${token.value}`;
}

/**
 * Turns a filter on. A filter that takes one choice gives up the old one; one that takes
 * several adds it. Nothing changes if it is already on.
 */
export function addToken(
  tokens: readonly SearchDockToken[],
  token: SearchDockToken,
  filters: readonly SearchDockFilter[],
): readonly SearchDockToken[] {
  if (isActive(tokens, token)) return tokens;
  const multiple = filters.find((filter) => filter.key === token.key)?.multiple ?? false;
  const kept = multiple ? tokens : tokens.filter((each) => each.key !== token.key);
  return [...kept, token];
}

/** Turns a filter off. */
export function removeToken(
  tokens: readonly SearchDockToken[],
  token: SearchDockToken,
): readonly SearchDockToken[] {
  return tokens.filter((each) => !(each.key === token.key && each.value === token.value));
}

/** Turns a filter on, or off again if it was on. */
export function toggleToken(
  tokens: readonly SearchDockToken[],
  token: SearchDockToken,
  filters: readonly SearchDockFilter[],
): readonly SearchDockToken[] {
  return isActive(tokens, token) ? removeToken(tokens, token) : addToken(tokens, token, filters);
}

/**
 * How a token reads: the filter's name and the choice („Ordner“, „Test“), or only the name of
 * a filter without choices. A token the page does not know (from an old address) reads as its
 * value, or its key.
 */
export function tokenLabel(
  token: SearchDockToken,
  filters: readonly SearchDockFilter[],
): { name?: string; value: string } {
  const filter = filters.find((each) => each.key === token.key);
  if (!filter) return { value: token.value ?? token.key };
  if (token.value === undefined) return { value: filter.label };
  const option = filter.options?.find((each) => each.value === token.value);
  return { name: filter.label, value: option?.label ?? token.value };
}

/** A token read out as one piece of text: „Ordner Test“. */
export function tokenText(token: SearchDockToken, filters: readonly SearchDockFilter[]): string {
  const { name, value } = tokenLabel(token, filters);
  return name === undefined ? value : `${name} ${value}`;
}

/** Whether two searches are the same: the same words, the same filters in any order. */
export function sameSearch(a: SearchDockValue, b: SearchDockValue): boolean {
  if (a.text.trim() !== b.text.trim() || a.tokens.length !== b.tokens.length) return false;
  const keys = new Set(a.tokens.map(tokenKey));
  return b.tokens.every((token) => keys.has(tokenKey(token)));
}

/** Whether anything is searched for: words, or a filter. */
export function isSearching(value: SearchDockValue): boolean {
  return value.text.trim() !== "" || value.tokens.length > 0;
}

function optionMatches(option: SearchDockFilterOption, typed: string, m: Matcher) {
  return (
    typed === "" ||
    m.contains(option.label, typed) ||
    (option.keywords?.some((keyword) => m.contains(keyword, typed)) ?? false)
  );
}

/** The choices of a filter that are not on yet and match what is typed. */
function freeOptions(
  filter: SearchDockFilter,
  typed: string,
  tokens: readonly SearchDockToken[],
  m: Matcher,
) {
  return (filter.options ?? []).filter(
    (option) =>
      !isActive(tokens, { key: filter.key, value: option.value }) &&
      optionMatches(option, typed, m),
  );
}

function optionRow(filter: SearchDockFilter, option: SearchDockFilterOption): Suggestion {
  return {
    kind: "option",
    id: `option:${filter.key}=${option.value}`,
    label: option.label,
    filter,
    option,
  };
}

/**
 * What is suggested for a search, in groups: filters that match what is typed, searches made
 * before, and what the caller found.
 *
 * - Nothing typed: the searches made before, if any.
 * - A filter's name and a colon (`ordner:te`): only that filter's choices that are not on yet.
 * - Words: filters whose name begins with them (taking one writes its name and a colon),
 *   filters without choices and choices of any filter that contain them, searches made before
 *   that contain them, and the caller's `items`, which it has matched itself.
 *
 * Empty groups are left out.
 */
export function suggest({
  value,
  filters,
  recent = [],
  items = [],
  m,
}: {
  value: SearchDockValue;
  filters: readonly SearchDockFilter[];
  recent?: readonly SearchDockRecent[];
  items?: readonly SearchDockItem[];
  m: Matcher;
}): SuggestionGroup[] {
  const groups: SuggestionGroup[] = [];
  const typed = parseTyped(value.text, filters, m);
  if (typed) {
    const options = freeOptions(typed.filter, typed.partial, value.tokens, m)
      .slice(0, suggestionLimits.options)
      .map((option) => optionRow(typed.filter, option));
    if (options.length > 0) groups.push({ value: "filters", items: options });
    return groups;
  }

  const text = value.text.trim();
  const before = recent.filter(
    (search) =>
      isSearching(search) &&
      !sameSearch(search, value) &&
      (text === "" || m.contains(search.text, text)),
  );

  if (text !== "") {
    const rows: Suggestion[] = [];
    for (const filter of filters) {
      const named = namesOf(filter).some((name) => m.startsWith(name, text));
      if (filter.options === undefined) {
        const token = { key: filter.key };
        if ((named || m.contains(filter.label, text)) && !isActive(value.tokens, token)) {
          rows.push({ kind: "toggle", id: `toggle:${filter.key}`, label: filter.label, filter });
        }
      } else if (named && freeOptions(filter, "", value.tokens, m).length > 0) {
        rows.push({ kind: "filter", id: `filter:${filter.key}`, label: filter.label, filter });
      }
    }
    for (const filter of filters) {
      for (const option of freeOptions(filter, text, value.tokens, m)) {
        rows.push(optionRow(filter, option));
      }
    }
    if (rows.length > 0) {
      groups.push({ value: "filters", items: rows.slice(0, suggestionLimits.filters) });
    }
  }

  if (before.length > 0) {
    groups.push({
      value: "recent",
      items: before.slice(0, suggestionLimits.recent).map((search) => ({
        kind: "recent",
        id: `recent:${search.id}`,
        label: search.text.trim(),
        recent: search,
      })),
    });
  }

  if (text !== "" && items.length > 0) {
    groups.push({
      value: "items",
      items: items.slice(0, suggestionLimits.items).map((item) => ({
        kind: "item",
        id: `item:${item.value}`,
        label: item.label,
        item,
      })),
    });
  }
  return groups;
}

/** What taking a suggestion does to the search, for the kinds that change it. */
export function apply(
  suggestion: Suggestion,
  value: SearchDockValue,
  filters: readonly SearchDockFilter[],
): SearchDockValue | null {
  switch (suggestion.kind) {
    case "filter":
      return { text: `${typedName(suggestion.filter)}:`, tokens: value.tokens };
    case "option":
      return {
        text: "",
        tokens: addToken(
          value.tokens,
          { key: suggestion.filter.key, value: suggestion.option.value },
          filters,
        ),
      };
    case "toggle":
      return { text: "", tokens: addToken(value.tokens, { key: suggestion.filter.key }, filters) };
    case "recent":
      return { text: suggestion.recent.text, tokens: suggestion.recent.tokens };
    case "item":
      return null;
  }
}

/**
 * What Tab does: complete a filter, never leave the field for it. A highlighted filter writes
 * its name and colon, a highlighted choice is turned on. With nothing highlighted, the one
 * choice that matches what follows a colon is turned on, and a word that begins only one
 * filter's name becomes that name and a colon. Otherwise `null`: Tab moves on as it always does.
 */
export function completion(
  highlighted: Suggestion | undefined,
  value: SearchDockValue,
  filters: readonly SearchDockFilter[],
  m: Matcher,
): SearchDockValue | null {
  if (highlighted) {
    return highlighted.kind === "recent" || highlighted.kind === "item"
      ? null
      : apply(highlighted, value, filters);
  }
  const typed = parseTyped(value.text, filters, m);
  if (typed) {
    const options = freeOptions(typed.filter, typed.partial, value.tokens, m);
    const [only] = options;
    return options.length === 1 && only
      ? apply(optionRow(typed.filter, only), value, filters)
      : null;
  }
  const text = value.text.trim();
  if (text === "" || /\s/.test(text)) return null;
  const named = filters.filter(
    (filter) =>
      filter.options !== undefined && namesOf(filter).some((name) => m.startsWith(name, text)),
  );
  const [only] = named;
  return named.length === 1 && only ? { text: `${typedName(only)}:`, tokens: value.tokens } : null;
}

/**
 * The pieces the closed dock shows of a search, in reading order: the words in quotes, then
 * each filter („Ordner Test“). `quote` puts the page language's quotation marks around words.
 */
export function summary(
  value: SearchDockValue,
  filters: readonly SearchDockFilter[],
  quote: (text: string) => string,
): string[] {
  const text = value.text.trim();
  return [
    ...(text === "" ? [] : [quote(text)]),
    ...value.tokens.map((token) => tokenText(token, filters)),
  ];
}
