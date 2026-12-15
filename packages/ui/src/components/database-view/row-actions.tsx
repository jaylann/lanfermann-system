"use client";

import type { KeyboardEvent } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { MenuItem } from "@/components/menu/menu";
import { KeyTip } from "@/internal/key-tip";
import { type Platform, pressedEntry, shortcutRests } from "@/lib/shortcut";

import { type DatabaseViewState, itemOfPlace } from "./database-view-context";
import { rowQuickKeyShown } from "./parts";
import type { DatabaseItem, DatabaseRowAction } from "./types";

/**
 * The records an action on a record acts on: every chosen one in sight where the record is one
 * of several chosen, else the record alone. A chosen record the search or a filter hides is left
 * out: one key must not act on records nobody sees. A menu and a letter count the same way.
 */
export function actionTargets(
  id: string,
  selected: ReadonlySet<string>,
  visible: readonly { id: string }[],
): string[] {
  if (!selected.has(id) || selected.size < 2) return [id];
  const shown = new Set(visible.map((item) => item.id));
  return [...selected].filter((other) => shown.has(other));
}

/** The actions a row shows as keys: those not marked `quick: false`. */
export function quickActions(actions: readonly DatabaseRowAction[]): DatabaseRowAction[] {
  return actions.filter((action) => action.quick !== false);
}

/**
 * The page's quick actions on a row (`quickActions`), as quiet keys right before its ⋯ key. They
 * keep no column of their own: they lie over the end of what stands before ⋯, mostly a date,
 * which fades out under them (`row-keys.css`), as Gmail's keys lie over its dates. They come
 * with ⋯, under the pointer, while the row has the keyboard's focus and while one of its menus
 * is open, and only their paint changes: no cell moves. Hidden, they take no press, so what
 * they cover stays pressable. Each acts on its own row only. Out of the Tab order as „Öffnen“
 * is (Enter, the menu and the letters reach the same), and left out on a touch screen, where the
 * menu holds them.
 *
 * Put it in a positioned box with ⋯ at its end: the keys stand 2px before that box. The row's
 * body says how many there are (`--row-quick`), so its mask covers them.
 */
export function RowActionKeys({
  item,
  actions,
}: {
  item: DatabaseItem;
  actions: readonly DatabaseRowAction[];
}) {
  if (actions.length === 0) return null;
  return (
    // Never on a touch screen, so their targets cannot reach into each other (touch.css).
    <span
      data-slot="database-view-row-actions"
      className="absolute inset-y-0 end-full me-0.5 flex items-center gap-0.5 pointer-coarse:hidden"
    >
      {actions.map((action) => (
        <KeyTip
          key={action.id}
          label={action.label}
          shortcut={action.shortcut}
          trigger={
            <Button
              variant="quiet"
              size="sm"
              iconOnly
              aria-label={action.label}
              // As „Öffnen“: a Tab stop that shows only while its row has the focus would vanish
              // as Tab reached it.
              tabIndex={-1}
              data-slot="database-view-row-action"
              onClick={() => action.onAction([item.id])}
              className={rowQuickKeyShown}
            >
              <Icon icon={action.icon} size={16} />
            </Button>
          }
        />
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
  state: Pick<DatabaseViewState, "items" | "visible" | "selected" | "rowActions">,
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
  // The view is the part that listens: in a drawer or a dialog of its own its letters answer,
  // while a menu opened over it still holds them back.
  if (!pressed || shortcutRests(target, pressed.keys, { owner: event.currentTarget })) return;
  event.preventDefault();
  if (event.repeat) return;
  pressed.entry.action.onAction(actionTargets(id, state.selected, state.visible));
}
