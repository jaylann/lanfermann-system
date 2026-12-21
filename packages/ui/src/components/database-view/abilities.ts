"use client";

import { useLayoutEffect, useMemo, useRef } from "react";

import { allAbilities } from "./database-view-context";
import type { DatabaseItem, DatabaseRecordAbility, DatabaseViewAbilities } from "./types";

/** The abilities that may answer per record (`DatabaseRecordAbility`). */
export type DatabaseRecordAbilityName = "rename" | "duplicate" | "delete";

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

/** What the memo of the abilities is keyed by: a value, or that a test answers. */
type RuleKey = boolean | "test" | undefined;

const keyOf = (rule: DatabaseRecordAbility | undefined): RuleKey =>
  typeof rule === "function" ? "test" : rule;

/**
 * The page's `can` spelled out, the same object while its values stay: a page that writes
 * `can={{ delete: (item) => … }}` inline hands a new test on every render, and the view's state
 * must not be built anew for it. A test is kept as a stable function that asks the latest one
 * the page gave. `scope` builds them anew where the tests stand for other records (another
 * database). Views are edited only where the page keeps them (`keepsViews`), unless it says.
 */
export function useAbilities(
  can: DatabaseViewAbilities | undefined,
  keepsViews: boolean,
  scope = "",
): DatabaseAbilities {
  const latest = useRef(can);
  useLayoutEffect(() => {
    latest.current = can;
  });
  const { create, reorder, views } = can ?? {};
  const rename = keyOf(can?.rename);
  const duplicate = keyOf(can?.duplicate);
  const remove = keyOf(can?.delete);
  return useMemo(() => {
    const rule = (ability: DatabaseRecordAbilityName, key: RuleKey): DatabaseRecordAbility => {
      if (key !== "test") return key ?? allAbilities[ability];
      return (item) => {
        // eslint-disable-next-line react-hooks/refs -- the page's latest test, by design: a stable stand-in for a function that changes identity on every render
        const now = latest.current?.[ability];
        return typeof now === "function" ? now(item) : (now ?? true);
      };
    };
    return {
      create: create ?? allAbilities.create,
      rename: rule("rename", rename),
      duplicate: rule("duplicate", duplicate),
      delete: rule("delete", remove),
      reorder: reorder ?? allAbilities.reorder,
      views: views ?? keepsViews,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `scope` is a key only: the tests are built anew for another set of records
  }, [create, rename, duplicate, remove, reorder, views, keepsViews, scope]);
}
