import type { useRender } from "@base-ui/react/use-render";
import type { ComponentProps } from "react";

import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { ArrowUpGlyph } from "@/internal/glyphs";
import { renderAs } from "@/internal/render-as";
import { ruleTop } from "@/internal/rule";
import { cn } from "@/lib/cn";

import { LiveTableBody } from "./table-live";

/** A table scrolls sideways in a box of its own, which the keyboard stops at: it needs a name. */
type Named =
  | { "aria-label": string; "aria-labelledby"?: undefined }
  | { "aria-label"?: undefined; "aria-labelledby": string };

export type TableProps = Omit<ComponentProps<"table">, "aria-label" | "aria-labelledby"> &
  Named & {
    /** Classes for the box around the table (its rule and the scrolling box): its place. */
    containerClassName?: string;
    /**
     * What the cells hold. `data` (the default): short values on a close rhythm, centred on the
     * row's line. `text`: sentences, as in a reference or the docs, on a looser one. Cells then
     * start at the row's top, so a long cell does not push the short ones beside it down to its
     * middle.
     */
    content?: "data" | "text";
    /**
     * Below `sm`, every row becomes a block of its own and each cell is named by its column
     * (`TableCell label`), instead of the table scrolling sideways. For tables of text with two
     * or three columns, which a phone cannot show side by side. It stays a table to assistive
     * tech.
     */
    stack?: boolean;
    /**
     * How close the cells stand. `pane` sets them closer, and lets the headings wrap, wherever the
     * table's own box is as narrow as a pane (under 36rem, 576px): beside a page and on a phone
     * alike, where the regular room between four columns is a third of the width. A wider box keeps
     * the regular rhythm, so a table that stands in both is given it once. A heading of several
     * words then stands over its figures in lines, and of words only a very long one is hyphenated,
     * where the browser can: the page has to name its language (`lang`), Safari does not do it, and
     * Chromium leaves an English word with a capital whole. Where such a word makes the table
     * scroll, say where it may break with a soft hyphen (`Recommen\u00addations`).
     */
    density?: "regular" | "pane";
  };

/**
 * Rows of the same kind of thing, compared column by column: quotes, invoice lines, members.
 * Real `<table>` markup, structured by line: hairlines divide the rows, no stripes.
 *
 * In an app a table stands in a `Card`, under a `CardBar` that names it: put it straight in the
 * card, not in a `CardContent`. There the card's edge holds it: the column names stand on the
 * well, the outer cells keep the card's 20px, and the last row has no line under it. Elsewhere
 * (a reference, the docs) a 2px rule with round ends opens it.
 *
 * Rows of data are set close: 15px text (it follows the density) with 8px above and below, a row
 * at least a large control high, and what stands inline in a cell (a badge, avatars, a checkbox)
 * centred on the text. Rows selected one after another are one wash.
 *
 * On a narrow screen the table keeps its columns and scrolls sideways inside its own box, which
 * is focusable so the keyboard can scroll it too. Its edges fade where more columns wait. Name it
 * with `aria-label` (or `aria-labelledby`, pointing at a heading or the `TableCaption`). The box
 * is a named group, not a landmark of the page: under a heading that already names it (a
 * `LabeledPart`, a `CardBar`) the table takes the same name, and the page's outline says it
 * once. Give the table a `min-w-*` if its columns must not squeeze.
 *
 * Where every column matters, in a pane or on a phone, `density="pane"` sets them closer and lets
 * the headings wrap: about four stand in 340px. Give the column of names `className="w-full"`, so
 * it has the room the figures leave.
 *
 * A column that matters less can leave instead: `showFrom` on its `TableHead` and on each of its
 * `TableCell`s (see `TableShowFrom`). `"sm"` to `"2xl"` go by the screen; `"@sm"` to `"@4xl"` by
 * the table's own box, which is a size container, so the column follows the card or pane the
 * table stands in without the page wrapping anything. Its value should then stand in another
 * column too (a customer's city under the name), so nothing is lost on a phone. The box takes its
 * width from where it stands, never from its columns: in a place that sizes by content (a flex
 * row, `w-fit`), give it a width with `containerClassName`.
 *
 * Sorting, filtering and paging are the caller's state; the table only provides the slots.
 */
export function Table(props: TableProps) {
  return <TableBox {...props} />;
}

export type TableSkeletonProps = Omit<
  ComponentProps<"table">,
  "aria-label" | "aria-labelledby" | "aria-hidden"
> &
  Pick<TableProps, "containerClassName" | "content" | "stack" | "density">;

/**
 * The shape of a table that is still loading: the same box, rule and cells, with `Skeleton`s in
 * place of the values. It is no group, has no name and takes no focus, so nothing inside a
 * `SkeletonGroup` is a tab stop or is read out; the group's `label` says what is on its way.
 * Build it from the table's own parts, with as many rows as the list usually has.
 */
export function TableSkeleton(props: TableSkeletonProps) {
  return <TableBox skeleton {...props} />;
}

function TableBox({
  className,
  containerClassName,
  content = "data",
  stack = false,
  density = "regular",
  skeleton = false,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  ...props
}: Omit<ComponentProps<"table">, "aria-hidden"> &
  Pick<TableProps, "containerClassName" | "content" | "stack" | "density"> & {
    skeleton?: boolean;
  }) {
  return (
    <div
      data-slot="table-container"
      data-skeleton={skeleton ? "" : undefined}
      aria-hidden={skeleton ? true : undefined}
      className={cn(
        // The rule and the focus outline are drawn here, outside the scrolling box's edge mask, which
        // would fade them with the columns.
        ruleTop,
        "rounded-xs",
        // The box is what `@…` columns measure (`TableShowFrom`): the card or pane it stands in,
        // not the table, which may be wider and scroll.
        "@container",
        "has-[[data-slot=table-scroll]:focus-visible]:outline-2",
        "has-[[data-slot=table-scroll]:focus-visible]:outline-offset-2",
        "has-[[data-slot=table-scroll]:focus-visible]:outline-accent",
        // In a card the card's edge opens and closes the table: no rule, the corners of the
        // card clip the band of column names and the wash of the last row.
        "in-data-[slot=card]:border-t-0 in-data-[slot=card]:before:hidden",
        "in-data-[slot=card]:overflow-clip in-data-[slot=card]:rounded-none",
        // Only where the table really is the card's first or last part: as the card's own child,
        // or the only thing in a wrapper (a `Loaded`) that is. Under a `CardBar` its band of
        // column names keeps square corners, wrapper or not.
        "[[data-slot=card]>&:first-child]:rounded-t-xl [[data-slot=card]>:first-child>&:first-child]:rounded-t-xl",
        "[[data-slot=card]>&:last-child]:rounded-b-xl [[data-slot=card]>:last-child>&:last-child]:rounded-b-xl",
        ringInCard,
        containerClassName,
      )}
    >
      <ScrollFade
        axis="x"
        data-slot="table-scroll"
        // A group, not a region: a page holds many tables, each under a heading that names it,
        // and a landmark of the same name beside that heading's part would be said twice. A
        // table that is only a shape is no stop for the keyboard and has no role at all.
        {...(skeleton
          ? undefined
          : { role: "group", "aria-label": label, "aria-labelledby": labelledBy, tabIndex: 0 })}
        className={cn(
          "w-full overflow-x-auto focus-visible:outline-hidden",
          // What takes the keyboard focus inside is scrolled clear of the fade.
          "scroll-px-10",
        )}
      >
        <table
          data-slot="table"
          data-content={content}
          data-stack={stack ? "" : undefined}
          data-rhythm={density === "pane" ? "pane" : undefined}
          // The roles are written out because a stacked table is no longer laid out as one, and
          // some browsers then stop telling assistive tech that it is a table.
          role="table"
          className={cn(
            "w-full caption-bottom border-collapse text-left text-fg-body",
            content === "data" ? "text-control" : "text-base",
            "data-stack:max-sm:block",
            paneRhythm,
            className,
          )}
          {...props}
        />
      </ScrollFade>
    </div>
  );
}

/**
 * The focus ring of a table in a card. It stands inside the card's edge, over what the table holds,
 * and the box's own outline is drawn under that: the band of the column names and the wash of a
 * chosen row would cover it. So it is drawn once more, on a layer over the table that takes no
 * press, and follows the box's corners. The box keeps its fade, which cuts no part of this ring.
 */
const ringInCard = [
  "in-data-[slot=card]:has-[[data-slot=table-scroll]:focus-visible]:outline-none",
  "in-data-[slot=card]:has-[[data-slot=table-scroll]:focus-visible]:after:pointer-events-none",
  "in-data-[slot=card]:has-[[data-slot=table-scroll]:focus-visible]:after:absolute",
  "in-data-[slot=card]:has-[[data-slot=table-scroll]:focus-visible]:after:inset-0",
  "in-data-[slot=card]:has-[[data-slot=table-scroll]:focus-visible]:after:z-1",
  "in-data-[slot=card]:has-[[data-slot=table-scroll]:focus-visible]:after:rounded-[inherit]",
  "in-data-[slot=card]:has-[[data-slot=table-scroll]:focus-visible]:after:outline-2",
  "in-data-[slot=card]:has-[[data-slot=table-scroll]:focus-visible]:after:-outline-offset-2",
  "in-data-[slot=card]:has-[[data-slot=table-scroll]:focus-visible]:after:outline-accent",
].join(" ");

/*
 * The closer rhythm (`density="pane"`), where the table's box is under 36rem. What the cells keep
 * beside and above them are variables the table sets, so a stacked table, which has none beside
 * them, needs no word about it; only wrapping has to be said again on the headings.
 */
const paneRhythm = [
  "data-[rhythm=pane]:@max-xl:[--table-cell-x:0.375rem]",
  "data-[rhythm=pane]:@max-xl:[--table-cell-y:0.375rem]",
  "data-[rhythm=pane]:@max-xl:[--table-row:var(--control-md)]",
].join(" ");
/**
 * A word of 14 letters or more is hyphenated rather than wider than its column, where the browser
 * can. Not only in a pane: right above its limit the regular rhythm would else have no room for one.
 */
const longWords =
  "in-data-[rhythm=pane]:break-words in-data-[rhythm=pane]:[hyphenate-limit-chars:14_5_5] in-data-[rhythm=pane]:supports-[hyphenate-limit-chars:14]:hyphens-auto";
const paneHead = [
  // Words over figures end on one line, right above them.
  "in-data-[rhythm=pane]:@max-xl:whitespace-normal in-data-[rhythm=pane]:@max-xl:align-bottom",
  "in-data-[rhythm=pane]:@max-xl:py-1.5 in-data-[rhythm=pane]:@max-xl:leading-snug",
].join(" ");
/**
 * As high as its lines and what a small control has around one. That room is given back to the
 * heading, so the words of a sortable column end on the line of the others. Its arrow stands in the
 * cell's own room, or two sortable columns would cost a word its width: after the words, and before
 * them in a column of figures (`numericHead`), where the words end right over the figures. Its place
 * is kept in every column, so none changes its width when the order does.
 */
const paneSort = [
  "in-data-[rhythm=pane]:@max-xl:h-auto in-data-[rhythm=pane]:@max-xl:leading-snug in-data-[rhythm=pane]:@max-xl:[text-align:inherit]",
  // Its baseline would be that of what comes first in it, which may be the arrow.
  "in-data-[rhythm=pane]:@max-xl:align-bottom",
  "in-data-[rhythm=pane]:@max-xl:[--sort-room:calc((var(--control-sm)-1lh)/2)]",
  "in-data-[rhythm=pane]:@max-xl:-my-(--sort-room) in-data-[rhythm=pane]:@max-xl:py-(--sort-room)",
  "in-data-[rhythm=pane]:@max-xl:gap-0.5 in-data-[rhythm=pane]:@max-xl:pl-[var(--sort-before,0.375rem)] in-data-[rhythm=pane]:@max-xl:pr-[var(--sort-after,0rem)]",
].join(" ");
const paneSortArrow = "in-data-[rhythm=pane]:@max-xl:order-(--sort-arrow)";
/** What a heading over figures says to the sort button in it, read in a pane only. */
const numericHead = "text-right [--sort-after:0.375rem] [--sort-arrow:-1] [--sort-before:0rem]";

/*
 * The stacked layout, below `sm`: the column names leave the screen (they stay for assistive
 * tech), rows and cells become blocks, and each cell shows its column's name above its value.
 */
const stackedGroup = "in-data-stack:max-sm:block";
const stackedRow = "in-data-stack:max-sm:block in-data-stack:max-sm:py-3";
const stackedCell = [
  "in-data-stack:max-sm:block in-data-stack:max-sm:px-0 in-data-stack:max-sm:py-1 in-data-stack:max-sm:whitespace-normal",
  // In a card every line keeps the card's 20px, not only the first and the last cell.
  "in-data-[slot=card]:in-data-stack:max-sm:px-5",
  // The first cell names the row, so it reads as the block's title.
  "in-data-stack:max-sm:first:font-medium in-data-stack:max-sm:first:text-fg",
  "in-data-stack:max-sm:before:block in-data-stack:max-sm:before:pb-0.5 in-data-stack:max-sm:before:text-sm in-data-stack:max-sm:before:text-fg-muted in-data-stack:max-sm:before:content-[attr(data-label)]",
].join(" ");

/**
 * From what width on a column shows, as Tailwind names the sizes. `"sm"` to `"2xl"` are the
 * screen's breakpoints: `"sm"` is a column a phone folds away. `"@sm"` (24rem) to `"@4xl"` (56rem)
 * are the width of the table's own box, which follows the card or pane it stands in as well as
 * the screen: the choice for a table that also stands beside a pane, or in a narrow card.
 */
export type TableShowFrom =
  "sm" | "md" | "lg" | "xl" | "2xl" | "@sm" | "@md" | "@lg" | "@xl" | "@2xl" | "@3xl" | "@4xl";

// Whole class names, written out: an app's Tailwind finds the kit's classes by reading its built
// JavaScript, and a name put together at runtime is never generated there.
const showFromClasses = {
  sm: "max-sm:hidden",
  md: "max-md:hidden",
  lg: "max-lg:hidden",
  xl: "max-xl:hidden",
  "2xl": "max-2xl:hidden",
  "@sm": "@max-sm:hidden",
  "@md": "@max-md:hidden",
  "@lg": "@max-lg:hidden",
  "@xl": "@max-xl:hidden",
  "@2xl": "@max-2xl:hidden",
  "@3xl": "@max-3xl:hidden",
  "@4xl": "@max-4xl:hidden",
} as const satisfies Record<TableShowFrom, string>;

/**
 * The class that hides a part below `showFrom`, or nothing without one. `TableHead` and
 * `TableCell` apply it themselves (`showFrom`); this is for what they do not cover: a span inside
 * a cell that only a wide table has room for, or a cell of a list that is no `Table`. An `@…`
 * size then measures the nearest `@container` above it, which inside a `Table` is the table's
 * box. Server-safe.
 */
export function tableShowFromClass(showFrom: TableShowFrom | undefined): string | undefined {
  return showFrom === undefined ? undefined : showFromClasses[showFrom];
}

/** A line under the table that says what it shows, or where its numbers come from. */
export function TableCaption({ className, ...props }: ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn(
        "pt-3 text-left text-sm text-fg-muted",
        // In a card it stands under the card's own edge.
        "in-data-[slot=card]:px-5 in-data-[slot=card]:pb-3",
        className,
      )}
      {...props}
    />
  );
}

export function TableHeader({ className, ...props }: ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      role="rowgroup"
      className={cn("in-data-stack:max-sm:sr-only", className)}
      {...props}
    />
  );
}

export type TableBodyProps = ComponentProps<"tbody"> & {
  /**
   * Rows come and go while the table is read (a file browser's list, a queue): a row that joins
   * fades in and the rows below glide aside; one that is taken away fades and the rest glide up
   * into its place, while the table keeps its height (and the card it stands in its edge), so
   * none is cut on its way; then it closes on `settle` and what stands below moves up. What is
   * there on load stands still. Give every row a `key` that stays its own. Off by default, since
   * it needs script; without it the body is plain markup. A live body takes no `TableFooter`:
   * the footer would move at once while the rows still glide. Its lines stand one pixel higher
   * than a plain body's, so the skeleton of a live list is a `TableBody live` as well. Several
   * live bodies in one table (rows grouped by day) share the table's held room.
   */
  live?: boolean;
};

export function TableBody({ className, live = false, ...props }: TableBodyProps) {
  const classes = cn(
    stackedGroup,
    // In a card the card's edge closes the table: no line under the last row.
    "in-data-[slot=card]:[&>tr:last-child]:border-b-0",
    className,
  );
  if (live) return <LiveTableBody className={classes} {...props} />;
  return <tbody data-slot="table-body" role="rowgroup" className={classes} {...props} />;
}

/** The sum line: set off by the structural line, in the weight of a result. */
export function TableFooter({ className, ...props }: ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      role="rowgroup"
      className={cn(
        "border-t border-line font-medium text-fg [&>tr:last-child]:border-b-0",
        stackedGroup,
        className,
      )}
      {...props}
    />
  );
}

export type TableRowProps = ComponentProps<"tr"> & {
  /**
   * The row can be opened: it is washed under the pointer. The wash is feedback only; put the
   * real link or button inside the row, so it works from the keyboard.
   */
  interactive?: boolean;
  /** The row is part of the current selection: washed in the tint. */
  selected?: boolean;
};

export function TableRow({ className, interactive, selected, ...props }: TableRowProps) {
  return (
    <tr
      data-slot="table-row"
      role="row"
      data-interactive={interactive ? "" : undefined}
      data-selected={selected ? "" : undefined}
      aria-selected={selected}
      className={cn(
        "group/row border-b border-hairline",
        // Instant, like the highlight of a menu: it follows the pointer without lag.
        "data-interactive:hover:bg-hover data-selected:bg-tint data-selected:text-fg",
        // While its own menu is open (a `ContextMenuTrigger` renders the row), it stays washed
        // as under the pointer.
        "data-popup-open:not-data-selected:bg-hover",
        // Rows selected one after another are one wash, without a line across it.
        "data-selected:has-[+[data-selected]]:border-b-tint",
        // A row that is chosen with the keyboard (`useSelection`) takes the focus itself; its
        // ring stands inside it, where the scrolling box does not cut it.
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
        stackedRow,
        className,
      )}
      {...props}
    />
  );
}

// Every cell keeps 12px to its sides, the outer ones too: the lines and a row's wash run a
// little past the text, so a washed row does not have its text pressed against the edge.
// In a card the outer cells keep the card's own 20px, so the text stands under its bar.
// In a table of text the cells start at the row's top.
const cell = [
  "px-[var(--table-cell-x,0.75rem)] text-left align-middle in-data-[content=text]:align-top",
  "in-data-[slot=card]:first:pl-5 in-data-[slot=card]:last:pr-5",
  longWords,
].join(" ");
const numeric = "text-right tabular-nums whitespace-nowrap";

export type TableHeadProps = ComponentProps<"th"> & {
  /** A column of numbers: its heading stands right, above the digits. */
  numeric?: boolean;
  /** How the table is sorted by this column, for assistive tech. Use with a `TableSortButton`. */
  sort?: "ascending" | "descending" | "none";
  /** From what width on the column shows. Give each of its cells the same (`TableShowFrom`). */
  showFrom?: TableShowFrom;
  /**
   * The heading is for assistive tech only: its words are there, and not drawn. For a column
   * whose cells need no word above them to be understood by eye: a row's menu, an open button,
   * a checkbox. Word it as what the column holds („Aktionen“, „Auswahl“). The column is as wide
   * as its cells; a heading left empty instead would be a column without a name.
   */
  hideLabel?: boolean;
};

/**
 * A column heading: small and muted, so the rows are what is read. Every column has one, also
 * the column without visible words (`hideLabel`).
 */
export function TableHead({
  className,
  numeric: isNumeric,
  sort,
  showFrom,
  hideLabel = false,
  children,
  ...props
}: TableHeadProps) {
  return (
    <th
      data-slot="table-head"
      scope="col"
      role="columnheader"
      aria-sort={sort}
      className={cn(
        cell,
        "h-(--control-lg) text-sm font-normal whitespace-nowrap text-fg-muted",
        // Over rows of data the column names stand in a band as high as a control; in a card
        // the band is the well.
        "in-data-[content=data]:h-(--control-md) in-data-[slot=card]:bg-well",
        // A column name over sentences stands at the top as well, in its own small line.
        "in-data-[content=text]:pb-2 in-data-[content=text]:align-bottom",
        paneHead,
        isNumeric && numericHead,
        tableShowFromClass(showFrom),
        className,
      )}
      {...props}
    >
      {/* Positioned by the scrolling box, which is `relative`: it moves with its column. */}
      {hideLabel ? <span className="sr-only">{children}</span> : children}
    </th>
  );
}

export type TableCellProps = ComponentProps<"td"> & {
  /** A number: set right, in tabular digits, so the column lines up. */
  numeric?: boolean;
  /** The name of the cell's column, shown above it when the table is stacked on a phone. */
  label?: string;
  /** Kept on one line, like a name in code that must not break. A stacked table still wraps it. */
  nowrap?: boolean;
  /** From what width on the cell shows: its column's `showFrom` (`TableShowFrom`). */
  showFrom?: TableShowFrom;
};

export function TableCell({
  className,
  numeric: isNumeric,
  label,
  nowrap = false,
  showFrom,
  ...props
}: TableCellProps) {
  // A cell the screen hides from `sm` up is never seen stacked, which happens below `sm` only.
  // It leaves the stacked classes out: their `block` comes later in the stylesheet than
  // `max-sm:hidden` and would show it again. An `@…` size comes later still, and wins.
  const stacks = showFrom === undefined || showFrom.startsWith("@");
  return (
    <td
      data-slot="table-cell"
      role="cell"
      data-label={label}
      className={cn(
        cell,
        // Only the style of wrapping: `text-pretty` would also switch wrapping back on, and a
        // `nowrap` cell would wrap again.
        "py-[var(--table-cell-y,0.75rem)] in-data-[content=text]:[text-wrap-style:pretty]",
        // Rows of data: 8px above and below, at least a large control high. What stands inline in
        // the cell (a badge, avatars, a checkbox) is centred on the text's x-height instead of
        // standing on its baseline, which made a row with a picture taller than one with initials.
        "in-data-[content=data]:h-[var(--table-row,var(--control-lg))] in-data-[content=data]:py-[var(--table-cell-y,0.5rem)] in-data-[content=data]:*:align-middle",
        isNumeric && numeric,
        // A figure is what is compared: in the text colour, not the body's grey.
        isNumeric && "in-data-[content=data]:text-fg",
        nowrap && "whitespace-nowrap",
        stacks && stackedCell,
        tableShowFromClass(showFrom),
        className,
      )}
      {...props}
    />
  );
}

type TableSortShared = {
  /** The current direction, if the table is sorted by this column. */
  direction?: "ascending" | "descending";
  /**
   * The element to be the heading instead: a router's link component, which then gets the look,
   * the arrow and the words (`render={<NextLink href="?sort=name" />}`).
   */
  render?: useRender.RenderProp;
};

export type TableSortButtonProps = TableSortShared &
  (
    | (ComponentProps<"button"> & { href?: undefined })
    | (ComponentProps<"a"> & {
        /**
         * Where sorting by this column leads, when the order is kept in the address: the heading
         * is then a real link, which a new tab and the Back button understand. `onClick` is still
         * called; call `event.preventDefault()` there if a router takes over.
         */
        href: string;
      })
  );

const sortButton = [
  "group/sort touch-target relative -mx-1.5 inline-flex h-(--control-sm) items-center gap-1 rounded-sm px-1.5 text-sm text-fg-muted select-none",
  "hover:bg-hover hover:text-fg data-direction:text-fg",
  "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
  paneSort,
];

/**
 * The heading of a sortable column, as a button. An arrow shows the direction and turns over
 * (`seat`) when it changes; an unsorted column shows it faintly under the pointer. Keep the state
 * yourself, and put the same direction on the `TableHead` as `sort`.
 *
 * With `href` it is a link of the same look, for a table whose order is part of the address, as
 * `Pagination` does for its pages; with `render` it is a router's own link.
 */
export function TableSortButton({
  className,
  direction,
  render,
  children,
  ...props
}: TableSortButtonProps) {
  const link = props.href !== undefined;
  return renderAs(link ? "a" : "button", render, {
    // A rendered element says itself what it is; a plain button must not submit a form.
    ...(link || render ? undefined : { type: "button" }),
    ...props,
    "data-slot": "table-sort-button",
    "data-direction": direction,
    className: cn(sortButton, className),
    children: (
      <>
        {children}
        <ArrowUpGlyph
          className={cn(
            "transition-[rotate,opacity] spring-seat",
            paneSortArrow,
            direction ? "opacity-100" : "opacity-0 group-hover/sort:opacity-50",
            direction === "descending" && "rotate-180",
          )}
        />
      </>
    ),
  });
}
