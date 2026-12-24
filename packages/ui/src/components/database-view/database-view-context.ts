"use client";

import { createContext, type ReactNode, useContext } from "react";

import type { IconSvgElement } from "@/components/icon/icon";
import type { Messages } from "@/locale/messages";

import { alwaysSet, type DatabaseSection, groupIsValue, NO_VALUE } from "./model";
import type { DatabaseNewStart } from "./new-record";
import type { OptionChipLook } from "./option-chip";
import type {
  DatabaseChange,
  DatabaseGroup,
  DatabaseItem,
  DatabaseProperty,
  DatabaseRowAction,
  DatabaseViewAbilities,
  DatabaseViewConfig,
} from "./types";

/**
 * The looks a `DatabaseView` can take: switches the stories turn, side by side, where Justin has
 * not chosen yet, and options a page may still set where he has. What he picks becomes the
 * default (DESIGN.md).
 */
export type DatabaseViewLook = {
  /**
   * How an option's chip is drawn. `filled` (the default, Justin in #253): the hue's wash, the
   * word in the hue's ink. `dot`: a quiet pill, the word in the text colour, a dot in the hue
   * before it. `wash` is deprecated and draws `filled`.
   */
  chips: OptionChipLook;
  /** A board's columns: a quiet well, or one tinted with its option's hue (Notion). */
  columns: "plain" | "tinted";
  /** A card: a bevelled part that is handled (Fase), or a flat panel with a hairline. */
  cards: "bevel" | "flat";
  /** A carried card leans with its speed across the board. */
  tilt: boolean;
  /** Where a carried card will land: a sunken socket, only the gap, or a line. */
  slot: "socket" | "gap" | "line";
  /** A list's rows: on their own, or divided by hairlines. */
  rows: "plain" | "lines";
  /** How a card that is let go seats into its place: with a little bounce, or without. */
  landing: "seat" | "settle";
  /**
   * How a banded number says its band (`bands` on a number property): `dot` (the default), a
   * dot in the band's tone before the number, which keeps the text colour; or `text`, the
   * number itself in the tone, as Lighthouse writes a score.
   */
  bands: "dot" | "text";
  /**
   * Where a number's change stands in a table's column (`change` on a number property): `end`
   * (the default), at the column's end, so the numbers line up at its start and the changes at
   * its end; or `beside`, right after its number, as in a list's row and on a card.
   */
  changes: "end" | "beside";
};

export const defaultLook: DatabaseViewLook = {
  chips: "filled",
  columns: "plain",
  cards: "bevel",
  tilt: true,
  slot: "socket",
  rows: "plain",
  landing: "seat",
  bands: "dot",
  changes: "end",
};

/** A record that is being written into a group: the title field in its place. */
export type DatabaseDraft = {
  /** The key of the section it stands in. */
  section: string;
  /** Its place among the section's records as they are shown. */
  index: number;
  /**
   * In a calendar: the day, or the day and time, it is written on (`"2026-12-21"`,
   * `"2026-12-21T09:30"`). Its section is `CALENDAR_SECTION` then.
   */
  at?: string;
};

/** The section of a draft that is written on a calendar's day. */
export const CALENDAR_SECTION = "calendar";

/** The day a calendar view shows and the clock it reads, kept by the `DatabaseView`. */
export type DatabaseCalendarState = {
  /** The day whose month, week or day is shown; `""` until the reader's day is known. */
  date: string;
  /**
   * The first day in sight, `""` while there is no `date`. Of a week: the first of the seven
   * days its grid draws, the Monday of `date`'s week or the day two fingers moved the week to
   * (`weekFrom`). Of a month: the Monday of the first of its `weeks` rows, the month's first
   * week or where the scroll left the run of weeks (`monthFrom`). What a gesture set holds for
   * as long as `date` is in sight from it and the span stays. A day does not read it.
   */
  first: string;
  /**
   * How many rows of weeks a month has in sight: what its box holds (`setWeeks`), and until it
   * has said so, the weeks of `date`'s month. `1` for a week and a day.
   */
  weeks: number;
  /**
   * Shows another day's period (`onCalendarDateChange`). With `first` the days in sight start
   * there; without, they stay where they are if they hold the day, and else start anew (a week
   * on its Monday, a month at its first week).
   */
  setDate: (day: string, first?: string) => void;
  /** Says how many rows of weeks a month's box holds. */
  setWeeks: (weeks: number) => void;
  /** Whether M, W, D and T answer from anywhere on the page, as the calendar says (`setPageKeys`). */
  pageKeys: boolean;
  setPageKeys: (on: boolean) => void;
  /** Today as an ISO day; `""` on the server and in the first render unless the page gave it. */
  today: string;
  /** The clock the page gave (`now`), as a moment; the reader's own where it gave none. */
  now: string | undefined;
};

/** A database of a view that holds several, as the switch lists it. */
export type DatabaseSummary = {
  id: string;
  /** „Läufe“, „Profile“. */
  name: string;
  icon?: IconSvgElement;
  properties: readonly DatabaseProperty[];
  /** Its views as the view keeps them, changes from the toolbar included. */
  views: readonly DatabaseViewConfig[];
  /** The view it shows: the one on screen, or the one it showed last. */
  view: string;
  /** Its views may be made and edited in the switch (`can.views`). */
  editsViews: boolean;
};

export type DatabaseViewState = {
  /** The name of the records on screen for assistive tech („Aufträge“, a database's „Läufe“). */
  label: string;
  /** The id of the database on screen; `""` where the view holds one. */
  database: string;
  /** Every database, in the order of the switch; none where the view holds one. */
  databases: readonly DatabaseSummary[];
  /**
   * Shows another database at one of its views (the one it showed last, unless `view`), or
   * another view of the one on screen.
   */
  setDatabase: (id: string, view?: string) => void;
  /** `writeViews` for any database: another's views are kept and handed to its page. */
  writeDatabaseViews: (
    database: string,
    views: readonly DatabaseViewConfig[],
    show?: string,
  ) => void;
  properties: readonly DatabaseProperty[];
  /** Every record, with the changes the page has not written in yet laid over them. */
  items: readonly DatabaseItem[];
  views: readonly DatabaseViewConfig[];
  /** The view that is shown. */
  view: DatabaseViewConfig;
  setView: (id: string) => void;
  /**
   * Changes the shown view: its layout, sort, filters, grouping, shown properties, hidden groups.
   */
  updateView: (patch: Partial<Omit<DatabaseViewConfig, "id">>) => void;
  /**
   * Writes the views as a whole (one added, renamed, laid out anew, duplicated or deleted) and
   * hands them to `onViewsChange`; with `show`, that view is shown after it, drawn anew (what
   * was being written in it is dropped).
   */
  writeViews: (views: readonly DatabaseViewConfig[], show?: string) => void;
  /** Makes the id of a new view: the page's `createId`, or a random one. */
  createViewId: () => string;
  query: string;
  setQuery: (query: string) => void;
  /** The records the view shows, in its order. */
  visible: readonly DatabaseItem[];
  /** The view's groups (one when it is not grouped), and the hidden ones. */
  sections: readonly DatabaseSection[];
  hiddenSections: readonly DatabaseSection[];
  /** The property the view is grouped by. */
  groupProperty: DatabaseProperty | undefined;
  /** The chosen records, by id. */
  selected: ReadonlySet<string>;
  setSelected: (ids: readonly string[]) => void;
  /** Writes a change: shown at once, handed to the page (`onItemsChange`). */
  commit: (change: DatabaseChange) => void;
  /**
   * Makes a record with a title in a group, at a place among its records, and returns its id.
   * It starts with the group's values, or with `copied` (a duplicate). `titleLang` is the
   * title's language, which a duplicate keeps. `extra` is written over either: the day a
   * calendar's record is made on.
   */
  create: (
    title: string,
    group: DatabaseGroup | null,
    sectionIds: readonly string[],
    index: number,
    copied?: DatabaseItem["values"],
    titleLang?: string,
    extra?: DatabaseItem["values"],
  ) => string;
  /** Opens a record (`onOpen`); `null` where the page opens nothing. */
  open: ((id: string) => void) | null;
  /** A plain click with a mouse opens a record (`openOn="click"`); else it chooses it. */
  opensOnClick: boolean;
  /** The record whose title is being changed. */
  editing: string | null;
  setEditing: (id: string | null) => void;
  draft: DatabaseDraft | null;
  setDraft: (draft: DatabaseDraft | null) => void;
  /**
   * Starts a new record at a place, as every „Neu“ does: its title field there (`setDraft`), or,
   * where the page makes records itself (`onCreate`), the page's call with its values and place.
   * Enter in a draft goes on with `setDraft`, since only a draft chains.
   */
  startNew: (start: DatabaseDraft) => void;
  /** What a „Neu“ at a place starts: the values and the place `onCreate` would be handed. */
  newStart: (start: DatabaseDraft) => DatabaseNewStart;
  /** The words of every „Neu“: the page's `newLabel`, else the locale's „Neu“. */
  newLabel: string;
  /**
   * The locale's words of a view, with the page's own for a record's title (`titleLabel`,
   * `untitledLabel`) in place of „Titel“ and „Ohne Titel“. Read through `useRecordWords`.
   */
  recordWords: DatabaseRecordWords;
  /** Says something once to assistive tech. */
  announce: (text: string) => void;
  look: DatabaseViewLook;
  loading: boolean;
  /**
   * What people may do beside changing values, every ability spelled out. `rename`, `duplicate`,
   * `delete` and `move` may be a test per record: read them through `may` and `takenBy` (`abilities.ts`);
   * `create` may be one per group: read it through `mayCreate`.
   */
  can: Required<DatabaseViewAbilities>;
  /** Some record says whether it is read: rows and cards keep the unread dot's place. */
  marksUnread: boolean;
  /** The page's actions on a record (`rowActions`), none where it gives none. */
  rowActions: (item: DatabaseItem) => readonly DatabaseRowAction[];
  /** The page's entries in a record's menus (`itemMenu`), `null` where it gives none. */
  itemMenu: ((ids: string[]) => ReactNode) | null;
  /** The page's note on a record (`renderNote`), `null` where the view has none. */
  renderNote: ((item: DatabaseItem) => ReactNode) | null;
  /** A calendar view's day and clock. */
  calendar: DatabaseCalendarState;
};

/** Every ability allowed: a view of records the page makes, names and erases here. */
export const allAbilities: Required<DatabaseViewAbilities> = {
  create: true,
  rename: true,
  duplicate: true,
  delete: true,
  move: true,
  reorder: true,
  views: true,
};

/**
 * Whether a record may change its place in a group: not where the view is sorted (the sort
 * decides) nor where the page keeps no order.
 */
export function ordersByHand(view: DatabaseViewConfig, can: Required<DatabaseViewAbilities>) {
  return !view.sort && can.reorder;
}

/**
 * Whether records may move between the groups of a view: not where its property is read only, and
 * not between a number's bands, since a band says no number to write.
 */
export function movesBetweenGroups(groupProperty: DatabaseProperty | undefined): boolean {
  return groupProperty !== undefined && !groupProperty.readOnly && groupIsValue(groupProperty);
}

/**
 * Whether records may move into this group from another: into any where they move at all, but not
 * into the empty one of a property that always has a value (`required`).
 */
export function takesMoves(groupProperty: DatabaseProperty | undefined, key: string): boolean {
  return (
    movesBetweenGroups(groupProperty) &&
    !(key === NO_VALUE && groupProperty !== undefined && alwaysSet(groupProperty))
  );
}

export const DatabaseViewContext = createContext<DatabaseViewState | null>(null);

/** The state of the `DatabaseView` around a part; throws outside one. */
export function useDatabaseView(part: string): DatabaseViewState {
  const state = useContext(DatabaseViewContext);
  if (!state) throw new Error(`<${part}> must be used inside a <DatabaseView>.`);
  return state;
}

/** The words of a view, as every part that names a record's title or stands in for one says them. */
export type DatabaseRecordWords = Messages["databaseView"];

/**
 * The words of the view around a part (`recordWords`). The one reader of `title`,
 * `titlePlaceholder` and `untitled`: never take those from the locale's messages.
 */
export function useRecordWords(): DatabaseRecordWords {
  return useDatabaseView("useRecordWords").recordWords;
}

/** The separator of a place's key: its section and its record, where a record stands in several. */
const SEPARATOR = "\u001f";

/** The key of a record's place in a view: its id, or its section and its id where it can stand twice. */
export function placeKey(section: string, id: string, several: boolean): string {
  return several ? `${section}${SEPARATOR}${id}` : id;
}

/** The record a place's key stands for. */
export function itemOfPlace(key: string): string {
  const at = key.indexOf(SEPARATOR);
  return at === -1 ? key : key.slice(at + 1);
}

/**
 * The view's search dock (`DatabaseViewSearchDock`), as the toolbar's parts reach it: its key
 * (`DatabaseViewSearchKey`) shows the dock's first key and raises it, and, where the dock asks
 * for it (`keptSearch: "chip"`), the chip of a search that is kept while the dock is closed
 * raises it again.
 */
export type DatabaseSearchDock = {
  /** The keys that raise it from anywhere on the page; empty where they are turned off. */
  keys: readonly string[];
  open: boolean;
  /**
   * Where a search kept while it is closed is said: in its own pill, or in a chip under the
   * toolbar (`DatabaseViewSearchDock`'s `keptSearch`).
   */
  keptSearch: "pill" | "chip";
  /**
   * Opens it with the focus in its field. Call it within the press, so a phone raises its
   * keyboard; the focus comes back to where it was when the dock is done with.
   */
  raise: () => void;
};

/** The keys that raise the dock unless the page names others: F, and `/` as a search's key. */
export const DEFAULT_DOCK_KEYS: readonly string[] = ["f", "/"];

/** The toolbar's search key (`DatabaseViewSearchKey`) of the view `element` stands in. */
export function searchKeyOf(element: Element | null): HTMLElement | null {
  return (
    element
      ?.closest('[data-slot="database-view"]')
      ?.querySelector<HTMLElement>('[data-slot="database-view-search-key"]') ?? null
  );
}

/** Where a dock says it is there, and the toolbar finds it. One per `DatabaseView`. */
export type DatabaseSearchDockHost = {
  dock: DatabaseSearchDock | null;
  setDock: (dock: DatabaseSearchDock | null) => void;
  /** A `DatabaseViewSearchKey` stands in the toolbar: the dock needs no round key of its own. */
  keyed: boolean;
  /**
   * A toolbar's chips stand there, which can say a kept search: a dock that asks for the chip
   * then needs no pill of its own (without them it keeps the pill).
   */
  chipped: boolean;
  /** Says a part is there while it is mounted; the returned function says it has gone. */
  attach: (part: DatabaseSearchDockPart) => () => void;
};

/** The parts of a toolbar that stand in for the dock's own closed forms. */
export type DatabaseSearchDockPart = "key" | "chips";

export const DatabaseSearchDockContext = createContext<DatabaseSearchDockHost | null>(null);

/** The view's search dock, or `null` where it has none (the toolbar shows the field). */
export function useSearchDock(): DatabaseSearchDock | null {
  return useContext(DatabaseSearchDockContext)?.dock ?? null;
}
