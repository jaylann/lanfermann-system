"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import { type ComponentProps, createContext, type ReactNode, useContext } from "react";

import { useGround, useGroundMode } from "@/components/ground/ground";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { Shortcut } from "@/components/shortcut/shortcut";
import { useClosingPopup } from "@/internal/closing-popup";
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
  listSheetFits,
  popupMotion,
} from "@/internal/popup";
import { cn, mergeClassName } from "@/lib/cn";

/** A list of actions or places behind one trigger. */
export const Menu = MenuPrimitive.Root;

export function MenuTrigger(props: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="menu-trigger" {...props} />;
}

export type MenuContentProps = MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    | "side"
    | "align"
    | "sideOffset"
    | "alignOffset"
    | "collisionAvoidance"
    | "collisionPadding"
    | "anchor"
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
  collisionPadding,
  anchor,
  ...props
}: MenuContentProps) {
  const ground = useGround();
  const groundMode = useGroundMode();
  const popupRef = useClosingPopup(props.ref, props.finalFocus);
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        data-slot="menu-positioner"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionAvoidance={collisionAvoidance}
        collisionPadding={collisionPadding}
        // Where the sheet should hang from something other than its trigger (a menu opened from
        // a part inside another control).
        anchor={anchor}
        className="z-50 outline-none"
      >
        <MenuPrimitive.Popup
          data-slot="menu-content"
          data-theme={ground}
          data-mode={groundMode}
          className={mergeClassName([listSheet, listSheetFits, popupMotion, "min-w-48"], className)}
          {...props}
          ref={popupRef}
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
// A disabled danger row is grey like any other (Justin, 2026-11-28), also when it is reached.
const dangerWords = "data-[tone=danger]:not-data-disabled:text-danger";
const dangerRow = [
  dangerWords,
  "data-[tone=danger]:not-data-disabled:data-highlighted:bg-danger-soft",
  "data-[tone=danger]:not-data-disabled:data-highlighted:bg-linear-to-b data-[tone=danger]:not-data-disabled:data-highlighted:from-hover data-[tone=danger]:not-data-disabled:data-highlighted:to-hover",
  "forced-colors:data-[tone=danger]:not-data-disabled:data-highlighted:bg-[color:Highlight] forced-colors:data-[tone=danger]:not-data-disabled:data-highlighted:bg-none forced-colors:data-[tone=danger]:not-data-disabled:data-highlighted:text-[color:HighlightText]",
].join(" ");

/** Whether a row's item stands in a `MenuRow`, which then draws the highlight in its place. */
const RowContext = createContext(false);

// An item in a `MenuRow`: it takes the room the keys leave and gives its highlight's ground up
// to the row, which wears it whole. A danger item keeps its colour there; the wash is the
// row's plain one.
const rowLabel = "min-w-0 flex-1 data-highlighted:bg-transparent";

/** The classes of a row that acts (`MenuItem`, `MenuLinkItem`), alone or in a `MenuRow`. */
function actionRow(inRow: boolean): string {
  return cn("group", listItem, inRow ? [dangerWords, rowLabel] : dangerRow);
}

// The place one is in, in a menu of places: it stands on the tint, a weight up and with its
// symbol in the text colour, as the current entry of a `Sidebar` and a `SideNav` does. Reached,
// its tint deepens as a chosen row's does (`listTint`), so the row still says both. Forced colours
// drop the tint: the row is outlined there, and inside the system's highlight while it is reached.
const currentPlace = [
  "bg-tint font-medium data-highlighted:bg-[color-mix(in_srgb,var(--lf-tint),var(--lf-text)_5%)]",
  "forced-colors:data-current:[outline:1px_solid_CanvasText] forced-colors:data-current:-outline-offset-1",
  "forced-colors:data-current:data-highlighted:[outline:1px_solid_HighlightText] forced-colors:data-current:data-highlighted:-outline-offset-3",
].join(" ");

// The same in a `MenuRow`, whose highlight is the row's and not the item's: so is the tint, for
// its whole width. The row cannot know what stands in it, so the item names it from inside.
const currentPlaceInRow = [
  "font-medium [[data-slot=menu-row]:has(>&)]:bg-tint",
  "[[data-slot=menu-row]:has(>&):has([data-highlighted])]:bg-[color-mix(in_srgb,var(--lf-tint),var(--lf-text)_5%)]",
  "forced-colors:[[data-slot=menu-row]:has(>&)]:[outline:1px_solid_CanvasText] forced-colors:[[data-slot=menu-row]:has(>&)]:-outline-offset-1",
  "forced-colors:[[data-slot=menu-row]:has(>&):has([data-highlighted])]:bg-[color:Highlight]",
  "forced-colors:[[data-slot=menu-row]:has(>&):has([data-highlighted])]:[outline:1px_solid_HighlightText] forced-colors:[[data-slot=menu-row]:has(>&):has([data-highlighted])]:-outline-offset-3",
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
  "group-data-disabled:[&_kbd]:bg-transparent group-data-disabled:[&_kbd]:depth-flat group-data-disabled:[&_kbd]:text-on-disabled",
].join(" ");

function RowShortcut({ shortcut, after = false }: WithShortcut & { after?: boolean }) {
  return shortcut === undefined ? null : (
    // After a detail, which has taken the free room of the row, the keys follow as closely as it
    // follows the words.
    <Shortcut keys={shortcut} className={cn(rowShortcut, after && "ml-0 pl-3")} />
  );
}

type WithRowDetail = {
  /**
   * A second, quieter fact at the row's right end, muted, as the other rows of a menu carry one
   * („Stand 14:20“ beside „Neu laden“, a count, a size). It is read with the row's words, so it
   * makes sense after them. It keeps to one line and to its width, and the words wrap beside it.
   * With a `shortcut` it stands before the keys, and at the end where a touch screen hides them.
   */
  detail?: ReactNode;
};

/**
 * The detail of a row that acts. It stays muted in a danger row, since it is a fact and not what the
 * row does. Muted reads below 4.5:1 on the wash of that row in its highlight and on the tint of the
 * current place, so there it takes the body's colour, as a chosen row's does.
 */
function RowDetail({ detail, current = false }: WithRowDetail & { current?: boolean }) {
  return drawn(detail) ? (
    <span
      data-slot="menu-item-detail"
      className={cn(
        listItemDetail,
        "group-data-disabled:text-on-disabled",
        "group-data-[tone=danger]:not-group-data-disabled:group-data-highlighted:text-fg-body",
        current && "text-fg-body",
      )}
    >
      {detail}
    </span>
  ) : null;
}

function RowIcon({ icon, current = false }: WithIcon & { current?: boolean }) {
  return icon ? (
    <Icon
      icon={icon}
      size={16}
      className={cn(
        `${listItemIcon} group-data-[tone=danger]:not-group-data-disabled:text-danger`,
        current && "text-fg",
      )}
    />
  ) : null;
}

/**
 * An action. A row that does what keys on the page do shows them at its end (`shortcut`), one that
 * has a fact to go with it shows that there (`detail`); a row that removes something is a `remove`
 * row.
 */
export function MenuItem({
  className,
  icon,
  tone,
  remove,
  detail,
  shortcut,
  children,
  ...props
}: MenuPrimitive.Item.Props & WithIcon & WithTone & WithRemove & WithRowDetail & WithShortcut) {
  const look = rowLook({ icon, tone, remove });
  const inRow = useContext(RowContext);
  return (
    <MenuPrimitive.Item
      data-slot="menu-item"
      data-tone={look.tone === "danger" ? "danger" : undefined}
      className={mergeClassName(actionRow(inRow), className)}
      {...props}
    >
      <RowIcon icon={look.icon} />
      {children}
      <RowDetail detail={detail} />
      <RowShortcut shortcut={shortcut} after={drawn(detail)} />
    </MenuPrimitive.Item>
  );
}

type WithCurrent = {
  /**
   * The place this row leads to is the one the reader is in, among the others of the menu: the
   * row stands on the tint and says `aria-current="page"`. Where a subpage of the place is read,
   * that one is the page: mark the row all the same and give it `aria-current="true"`.
   */
  current?: boolean;
};

/**
 * A place rather than an action: a real link, so it can be opened in a new tab. In a menu that
 * holds the places of an app, the one being read is `current`.
 */
export function MenuLinkItem({
  className,
  icon,
  tone,
  detail,
  shortcut,
  current = false,
  "aria-current": ariaCurrent = current ? "page" : undefined,
  children,
  ...props
}: MenuPrimitive.LinkItem.Props &
  WithIcon &
  WithTone &
  WithRowDetail &
  WithShortcut &
  WithCurrent) {
  const inRow = useContext(RowContext);
  return (
    <MenuPrimitive.LinkItem
      data-slot="menu-item"
      data-tone={tone === "danger" ? "danger" : undefined}
      aria-current={ariaCurrent}
      data-current={current ? "" : undefined}
      className={mergeClassName(
        cn(actionRow(inRow), current && (inRow ? currentPlaceInRow : currentPlace)),
        className,
      )}
      {...props}
    >
      <RowIcon icon={icon} current={current} />
      {children}
      <RowDetail detail={detail} current={current} />
      <RowShortcut shortcut={shortcut} after={drawn(detail)} />
    </MenuPrimitive.LinkItem>
  );
}

// The row's own face: the radius of a row, and the highlight once for its whole width, whichever
// of its items the pointer or the arrow keys are on. Its items stand edge to edge and fill its
// height, so the pointer is always on one of them and the row needs no hover of its own (which
// would light a second row while the keyboard is on another). Forced colours as `listItem`: the
// system's selection colours, taken by the row itself, and what stands in it follows its text.
// On a touch screen the keys' targets lie under the faces (`touch-row`) and end with the row, so
// none reaches into the row above or below.
const menuRow = [
  "group/row flex items-stretch rounded-[calc(var(--radius-xl)-4px)] text-fg",
  "has-data-highlighted:bg-hover",
  "forced-colors:has-data-highlighted:bg-[color:Highlight] forced-colors:has-data-highlighted:text-[color:HighlightText] forced-colors:has-data-highlighted:[forced-color-adjust:none] forced-colors:has-data-highlighted:**:text-inherit!",
  "touch-row pointer-coarse:overflow-clip",
].join(" ");

/**
 * A row with keys at its end: one `MenuItem` or `MenuLinkItem`, then a `MenuRowKey` for each
 * thing that can be done to it without opening it (a message with „Als gelesen markieren“ and
 * „Löschen“). The row wears one highlight for its whole width, whether the pointer or the arrow
 * keys are on its words or on one of its keys. Each of them is a menu item of its own: ArrowDown
 * walks from the words to the keys and on to the next row.
 *
 * For one or two keys that people use often. What is done rarely stays a row of its own, or
 * goes into a submenu.
 */
export function MenuRow({ className, ...props }: ComponentProps<"div">) {
  return (
    <RowContext value={true}>
      <div data-slot="menu-row" className={cn(menuRow, className)} {...props} />
    </RowContext>
  );
}

// The key takes the row's whole height and a row's height in width, so the row has no gap the
// pointer could fall into; what is drawn is the face inside it. Quiet until its row is
// highlighted, which a pointer anywhere on the row does; a touch screen has no pointer to bring
// it out, so it always shows there. The row's highlight stays the focus mark of the words, so
// the key draws no outline of its own (`outline-hidden`, as `listItem`); its face does.
const rowKey = [
  "group/key touch-target flex w-(--control-item) shrink-0 cursor-default items-center justify-center outline-hidden select-none forced-colors:outline-0",
  "opacity-0 group-has-data-highlighted/row:opacity-100 pointer-coarse:opacity-100 in-data-[pointer=coarse]:opacity-100",
].join(" ");

// The face: 24px in a row of 28, 2px inside it, so its radius is the row's less those 2px. Under
// the pointer or the arrow keys it is washed once more and its symbol darkens; from the keyboard
// it also wears the ring, inside its own edge so it stays in the row. A danger key takes the
// danger colour and wash when it is reached, as a danger row does. A disabled key is grey like
// a disabled row, also when it is reached: every reached state is written for a key that works.
const rowKeyFace = [
  "flex size-6 items-center justify-center rounded-[calc(var(--radius-xl)-6px)] text-fg-muted",
  "group-data-highlighted/key:not-group-data-disabled/key:bg-hover group-data-highlighted/key:not-group-data-disabled/key:text-fg",
  "group-focus-visible/key:outline-2 group-focus-visible/key:-outline-offset-2 group-focus-visible/key:outline-accent",
  "group-data-[tone=danger]/key:group-data-highlighted/key:not-group-data-disabled/key:bg-danger-soft group-data-[tone=danger]/key:group-data-highlighted/key:not-group-data-disabled/key:text-danger",
  "group-data-disabled/key:text-on-disabled",
  // In forced colours the row is one block of the system's selection colour, drawn by the row
  // itself, so an authored wash would show on it under text it was not made for: the washes
  // go, and the reached key is ringed in the text's colour, under the pointer as well (over the
  // accent ring of the keyboard's focus, which weighs the same).
  "forced-colors:bg-transparent!",
  "forced-colors:group-data-highlighted/key:[outline:2px_solid_HighlightText]! forced-colors:group-data-highlighted/key:-outline-offset-2",
].join(" ");

export type MenuRowKeyProps = Omit<MenuPrimitive.Item.Props, "children" | "label"> &
  WithTone & {
    /**
     * What the key does, as its accessible name and for typing to it: the key shows a symbol
     * only. Name the thing where rows repeat the key („Rechnung 2026-0418 löschen“).
     */
    label: string;
  } & (
    | {
        /** The key's 16px symbol. */
        icon: IconSvgElement;
        remove?: false;
      }
    | {
        /** In place of `icon`, which it outweighs. */
        icon?: IconSvgElement;
        /**
         * The key removes the row's thing: the trash symbol and the danger tone, as a `remove`
         * row wears them.
         */
        remove: true;
      }
  );

/**
 * A key at the end of a `MenuRow`: a symbol that does one thing to the row's subject. It is a
 * menu item, so the arrow keys reach it and Enter presses it, and it closes the menu like any
 * other; give it `closeOnClick={false}` where the row stays to be acted on again (read, unread).
 * It shows once its row is highlighted, and always on a touch screen.
 */
export function MenuRowKey({ className, label, icon, tone, remove, ...props }: MenuRowKeyProps) {
  const look = rowLook({ icon, tone, remove });
  return (
    <MenuPrimitive.Item
      data-slot="menu-row-key"
      data-tone={look.tone === "danger" ? "danger" : undefined}
      aria-label={label}
      label={label}
      className={mergeClassName(rowKey, className)}
      {...props}
    >
      <span data-slot="menu-row-key-face" className={rowKeyFace}>
        {look.icon ? <Icon icon={look.icon} size={16} /> : null}
      </span>
    </MenuPrimitive.Item>
  );
}

type WithDetail = {
  /**
   * A second, quieter fact at the row's right end, muted with tabular digits, as a `SelectItem`'s
   * detail („neu“, „vor 2 Tagen“, „148“). The chosen row then stands on the tint in place of the
   * mark, which would be a third column after it.
   */
  detail?: ReactNode;
};

/**
 * An option that is on or off. The menu stays open, so several can be set in one go. Its words
 * start at the row's edge like every other row's; when it is on, the tick stands at the right, or the
 * row stands on the tint where it has a `detail`.
 */
export function MenuCheckboxItem({
  className,
  icon,
  detail,
  children,
  ...props
}: MenuPrimitive.CheckboxItem.Props & WithIcon & WithDetail) {
  const detailed = drawn(detail);
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="menu-checkbox-item"
      className={mergeClassName(["group", listItem, detailed && listTint], className)}
      {...props}
    >
      <RowIcon icon={icon} />
      {children}
      {detailed ? (
        <span data-slot="menu-checkbox-item-detail" className={listItemDetail}>
          {detail}
        </span>
      ) : (
        <ListMark kind="multiple" className="ml-auto" />
      )}
    </MenuPrimitive.CheckboxItem>
  );
}

export const MenuRadioGroup = MenuPrimitive.RadioGroup;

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
  const popupRef = useClosingPopup(props.ref, props.finalFocus);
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
          className={mergeClassName([listSheet, listSheetFits, popupMotion, "min-w-40"], className)}
          {...props}
          ref={popupRef}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}
