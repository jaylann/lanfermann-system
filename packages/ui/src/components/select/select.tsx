"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { cva, type VariantProps } from "class-variance-authority";
import { createContext, Fragment, type ReactNode, useContext, useMemo } from "react";

import { useButtonGroup } from "@/components/button-group/button-group-context";
import {
  buttonGroupKeyDisabledLook,
  buttonGroupKeyVariants,
} from "@/components/button-group/button-group-variants";
import { useGround, useGroundMode } from "@/components/ground/ground";
import type { IconSvgElement } from "@/components/icon/icon";
import { useClosingPopup } from "@/internal/closing-popup";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { ListMark, listTint } from "@/internal/list-mark";
import { pictureColumn, Pictures } from "@/internal/list-pictures";
import {
  listGroupLabel,
  listItem,
  listItemDetail,
  listSeparator,
  listSheet,
  popupMotion,
  sheetFades,
  sheetRoom,
  sheetScrolls,
} from "@/internal/popup";
import { SheetGround } from "@/internal/sheet-ground";
import { cn, mergeClassName } from "@/lib/cn";

import {
  searchSheet,
  SelectSearchRoot,
  SelectSearchSheet,
  useIsSearched,
  useSearchPlacement,
  useTriggerKeys,
} from "./select-search";

/** One entry of a select's `items`. */
export type SelectOption<Value = string> = {
  value: Value;
  label: ReactNode;
  /**
   * Stands before the label, in the list and in the trigger. Give every option one or none: a
   * list where only some rows have an icon reads as broken.
   */
  icon?: IconSvgElement;
  /**
   * Or a picture of its own in place of the icon: a company's logo in its own colours, a site's
   * icon. Each picture is centred in a square of the icon's size (16px, 14px in a small trigger),
   * so draw it at 14px or 16px; several stand side by side as an array
   * (`[<Google />, <Bing />]` for „Alle“). The pictures
   * stand in a column as wide as the most any option carries, so every label starts in one
   * line, also in the trigger. They are decoration: the label names the option. With both
   * given, the mark is drawn. Where logos and symbols should stand on one plate, make every
   * mark an `IconTile size="xs"` and give the `Select` `marks="tile"`.
   */
  mark?: ReactNode;
  /**
   * A second, quieter piece of information, set at the right edge in the muted text colour: a
   * price, a unit, a code ("89 € / Monat", "EUR"). It shows in the list and in the trigger; with
   * `details="list"` on the `Select` in the list only, as a `SectionOption`'s does.
   */
  detail?: ReactNode;
  /** It shows, but cannot be chosen. */
  disabled?: boolean;
};

/** A labelled group of options, as Base UI's `items` accepts it. */
export type SelectOptionGroup<Value = string> = {
  /**
   * The group's label. Left empty (`""` or `null`), its options stand without one: options that
   * stand on their own before the labelled groups („Alle Ereignisse“ above the kinds).
   */
  value: ReactNode;
  items: ReadonlyArray<SelectOption<Value>>;
};

type Options = ReadonlyArray<SelectOption<unknown>>;

/** What a root's `items` can be, read without the type of its values. */
type Items =
  Readonly<Record<string, ReactNode>> | Options | ReadonlyArray<SelectOptionGroup<unknown>>;

// Lets the trigger and the items look up an option's icon without it being passed twice.
const OptionsContext = createContext<Options | undefined>(undefined);

/** The root's `items` as given, for a list that is not written out (`SelectContent`). */
const ItemsContext = createContext<Items | undefined>(undefined);

/** Whether several options can be chosen: their rows then carry the tick, not the disc. */
const MultipleContext = createContext(false);

/** How many pictures wide the column before the labels is: the most any option carries. */
const ColumnContext = createContext(0);

/** Whether the options' marks are small tiles (`marks="tile"`), which get a tile's room. */
const TileMarksContext = createContext(false);

/** Whether the trigger shows the chosen option's detail too (`details`). */
const TriggerDetailContext = createContext(true);

function isGroup(item: object): item is SelectOptionGroup<unknown> {
  return "items" in item && Array.isArray(item.items);
}

/** The options of `items` as one flat list; `undefined` for the `{ value: label }` record form. */
function flattenOptions(items: unknown): Options | undefined {
  if (!Array.isArray(items)) return undefined;
  return (items as ReadonlyArray<SelectOption<unknown> | SelectOptionGroup<unknown>>).flatMap(
    (item) => (isGroup(item) ? item.items : [item]),
  );
}

export type SelectProps<Value, Multiple extends boolean | undefined = false> = Omit<
  SelectPrimitive.Root.Props<Value, Multiple>,
  "items"
> & {
  /**
   * What can be chosen: `{ value, label, icon?, mark? }` objects (or groups of them), or a
   * `{ value: label }` record. The trigger shows the chosen option's label, and its picture. A
   * `SelectContent` without children lists them. `value` and `onValueChange` take the type of
   * the options' values, with `null` for nothing chosen where one value is chosen.
   */
  items?:
    | Record<string, ReactNode>
    | ReadonlyArray<SelectOption<Value>>
    | ReadonlyArray<SelectOptionGroup<Value>>;
  /**
   * What the options' `mark`s are. `bare` (the default): a picture at the icon's size, 16px.
   * `tile`: an `IconTile size="xs"` each, 22px, for a list where logos and symbols stand on one
   * plate. Each then gets a square of 22px, 4px apart, in the list and in the trigger, and the
   * rows keep their height; an option with an `icon` instead keeps it at 16px in the middle of
   * such a square. The trigger shows the chosen option's own tiles and keeps no column for the
   * others. The `md` and `lg` triggers have the most room for a tile: the small one is 26px tall.
   */
  marks?: "bare" | "tile";
  /**
   * Where an option's `detail` shows. `both` (the default): in the list and in the trigger.
   * `list`: in the list only, for a fact that helps to choose and says nothing afterwards
   * („vor 2 Tagen“, a count), or a trigger too narrow for both.
   */
  details?: "both" | "list";
  /**
   * Puts a search into the sheet, for a list too long to scan behind a key that says what is
   * chosen: a model out of eighty in the row of a prompt. The caret stands in it as the sheet
   * opens, it finds any part of a label, whatever its case and accents, and Enter takes the
   * first match. A letter typed on the closed trigger opens the sheet with that letter, where a
   * plain select would choose by it. On a touch screen the sheet opens without the keyboard, the
   * list first; a tap on the search brings it.
   *
   * The search stands at the trigger: over the list in a sheet that opens downwards, under it in
   * one that opens upwards. `alignItemWithTrigger` has no effect with it.
   *
   * Give the options as `items`, with labels that are text. Where the choice is one field among
   * others in a form, a `Combobox` is typed into directly.
   *
   * Settle it before the first render. A select that is given a search later, or loses it, starts
   * afresh: it closes, and forgets a choice the page does not hold as `value`.
   */
  search?: boolean;
};

/**
 * One value out of a list that is too long for radios (more than five or so). Pass `items` to the
 * root so the trigger can show the label of the chosen value; a `SelectContent` left empty then
 * lists them by itself. For very long lists, or when people know what they are looking for, give
 * it a `search`; as a field of a form, a `Combobox` is the better tool.
 */
export function Select<Value, Multiple extends boolean | undefined = false>({
  items,
  marks = "bare",
  details = "both",
  search = false,
  ...props
}: SelectProps<Value, Multiple>) {
  const options = useMemo(() => flattenOptions(items), [items]);
  const column = useMemo(() => pictureColumn(options ?? []), [options]);
  const Root = search ? SelectSearchRoot : SelectPrimitive.Root;
  return (
    <OptionsContext value={options}>
      <ItemsContext value={items}>
        <MultipleContext value={props.multiple === true}>
          <ColumnContext value={column}>
            <TileMarksContext value={marks === "tile"}>
              <TriggerDetailContext value={details === "both"}>
                <Root items={items} {...props} />
              </TriggerDetailContext>
            </TileMarksContext>
          </ColumnContext>
        </MultipleContext>
      </ItemsContext>
    </OptionsContext>
  );
}

const iconSize = { sm: 14, md: 16, lg: 16 } as const;

/** A value without a matching option still shows, if it is text. */
function plainLabel(value: unknown): ReactNode {
  return typeof value === "string" || typeof value === "number" ? value : null;
}

/** How the trigger shows the chosen value once options carry a picture or a detail. */
function renderValue(
  value: unknown,
  options: Options,
  placeholder: ReactNode,
  size: keyof typeof iconSize,
  column: number,
  tile: boolean,
  detailed: boolean,
) {
  // Nothing chosen. Where several can be, that is an empty list, not `null`.
  if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) {
    return <span className="text-fg-muted italic">{placeholder}</span>;
  }
  const find = (candidate: unknown) => options.find((option) => Object.is(option.value, candidate));
  // Several values: their labels in a row, without pictures.
  if (Array.isArray(value)) {
    return value.map((entry: unknown, index) => (
      <span key={index}>
        {index > 0 && ", "}
        {find(entry)?.label ?? plainLabel(entry)}
      </span>
    ));
  }
  const option = find(value);
  if (!option) return plainLabel(value);
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Pictures
        mark={option.mark}
        icon={option.icon}
        // Tiles are wide: a column kept for two would set one tile's label 26px off.
        column={tile ? 0 : column}
        size={iconSize[size]}
        tile={tile}
        slot="select-value-pictures"
        className="text-fg-muted"
      />
      <span className="truncate">{option.label}</span>
      {detailed && option.detail !== undefined && (
        <span data-slot="select-value-detail" className={listItemDetail}>
          {option.detail}
        </span>
      )}
    </span>
  );
}

const selectTriggerVariants = cva(
  [
    // A fitting, not a socket: it is pressed, so it is raised like a button. The value inside is
    // set like typed text (regular weight, left-aligned).
    "touch-target relative inline-flex min-w-40 shrink-0 items-center justify-between gap-2 bg-raised depth-raised text-left text-fg select-none",
    "transition-[box-shadow,background-color,scale] spring-seat",
    "hover:depth-raised-hover hover:spring-snap active:bg-raised-pressed active:depth-pressed active:spring-snap",
    // `aria-expanded` is the list's alone; a tooltip around the trigger sets `data-popup-open` as well.
    "aria-expanded:bg-raised-pressed aria-expanded:depth-pressed",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "data-invalid:depth-field-invalid",
    "data-disabled:pointer-events-none data-disabled:bg-disabled data-disabled:depth-flat data-disabled:text-on-disabled",
  ],
  {
    variants: {
      size: {
        sm: "h-(--control-sm) rounded-sm pr-(--field-pad-sm) pl-(--field-pad-sm) text-sm",
        md: "h-(--control-md) rounded-md pr-(--field-pad-md) pl-(--field-pad-md) text-control",
        lg: "h-(--control-lg) rounded-lg pr-(--field-pad-lg) pl-(--field-pad-lg) text-control",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export type SelectTriggerProps = Omit<SelectPrimitive.Trigger.Props, "children"> &
  VariantProps<typeof selectTriggerVariants> & {
    /** Shown while nothing is chosen: an example or an instruction, in italics like any placeholder. */
    placeholder?: ReactNode;
    /**
     * Replaces how the chosen value is rendered. By default its label, and its icon or mark,
     * from `items`.
     */
    children?: SelectPrimitive.Value.Props["children"];
  };

/**
 * Shows the chosen value and opens the list. Give it a name: an `aria-label`, or a `FieldLabel`
 * that is no native label (`<FieldLabel nativeLabel={false} render={<div />}>`, as Base UI asks
 * for a select: its trigger is a button, not an input).
 * Inside a `ButtonGroup` it is one key of the group's fitting and takes the group's size.
 */
export function SelectTrigger({
  className,
  size,
  placeholder,
  children,
  onKeyDown,
  ...props
}: SelectTriggerProps) {
  const options = useContext(OptionsContext);
  const column = useContext(ColumnContext);
  const tile = useContext(TileMarksContext);
  const detailed = useContext(TriggerDetailContext);
  const group = useButtonGroup();
  const triggerKeys = useTriggerKeys(onKeyDown);
  const resolvedSize = group?.size ?? size ?? "md";
  // For plain options Base UI renders the label itself. Once options carry a picture or a detail
  // we lay the value out ourselves: the pictures' column, label, and the detail at the right edge.
  const rich =
    options !== undefined &&
    (column > 0 || (detailed && options.some((option) => option.detail !== undefined)))
      ? (value: unknown) =>
          renderValue(value, options, placeholder, resolvedSize, column, tile, detailed)
      : undefined;
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-group-key={group ? "" : undefined}
      data-size={resolvedSize}
      disabled={group?.disabled || undefined}
      onKeyDown={triggerKeys}
      className={mergeClassName(
        group
          ? // A key of the group's fitting. The value is still set like typed text.
            [
              buttonGroupKeyVariants({ size: resolvedSize }),
              buttonGroupKeyDisabledLook,
              "min-w-32 justify-between text-left font-normal",
            ]
          : selectTriggerVariants({ size }),
        className,
      )}
      {...props}
    >
      <SelectPrimitive.Value
        data-slot="select-value"
        placeholder={placeholder}
        className={cn(
          "min-w-0 flex-1 truncate data-placeholder:text-fg-muted data-placeholder:italic",
          // A tile is taller than the line and casts a shadow: the box that cuts a long value
          // reaches 6px further out on every side, and takes no more room for it.
          tile && "-m-1.5 p-1.5",
        )}
      >
        {children ?? rich}
      </SelectPrimitive.Value>
      <SelectPrimitive.Icon data-slot="select-icon" className="text-fg-muted">
        <ChevronDownGlyph />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export type SelectContentProps = SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "side" | "align" | "sideOffset" | "alignOffset" | "alignItemWithTrigger"
  > & {
    /**
     * What the search is for („Modell suchen“), for assistive tech. This and the next two belong
     * to a `Select` with `search`.
     */
    searchLabel?: string;
    /** An example of what is typed („z. B. Ahorn“). „Suchen“ unless given. */
    searchPlaceholder?: string;
    /** Said when nothing matches. Name what was looked for („Kein Modell gefunden.“). */
    empty?: ReactNode;
  };

/**
 * The list, as a sheet that grows out of the trigger and is at least as wide. It opens below the
 * trigger like a menu (`alignItemWithTrigger` is off by default, unlike in Base UI). It is never taller
 * than the room on its side, and its rows fade where they go on.
 *
 * Without children it lists the root's `items` itself: a `SelectItem` per option, in order, and
 * each group under its `SelectGroupLabel`. Write the rows out instead where a row needs more than
 * its option says, or a `SelectSeparator`.
 */
export function SelectContent({
  className,
  side = "bottom",
  align = "start",
  sideOffset = 6,
  alignOffset,
  alignItemWithTrigger = false,
  searchLabel,
  searchPlaceholder,
  empty,
  children,
  ...props
}: SelectContentProps) {
  const items = useContext(ItemsContext);
  const searched = useIsSearched();
  const placement = useSearchPlacement(side);
  const rows = children ?? (items === undefined ? null : listedRows(items));
  const ground = useGround();
  const groundMode = useGroundMode();
  const popupRef = useClosingPopup(props.ref, props.finalFocus);
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        data-slot="select-positioner"
        side={placement.side}
        collisionAvoidance={placement.collisionAvoidance}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className={cn("z-50 outline-none", searched ? placement.className : sheetRoom)}
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-theme={ground}
          data-mode={groundMode}
          {...(searched ? undefined : sheetFades)}
          className={mergeClassName(
            [
              listSheet,
              popupMotion,
              searched
                ? searchSheet
                : [
                    sheetScrolls,
                    "max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto",
                  ],
              // Laid over the trigger there is nothing to grow out of: appear in place.
              "data-[side=none]:transition-none",
            ],
            className,
          )}
          {...props}
          ref={popupRef}
        >
          {searched ? (
            <SelectSearchSheet label={searchLabel} placeholder={searchPlaceholder} empty={empty}>
              {rows}
            </SelectSearchSheet>
          ) : (
            rows
          )}
        </SelectPrimitive.Popup>
        {!searched && <SheetGround list />}
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

function isRecord(items: Items): items is Readonly<Record<string, ReactNode>> {
  return !Array.isArray(items);
}

/**
 * One row of a list that is not written out; its icon or mark, detail and `disabled` come from
 * `items`.
 */
function listedRow(option: SelectOption<unknown>, index: number) {
  return (
    <SelectItem key={index} value={option.value}>
      {option.label}
    </SelectItem>
  );
}

/** A group of a list that is not written out: under its label, or on its own when that is empty. */
function listedGroup(group: SelectOptionGroup<unknown>, index: number) {
  const rows = group.items.map(listedRow);
  if (group.value === "" || group.value === null || group.value === undefined) {
    return <Fragment key={index}>{rows}</Fragment>;
  }
  return (
    <SelectGroup key={index}>
      <SelectGroupLabel>{group.value}</SelectGroupLabel>
      {rows}
    </SelectGroup>
  );
}

/** The rows of a list that is not written out, in the order of the root's `items`. */
function listedRows(items: Items): ReactNode {
  if (isRecord(items)) {
    return Object.entries(items).map(([value, label]) => (
      <SelectItem key={value} value={value}>
        {label}
      </SelectItem>
    ));
  }
  return items.map((item: SelectOption<unknown> | SelectOptionGroup<unknown>, index) =>
    isGroup(item) ? listedGroup(item, index) : listedRow(item, index),
  );
}

export type SelectItemProps = SelectPrimitive.Item.Props & {
  /** Stands before the label. Defaults to the icon of the matching option in the root's `items`. */
  icon?: IconSvgElement;
  /**
   * A picture of its own in place of the icon, or several as an array (see `SelectOption`'s
   * `mark`). Defaults to the mark of the matching option in `items`; give it there, so the
   * trigger shows it too and the column is as wide as the most pictures of any option.
   */
  mark?: ReactNode;
  /** Set at the right edge, muted. Defaults to the detail of the matching option in `items`. */
  detail?: ReactNode;
  /** It shows, but cannot be chosen. Defaults to `disabled` of the matching option in `items`. */
  disabled?: boolean;
};

/**
 * One option. Its label starts at the row's left edge, where the group's label does. An icon or
 * a mark, if the option has one, stands before the label, in a column as wide as the most
 * pictures any option carries; a detail stands at the right edge. The icon and the detail are
 * muted, a mark keeps its own colours. The chosen one carries the disc at the right end (the
 * tick where several can be chosen); where the options have a detail, it stands on the tint
 * instead (`listTint`).
 */
export function SelectItem({
  className,
  children,
  icon,
  mark,
  detail,
  disabled,
  ...props
}: SelectItemProps) {
  const options = useContext(OptionsContext);
  const multiple = useContext(MultipleContext);
  const column = useContext(ColumnContext);
  const tile = useContext(TileMarksContext);
  const option = options?.find((candidate) => Object.is(candidate.value, props.value));
  const resolvedIcon = icon ?? option?.icon;
  const resolvedMark = mark ?? option?.mark;
  const resolvedDetail = detail ?? option?.detail;
  const tinted = resolvedDetail !== undefined;
  // What a search finds is the label alone, not the detail beside it.
  const text = typeof children === "string" ? children : option?.label;
  const searched = useIsSearched();
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      disabled={disabled ?? option?.disabled}
      label={searched && typeof text === "string" ? text : undefined}
      className={mergeClassName(["group", listItem, tinted && listTint], className)}
      {...props}
    >
      <Pictures
        mark={resolvedMark}
        icon={resolvedIcon}
        column={column}
        size={iconSize.md}
        tile={tile}
        slot="select-item-pictures"
        className="text-fg-muted group-data-highlighted:text-fg"
      />
      <SelectPrimitive.ItemText data-slot="select-item-text" className="min-w-0 truncate">
        {children}
      </SelectPrimitive.ItemText>
      {resolvedDetail !== undefined && (
        <span data-slot="select-item-detail" className={listItemDetail}>
          {resolvedDetail}
        </span>
      )}
      {!tinted && <ListMark kind={multiple ? "multiple" : "single"} className="ml-auto" />}
    </SelectPrimitive.Item>
  );
}

export function SelectGroup(props: SelectPrimitive.Group.Props) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

export function SelectGroupLabel({ className, ...props }: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-group-label"
      className={mergeClassName(listGroupLabel, className)}
      {...props}
    />
  );
}

export function SelectSeparator({ className, ...props }: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={mergeClassName(listSeparator, className)}
      {...props}
    />
  );
}
