"use client";

import { Fragment, type ReactNode, type SyntheticEvent } from "react";

import type { IconSvgElement } from "@/components/icon/icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/tooltip/tooltip";

import { MenuItem, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger } from "./menu";

/** What every entry of a `MenuEntries` list has, whatever its kind. */
interface MenuEntryBase<Id extends string> {
  /** What `onSelect` hears when the row is chosen. Unique in its list. */
  id: Id;
  /**
   * The row's words: what it does, as a verb ("Umbenennen", "In den Papierkorb"), or for a
   * submenu what it sets ("Projekt"). Sentence case; an ellipsis where the row asks for more
   * before it acts ("Verschieben nach …").
   */
  label: string;
  /** A 16px symbol before the words. Give every entry of a group one or none. */
  icon?: IconSvgElement;
  /**
   * Entries of one group stand together. A rule is drawn wherever the group changes from one
   * entry to the next; entries that all leave it out make one group.
   */
  group?: string | number;
  /**
   * Only on a touch screen, which has no Cmd and Shift click: "Auswählen", to choose several.
   * Where a pointer hides such rows, a rule beside them goes too, so none stands first, last or
   * twice.
   */
  touchOnly?: boolean;
  /**
   * Cannot be chosen now, and nobody will wonder why (a folder above the top folder). Where
   * they would, say it with `refused` instead.
   */
  disabled?: boolean;
  /**
   * Cannot be chosen now, and why, in one sentence under the words (or in a tooltip, with
   * `reasons="tooltip"` on the list): what to do first ("Nimm zuerst die Veröffentlichung
   * zurück."), not that it fails. The row is disabled, the arrow keys still reach it, and it is
   * read as it stands: its words, then the reason.
   */
  refused?: string;
}

/** A row that acts: chosen, it closes the menu and calls `onSelect` with its `id`. */
export interface MenuItemEntry<Id extends string = string> extends MenuEntryBase<Id> {
  kind?: "item";
  /**
   * The keys that do the same from the page, written like the `keys` of a `Shortcut`
   * (`mod+c`), at the row's end. Only drawn: the page binds them itself.
   */
  shortcut?: string;
  /**
   * `danger` for the row that destroys something ("Veröffentlichung zurücknehmen …"); one that
   * removes something is a `remove` row. Put it last, in a group of its own, and name what it
   * does; the colour alone says nothing.
   */
  tone?: "neutral" | "danger";
  /**
   * The row removes something ("Löschen", "In den Papierkorb"): the trash symbol and the danger
   * tone, in place of `icon` and `tone`, as `MenuItem`'s `remove` draws it. A list that gives
   * every entry its `icon` passes `remove: id === "delete"`. Put it last, in a group of its own.
   */
  remove?: boolean;
}

/**
 * A row that opens a menu of its own, beside it: a setting with a few answers ("Projekt",
 * "Sortieren nach"). It never calls `onSelect`; its rows answer for themselves.
 */
export interface MenuSubmenuEntry<Id extends string = string> extends MenuEntryBase<Id> {
  kind: "submenu";
  /**
   * What it is set to now ("Vertrieb" beside "Projekt"), muted at the row's end, so the answer
   * is read without opening it. Leave it out where there is none to show (several things that
   * differ).
   */
  value?: string;
  /**
   * The submenu's rows: `MenuItem`s, or a `MenuRadioGroup` of `MenuRadioItem`s for one answer
   * out of several. Called while the submenu is open, so keep the state its rows set above
   * `MenuEntries`, the same state that feeds `value`: what lives inside the submenu is gone
   * when it closes.
   */
  render: () => ReactNode;
}

/** One row of a menu as `MenuEntries` draws it. */
export type MenuEntry<Id extends string = string> = MenuItemEntry<Id> | MenuSubmenuEntry<Id>;

export interface MenuEntriesProps<Id extends string = string> {
  /**
   * The rows, in order. Build one list per thing and hand it to both of its menus, the `⋯` key's
   * `Menu` and its `ContextMenu`, so the two always offer the same.
   */
  entries: readonly MenuEntry<Id>[];
  /**
   * Hears the `id` of the row chosen, by a click, a tap, Enter or Space. A disabled or refused
   * row and a submenu's row never call it.
   */
  onSelect: (id: Id) => void;
  /**
   * Where a refused row says why. `under` (the default): under its words in `text-sm`, muted,
   * widening the sheet up to 16rem and wrapping after that. `tooltip`: in a tooltip beside the
   * row while the pointer or the keyboard is on it, so the row keeps the height of the others.
   * A touch screen never shows a tooltip, so keep `under` for a menu that is used on phones.
   * Assistive tech hears the same in both: the row's words, then the reason.
   */
  reasons?: "under" | "tooltip";
}

/**
 * Where `MenuEntries` draws a rule before an entry: `none`, `all` (on every screen), or `touch`
 * (only on a touch screen, because with a pointer the rows on one side of it are all hidden).
 */
export type MenuEntryRule = "none" | "all" | "touch";

/** Whether a mouse or a trackpad shows the row. */
const forPointer = (entry: Pick<MenuEntryBase<string>, "touchOnly">) => entry.touchOnly !== true;

/**
 * The rule before each entry of `entries`: one wherever the group changes from one entry to the
 * next. On a screen with a pointer the touch-only rows are hidden, so a rule there is drawn only
 * with a visible row both before it and in the group it opens; otherwise it would stand first,
 * last or doubled.
 */
export function menuEntryRules(
  entries: readonly Pick<MenuEntryBase<string>, "group" | "touchOnly">[],
): MenuEntryRule[] {
  return entries.map((entry, index) => {
    const before = entries[index - 1];
    if (before === undefined || before.group === entry.group) return "none";
    const rest = entries.slice(index);
    const end = rest.findIndex((next) => next.group !== entry.group);
    const group = end === -1 ? rest : rest.slice(0, end);
    return entries.slice(0, index).some(forPointer) && group.some(forPointer) ? "all" : "touch";
  });
}

// What a touch-only row and its rules carry: gone where a mouse or a trackpad points.
const touchOnlyClass = "pointer-fine:hidden";

/**
 * The rows of a menu from a list of entries, in order, with a rule between groups: a row ends
 * with its keys, a destructive one takes the danger tone, one that removes something the trash
 * symbol as well, a refused one says why under its words (or in a tooltip, `reasons`), and a
 * submenu shows its current answer. Inside a `MenuContent` or a `ContextMenuContent`, alone or
 * after rows of their own. `onSelect` hears the row chosen.
 *
 * When the sheet opens inside something that answers a click (a table row, a tile), spread
 * `menuSheetProps` on it.
 */
export function MenuEntries<Id extends string>({
  entries,
  onSelect,
  reasons = "under",
}: MenuEntriesProps<Id>) {
  const rules = menuEntryRules(entries);
  return (
    <>
      {entries.map((entry, index) => {
        const rule = rules[index] ?? "none";
        return (
          <Fragment key={entry.id}>
            {rule !== "none" && (
              <MenuSeparator className={rule === "touch" ? touchOnlyClass : undefined} />
            )}
            <EntryRow entry={entry} onSelect={onSelect} reasons={reasons} />
          </Fragment>
        );
      })}
    </>
  );
}

function EntryRow<Id extends string>({
  entry,
  onSelect,
  reasons,
}: {
  entry: MenuEntry<Id>;
  onSelect: (id: Id) => void;
  reasons: "under" | "tooltip";
}) {
  // An empty reason (a missing translation) still refuses: only the line under the words is
  // left out.
  const refused = entry.refused !== undefined;
  const reason = entry.refused === "" ? undefined : entry.refused;
  // A refused row is named by its words and its reason, both as they stand in it, so what is
  // heard is what is seen; typeahead goes by the words alone (`label`).
  const shared = {
    icon: entry.icon,
    label: entry.label,
    disabled: entry.disabled === true || refused,
    className: entry.touchOnly === true ? touchOnlyClass : undefined,
  };
  const tip = reason !== undefined && reasons === "tooltip";
  const words =
    reason === undefined ? (
      entry.label
    ) : tip ? (
      // The reason stays in the row for assistive tech, which a tooltip never reaches; the
      // tooltip only shows it.
      <span data-slot="menu-entries-label" className="min-w-0">
        {entry.label}
        <span data-slot="menu-entries-reason" className="sr-only">
          {` ${reason}`}
        </span>
      </span>
    ) : (
      <span data-slot="menu-entries-label" className="flex min-w-0 flex-col">
        <span>{entry.label}</span>
        <span
          data-slot="menu-entries-reason"
          className="max-w-64 text-sm text-pretty text-fg-muted"
        >
          {reason}
        </span>
      </span>
    );

  // An open tooltip marks its trigger `data-popup-open`, which on a submenu's row reads as its
  // submenu being open (`data-popup-open:bg-hover`). The row's own `undefined` wins over the
  // trigger's when the two are merged, so the row never says it.
  const quiet = tip ? { "data-popup-open": undefined } : {};
  const row =
    entry.kind === "submenu" ? (
      <MenuSubTrigger {...shared} {...quiet} detail={entry.value}>
        {words}
      </MenuSubTrigger>
    ) : (
      <MenuItem
        {...shared}
        {...quiet}
        tone={entry.tone}
        remove={entry.remove}
        shortcut={entry.shortcut === "" ? undefined : entry.shortcut}
        onClick={shared.disabled ? undefined : () => onSelect(entry.id)}
      >
        {words}
      </MenuItem>
    );
  // The row itself is the tooltip's trigger: a disabled menu row still takes the pointer and,
  // reached by the arrow keys, the focus, which open it. Beside the row, so it covers none of
  // the rows above or below.
  const shown = tip ? (
    <Tooltip>
      {/* The row keeps its own slot: the trigger's would take its place. */}
      <TooltipTrigger
        render={row}
        data-slot={entry.kind === "submenu" ? "menu-sub-trigger" : "menu-item"}
      />
      <TooltipContent side="right" data-slot="menu-entries-reason-tip" className="text-pretty">
        {reason}
      </TooltipContent>
    </Tooltip>
  ) : (
    row
  );

  if (entry.kind === "submenu") {
    return (
      <MenuSub>
        {shown}
        <MenuSubContent>
          <SubmenuRows render={entry.render} />
        </MenuSubContent>
      </MenuSub>
    );
  }
  return shown;
}

/** The submenu's rows, built only while it is open (its sheet mounts then). */
function SubmenuRows({ render }: { render: () => ReactNode }) {
  return render();
}

function keepInSheet(event: SyntheticEvent): void {
  event.stopPropagation();
}

/**
 * Spread on the sheet of a menu that opens inside something that answers a click
 * (`<MenuContent {...menuSheetProps}>`, likewise `ContextMenuContent`): a table row that opens
 * on a click, a tile that is chosen by one and opened by a double click. React hands an event
 * from a portal on to the parts the portal stands in, not to the page around the sheet, so a
 * click on one of its rows would also choose or open the row behind it, and a right click in
 * it would open that row's own menu. These handlers keep clicks, double clicks, right clicks
 * and keys in the sheet, so Enter on a row does not also open the row behind it (the menu's
 * own Escape still closes it).
 */
export const menuSheetProps: {
  onClick: (event: SyntheticEvent) => void;
  onDoubleClick: (event: SyntheticEvent) => void;
  onContextMenu: (event: SyntheticEvent) => void;
  onKeyDown: (event: SyntheticEvent) => void;
} = {
  onClick: keepInSheet,
  onDoubleClick: keepInSheet,
  onContextMenu: keepInSheet,
  onKeyDown: keepInSheet,
};
