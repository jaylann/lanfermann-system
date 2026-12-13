"use client";

import { Delete02Icon, MoveToIcon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";

import { ActionBar, ActionBarButton } from "@/components/action-bar/action-bar";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/components/menu/menu";
import { useLocale } from "@/locale/locale";

import { movesBetweenGroups, useDatabaseView } from "./database-view-context";
import { useItemActions } from "./item-menu";
import { holdsSeveral, valuesOf } from "./model";
import { OptionChip } from "./option-chip";

export type DatabaseViewSelectionBarProps = {
  /** More actions on what is chosen (`ActionBarButton`s), between the view's own and „Löschen“. */
  children?: ReactNode;
  /** Where the bar stands (`ActionBar`): `sticky` at the foot of the view by default. */
  position?: "fixed" | "sticky" | "absolute";
  /** What it is cut from (`ActionBar`). */
  ground?: "ink" | "paper";
};

/**
 * What can be done with the chosen records: it rises at the foot with the first one, counts
 * them, and offers to move them to another group, to give them to someone, and to delete them.
 * Put it last inside the `DatabaseView`.
 */
export function DatabaseViewSelectionBar({
  children,
  position = "sticky",
  ground,
}: DatabaseViewSelectionBarProps) {
  const { selected, setSelected, groupProperty, properties, items, commit, look, can } =
    useDatabaseView("DatabaseViewSelectionBar");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const ids = [...selected];
  const actions = useItemActions(ids[0] ?? "");
  const person = properties.find((property) => property.type === "person" && !property.readOnly);
  const movable =
    groupProperty &&
    movesBetweenGroups(groupProperty) &&
    !holdsSeveral(groupProperty) &&
    "options" in groupProperty;
  return (
    <ActionBar
      open={ids.length > 0}
      count={ids.length}
      onClear={() => setSelected([])}
      position={position}
      ground={ground}
    >
      {movable && (
        <Menu>
          <MenuTrigger render={<ActionBarButton icon={MoveToIcon} label={words.moveTo} />} />
          <MenuContent side="top">
            <MenuRadioGroup value="" onValueChange={(value: string) => actions.moveTo(value)}>
              {groupProperty.options.map((option) => (
                <MenuRadioItem key={option.id} value={option.id} closeOnClick>
                  <OptionChip option={option} look={look.chips} />
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      )}
      {person?.type === "person" && (
        <Menu>
          <MenuTrigger render={<ActionBarButton icon={UserAdd01Icon} label={words.assign} />} />
          <MenuContent side="top">
            {person.people.map((someone) => {
              const holding = ids.filter((id) =>
                valuesOf(items.find((item) => item.id === id)?.values[person.id]).includes(
                  someone.id,
                ),
              );
              return (
                <MenuCheckboxItem
                  key={someone.id}
                  checked={holding.length === ids.length && ids.length > 0}
                  onCheckedChange={(checked) => {
                    for (const id of ids) {
                      const now = valuesOf(items.find((item) => item.id === id)?.values[person.id]);
                      const next = checked
                        ? person.multiple
                          ? [...now.filter((other) => other !== someone.id), someone.id]
                          : someone.id
                        : person.multiple
                          ? now.filter((other) => other !== someone.id)
                          : null;
                      commit({
                        type: "update",
                        ids: [id],
                        patch: { values: { [person.id]: next } },
                      });
                    }
                  }}
                >
                  {someone.name}
                </MenuCheckboxItem>
              );
            })}
          </MenuContent>
        </Menu>
      )}
      {children}
      {can.delete && (
        <ActionBarButton icon={Delete02Icon} label={words.delete} onClick={actions.remove} />
      )}
    </ActionBar>
  );
}
