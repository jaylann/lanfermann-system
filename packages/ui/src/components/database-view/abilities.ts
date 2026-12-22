"use client";

import { useMemo } from "react";

import { allAbilities } from "./database-view-context";
import { type DatabaseSection, sectionsOf } from "./model";
import type {
  DatabaseGroup,
  DatabaseItem,
  DatabaseProperty,
  DatabaseViewAbilities,
  DatabaseViewConfig,
} from "./types";

/** The abilities that may answer per record (`DatabaseRecordAbility`). */
export type DatabaseRecordAbilityName = "rename" | "duplicate" | "delete" | "move";

/** Every ability spelled out: the page's, and the default where it gave none. */
export type DatabaseAbilities = Required<DatabaseViewAbilities>;

type RecordRules = Pick<DatabaseAbilities, DatabaseRecordAbilityName>;

/**
 * Whether `item` takes `ability`: the page's `true` or `false`, or its test asked about this
 * record. A record that is not there takes nothing a test decides. The one reader of a per-record
 * ability: every menu, key and bar asks here.
 */
export function may(
  can: RecordRules,
  ability: DatabaseRecordAbilityName,
  item: DatabaseItem | undefined,
): boolean {
  const rule = can[ability];
  if (typeof rule === "boolean") return rule;
  return item !== undefined && rule(item);
}

/**
 * Whether a new record may be started in `group` (`null`: in none): the page's `true` or `false`,
 * or its test asked about the group. The one reader of `create`: every „Neu“ asks here.
 */
export function mayCreate(
  can: Pick<DatabaseAbilities, "create">,
  group: DatabaseGroup | null,
): boolean {
  const rule = can.create;
  return typeof rule === "boolean" ? rule : rule(group);
}

/**
 * The group a „Neu“ outside the groups starts in: the first that takes a new record, one that is
 * `preferred` before the rest. `undefined` where none takes one.
 */
export function firstToCreate(
  can: Pick<DatabaseAbilities, "create">,
  sections: readonly DatabaseSection[],
  preferred: (section: DatabaseSection) => boolean = () => true,
): DatabaseSection | undefined {
  const taking = sections.filter((section) => mayCreate(can, section.group));
  return taking.find(preferred) ?? taking[0];
}

/**
 * The groups of a view (`sectionsOf`), the empty ones too. The group of the records without a
 * value is left out while it is empty, unless it is the only one in which the page's test lets a
 * new record begin: „Neu“ then has no other place to stand.
 */
export function sectionsToCreateIn(
  can: Pick<DatabaseAbilities, "create">,
  visible: readonly DatabaseItem[],
  properties: readonly DatabaseProperty[],
  view: Pick<DatabaseViewConfig, "groupBy" | "hiddenGroups">,
): ReturnType<typeof sectionsOf> {
  const found = sectionsOf(visible, properties, view, { keepEmpty: true });
  if (typeof can.create === "boolean" || firstToCreate(can, found.sections)) return found;
  const all = sectionsOf(visible, properties, view, { keepEmpty: true, keepNoValue: true });
  return firstToCreate(can, all.sections) ? all : found;
}

/**
 * The ids among `ids` whose records take `ability`, in their order: what an action on several
 * chosen records acts on. The others stay as they are.
 */
export function takenBy(
  can: RecordRules,
  ability: DatabaseRecordAbilityName,
  ids: readonly string[],
  items: readonly DatabaseItem[],
): string[] {
  const rule = can[ability];
  if (rule === true) return [...ids];
  if (rule === false) return [];
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.filter((id) => {
    const item = byId.get(id);
    return item !== undefined && rule(item);
  });
}

/**
 * The page's `can` spelled out: every ability the page leaves out takes its default, and views
 * are edited only where the page keeps them (`keepsViews`), unless it says.
 */
export function resolveAbilities(
  can: DatabaseViewAbilities | undefined,
  keepsViews: boolean,
): DatabaseAbilities {
  return {
    create: can?.create ?? allAbilities.create,
    rename: can?.rename ?? allAbilities.rename,
    duplicate: can?.duplicate ?? allAbilities.duplicate,
    delete: can?.delete ?? allAbilities.delete,
    move: can?.move ?? allAbilities.move,
    reorder: can?.reorder ?? allAbilities.reorder,
    views: can?.views ?? keepsViews,
  };
}

/**
 * `resolveAbilities`, the same object while the page's values stay: a page that writes
 * `can={{ … }}` inline does not rebuild the view's state with every render. A test per record
 * is kept by its identity, so what is drawn always asks the test the page gave last, and the
 * view redraws when it changes, as for a test that reads the page's state (records it locked).
 * An inline test is a new function on every render of the page and redraws the view with it,
 * as inline `rowActions` do; wrap it in `useCallback` where that matters.
 */
export function useAbilities(
  can: DatabaseViewAbilities | undefined,
  keepsViews: boolean,
): DatabaseAbilities {
  const { create, rename, duplicate, delete: remove, move, reorder, views } = can ?? {};
  return useMemo(
    () =>
      resolveAbilities(
        { create, rename, duplicate, delete: remove, move, reorder, views },
        keepsViews,
      ),
    [create, rename, duplicate, remove, move, reorder, views, keepsViews],
  );
}
