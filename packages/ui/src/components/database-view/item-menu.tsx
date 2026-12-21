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
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@/components/menu/menu";
import { useLocale } from "@/locale/locale";

import { movesBetweenGroups, useDatabaseView } from "./database-view-context";
import { holdsSeveral, NO_VALUE, placeAt, valuesOf } from "./model";
import { OptionChip } from "./option-chip";
import { actionTargets, RowActionEntries } from "./row-actions";

/**
 * What a record's menu does: the ⋯ key's, the right click's and the long press's are one list.
 * A menu on a chosen record acts on everything chosen in sight (`useSelection` chooses a record alone
 * as its menu opens on it), so „Status“ and „Löschen“ apply to all of them, as in a file manager.
 */
export function useItemActions(id: string) {
  const state = useDatabaseView("ItemMenu");
  const { selected, items, visible, commit, sections, groupProperty, announce } = state;
  const { messages } = useLocale();
  const targets = actionTargets(id, selected, visible);
  return {
    targets,
    remove: () => {
      commit({ type: "delete", ids: targets });
      state.setSelected([...selected].filter((other) => !targets.includes(other)));
      announce(messages.databaseView.deleted(targets.length));
    },
    duplicate: () => {
      for (const target of targets) {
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
 * Whether what a page gave for a menu holds anything: not `null`, `false`, nor a fragment (or a
 * list) of only those, which would leave its line standing alone.
 */
export function holdsEntries(node: ReactNode): boolean {
  return Children.toArray(node).some((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? holdsEntries(child.props.children)
      : true,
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
  const ownAbove =
    (open !== null && single) || (single && can.rename) || groupChoices.length > 0 || can.duplicate;
  return (
    <>
      <RowActionEntries actions={pageActions} targets={actions.targets} />
      {pageEntries}
      {fromPage && ownAbove && <MenuSeparator />}
      {open && single && (
        <MenuItem icon={SidebarRight01Icon} onClick={() => open(id)}>
          {words.open}
        </MenuItem>
      )}
      {single && can.rename && (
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
      {can.duplicate && (
        <MenuItem icon={Copy01Icon} onClick={actions.duplicate}>
          {words.duplicate}
        </MenuItem>
      )}
      {children}
      {can.delete && (
        <>
          {(fromPage || ownAbove || holdsEntries(children)) && <MenuSeparator />}
          <MenuItem remove onClick={actions.remove}>
            {words.delete}
          </MenuItem>
        </>
      )}
    </>
  );
}
