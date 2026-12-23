"use client";

import type { useRender } from "@base-ui/react/use-render";
import {
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { useMasked } from "@/components/masked/mask-context";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import {
  cellAfter,
  cellAt,
  cellIn,
  type CellPlace,
  usePointedCell,
} from "@/internal/chart/cell-reading";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { detailCell, stuckName, stuckRule, ZoneGridLine, type ZoneReading } from "./zone-grid-line";
import { Dash, Dot, zoneFace, zoneStyle } from "./zone-grid-marks";
import { columnName, standingAt, tallyZones, zoneLooks } from "./zones";

export type ZoneGridZone = {
  /** Tells the zone apart; what a cell names as its `zone`. */
  key: string;
  /** The zone's name in the legend and wherever a cell is read: „4 bis 10“, „Zweitgespräch“. */
  label: string;
  /**
   * A shorter name for a cell narrower than 6rem: „Zweites“. The line above still says
   * the `label`. Only cells without a `value` write their zone.
   */
  short?: string;
  /**
   * Nothing is reached here: not listed, no answer, not shipped. Its cells are faint and hold a
   * dash, and the count above leaves them out.
   */
  none?: boolean;
};

/**
 * What a press does. Only what has one of these is raised. `content` goes before a link: a key
 * opens one thing.
 */
export type ZoneGridLead = {
  /** Where it leads: it is a link. */
  href?: string;
  /** A router's link in place of the `<a>` (`<Link href="…" />`). */
  render?: useRender.RenderProp;
  /** Called on a press, also on that of a link and when one opens its `content`. */
  onPress?: () => void;
  /**
   * What a press opens, in a popover under the names of row and column: why it is so, and the
   * button that does something about it.
   */
  content?: ReactNode;
};

/** Something to do about an entry. */
export type ZoneGridStep = ZoneGridLead & {
  /** What to do, as a verb and short: „Text übersetzen“. */
  label: string;
};

export type ZoneGridCell = ZoneGridLead & {
  /** The `key` of the zone it stands in. `null` where nobody knows: a question mark, no cell. */
  zone: string | null;
  /**
   * Its exact place in the zone, which the cell writes: 4, „4,2“. A number is written in the grid's
   * language, a text as it is. Without any in the grid, the cells write their zone's name.
   */
  value?: number | string;
  /** What is to be done about it. The cell wears the dot, the key for it stands with the row. */
  step?: ZoneGridStep;
};

export type ZoneGridColumn = {
  /** Tells the column apart; what a row's `cells` are named by. */
  key: string;
  /** Its name over the cells, short: „DE“. */
  label: string;
  /** Its name in full, wherever a cell is read: „Deutschland“. `label` when left out. */
  name?: string;
};

export type ZoneGridRow = {
  /** Tells the row apart; unique in the grid. */
  key: string;
  /** The row's name. A long one breaks into lines, it is never cut. */
  label: string;
  /**
   * How much the row matters, under the grid's `detailLabel`: 92, „12.400 €“. A number is written
   * in the grid's language, a text as it is. Left out or `null`, the grid says that nobody knows.
   */
  detail?: number | string | null;
  /**
   * What stands in each column, by the column's `key`. A column left out has nothing of this row:
   * its place stays empty, which is not the same as a zone in which nothing is reached.
   */
  cells: Readonly<Record<string, ZoneGridCell | undefined>>;
};

/** The words a `ZoneGrid` says on its own (`words`). */
export type ZoneGridWords = {
  /** Of an entry whose zone is `null`: „nicht bekannt“. */
  unknown: string;
  /** Read out for a place where the row has no entry: „Nicht dabei“. */
  absent: string;
  /** After the count above, what the zones that are not `none` mean: „erreicht“. */
  reached: string;
  /** How many entries have something to do, over their keys: „4 Schritte offen“. */
  open: (count: number) => string;
};

export type ZoneGridProps = Omit<ComponentProps<"figure">, "children"> & {
  /** What the grid shows, in a few words: its accessible name. */
  label: string;
  /** The zones, the best first. Up to four besides those of `none`: more shades look alike. */
  zones: readonly ZoneGridZone[];
  /** The columns, left to right: what every row may have an entry for. */
  columns: readonly ZoneGridColumn[];
  /** The rows, top to bottom, each with its entries. */
  rows: readonly ZoneGridRow[];
  /** What the rows are, over their names: „Artikel“. */
  rowsLabel?: string;
  /** What the rows' `detail` is, over it: „Beliebtheit“. Left out, no detail is drawn. */
  detailLabel?: string;
  /** What a cell's `value` is, before it wherever the cell is read: „Platz“ for „Platz 4“. */
  valueLabel?: string;
  /**
   * What the line above says while no cell is read. Left out, it counts the entries in a zone that
   * is not `none`: „5 von 8 erreicht“ (`words.reached`), and says nothing in a grid without such a
   * zone. Your words, which a masked grid cannot hide.
   */
  summary?: string;
  /**
   * Whether the cells come in one column after another where the grid first shows (the default, as
   * every chart draws itself in). Off under reduced motion.
   */
  drawIn?: boolean;
  /**
   * Whether the figures are hidden: the cells keep their shade and write nothing, a cell that is
   * read says its zone alone, and glyphs stand for the rows' `detail`. Left out, it follows the
   * nearest `MaskProvider`.
   */
  masked?: boolean;
  /** What stands in the place of the grid while it has no rows. */
  empty?: ReactNode;
  /**
   * The grid's own words, for one grid worded without a `LocaleProvider`. Each one left out is the
   * provider's.
   */
  words?: Partial<ZoneGridWords>;
};

/** A cell by the keys of its row and column: it stays that one while rows come, go and move. */
type CellName = { row: string; column: string };

/** With more columns than this the steps have no room beside the cells and go under their row. */
const BESIDE = 9;
/** The same where the cells write their zone in words. */
const BESIDE_WORDS = 4;

/**
 * Where each row stands in each column, by a few named zones, and what is to be done about it:
 * articles by country and rank, open positions by office and round, suppliers by plant and grade.
 * At the left every row by every column, a cell as strong as its zone with the exact place in it;
 * at the right, in words, the steps that are open, which are the only keys there are unless a cell
 * leads somewhere itself. For amounts in cells, from nothing to the most, use a `HeatGrid`.
 *
 * The columns belong to all rows, so one can look down a column. Where every entry is one row's
 * own (the people who applied for each position), nearly every place is empty and the grid says
 * nothing: that is a list, not this.
 *
 * Four things are never drawn alike: an entry in a zone (its shade), one where nothing is reached
 * (`none`: a dash in an empty cell), one nobody knows (`zone: null`: a question mark and no cell),
 * and a place the row has no entry for (nothing at all).
 *
 * The line above reads the cell under the pointer, a finger or the keyboard in full names, and
 * counts while none is read. A step's key reads its cell too. Keyboard: the cells are one stop, the
 * arrows move by row and column, Home and End go to the ends of the row, Ctrl+Home and Ctrl+End to
 * the first and the last cell; the steps' keys follow, each a stop of its own. Assistive tech walks
 * it as a table and hears each step once, on its key.
 *
 * Under 42rem of its own width, and with more than nine columns, the steps stand under their row.
 * What does not fit then scrolls sideways under the rows' names, which stay.
 */
export function ZoneGrid({
  label,
  zones,
  columns,
  rows,
  rowsLabel,
  detailLabel,
  valueLabel,
  summary,
  drawIn = true,
  masked: maskedProp,
  empty,
  words: wordsProp,
  className,
  ...props
}: ZoneGridProps) {
  const { messages, tag } = useLocale();
  const masked = useMasked(maskedProp);
  const reading = useMemo<ZoneReading>(() => {
    const words = {
      unknown: messages.charts.countUnknown,
      absent: messages.charts.notPart,
      reached: messages.charts.reached,
      open: messages.charts.stepsOpen,
      ...wordsProp,
    };
    const written = (value: number | string) =>
      typeof value === "number" ? formatNumber(value, { locale: tag }) : value;
    return {
      words,
      masked,
      written,
      placeSaid: (standing) => {
        if (standing.kind === "absent") return words.absent;
        if (standing.kind === "unknown") return words.unknown;
        const { value } = standing;
        const { zone } = standing.look;
        if (masked || value === undefined || zone.none) return zone.label;
        return valueLabel === undefined ? written(value) : `${valueLabel} ${written(value)}`;
      },
    };
  }, [messages, tag, wordsProp, masked, valueLabel]);
  const { words, written, placeSaid } = reading;

  const grid = useRef<HTMLDivElement>(null);
  const { pointed, release, handlers } = usePointedCell(grid);
  const [keyed, setKeyed] = useState<CellName | null>(null);
  const [stop, setStop] = useState<CellName | null>(null);
  const size = { rows: rows.length, columns: columns.length };
  const placeOf = (name: CellName | null): CellPlace | null => {
    if (!name) return null;
    const row = rows.findIndex(({ key }) => key === name.row);
    const column = columns.findIndex(({ key }) => key === name.column);
    return row < 0 || column < 0 ? null : { row, column };
  };
  // The pointer's cell first, so a pointer over the grid is read while the keys rest.
  const active = cellIn(pointed, size) ?? placeOf(keyed);
  // Where Tab comes in: the cell the keys were on last, the first one while there is none.
  const entrance = placeOf(stop) ?? { row: 0, column: 0 };
  const summaryId = useId();

  const looks = useMemo(() => zoneLooks(zones), [zones]);
  const tally = useMemo(() => tallyZones(rows, columns, looks), [rows, columns, looks]);

  // Without a figure to write, a cell writes its zone, and only what has no name in the cells is
  // left for the legend to explain. A grid in which nothing is reached has no word to write.
  const inWords = !tally.figures && tally.reached > 0;
  const legend = inWords ? tally.drawn.filter(({ zone }) => zone.none) : tally.drawn;
  const hasSteps = tally.steps > 0;
  const beside = size.columns <= (inWords ? BESIDE_WORDS : BESIDE);
  const detailed = detailLabel !== undefined;

  /** Moves the focus to a cell, or to its key, and all of it into view: `focus` leaves it half. */
  const focusAt = ({ row, column }: CellPlace) => {
    const cell = grid.current?.querySelector<HTMLElement>(
      `[data-stop][data-row="${row}"][data-column="${column}"]`,
    );
    cell?.focus({ preventScroll: true });
    cell?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Not on a step's key, and not with a key that goes back or forward in the browser.
    if (!(event.target instanceof HTMLElement) || event.target.dataset.stop === undefined) return;
    if (event.altKey || event.metaKey) return;
    const from = cellAt(event.target, event.currentTarget);
    const to = from && cellAfter(event, from, size);
    if (!to) return;
    event.preventDefault();
    release();
    focusAt(to);
  };
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.target)) return;
    const place = cellAt(event.target, event.currentTarget);
    const [row, column] = [rows[place?.row ?? -1], columns[place?.column ?? -1]];
    const name = row && column ? { row: row.key, column: column.key } : null;
    setKeyed(name);
    if (name && event.target.dataset.stop !== undefined) setStop(name);
  };

  // The line above while no cell is read. Assistive tech has it beside the grid.
  const atRest =
    summary ??
    (zones.some(({ none }) => none) && tally.all > 0 && (
      <>
        <span className="text-lg leading-none font-medium tabular-nums">
          {written(tally.reached)}
        </span>{" "}
        {messages.charts.of} {written(tally.all)} {words.reached}
        {tally.unknown > 0 && `, ${written(tally.unknown)} ${words.unknown}`}
      </>
    ));
  const openWords = hasSteps && words.open(tally.steps);
  const openSteps = (at: string) => (
    <span className={cn("flex items-center gap-1.5 whitespace-nowrap text-fg", at)}>
      <Dot className="relative -top-px" />
      {openWords}
    </span>
  );

  return (
    <figure
      data-slot="zone-grid"
      aria-label={label}
      className={cn("@container flex min-w-0 flex-col gap-3 text-sm text-fg", className)}
      {...props}
    >
      {size.rows === 0 || size.columns === 0 ? (
        <div data-slot="zone-grid-empty" className="py-6 text-center text-fg-muted">
          {empty === undefined ? messages.charts.empty : empty}
        </div>
      ) : (
        <>
          <div
            aria-hidden
            data-slot="zone-grid-head"
            className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5 @2xl:flex-nowrap"
          >
            {/* What is read stands over what is said at rest, which keeps its room, so reading a cell
                never moves the grid. */}
            <p className="grid w-full min-w-0 @2xl:w-auto @2xl:flex-1">
              <span
                className={cn(
                  "col-start-1 row-start-1 flex min-w-0 items-baseline justify-between gap-x-4 @2xl:justify-start",
                  active && "invisible",
                )}
              >
                <span data-slot="zone-grid-count" className="min-h-7 min-w-0 leading-7">
                  {atRest}
                </span>
                {hasSteps && openSteps(cn("shrink-0", beside && "@2xl:hidden"))}
              </span>
              {active && (
                // The row's name gives way first, and nothing else while it can: it is in sight,
                // while the column's may be two letters.
                <span
                  data-slot="zone-grid-readout"
                  className="col-start-1 row-start-1 flex h-7 min-w-0 leading-7"
                >
                  <span className="shrink-[99999] truncate">{rows[active.row]?.label}</span>
                  <span className="truncate">
                    , {columnName(columns[active.column])}
                    <span className="text-fg-muted">
                      {" · "}
                      {placeSaid(standingAt(rows[active.row], columns[active.column], looks))}
                    </span>
                  </span>
                </span>
              )}
            </p>
            {(legend.length > 0 || tally.unknown > 0) && (
              <p
                data-slot="zone-grid-legend"
                className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-fg-muted @2xl:max-w-3/5 @2xl:shrink-0 @2xl:justify-end @2xl:gap-x-3"
              >
                {legend.map((look) => (
                  <span key={look.zone.key} className="flex items-baseline gap-1 @2xl:gap-1.5">
                    <span
                      className={cn(
                        "relative -top-px flex h-3 w-2.5 items-center justify-center self-center rounded-[3px] text-xs/3 @2xl:w-3.5",
                        zoneFace,
                      )}
                      style={zoneStyle(look)}
                    >
                      {look.zone.none && <Dash />}
                    </span>
                    {look.zone.label}
                  </span>
                ))}
                {tally.unknown > 0 && (
                  <span className="flex gap-1 italic @2xl:gap-1.5">
                    <span>?</span>
                    {words.unknown}
                  </span>
                )}
              </p>
            )}
          </div>
          {/* The count for assistive tech, which the readout above would take away from it. */}
          <p id={summaryId} className="sr-only">
            {atRest}
          </p>

          {/* Room at the sides and under the last row for a ring, which the box would cut. A cell
              the keys go to is scrolled clear of the names and of the fade before them. */}
          <ScrollFade
            axis="x"
            edges="end"
            className="group/cells -mx-1 -mb-2 scroll-pl-[calc(var(--name-most)+1rem)] px-1 pb-2 [--name-most:7.5rem] @2xl:[--name-most:14rem]"
          >
            <div
              ref={grid}
              role="grid"
              data-slot="zone-grid-grid"
              aria-label={label}
              aria-describedby={summaryId}
              {...handlers}
              onKeyDown={onKeyDown}
              onFocus={onFocus}
              onBlur={() => setKeyed(null)}
              className={cn(
                // As wide as its cells where they are wider than the box, so the room beside the
                // last one is scrolled to as well.
                "grid min-w-min gap-x-[3px]",
                // On a narrow grid the names have what the cells leave. On a wide one the steps
                // have it, or nothing where there are none, so the cells stay with the names.
                "[--name:minmax(var(--name-most),1fr)] [--rest:_] @2xl:[--name:fit-content(var(--name-most))]",
                // The detail has a column of its own only where it does not follow the name.
                "[--detail:_]",
                detailed && "@2xl:[--detail:max-content]",
                // A cell in words is a container and has no width of its own.
                inWords ? "[--cell:minmax(3.5rem,8.5rem)]" : "[--cell:max-content]",
                size.columns > BESIDE
                  ? // Many cells share the whole width, so the last one ends with the lines.
                    inWords
                    ? "@2xl:[--cell:minmax(3.5rem,1fr)]"
                    : "@2xl:[--cell:minmax(max-content,1fr)]"
                  : [
                      !inWords && "@2xl:[--cell:minmax(max-content,2.75rem)]",
                      beside && hasSteps
                        ? "@2xl:[--rest:minmax(11rem,1fr)]"
                        : "@2xl:[--rest:minmax(0,1fr)]",
                    ],
              )}
              style={{
                gridTemplateColumns: `var(--name) var(--detail) repeat(${size.columns}, var(--cell)) var(--rest)`,
              }}
            >
              <div
                role="row"
                className={cn(
                  "col-span-full grid grid-cols-subgrid items-end text-fg-muted after:border-line",
                  stuckRule,
                )}
              >
                <span role="columnheader" className={stuckName}>
                  {rowsLabel ?? <span className="sr-only">{messages.charts.row}</span>}
                  {detailed && <span className="@2xl:hidden"> · {detailLabel}</span>}
                </span>
                {detailed && (
                  <span role="columnheader" className={detailCell}>
                    {detailLabel}
                  </span>
                )}
                {columns.map((column, columnIndex) => (
                  <span
                    key={column.key}
                    role="columnheader"
                    className={cn(
                      "relative min-w-0 text-center text-balance wrap-break-word transition-colors spring-snap",
                      active?.column === columnIndex && "text-fg",
                    )}
                  >
                    <span aria-hidden={column.name === undefined ? undefined : true}>
                      {column.label}
                    </span>
                    {column.name !== undefined && <span className="sr-only">{column.name}</span>}
                  </span>
                ))}
                {hasSteps && (
                  <span
                    role="columnheader"
                    className={beside ? "@max-2xl:sr-only @2xl:pl-6" : "sr-only"}
                  >
                    {openSteps("")}
                  </span>
                )}
              </div>
              {rows.map((row, rowIndex) => (
                <ZoneGridLine
                  key={row.key}
                  row={row}
                  rowIndex={rowIndex}
                  columns={columns}
                  looks={looks}
                  reading={reading}
                  inWords={inWords}
                  detailed={detailed}
                  beside={beside}
                  hasSteps={hasSteps}
                  drawIn={drawIn}
                  read={active?.row === rowIndex ? active.column : undefined}
                  stop={entrance.row === rowIndex ? entrance.column : undefined}
                />
              ))}
            </div>
          </ScrollFade>
        </>
      )}
    </figure>
  );
}
