"use client";

import type { KeyboardEvent } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { MenuItem } from "@/components/menu/menu";
import { Shortcut } from "@/components/shortcut/shortcut";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/tooltip/tooltip";
import { type Platform, pressedEntry, shortcutRests } from "@/lib/shortcut";

import { type DatabaseViewState, itemOfPlace, useDatabaseView } from "./database-view-context";
import type { DatabaseItem, DatabaseRowAction } from "./types";

/**
 * The records an action on a record acts on: every chosen one where the record is one of
 * several chosen, else the record alone. A menu and a letter count the same way.
 */
export function actionTargets(id: string, selected: ReadonlySet<string>): string[] {
  return selected.has(id) && selected.size > 1 ? [...selected] : [id];
}

/**
 * The page's actions at a row's end (`rowActions` with `quick` not `false`), right before its ⋯
 * key: they show with it, under the pointer, and while the row has the keyboard's focus. Each
 * acts on its own row only. Out of the Tab order as „Öffnen“ is (Enter, the menu and the
 * letters reach the same), and left out on a touch screen, where the menu holds them. Hidden,
 * they keep their place, so the row's columns stay where they are when the pointer comes.
 */
export function RowActionKeys({ item }: { item: DatabaseItem }) {
  const { rowActions } = useDatabaseView("RowActionKeys");
  const quick = rowActions(item).filter((action) => action.quick !== false);
  if (quick.length === 0) return null;
  return (
    // Never on a touch screen, so their targets cannot reach into each other (touch.css).
    <span
      data-slot="database-view-row-actions"
      className="flex items-center gap-0.5 pointer-coarse:hidden"
    >
      {quick.map((action) => (
        <Tooltip key={action.id}>
          <TooltipTrigger
            render={
              <Button
                variant="quiet"
                size="sm"
                iconOnly
                aria-label={action.label}
                // As „Öffnen“: a Tab stop that shows only while its row has the focus would
                // vanish as Tab reached it.
                tabIndex={-1}
                data-slot="database-view-row-action"
                onClick={() => action.onAction([item.id])}
                className="opacity-0 group-hover/row:opacity-100 group-focus-visible/row:opacity-100 group-has-data-popup-open/row:opacity-100 focus-visible:opacity-100"
              />
            }
          >
            <Icon icon={action.icon} size={16} />
          </TooltipTrigger>
          <TooltipContent>
            <span className="flex items-center gap-2">
              {action.label}
              {action.shortcut !== undefined && <Shortcut keys={action.shortcut} />}
            </span>
          </TooltipContent>
        </Tooltip>
      ))}
    </span>
  );
}

/**
 * The page's actions as the first entries of a record's menu, with their letters at the end:
 * on a touch screen the only way to them, and the way to act on several chosen records.
 */
export function RowActionEntries({
  actions,
  targets,
}: {
  actions: readonly DatabaseRowAction[];
  targets: string[];
}) {
  return actions.map((action) => (
    <MenuItem
      key={action.id}
      icon={action.icon}
      shortcut={action.shortcut}
      onClick={() => action.onAction(targets)}
    >
      {action.label}
    </MenuItem>
  ));
}

/**
 * Runs the action whose letter (`shortcut`) was pressed on a row or a card of the view, on the
 * records `actionTargets` names. Only a press that reaches the view from one of its records
 * counts, never one in a field (a title being changed, the search) or in a menu, and it is
 * stopped there, so a key the page binds for the whole window does not answer as well.
 */
export function runRowShortcut(
  event: KeyboardEvent<HTMLElement>,
  state: Pick<DatabaseViewState, "items" | "selected" | "rowActions">,
  platform: Platform,
): void {
  if (event.defaultPrevented || event.nativeEvent.isComposing) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const record = target.closest<HTMLElement>("[data-selection-item]");
  if (!record || !event.currentTarget.contains(record)) return;
  const id = itemOfPlace(record.dataset.selectionItem ?? "");
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;
  const bindings = state
    .rowActions(item)
    .flatMap((action) =>
      action.shortcut === undefined ? [] : [{ keys: action.shortcut, action }],
    );
  if (bindings.length === 0) return;
  const pressed = pressedEntry(event.nativeEvent, bindings, platform);
  if (!pressed || shortcutRests(target, pressed.keys)) return;
  event.preventDefault();
  if (event.repeat) return;
  pressed.entry.action.onAction(actionTargets(id, state.selected));
}
