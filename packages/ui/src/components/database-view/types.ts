/**
 * The shape of the records a `DatabaseView` shows, and of what it asks the page to change. Types
 * only, so a Server Component can build the data it hands over.
 */
import type { ReactNode } from "react";

import type { IconSvgElement } from "@/components/icon/icon";

/**
 * The colour of an option, by Notion's names, so records synced from Notion keep theirs. The
 * hues are the library's own (`options.css`): a dot or a soft wash beside the word, never the
 * word's colour.
 */
export type DatabaseOptionColor =
  "default" | "gray" | "brown" | "orange" | "yellow" | "green" | "blue" | "purple" | "pink" | "red";

/** Every option colour, in the order a picker offers them. */
export const databaseOptionColors: readonly DatabaseOptionColor[] = [
  "default",
  "gray",
  "brown",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "red",
];

/**
 * Where a state stands in the work, which draws its mark: `todo` an open ring, `doing` a ring
 * half filled, `done` a closed disc with a tick. For a status's options.
 */
export type DatabaseOptionPhase = "todo" | "doing" | "done";

/** One value a status, a select or a multi-select can take: „In Arbeit“, „Dringend“. */
export type DatabaseOption = {
  id: string;
  /** What it is called, in a word or two, sentence case. */
  label: string;
  color?: DatabaseOptionColor;
  /** For a status: where in the work it stands. Without it the status has no mark. */
  phase?: DatabaseOptionPhase;
  /**
   * A symbol inside its chip, before the word, from `@hugeicons/core-free-icons`: a sofa for
   * „Möbel“, a wrench for „Reparatur“. None by default; give all of a property's options one, or
   * none.
   */
  icon?: IconSvgElement;
};

/** Someone a person property can name. */
export type DatabasePerson = {
  id: string;
  /** The full name, as it is shown and read out: „Maria Huber“. */
  name: string;
  /** The address of a picture; without it the initials stand in. */
  src?: string;
};

type PropertyBase = {
  id: string;
  /** What the property is called: „Status“, „Fällig“, „Zuständig“. */
  label: string;
  /**
   * The symbol before its name in the menus, the filter chips and the details, from
   * `@hugeicons/core-free-icons`: a device for „Gerät“, a file for „Dateien“. Without it, the
   * type's own.
   */
  icon?: IconSvgElement;
  /**
   * Shown but never changed here: a value another system writes (when a report was sent, the
   * app version it came from). Its value opens nothing, a view grouped by it moves nothing, and
   * the details leave it out while it is empty.
   */
  readOnly?: boolean;
};

/** A property whose values are options: one (`status`, `select`) or several (`multiSelect`). */
export type DatabaseChoiceProperty = PropertyBase & {
  type: "status" | "select" | "multiSelect";
  /** In the order they are offered, and the order a board shows its columns in. */
  options: readonly DatabaseOption[];
};

/** A property that names people: one, or several with `multiple`. */
export type DatabasePersonProperty = PropertyBase & {
  type: "person";
  people: readonly DatabasePerson[];
  multiple?: boolean;
};

export type DatabaseDateProperty = PropertyBase & { type: "date" };

/** Free text, or an address (`url`), which is shown as a link. */
export type DatabaseTextProperty = PropertyBase & { type: "text" | "url" };

export type DatabaseCheckboxProperty = PropertyBase & { type: "checkbox" };

export type DatabaseNumberProperty = PropertyBase & {
  type: "number";
  /** `plain` (the default), `money` (with `currency`, euros by default) or `percent` (0.25 is 25 %). */
  format?: "plain" | "money" | "percent";
  currency?: string;
};

/** One column of the records: what kind of value it holds decides how it is shown and edited. */
export type DatabaseProperty =
  | DatabaseChoiceProperty
  | DatabasePersonProperty
  | DatabaseDateProperty
  | DatabaseTextProperty
  | DatabaseCheckboxProperty
  | DatabaseNumberProperty;

export type DatabasePropertyType = DatabaseProperty["type"];

/**
 * A value of a record. By its property's type: an option's id (`status`, `select`), several
 * (`multiSelect`), a person's id or several (`person`), an ISO date „2026-12-04“ (`date`), a
 * string (`text`, `url`), a number, a boolean (`checkbox`). `null` (or a missing key) is empty.
 */
export type DatabaseValue = string | readonly string[] | number | boolean | null;

/** One record: a page in Notion's words. */
export type DatabaseItem = {
  id: string;
  /** Its name, in sentence case: „Esstisch abschleifen“. Empty while it has none. */
  title: string;
  /**
   * The language of the title as a BCP 47 tag („de“), where it may differ from the page's: an
   * entry written before the app changed its language. It is set as `lang` on every element
   * that draws the title and on the field that renames it, so a screen reader pronounces it in
   * its own language. Given, it is set even where it equals the page's (which a server render
   * cannot know), and that is harmless. Only the title: the values are options, dates and
   * numbers in the page's language, and so are the sentences that quote the title (an
   * announced move, the details' name). A renamed title keeps it, and so does a duplicate; a
   * page that knows better sends a new one with the record.
   */
  titleLang?: string;
  /** A symbol before the title (a 16px `Icon`, an emoji). */
  icon?: ReactNode;
  /** Its values by property id. */
  values: Readonly<Record<string, DatabaseValue>>;
};

/**
 * How a view lays its records out: `list` (rows, the properties lined up at their end), `board`
 * (a column of cards for each group) or `table` (the list's rows under a header row that names
 * each column, with a light rule between the columns).
 */
export type DatabaseViewType = "list" | "board" | "table";

/**
 * What people may do with the records beside changing their values, each allowed unless set to
 * `false`: for records that come from elsewhere (bug reports an app sends, orders a shop takes),
 * whose titles are someone else's words and which are made and erased elsewhere.
 */
export type DatabaseViewAbilities = {
  /** „Neu“ in the toolbar, at a group's foot and in the empty view. */
  create?: boolean;
  /** F2, „Umbenennen“ in a record's menu, and a press on the title in the details. */
  rename?: boolean;
  /** „Duplizieren“ in a record's menu. */
  duplicate?: boolean;
  /** „Löschen“ in a record's menu and in the bar of what is chosen. */
  delete?: boolean;
  /**
   * Moving a record to another place in its own group, by hand or with Alt and the arrows. Off,
   * a record moves only into another group, and the records keep the page's order or the view's
   * sort: for records that have no order of their own to keep.
   */
  reorder?: boolean;
};

/** An order by one property (or by `title`), the empty ones last either way. */
export type DatabaseSort = { property: string; direction: "asc" | "desc" };

/**
 * Records whose property holds any of these values: option or person ids, `true` or `false` for
 * a checkbox, and `null` for the empty ones.
 */
export type DatabaseFilter = {
  property: string;
  values: readonly (string | boolean | null)[];
};

/** One way to look at the records. A page keeps these and may let people change them. */
export type DatabaseViewConfig = {
  id: string;
  /** Its name in the switch: „Liste“, „Tafel“, „Meine Aufträge“. */
  label: string;
  type: DatabaseViewType;
  /** A symbol before the name in the switch; each type brings one. */
  icon?: ReactNode;
  /**
   * The property its groups (a board's columns) are made of: a status, select, multi-select or
   * person. A board needs one; a list or a table without it is one run of rows.
   */
  groupBy?: string | null;
  /** The properties a row or a card shows, in order. All but `groupBy` when not given. */
  shown?: readonly string[];
  /** `null` or missing: the records' own order, which dragging changes. */
  sort?: DatabaseSort | null;
  filters?: readonly DatabaseFilter[];
  /** Groups that are not shown, by key (`groupKey`). */
  hiddenGroups?: readonly string[];
};

/** A group of a grouped view: a property and one of its values, `null` for the empty ones. */
export type DatabaseGroup = { property: string; value: string | null };

/**
 * Where something new or moved lands among its neighbours: `after` the record above it, `before`
 * the one below it (in the group, as it is shown). Both `null` in an empty group. A server that
 * keeps fractional ranks gives the moved ones ranks between those two. `index` is the place in
 * the group as it is shown, for a server that keeps positions.
 */
export type DatabasePlace = { after: string | null; before: string | null; index: number };

/**
 * What a `DatabaseView` asks the page to change, beside the records as they are after it
 * (`onItemsChange`). `via` says what moved a record: a pointer, the keys, or a menu.
 */
export type DatabaseChange =
  | { type: "create"; item: DatabaseItem; place: DatabasePlace }
  | {
      type: "update";
      ids: readonly string[];
      patch: { title?: string; values?: Readonly<Record<string, DatabaseValue>> };
    }
  | {
      type: "move";
      /** In the order they now stand. */
      ids: readonly string[];
      /**
       * The group each one comes from, where the view is grouped: a record that stands in several
       * groups (two people) gives up this one value for the new one.
       */
      from?: readonly { id: string; group: DatabaseGroup }[];
      /** The group they go to, where the view is grouped. */
      group?: DatabaseGroup;
      place: DatabasePlace;
      via: "pointer" | "keyboard" | "menu";
    }
  | { type: "delete"; ids: readonly string[] };
