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
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { drawn } from "@/internal/drawn";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { ListMark, listTint } from "@/internal/list-mark";
import {
  listGroupLabel,
  listItem,
  listItemDetail,
  listSeparator,
  listSheet,
  popupMotion,
} from "@/internal/popup";
import { mergeClassName } from "@/lib/cn";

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
   * given, the mark is drawn.
   */
  mark?: ReactNode;
  /**
   * A second, quieter piece of information, set at the right edge in the muted text colour: a
   * price, a unit, a code ("89 € / Monat", "EUR"). It shows in the list and in the trigger.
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

/** An option's marks as a list: several given as an array, one, or none. */
function marksOf(mark: ReactNode): readonly ReactNode[] {
  if (Array.isArray(mark)) return (mark as readonly ReactNode[]).filter((entry) => drawn(entry));
  return drawn(mark) ? [mark] : [];
}

/** How many pictures stand before an option's label: its marks, else its icon. */
function pictureCount(mark: ReactNode, icon: IconSvgElement | undefined): number {
  return marksOf(mark).length || (icon ? 1 : 0);
}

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
};

/**
 * One value out of a list that is too long for radios (more than five or so). Pass `items` to the
 * root so the trigger can show the label of the chosen value; a `SelectContent` left empty then
 * lists them by itself. For very long lists, or when people know what they are looking for, a
 * combobox is the better tool.
 */
export function Select<Value, Multiple extends boolean | undefined = false>({
  items,
  ...props
}: SelectProps<Value, Multiple>) {
  const options = useMemo(() => flattenOptions(items), [items]);
  const column = useMemo(
    () => Math.max(0, ...(options ?? []).map((option) => pictureCount(option.mark, option.icon))),
    [options],
  );
  return (
    <OptionsContext value={options}>
      <ItemsContext value={items}>
        <MultipleContext value={props.multiple === true}>
          <ColumnContext value={column}>
            <SelectPrimitive.Root items={items} {...props} />
          </ColumnContext>
        </MultipleContext>
      </ItemsContext>
    </OptionsContext>
  );
}

const iconSize = { sm: 14, md: 16, lg: 16 } as const;

/** The space between two pictures of one option, in px. */
const pictureGap = 2;

/**
 * The column before a label: the option's marks, each in a square of `size`, or its icon. It is
 * at least as wide as `column` pictures, so the label of an option with fewer starts in the same
 * line as the others. Nothing where no option carries a picture.
 */
function Pictures({
  mark,
  icon,
  column,
  size,
  slot,
  className,
}: {
  mark: ReactNode;
  icon: IconSvgElement | undefined;
  /** The most pictures any option of the select carries. */
  column: number;
  /** The side of one picture's square, in px: the icon's size. */
  size: number;
  slot: string;
  /** For the icon's colour; a mark keeps its own. */
  className?: string;
}) {
  const marks = marksOf(mark);
  const count = Math.max(column, pictureCount(mark, icon));
  if (count === 0) return null;
  return (
    <span
      data-slot={slot}
      aria-hidden
      className="flex shrink-0 items-center"
      style={{ gap: pictureGap, minWidth: count * size + (count - 1) * pictureGap }}
    >
      {marks.length > 0
        ? marks.map((picture, index) => (
            <span
              key={index}
              className="flex shrink-0 items-center justify-center"
              style={{ width: size, height: size }}
            >
              {picture}
            </span>
          ))
        : icon && <Icon icon={icon} size={size} className={className} />}
    </span>
  );
}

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
        column={column}
        size={iconSize[size]}
        slot="select-value-pictures"
        className="text-fg-muted"
      />
      <span className="truncate">{option.label}</span>
      {option.detail !== undefined && (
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
    "data-popup-open:bg-raised-pressed data-popup-open:depth-pressed",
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
  ...props
}: SelectTriggerProps) {
  const options = useContext(OptionsContext);
  const column = useContext(ColumnContext);
  const group = useButtonGroup();
  const resolvedSize = group?.size ?? size ?? "md";
  // For plain options Base UI renders the label itself. Once options carry a picture or a detail
  // we lay the value out ourselves: the pictures' column, label, and the detail at the right edge.
  const rich =
    options !== undefined && (column > 0 || options.some((option) => option.detail !== undefined))
      ? (value: unknown) => renderValue(value, options, placeholder, resolvedSize, column)
      : undefined;
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-group-key={group ? "" : undefined}
      data-size={resolvedSize}
      disabled={group?.disabled || undefined}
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
        className="min-w-0 flex-1 truncate data-placeholder:text-fg-muted data-placeholder:italic"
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
  >;

/**
 * The list, as a sheet that grows out of the trigger and is at least as wide. It opens below the
 * trigger like a menu (`alignItemWithTrigger` is off by default, unlike in Base UI).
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
  children,
  ...props
}: SelectContentProps) {
  const items = useContext(ItemsContext);
  const ground = useGround();
  const groundMode = useGroundMode();
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        data-slot="select-positioner"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className="z-50 outline-none"
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-theme={ground}
          data-mode={groundMode}
          className={mergeClassName(
            [
              listSheet,
              popupMotion,
              "max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto",
              // Laid over the trigger there is nothing to grow out of: appear in place.
              "data-[side=none]:transition-none",
            ],
            className,
          )}
          {...props}
        >
          {children ?? (items === undefined ? null : listedRows(items))}
        </SelectPrimitive.Popup>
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
  const option = options?.find((candidate) => Object.is(candidate.value, props.value));
  const resolvedIcon = icon ?? option?.icon;
  const resolvedMark = mark ?? option?.mark;
  const resolvedDetail = detail ?? option?.detail;
  const tinted = resolvedDetail !== undefined;
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      disabled={disabled ?? option?.disabled}
      className={mergeClassName(["group", listItem, tinted && listTint], className)}
      {...props}
    >
      <Pictures
        mark={resolvedMark}
        icon={resolvedIcon}
        column={column}
        size={iconSize.md}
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
