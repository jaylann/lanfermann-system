"use client";

import {
  type ComponentProps,
  type CSSProperties,
  Fragment,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { HeatLegend } from "@/components/heatmap/heat-legend";
import {
  heatStepBounds,
  heatStepColor,
  heatStepOf,
  heatStepTextColor,
} from "@/components/heatmap/heat-scale";
import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { useAmount } from "@/internal/chart/amount";
import { forcedBox, forcedCurrent } from "@/internal/chart/forced-colors";
import { useSaid } from "@/internal/chart/use-details";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

export type HeatGridRow = {
  /** Tells the row apart; unique in the grid. */
  key: string;
  /** The row's name at its start, short: „Mo“, „2. Nov.“. */
  label: string;
  /**
   * A second fact in the row's head, quieter, at its end before the cells: the visitors of a
   * cohort („184“). Left out while the grid is masked.
   */
  detail?: string;
  /**
   * The row's name in full, for the readout and the hidden table: „Montag“, „Montag, 2. November,
   * 184 Besucher“. Say the `detail` here as well. `label` when left out, and for a row with a
   * `detail` while the grid is masked, so that the figure in its full name is hidden too.
   */
  name?: string;
  /**
   * One value per column, in the columns' order. `null`, a value left out and one that is no
   * number (`NaN`) is a cell that cannot be counted yet: blank with a dashed edge. Nought is a
   * count, the trough.
   */
  values: readonly (number | null)[];
};

export type HeatGridColumn = {
  /** Tells the column apart; unique in the grid. */
  key: string;
  /**
   * The column's name over it, short: „7“, „14“. Empty for a column left unnamed so the names
   * fit (every hour but every third).
   */
  label: string;
  /**
   * The column's name in full, for the readout and the hidden table: „Tag 7“, „14 Uhr“. Give it
   * where `label` is empty. `label` when left out.
   */
  name?: string;
};

/** The words a `HeatGrid` says on its own (`words`). */
export type HeatGridWords = {
  /** What assistive tech calls the grid: „Diagramm“. */
  chart: string;
  /** How its keyboard is explained after its name. */
  hint: string;
  /** Before the cell with the most, on the line above while nothing is read: „Am meisten“. */
  most: string;
  /** What a cell that cannot be counted yet says: „Noch offen“. */
  notYet: string;
};

export type HeatGridProps = Omit<ComponentProps<"figure">, "children"> & {
  /** What the grid shows, in a few words: its accessible name and the name of its table. */
  label: string;
  /** The rows, top to bottom, each with its values. */
  rows: readonly HeatGridRow[];
  /** The columns, left to right. */
  columns: readonly HeatGridColumn[];
  /**
   * What the rows are („Erster Besuch“, „Wochentag“): stands over the rows' names and heads them
   * in the hidden table. „Zeile“ in the table when left out, nothing over the names.
   */
  rowsLabel?: string;
  /**
   * What the line above says while no cell is read: „Im Schnitt kam ein Drittel nach einem Tag
   * wieder.“ The cell with the most when left out („Am meisten: Montag, 14 Uhr · 37 Besucher“).
   * Your words, which a masked grid cannot hide: leave a figure out of them while it is masked.
   */
  summary?: string;
  /** What is counted, for the readout and the table: `{ one: "Besucher", other: "Besucher" }`. */
  unit?: { one: string; other: string };
  /** How values are written, as `Intl.NumberFormat` options: `{ style: "percent" }` for shares. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /**
   * The hue the steps run to. `accent` (the default) runs from the trough to Indigo; `neutral`
   * runs to the text colour, for a page where Indigo is spent.
   */
  tone?: "accent" | "neutral";
  /** The words at the two ends of the scale. */
  scaleLabels?: [less: string, more: string];
  /**
   * Whether each cell writes its value where it has room for it (the default). The grid hides
   * every value at once when the cells are too narrow for the longest of them, so no cell is
   * left blank beside one that shows; a value longer than eight characters is never written.
   * Off for a grid of many small cells, a week by hour. A masked grid writes none.
   */
  cellValues?: boolean;
  /**
   * Whether the columns come in one after another, left to right, where the grid first shows
   * (the default, as every chart draws itself in). Off under reduced motion.
   */
  drawIn?: boolean;
  /**
   * Whether the amounts are hidden: glyphs stand in their place and assistive tech hears
   * „Ausgeblendet“, while the cells keep their colours. So the grid still tells when much
   * happened, and nothing tells how much. Left out, it follows the nearest `MaskProvider`. The
   * `summary`, the names and the `scaleLabels` are your words: leave a figure out of them while
   * the grid is masked.
   */
  masked?: boolean;
  /**
   * The grid's own words, for one grid worded without a `LocaleProvider`. Each one left out is
   * the provider's. (The ends of the scale are `scaleLabels`.)
   */
  words?: Partial<HeatGridWords>;
};

/**
 * The cell width from which values are written, by the length of the longest one in
 * characters (a digit is 1ch): its own length and room at the sides. Written out, so Tailwind
 * finds every class. A grid whose longest value is longer than the last writes none: it would
 * be cut at both ends.
 */
const ROOM = [
  "@min-[2.5ch]:visible",
  "@min-[3.5ch]:visible",
  "@min-[4.5ch]:visible",
  "@min-[5.5ch]:visible",
  "@min-[6.5ch]:visible",
  "@min-[7.5ch]:visible",
  "@min-[8.5ch]:visible",
  "@min-[9.5ch]:visible",
] as const;

type Place = { row: number; column: number };

/**
 * A grid of amounts by two things the caller names, one hue from the empty trough to its full
 * strength in five steps: visitors by weekday and hour (`weekByHour`), who came back on each
 * day after their first visit (a row per day of first visits, a column per day after). For a
 * stretch of days in weeks use a `Heatmap`; for amounts over time a `TimeSeriesChart`.
 *
 * The line above reads the cell under the pointer or the keyboard, and names the cell with the
 * most while nothing is read (or says `summary`); the scale stands at its end, or under it on a
 * phone, and the figure ends with the grid's last row. A cell that cannot be counted yet is blank
 * with a dashed edge, apart from nought. Keyboard: the grid is one stop, the arrows move by row
 * and column, Home and End go to the ends of the row, Ctrl+Home and Ctrl+End to the first and
 * the last cell, Escape leaves the cell; each cell is said aloud, and a hidden table carries
 * every value.
 *
 * Word the rows and columns short where they stand and in full in `name`: the full names are
 * what the readout and assistive tech say.
 */
export function HeatGrid({
  label,
  rows,
  columns,
  rowsLabel,
  summary,
  unit,
  format,
  locale,
  tone = "accent",
  scaleLabels,
  cellValues = true,
  drawIn = true,
  masked: maskedProp,
  words: wordsProp,
  className,
  ...props
}: HeatGridProps) {
  const { messages, tag } = useLocale();
  const words: HeatGridWords = {
    chart: messages.charts.chart,
    hint: messages.charts.hintCells,
    most: messages.charts.most,
    notYet: messages.charts.notYet,
    ...wordsProp,
  };
  const written = useAmount(unit, format, locale ?? tag);
  const masked = useMasked(maskedProp);
  const grid = useRef<HTMLDivElement>(null);
  const [pointed, setPointed] = useState<Place | null>(null);
  const [keyed, setKeyed] = useState<Place | null>(null);
  const [touched, setTouched] = useState(false);
  const [said, setSaid] = useSaid(masked);

  const valueAt = (row: number, column: number): number | null => {
    const value = rows[row]?.values[column];
    return value == null || !Number.isFinite(value) ? null : value;
  };

  const bounds = useMemo(
    () => heatStepBounds(rows.flatMap((row) => row.values.slice(0, columns.length))),
    [rows, columns.length],
  );

  // The cell with the most, the first of them where several share it.
  const peak = useMemo(() => {
    let most: (Place & { value: number }) | null = null;
    for (const [row, { values }] of rows.entries()) {
      for (const [column, value] of values.slice(0, columns.length).entries()) {
        if (value == null || !Number.isFinite(value) || value <= 0) continue;
        if (!most || value > most.value) most = { row, column, value };
      }
    }
    return most;
  }, [rows, columns.length]);

  const inGrid = (place: Place | null) =>
    place !== null && place.row < rows.length && place.column < columns.length ? place : null;
  // The pointer's cell first, so a pointer over the grid is read while the keys rest.
  const active = inGrid(pointed) ?? inGrid(keyed);

  const rowName = (index: number) => {
    const row = rows[index];
    // The full name says the row's `detail`, a figure: masked, the short one stands for it.
    const full = masked && row?.detail !== undefined ? undefined : row?.name;
    return full ?? row?.label ?? "";
  };
  const columnName = (column: number) => columns[column]?.name ?? columns[column]?.label ?? "";
  const valueSaid = (value: number | null) => {
    if (value === null) return words.notYet;
    return masked ? messages.masked.hidden : written.amount(value);
  };
  const sentence = ({ row, column }: Place) =>
    `${rowName(row)}, ${columnName(column)}: ${valueSaid(valueAt(row, column))}`;

  // What a cell would write: nothing for nought (the trough says it) or a cell not counted yet.
  const textOf = (value: number | null) =>
    value !== null && value !== 0 ? written.value(value) : null;
  // Masked, no cell writes one: its colour stays, and not even the longest value's length is told.
  let longest = 0;
  if (cellValues && !masked) {
    for (let row = 0; row < rows.length; row++) {
      for (let column = 0; column < columns.length; column++) {
        const text = textOf(valueAt(row, column));
        if (text !== null) longest = Math.max(longest, [...text].length);
      }
    }
  }
  // The class that shows a value from the width the longest needs; none past the table.
  const room = longest > 0 ? ROOM[longest - 1] : undefined;
  const cellText = (value: number | null) => (room ? textOf(value) : null);

  // A cell read by a touch stays read until the next touch elsewhere.
  useEffect(() => {
    if (!touched) return;
    const away = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && grid.current?.contains(event.target)) return;
      setPointed(null);
      setTouched(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [touched]);

  const placeOf = (event: PointerEvent<HTMLElement>): Place | null => {
    if (!(event.target instanceof Element)) return null;
    const cell = event.target.closest<HTMLElement>("[data-row][data-column]");
    if (!cell) return null;
    const row = Number(cell.dataset.row);
    const column = Number(cell.dataset.column);
    return Number.isInteger(row) && Number.isInteger(column) ? { row, column } : null;
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const place = placeOf(event);
    if (!place || (pointed?.row === place.row && pointed.column === place.column)) return;
    setPointed(place);
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    const place = placeOf(event);
    if (!place) return;
    setPointed(place);
    setTouched(true);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (rows.length === 0 || columns.length === 0) return;
    const lastRow = rows.length - 1;
    const lastColumn = columns.length - 1;
    const from = inGrid(keyed);
    const row = from?.row ?? 0;
    const column = from?.column ?? 0;
    let to: Place;
    switch (event.key) {
      // The first key stands on the first cell; after that, each moves one.
      case "ArrowUp":
        to = { row: from ? Math.max(0, row - 1) : 0, column };
        break;
      case "ArrowDown":
        to = { row: from ? Math.min(lastRow, row + 1) : 0, column };
        break;
      case "ArrowLeft":
        to = { row, column: from ? Math.max(0, column - 1) : 0 };
        break;
      case "ArrowRight":
        to = { row, column: from ? Math.min(lastColumn, column + 1) : 0 };
        break;
      case "Home":
        to = event.ctrlKey ? { row: 0, column: 0 } : { row, column: 0 };
        break;
      case "End":
        to = event.ctrlKey ? { row: lastRow, column: lastColumn } : { row, column: lastColumn };
        break;
      case "Escape":
        if (!from) return;
        event.preventDefault();
        setKeyed(null);
        // Emptied, so a cell is said again when the reader comes back to it: a line that has
        // not changed is not announced.
        setSaid("");
        return;
      default:
        return;
    }
    event.preventDefault();
    setPointed(null);
    setKeyed(to);
    setSaid(sentence(to));
  };

  const read = active ?? (summary === undefined ? peak : null);
  const readValue = read ? valueAt(read.row, read.column) : null;

  return (
    <figure
      data-slot="heat-grid"
      aria-label={label}
      className={cn("flex min-w-0 flex-col gap-3", className)}
      {...props}
    >
      {/* The line above: the readout, and the scale at its end (the hub's). Where the two do not
          fit one line (a head narrower than 32rem, a phone), the scale stands on a line of its
          own under the readout, at its start. Decided by the head's width, never by what the
          readout says, so reading a longer cell never moves the grid. */}
      <div data-slot="heat-grid-head" className="@container min-w-0">
        <div className="flex flex-col items-start gap-x-4 gap-y-1 @lg:flex-row @lg:items-center @lg:justify-between">
          {/* The cell being read, else the one with the most or the summary. */}
          <p
            aria-hidden
            data-slot="heat-grid-readout"
            className="flex min-h-5 max-w-full min-w-0 items-center gap-x-2 text-sm whitespace-nowrap"
          >
            {read ? (
              <>
                <span
                  className={cn(
                    "size-2.5 shrink-0 rounded-[3px]",
                    readValue === null ? "border border-dashed border-line" : forcedBox.kept,
                  )}
                  style={
                    readValue === null
                      ? undefined
                      : { backgroundColor: heatStepColor(heatStepOf(readValue, bounds), tone) }
                  }
                />
                {/* One line on any width: the place gives way, the value stays. */}
                <span className="min-w-0 truncate text-fg">
                  {active ? "" : `${words.most}: `}
                  {rowName(read.row)}, {columnName(read.column)}
                </span>
                <span className="shrink-0 text-fg-muted tabular-nums">
                  {"· "}
                  {masked && readValue !== null ? (
                    <>
                      <MaskedValue unit={maskUnit(locale ?? tag, format)} />
                      {unit && ` ${unit.other}`}
                    </>
                  ) : (
                    valueSaid(readValue)
                  )}
                </span>
              </>
            ) : (
              <span className="min-w-0 truncate text-fg-muted">{summary}</span>
            )}
          </p>
          {/* The scale: from nothing to the busiest quarter. */}
          <HeatLegend className="shrink-0" labels={scaleLabels} tone={tone} />
        </div>
      </div>

      <div
        ref={grid}
        data-slot="heat-grid-grid"
        role="group"
        aria-roledescription={words.chart}
        aria-label={`${label}. ${words.hint}`}
        tabIndex={rows.length > 0 && columns.length > 0 ? 0 : undefined}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerLeave={(event) => event.pointerType === "mouse" && setPointed(null)}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setKeyed(null);
          setSaid("");
        }}
        className={cn(
          "grid min-w-0 gap-[3px]",
          "rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
        )}
        style={{
          gridTemplateColumns:
            columns.length > 0 ? `auto repeat(${columns.length}, minmax(0, 1fr))` : "auto",
        }}
      >
        <span
          aria-hidden
          className="max-w-32 self-end truncate pr-2 pb-1 text-xs text-fg-muted sm:max-w-48"
        >
          {rowsLabel}
        </span>
        {columns.map((column) => (
          <span
            key={column.key}
            aria-hidden
            className="self-end justify-self-center pb-1 text-xs leading-none whitespace-nowrap text-fg-muted tabular-nums"
          >
            {column.label}
          </span>
        ))}

        {rows.map((row, rowIndex) => (
          <Fragment key={row.key}>
            <span
              aria-hidden
              className="flex max-w-32 items-baseline justify-between gap-3 self-center pr-2 text-xs whitespace-nowrap text-fg-muted sm:max-w-48"
            >
              {/* A long name is cut here; the readout and the table say it in full. */}
              <span className="min-w-0 truncate">{row.label}</span>
              {row.detail !== undefined && !masked && (
                <span className="shrink-0 tabular-nums">{row.detail}</span>
              )}
            </span>
            {columns.map((column, columnIndex) => {
              const value = valueAt(rowIndex, columnIndex);
              const step = value === null ? 0 : heatStepOf(value, bounds);
              const current = active?.row === rowIndex && active.column === columnIndex;
              const text = cellText(value);
              return (
                <span
                  key={column.key}
                  aria-hidden
                  data-row={rowIndex}
                  data-column={columnIndex}
                  data-step={value === null ? undefined : step}
                  data-empty={value === null ? "" : undefined}
                  data-current={current ? "" : undefined}
                  className={cn(
                    "@container flex h-7 min-w-0 items-center justify-center overflow-hidden rounded-[3px] text-xs text-fg tabular-nums",
                    "outline-offset-1 data-current:outline-2 data-current:outline-fg",
                    // In forced colours a cell keeps its step's colour, and the text chosen
                    // for it, inside an edge; one that cannot be counted keeps its dashes.
                    value === null ? "border border-dashed border-line" : forcedBox.kept,
                    forcedCurrent,
                    drawIn && "chart-cell-in",
                  )}
                  style={
                    {
                      backgroundColor: value === null ? undefined : heatStepColor(step, tone),
                      color: step > 0 ? heatStepTextColor(step, tone) : undefined,
                      "--chart-cell-at":
                        columns.length > 1 ? columnIndex / (columns.length - 1) : 0,
                    } as CSSProperties
                  }
                >
                  {text !== null && <span className={cn("invisible", room)}>{text}</span>}
                </span>
              );
            })}
          </Fragment>
        ))}
      </div>

      {/* Hidden by a box around it, as a table's caption would leak in Safari. */}
      <div className="sr-only">
        <table aria-label={label}>
          <thead>
            <tr>
              <th scope="col">{rowsLabel ?? messages.charts.row}</th>
              {columns.map((column, columnIndex) => (
                <th key={column.key} scope="col">
                  {columnName(columnIndex)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={row.key}>
                <th scope="row">{rowName(rowIndex)}</th>
                {columns.map((column, columnIndex) => (
                  <td key={column.key}>{valueSaid(valueAt(rowIndex, columnIndex))}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </figure>
  );
}
