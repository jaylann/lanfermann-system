"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";

import { useGround, useGroundMode } from "@/components/ground/ground";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { Shortcut } from "@/components/shortcut/shortcut";
import { drawn } from "@/internal/drawn";
import { ChevronRightGlyph } from "@/internal/glyphs";
import { ListMark, listTint } from "@/internal/list-mark";
import {
  listGroupLabel,
  listItem,
  listItemDetail,
  listItemIcon,
  listSeparator,
  listSheet,
  popupMotion,
} from "@/internal/popup";
import { mergeClassName } from "@/lib/cn";

/** A list of actions or places behind one trigger. */
export const Menu = MenuPrimitive.Root;

export function MenuTrigger(props: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="menu-trigger" {...props} />;
}

export type MenuContentProps = MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    "side" | "align" | "sideOffset" | "alignOffset" | "collisionAvoidance" | "anchor"
  >;

/**
 * The sheet. It floats on the long shadow and grows out of its trigger; inside, panel rules apply
 * (lines between groups, no boxes). Items take the concentric radius of the sheet.
 *
 * Where its side has no room it goes to the opposite one and no further: under or over a
 * trigger, it never comes to stand beside it (Base UI's rule for a dropdown). A menu that opens
 * beside its trigger can have no room on either side in a narrow window, and would leave it:
 * `collisionAvoidance={{ fallbackAxisSide: "end" }}` lets it go under the trigger there.
 */
export function MenuContent({
  className,
  side = "bottom",
  align = "start",
  sideOffset = 6,
  alignOffset,
  collisionAvoidance,
  anchor,
  ...props
}: MenuContentProps) {
  const ground = useGround();
  const groundMode = useGroundMode();
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        data-slot="menu-positioner"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionAvoidance={collisionAvoidance}
        // Where the sheet should hang from something other than its trigger (a menu opened from
        // a part inside another control).
        anchor={anchor}
        className="z-50 outline-none"
      >
        <MenuPrimitive.Popup
          data-slot="menu-content"
          data-theme={ground}
          data-mode={groundMode}
          className={mergeClassName([listSheet, popupMotion, "min-w-48"], className)}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

/**
 * A 16px symbol before a row's words, muted, darkening with the row's highlight. Give every row
 * of a group one or none, so the words start on one line.
 */
type WithIcon = { icon?: IconSvgElement };

type WithTone = {
  /**
   * `danger` for a row that destroys something ("Veröffentlichung zurücknehmen …"; one that
   * removes something is a `remove` row, which brings the tone itself): its words and symbol
   * take the danger colour and its highlight the danger wash. Put it last, under a
   * `MenuSeparator`, and name what it does; the colour alone says nothing.
   */
  tone?: "neutral" | "danger";
};

type WithRemove = {
  /**
   * The row removes something ("Löschen", "In den Papierkorb", "Endgültig löschen"): it wears the
   * trash symbol and the danger tone, the same in every menu, in place of `icon` and `tone`,
   * which it outweighs. Put it last, in a group of its own, and name what it does.
   */
  remove?: boolean;
};

/**
 * The symbol and tone a row is drawn with: a remove row's trash symbol and danger tone, which
 * outweigh its own, or else its own. A list that builds every row the same way may then pass
 * `remove` for one of them and an `icon` for all.
 */
export function rowLook({
  icon,
  tone,
  remove,
}: WithIcon & WithTone & WithRemove): WithIcon & WithTone {
  return remove === true ? { icon: Delete02Icon, tone: "danger" } : { icon, tone };
}

// The danger row on top of `listItem`: the colour in every state but disabled, and the wash in
// place of the grey highlight. Forced colours keep the system's highlight of `listItem`: the
// row names it again here with the wash's own selector, which outweighs the one in `listItem`
// (the highlighted danger row stood in the canvas colour, marked by nothing).
// The usual highlight lies over the wash as a flat layer: on Indigo, where danger is white and
// its wash is close to the sheet, the row is then marked at least as clearly as any other.
const dangerRow = [
  "data-[tone=danger]:not-data-disabled:text-danger data-[tone=danger]:not-data-disabled:data-highlighted:bg-danger-soft",
  // A disabled danger row is grey like any other (Justin, 2026-11-28), also when it is reached.
  "data-[tone=danger]:not-data-disabled:data-highlighted:bg-linear-to-b data-[tone=danger]:not-data-disabled:data-highlighted:from-hover data-[tone=danger]:not-data-disabled:data-highlighted:to-hover",
  "forced-colors:data-[tone=danger]:not-data-disabled:data-highlighted:bg-[color:Highlight] forced-colors:data-[tone=danger]:not-data-disabled:data-highlighted:bg-none forced-colors:data-[tone=danger]:not-data-disabled:data-highlighted:text-[color:HighlightText]",
].join(" ");

type WithShortcut = {
  /**
   * The keys that do the same from the page, written like the `keys` of a `Shortcut`
   * (`shift+n`, `mod+backspace`). They stand at the row's end in the reader's keyboard and are
   * left out on a touch screen. Only drawn: the page binds them itself, with `useShortcut` or
   * `useShortcuts`, so a row shows only keys that answer.
   */
  shortcut?: string;
};

// The keys at the row's end: muted caps that darken with the highlight as the symbol does, and
// lie flat and grey on a disabled row, as a disabled field's keys do. In a danger row they take
// the danger colour with its words and symbol, highlighted or not (Justin, 2026-12-15). A touch
// screen has no keys to press.
const rowShortcut = [
  "ml-auto pl-6 pointer-coarse:hidden group-data-highlighted:[&_kbd]:text-fg",
  "group-data-[tone=danger]:not-group-data-disabled:[&_kbd]:text-danger",
  // In forced colours a highlighted row draws its own colours, and its words, the caps' too,
  // turn HighlightText: the caps' face steps aside, or they would stand blank on it.
  "forced-colors:group-data-highlighted:[&_kbd]:bg-transparent",
  "group-data-disabled:[&_kbd]:bg-transparent group-data-disabled:[&_kbd]:depth-flat group-data-disabled:[&_kbd]:text-on-disabled",
].join(" ");

function RowShortcut({ shortcut }: WithShortcut) {
  return shortcut === undefined ? null : <Shortcut keys={shortcut} className={rowShortcut} />;
}

function RowIcon({ icon }: WithIcon) {
  return icon ? (
    <Icon
      icon={icon}
      size={16}
      className={`${listItemIcon} group-data-[tone=danger]:not-group-data-disabled:text-danger`}
    />
  ) : null;
}

/**
 * An action. A row that does what keys on the page do shows them at its end (`shortcut`); a row
 * that removes something is a `remove` row.
 */
export function MenuItem({
  className,
  icon,
  tone,
  remove,
  shortcut,
  children,
  ...props
}: MenuPrimitive.Item.Props & WithIcon & WithTone & WithRemove & WithShortcut) {
  const look = rowLook({ icon, tone, remove });
  return (
    <MenuPrimitive.Item
      data-slot="menu-item"
      data-tone={look.tone === "danger" ? "danger" : undefined}
      className={mergeClassName(["group", listItem, dangerRow], className)}
      {...props}
    >
      <RowIcon icon={look.icon} />
      {children}
      <RowShortcut shortcut={shortcut} />
    </MenuPrimitive.Item>
  );
}

/** A place rather than an action: a real link, so it can be opened in a new tab. */
export function MenuLinkItem({
  className,
  icon,
  tone,
  shortcut,
  children,
  ...props
}: MenuPrimitive.LinkItem.Props & WithIcon & WithTone & WithShortcut) {
  return (
    <MenuPrimitive.LinkItem
      data-slot="menu-item"
      data-tone={tone === "danger" ? "danger" : undefined}
      className={mergeClassName(["group", listItem, dangerRow], className)}
      {...props}
    >
      <RowIcon icon={icon} />
      {children}
      <RowShortcut shortcut={shortcut} />
    </MenuPrimitive.LinkItem>
  );
}

/**
 * An option that is on or off. The menu stays open, so several can be set in one go. Its words
 * start at the row's edge like every other row's; when it is on, the tick stands at the right.
 */
export function MenuCheckboxItem({
  className,
  icon,
  children,
  ...props
}: MenuPrimitive.CheckboxItem.Props & WithIcon) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="menu-checkbox-item"
      className={mergeClassName(["group", listItem], className)}
      {...props}
    >
      <RowIcon icon={icon} />
      {children}
      <ListMark kind="multiple" className="ml-auto" />
    </MenuPrimitive.CheckboxItem>
  );
}

export const MenuRadioGroup = MenuPrimitive.RadioGroup;

type WithDetail = {
  /**
   * A second, quieter fact at the row's right end, muted with tabular digits, as a `SelectItem`'s
   * detail („neu“, „vor 2 Tagen“, „148“). The chosen row then stands on the tint in place of the
   * disc, which would be a third column after it.
   */
  detail?: ReactNode;
};

/**
 * One of several: the chosen one carries the disc at the right, or stands on the tint where the
 * row has a `detail`.
 */
export function MenuRadioItem({
  className,
  icon,
  detail,
  children,
  ...props
}: MenuPrimitive.RadioItem.Props & WithIcon & WithDetail) {
  const detailed = drawn(detail);
  return (
    <MenuPrimitive.RadioItem
      data-slot="menu-radio-item"
      className={mergeClassName(["group", listItem, detailed && listTint], className)}
      {...props}
    >
      <RowIcon icon={icon} />
      {children}
      {detailed ? (
        <span data-slot="menu-radio-item-detail" className={listItemDetail}>
          {detail}
        </span>
      ) : (
        <ListMark className="ml-auto" />
      )}
    </MenuPrimitive.RadioItem>
  );
}

export function MenuSeparator({ className, ...props }: MenuPrimitive.Separator.Props) {
  return (
    <MenuPrimitive.Separator
      data-slot="menu-separator"
      className={mergeClassName(listSeparator, className)}
      {...props}
    />
  );
}

export const MenuGroup = MenuPrimitive.Group;

export function MenuGroupLabel({ className, ...props }: MenuPrimitive.GroupLabel.Props) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="menu-group-label"
      className={mergeClassName(listGroupLabel, className)}
      {...props}
    />
  );
}

/** A menu inside a menu. One level is the limit: deeper and people lose their way. */
export const MenuSub = MenuPrimitive.SubmenuRoot;

export function MenuSubTrigger({
  className,
  icon,
  detail,
  children,
  ...props
}: MenuPrimitive.SubmenuTrigger.Props &
  WithIcon & {
    /** What the submenu is set to now ("Hell" beside "Erscheinungsbild"): muted, at the right. */
    detail?: ReactNode;
  }) {
  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="menu-sub-trigger"
      className={mergeClassName(["group", listItem, "data-popup-open:bg-hover"], className)}
      {...props}
    >
      <RowIcon icon={icon} />
      {children}
      {detail !== undefined && (
        <span
          data-slot="menu-sub-trigger-detail"
          className="ml-auto min-w-0 truncate ps-4 text-fg-muted group-data-disabled:text-on-disabled"
        >
          {detail}
        </span>
      )}
      <ChevronRightGlyph
        className={detail === undefined ? "ml-auto text-fg-muted" : "-ml-1 text-fg-muted"}
      />
    </MenuPrimitive.SubmenuTrigger>
  );
}

/** The submenu's sheet. It overlaps its parent by the sheet's padding, so the rows line up. */
export function MenuSubContent({
  className,
  side,
  align,
  sideOffset = -4,
  alignOffset = -4,
  ...props
}: MenuContentProps) {
  const ground = useGround();
  const groundMode = useGroundMode();
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        data-slot="menu-positioner"
        // Beside its row and level with it unless said otherwise (Base UI's own defaults).
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        className="z-50 outline-none"
      >
        <MenuPrimitive.Popup
          data-slot="menu-content"
          data-theme={ground}
          data-mode={groundMode}
          className={mergeClassName([listSheet, popupMotion, "min-w-40"], className)}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}
