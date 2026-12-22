/**
 * A `DatabaseView` that holds several databases (`databases`): what one of them is, and how the
 * one on screen is found and read. No hooks, so a Server Component can build the data it hands
 * over.
 */
import type { ReactNode } from "react";

import type { IconSvgElement } from "@/components/icon/icon";

import type { DatabaseNewStart } from "./new-record";
import type {
  DatabaseChange,
  DatabaseItem,
  DatabaseProperty,
  DatabaseRowAction,
  DatabaseValue,
  DatabaseViewAbilities,
  DatabaseViewConfig,
} from "./types";

/**
 * One set of records of a `DatabaseView` that holds several, as the runs and the profiles of an
 * agents page: its own properties, records, views and abilities. One switch chooses the database
 * and its view; filter, sort, options and search act on the database on screen. What a database
 * leaves out (`can`, `rowActions`, …) it takes from the `DatabaseView`, so pages can share them.
 */
export type DatabaseViewDatabase = {
  /** Tells the databases apart; stable, and what an address keeps (`?list=profile`). */
  id: string;
  /** What its records are, in the plural: „Läufe“, „Profile“. Heads its views in the switch. */
  name: string;
  /** Its symbol before its name in the switch, from `@hugeicons/core-free-icons`. */
  icon?: IconSvgElement;
  /** The columns every one of its records has. */
  properties: readonly DatabaseProperty[];
  /** Its records, where the page keeps them (with `onItemsChange`). */
  items?: readonly DatabaseItem[];
  /** Its records at first, where the view keeps them. */
  defaultItems?: readonly DatabaseItem[];
  /** As the `DatabaseView`'s `onItemsChange`, for this database's records. */
  onItemsChange?: (items: DatabaseItem[], change: DatabaseChange) => void | Promise<unknown>;
  /**
   * Its views, in the order of the switch. A view made or duplicated in the switch stays in the
   * database it was made in.
   */
  views: readonly DatabaseViewConfig[];
  /** Where the page keeps this database's views: as the `DatabaseView`'s `onViewsChange`. */
  onViewsChange?: (views: DatabaseViewConfig[]) => void;
  /** What may be done with its records (`DatabaseViewAbilities`), tests per record included. */
  can?: DatabaseViewAbilities;
  /** The page's actions on one of its records (`DatabaseRowAction`). */
  rowActions?: (item: DatabaseItem) => readonly DatabaseRowAction[];
  /** The page's entries in a menu of its records. */
  itemMenu?: (ids: string[]) => ReactNode;
  /** The page's note on one of its records (`DatabaseView`'s `renderNote`). */
  renderNote?: (item: DatabaseItem) => ReactNode;
  /** Values every new record of it starts with, beside its group's. */
  newItemValues?: Readonly<Record<string, DatabaseValue>>;
  /** Makes its records in the page's own way (`DatabaseView`'s `onCreate`). */
  onCreate?: (start: DatabaseNewStart) => void;
  /** The words of its „Neu“: „Neuer Lauf“, „Neues Profil“. */
  newLabel?: string;
  /** What the title of its records is called: „Kanal“ (`DatabaseView`'s `titleLabel`). */
  titleLabel?: string;
  /** What stands where one has no title: „Ohne Namen“. */
  untitledLabel?: string;
};

/**
 * The database to show: the one `asked` for (by the address, `?list=`), else the first, so a
 * database that was removed or never existed falls back instead of showing nothing. `fallback`
 * only while there is none. For the `database` of a page that keeps it; the view within it is
 * `databaseViewOf` over its views.
 */
export function databaseOf(
  asked: string | undefined,
  databases: readonly { id: string }[],
  fallback: string,
): string {
  return databases.find((database) => database.id === asked)?.id ?? databases[0]?.id ?? fallback;
}

/** What the view reads of the database on screen, the same for one database or several. */
export type ActiveDatabase = Omit<DatabaseViewDatabase, "id" | "name" | "icon" | "views"> & {
  /** Its id; `""` where the view holds one database. */
  key: string;
  /** Its name, or the view's `aria-label` where it holds one. */
  label: string;
  views: readonly DatabaseViewConfig[];
};

/** The callbacks a `DatabaseView` itself takes, told which database they belong to. */
export type DatabaseFallbacks = Omit<
  DatabaseViewDatabase,
  | "id"
  | "name"
  | "icon"
  | "properties"
  | "views"
  | "items"
  | "defaultItems"
  | "onItemsChange"
  | "onViewsChange"
> & {
  onItemsChange?: (
    items: DatabaseItem[],
    change: DatabaseChange,
    database?: string,
  ) => void | Promise<unknown>;
  onViewsChange?: (views: DatabaseViewConfig[], database?: string) => void;
};

/**
 * The database on screen with what it leaves out taken from the `DatabaseView`: its own
 * callbacks, else the view's, told its id. `null` where no database has the key.
 */
export function activeDatabase(
  databases: readonly DatabaseViewDatabase[],
  key: string,
  fallbacks: DatabaseFallbacks,
): ActiveDatabase | null {
  const database = databases.find((each) => each.id === key);
  if (!database) return null;
  const onItemsChange =
    database.onItemsChange ??
    (fallbacks.onItemsChange &&
      ((items: DatabaseItem[], change: DatabaseChange) =>
        fallbacks.onItemsChange?.(items, change, key)));
  const onViewsChange =
    database.onViewsChange ??
    (fallbacks.onViewsChange &&
      ((views: DatabaseViewConfig[]) => fallbacks.onViewsChange?.(views, key)));
  return {
    key,
    label: database.name,
    properties: database.properties,
    items: database.items,
    defaultItems: database.defaultItems,
    onItemsChange,
    views: database.views,
    onViewsChange,
    can: database.can ?? fallbacks.can,
    rowActions: database.rowActions ?? fallbacks.rowActions,
    itemMenu: database.itemMenu ?? fallbacks.itemMenu,
    renderNote: database.renderNote ?? fallbacks.renderNote,
    newItemValues: database.newItemValues ?? fallbacks.newItemValues,
    onCreate: database.onCreate ?? fallbacks.onCreate,
    newLabel: database.newLabel ?? fallbacks.newLabel,
    titleLabel: database.titleLabel ?? fallbacks.titleLabel,
    untitledLabel: database.untitledLabel ?? fallbacks.untitledLabel,
  };
}
