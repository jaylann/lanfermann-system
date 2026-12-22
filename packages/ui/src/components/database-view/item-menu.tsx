"use client";

import {
  Copy01Icon,
  MoveToIcon,
  PencilEdit02Icon,
  SidebarRight01Icon,
} from "@hugeicons/core-free-icons";
import { Children, Fragment, isValidElement, type ReactNode } from "react";

import {
  MenuCheckboxItem,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@/components/menu/menu";
import { plainPress } from "@/internal/link-click";
import { useLocale } from "@/locale/locale";

import { may, takenBy } from "./abilities";
import { movesBetweenGroups, useDatabaseView } from "./database-view-context";
import { holdsSeveral, NO_VALUE, placeAt, valuesOf } from "./model";
import { OptionChip } from "./option-chip";
import { actionTargets, RowActionEntries } from "./row-actions";

/**
 * What a record's menu does: the ⋯ key's, the right click's and the long press's are one list.
 * A menu on a chosen record acts on everything chosen in sight (`useSelection` chooses a record alone
 * as its menu opens on it), so „Status“ and „Löschen“ apply to all of them, as in a file manager.
 * Where the page tests a record before it is deleted or duplicated (`can`), only the targets it
 * takes are acted on (`deletable`, `duplicable`); the others stay, and stay chosen.
 */
export function useItemActions(id: string) {
  const state = useDatabaseView("ItemMenu");
  const { selected, items, visible, commit, sections, groupProperty, announce, can } = state;
  const { messages } = useLocale();
  const words = messages.databaseView;
  const targets = actionTargets(id, selected, visible);
  const deletable = takenBy(can, "delete", targets, items);
  const duplicable = takenBy(can, "duplicate", targets, items);
  return {
    targets,
    deletable,
    duplicable,
    remove: () => {
      if (deletable.length === 0) return;
      commit({ type: "delete", ids: deletable });
      state.setSelected([...selected].filter((other) => !deletable.includes(other)));
      const kept = targets.length - deletable.length;
      announce(
        kept > 0
          ? `${words.deleted(deletable.length)} ${words.notDeleted(kept)}`
          : words.deleted(deletable.length),
      );
    },
    duplicate: () => {
      for (const target of duplicable) {
        const item = items.find((entry) => entry.id === target);
        if (!item) continue;
        const section = sections.find((entry) => entry.items.some((other) => other.id === target));
        const ids = section?.items.map((other) => other.id) ?? [];
        // The copy takes every value of the original and stands right after it.
        state.create(item.title, null, ids, ids.indexOf(target) + 1, item.values, item.titleLang);
      }
    },
    /** Puts the records into another group at its top (a board's column), or takes them out. */
    moveTo: (value: string | null) => {
      if (!groupProperty) return;
      const section = sections.find((entry) => entry.key === (value ?? NO_VALUE));
      const ids = (section?.items ?? [])
        .map((item) => item.id)
        .filter((other) => !targets.includes(other));
      commit({
        type: "move",
        ids: targets,
        group: { property: groupProperty.id, value },
        place: placeAt(ids, 0),
        via: "menu",
      });
    },
  };
}

/**
 * Whether what a page gave for a menu or a note holds anything: not `null`, `false`, an empty
 * string, nor a fragment (or a list) of only those, which would leave its line standing alone.
 */
export function holdsEntries(node: ReactNode): boolean {
  return Children.toArray(node).some((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? holdsEntries(child.props.children)
      : child !== "",
  );
}

export type ItemMenuEntriesProps = {
  /** The record the menu is about. */
  id: string;
  /** Begins changing the record's title in place. */
  onRename: () => void;
  /** Entries of the layout's own, after the view's and before „Löschen“: a calendar's move. */
  children?: ReactNode;
};

/**
 * The rows of a record's menu: first the page's (its row actions, then `itemMenu`), then the
 * view's own: open, rename, its group, duplicate, delete.
 */
export function ItemMenuEntries({ id, onRename, children }: ItemMenuEntriesProps) {
  const { open, groupProperty, items, look, commit, can, rowActions, itemMenu } =
    useDatabaseView("ItemMenu");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const actions = useItemActions(id);
  const single = actions.targets.length === 1;
  const item = items.find((entry) => entry.id === id);
  const groupChoices = !movesBetweenGroups(groupProperty)
    ? []
    : groupProperty && "options" in groupProperty
      ? groupProperty.options.map((option) => ({
          id: option.id,
          label: <OptionChip option={option} look={look.chips} />,
        }))
      : groupProperty?.type === "person"
        ? groupProperty.people.map((person) => ({ id: person.id, label: person.name }))
        : [];
  const held = item && groupProperty ? valuesOf(item.values[groupProperty.id]) : [];
  const pageActions = item ? rowActions(item) : [];
  const pageEntries = itemMenu?.(actions.targets);
  const fromPage = pageActions.length > 0 || holdsEntries(pageEntries);
  const renames = single && may(can, "rename", item);
  const duplicates = actions.duplicable.length > 0;
  const deletes = actions.deletable.length > 0;
  // Of several chosen, where only some take it: how many of how many.
  const some = (count: number, all: string, part: (count: number, of: number) => string) =>
    count === actions.targets.length ? all : part(count, actions.targets.length);
  const href = single ? item?.href : undefined;
  const ownAbove =
    (open !== null && single) ||
    href !== undefined ||
    renames ||
    groupChoices.length > 0 ||
    duplicates;
  return (
    <>
      <RowActionEntries actions={pageActions} targets={actions.targets} />
      {pageEntries}
      {fromPage && ownAbove && <MenuSeparator />}
      {href !== undefined && (
        // A link, for a new tab; a plain press opens the record as the page does.
        <MenuLinkItem
          icon={SidebarRight01Icon}
          href={href}
          closeOnClick
          onClick={(event) => {
            if (!open || !plainPress(event)) return;
            event.preventDefault();
            open(id);
          }}
        >
          {words.open}
        </MenuLinkItem>
      )}
      {open && single && href === undefined && (
        <MenuItem icon={SidebarRight01Icon} onClick={() => open(id)}>
          {words.open}
        </MenuItem>
      )}
      {renames && (
        <MenuItem icon={PencilEdit02Icon} onClick={onRename}>
          {words.rename}
        </MenuItem>
      )}
      {groupProperty && groupChoices.length > 0 && (
        <MenuSub>
          <MenuSubTrigger icon={MoveToIcon}>
            {holdsSeveral(groupProperty) ? groupProperty.label : words.moveTo}
          </MenuSubTrigger>
          <MenuSubContent>
            {holdsSeveral(groupProperty) ? (
              groupChoices.map((choice) => (
                <MenuCheckboxItem
                  key={choice.id}
                  checked={single && held.includes(choice.id)}
                  onCheckedChange={(checked) => {
                    for (const target of actions.targets) {
                      const now = valuesOf(
                        items.find((entry) => entry.id === target)?.values[groupProperty.id],
                      );
                      const next = checked
                        ? [...now.filter((other) => other !== choice.id), choice.id]
                        : now.filter((other) => other !== choice.id);
                      commit({
                        type: "update",
                        ids: [target],
                        patch: { values: { [groupProperty.id]: next } },
                      });
                    }
                  }}
                >
                  {choice.label}
                </MenuCheckboxItem>
              ))
            ) : (
              <MenuRadioGroup
                value={single ? (held[0] ?? NO_VALUE) : ""}
                onValueChange={(value: string) => actions.moveTo(value === NO_VALUE ? null : value)}
              >
                {groupChoices.map((choice) => (
                  <MenuRadioItem key={choice.id} value={choice.id} closeOnClick>
                    {choice.label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            )}
          </MenuSubContent>
        </MenuSub>
      )}
      {duplicates && (
        <MenuItem icon={Copy01Icon} onClick={actions.duplicate}>
          {some(actions.duplicable.length, words.duplicate, words.duplicateSome)}
        </MenuItem>
      )}
      {children}
      {deletes && (
        <>
          {(fromPage || ownAbove || holdsEntries(children)) && <MenuSeparator />}
          <MenuItem remove onClick={actions.remove}>
            {some(actions.deletable.length, words.delete, words.deleteSome)}
          </MenuItem>
        </>
      )}
    </>
  );
}
