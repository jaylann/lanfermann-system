/**
 * What a `DatabaseView` does with its records, without React: which are shown and in what order,
 * how they fall into groups, and how a change is written into them. Pure, so every rule is tested
 * on its own (`model.test.ts`).
 */
import { starsGiven, starsWidth } from "@/components/rating/rating-value";
import { type Band, bandOf } from "@/lib/bands";
import type { Messages } from "@/locale/messages";

import type { OptionChipLook } from "./option-chip";
import type {
  DatabaseCalendarConfig,
  DatabaseCalendarSpan,
  DatabaseChange,
  DatabaseFilter,
  DatabaseGroup,
  DatabaseItem,
  DatabaseNumberProperty,
  DatabaseOption,
  DatabasePerson,
  DatabasePlace,
  DatabaseProperty,
  DatabasePropertyType,
  DatabaseRatingProperty,
  DatabaseSort,
  DatabaseUnknown,
  DatabaseValue,
  DatabaseViewConfig,
  DatabaseViewType,
} from "./types";

/** The key of the group of records whose property is empty („Ohne Status“). */
export const NO_VALUE = "__none__";

/** The key of the numbers that are there and in no band, in a filter and as a group. */
export const NO_BAND = "__value__";

/**
 * What the key of a number nobody knows begins with, before its `id` or, without one, its word:
 * `"unknown:none-yet"`, `"unknown:k. A."`.
 */
const UNKNOWN = "unknown:";

/**
 * What follows in the key of a number nobody knows, `undefined` for any other key: its word, or an
 * `id`, whose word only the records can tell (`KeyedUnknown`).
 */
export function unknownWordOf(key: string): string | undefined {
  return key.startsWith(UNKNOWN) ? key.slice(UNKNOWN.length) : undefined;
}

/**
 * The word of a number nobody knows and the key it goes by, in a filter and as a group. Two words
 * under one `id` are two of them: a view can have been kept by either.
 */
export type KeyedUnknown = { key: string; word: string };

const keyedUnknown = ({ id, word }: DatabaseUnknown): KeyedUnknown => ({
  key: UNKNOWN + (id || word),
  word,
});

/** A group's key: the value it stands for, or `NO_VALUE`. */
export function groupKey(value: string | null): string {
  return value ?? NO_VALUE;
}

export function propertyById(
  properties: readonly DatabaseProperty[],
  id: string | null | undefined,
): DatabaseProperty | undefined {
  return id == null ? undefined : properties.find((property) => property.id === id);
}

export function optionById(
  property: DatabaseProperty | undefined,
  id: string | null | undefined,
): DatabaseOption | undefined {
  if (!property || id == null || !("options" in property)) return undefined;
  return property.options.find((option) => option.id === id);
}

export function personById(
  property: DatabaseProperty | undefined,
  id: string | null | undefined,
): DatabasePerson | undefined {
  if (!property || id == null || property.type !== "person") return undefined;
  return property.people.find((person) => person.id === id);
}

/** The ids a choice or person value holds: none, one or several. */
export function valuesOf(value: DatabaseValue | undefined): string[] {
  if (typeof value === "string") return value === "" ? [] : [value];
  if (Array.isArray(value)) return value.filter((id): id is string => typeof id === "string");
  return [];
}

/** How many stars a rating has: a whole number from 1, `max` as the drawing reads it. */
export function starsOf(property: DatabaseRatingProperty): number {
  return starsGiven(null, property.max).max;
}

/**
 * The keys of the groups a record stands in, and what a filter asks for: the ids its value holds,
 * a rating's whole stars as text (`"4"` for 4.6, the row of stars that looks like its own), or a
 * number's band. A number in no band has a key of its own (`NO_BAND`), as it is not empty, and one
 * nobody knows the key of its `id` or its word (`unknown`).
 */
export function heldKeys(property: DatabaseProperty, item: DatabaseItem): string[] {
  return standing(property, item).keys;
}

/** `heldKeys`, with what stands in the place of a number nobody knows. */
function standing(
  property: DatabaseProperty,
  item: DatabaseItem,
): { keys: string[]; unknown?: KeyedUnknown } {
  const value = item.values[property.id];
  if (property.type === "number") {
    if (!canGroupBy(property)) return { keys: [] };
    if (!isEmpty(value)) {
      return { keys: [bandShown(property, value, ownBand(property, item))?.key ?? NO_BAND] };
    }
    const said = unknownOf(property, item);
    if (!said) return { keys: [] };
    const unknown = keyedUnknown(said);
    return { keys: [unknown.key], unknown };
  }
  if (property.type !== "rating") return { keys: valuesOf(value) };
  if (typeof value !== "number" || isEmpty(value)) return { keys: [] };
  return { keys: [String(starsGiven(value, property.max).whole)] };
}

/** Whether a value says nothing. `false` is a value: a checkbox that is not ticked. */
export function isEmpty(value: DatabaseValue | undefined): boolean {
  if (value === null || value === undefined || value === "") return true;
  if (Array.isArray(value)) return value.length === 0;
  return typeof value === "number" && Number.isNaN(value);
}

/**
 * What stands in place of a record's missing value (`unknown`), or `undefined` where there is
 * nothing to say: the value is there, it is still on its way (`pending`: whether it will be
 * missing is not known yet), or the page has no word for it.
 */
export function unknownOf(
  property: DatabaseProperty,
  item: DatabaseItem,
): DatabaseUnknown | undefined {
  if (!("unknown" in property) || !property.unknown) return undefined;
  if (!isEmpty(item.values[property.id]) || item.pending?.includes(property.id)) return undefined;
  return property.unknown(item) ?? undefined;
}

/** A band and what it is named by: its `id`, or its tone (`Band`). */
export type KeyedBand = { key: string; band: Band };

const keyed = new WeakMap<readonly Band[], KeyedBand[]>();

/** The bands of a number property in their order, each with its key. */
export function bandsOf({ bands }: Pick<DatabaseNumberProperty, "bands">): readonly KeyedBand[] {
  if (!bands) return [];
  let found = keyed.get(bands);
  if (!found) {
    const taken = new Set(bands.map(({ id }) => id));
    found = bands.map((band) => {
      if (band.id !== undefined) return { key: band.id, band };
      let key: string = band.tone;
      for (let count = 2; taken.has(key); count += 1) key = `${band.tone}-${count}`;
      taken.add(key);
      return { key, band };
    });
    keyed.set(bands, found);
  }
  return found;
}

/**
 * The band a number is shown in. `own` is what the record says of itself (`band(item)`); where the
 * property asks the record and nobody handed its answer over, there is none: the range alone could
 * say the opposite. The one reader of `bands` and `band`: whatever shows a band or asks for one
 * goes through here.
 */
export function bandShown(
  property: DatabaseNumberProperty,
  value: DatabaseValue | undefined,
  own?: string | null,
): KeyedBand | undefined {
  if (typeof value !== "number" || isEmpty(value)) return undefined;
  const bands = bandsOf(property);
  if (own !== undefined || property.band) return bands.find(({ key }) => key === own);
  const held = bandOf(value, property.bands);
  return bands.find(({ band }) => band === held);
}

/** What a record says its band is, for `bandShown`: `undefined` where the number decides. */
export function ownBand(property: DatabaseProperty, item: DatabaseItem): string | null | undefined {
  if (property.type !== "number" || !property.band) return undefined;
  return isEmpty(item.values[property.id]) ? null : property.band(item);
}

/** Values of one record that are unknown for the same reason, and the word they share. */
export type UnknownGroup = { unknown: DatabaseUnknown; properties: DatabaseProperty[] };

/**
 * The unknown ones among a record's values, gathered by their word and their reason: the same word
 * for another reason is a group of its own. In the order of each group's first property.
 */
export function gatherUnknown(
  properties: readonly DatabaseProperty[],
  item: DatabaseItem,
): UnknownGroup[] {
  const groups: UnknownGroup[] = [];
  for (const property of properties) {
    const unknown = unknownOf(property, item);
    if (!unknown) continue;
    const same = groups.find(
      (group) => group.unknown.word === unknown.word && group.unknown.reason === unknown.reason,
    );
    if (same) same.properties.push(property);
    else groups.push({ unknown, properties: [property] });
  }
  return groups;
}

/** Whether the page says that every record has a value here (`required`). */
export function alwaysSet(property: DatabaseProperty): boolean {
  return "options" in property && property.required === true;
}

/** Whether a property holds several values at once. */
export function holdsSeveral(property: DatabaseProperty): boolean {
  return property.type === "multiSelect" || (property.type === "person" && !!property.multiple);
}

/**
 * Whether a view can be grouped by a property: its values are options, people or stars, or numbers
 * with bands or with words for those nobody knows.
 */
export function canGroupBy(property: DatabaseProperty | undefined): boolean {
  return (
    property?.type === "status" ||
    property?.type === "select" ||
    property?.type === "multiSelect" ||
    property?.type === "person" ||
    property?.type === "rating" ||
    (property?.type === "number" && (bandsOf(property).length > 0 || Boolean(property.unknown)))
  );
}

/**
 * The property a view is grouped by where nobody chose one: the first whose values a record can be
 * moved between, and a number's bands only where there is no other.
 */
function firstToGroupBy(properties: readonly DatabaseProperty[]): DatabaseProperty | undefined {
  return (
    properties.find((property) => groupIsValue(property) && canGroupBy(property)) ??
    properties.find(canGroupBy)
  );
}

/**
 * Whether a group is a value of its property, so that it says what its records hold and can be
 * written into one: not of a number, of which it says only the band.
 */
export function groupIsValue(property: DatabaseProperty | undefined): boolean {
  return property?.type !== "number";
}

/**
 * What is said once about a property and not in every value: its hint, and what its change is held
 * against. In the order it is read.
 */
export function propertyNotes(property: DatabaseProperty): string[] {
  const context = property.type === "number" ? property.change?.context : undefined;
  return [...new Set([property.hint, context])].filter((note): note is string => Boolean(note));
}

/**
 * The properties a view shows on its rows or cards, in order: all but what its groups say already,
 * where the view does not name them.
 */
export function shownProperties(
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "shown" | "groupBy">,
): DatabaseProperty[] {
  if (view.shown) {
    return view.shown.flatMap((id) => {
      const property = propertyById(properties, id);
      return property ? [property] : [];
    });
  }
  return properties.filter((property) => property.id !== view.groupBy || !groupIsValue(property));
}

/**
 * The ids a view shows, in order, with those that name no property right now: a property the page
 * leaves out for a while (its source did not answer) keeps its place until it is back.
 */
function shownIds(
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "shown" | "groupBy">,
): readonly string[] {
  return view.shown ?? shownProperties(properties, view).map((property) => property.id);
}

/** The `shown` of a view once one property is hidden from it: the rest keep their places. */
export function hideProperty(
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "shown" | "groupBy">,
  id: string,
): string[] {
  return shownIds(properties, view).filter((other) => other !== id);
}

/**
 * The `shown` of a view once one property is shown in it: after the nearest shown one that comes
 * before it among the page's properties, or first. The rest keep their places.
 */
export function showProperty(
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "shown" | "groupBy">,
  id: string,
): string[] {
  const shown = shownIds(properties, view);
  if (shown.includes(id)) return [...shown];
  const at = properties.findIndex((property) => property.id === id);
  const before = properties.slice(0, Math.max(0, at)).findLast((other) => shown.includes(other.id));
  const place = before ? shown.indexOf(before.id) + 1 : 0;
  return [...shown.slice(0, place), id, ...shown.slice(place)];
}

/** Whether a calendar can stand on a property: its values are dates. */
export function canDateBy(property: DatabaseProperty | undefined): boolean {
  return property?.type === "date";
}

/**
 * What a calendar view is made of, read from the view: the date property it names, or the first
 * the records have where it names none that exists (a property the page took away), and its
 * span, a month unless it says otherwise. `null` where no property holds dates.
 */
export function calendarOf(
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "calendar">,
): { property: DatabaseProperty; span: DatabaseCalendarSpan } | null {
  const named = propertyById(properties, view.calendar?.date);
  const property = canDateBy(named) ? named : properties.find(canDateBy);
  return property ? { property, span: view.calendar?.span ?? "month" } : null;
}

/**
 * What a calendar view is made of, with another `span` where one is given. A date property it
 * names that the page leaves out right now stays named, though the calendar stands on another
 * until it is back.
 */
export function calendarWithSpan(
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "calendar">,
  span?: DatabaseCalendarSpan,
): DatabaseCalendarConfig | null {
  const made = calendarOf(properties, view);
  if (!made) return null;
  const named = view.calendar?.date;
  const absent = named !== undefined && !propertyById(properties, named);
  return { date: absent ? named : made.property.id, span: span ?? made.span };
}

/**
 * What changes in a view laid out anew (the layout in „Ansicht“): its type, and for a board that
 * is not grouped by anything a board can show, the first property it can be grouped by. A new
 * grouping shows every group again; on a board the cards' properties leave out the grouping (the
 * column says it). A calendar keeps the date property and the span it had, or takes the first
 * date property and a month. `null` where a board is asked for and no property can make its
 * columns, or a calendar and no property holds dates.
 */
export function layoutPatch(
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "groupBy" | "shown" | "calendar">,
  type: DatabaseViewType,
): Partial<
  Pick<DatabaseViewConfig, "type" | "groupBy" | "hiddenGroups" | "shown" | "calendar">
> | null {
  if (type === "calendar") {
    const calendar = calendarWithSpan(properties, view);
    if (!calendar) return null;
    return calendar.date === view.calendar?.date ? { type } : { type, calendar };
  }
  if (type !== "board") return { type };
  const kept = view.groupBy;
  const grouping = propertyById(properties, kept);
  if (canGroupBy(grouping)) {
    return view.shown?.includes(kept ?? "") && groupIsValue(grouping)
      ? { type, shown: view.shown.filter((id) => id !== kept) }
      : { type };
  }
  const first = firstToGroupBy(properties);
  if (!first) return null;
  return {
    type,
    groupBy: first.id,
    hiddenGroups: [],
    ...(view.shown && groupIsValue(first)
      ? { shown: view.shown.filter((id) => id !== first.id) }
      : {}),
  };
}

/** What a table's column holds: a property's type, or the records' titles. */
export type DatabaseColumnType = DatabasePropertyType | "title";

/** The widest a table's column is set, in px: 60rem at the usual text size. */
export const MAX_COLUMN_WIDTH = 960;

/** How far an arrow key moves a column's edge, in px, and how far with Shift. */
export const COLUMN_STEP = 16;
export const COLUMN_STEP_LARGE = 64;

/** What stands on a value's key beside it, in px: 4 at each end. */
export const KEY = 8;
/** A table's cell around its value, in px: 8 at each end, and the column's rule. */
export const CELL_PADDING = 17;

/**
 * The narrowest a table's column is set, in px: room for its name's symbol and a few letters,
 * and for the least its values say (a tick, a short figure, a day and a month, a face).
 */
export function minColumnWidth(type: DatabaseColumnType): number {
  switch (type) {
    case "title":
      return 160;
    case "checkbox":
      return 64;
    case "number":
    case "person":
      return 80;
    case "status":
    case "select":
    case "text":
    case "url":
      return 96;
    case "multiSelect":
      // The start of a word, and beside it the count of the options that have no room.
      return 120;
    case "date":
      return 112;
    case "rating":
      // Five stars whole, with what stands around a value in its cell.
      return starsWidth(5) + KEY + CELL_PADDING;
    default: {
      const never: never = type;
      return never;
    }
  }
}

/**
 * The least of a property's column (`minColumnWidth`), with the look its options are drawn in: a
 * chip that has both a dot and a symbol before its word needs the symbol's room as well. A
 * rating's is as wide as its stars: they are read whole or not at all.
 */
export function leastWidth(property: DatabaseProperty, chips: OptionChipLook): number {
  if (property.type === "rating") return starsWidth(starsOf(property)) + KEY + CELL_PADDING;
  const symbols =
    property.type === "multiSelect" &&
    chips === "dot" &&
    property.options.some(({ icon, src }) => icon ?? src);
  return minColumnWidth(property.type) + (symbols ? 16 : 0);
}

/**
 * A column's width as it is kept and drawn: whole px, between its `least` and
 * `MAX_COLUMN_WIDTH`. What is no number is the least.
 */
export function clampWidth(least: number, px: number): number {
  if (!Number.isFinite(px)) return Number.isNaN(px) || px < 0 ? least : MAX_COLUMN_WIDTH;
  return Math.min(MAX_COLUMN_WIDTH, Math.max(least, Math.round(px)));
}

/**
 * The `widths` of a view with one column set to `px` (a property's id, or `title`), or, with
 * `null`, given back to its automatic width. The other columns keep theirs; the view is not
 * changed. Clamp `px` first (`clampWidth`).
 */
export function withWidth(
  view: Pick<DatabaseViewConfig, "widths">,
  id: string,
  px: number | null,
): Record<string, number> {
  const { [id]: _old, ...rest } = view.widths ?? {};
  return px === null ? rest : { ...rest, [id]: px };
}

/** Lower case, without accents: „Größe“ is found by „grosse“ as by „größe“. */
function folded(text: string): string {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").replace(/ß/g, "ss").toLowerCase();
}

/**
 * The words a record can be found by: its title, its texts and the names of its options and people.
 * The word for a value nobody knows is not one: it says that something is missing, and „/a“ typed
 * for a path would find every "n/a". A rating's are not among them: they count only together
 * (`withoutStars`).
 */
function wordsOf(item: DatabaseItem, properties: readonly DatabaseProperty[]): string {
  const words = [item.title];
  for (const property of properties) {
    const value = item.values[property.id];
    switch (property.type) {
      case "text":
      case "url":
        if (typeof value === "string") words.push(value);
        break;
      case "status":
      case "select":
      case "multiSelect":
        for (const id of valuesOf(value)) words.push(optionById(property, id)?.label ?? "");
        break;
      case "person":
        for (const id of valuesOf(value)) words.push(personById(property, id)?.name ?? "");
        break;
      default:
        break;
    }
  }
  return folded(words.join("\n"));
}

/** How the page says a number of stars: „1 Stern“, „5 Sterne“. */
export type StarWords = Messages["databaseView"]["stars"];

const termsOf = (text: string): string[] => folded(text).split(/\s+/).filter(Boolean);

/**
 * What is left to look for once the words of a record's ratings are found: „5 Sterne“ typed as it
 * is said. Only the last word typed may be unfinished („5 Ste“): in „5 st martin“ the „st“ is a
 * word of its own, to be found in the record's. The words count only side by side
 * and the number whole, so „5“ alone finds no rating, „Sterne“ alone not every one, and „1 Stern“
 * neither „10 Sterne“ nor a review of four whose text has a 1. An average is said as its group is:
 * 4.6 is „4 Sterne“. What has no rating has no words.
 */
function withoutStars(
  terms: readonly string[],
  item: DatabaseItem,
  properties: readonly DatabaseProperty[],
  stars: StarWords,
): readonly string[] {
  let left = terms;
  // Whether the last word typed is still to be found: a rating may have taken it.
  let typing = true;
  for (const property of properties) {
    if (property.type !== "rating") continue;
    for (const count of heldKeys(property, item)) {
      const said = termsOf(stars(Number(count)));
      const at = left.findIndex((_, start) =>
        said.every((word, index) => {
          const term = left[start + index];
          if (term === word) return true;
          // Only a word is found while it is being typed: a 1 is not the start of 10.
          const unfinished = typing && start + index === left.length - 1;
          const last = index > 0 && index === said.length - 1 && !/\d/.test(word);
          return unfinished && last && term !== undefined && word.startsWith(term);
        }),
      );
      if (at === -1) continue;
      typing &&= at + said.length < left.length;
      left = left.toSpliced(at, said.length);
    }
  }
  return left;
}

/**
 * Whether a record is found by what was typed into the search: every word of it, anywhere, and a
 * rating by its number of stars as the page says it (`stars`, in the page's language).
 */
export function matchesQuery(
  item: DatabaseItem,
  properties: readonly DatabaseProperty[],
  query: string,
  stars?: StarWords,
): boolean {
  const typed = termsOf(query);
  if (typed.length === 0) return true;
  const terms = stars ? withoutStars(typed, item, properties, stars) : typed;
  if (terms.length === 0) return true;
  const words = wordsOf(item, properties);
  return terms.every((term) => words.includes(term));
}

/**
 * Whether a record passes a view's filters (`view.filters`), as the view itself asks before it
 * draws one: its value of each filter's property is among the filter's `values`, where `null`
 * stands for none, `"4"` for a rating of four whole stars (4.6 as well), and the key of a band for
 * a number in it (`DatabaseFilter`). A number nobody knows is found by its `id` and, for a view kept
 * from before it had one, by its word. A property with
 * several values passes with any of them; a filter without values, or on a property that is gone,
 * lets every record pass. What is searched for is not asked. For a page that counts beside the
 * view what the filters leave.
 */
export function matchesFilters(
  item: DatabaseItem,
  properties: readonly DatabaseProperty[],
  filters: readonly DatabaseFilter[],
): boolean {
  return filters.every((filter) => {
    if (filter.values.length === 0) return true;
    const property = propertyById(properties, filter.property);
    if (!property) return true;
    const value = item.values[property.id];
    if (property.type === "checkbox") return filter.values.includes(value === true);
    if (isEmpty(value) && filter.values.includes(null)) return true;
    const { keys, unknown } = standing(property, item);
    return filter.values.some(
      (wanted) =>
        typeof wanted === "string" &&
        (keys.includes(wanted) || (unknown !== undefined && wanted === UNKNOWN + unknown.word)),
    );
  });
}

const collators = new Map<string, Intl.Collator>();
function collator(locale: string): Intl.Collator {
  let found = collators.get(locale);
  if (!found) {
    found = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    collators.set(locale, found);
  }
  return found;
}

/** How a number moved against its earlier one, as `changeOf` works it out. */
export type DatabaseValueChange = {
  /** Which way it went; `flat` where the amount rounds to nothing. */
  trend: "up" | "down" | "flat";
  /** By how much, in what `kind` says. */
  amount: number;
  /**
   * What the amount is: a share of the earlier number (`relative`: -0.399 is „−39,9 %“), a
   * difference in percentage points (`points`, for a share: -1.2 is „−1,2 Pkt.“), or the
   * difference of the two numbers themselves (`difference`: 15 is „+15“). The last comes only
   * from a property whose `change.unit` is `points`.
   */
  kind: "relative" | "points" | "difference";
  /** Whether that is good news, by the property's `good`. */
  tone: "positive" | "negative" | "neutral";
};

/** The relative change below which there is none: a twentieth of a percent. */
const FLAT = 0.0005;

/** With how many decimals a change in points, or a difference, is written. */
export type PointDecimals = { least: number; most: number };

/** The decimals a plain number has where nobody says how many: none, and at most `Intl`'s three. */
const PLAIN_DECIMALS: PointDecimals = { least: 0, most: 3 };

/**
 * The decimals of a change in points: as many as the number itself. A share that is written whole
 * changes by up to a tenth, and one without `decimals` too.
 */
export function pointDecimals(property: DatabaseProperty): PointDecimals {
  if (property.type !== "number") return PLAIN_DECIMALS;
  const { decimals } = property;
  if (property.format === "percent") {
    return { least: decimals ?? 0, most: Math.max(1, decimals ?? 0) };
  }
  return decimals === undefined ? PLAIN_DECIMALS : { least: decimals, most: decimals };
}

/** What a number property's change is worked out as (`DatabaseNumberChange`'s `unit`). */
function changeKind(
  property: Extract<DatabaseProperty, { type: "number" }>,
): DatabaseValueChange["kind"] {
  if (property.format === "percent") return "points";
  const plain = property.format === undefined || property.format === "plain";
  return plain && property.change?.unit === "points" ? "difference" : "relative";
}

/**
 * How a record's number changed against its earlier one (`change.from`), or `undefined` where
 * there is nothing to say: the property shows no change, either number is missing, or the
 * earlier one is 0 and the change relative to it (nothing can be a share of nothing). A share
 * (`format: "percent"`) changes in points, a plain number whose change is in points by the
 * difference, everything else relative to the earlier number. One that rounds to nothing as it is
 * written is `flat`.
 */
export function changeOf(
  property: DatabaseProperty,
  values: DatabaseItem["values"],
): DatabaseValueChange | undefined {
  if (property.type !== "number" || !property.change) return undefined;
  const now = values[property.id];
  const before = values[property.change.from];
  if (typeof now !== "number" || typeof before !== "number") return undefined;
  if (Number.isNaN(now) || Number.isNaN(before)) return undefined;
  const kind = changeKind(property);
  if (kind === "relative" && before === 0) return undefined;
  const apart = now - before;
  const amount =
    kind === "relative" ? apart / Math.abs(before) : kind === "points" ? apart * 100 : apart;
  // Half of the last decimal the points are written with.
  const flat = kind === "relative" ? FLAT : 0.5 / 10 ** pointDecimals(property).most;
  const trend = Math.abs(amount) < flat ? "flat" : amount > 0 ? "up" : "down";
  const good = property.change.good ?? "up";
  const tone =
    trend === "flat" || good === "none" ? "neutral" : trend === good ? "positive" : "negative";
  return { trend, amount: trend === "flat" ? 0 : amount, kind, tone };
}

/** What a record is sorted by: a number or a string, `undefined` when it is empty. */
function sortKey(
  item: DatabaseItem,
  property: DatabaseProperty | "title",
  by?: DatabaseSort["by"],
): number | string | undefined {
  if (property === "title") return item.title === "" ? undefined : item.title;
  if (by === "change" && changeShown(property)) return changeOf(property, item.values)?.amount;
  const value = item.values[property.id];
  switch (property.type) {
    case "status":
    case "select":
    case "multiSelect": {
      const first = valuesOf(value)[0];
      const index = property.options.findIndex((option) => option.id === first);
      return index === -1 ? undefined : index;
    }
    case "person": {
      const first = valuesOf(value)[0];
      return personById(property, first)?.name;
    }
    case "checkbox":
      return value === true ? 1 : 0;
    case "number":
    case "rating":
      return typeof value === "number" && !Number.isNaN(value) ? value : undefined;
    case "date":
    case "text":
    case "url":
      return typeof value === "string" && value !== "" ? value : undefined;
    default: {
      const never: never = property;
      return never;
    }
  }
}

/** Whether a property shows a change, which a view can then be sorted by. */
export function changeShown(
  property: DatabaseProperty | "title" | undefined,
): property is Extract<DatabaseProperty, { type: "number" }> {
  return typeof property === "object" && property.type === "number" && Boolean(property.change);
}

/**
 * The records in a view's order: by its sort (stable, the empty ones last whichever way), or as
 * they are given where it has none.
 */
export function sortItems(
  items: readonly DatabaseItem[],
  properties: readonly DatabaseProperty[],
  sort: DatabaseSort | null | undefined,
  locale = "de",
): DatabaseItem[] {
  if (!sort) return [...items];
  const property = sort.property === "title" ? "title" : propertyById(properties, sort.property);
  if (!property) return [...items];
  const order = sort.direction === "desc" ? -1 : 1;
  const compare = collator(locale);
  const keyed = items.map((item, index) => ({
    item,
    index,
    key: sortKey(item, property, sort.by),
  }));
  keyed.sort((a, b) => {
    if (a.key === undefined || b.key === undefined) {
      if (a.key === b.key) return a.index - b.index;
      return a.key === undefined ? 1 : -1;
    }
    const by =
      typeof a.key === "number" && typeof b.key === "number"
        ? a.key - b.key
        : compare.compare(String(a.key), String(b.key));
    return by === 0 ? a.index - b.index : by * order;
  });
  return keyed.map(({ item }) => item);
}

/**
 * The records a view shows, in its order: those that pass its filters and the search. `kept`
 * names records that stay whatever the filters say: one just made in a filtered view does not
 * vanish under the hand that made it. `stars` is how the page says a rating, which the search
 * then finds.
 */
export function visibleItems(
  items: readonly DatabaseItem[],
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "filters" | "sort">,
  query = "",
  kept: ReadonlySet<string> = new Set(),
  locale = "de",
  stars?: StarWords,
): DatabaseItem[] {
  const filters = view.filters ?? [];
  const passing = items.filter(
    (item) =>
      kept.has(item.id) ||
      (matchesFilters(item, properties, filters) && matchesQuery(item, properties, query, stars)),
  );
  return sortItems(passing, properties, view.sort, locale);
}

/** A group of a view as it is shown: its records, and what it stands for. */
export type DatabaseSection = {
  key: string;
  /** `null` for a view that is not grouped: one run of every record. */
  group: DatabaseGroup | null;
  option?: DatabaseOption;
  person?: DatabasePerson;
  /** Of a rating: how many whole stars its records have, and of how many. */
  stars?: { count: number; max: number };
  /** Of a number: the band its records are in. */
  band?: Band;
  /** Of a number: what its records have in place of one („k. A.“). */
  unknown?: string;
  /** It is there only while a record is in it, also where empty groups are kept. */
  onlyHeld?: boolean;
  items: DatabaseItem[];
};

/** A group without its records: what it is named and drawn by. */
export type DatabaseSectionHead = Omit<DatabaseSection, "items">;

/**
 * Which way the groups of a rating go: as the view sorts by it, so its groups and the records in
 * them run the same way, else as the property says (`groupOrder`), else from the most stars down.
 */
export function starsOrder(
  property: DatabaseRatingProperty,
  sort: DatabaseSort | null | undefined,
): DatabaseSort["direction"] {
  return sort?.property === property.id ? sort.direction : (property.groupOrder ?? "desc");
}

/**
 * What a `GlideFrame` takes as its groups: each by its property and key, in order, so that the
 * groups of another property are others, also where both are ratings.
 */
export function groupsInOrder(sections: readonly DatabaseSection[]): string[] {
  return sections.map(({ key, group }) => `${group?.property ?? ""}\n${key}`);
}

/**
 * The groups a property makes, in order: the empty one first, then each option or person. A
 * rating's go by its stars (`starsOrder`, which reads the view's `sort`), and there the empty one
 * stands last either way, as what has no value does in a sort. So it does after a number's bands,
 * which go in the order the property has them; before it stand the numbers in no band and those
 * nobody knows (`unknown`), whose words only the records can tell.
 */
export function groupsOf(
  property: DatabaseProperty,
  sort?: DatabaseSort | null,
  unknown: readonly KeyedUnknown[] = [],
): DatabaseSectionHead[] {
  const none = { key: NO_VALUE, group: { property: property.id, value: null } };
  if ("options" in property) {
    return [
      none,
      ...property.options.map((option) => ({
        key: groupKey(option.id),
        group: { property: property.id, value: option.id },
        option,
      })),
    ];
  }
  if (property.type === "person") {
    return [
      none,
      ...property.people.map((person) => ({
        key: groupKey(person.id),
        group: { property: property.id, value: person.id },
        person,
      })),
    ];
  }
  if (property.type === "rating") {
    const max = starsOf(property);
    const up = starsOrder(property, sort) === "asc";
    return [
      ...Array.from({ length: max + 1 }, (_, index) => {
        const count = up ? index : max - index;
        const value = String(count);
        return {
          key: groupKey(value),
          group: { property: property.id, value },
          stars: { count, max },
          ...(count === 0 ? { onlyHeld: true } : {}),
        };
      }),
      none,
    ];
  }
  if (property.type === "number") {
    const group = (key: string) => ({ key, group: { property: property.id, value: key } });
    // Two ranges of one band: its first says where it stands and what it is called.
    const bands = bandsOf(property).filter(
      ({ key }, index, all) => all.findIndex((other) => other.key === key) === index,
    );
    return [
      ...bands.map(({ key, band }) => ({ ...group(key), band })),
      { ...group(NO_BAND), onlyHeld: true },
      // Two words under one `id` are one group, called by the first.
      ...unknown
        .filter(({ key }, index) => unknown.findIndex((other) => other.key === key) === index)
        .map(({ key, word }) => ({ ...group(key), unknown: word, onlyHeld: true })),
      none,
    ];
  }
  return [];
}

/**
 * What the records hold of a property, each asked once (the page's `band` and `unknown` answer for
 * it): their keys, and the words of the numbers nobody knows, each once and in the order of the
 * alphabet, so that they keep their places whatever the records' order is.
 */
function heldBy(
  property: DatabaseProperty,
  items: readonly DatabaseItem[],
): { keys: string[][]; unknowns: KeyedUnknown[] } {
  const held = items.map((item) => standing(property, item));
  return {
    keys: held.map(({ keys }) => keys),
    unknowns: inOrder(held.flatMap(({ unknown }) => unknown ?? [])),
  };
}

/** The words of the numbers nobody knows, for what is named by a key alone (a filter's chip). */
export const unknownsOf = (
  property: DatabaseProperty,
  items: readonly DatabaseItem[],
): KeyedUnknown[] => heldBy(property, items).unknowns;

function inOrder(unknowns: readonly KeyedUnknown[]): KeyedUnknown[] {
  const { compare } = collator("de");
  const sorted = unknowns.toSorted((a, b) => compare(a.word, b.word) || compare(a.key, b.key));
  return sorted.filter(
    ({ key, word }, at) => sorted[at - 1]?.key !== key || sorted[at - 1]?.word !== word,
  );
}

/**
 * Whether a key a view keeps is of a number nobody knows and no record says its word. It may be an
 * `id`, which is no word to show while the records are on their way (`onTheirWay`).
 */
export const unnamed = (key: unknown, unknowns: readonly KeyedUnknown[]): key is string =>
  typeof key === "string" &&
  unknownWordOf(key) !== undefined &&
  !unknowns.some((unknown) => unknown.key === key || UNKNOWN + unknown.word === key);

/** Whether records, or their values of this property, may still come and say a word. */
export const onTheirWay = (
  { id }: DatabaseProperty,
  items: readonly DatabaseItem[],
  loading: boolean,
): boolean => loading || items.some(({ pending }) => pending?.includes(id));

/**
 * The keys a view keeps (a filter's values, its hidden groups) as the records have them now: one
 * kept by its word, from before the page gave that an `id`, is the `id`'s. Each once.
 */
function keysNow<Value>(
  kept: readonly Value[],
  unknowns: readonly KeyedUnknown[],
): (Value | string)[] {
  const now = kept.flatMap((key): readonly (Value | string)[] => {
    if (unknowns.some((unknown) => unknown.key === key)) return [key];
    const byWord = unknowns.filter(({ word }) => UNKNOWN + word === key);
    return byWord.length > 0 ? byWord.map((unknown) => unknown.key) : [key];
  });
  return [...new Set(now)];
}

/** With those a view asks for or hides (`kept`) that no record has: they are named by their key. */
function withKept(unknowns: readonly KeyedUnknown[], kept: readonly unknown[]): KeyedUnknown[] {
  const gone = kept.flatMap((key) =>
    unnamed(key, unknowns) ? [{ key, word: unknownWordOf(key) ?? key }] : [],
  );
  return gone.length > 0 ? inOrder([...unknowns, ...gone]) : [...unknowns];
}

/**
 * What a number can be filtered by, as its groups, and the values the view asks for (`asked`) as the
 * records have them now. The numbers in no band and each word for one nobody knows are there only
 * while a record has them or the view asks for them. So is the empty entry of a number with such
 * words (`unknown`): where every empty record has one, it would find the same as they do. A number
 * on its way (`pending`) does not count, as its record may still say a word. While they are on their
 * way (`waiting`) what no record names yet has no entry, and stays asked for.
 */
export function numberFilter(
  property: DatabaseNumberProperty,
  items: readonly DatabaseItem[],
  asked: DatabaseFilter["values"],
  waiting = false,
): { asked: DatabaseFilter["values"]; groups: DatabaseSectionHead[] } {
  const held = heldBy(property, items);
  const now = keysNow(asked, held.unknowns);
  const keys = new Set<unknown>([...now, ...held.keys.flat()]);
  const empty = () =>
    !property.unknown ||
    now.includes(null) ||
    items.some((item, at) => !held.keys[at]?.length && !item.pending?.includes(property.id));
  const all = groupsOf(property, null, waiting ? held.unknowns : withKept(held.unknowns, now));
  const groups = all.filter(({ key, onlyHeld }) =>
    key === NO_VALUE ? empty() : !onlyHeld || keys.has(key),
  );
  // Of a number with words alone while there is no record yet: a list with nothing in it is none.
  return { asked: now, groups: groups.length > 0 ? groups : all.slice(-1) };
}

/** The hidden groups of a view once one is shown again, by whichever key it was hidden. */
export function withoutHidden(
  hidden: readonly string[] = [],
  shown: string,
  unknowns: readonly KeyedUnknown[],
): string[] {
  return keysNow(hidden, unknowns).filter((key) => key !== shown);
}

/**
 * The groups of a view, each with its records in the view's order. A record that holds several
 * values stands in each of their groups. The group of empty records shows only while it holds
 * any, or with `keepNoValue`, and so do a rating's group of no whole star (no star is no choice)
 * and a number's of no band and of a word (`onlyHeld`). `keepEmpty` keeps the other empty groups (a
 * board's columns), else they are left out (a list). Hidden groups are left out and given apart,
 * for the menu that shows them again. One that none of the `visible` records is in is named by the
 * rest of the view's (`items`).
 */
export function sectionsOf(
  visible: readonly DatabaseItem[],
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "groupBy" | "hiddenGroups" | "sort">,
  {
    keepEmpty = false,
    keepNoValue = false,
    items: every = visible,
  }: { keepEmpty?: boolean; keepNoValue?: boolean; items?: readonly DatabaseItem[] } = {},
): { sections: DatabaseSection[]; hidden: DatabaseSection[] } {
  const property = propertyById(properties, view.groupBy);
  if (!property || !canGroupBy(property)) {
    return { sections: [{ key: "all", group: null, items: [...visible] }], hidden: [] };
  }
  const held = heldBy(property, visible);
  const kept = view.hiddenGroups ?? [];
  let { unknowns } = held;
  const unseen = kept.some((key) => unnamed(key, unknowns));
  if (property.type === "number" && unseen && every !== visible) {
    unknowns = inOrder([...unknowns, ...unknownsOf(property, every)]);
  }
  const hiddenKeys = new Set(keysNow(kept, unknowns));
  if (property.type === "number") unknowns = withKept(unknowns, [...hiddenKeys]);
  const all = groupsOf(property, view.sort, unknowns).map((section) => ({
    ...section,
    items: [] as DatabaseItem[],
  }));
  const byKey = new Map(all.map((section) => [section.key, section]));
  visible.forEach((item, index) => {
    const its = held.keys[index] ?? [];
    const keys = its.length === 0 ? [NO_VALUE] : its.map(groupKey);
    for (const key of new Set(keys)) byKey.get(key)?.items.push(item);
  });
  const shown = all.filter(({ key, onlyHeld, items }) => {
    if (items.length > 0) return true;
    return key === NO_VALUE ? keepNoValue : keepEmpty && !onlyHeld;
  });
  return {
    sections: shown.filter((section) => !hiddenKeys.has(section.key)),
    hidden: all.filter((section) => hiddenKeys.has(section.key)),
  };
}

/**
 * A record with a group's value written into it. One value is replaced; of several, the one it
 * came `from` (if any) gives way to the new one, and the empty group (`null`) takes `from` away,
 * or all of them where it came from no group. A rating becomes the group's number of stars, and
 * one that stands in the group already (4.6 in that of four) stays as it is. A number stays as it is
 * in every group: a band is no number.
 */
export function withGroupValue(
  item: DatabaseItem,
  property: DatabaseProperty,
  from: string | null | undefined,
  to: string | null,
): DatabaseItem {
  if (!groupIsValue(property)) return item;
  let value: DatabaseValue;
  if (holdsSeveral(property)) {
    const held = valuesOf(item.values[property.id]);
    if (to === null) {
      value = from == null ? [] : held.filter((id) => id !== from);
    } else {
      // The new value takes the old one's place, so a card keeps the order of its people.
      const at = from == null ? -1 : held.indexOf(from);
      const next = held.filter((id) => id !== to && id !== from);
      next.splice(at === -1 ? next.length : Math.min(at, next.length), 0, to);
      value = next;
    }
  } else if (property.type === "rating" && to !== null) {
    const now = item.values[property.id] ?? null;
    value = heldKeys(property, item).includes(to) ? now : Number(to);
  } else {
    value = to;
  }
  return { ...item, values: { ...item.values, [property.id]: value } };
}

/**
 * The values a new record in a view starts with: its group's, and the one value of each filter
 * that names exactly one, so the record shows where it was made.
 */
export function valuesForNew(
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "filters">,
  group: DatabaseGroup | null,
  defaults: Readonly<Record<string, DatabaseValue>> = {},
): Record<string, DatabaseValue> {
  let item: DatabaseItem = { id: "", title: "", values: { ...defaults } };
  for (const filter of view.filters ?? []) {
    const property = propertyById(properties, filter.property);
    if (!property || filter.values.length !== 1) continue;
    const [wanted] = filter.values;
    if (property.type === "checkbox" && typeof wanted === "boolean") {
      item = { ...item, values: { ...item.values, [property.id]: wanted } };
    } else if (typeof wanted === "string" && canGroupBy(property)) {
      item = withGroupValue(item, property, undefined, wanted);
    }
  }
  if (group) {
    const property = propertyById(properties, group.property);
    if (property) item = withGroupValue(item, property, undefined, group.value);
  }
  return { ...item.values };
}

/** The neighbours of a place in a run of ids that does not hold what is moved there. */
export function placeAt(ids: readonly string[], index: number): DatabasePlace {
  const at = Math.max(0, Math.min(index, ids.length));
  return { after: ids[at - 1] ?? null, before: ids[at] ?? null, index: at };
}

/** A step of a record moved with Alt and an arrow (or Home and End). */
export type KeyStep = "up" | "down" | "left" | "right" | "top" | "bottom";

/**
 * Where a record moved with the keys lands: its group and its place among the others there,
 * counted without it. In a list (`vertical`) the groups follow each other, so a step past a
 * group's edge goes into the next one; on a board (`horizontal`) up and down stay in the column
 * and left and right go to the next column, at the same height where it can. `null` at the edge.
 */
export function stepTarget(
  sections: readonly { key: string; ids: readonly string[] }[],
  from: { section: string; id: string },
  step: KeyStep,
  layout: "vertical" | "horizontal",
): { section: string; index: number } | null {
  const at = sections.findIndex((section) => section.key === from.section);
  const here = sections[at];
  if (!here) return null;
  const position = here.ids.indexOf(from.id);
  if (position === -1) return null;
  const others = here.ids.length - 1;
  switch (step) {
    case "top":
      return position === 0 ? null : { section: here.key, index: 0 };
    case "bottom":
      return position === others ? null : { section: here.key, index: others };
    case "up": {
      if (position > 0) return { section: here.key, index: position - 1 };
      const previous = layout === "vertical" ? sections[at - 1] : undefined;
      return previous ? { section: previous.key, index: previous.ids.length } : null;
    }
    case "down": {
      if (position < others) return { section: here.key, index: position + 1 };
      const next = layout === "vertical" ? sections[at + 1] : undefined;
      return next ? { section: next.key, index: 0 } : null;
    }
    case "left":
    case "right": {
      if (layout === "vertical") return null;
      const beside = sections[at + (step === "left" ? -1 : 1)];
      return beside ? { section: beside.key, index: Math.min(position, beside.ids.length) } : null;
    }
    default: {
      const never: never = step;
      return never;
    }
  }
}

/** Where in the full array a block lands: after `after`, else before `before`, else at `fallback`. */
function landing(rest: readonly DatabaseItem[], place: DatabasePlace, fallback: number): number {
  if (place.after !== null) {
    const at = rest.findIndex((item) => item.id === place.after);
    if (at !== -1) return at + 1;
  }
  if (place.before !== null) {
    const at = rest.findIndex((item) => item.id === place.before);
    if (at !== -1) return at;
  }
  return Math.max(0, Math.min(fallback, rest.length));
}

function sameValue(a: DatabaseValue | undefined, b: DatabaseValue | undefined): boolean {
  if (isEmpty(a) && isEmpty(b)) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    const x = valuesOf(a);
    const y = valuesOf(b);
    return x.length === y.length && x.every((id, index) => id === y[index]);
  }
  return a === b;
}

/** The records with a change written into them: what the page is asked to keep. */
export function applyChange(
  items: readonly DatabaseItem[],
  change: DatabaseChange,
  properties: readonly DatabaseProperty[],
): DatabaseItem[] {
  switch (change.type) {
    case "create": {
      const rest = items.filter((item) => item.id !== change.item.id);
      const at = landing(rest, change.place, rest.length);
      return [...rest.slice(0, at), change.item, ...rest.slice(at)];
    }
    case "update": {
      const ids = new Set(change.ids);
      return items.map((item) =>
        ids.has(item.id)
          ? {
              ...item,
              title: change.patch.title ?? item.title,
              values: change.patch.values
                ? { ...item.values, ...change.patch.values }
                : item.values,
            }
          : item,
      );
    }
    case "delete": {
      const ids = new Set(change.ids);
      return items.filter((item) => !ids.has(item.id));
    }
    case "move": {
      const ids = new Set(change.ids);
      const property = change.group ? propertyById(properties, change.group.property) : undefined;
      const from = new Map(change.from?.map(({ id, group }) => [id, group.value]));
      const first = items.findIndex((item) => ids.has(item.id));
      const moved = change.ids.flatMap((id) => {
        const item = items.find((candidate) => candidate.id === id);
        if (!item) return [];
        if (!property || !change.group) return [item];
        return [withGroupValue(item, property, from.get(id), change.group.value)];
      });
      const rest = items.filter((item) => !ids.has(item.id));
      const before =
        first === -1
          ? rest.length
          : items.slice(0, first).filter((item) => !ids.has(item.id)).length;
      const at = landing(rest, change.place, before);
      return [...rest.slice(0, at), ...moved, ...rest.slice(at)];
    }
    default: {
      const never: never = change;
      return never;
    }
  }
}

/**
 * Whether the records already show a change: the page has written it in. A view keeps a change
 * it made on top of the records until they show it, so it never flickers back while the page
 * saves; it is asked of the records, not of their identity, so the page loading them again with
 * the old state does not count.
 */
export function reflects(
  items: readonly DatabaseItem[],
  change: DatabaseChange,
  properties: readonly DatabaseProperty[],
): boolean {
  const byId = new Map(items.map((item) => [item.id, item]));
  switch (change.type) {
    case "create":
      return byId.has(change.item.id);
    case "delete":
      return change.ids.every((id) => !byId.has(id));
    case "update":
      return change.ids.every((id) => {
        const item = byId.get(id);
        if (!item) return true;
        if (change.patch.title !== undefined && item.title !== change.patch.title) return false;
        return Object.entries(change.patch.values ?? {}).every(([key, value]) =>
          sameValue(item.values[key], value),
        );
      });
    case "move": {
      if (!change.ids.every((id) => byId.has(id))) return false;
      const property = change.group ? propertyById(properties, change.group.property) : undefined;
      const inGroup = (item: DatabaseItem) => {
        if (!property || !change.group) return true;
        const held = heldKeys(property, item);
        return change.group.value === null ? held.length === 0 : held.includes(change.group.value);
      };
      if (!change.ids.every((id) => inGroup(byId.get(id)!))) return false;
      const { after, before } = change.place;
      if (after === null && before === null) return true;
      const run = items.filter(inGroup).map((item) => item.id);
      const start = run.indexOf(change.ids[0] ?? "");
      if (start === -1) return false;
      const block = run.slice(start, start + change.ids.length);
      if (block.some((id, index) => id !== change.ids[index])) return false;
      if (after !== null && run[start - 1] !== after) return false;
      if (before !== null && run[start + change.ids.length] !== before) return false;
      return true;
    }
    default: {
      const never: never = change;
      return never;
    }
  }
}

/**
 * A view made in the switch („Neue Ansicht“): named and laid out as asked, it starts from the
 * view it was made from, with its filters, its sort and the properties it shows (a board's
 * grouping among them again), but none of its grouping. A board is grouped by `groupBy` where that can make its columns, else by the first
 * property that can (as `layoutPatch` picks one). A calendar stands on `date` where that holds
 * dates, else on the view's own date property or the first, and shows a month unless the view
 * it was made from says otherwise. `null` where a board is asked for and no property can make
 * its columns, or a calendar and no property holds dates.
 */
export function newView(
  properties: readonly DatabaseProperty[],
  from: DatabaseViewConfig,
  made: {
    id: string;
    label: string;
    type: DatabaseViewType;
    groupBy?: string | null;
    date?: string | null;
  },
): DatabaseViewConfig | null {
  // A board's cards leave out its grouping (the column says it): a view grouped otherwise
  // shows it again, first.
  // Not a number, which stays on them: one that is not there was taken off by hand.
  const { groupBy: grouped, shown: was } = from;
  const left = grouped && was && !was.includes(grouped);
  const shown = left && groupIsValue(propertyById(properties, grouped)) ? [grouped, ...was] : was;
  const base: DatabaseViewConfig = {
    id: made.id,
    label: made.label,
    type: made.type,
    ...(shown ? { shown } : {}),
    ...(from.sort ? { sort: from.sort } : {}),
    ...(from.filters ? { filters: from.filters } : {}),
    ...(from.widths ? { widths: from.widths } : {}),
  };
  if (made.type === "calendar") {
    const asked = made.date ?? from.calendar?.date;
    const calendar = calendarOf(properties, {
      calendar: asked ? { ...from.calendar, date: asked } : undefined,
    });
    if (!calendar) return null;
    return { ...base, calendar: { date: calendar.property.id, span: calendar.span } };
  }
  if (made.type !== "board") return base;
  const patch = layoutPatch(properties, { ...base, groupBy: made.groupBy }, "board");
  if (!patch) return null;
  return { ...base, groupBy: made.groupBy ?? null, ...patch };
}

/** The views with one changed by `patch`; the rest stay as they are, the same objects. */
export function patchView(
  views: readonly DatabaseViewConfig[],
  id: string,
  patch: Partial<Omit<DatabaseViewConfig, "id">>,
): DatabaseViewConfig[] {
  return views.map((view) => (view.id === id ? { ...view, ...patch } : view));
}

/**
 * The views with a copy of one right after it: everything the view holds, under a new id and
 * `label`. The views as they are where none has that id.
 */
export function duplicateView(
  views: readonly DatabaseViewConfig[],
  id: string,
  copy: { id: string; label: string },
): DatabaseViewConfig[] {
  const at = views.findIndex((view) => view.id === id);
  const original = views[at];
  if (!original) return [...views];
  return [...views.slice(0, at + 1), { ...original, ...copy }, ...views.slice(at + 1)];
}

/**
 * The views without one, and the view to show where it was the one shown: its neighbour after
 * it, or before it at the end. `null` where it is the last view (a view stays) or none has that
 * id.
 */
export function removeView(
  views: readonly DatabaseViewConfig[],
  id: string,
): { views: DatabaseViewConfig[]; neighbour: string } | null {
  const at = views.findIndex((view) => view.id === id);
  if (at === -1 || views.length < 2) return null;
  const neighbour = views[at + 1] ?? views[at - 1];
  if (!neighbour) return null;
  return { views: views.filter((view) => view.id !== id), neighbour: neighbour.id };
}
