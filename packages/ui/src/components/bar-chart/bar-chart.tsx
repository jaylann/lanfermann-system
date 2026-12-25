"use client";

import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useMemo,
  useRef,
  useState,
} from "react";

import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { AXIS_GLYPHS, AxisLabels, AxisLines, useAxisTicks } from "@/internal/chart/axis";
import { axisGrid, axisSizer, useAxisColumn } from "@/internal/chart/axis-column";
import {
  type ChartDetail,
  foldDetails,
  sayDetails,
  sayParts,
  widestOf,
} from "@/internal/chart/details";
import { forcedBand, forcedColumn, forcedRule, markInkOf } from "@/internal/chart/forced-colors";
import {
  axisFormat,
  chartFormat,
  type ChartFormatFunction,
  type ChartNumberFormat,
  writesWhole,
} from "@/internal/chart/format";
import { aboveAlong, lane, laneAt } from "@/internal/chart/lane";
import { ChartLegend, type LegendItem } from "@/internal/chart/legend";
import { Readout, type ReadoutContent, type ReadoutRow } from "@/internal/chart/readout";
import { bands, extent, linesFor, share, valueAxis } from "@/internal/chart/scale";
import { type SeriesColor, seriesPaintOf } from "@/internal/chart/series-color";
import { stackReading } from "@/internal/chart/stack";
import { useDetails, useReadoutPlace, useSaid } from "@/internal/chart/use-details";
import { useLive } from "@/internal/presence";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

export type BarChartSeries<Row> = {
  /** The field of a row that holds this series' value. */
  key: keyof Row & string;
  label: string;
  /**
   * The colour this series wears wherever it stands: one of the six series colours, or `muted`
   * for a remainder. Without it the place decides (the first is 1, the second 2), or `tone`
   * for a single series. Name the colour of every series of a chart, or of none.
   */
  color?: SeriesColor;
};

export type BarChartActive<Row> = { index: number; row: Row };

export type BarChartProps<Row> = Omit<ComponentProps<"figure">, "children"> & {
  /**
   * One row per category, in the order they stand. A value nobody counted is `null` (or no field,
   * or no number): it is no 0, has a mark in its column's place and is said in words
   * (`words.quiet`, „Kein Wert“). In a stack a field left out beside parts that have a value is a
   * part that was not there, nought, since rows put together from a list of parts lack it; say
   * `null` where nobody counted that part. Its stack is then read without a sum.
   */
  data: readonly Row[];
  /** The field that names a row's category. */
  x: keyof Row & string;
  series: readonly BarChartSeries<Row>[];
  /** What the chart shows, in a few words: its accessible name and its table's caption. */
  label: string;
  /** How a category is written under its bars; its field as text when left out. */
  categoryLabel?: (row: Row) => string;
  /** Several series side by side (`grouped`) or on each other as parts of a whole (`stacked`). */
  layout?: "grouped" | "stacked";
  /**
   * Whether the names of several series stand over the plot, each a key that hides its series.
   * Leave them out (`false`) only where the page names every series in its colour right beside the
   * chart (a `SeriesSwatch`, with its sum): the reader has no other key to the colours at rest. No
   * series can be hidden then, and the readout and the table still name each.
   */
  legend?: boolean;
  /**
   * The colour of a single series: the text colour, or Indigo for the one chart a view is
   * about. A series that names its own `color` wears that instead.
   */
  tone?: "neutral" | "accent";
  /**
   * How values are written: `Intl.NumberFormat` options, bands of them by size
   * (`ChartNumberFormat`) for values that span orders of magnitude („0,000001 $“ beside
   * „1,50 $“), or a function that writes one amount as text (`ChartFormatFunction`, which says what
   * it gives up). The function gets the chart's locale as the kit's own take it, so „2,5 s“ is
   * `format={formatDuration}`. The value axis takes the last band's, or the function. A Server
   * Component can't hand one over.
   */
  format?: ChartNumberFormat | ChartFormatFunction;
  /**
   * Whether the values are whole numbers (visitors, orders, requests): the axis then marks
   * whole numbers only, so a quiet minute's top of 1 reads 0 and 1, not quarters. On where
   * `format` writes no decimals (`maximumFractionDigits: 0`, not a percent; a function that writes
   * a half like a whole). A `step` wins over it.
   */
  integer?: boolean;
  /**
   * The distance between two lines of the value axis, where the chart's own round step does
   * not suit: `step={2}` for orders that should read in twos, `step={0.5}` for half stars. The
   * lines stand on its multiples, from the one at or below zero (or the lowest value) to the
   * first one at or above the highest, in the values' own unit (for shares, `step={0.1}` is
   * lines at 10 %). It wins over `integer`. A step that is not a positive number, or one so
   * fine that its lines would stand closer than 24px, is ignored: the chart picks its own.
   */
  step?: number;
  locale?: string;
  /** The height of the plot in px. */
  height?: number;
  /**
   * Whether a readout names the values of the category under the pointer. Of a stack it names
   * only the parts that hold something there: one that `format` writes as nought („0,00 $“,
   * also for 0.004) has no line. Two or more parts are followed by the sum, one part stands
   * alone, and where none is left the sum stands alone. The sum is that of every part, so it
   * can be a rounding step above the lines. The keyboard's announcement says the same; side by
   * side (`grouped`) every series is named, and the table behind the chart keeps every value.
   */
  readout?: boolean;
  /**
   * Lines of your own under a category's values: facts no column draws, such as who a day's
   * messages came from, or how many of them failed (`tone`). The readout lists them after
   * the series and the sum; the keyboard's announcement and the table behind the
   * chart name every one. Put the most important first: the readout shows about eight and
   * counts the rest in one line („3 weitere“), though never one with a `tone`. It keeps one
   * width along the whole chart, also over a category without any. Where half the plot does not
   * hold it (a phone, a small card), it stands above the plot and covers what is there while it
   * shows: a heading, a figure. A category without any gives an empty list, or nothing.
   */
  details?: (row: Row) => readonly ChartDetail[] | undefined;
  onActiveChange?: (active: BarChartActive<Row> | null) => void;
  /** Whether the bars rise out of their baseline where the chart first shows. */
  drawIn?: boolean;
  /** Data is being fetched again: the chart keeps its picture, quieter. */
  pending?: boolean;
  /**
   * Whether the numbers are hidden: glyphs stand in their place and assistive tech hears
   * „Ausgeblendet“, while the columns keep their heights. So the shape still says how the categories
   * compare, and nothing says how large they are. Left out, it follows the nearest
   * `MaskProvider`. The labels of `details` are your words: leave a figure out of them while the
   * chart is masked.
   */
  masked?: boolean;
  /**
   * What stands in the plot where it has no value to draw: no data, or categories nobody counted
   * anything in. No axis is drawn behind it, and there is nothing to read or to walk.
   */
  empty?: ReactNode;
  /**
   * The chart's own words, for one chart worded without a `LocaleProvider`: what assistive
   * tech calls the plot (`chart`), how its keyboard is explained after the name (`hint`), the
   * sum of a stack in the readout (`total`), what stands in the place of a value nobody counted
   * (`quiet`) and the heads of the table's first column (`category`) and of its last, for your
   * own lines (`details`). Each one left out is the provider's.
   */
  words?: Partial<BarChartWords>;
};

/** The words a `BarChart` says on its own (`words`). */
export type BarChartWords = {
  chart: string;
  hint: string;
  total: string;
  /** What stands for a value nobody counted; the provider's („Kein Wert“) where it is left out. */
  quiet?: string;
  category: string;
  details: string;
};

/** A row's value, or `null` where it holds no number, as a time chart reads its gaps. */
const value = (row: unknown, key: string): number | null => {
  const raw = (row as Record<string, unknown>)[key];
  if (raw === null || raw === undefined || raw === "") return null;
  const number = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(number) ? number : null;
};

/**
 * In the place of a value nobody counted: the line at the foot breaks into dots, as a gap breaks
 * the line of a time chart, and runs on solid under a 0. It has no height, which would be read as an
 * amount, and stays quiet where many categories in a row have none. `over` the counted parts of a
 * stack the dots stand by themselves: one more belongs there, nobody knows how high.
 */
function NoValue({
  at,
  over = false,
  queue,
}: {
  at: number;
  over?: boolean;
  /** The place in the draw-in of the column it stands over, which it waits for. */
  queue?: number;
}) {
  return (
    <span
      data-slot="bar-chart-no-value"
      aria-hidden
      className={cn(
        "absolute inset-x-0 h-1",
        over ? "-translate-y-px" : "translate-y-1/2 bg-(--chart-gap)",
        queue !== undefined && "chart-risen",
      )}
      style={{ bottom: `${at * 100}%`, "--chart-grow-index": queue } as CSSProperties}
    >
      <span
        className={cn(
          "absolute inset-x-0 top-px h-0.5 bg-line",
          "mask-round mask-[radial-gradient(circle_closest-side,black_95%,transparent)] mask-size-[5px_2px]",
          forcedRule,
        )}
      />
    </span>
  );
}

/** Whether nobody counted anything in a category. */
const isGap = (amounts: readonly (number | null)[]) => amounts.every((part) => part === null);

/** The runs of categories in a row that are marked: where each begins and how many it is long. */
function runsOf(marked: readonly boolean[]) {
  const runs: { from: number; count: number }[] = [];
  marked.forEach((own, index) => {
    if (!own) return;
    if (marked[index - 1]) runs.at(-1)!.count += 1;
    else runs.push({ from: index, count: 1 });
  });
  return runs;
}

/** The corner of a column in px (`rounded-t-xs`), or a little more: from here on down it is square. */
const CORNER = 5;

/** The gap between two parts of a stack in px. */
const GAP = 2;

/** The amounts of a stack that are drawn, on each other: nothing below nought, nor what is none. */
const heights = (amounts: readonly (number | null)[]) =>
  amounts.map((part) => Math.max(0, part ?? 0));

const sumOf = (amounts: readonly (number | null)[]) =>
  heights(amounts).reduce((sum, part) => sum + part, 0);

/**
 * The columns of a stack, lowest part first. Each reaches down to the foot and up to the sum at its
 * top, a lower one in front of the higher (`order`). The highest part that holds something ends the
 * column, `under` is how far below that a part ends, and every lower one opens a gap at its own top.
 * Only a part that is higher than its gap has one (`unit` is how many px one of the axis is): that of
 * a thinner one, or of nought, would cut the line at the foot, or widen the gap below it.
 */
function stackColumns(amounts: readonly (number | null)[], unit: number) {
  const parts = heights(amounts);
  const total = sumOf(amounts);
  const last = parts.findLastIndex((part) => part > 0);
  let sum = 0;
  return parts.map((part, place) => {
    sum += part;
    return {
      height: part > 0 ? sum : 0,
      under: total - sum,
      gap: part * unit > GAP && place < last,
      order: parts.length - place,
    };
  });
}

/**
 * Amounts by category: revenue by month, quotes by state, hours by person. A column per
 * category and series, all from one baseline, so they compare by height. With several series
 * the columns stand side by side (`grouped`), or on each other where they are parts of one
 * whole (`stacked`, positive amounts only), divided by a 2px gap of the ground.
 *
 * For things ranked by one amount use a `BarList`; for a measure that runs over time, a
 * `TimeSeriesChart`. Keyboard: the plot is one stop, the arrows walk the categories.
 */
export function BarChart<Row>({
  data,
  x,
  series,
  label,
  categoryLabel,
  layout = "grouped",
  legend = true,
  tone = "neutral",
  format,
  integer: integerProp,
  step,
  locale,
  height = 240,
  readout = true,
  details,
  onActiveChange,
  drawIn = true,
  pending = false,
  masked: maskedProp,
  empty,
  words: wordsProp,
  className,
  style,
  ...props
}: BarChartProps<Row>) {
  const { messages, tag } = useLocale();
  const words: Required<BarChartWords> = {
    chart: messages.charts.chart,
    hint: messages.charts.hintValues,
    total: messages.charts.total,
    quiet: messages.charts.quiet,
    category: messages.charts.category,
    details: messages.charts.details,
    ...wordsProp,
  };
  const live = useLive();
  const { grid: axisGridRef, sizer: axisSizerRef } = useAxisColumn<
    HTMLDivElement,
    HTMLDivElement
  >();
  const numbers = chartFormat(locale ?? tag, format);
  const integer = integerProp ?? writesWhole(format, locale ?? tag);
  const masked = useMasked(maskedProp);
  const unit = maskUnit(locale ?? tag, axisFormat(format));
  /** A figure as it is said and written: not at all while the chart is masked. */
  const written = (number: number | null) =>
    number === null ? words.quiet : masked ? messages.masked.hidden : numbers.value(number);
  const lines = useDetails(data, details, { locale: locale ?? tag, format, masked });
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const [active, setActive] = useState<{
    index: number;
    shown: boolean;
    entry: number;
    /** The way the reader went to it, for the readout's swap. */
    way: 1 | -1;
  } | null>(null);
  const [said, setSaid] = useSaid(masked);
  const finger = useRef<number | null>(null);

  // Without a legend there is no way to bring a series back: all show, whatever was hidden before.
  const keyed = legend && series.length > 1;
  const shown = series.filter((entry) => !keyed || !hidden.has(entry.key));
  const stacked = layout === "stacked" && shown.length > 1;
  const colorOf = (entry: BarChartSeries<Row>) =>
    entry.color === undefined && series.length === 1
      ? tone === "accent"
        ? "var(--lf-series-1)"
        : "var(--lf-text)"
      : seriesPaintOf(entry.color, series.indexOf(entry)).fill;
  // In forced colours one series is the text colour; several keep theirs, each with an edge
  // (a column only at its value's end, `forcedColumn`).
  const ink = markInkOf(series.length > 1);
  const nameOf = (row: Row) => {
    if (categoryLabel) return categoryLabel(row);
    const raw = (row as Record<string, unknown>)[x];
    return typeof raw === "string" || typeof raw === "number" ? String(raw) : "";
  };

  /** What a series counted in a row, `null` where nobody did; see `data` for a stack's parts. */
  const amount = (row: Row, { key }: BarChartSeries<Row>): number | null => {
    const own = value(row, key);
    if (own !== null || layout !== "stacked" || row[key] !== undefined) return own;
    return series.some((entry) => value(row, entry.key) !== null) ? 0 : null;
  };
  const counted = data.some((row) => series.some((entry) => amount(row, entry) !== null));

  const axis = useMemo(() => {
    const values: (number | null)[] = [];
    for (const row of data) {
      const amounts = shown.map((entry) => amount(row, entry));
      if (stacked)
        values.push(amounts.reduce<number>((sum, part) => sum + Math.max(0, part ?? 0), 0));
      else values.push(...amounts);
    }
    return valueAxis(extent(values), {
      zero: true,
      count: height < 160 ? 3 : 4,
      integer,
      step,
      maxLines: linesFor(height),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, series, hidden, keyed, layout, height, integer, step]);
  const up = (number: number) => share(number, axis.domain);
  const ticks = useAxisTicks(axis.ticks, axis.domain);
  const axisLabel = numbers.axisFor(axis.ticks);
  const zero = up(0);
  /** How many px of the plot one of the axis is. */
  const unitHeight = height / (axis.domain[1] - axis.domain[0]);
  const gaps = runsOf(data.map((row) => isGap(shown.map((entry) => amount(row, entry)))));
  const slots = bands(data.length, data.length > 16 ? 0.25 : 0.35);

  // --- the category under the pointer ---------------------------------------------------------

  // Where nobody counted anything there is no category to read: the plot holds a sentence.
  const current = counted && active && data[active.index] ? active : null;
  const activeIndex = current?.shown ? current.index : null;

  const rowsOf = (index: number): ReadoutRow[] => {
    const row = data[index]!;
    // Of a stack only the parts that are not written as nought are named, and the sum unless
    // one part alone is left. Side by side every series is named: its column is a place.
    const stack = stacked
      ? stackReading(shown, (entry) => amount(row, entry), numbers.value)
      : null;
    /** What stands for a figure, or the words where there is none. */
    const said = (number: number | null) => ({
      value: written(number),
      quiet: number === null,
      masked: masked && number !== null ? unit : undefined,
    });
    const rows: ReadoutRow[] = (stack?.parts ?? shown).map((entry) => ({
      key: entry.key,
      color: colorOf(entry),
      mark: "swatch",
      ...said(amount(row, entry)),
      label: entry.label,
      forced: ink,
    }));
    if (stack?.summed) {
      rows.push({
        key: "__summe",
        color: "transparent",
        mark: "swatch",
        ...said(stack.total),
        label: words.total,
      });
    }
    return rows;
  };

  // What the readout says of a category; with lines of the caller's it keeps room for them all.
  const contentOf = (index: number): ReadoutContent => ({
    title: nameOf(data[index]!),
    rows: rowsOf(index),
    details: lines && foldDetails(lines[index]!, messages.charts.others),
  });
  const reached = current !== null;
  const widest = useMemo(
    () => (lines && reached ? widestOf(data.map((_, index) => contentOf(index))) : undefined),
    // Every text it reads; `lines` changes with the rows, the format, the language and `masked`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      reached,
      lines,
      series,
      hidden,
      keyed,
      layout,
      x,
      categoryLabel,
      messages,
      words.total,
      words.quiet,
    ],
  );
  // The band in the middle of an odd number leaves the least room, the bands after it.
  const { plot, reach, fit, above } = useReadoutPlace(
    details !== undefined,
    Math.floor(data.length / 2) / data.length,
  );

  const show = (index: number, keyboard = false) => {
    if (activeIndex !== index) onActiveChange?.({ index, row: data[index]! });
    reach();
    setActive((old) => ({
      index,
      shown: true,
      entry: old?.shown ? old.entry : (old?.entry ?? 0) + 1,
      way: old?.shown && index < old.index ? -1 : 1,
    }));
    if (keyboard) {
      // Words in the place of a figure stand after a colon.
      const values = rowsOf(index).map((row) => `${row.label}${row.quiet ? ":" : ""} ${row.value}`);
      const own = sayDetails(lines?.[index] ?? []);
      setSaid(sayParts([`${nameOf(data[index]!)}: ${values.join(", ")}`, own]));
    }
  };
  const hide = () => {
    if (activeIndex !== null) onActiveChange?.(null);
    setActive((old) => (old?.shown ? { ...old, shown: false } : old));
  };
  const indexAt = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = box.width > 0 ? (event.clientX - box.left) / box.width : 0;
    return Math.min(data.length - 1, Math.max(0, Math.floor(at * data.length)));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" || !counted || finger.current !== null) return;
    finger.current = event.pointerId;
    show(indexAt(event));
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!counted) return;
    if (event.pointerType !== "mouse" && event.pointerId !== finger.current) return;
    const index = indexAt(event);
    if (activeIndex !== index) show(index);
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") {
      if (event.type === "pointerleave") hide();
      return;
    }
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    hide();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!counted) return;
    const last = data.length - 1;
    const from = activeIndex;
    const keys: Record<string, number> = {
      ArrowRight: from === null ? 0 : Math.min(last, from + 1),
      ArrowLeft: from === null ? last : Math.max(0, from - 1),
      Home: 0,
      End: last,
    };
    if (event.key === "Escape" && activeIndex !== null) {
      event.preventDefault();
      hide();
      return;
    }
    const to = keys[event.key];
    if (to === undefined) return;
    event.preventDefault();
    show(to, true);
  };

  const legendItems: LegendItem[] = series.map((entry) => ({
    key: entry.key,
    label: entry.label,
    color: colorOf(entry),
    mark: "swatch",
    hidden: hidden.has(entry.key),
    forced: ink,
  }));
  const toggle = (key: string) =>
    setHidden((old) => {
      const next = new Set(old);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // A bar is a column as tall as its region (above or below zero), pushed out of it by
  // `translate` so only its value's share shows: it rises and falls without being laid out.
  const column = (
    entry: BarChartSeries<Row>,
    end: number,
    {
      under = 0,
      order,
      gap,
      queue,
    }: { under?: number; order: number; gap: boolean; queue: number },
  ) => {
    const negative = end < 0;
    const reach = negative
      ? axis.domain[0] < 0
        ? end / axis.domain[0]
        : 0
      : axis.domain[1] > 0
        ? end / axis.domain[1]
        : 0;
    // The end of a column is round, whichever part it is. One a hair under it keeps what is left of
    // the corner, or a part too thin to be seen would leave the column with a square end.
    const below = under * unitHeight;
    return (
      <span
        key={entry.key}
        aria-hidden
        className={cn(
          "absolute inset-0 block transition-[translate] spring-glide motion-reduce:transition-none",
          negative
            ? "rounded-b-xs"
            : below === 0
              ? "rounded-t-xs"
              : below < CORNER && "rounded-t-[calc(var(--radius-xs)-var(--chart-below))]",
          drawIn && !negative && "chart-rise",
          // Parts of a stack are divided by a gap of the ground, not an outline.
          gap && "shadow-[0_-2px_0_0_var(--chart-gap)]",
          forcedColumn(ink, negative),
        )}
        style={
          {
            backgroundColor: colorOf(entry),
            translate: `0 ${(negative ? -1 : 1) * (1 - Math.min(1, reach)) * 100}%`,
            zIndex: order,
            "--chart-below": below > 0 && below < CORNER ? `${below}px` : undefined,
            "--chart-grow-index": queue,
          } as CSSProperties
        }
      />
    );
  };

  return (
    <figure
      data-slot="bar-chart"
      aria-label={label}
      aria-busy={pending || undefined}
      className={cn(
        "flex min-w-0 flex-col gap-4 [--chart-gap:var(--surface-below)]",
        // In forced colours the gap between two parts of a stack is the system's ground.
        "forced-colors:[--chart-gap:Canvas]",
        className,
      )}
      style={{ ...style, "--chart-height": `${height}px` } as CSSProperties}
      {...props}
    >
      {keyed && <ChartLegend items={legendItems} onToggle={toggle} />}

      <div
        ref={axisGridRef}
        className={cn("relative grid grid-rows-[auto_auto] gap-x-3 gap-y-2", axisGrid)}
      >
        {/* The axis' column is as wide as its widest label: every label once, unseen. */}
        <div
          ref={axisSizerRef}
          aria-hidden
          className={cn(
            "invisible col-start-1 row-start-1 grid h-(--chart-height) text-xs tabular-nums",
            axisSizer,
          )}
        >
          {masked ? (
            <MaskedValue unit={unit} count={AXIS_GLYPHS} className="col-start-1 row-start-1" />
          ) : (
            axis.ticks.map((tick) => (
              <span key={tick} className="col-start-1 row-start-1">
                {axisLabel(tick)}
              </span>
            ))
          )}
        </div>
        {counted && (
          <AxisLabels
            ticks={ticks}
            locale={locale ?? tag}
            format={axisFormat(format)}
            masked={masked}
          />
        )}

        <div
          ref={plot}
          data-slot="bar-chart-plot"
          data-live={live || undefined}
          role="group"
          aria-roledescription={words.chart}
          // The keys are named only where there is something to walk.
          aria-label={counted ? `${label}. ${words.hint}` : label}
          tabIndex={counted ? 0 : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onPointerLeave={onPointerEnd}
          onKeyDown={onKeyDown}
          onBlur={hide}
          className={cn(
            "relative col-start-2 row-start-1 h-(--chart-height) touch-pan-y select-none",
            // The readout is kept inside the plot's width by its own (`aboveAlong`).
            details && "@container",
            // Browsers in which a size container stacks its content for itself would draw the
            // names of the categories over a readout taller than the plot. Only while it shows,
            // or the chart stays over a page's sticky bar.
            details && current?.shown && "z-10",
            "rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
          )}
        >
          {counted && (
            <AxisLines
              ticks={ticks}
              line={(value) => (value === 0 ? "bg-line/50" : "bg-hairline")}
            />
          )}

          {!counted && (
            <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-fg-muted">
              {empty === undefined ? messages.charts.empty : empty}
            </p>
          )}

          {/* The category under the pointer: a soft band behind its columns. */}
          {current && (
            <div
              key={current.entry}
              aria-hidden
              data-shown={current.shown || undefined}
              className={cn(
                "absolute inset-y-0 rounded-sm bg-hover opacity-0 transition-opacity spring-leave data-shown:opacity-100 data-shown:spring-snap data-shown:starting:opacity-0",
                forcedBand,
              )}
              style={{
                left: `${(current.index / data.length) * 100}%`,
                width: `${100 / data.length}%`,
              }}
            />
          )}

          <div
            className={cn(
              "absolute inset-0 transition-opacity spring-settle",
              pending && "opacity-45",
            )}
          >
            {counted &&
              gaps.map(({ from, count }) => (
                <div
                  key={from}
                  className="absolute inset-y-0"
                  style={{
                    left: `${(from / data.length) * 100}%`,
                    width: `${(count / data.length) * 100}%`,
                  }}
                >
                  <NoValue at={zero} />
                </div>
              ))}
            {data.map((row, index) => {
              const slot = slots[index]!;
              const amounts = shown.map((entry) => amount(row, entry));
              return (
                <div
                  key={index}
                  className="absolute inset-y-0 flex justify-center gap-0.5"
                  style={{ left: `${slot.start * 100}%`, width: `${slot.width * 100}%` }}
                >
                  {(stacked ? [null] : shown).map((entry, place) => {
                    // What nobody counted has no column: one of no height is a hairline of its
                    // colour, seen where the line of zero lies between two pixels.
                    const own = entry ? amounts[place]! : null;
                    return (
                      <div
                        key={entry?.key ?? "stack"}
                        className="relative h-full max-w-6 min-w-0 flex-1"
                      >
                        {/* Above zero, and below it: each a region its columns are clipped to. */}
                        <div
                          className="absolute inset-x-0 top-0 overflow-hidden"
                          style={{ bottom: `${zero * 100}%` }}
                        >
                          {entry
                            ? own !== null &&
                              own >= 0 &&
                              column(entry, own, {
                                order: 1,
                                gap: false,
                                queue: index * Math.max(1, shown.length) + place,
                              })
                            : stackColumns(amounts, unitHeight).map(
                                ({ height, ...looks }, part) =>
                                  amounts[part] !== null &&
                                  column(shown[part]!, height, { ...looks, queue: index }),
                              )}
                        </div>
                        {!isGap(amounts) &&
                          (entry
                            ? own === null && <NoValue at={zero} />
                            : amounts.includes(null) && (
                                <NoValue
                                  at={up(sumOf(amounts))}
                                  over
                                  queue={drawIn ? index : undefined}
                                />
                              ))}
                        {zero > 0 && entry && own !== null && own < 0 && (
                          <div
                            className="absolute inset-x-0 bottom-0 overflow-hidden"
                            style={{ top: `${(1 - zero) * 100}%` }}
                          >
                            {column(entry, own, {
                              order: 1,
                              gap: false,
                              queue: index,
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {readout && current && (
            <div
              key={`readout-${current.entry}`}
              aria-hidden
              data-shown={current.shown || undefined}
              className={cn(
                lane,
                // Above the columns, which carry a stacking order of their own (a stack's parts).
                "z-10 opacity-0 transition-opacity spring-leave data-shown:opacity-100 data-shown:spring-snap data-shown:starting:opacity-0",
              )}
            >
              {/* Beside the band: after it in the left half, before it in the right. With lines of the
                  caller's it may be too wide for that, and stands above the plot. */}
              <div
                // Of its own in either place: where the first width shows that it stands above,
                // it is there at once instead of travelling from beside its bar.
                key={above ? "above" : "beside"}
                className={cn(lane, "chart-follow")}
                style={laneAt(
                  above
                    ? (current.index + 0.5) / data.length
                    : (current.index + 0.5) / data.length > 0.5
                      ? current.index / data.length
                      : (current.index + 1) / data.length,
                )}
              >
                <Readout
                  {...contentOf(current.index)}
                  widest={widest}
                  plot={plot}
                  onFit={fit}
                  swap={current.index}
                  way={current.way}
                  className={cn(
                    "absolute top-0 right-0",
                    above
                      ? "chart-follow"
                      : (current.index + 0.5) / data.length > 0.5
                        ? "-translate-x-2"
                        : "translate-x-[calc(100%+0.5rem)]",
                  )}
                  style={above ? aboveAlong((current.index + 0.5) / data.length, above) : undefined}
                />
              </div>
            </div>
          )}
        </div>

        {/* The names of the categories, centred under their columns; the finer ones go first
            where the chart narrows. */}
        <div
          aria-hidden
          className="chart-ticks relative col-start-2 row-start-2 h-3 text-xs leading-none text-fg-muted"
        >
          {data.map((row, index) => {
            const level = index % 4 === 0 ? 0 : index % 2 === 0 ? 1 : 2;
            return (
              <div
                key={index}
                data-level={data.length <= 6 ? 0 : level}
                className={lane}
                style={laneAt((index + 0.5) / data.length)}
              >
                <span className="absolute top-0 right-0 translate-x-1/2 whitespace-nowrap">
                  {nameOf(row)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {data.length > 0 && (
        // Hidden by a box around it: Safari draws a table's caption outside a hidden table.
        <div className="sr-only">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">{words.category}</th>
                {series.map((entry) => (
                  <th key={entry.key} scope="col">
                    {entry.label}
                  </th>
                ))}
                {details && <th scope="col">{words.details}</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((row, index) => (
                <tr key={index}>
                  <th scope="row">{nameOf(row)}</th>
                  {series.map((entry) => (
                    <td key={entry.key}>{written(amount(row, entry))}</td>
                  ))}
                  {lines && <td>{sayDetails(lines[index]!)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </figure>
  );
}
