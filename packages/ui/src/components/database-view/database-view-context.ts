"use client";

import { createContext, type ReactNode, useContext } from "react";

import type { DatabaseSection } from "./model";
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
};

export const defaultLook: DatabaseViewLook = {
  chips: "filled",
  columns: "plain",
  cards: "bevel",
  tilt: true,
  slot: "socket",
  rows: "plain",
  landing: "seat",
};

/** A record that is being written into a group: the title field in its place. */
export type DatabaseDraft = {
  /** The key of the section it stands in. */
  section: string;
  /** Its place among the section's records as they are shown. */
  index: number;
};

export type DatabaseViewState = {
  /** The name of the whole for assistive tech („Aufträge“). */
  label: string;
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
   * title's language, which a duplicate keeps.
   */
  create: (
    title: string,
    group: DatabaseGroup | null,
    sectionIds: readonly string[],
    index: number,
    copied?: DatabaseItem["values"],
    titleLang?: string,
  ) => string;
  /** Opens a record (`onOpen`); `null` where the page opens nothing. */
  open: ((id: string) => void) | null;
  /** The record whose title is being changed. */
  editing: string | null;
  setEditing: (id: string | null) => void;
  draft: DatabaseDraft | null;
  setDraft: (draft: DatabaseDraft | null) => void;
  /** Says something once to assistive tech. */
  announce: (text: string) => void;
  look: DatabaseViewLook;
  loading: boolean;
  /** What people may do beside changing values, every ability spelled out. */
  can: Required<DatabaseViewAbilities>;
  /** Some record says whether it is read: rows and cards keep the unread dot's place. */
  marksUnread: boolean;
  /** The page's actions on a record (`rowActions`), none where it gives none. */
  rowActions: (item: DatabaseItem) => readonly DatabaseRowAction[];
  /** The page's entries in a record's menus (`itemMenu`), `null` where it gives none. */
  itemMenu: ((ids: string[]) => ReactNode) | null;
};

/** Every ability allowed: a view of records the page makes, names and erases here. */
export const allAbilities: Required<DatabaseViewAbilities> = {
  create: true,
  rename: true,
  duplicate: true,
  delete: true,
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

/** Whether records may move between the groups of a view: not where its property is read only. */
export function movesBetweenGroups(groupProperty: DatabaseProperty | undefined): boolean {
  return groupProperty !== undefined && !groupProperty.readOnly;
}

export const DatabaseViewContext = createContext<DatabaseViewState | null>(null);

/** The state of the `DatabaseView` around a part; throws outside one. */
export function useDatabaseView(part: string): DatabaseViewState {
  const state = useContext(DatabaseViewContext);
  if (!state) throw new Error(`<${part}> must be used inside a <DatabaseView>.`);
  return state;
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
