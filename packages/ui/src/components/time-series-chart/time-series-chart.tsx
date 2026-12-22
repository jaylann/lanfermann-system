"use client";

import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { AXIS_GLYPHS, AxisLabels, AxisLines, useAxisTicks } from "@/internal/chart/axis";
import { axisGrid, axisSizer, useAxisColumn } from "@/internal/chart/axis-column";
import { type ChartDetail, foldDetails, sayDetails, widestOf } from "@/internal/chart/details";
import {
  forcedBand,
  forcedBox,
  forcedDotRing,
  forcedFlag,
  forcedPointer,
  forcedPointerDot,
  forcedRule,
  forcedSpan,
  forcedStroke,
  type MarkInk,
  markInkOf,
} from "@/internal/chart/forced-colors";
import { chartFormat, writesWhole } from "@/internal/chart/format";
import { type ChartIncomplete, firstIncomplete } from "@/internal/chart/incomplete";
import { aboveAlong, centredAlong, labelAlong, lane, laneAt } from "@/internal/chart/lane";
import { ChartLegend, type LegendItem } from "@/internal/chart/legend";
import {
  type ChartMarker,
  flagLook,
  markerInk,
  markerPaint,
  type MarkerPlaces,
  placeMarkers,
} from "@/internal/chart/markers";
import { type Shape, useMorph } from "@/internal/chart/morph";
import {
  areaPath,
  type Curve,
  linePath,
  lonePoints,
  type MaybePoint,
  SIZE,
} from "@/internal/chart/path";
import {
  Readout,
  type ReadoutContent,
  type ReadoutNote,
  type ReadoutRow,
} from "@/internal/chart/readout";
import { extent, linesFor, nearest, share, valueAxis } from "@/internal/chart/scale";
import { type SeriesColor, seriesPaint, seriesPaintOf } from "@/internal/chart/series-color";
import {
  type ChartClock,
  chartClock,
  crossesYear,
  pointLabel,
  pointTimes,
  tickLabel,
  type TimeInterval,
  timeTicks,
  type TimeValue,
} from "@/internal/chart/time";
import { useDetails, useReadoutPlace, useSaid } from "@/internal/chart/use-details";
import { useLive } from "@/internal/presence";
import { useZone } from "@/internal/use-zone";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

export type TimeSeriesChartSeries<Row> = {
  /**
   * The field of a row that holds this series' value. A missing value is a gap; a value with a
   * gap on either side, or the only one, is drawn as a small disc, since no line reaches it.
   */
  key: keyof Row & string;
  /**
   * The field of a row that says the moment is known and has no value to draw: a rate on a day
   * nothing happened that it could be a rate of. Where it is true and the value is missing, the
   * row keeps its place (a marker on that day stands on it), the line runs on from the point
   * before to the point after, and the readout, the table and the keys say the chart's
   * `words.quiet` there instead of a value. A missing value without it stays a gap, which
   * breaks the line: a day the source never held.
   */
  quiet?: keyof Row & string;
  /** Its name, in the legend, the readout and the table. */
  label: string;
  /**
   * `comparison` is context, not news: the same measure for the period before. It is drawn in
   * the de-emphasis grey, under the others and without an area.
   */
  kind?: "comparison";
  /**
   * The colour this series wears wherever it stands: one of the six series colours, or `muted`.
   * Without it the place decides (the first is 1, the second 2), `tone` for a single series
   * and the grey for a `comparison`. Name the colour of every series of a chart, or of none.
   */
  color?: SeriesColor;
  /**
   * Which of this series' points are still being counted, in the forms of the chart's
   * `incomplete`, which it wins over. Left out, the series takes the chart's run; `false` keeps
   * its line solid where the chart dashes the others (a period before, which holds no
   * estimate); a run of its own (`{ from }`, `{ last }`, `true`) is dashed instead of the chart's.
   */
  incomplete?: TimeSeriesChartIncomplete;
};

/** A point the pointer, a finger or the keys are on (`onActiveChange`), or chose (`onPointClick`). */
export type TimeSeriesChartActive<Row> = {
  /** Its place among the rows, sorted oldest first. */
  index: number;
  row: Row;
  /**
   * The markers on it, as the readout lists them: the caller's own objects, in the caller's
   * order, a span on every point it covers. Empty where there are none.
   */
  markers: readonly TimeSeriesChartMarker[];
};

/**
 * Which points are still being counted (`incomplete`): `true` the last one, `{ from }` every point
 * from a moment on (in the forms `x` takes), `{ last }` the last few.
 */
export type TimeSeriesChartIncomplete = ChartIncomplete;

/**
 * A moment or a span marked on the chart (`markers`): a release, a press article, a price
 * change, a campaign. `at` and `until` take the forms `x` does. Its `label` is worded already
 * („Version 2.3 im App Store“): the chart writes it in its readout, its table and what it says.
 * `tone` is one of the series colours or `muted` (without it, the muted text colour); `quiet`
 * draws it fainter, for one kept for the record that explains nothing; `href` makes its flag a
 * link.
 */
export type TimeSeriesChartMarker = ChartMarker;

export type TimeSeriesChartProps<Row> = Omit<ComponentProps<"figure">, "children" | "onChange"> & {
  /** One row per moment, oldest first (they are sorted if not). */
  data: readonly Row[];
  /** The field that holds the moment: a `Date`, an ISO string or milliseconds. */
  x: keyof Row & string;
  series: readonly TimeSeriesChartSeries<Row>[];
  /** What the chart shows, in a few words: its accessible name and the caption of its table. */
  label: string;
  /** `area` washes the room under a single line; with several series it stays `line`. */
  variant?: "line" | "area";
  /**
   * The wash of an `area`: `fade` thins out towards the baseline (the default, Justin
   * 2026-11-20), `flat` is even.
   */
  wash?: "fade" | "flat";
  /**
   * What finds the moment under the pointer. `line`, a hairline, for a dense series of days or
   * hours; `band`, a soft band as wide as one point's step, where a point stands for a stretch
   * of time (a month, a week) and the whole stretch is meant.
   */
  crosshair?: "line" | "band";
  /**
   * Whether the lines draw themselves in, left to right, where the chart first shows (the
   * default, Justin 2026-11-20). Changes after that re-form the lines instead. Off under
   * reduced motion.
   */
  drawIn?: boolean;
  /** `smooth` bends through the points without overshooting them; `linear` joins them straight. */
  curve?: Curve;
  /**
   * How the line looks where it runs over moments without a value (a series' `quiet`): `line`,
   * as everywhere else, or `faint`, at less than half its strength, since nothing was measured
   * there.
   */
  bridge?: "line" | "faint";
  /**
   * The colour of a single series. `neutral`, the text colour, measures (as a `Meter` does);
   * `accent` is Indigo, for the one chart a view is about. Several series take the series
   * colours in their fixed order; a series that names its own `color` wears that instead.
   */
  tone?: "neutral" | "accent";
  /** How values are written, as `Intl.NumberFormat` options: `{ style: "currency", currency: "EUR" }`. */
  format?: Intl.NumberFormatOptions;
  /**
   * Whether the values are whole numbers (visitors, orders, requests): the value axis then
   * marks whole numbers only, so a quiet day's top of 1 reads 0 and 1, not quarters. On where
   * `format` writes no decimals (`maximumFractionDigits: 0`, not a percent). A `step` wins
   * over it.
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
  /**
   * The time zone its moments are written in and its days counted in (`"Europe/Berlin"`), on the
   * axis, in the readout and in the table: the reader's unless given, and on a server, which does
   * not know it, Berlin's. An ISO date (`2026-11-20`) is that day everywhere.
   */
  timeZone?: string;
  /** What one point stands for. Read from the data when left out. */
  interval?: TimeInterval;
  /** The height of the plot in px; the axes come on top. */
  height?: number;
  /** Whether zero must stand on the value axis. Default: yes, so sizes are told truthfully. */
  zero?: boolean;
  /** A level to reach or stay under, drawn as a quiet line with its name. */
  target?: { value: number; label: string };
  /**
   * What happened when: a hairline across the plot with a small flag above it, or a quiet band
   * over a span (`until`). Each belongs to the point whose stretch holds it (the `interval`
   * decides: on a chart of days, the whole day; on one of quarters, the quarter); several on
   * one point share a flag with their
   * count. One outside the data's range is not drawn. The readout, the table and the keyboard's
   * announcement name the markers of each point, and Enter follows the link of a point's only
   * linked marker (`onMarkerClick` opens it in place).
   */
  markers?: readonly TimeSeriesChartMarker[];
  /**
   * Points still being counted or estimated: the line into the first of them and on to the end
   * is dashed, its wash and colour kept. `true` is the last point (today, this month);
   * `{ from: "2026-12-17" }` every point from a moment on, in the forms `x` takes, the point whose
   * stretch holds it included (on a chart of days, the whole 17th); `{ last: 3 }` the last three.
   * A moment before the data, or a count as large as it, dashes the whole line. Every series
   * takes it, unless the series says otherwise (its own `incomplete`).
   */
  incomplete?: TimeSeriesChartIncomplete;
  /** Whether a readout follows the pointer. Leave it on unless the figure above shows the value. */
  readout?: boolean;
  /**
   * Lines of your own under a point's values: facts no line draws, such as who a day's
   * messages came from, or how many of them failed (`tone`). The readout lists them after
   * the series and before the markers; the keyboard's announcement and the table behind the
   * chart name every one. Put the most important first: the readout shows about eight and
   * counts the rest in one line („3 weitere“), though never one with a `tone`. It keeps one
   * width along the whole chart, also over a point without any. Where half the plot does not
   * hold it (a phone, a small card), it stands above the plot and covers what is there while it
   * shows: a heading, a figure. A point without any gives an empty list, or nothing.
   */
  details?: (row: Row) => readonly ChartDetail[] | undefined;
  /** Told when the point under the pointer or the keyboard changes, and `null` when it leaves. */
  onActiveChange?: (active: TimeSeriesChartActive<Row> | null) => void;
  /**
   * Told which point a click or a tap on the plot chose: the one the pointer or the finger stood
   * on, also after the finger lifted. Enter on a point does the same, unless it follows the point's
   * only link. A click on a marker's link is that link's, not the point's.
   */
  onPointClick?: (active: TimeSeriesChartActive<Row>) => void;
  /**
   * Told which linked marker a click on its flag chose, or Enter on the point it is the only linked
   * one of, or a click on its link in the table: for an app that opens it in place. The marker is
   * the caller's own object. The flag stays a link to its `href`, which the browser follows unless
   * the handler calls `event.preventDefault()`; a click or an Enter that asks for a new tab or
   * window (with Ctrl, Cmd, Shift or Alt, or the middle button) is the browser's and is not told.
   */
  onMarkerClick?: (marker: TimeSeriesChartMarker, event: MouseEvent<HTMLAnchorElement>) => void;
  /** Data is being fetched again: the chart keeps its picture, quieter, until it arrives. */
  pending?: boolean;
  /**
   * Whether the chart's numbers are hidden: the value axis, the readout, the table and what the
   * keys say show glyphs or „Ausgeblendet“ in their place, and the lines stay as they are. So the
   * shape still tells how the figure moved, and nothing tells how large it is. Left out, it
   * follows the nearest `MaskProvider`. A `target`'s label, the markers' and those of `details`
   * are the caller's words: leave a figure out of them while the chart is masked.
   */
  masked?: boolean;
  /** What stands in the plot without any data. */
  empty?: ReactNode;
  /**
   * The chart's own words, for one chart worded without a `LocaleProvider`: what assistive
   * tech calls the plot (`chart`), how its keyboard is explained after the name (`hint`), the
   * head of the table's first column (`time`), what the markers are called in the table and
   * when the keyboard reaches them (`markers`), the head of the table's column for your own
   * lines (`details`), and what stands for a value at a moment that has none (`quiet`, for a
   * series that names such moments: „Nichts zu messen“). Each one left out is the provider's.
   */
  words?: Partial<TimeSeriesChartWords>;
};

/** The words a `TimeSeriesChart` says on its own (`words`). */
export type TimeSeriesChartWords = {
  chart: string;
  hint: string;
  time: string;
  markers: string;
  details: string;
  quiet: string;
};

type Scrub = {
  index: number;
  shown: boolean;
  entry: number;
  touch: boolean;
  keyboard: boolean;
};

/** The room above a plot with markers for their flags, in px (`pt-5` on the plot's grid). */
const FLAG_STRIP = 20;

/** How the pointer's layers (the crosshair, its dots and the readout) come and go. */
const pointerFade =
  "opacity-0 transition-opacity spring-leave data-shown:opacity-100 data-shown:spring-snap data-shown:starting:opacity-0";

/**
 * Where a run still being counted starts dashing a line, as a share of the width: at the point
 * before the first one still being counted, so the dash runs into it; before the plot (-1) where
 * every point is; null where the line stays solid. Only a line can be dashed: a single point is a
 * disc.
 */
const splitAt = (
  run: TimeSeriesChartIncomplete,
  times: readonly number[],
  clock: ChartClock,
  xs: readonly number[],
): number | null => {
  const counting = times.length >= 2 ? firstIncomplete(run, times, clock) : null;
  return counting === null ? null : counting > 0 ? xs[counting - 1]! : -1;
};

const value = (row: unknown, key: string): number | null => {
  const raw = (row as Record<string, unknown>)[key];
  if (raw === null || raw === undefined || raw === "") return null;
  const number = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(number) ? number : null;
};

/** Whether a row is known without a value for this series: bridged by its line, not a gap. */
const quietAt = (row: unknown, entry: { key: string; quiet?: string }): boolean =>
  entry.quiet !== undefined &&
  Boolean((row as Record<string, unknown>)[entry.quiet]) &&
  value(row, entry.key) === null;

/**
 * The stretches a line bridges, as shares of the width: from the point before a run of quiet
 * rows to the point after it. A run at either end of the line, or beside a gap, has no line
 * over it.
 */
function bridges(points: readonly MaybePoint[], rowOf: readonly number[]): [number, number][] {
  const spans: [number, number][] = [];
  points.forEach((point, index) => {
    const next = points[index + 1];
    if (point && next && rowOf[index + 1]! - rowOf[index]! > 1) spans.push([point.x, next.x]);
  });
  return spans;
}

/**
 * Values over time: revenue by day, requests by hour, sign-ups by month. A line per series,
 * a crosshair that finds the nearest moment wherever the pointer is in the plot, and one readout
 * with every series' value there. It is read, so it is flat; only the point under the hand
 * moves.
 *
 * Put it on a `Card` under a `CardBar`, with the headline figure above it (a `Stat`); the chart
 * shows how the figure came about. Up to six series; more is a table. A single series needs no
 * legend: say in the heading what it is.
 *
 * Keyboard: the plot is one stop; the arrows walk the points, Home and End jump, Escape leaves,
 * and each point is said aloud. A visually hidden table carries every value as well.
 *
 * `markers` say what happened when (a release, a campaign), so a jump in the line can be read
 * against it. Word their labels for the reader, short; mark what explains the figures, not
 * every change.
 */
export function TimeSeriesChart<Row>({
  data,
  x,
  series,
  label,
  variant = "line",
  wash = "fade",
  crosshair = "line",
  drawIn = true,
  curve = "smooth",
  bridge = "line",
  tone = "neutral",
  format,
  integer = writesWhole(format),
  // Not `step`: that is the width of one point's stretch, for the band below.
  step: lineStep,
  locale,
  timeZone,
  interval: intervalProp,
  height = 240,
  zero = true,
  target,
  markers,
  incomplete = false,
  readout = true,
  details,
  onActiveChange,
  onPointClick,
  onMarkerClick,
  pending = false,
  masked: maskedProp,
  empty,
  words: wordsProp,
  className,
  style,
  ...props
}: TimeSeriesChartProps<Row>) {
  const { messages, tag } = useLocale();
  const words: TimeSeriesChartWords = {
    chart: messages.charts.chart,
    hint: messages.charts.hintValues,
    time: messages.charts.time,
    markers: messages.charts.markers,
    details: messages.charts.details,
    quiet: messages.charts.quiet,
    ...wordsProp,
  };
  // An id that may stand in `url(#…)`.
  const id = `chart${useId().replace(/[^\w-]/g, "")}`;
  const live = useLive();
  const { grid: axisGridRef, sizer: axisSizerRef } = useAxisColumn<
    HTMLDivElement,
    HTMLDivElement
  >();
  const svg = useRef<SVGSVGElement>(null);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const [scrub, setScrub] = useState<Scrub | null>(null);
  const numbers = chartFormat(locale ?? tag, format);
  const masked = useMasked(maskedProp);
  const [said, setSaid] = useSaid(masked);
  const unit = maskUnit(locale ?? tag, format);

  const zone = useZone(timeZone);
  const { clock, rows } = useMemo(() => {
    const values = data.map((row) => row[x] as TimeValue);
    const clock = chartClock(values, { interval: intervalProp, zone });
    return {
      clock,
      rows: pointTimes(values, clock, zone).map(({ index, time }) => ({ row: data[index]!, time })),
    };
  }, [data, x, intervalProp, zone]);
  const { interval } = clock;
  const times = useMemo(() => rows.map((entry) => entry.time), [rows]);
  const start = times[0] ?? 0;
  const end = times.at(-1) ?? 0;
  const xs = useMemo(
    () => times.map((time) => (end > start ? (time - start) / (end - start) : 0.5)),
    [times, start, end],
  );

  // Colours follow the series, not their place among those shown: hiding one repaints nothing.
  const main = series.filter((entry) => entry.kind !== "comparison");
  const colorOf = (entry: TimeSeriesChartSeries<Row>) => {
    if (entry.color === undefined) {
      if (entry.kind === "comparison") return seriesPaint("muted").fill;
      if (main.length === 1) return tone === "accent" ? "var(--lf-series-1)" : "var(--lf-text)";
    }
    return seriesPaintOf(entry.color, main.indexOf(entry)).fill;
  };
  // In forced colours a period to compare with is the system's grey, one series its text
  // colour, and several keep their own.
  const inkOf = (entry: TimeSeriesChartSeries<Row>): MarkInk =>
    entry.kind === "comparison" ? "quiet" : markInkOf(main.length > 1);
  // A single series has no legend to bring it back with: it shows, whatever was hidden before.
  const shown = series.filter((entry) => series.length === 1 || !hidden.has(entry.key));
  // Comparison first, so the news is drawn over the context.
  const drawn = [...shown].sort(
    (a, b) => Number(b.kind === "comparison") - Number(a.kind === "comparison"),
  );
  const area = variant === "area" && main.length === 1;

  const axis = useMemo(() => {
    const values: (number | null)[] = [];
    for (const entry of shown) for (const { row } of rows) values.push(value(row, entry.key));
    if (target) values.push(target.value);
    return valueAxis(extent(values), {
      zero: zero || area,
      count: height < 160 ? 3 : 4,
      integer,
      step: lineStep,
      maxLines: linesFor(height),
    });
    // `shown` is derived from `series` and `hidden`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, series, hidden, target, zero, area, height, integer, lineStep]);
  const up = (number: number) => share(number, axis.domain);
  const valueTicks = useAxisTicks(axis.ticks, axis.domain);
  const axisLabel = numbers.axisFor(axis.ticks);
  const base = 1 - Math.min(1, Math.max(0, up(0)));

  // A quiet row is no point of its series' line and no gap in it: left out, the line runs from
  // the point before to the point after, each at its own moment. `rowsOf` says which row each
  // point of a shape stands for, since the two no longer count alike.
  const { shapes, rowsOf } = useMemo(() => {
    const shapes: Shape[] = [];
    const rowsOf: number[][] = [];
    for (const entry of drawn) {
      const points: MaybePoint[] = [];
      const rowOf: number[] = [];
      rows.forEach(({ row }, index) => {
        if (quietAt(row, entry)) return;
        const number = value(row, entry.key);
        points.push(number === null ? null : { x: xs[index]!, y: 1 - up(number) });
        rowOf.push(index);
      });
      shapes.push({ key: entry.key, curve, base, points });
      rowsOf.push(rowOf);
    }
    return { shapes, rowsOf };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, xs, series, hidden, axis, curve]);
  useMorph(svg, shapes);
  // The points no line reaches (the one month with a figure, a value between two gaps): each is
  // drawn as a disc of its own, as a line would show it only as wide as itself.
  const lone = drawn.flatMap((entry, order) =>
    lonePoints(shapes[order]?.points ?? []).map(({ index, point }) => ({
      entry,
      index: rowsOf[order]![index]!,
      point,
    })),
  );
  const isLone = (entry: TimeSeriesChartSeries<Row>, index: number) =>
    lone.some((dot) => dot.entry === entry && dot.index === index);

  const ticks = useMemo(() => timeTicks(start, end, clock), [start, end, clock]);

  // Each marker keeps its place in the caller's list as its key, and the caller's own object.
  const places = useMemo(
    () =>
      placeMarkers(
        (markers ?? []).map((marker, key) => ({ ...marker, key, own: marker })),
        times,
        clock,
      ),
    [markers, times, clock],
  );
  const flagged = places.flags.length > 0;
  const withYear = rows.length > 0 && crossesYear(start, end, clock.zone);
  const momentAt = (index: number, year = withYear) =>
    pointLabel(times[index]!, interval, {
      locale: locale ?? tag,
      withYear: year,
      zone: clock.zone,
    });

  // --- the point under the pointer ------------------------------------------------------------

  const active = scrub && rows[scrub.index] ? scrub : null;
  const activeIndex = active?.shown ? active.index : null;

  const readoutRows = (index: number): ReadoutRow[] =>
    shown.flatMap((entry): ReadoutRow[] => {
      const { row } = rows[index]!;
      const number = value(row, entry.key);
      const quiet = quietAt(row, entry);
      // A gap says nothing; a moment known without a value says so, in the caller's words.
      if (number === null && !quiet) return [];
      return [
        {
          key: entry.key,
          color: colorOf(entry),
          mark: "line",
          value:
            number === null ? words.quiet : masked ? messages.masked.hidden : numbers.value(number),
          masked: masked && number !== null ? unit : undefined,
          quiet,
          label: entry.label,
          forced: inkOf(entry),
        },
      ];
    });
  const readoutNotes = (index: number): ReadoutNote[] =>
    places.at(index).map((marker) => ({
      key: String(marker.key),
      label: marker.label,
      color: markerPaint(marker.tone).fill,
      forced: markerInk(marker),
    }));
  const points = useMemo(() => rows.map(({ row }) => row), [rows]);
  const lines = useDetails(points, details, { locale: locale ?? tag, format, masked });
  // What the readout says of a point; with lines of the caller's it keeps room for them all.
  const contentOf = (index: number): ReadoutContent => ({
    title: momentAt(index),
    rows: readoutRows(index),
    details: lines && foldDetails(lines[index]!, messages.charts.others),
    notes: readoutNotes(index),
  });
  const reached = active !== null;
  const widest = useMemo(
    () => (lines && reached ? widestOf(rows.map((_, index) => contentOf(index))) : undefined),
    // Every text it reads; `lines` changes with the rows, the format, the language and `masked`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reached, lines, series, hidden, places, clock, messages, words.quiet],
  );
  const { plot, reach, fit, above } = useReadoutPlace(details !== undefined);
  const sentence = (index: number) => {
    const values = readoutRows(index)
      // „Klickrate: Nichts zu messen“: words in the place of a value are set off from the name.
      .map((row) => `${row.label}${row.quiet ? ":" : ""} ${row.value}`)
      .join(", ");
    const own = sayDetails(lines?.[index] ?? []);
    const marked = places.at(index).map((marker) => marker.label);
    return `${momentAt(index)}: ${values}${own ? `. ${own}` : ""}${
      marked.length > 0 ? `. ${words.markers}: ${marked.join(", ")}` : ""
    }`;
  };
  // The table's links: Enter on a point follows the one of its only linked marker.
  const table = useRef<HTMLTableElement>(null);
  const pointAt = (index: number): TimeSeriesChartActive<Row> => ({
    index,
    row: rows[index]!.row,
    markers: places.at(index).map((marker) => marker.own),
  });

  // The caller hears of a change of point, and of the readout going: from the event itself.
  const show = (index: number, how: { touch?: boolean; keyboard?: boolean } = {}) => {
    if (activeIndex !== index) onActiveChange?.(pointAt(index));
    reach();
    setScrub((old) => ({
      index,
      shown: true,
      // A readout that was gone comes back where it is wanted, not travelling from where it left.
      entry: old?.shown ? old.entry : (old?.entry ?? 0) + 1,
      touch: how.touch ?? false,
      keyboard: how.keyboard ?? false,
    }));
    if (how.keyboard) setSaid(sentence(index));
  };
  const hide = () => {
    if (activeIndex !== null) onActiveChange?.(null);
    setScrub((old) => (old?.shown ? { ...old, shown: false, touch: false } : old));
  };

  // A click's own place too: a tap's click comes where the finger lifted, after the point went.
  const indexAt = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return nearest(xs, box.width > 0 ? (event.clientX - box.left) / box.width : 0);
  };
  const finger = useRef<number | null>(null);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" || rows.length === 0) return;
    // One finger owns the scrub until it lifts; a second one is ignored.
    if (finger.current !== null) return;
    finger.current = event.pointerId;
    show(indexAt(event), { touch: true });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (rows.length === 0) return;
    if (event.pointerType !== "mouse" && event.pointerId !== finger.current) return;
    const index = indexAt(event);
    if (scrub?.shown && scrub.index === index) return;
    show(index, { touch: event.pointerType !== "mouse" });
  };
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!onPointClick || rows.length === 0) return;
    // A marker's flag that is a link goes there; the point is not chosen with it.
    if (event.target instanceof Element && event.target.closest("a")) return;
    onPointClick(pointAt(indexAt(event)));
  };
  const followMarker = (marker: KeyedMarker) =>
    onMarkerClick &&
    ((event: MouseEvent<HTMLAnchorElement>) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      onMarkerClick(marker.own, event);
    });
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
    if (rows.length === 0) return;
    const last = rows.length - 1;
    // The point that still exists: rows may have gone since it was shown.
    const from = activeIndex;
    const to =
      event.key === "ArrowRight"
        ? from === null
          ? last
          : Math.min(last, from + 1)
        : event.key === "ArrowLeft"
          ? from === null
            ? last
            : Math.max(0, from - 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : undefined;
    if (event.key === "Escape" && scrub?.shown) {
      event.preventDefault();
      hide();
      return;
    }
    if (event.key === "Enter" && from !== null) {
      const linked = places.at(from).filter((marker) => marker.href);
      if (linked.length === 1) {
        event.preventDefault();
        // A click with the keys that are held, so Ctrl and Enter open a new tab as on any link.
        const { ctrlKey, metaKey, shiftKey, altKey } = event;
        table.current
          ?.querySelector<HTMLAnchorElement>(`a[data-marker="${linked[0]!.key}"]`)
          ?.dispatchEvent(
            new window.MouseEvent("click", {
              bubbles: true,
              cancelable: true,
              composed: true,
              view: window,
              ctrlKey,
              metaKey,
              shiftKey,
              altKey,
            }),
          );
      } else if (onPointClick) {
        // A point without a link, or with several (whose flag is no link), is chosen.
        event.preventDefault();
        onPointClick(pointAt(from));
      }
      return;
    }
    if (to === undefined) return;
    event.preventDefault();
    show(to, { keyboard: true });
  };

  // --- drawing --------------------------------------------------------------------------------

  const legendItems: LegendItem[] = series.map((entry) => ({
    key: entry.key,
    label: entry.label,
    color: colorOf(entry),
    mark: "line",
    hidden: hidden.has(entry.key),
    forced: inkOf(entry),
  }));
  const toggle = (key: string) =>
    setHidden((old) => {
      const next = new Set(old);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // The chart's dashed run, which a series without its own `incomplete` takes.
  const chartSplit = useMemo(
    () => splitAt(incomplete, times, clock, xs),
    [incomplete, times, clock, xs],
  );
  const activeX = active ? xs[active.index]! : 0;
  const step = rows.length > 1 ? 1 / (rows.length - 1) : 1;

  return (
    <figure
      data-slot="time-series-chart"
      aria-label={label}
      aria-busy={pending || undefined}
      className={cn("flex min-w-0 flex-col gap-4", className)}
      style={{ ...style, "--chart-height": `${height}px` } as CSSProperties}
      {...props}
    >
      {series.length > 1 && <ChartLegend items={legendItems} onToggle={toggle} />}

      <div
        ref={axisGridRef}
        className={cn(
          "relative grid grid-rows-[auto_auto] gap-x-3 gap-y-2",
          // Room above the plot for the markers' flags.
          flagged && "pt-5",
          axisGrid,
        )}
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
            // As wide as a masked number of the axis: nothing of the values is written here.
            <MaskedValue unit={unit} count={AXIS_GLYPHS} className="col-start-1 row-start-1" />
          ) : (
            axis.ticks.map((tick) => (
              <span key={tick} className="col-start-1 row-start-1">
                {axisLabel(tick)}
              </span>
            ))
          )}
        </div>
        {rows.length > 0 && (
          <AxisLabels ticks={valueTicks} locale={locale ?? tag} format={format} masked={masked} />
        )}

        <div
          ref={plot}
          data-slot="time-series-chart-plot"
          data-live={live || undefined}
          data-scrubbing={active?.shown && active.touch ? "touch" : undefined}
          role="group"
          aria-roledescription={words.chart}
          // The keys are named only where there is something to walk.
          aria-label={rows.length > 0 ? `${label}. ${words.hint}` : label}
          tabIndex={rows.length > 0 ? 0 : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onPointerLeave={onPointerEnd}
          onClick={onClick}
          onKeyDown={onKeyDown}
          onBlur={hide}
          className={cn(
            "relative col-start-2 row-start-1 h-(--chart-height) touch-pan-y select-none",
            // A plot whose points can be chosen says so under the pointer.
            onPointClick && "cursor-pointer",
            // The flags are kept inside the plot's width by its own (`MarkerLayer`), and so is a
            // readout with lines of the caller's (`aboveAlong`).
            (flagged || details) && "@container",
            // Browsers in which a size container stacks its content for itself would draw the
            // marks of time over a readout taller than the plot. Only while it shows, or the
            // chart stays over a page's sticky bar.
            details && active?.shown && "z-10",
            "rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
          )}
        >
          {/* The lines of the value axis: hairlines, zero below the axis a step stronger. */}
          {rows.length > 0 && (
            <AxisLines
              ticks={valueTicks}
              line={(value) => (value === 0 && axis.domain[0] < 0 ? "bg-line" : "bg-hairline")}
            />
          )}

          {flagged && (
            <MarkerLayer
              places={places}
              xs={xs}
              follow={followMarker}
              className={cn("transition-opacity spring-settle", pending && "opacity-45")}
            />
          )}

          {rows.length === 0 ? (
            <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-fg-muted">
              {empty === undefined ? messages.charts.empty : empty}
            </p>
          ) : (
            <svg
              ref={svg}
              aria-hidden
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              preserveAspectRatio="none"
              className={cn(
                "absolute inset-0 size-full overflow-visible transition-opacity spring-settle",
                pending && "opacity-45",
                drawIn && "chart-draw",
              )}
            >
              {drawn.map((entry, order) => {
                const shape = shapes[order]!;
                const color = colorOf(entry);
                const split =
                  entry.incomplete === undefined
                    ? chartSplit
                    : splitAt(entry.incomplete, times, clock, xs);
                // By its place, not its key, which may hold a space or a bracket.
                const run = `${id}-${order}`;
                // Where the line bridges moments without a value, it is drawn fainter (`bridge`).
                const spans = bridge === "faint" ? bridges(shape.points, rowsOf[order] ?? []) : [];
                const line = {
                  "data-series": entry.key,
                  "data-shape": "line",
                  fill: "none",
                  strokeWidth: 2,
                  strokeLinejoin: "round",
                  strokeLinecap: "round",
                  vectorEffect: "non-scaling-stroke",
                  // SVG keeps the colour it was written in: a lone line would vanish on a
                  // Canvas its colour was not chosen for.
                  className: forcedStroke[inkOf(entry)],
                } as const;
                return (
                  <g
                    key={entry.key}
                    className="transition-opacity spring-settle in-data-live:starting:opacity-0"
                    style={{ "--series": color } as CSSProperties}
                  >
                    {area && entry.kind !== "comparison" && (
                      <>
                        <linearGradient
                          // Without the series' key: a key with a space or a bracket would
                          // break the `url(#…)` below, and the area would be filled black.
                          id={`${id}-wash`}
                          // The wash of the one series follows its line in forced colours.
                          className="forced-colors:[--series:CanvasText]"
                          gradientUnits="userSpaceOnUse"
                          x1={0}
                          x2={0}
                          y1={0}
                          y2={SIZE}
                        >
                          <stop
                            offset={0}
                            style={{
                              stopColor: "var(--series)",
                              stopOpacity: wash === "fade" ? 0.2 : 0.1,
                            }}
                          />
                          <stop
                            offset={1}
                            style={{
                              stopColor: "var(--series)",
                              stopOpacity: wash === "fade" ? 0.01 : 0.1,
                            }}
                          />
                        </linearGradient>
                        <path
                          data-series={entry.key}
                          data-shape="area"
                          d={morphless(shape, "area")}
                          style={{ fill: `url(#${id}-wash)` }}
                        />
                      </>
                    )}
                    {split !== null && (
                      <defs>
                        <clipPath id={`${run}-done`}>
                          <rect x={-SIZE} y={-SIZE} width={SIZE + split * SIZE} height={3 * SIZE} />
                        </clipPath>
                        <clipPath id={`${run}-open`}>
                          <rect x={split * SIZE} y={-SIZE} width={3 * SIZE} height={3 * SIZE} />
                        </clipPath>
                      </defs>
                    )}
                    {spans.length > 0 && (
                      <defs>
                        {/* The line as measured: everything but the bridged stretches. */}
                        <clipPath id={`${run}-measured`}>
                          {[-1, ...spans.map(([, to]) => to)].map((from, index) => {
                            const to = spans[index]?.[0] ?? 2;
                            return (
                              <rect
                                key={index}
                                x={from * SIZE}
                                y={-SIZE}
                                width={(to - from) * SIZE}
                                height={3 * SIZE}
                              />
                            );
                          })}
                        </clipPath>
                        <clipPath id={`${run}-bridged`}>
                          {spans.map(([from, to], index) => (
                            <rect
                              key={index}
                              x={from * SIZE}
                              y={-SIZE}
                              width={(to - from) * SIZE}
                              height={3 * SIZE}
                            />
                          ))}
                        </clipPath>
                      </defs>
                    )}
                    {(spans.length > 0 ? (["measured", "bridged"] as const) : [null]).map(
                      (part) => (
                        <g
                          key={part ?? "whole"}
                          data-bridge={part === "bridged" ? "" : undefined}
                          clipPath={part ? `url(#${run}-${part})` : undefined}
                          className={part === "bridged" ? "opacity-40" : undefined}
                        >
                          <path
                            {...line}
                            d={morphless(shape, "line")}
                            clipPath={split !== null ? `url(#${run}-done)` : undefined}
                            style={{ stroke: color }}
                          />
                          {split !== null && (
                            <path
                              {...line}
                              d={morphless(shape, "line")}
                              strokeDasharray="1 5"
                              clipPath={`url(#${run}-open)`}
                              style={{ stroke: color }}
                            />
                          )}
                        </g>
                      ),
                    )}
                  </g>
                );
              })}
            </svg>
          )}

          {target && rows.length > 0 && (
            <div
              aria-hidden
              className={cn(
                lane,
                "transition-[translate] spring-settle motion-reduce:transition-none",
              )}
              style={laneAt(undefined, up(target.value))}
            >
              <div
                className={cn(
                  "absolute inset-x-0 bottom-0 h-px translate-y-1/2 bg-fg-muted/60",
                  forcedRule,
                )}
              />
              <span className="absolute right-0 bottom-1.5 text-xs leading-none whitespace-nowrap text-fg-muted">
                {target.label}
              </span>
            </div>
          )}

          {/* The crosshair, under the discs of the values no line reaches: one it reaches grows
              into the pointer's dot, which no line may cross. */}
          {active && (
            <div
              key={`crosshair-${active.entry}`}
              aria-hidden
              data-shown={active.shown || undefined}
              className={cn(lane, pointerFade)}
            >
              {crosshair === "band" ? (
                <div className={cn(lane, "chart-follow")} style={laneAt(activeX)}>
                  <div
                    className={cn(
                      "absolute inset-y-0 right-0 translate-x-1/2 rounded-sm bg-hover",
                      forcedBand,
                    )}
                    style={{ width: `${Math.max(step * 100, 0.5)}%` }}
                  />
                </div>
              ) : (
                <div className={cn(lane, "chart-follow")} style={laneAt(activeX)}>
                  <div
                    className={cn(
                      "absolute inset-y-0 right-0 w-px translate-x-1/2 bg-line",
                      forcedPointer,
                    )}
                  />
                </div>
              )}
            </div>
          )}

          {/* The values no line reaches: a small disc of the series' colour, uncovered with the
              lines, that grows into the pointer's dot where the pointer stands on it (Justin,
              2026-12-03). The layer stands with the lines, so a disc that joins later fades in
              rather than drawing in. It lies over the target's line, as the series' lines do. */}
          {rows.length > 0 && (
            <div
              aria-hidden
              className={cn(
                lane,
                "transition-opacity spring-settle",
                pending && "opacity-45",
                drawIn && "chart-draw",
              )}
            >
              {lone.map(({ entry, index, point }) => {
                const reached = activeIndex === index;
                return (
                  // Across, a disc stands at once where its moment is, as the line's points and
                  // the time labels do; only its height glides, as the line re-forms.
                  <div
                    // By its moment, so it stays the same disc as the data moves on; two points of one
                    // moment are told apart by their place.
                    key={`${entry.key}:${times[index]}${times[index] === times[index - 1] ? `:${index}` : ""}`}
                    className={cn(
                      lane,
                      "transition-opacity spring-settle in-data-live:starting:opacity-0",
                    )}
                    style={laneAt(point.x)}
                  >
                    <div
                      className={cn(
                        lane,
                        "transition-[translate] spring-settle motion-reduce:transition-none",
                      )}
                      style={laneAt(undefined, 1 - point.y)}
                    >
                      {/* The pointer's dot, scaled to 6px at rest with its ring faded out. It
                          grows on the spring the pointer's layer fades in on, and shrinks on
                          the one it fades out on; under reduced motion it changes size at once. */}
                      <span
                        data-series={entry.key}
                        data-shape="dot"
                        data-active={reached || undefined}
                        className={cn(
                          "absolute right-0 bottom-0 size-2.5 translate-x-1/2 translate-y-1/2 transition-[scale] motion-reduce:transition-none",
                          reached ? "scale-100 spring-snap" : "scale-60 spring-leave",
                        )}
                      >
                        <span
                          className={cn(
                            "absolute inset-0 rounded-full ring-2 ring-ground transition-opacity in-data-[slot=card]:ring-surface",
                            reached ? "opacity-100 spring-snap" : "opacity-0 spring-leave",
                          )}
                        />
                        {/* Grown, it is the pointer's dot, and in forced colours inked as one. */}
                        <span
                          className={cn(
                            "absolute inset-0 rounded-full",
                            (reached ? forcedPointerDot : forcedBox)[inkOf(entry)],
                          )}
                          style={{ backgroundColor: colorOf(entry) }}
                        />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {active && (
            <div
              key={`point-${active.entry}`}
              aria-hidden
              data-shown={active.shown || undefined}
              // Above the marks of time, which a readout taller than the plot reaches.
              className={cn(lane, "z-10", pointerFade)}
            >
              {shown.map((entry) => {
                const number = value(rows[active.index]!.row, entry.key);
                // A value no line reaches is its own disc, grown into this dot.
                if (number === null || isLone(entry, active.index)) return null;
                return (
                  <div
                    key={entry.key}
                    className={cn(lane, "chart-follow")}
                    style={laneAt(activeX, up(number))}
                  >
                    {/* A flat dot with a ring of the ground, so it stays clear where it
                        crosses another line (Justin, 2026-11-20). Forced colours drop the ring:
                        there a dot on a line of a forced colour is the highlight. */}
                    <span
                      className={cn(
                        "absolute right-0 bottom-0 size-2.5 translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-ground in-data-[slot=card]:ring-surface",
                        forcedPointerDot[inkOf(entry)],
                        forcedDotRing,
                      )}
                      style={{ backgroundColor: colorOf(entry) }}
                    />
                  </div>
                );
              })}
              {readout && (
                <div
                  // Of its own in either place: where the first width shows that it stands above,
                  // it is there at once instead of travelling from beside its point.
                  key={above ? "above" : "beside"}
                  className={cn(lane, "chart-follow")}
                  style={laneAt(activeX)}
                >
                  <Readout
                    {...contentOf(active.index)}
                    widest={widest}
                    plot={plot}
                    onFit={fit}
                    className={cn(
                      "absolute top-0 right-0",
                      above
                        ? "chart-follow"
                        : cn(
                            "transition-[translate] spring-settle motion-reduce:transition-none",
                            activeX > 0.5 ? "-translate-x-3" : "translate-x-[calc(100%+0.75rem)]",
                          ),
                    )}
                    style={above ? aboveAlong(activeX, above, flagged ? FLAG_STRIP : 0) : undefined}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* The marks of time: the coarser ones stay as the chart narrows (`chart-ticks`). */}
        <div
          aria-hidden
          className="chart-ticks relative col-start-2 row-start-2 h-3 text-xs leading-none text-fg-muted"
        >
          {ticks.map((tick) => {
            const at = end > start ? (tick.time - start) / (end - start) : 0.5;
            return (
              <div key={tick.time} data-level={tick.level} className={lane} style={laneAt(at)}>
                <span
                  className="absolute top-0 right-0 whitespace-nowrap tabular-nums"
                  style={labelAlong(at)}
                >
                  {tickLabel(tick, locale ?? tag, clock.zone)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Hidden by a box around it: `sr-only` on the table itself clips the table's box, and
          Safari draws a caption outside that box, so the caption showed over the plot. */}
      {rows.length > 0 && (
        <div className="sr-only">
          <table ref={table}>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">{words.time}</th>
                {series.map((entry) => (
                  <th key={entry.key} scope="col">
                    {entry.label}
                  </th>
                ))}
                {details && <th scope="col">{words.details}</th>}
                {flagged && <th scope="col">{words.markers}</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ row }, index) => (
                <tr key={index}>
                  <th scope="row">{momentAt(index, true)}</th>
                  {series.map((entry) => {
                    const number = value(row, entry.key);
                    return (
                      <td key={entry.key}>
                        {number !== null
                          ? masked
                            ? messages.masked.hidden
                            : numbers.value(number)
                          : quietAt(row, entry)
                            ? words.quiet
                            : "–"}
                      </td>
                    );
                  })}
                  {lines && <td>{sayDetails(lines[index]!)}</td>}
                  {flagged && (
                    <td>
                      {places.at(index).map((marker, order) => (
                        <span key={marker.key}>
                          {order > 0 && ", "}
                          {marker.href ? (
                            // Out of the tab order, as the table is unseen: the keyboard reaches
                            // it with Enter on the plot, a screen reader in the table.
                            <a
                              href={marker.href}
                              data-marker={marker.key}
                              tabIndex={-1}
                              onClick={followMarker(marker)}
                            >
                              {marker.label}
                            </a>
                          ) : (
                            marker.label
                          )}
                        </span>
                      ))}
                    </td>
                  )}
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

/** The path React renders: the final shape. `useMorph` moves it there when it changes. */
function morphless(shape: Shape, kind: "line" | "area") {
  return kind === "area"
    ? areaPath(shape.points, shape.base, shape.curve)
    : linePath(shape.points, shape.curve);
}

type KeyedMarker = TimeSeriesChartMarker & { key: number; own: TimeSeriesChartMarker };

/**
 * The markers, under the lines: a quiet band over each span, a hairline at each moment, and a
 * small flag above the plot for each point that has any: a disc for one, its count for several.
 * A flag stands centred on its hairline, and by the right edge slides along so it never reaches
 * past the plot (`cqw` is the plot's width). Pointing at a flag reads its point, as anywhere in
 * the plot; one of a single linked marker is that link.
 */
function MarkerLayer({
  places,
  xs,
  follow,
  className,
}: {
  places: MarkerPlaces<KeyedMarker>;
  xs: readonly number[];
  /** What a click on a marker's link does besides following it. */
  follow: (marker: KeyedMarker) => ((event: MouseEvent<HTMLAnchorElement>) => void) | undefined;
  className?: string;
}) {
  const last = xs.length - 1;
  // Half way to the neighbouring point: a span covers the whole stretch of its first and last.
  const before = (index: number) => (index > 0 ? (xs[index - 1]! + xs[index]!) / 2 : 0);
  const after = (index: number) => (index < last ? (xs[index]! + xs[index + 1]!) / 2 : 1);
  const item = "transition-opacity spring-settle in-data-live:starting:opacity-0";
  return (
    <div aria-hidden data-slot="time-series-chart-markers" className={cn(lane, className)}>
      {places.spans.map(({ from, to, marker }) => {
        const left = before(from);
        const right = after(to);
        return (
          <div key={marker.key} className={cn(lane, item)} style={laneAt(right)}>
            <div
              data-slot="time-series-chart-span"
              data-quiet={marker.quiet || undefined}
              className={cn("absolute inset-y-0 right-0 bg-(--marker-wash)", forcedSpan)}
              style={
                {
                  width: `${(right - left) * 100}%`,
                  "--marker-wash": `color-mix(in oklab, ${markerPaint(marker.tone).fill} ${marker.quiet ? 4 : 7}%, transparent)`,
                } as CSSProperties
              }
            />
          </div>
        );
      })}
      {places.flags.map(({ index, markers, moments }) => {
        const x = xs[index]!;
        const line = flagLook(moments);
        const look = flagLook(markers);
        const paint = markerPaint(look.tone);
        const linked = markers.length === 1 && markers[0]!.href ? markers[0]! : undefined;
        const ink = markerInk(look);
        const Flag = linked ? "a" : "span";
        const flag = cn(
          // A ring of the ground parts two flags on neighbouring points, as it parts a dot from
          // a line.
          "pointer-events-auto absolute right-0 bottom-full flex items-center justify-center rounded-full ring-2 ring-ground in-data-[slot=card]:ring-surface",
          // Both centred 10px above the plot, where the hairline ends.
          markers.length > 1
            ? "mb-0.5 h-4 min-w-4 px-1 text-xs leading-none font-medium tabular-nums"
            : "mb-1.5 size-2",
          ink === "quiet"
            ? "border bg-ground text-fg-muted in-data-[slot=card]:bg-surface"
            : undefined,
          forcedFlag[ink],
          forcedDotRing,
          linked && "touch-target",
        );
        return (
          <div key={index} className={cn(lane, item)} style={laneAt(x)}>
            {moments.length > 0 && (
              <div
                data-slot="time-series-chart-marker"
                data-quiet={line.quiet || undefined}
                className={cn(
                  "absolute -top-2.5 right-0 bottom-0 w-px translate-x-1/2",
                  line.quiet ? "opacity-25" : "opacity-50",
                  forcedBox[line.quiet ? "quiet" : "text"],
                )}
                style={{ backgroundColor: markerPaint(line.tone).fill }}
              />
            )}
            <Flag
              href={linked?.href}
              tabIndex={linked ? -1 : undefined}
              onClick={linked && follow(linked)}
              data-slot="time-series-chart-flag"
              className={flag}
              style={{
                ...centredAlong(x),
                ...(ink === "quiet"
                  ? { borderColor: paint.fill }
                  : { backgroundColor: paint.fill, color: paint.on }),
              }}
            >
              {markers.length > 1 ? markers.length : null}
            </Flag>
          </div>
        );
      })}
    </div>
  );
}
