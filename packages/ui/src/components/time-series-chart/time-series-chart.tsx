"use client";

import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { AXIS_GLYPHS, AxisLabels, AxisLines, ownLine, useAxisTicks } from "@/internal/chart/axis";
import { axisGrid, axisSizer, useAxisColumn } from "@/internal/chart/axis-column";
import {
  type ChartDetail,
  foldDetails,
  sayDetails,
  sayParts,
  widestOf,
} from "@/internal/chart/details";
import {
  forcedBand,
  forcedBox,
  forcedPointer,
  forcedPointerDot,
  forcedRule,
  forcedStroke,
  type MarkInk,
  markInkOf,
} from "@/internal/chart/forced-colors";
import {
  chartFormat,
  type ChartFormatFunction,
  farApart,
  writesWhole,
} from "@/internal/chart/format";
import { pointFrame, weekHeads } from "@/internal/chart/frame";
import {
  type GroupReading,
  keyMarkers,
  pointerFade,
  type Scrub,
  useChartGroup,
} from "@/internal/chart/group";
import { type ChartIncomplete, firstIncomplete } from "@/internal/chart/incomplete";
import { lane, laneAt } from "@/internal/chart/lane";
import { ChartLegend, type LegendItem } from "@/internal/chart/legend";
import { layMarks } from "@/internal/chart/mark-layout";
import { MarkList, MarkNamesList, useMarkList } from "@/internal/chart/mark-list";
import { bandDay, markAt, sameMark } from "@/internal/chart/mark-pointer";
import { MarkStripRoom } from "@/internal/chart/mark-strip";
import {
  daysOf,
  type MarksLook,
  marksLook,
  type MarksSide,
  planStrip,
  raisedDays,
  stripHeight,
  walkDays,
} from "@/internal/chart/mark-strip-plan";
import {
  type ChartMarker,
  flagLook,
  hasPeriods,
  placeMarkers,
  sayMarked,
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
import { usePlotAside, valuesGiveWay } from "@/internal/chart/plot-aside";
import { type ReadoutContent, type ReadoutRow } from "@/internal/chart/readout";
import { extent, known, linesFor, nearest, rankAxis, valueAxis } from "@/internal/chart/scale";
import { type SeriesColor, seriesPaint, seriesPaintOf } from "@/internal/chart/series-color";
import { furtherApart, missingAt, sameMoments } from "@/internal/chart/shared-time";
import { placeOn, type SpikeAxis, spikeAxis } from "@/internal/chart/spike-axis";
import { signedFormat } from "@/internal/chart/steps";
import { beyondAt, type HeldPoint, isCompared } from "@/internal/chart/stretches";
import {
  type ChartClock,
  chartClock,
  crossesYear,
  pointLabel,
  pointTimes,
  shortLabel,
  type TimeInterval,
  timeTicks,
  type TimeValue,
} from "@/internal/chart/time";
import { useDetails, useReadoutPlace, useSaid } from "@/internal/chart/use-details";
import { type UsualBetter, type UsualColors, usualPaint } from "@/internal/chart/usual";
import { wayValues } from "@/internal/chart/way";
import { useLive } from "@/internal/presence";
import { useZone } from "@/internal/use-zone";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { type UsualContext, usualRows, usualTable } from "./against-usual";
import { ChartSheet, type Saying } from "./chart-sheet";
import { type GroupFigure, GroupHead, patternsOf, PlotRow } from "./group-head";
import {
  beyondInStretch,
  type BeyondStyle,
  countingFrom,
  type Lane,
  laneFigure,
  laneRoom,
  sumOf,
} from "./lane-figure";
import { type Lit, MarkLight } from "./mark-light";
import {
  FLAG_STRIP,
  followOnlyLink,
  listNotes,
  MarkerCells,
  MarkerHeads,
  MarkerLayer,
  notesAt,
  notesByDay,
} from "./marker-layer";
import { PointerDot } from "./pointer-dot";
import {
  firstStop,
  heldSeries,
  holdsFigure,
  numberIn,
  ownSeries,
  pointOf,
  quietAt,
} from "./series-rows";
import { StretchMarks, StretchOutline } from "./stretch-marks";
import { StripLayer } from "./strip-layer";
import { TimeLabels } from "./time-labels";
import { useHeldLine } from "./use-held-line";
import { useKeptMark } from "./use-kept-mark";
import { useDrawnWay, useWay } from "./use-way";
import { UsualCuts, UsualKey, UsualLines } from "./usual-lines";
import {
  type LineCut,
  TodayLine,
  WayClip,
  WayDots,
  WayGround,
  WayPointer,
  WayRise,
} from "./way-marks";
import {
  type TimeSeriesChartWayWords,
  type WayContext,
  wayRows,
  wayTable,
  wayTexts,
} from "./way-text";
import {
  besideWay,
  LANE,
  LANE_FOOT,
  MEASURE,
  riseTier,
  WayAside,
  WayBeside,
  WayDay,
  WayKeys,
  WayLane,
} from "./way-words";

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
   * The field of a row that holds what would have been usual at that moment: the line is then held
   * against it. It is grey where it is as usual, and in colour where the row says it is not
   * (`unusual`), with the usual level under it there and what lies between the two filled. A missing
   * value says that nobody knows it yet, never that it is 0. The value axis then marks nought and one
   * round number, and gives way for a spike many times the rest, which stands whole at the plot's head
   * with its own number. For the one series of a chart, not of a ranking (`reversed`), and with an axis
   * from nought (`zero`); one with values under nought keeps the axis every chart has. Its colours are
   * those of `colors`, so `color`, `tone` and the wash of `variant` do nothing for it.
   *
   * A chart by itself says over the plot what the grey is, and on a day read what was usual and how
   * far the value lay beyond it; what happened then are its `markers`. That difference is the one of
   * the two numbers as they are written, 520 less 128 where the usual is 127.6. In a short form
   * („1,3 Mio.“) it is the one of the values themselves, and need not add up. In a
   * `TimeSeriesChartGroup` it takes `stretches`, for several ways in at once. With a `step` it has the
   * axis of every chart. A line on its way to a target (`ahead`, `passing`, `distance`) is held
   * against nothing.
   */
  usual?: keyof Row & string;
  /**
   * The field of a row that says its value lies beyond what chance explains, more or less than its
   * `usual`. The caller judges it; a chart draws no conclusion from a distance alone.
   */
  unusual?: keyof Row & string;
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
   * The markers on it: the caller's own objects, in the caller's order (spans without a flag last),
   * a span on every point it covers. Empty where there are none.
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
 * („Version 2.3 im App Store“): the chart writes it in its readout, its table and what it says, with
 * its `kind` („Release“). `icon` is the kind's symbol on its mark over the plot (a flag without it).
 * `tone` is one of the series colours or `muted` (without it, the mark is neutral); `quiet` draws it
 * flat, for one kept for the record that explains nothing; `flag: false` leaves a span its ground
 * alone, for a stretch that is only set off; `href` makes its mark a link.
 */
export type TimeSeriesChartMarker = ChartMarker;

/**
 * Where the line goes from its last measured point (`ahead`), as fields of the rows after it: the
 * estimate itself, and between which two values it may end. The caller works them out; the chart
 * only draws them.
 */
export type TimeSeriesChartAhead<Row> = {
  /** The field that holds the estimate. */
  key: keyof Row & string;
  /** The fields that hold the lowest and the highest it may be, both or none. */
  low?: keyof Row & string;
  high?: keyof Row & string;
  /**
   * What the estimate takes for granted, said after its figure: „wenn nichts dazukommt“. „wenn es so
   * weitergeht“ unless given; an empty one leaves its mark without a name, where a part beside the
   * chart names it.
   */
  label?: string;
};

/**
 * A step that is picked, and what it would change (`lift`): what it adds by the end of the estimate,
 * less than 0 where it takes away. Or, where the caller knows them, the values with it on every day
 * ahead (`key`), of which the last says what it adds. On a chart of ranks (`reversed`) it adds places
 * climbed: a `value` of 1.5 ends on place 3 where the estimate ends on 4.5.
 */
export type TimeSeriesChartLift<Row> = {
  /** Said after its amount and beside its line: „mit dem nächsten Schritt“. */
  label: string;
} & ({ value: number; key?: undefined } | { key: keyof Row & string; value?: undefined });

/**
 * A rise or a fall that will pass (`passing`): the field that holds the level without it. The rows
 * where the two differ are enough; on any other the level is the value itself.
 */
export type TimeSeriesChartPassing<Row> = {
  key: keyof Row & string;
  /** What it came with, before what it makes today: „nach dem Fernsehbeitrag“. */
  label: string;
  /**
   * The field that holds, on the days ahead, the estimate with what is left of the rise by then, where
   * `ahead` is the level without it: the rise is then drawn closing on the estimate, day by day, and
   * is gone where the two meet. Left out, it is drawn up to today.
   */
  ahead?: keyof Row & string;
};

export type TimeSeriesChartProps<Row> = Omit<ComponentProps<"figure">, "children" | "onChange"> & {
  /** One row per moment, oldest first (they are sorted if not). */
  data: readonly Row[];
  /** The field that holds the moment: a `Date`, an ISO string or milliseconds. */
  x: keyof Row & string;
  series: readonly TimeSeriesChartSeries<Row>[];
  /** What the chart shows, in a few words: its accessible name and the caption of its table. */
  label: string;
  /**
   * `area` washes the room under a single line; with several series, or `reversed`, it stays
   * `line`.
   */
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
  /**
   * How values are written: `Intl.NumberFormat` options, `{ style: "currency", currency: "EUR" }`,
   * or a function that writes one amount as text (`ChartFormatFunction`, which says what it gives
   * up). The function gets the chart's locale as the kit's own take it, so „2,5 s“ is
   * `format={formatDuration}`. A Server Component can't hand one over.
   */
  format?: Intl.NumberFormatOptions | ChartFormatFunction;
  /**
   * Whether the values are whole numbers (visitors, orders, requests): the value axis then
   * marks whole numbers only, so a quiet day's top of 1 reads 0 and 1, not quarters. On where
   * `format` writes no decimals (`maximumFractionDigits: 0`, not a percent; a function that writes
   * a half like a whole), and for ranks (`reversed`). A `step` wins over it.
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
  /**
   * The highest value there can be, which no line of the value axis goes past: 5 for ratings from 1 to
   * 5, 1 for a share. It is a limit and no goal: an axis whose values stay far under it ends where it
   * would without it. Of ranks (`reversed`) it is the last place there is. One that a value lies past is
   * ignored, as nothing is cut off.
   */
  max?: number;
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
  /**
   * Whether zero must stand on the value axis. Default: yes, so sizes are told truthfully. Of
   * ranks (`reversed`) it is the 1, as there is no place 0.
   */
  zero?: boolean;
  /**
   * Turns the value axis over, for places in a ranking: 1 stands on top, so a line that rises has
   * climbed, as it has in the charts beside it. The axis starts at 1 and marks whole places
   * (1, 5, 10, also for an average like 7.4); a `step` under 5 is counted from 1 (1, 3, 5). Only
   * the drawing turns: the readout, the table and the keys say the values as they are. There is no
   * wash, which would hang from the top. A day without a place has no value, not a 0.
   *
   * For ranks only, not for everything that is better when lower: a load time or a cost is an
   * amount, and a line of amounts that rises says "more".
   */
  reversed?: boolean;
  /**
   * The two colours of news, of what lies beyond the usual (a series' `usual`) and of a rise that will
   * pass (`passing`): `status`, green for what is good news and red for what is not, or `accent`, with
   * Indigo in place of the green. The group's where it is left out, else `status`. Where a step can be
   * picked (`lift`) it is `status` whatever is given: there Indigo is what is picked, and nothing else.
   */
  colors?: UsualColors;
  /**
   * Which side is good news, of the usual, of the `target` and of a rise that will pass: `more`
   * (orders, visits; the default), `less` (cancelled orders, a cost), where the target is one to stay
   * under, or `neither`, which takes the text colour for both. Of ranks (`reversed`) a climb is good
   * news without it, whichever of the two is given.
   */
  better?: UsualBetter;
  /**
   * In a group with `stretches`, this chart holds the sum of all the others: it stands higher than
   * they do, the share each of them has is of it, and the list of stretches names only them. One in a
   * group at most, the first of its charts.
   *
   * In a stretch it says what its parts had beyond their usual, added up, so that the figures beside
   * the lanes agree. `own` says what its own line had instead, where the page names that figure
   * elsewhere: a part that did as ever counts for nothing in the sum, though the whole it is in moved.
   * It keeps to that also where a part is told by its `beyond` that it did as ever: give the whole one
   * too, or it says a change that no part has.
   */
  total?: boolean | "own";
  /**
   * In a group with `stretches`, what this chart had beyond its usual in each of them, by their place
   * in that list, where the caller knows it better than the points tell: a stretch that began before
   * the first of them is added up for the rest of it only. A number is written as it is, with its sign,
   * beside the lane and in the list; `null` says that it did as ever, and `undefined`, or a list that
   * ends before, leaves it to the points. On the `total` it is the total's own figure. It is for a chart
   * of one line, as nobody could tell which of two it is about: beside another it does nothing.
   */
  beyond?: readonly (number | null | undefined)[];
  /**
   * A level to reach or stay under, drawn as a quiet line with its name. With a `distance` its name
   * and its value stand beside the plot instead of on the line.
   */
  target?: { value: number; label: string };
  /**
   * Where the line goes if nothing changes, on the rows after the last one that has a value: dotted
   * from there on, as what is not final is, on a soft ground from `low` to `high`. The last measured
   * point is then named today, with its figure over the plot. Where no row has an estimate, the plot
   * ends today and, with a `distance`, the chart says that nobody can say yet.
   *
   * Where a rise is still in today's figure (`passing`), an estimate of the level without it sets off
   * from that level, and one that has the rise in it from today's figure. It counts as one without the
   * rise where its first day has at most a quarter of it left; `passing.ahead` says so for certain.
   *
   * This, `lift`, `passing` and `distance` are for the one series of a chart (a `comparison` may stand
   * beside it) that is read for where it goes; with several and in a group they are ignored. For places
   * in a ranking (`reversed`) they say the same the other way round: the target is reached at its place
   * or above, `low` is the better end, and what is missing, what a step adds and what a rise makes are
   * counted in places, with a plus where the line climbs.
   */
  ahead?: TimeSeriesChartAhead<Row>;
  /**
   * A step the reader has picked, and where the line would end with it: a second dotted line in the
   * accent, which leaves the first where the two part and ends as far from it as the step adds. A
   * step too small to be seen as a line (under 8px at the end) has none, and is named with its amount
   * all the same. Without a `key` the way
   * between is only sketched, so it is said by where it ends. The first line keeps its place, unless the
   * step ends past the value axis, which then grows to hold it. `null` while no step is picked, where
   * one could be: the place of its words is then kept (one line for its `label`; a longer one takes
   * more once it is picked).
   */
  lift?: TimeSeriesChartLift<Row> | null;
  /**
   * A stretch of the line that will not last (a day of press, a sale), with the level it stands on:
   * coloured where the two part, and named with what it makes today, as long as it still does. With no
   * estimate (`ahead`) nor `distance` the last point is named by its own day, which may be weeks ago;
   * a chart that knows it is today's says so (`words={{ way: { today: "Heute" } }}`).
   */
  passing?: TimeSeriesChartPassing<Row>;
  /**
   * Measures how far the end is from the `target`: a dimension line at the end of the plot, the figure
   * in its middle, and beside it what every mark of the way is, with its figure. Where the chart is
   * narrow the words are rows under it. With no estimate (`ahead`) it measures from today. Leave it
   * off where a part beside the chart says so; the marks then only have their names, over the plot.
   * An end that is written as the target is has reached it, also a little short of it: „am Ziel“ then
   * stands in the figure's place, and no line is drawn. In a short form („1,5 Mio. €“) what is missing
   * is written finer than the two, and is said all the same.
   * Inside a `Shortfall`, which stands in its place, it never shows.
   */
  distance?: boolean;
  /**
   * What happened when: a raised mark over the plot with the symbol of its kind, tied to its day, or
   * a quiet ground under a span (`until`), with a mark where it begins unless `flag: false`. Each
   * belongs to the point whose stretch holds it (the `interval` decides: on a chart of days, the
   * whole day; on one of quarters, the quarter). Days whose marks would touch share one, which shows
   * the symbols of the first of its markers in this list: put what explains the figures first. One
   * outside the data's range is not drawn. Pointing at a mark lights its days and names what
   * happened, also without a `readout`; the table and the keyboard's announcement name the markers
   * of each point, and Enter follows the link of a point's only linked marker (`onMarkerClick` opens
   * it in place).
   *
   * The readout names a few and counts the rest. Pressing a mark whose days hold two markers or more,
   * or Space on such a day, opens a sheet with all of them, where each link can be followed; the same
   * press again, Escape or a press elsewhere closes it. A mark of one marker opens nothing: it is
   * that marker's link, or its readout has said it all. Where points are chosen (`onPointClick`), the
   * press is the point's.
   *
   * A point that stands for a week or a month holds several days. Where such markers are listed each
   * with its day, they go by the day; within one they keep the order of this list.
   */
  markers?: readonly TimeSeriesChartMarker[];
  /**
   * How the marks stand over a long time, a year or more, where a chip on every day would be a row
   * of numbers. They then stand in a strip: every day something happened has a notch, and only what
   * counts (a marker that is not `minor`) a chip and a line, up to twelve days of it. Pressing a
   * chip or a notch opens a list of all that happened there.
   *
   * `names` writes the names beside the chips (a marker's `short`, else its `label`), each with its
   * `value` and its day. All of them stand there or none: in a plot too narrow for that they are a
   * list under the chart, with the whole labels, and with more than twelve of them there are chips
   * alone. `chips` keeps to the chips, which is always 40px high and says what each was only where
   * a reader points.
   *
   * Left out, a chart has a chip on every day, as a short time wants it, until one of its markers
   * says whether it is `minor`, or `marksAt` is `under`: then it is `names`. Name it where the markers come and go with a
   * range, so that the chart keeps one look.
   */
  marks?: MarksLook;
  /**
   * Which side of the plot that strip stands on: `under` it where the room over it is taken (a
   * figure of its own over each day), between the plot and its dates. A line on its way (`ahead`)
   * has the words of today there, so its marks stand under it unless you say `over`.
   */
  marksAt?: MarksSide;
  /**
   * Points still being counted or estimated: the line into the first of them and on to the end
   * is dashed, its wash and colour kept. `true` is the last point (today, this month);
   * `{ from: "2026-12-17" }` every point from a moment on, in the forms `x` takes, the point whose
   * stretch holds it included (on a chart of days, the whole 17th); `{ last: 3 }` the last three.
   * A moment before the data, or a count as large as it, dashes the whole line. Every series
   * takes it, unless the series says otherwise (its own `incomplete`). Of a line on its way (`ahead`)
   * the last point is today's.
   */
  incomplete?: TimeSeriesChartIncomplete;
  /**
   * Whether a readout follows the pointer. Leave it on unless the figure above shows the value; what
   * happened (`markers`) is said on its days either way.
   */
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
   *
   * On a mark over a day it is told of that day too, with every one of its `markers`, and the sheet
   * that lists them does not open: one press has one answer. Space opens it there. In a strip
   * (`marks`) a press on a mark opens the sheet as ever, and only one in the plot is the point's.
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
   * lines and for periods without a flag (`details`), what stands for a value at a moment that has none (`quiet`, for a series
   * that names such moments: „Nichts zu messen“), and what is said of the way to its target (`way`,
   * itself in part). Each one left out is the provider's.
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
  /** What it says of a way to its target (`ahead`, `distance`). */
  way?: Partial<TimeSeriesChartWayWords>;
};

/**
 * Where a run still being counted starts dashing a line, as a share of the width: at the point
 * before the first one still being counted, so the dash runs into it; before the plot (-1) where
 * every point is; null where the line stays solid. Only a line can be dashed: a single point is a
 * disc.
 */
const splitAt = (
  run: TimeSeriesChartIncomplete,
  { times, xs }: { times: readonly number[]; xs: readonly number[] },
  clock: ChartClock,
): number | null => {
  const counting = times.length >= 2 ? firstIncomplete(run, times, clock) : null;
  return counting === null ? null : counting > 0 ? xs[counting - 1]! : -1;
};

/** No days being read: one value, so that what is drawn of them is not drawn anew. */
const NO_DAYS: readonly number[] = [];

/** What runs through a group's charts: from the row before to the end of its own (`chart-group`). */
const through = "-top-(--group-reach) -bottom-(--group-rest)";

/** How much higher the plot of the sum of a group's charts is than theirs. */
const TOTAL = 1.625;

/**
 * The stretches a line bridges, as shares of the width: from the point before a run of quiet
 * rows to the point after it. A run at either end of the line, or beside a gap, has no line
 * over it.
 */
function bridges(
  points: readonly MaybePoint[],
  rowOf: readonly number[],
  isQuiet: (row: number) => boolean,
): [number, number][] {
  const spans: [number, number][] = [];
  points.forEach((point, index) => {
    const next = points[index + 1];
    if (!point || !next) return;
    // In a group a chart of weeks also passes over days it has no row for.
    for (let row = rowOf[index]! + 1; row < rowOf[index + 1]!; row++)
      if (isQuiet(row)) return void spans.push([point.x, next.x]);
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
 * Keyboard: the plot is one stop; the arrows walk the points, Home and End jump to the picture's
 * ends, Escape leaves, and each point is said aloud. The first arrow stands on the last point with a
 * figure of the chart's own series that are shown, also where a target, an estimate, days known to have
 * none (`quiet`) or a period to compare with go on past it: the days ahead are read from there. A
 * visually hidden table carries every value as well.
 *
 * `markers` say what happened when (a release, a campaign), so a jump in the line can be read
 * against it. Word their labels for the reader, short; mark what explains the figures, not
 * every change. Pressing the mark of a day with several, or Space on it, opens them all. Over a long
 * time keep the changes too, but tell them apart (`minor`): `marks` then gives a chip and a name to
 * what counts, and a notch to the rest, and Page Up and Page Down walk the days something happened
 * on.
 *
 * Several measures over the same days stand in a `TimeSeriesChartGroup`, a chart each, and are read
 * together.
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
  reversed = false,
  integer: integerProp,
  // Not `step`: that is the width of one point's stretch, for the band below.
  step: lineStep,
  max,
  locale,
  timeZone,
  interval: intervalProp,
  height: heightProp,
  zero = true,
  colors: colorsProp,
  better: betterProp,
  beyond,
  total = false,
  target,
  ahead,
  lift,
  passing: passingRise,
  distance = false,
  markers,
  marks,
  marksAt: marksAtProp,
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
  const { messages, tag: provided } = useLocale();
  const group = useChartGroup();
  const tag = group?.locale ?? provided;
  // What stands beside the plot, on its scale (a `Shortfall` around the chart); in a group, nothing.
  const neighbour = usePlotAside();
  const aside = group ? null : neighbour;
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
  const grouped = group !== null;
  const marksAt = group ? "over" : (marksAtProp ?? (ahead ? "under" : "over"));
  // A server does not know the days of a group's other charts: the marks wait for them, rather than
  // standing on this chart's own range first and jumping.
  const placed = !group || group.time !== undefined;
  const lanes = group?.stretches;
  const inLanes = lanes !== undefined;
  const height =
    heightProp ?? (group ? Math.round(group.height * (lanes && total ? TOTAL : 1)) : 240);
  const given = betterProp ?? group?.better;
  // Whoever says of ranks that less is better means the smaller number, and so the line that climbs.
  const better = reversed && given === "less" ? "more" : given;
  const { grid: axisGridRef, sizer: axisSizerRef } = useAxisColumn<
    HTMLDivElement,
    HTMLDivElement
  >();
  const svg = useRef<SVGSVGElement>(null);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const [scrub, setScrub] = useState<Scrub | null>(null);
  const numbers = chartFormat(locale ?? tag, format);
  const integer = integerProp ?? (reversed || writesWhole(format, locale ?? tag));
  const masked = useMasked(maskedProp);
  const [said, setSaid] = useSaid(masked);
  const unit = maskUnit(locale ?? tag, format);

  const zone = useZone(group?.timeZone ?? timeZone);
  const shared = group?.time;
  const moments = useMemo(() => data.map((row) => row[x] as TimeValue), [data, x]);
  // `held` are the chart's own points. In a group a row stands for each of the group's stops, so all
  // charts count alike; where this chart has none, `missing` says whether that is a gap in its line.
  // `passing` is the pass in which its new moments are not yet among the group's.
  const main = ownSeries(series);
  // The one line that may be on a way to a target.
  const alone = main.length === 1 && !grouped;
  const onWay = alone ? main[0] : undefined;
  const aheadKey = alone ? ahead?.key : undefined;
  // Where a step can be picked, Indigo says that it is, and nothing else.
  const colors = alone && lift !== undefined ? "status" : (colorsProp ?? group?.colors);
  const valueKeys = series.map((entry) => entry.key).join("\n");
  const { clock, held, rows, missing, passing, until } = useMemo(() => {
    const clock =
      shared?.clock ?? chartClock(moments, { interval: grouped ? undefined : intervalProp, zone });
    const points = pointTimes(moments, clock, zone);
    let held = points.map(({ index, time }) => ({ row: data[index], time }));
    const until = held.at(-1)?.time;
    // Days nobody can say anything of are not drawn: a plot that waits for an estimate ends today.
    if (aheadKey !== undefined) {
      const says = [aheadKey, ...valueKeys.split("\n")];
      held = held.slice(
        0,
        held.findLastIndex(({ row }) => says.some((key) => numberIn(row, key) !== null)) + 1,
      );
    }
    if (!shared) return { clock, held, rows: held, missing: undefined, passing: false, until };
    const at = shared.rowsAt(points);
    return {
      clock,
      held,
      rows: shared.times.map((time, stop) => {
        const index = at[stop];
        return { row: index === undefined ? undefined : data[index], time };
      }),
      missing: missingAt(at, shared.times),
      passing: !sameMoments(shared.moments.get(id), moments),
      until,
    };
  }, [data, moments, intervalProp, zone, grouped, shared, id, aheadKey, valueKeys]);
  const { interval } = clock;
  const times = useMemo(() => rows.map((entry) => entry.time), [rows]);
  const start = times[0] ?? 0;
  const end = times.at(-1) ?? 0;
  const xs = useMemo(() => shared?.xs ?? pointFrame(times).xs, [shared, times]);

  // The points the chart has rows for: in a group, not every moment.
  const own = useMemo(() => {
    const has = rows.flatMap(({ row }, index) => (row === undefined ? [] : [index]));
    return { times: has.map((index) => times[index]!), xs: has.map((index) => xs[index]!) };
  }, [rows, times, xs]);

  // Colours follow the series, not their place among those shown: hiding one repaints nothing.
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
  // The one series that is held against what is usual for it: in lanes, and in a chart by itself
  // whose line is not on its way somewhere.
  const settled = alone && !ahead && !passingRise && !distance;
  const against = inLanes || settled ? heldSeries(main, reversed) : undefined;
  const heldAt = (row: unknown): HeldPoint => pointOf(row, against);
  /** What it is held against at each of the moments. */
  const heldPoints = useMemo(
    () => {
      const points = against ? rows.map(({ row }) => heldAt(row)) : [];
      // By itself it is held against something once a day has both. In a group the column says it.
      return inLanes || points.some(isCompared)
        ? points
        : points.map((point) => ({ ...point, usual: null }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, series, reversed, inLanes, settled],
  );
  // A single series has no legend to bring it back with: it shows, whatever was hidden before.
  const shown = series.filter((entry) => series.length === 1 || !hidden.has(entry.key));
  // Comparison first, so the news is drawn over the context.
  const drawn = [...shown].sort(
    (a, b) => Number(b.kind === "comparison") - Number(a.kind === "comparison"),
  );
  const area = variant === "area" && main.length === 1 && !reversed;
  const hasValues = useMemo(
    () => held.some(({ row }) => series.some((entry) => numberIn(row, entry.key) !== null)),
    [held, series],
  );

  const besides = aside?.values;
  // The way to the target: read from the rows, before the axis, which has to hold it. A part beside
  // the plot, on its scale, measures it already.
  const aim =
    distance && !aside && target !== undefined && known(target.value) ? target.value : undefined;
  const way = useWay(
    held,
    {
      // It goes with its line, where the legend hides that.
      value: shown.find((entry) => entry === onWay)?.key,
      ahead: ahead?.key,
      low: ahead?.low,
      high: ahead?.high,
      next: lift?.key,
      without: passingRise?.key,
      risen: passingRise?.ahead,
    },
    {
      target: aim,
      better,
      lift: known(lift?.value) ? lift?.value : undefined,
      ranks: reversed,
      numbers,
    },
    numberIn,
  );
  // With nothing to measure from, the target is the line with its name that it is without.
  const measured = way !== undefined && aim !== undefined;

  const axis = useMemo((): SpikeAxis => {
    // What stands beside the line that is held against its usual, or everything without one.
    const values: (number | null)[] = target ? [target.value] : [];
    if (besides) values.push(...besides);
    if (way) values.push(...wayValues(way, max));
    for (const entry of shown)
      if (entry !== against) for (const { row } of held) values.push(numberIn(row, entry.key));
    const points = against ? held.map(({ row }) => heldAt(row)) : [];
    // What stands beside a chart by itself takes its place from an even scale, and one whose lines are
    // asked for has them.
    if (against && zero && (inLanes || (!besides && lineStep === undefined))) {
      const marked = spikeAxis(
        points.map(({ value }) => value),
        points.flatMap(({ value, usual }) =>
          usual === null ? [] : value === null ? [usual] : [value, usual],
        ),
        {
          others: values.filter((each) => each !== null),
          quiet: points.every((point) => beyondAt(point) === 0),
          integer,
        },
      );
      if (marked) return marked;
    }
    // The level needs its place on any axis: it is drawn, and washed up to.
    for (const { value, usual } of points) values.push(value, usual);
    const axisOf = (count: number) =>
      (reversed ? rankAxis : valueAxis)(extent(values), {
        zero: zero || area,
        count,
        integer,
        step: lineStep,
        maxLines: linesFor(height),
        max,
      });
    const axis = axisOf(height < 160 ? 3 : 4);
    // A slim chart of a group keeps its numbers apart.
    return grouped && axis.ticks.length > linesFor(height) ? axisOf(2) : axis;
    // `shown` is derived from `series` and `hidden`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    held,
    series,
    hidden,
    target?.value,
    besides,
    way,
    zero,
    reversed,
    area,
    height,
    integer,
    lineStep,
    max,
    grouped,
    inLanes,
    settled,
  ]);
  // Without any value a chart of a group keeps its place and its baseline, but has no scale.
  const scaled = !group || hasValues;
  // What a chart without any row says; in a group the column does, and the first chart for all of
  // them where none has one.
  const nothing = group?.time?.times.length === 0;
  const untold = !group || (group.first === id && nothing);
  const up = (number: number) => placeOn(axis, number);
  const ticksAt = useAxisTicks(axis.ticks, axis.domain, axis.bend);
  // A short line beside a number is all there is of it: on whole pixels, or each is of another weight.
  const valueTicks = axis.marked
    ? ticksAt.map((tick) => ({ ...tick, at: Math.round(tick.at * height) / height }))
    : ticksAt;
  const values = (
    <AxisLabels
      ticks={valueTicks}
      locale={locale ?? tag}
      format={format}
      masked={masked}
      marked={axis.marked}
      className={cn(lanes && "top-(--group-axis)")}
    />
  );
  // The line at the plot's foot: the lowest value, or the last place of a ranking.
  const foot = reversed ? axis.ticks.length - 1 : 0;
  const axisLabel = numbers.axisFor(axis.ticks, ownLine(axis));
  // Of ranks, which have no wash, it is the foot too: one that comes with an amount grows from there.
  const base = reversed ? 1 : 1 - Math.min(1, Math.max(0, up(0)));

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
        if (quietAt(row, entry) || (row === undefined && !missing?.has(index))) return;
        const number = numberIn(row, entry.key);
        points.push(number === null ? null : { x: xs[index]!, y: 1 - up(number) });
        rowOf.push(index);
      });
      shapes.push({ key: entry.key, curve, base, points });
      rowsOf.push(rowOf);
    }
    return { shapes, rowsOf };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, xs, series, hidden, axis, curve, missing]);
  const counted = against && firstIncomplete(against.incomplete ?? incomplete, own.times, clock);
  const heldLine = useHeldLine({
    shapes,
    rowsOf,
    order: against ? drawn.indexOf(against) : -1,
    held: heldPoints,
    times,
    xs,
    counting: typeof counted === "number" ? own.times[counted]! : Infinity,
    axis,
    lit: lanes?.lit,
  });
  const drawnWay = useDrawnWay({
    way,
    shapes,
    rowsOf,
    xs,
    height,
    up,
    order: onWay ? drawn.indexOf(onWay) : -1,
  });
  useMorph(svg, (heldLine ?? drawnWay)?.moving ?? shapes, passing);
  // Each marker keeps its place in the caller's list as its key, and the caller's own object.
  const hiddenValue = masked ? messages.masked.hidden : undefined;
  const places = useMemo(
    () => placeMarkers(keyMarkers(markers, hiddenValue), times, clock),
    [markers, hiddenValue, times, clock],
  );
  const withMarkers = !group && places.flags.length + places.spans.length > 0;
  // They stand in a strip (`marks`), or as chips tied to their points.
  const withFlags = withMarkers && places.flags.length > 0;
  const withPeriods = withMarkers && hasPeriods(places);
  const look = withFlags ? marksLook(markers, marks, marksAt) : undefined;
  const strip = useMemo(
    () => (look ? planStrip(places, { times, xs, clock }, look, locale ?? tag) : undefined),
    [look, places, times, xs, clock, locale, tag],
  );
  const flagged = withFlags && !strip;
  // A way is read for when it gets there: it names more of its months than a chart of the past.
  const dense = way !== undefined;
  const centred = strip !== undefined;
  const ticks = useMemo(
    () =>
      timeTicks(start, end, {
        ...clock,
        ...(dense && { counts: [10, 7, 3] }),
        labels: { locale: locale ?? tag, centred },
      }),
    [start, end, clock, dense, locale, tag, centred],
  );
  // A raised chip of more than one marker opens them all, as a mark of a strip does.
  const raised = useMemo(
    () => (flagged ? raisedDays(places, { times, xs, clock }, locale ?? tag) : undefined),
    [flagged, places, times, xs, clock, locale, tag],
  );
  const layouts = useMemo(
    () => (group || strip ? [] : layMarks(places.flags, xs)),
    [group, strip, places, xs],
  );
  const withYear = rows.length > 0 && crossesYear(start, end, clock.zone);
  const momentAt = (index: number, year = withYear) =>
    pointLabel(times[index]!, interval, {
      locale: locale ?? tag,
      withYear: year,
      zone: clock.zone,
    });
  /** The same as the head of a group's column writes it, for its own points. */
  const headsAt = () =>
    inLanes && interval === "week"
      ? weekHeads(times, clock, { locale: locale ?? tag, weekFrom: messages.charts.weekFrom })
      : times.map((_, index) => momentAt(index));

  // --- the point under the pointer ------------------------------------------------------------

  const read = group ? group.active : scrub;
  const active = read && rows[read.index] ? read : null;
  const activeIndex = active?.shown ? active.index : null;
  // The days being read that something happened on: the one under the pointer, or all of the mark
  // it is on. In a group the marks are the group's.
  const mark = active?.mark;
  const lit: readonly number[] = useMemo(() => {
    const marks = group ? group.strip && group.places : withFlags ? places : undefined;
    if (activeIndex === null || !marks) return NO_DAYS;
    const flagged = (day: number) => marks.flags.some(({ index }) => index === day);
    // Other data may have taken what the pointer is on.
    if (mark) return mark.every(flagged) ? mark : NO_DAYS;
    return flagged(activeIndex) ? [activeIndex] : NO_DAYS;
  }, [mark, activeIndex, group, withFlags, places]);

  /** A series' colour at a moment: of one held against its usual, that of the piece it is on there. */
  const colorAt = (entry: TimeSeriesChartSeries<Row>, index: number) => {
    if (entry !== against) return colorOf(entry);
    // Of one nobody knows the usual of, it is the text colour, as its line is drawn.
    if (!heldLine?.known) return "var(--lf-text)";
    const off = beyondAt(heldPoints[index]);
    if (off === 0) return "var(--lf-text-muted)";
    return usualPaint(off < 0 ? "less" : "more", better, colors).ink;
  };

  // The one line a mark points at: with several, a disc on each would be more marks than days.
  const leading = drawn.filter((entry) => entry.kind !== "comparison");
  const pointedAt = leading.length === 1 ? leading[0] : undefined;
  const ink = pointedAt ? colorOf(pointedAt) : "var(--lf-text)";
  // The points that are drawn as a disc of their own: those no line reaches (the one month with a
  // figure, a value between two gaps), as a line would show one only as wide as itself, and those
  // a mark over the plot stands for.
  const discs = drawn.flatMap((entry, order) => {
    const points = shapes[order]?.points ?? [];
    const alone = lonePoints(points).map(({ index, point }) => ({
      entry,
      index: rowsOf[order]![index]!,
      point,
      marked: false,
    }));
    if (entry !== pointedAt || !flagged) return alone;
    const marked = places.flags.flatMap(({ index }) => {
      const point = points[rowsOf[order]!.indexOf(index)];
      return point ? [{ entry, index, point, marked: true }] : [];
    });
    return [
      ...alone.filter((dot) => !marked.some(({ index }) => index === dot.index)),
      ...marked,
      // Today and the day it is reached have a mark of their own there.
    ].filter(({ index }) => entry !== onWay || (index !== way?.today && index !== way?.reached));
  });
  const hasDisc = (entry: TimeSeriesChartSeries<Row>, index: number) =>
    discs.some((dot) => dot.entry === entry && dot.index === index);
  const light: Lit | null =
    lit.length === 0 || strip
      ? null
      : {
          key: lit.join(" "),
          color: (() => {
            const { tone: shared } = flagLook(
              places.flags.filter(({ index }) => lit.includes(index)).flatMap((f) => f.markers),
            );
            return shared === undefined ? ink : seriesPaint(shared).fill;
          })(),
          days: lit.flatMap((index) => {
            const x = xs[index];
            if (x === undefined) return [];
            const number = pointedAt ? numberIn(rows[index]?.row, pointedAt.key) : null;
            return [{ x, up: number === null ? null : up(number) }];
          }),
        };

  /** What is usual at a moment, in words, and whether the value there is beyond it. */
  const usualAt = (index: number): Pick<ReadoutRow, "usual" | "beyond"> => {
    const point = heldPoints[index];
    if (!point || point.usual === null || point.value === null || masked) return {};
    return {
      usual: messages.charts.usualAt(numbers.value(point.usual)),
      beyond: beyondAt(point) !== 0,
    };
  };
  // What is said of the way: beside the plot, in the readout, by the keys and in the table.
  const parts = drawnWay?.parts ?? null;
  const saysWay = useMemo(
    (): WayContext | undefined =>
      way && {
        way,
        words: { ...messages.charts.way, ...wordsProp?.way },
        labels: {
          target: target?.label,
          ahead: ahead?.label,
          lift: lift?.label,
          passing: passingRise?.label,
        },
        write: numbers.value,
        apart: (one, other) => farApart(numbers, one, other),
        locale: locale ?? tag,
        format,
        unit,
        times,
        interval,
        zone: clock.zone,
        colors,
        better,
        hidden: masked ? messages.masked.hidden : undefined,
        until: until ?? 0,
        expected: aheadKey !== undefined,
        now: wordsProp?.way?.[interval === "day" ? "today" : "now"],
        parts,
      },
    // Every text of it. `numbers` and `unit` are one per locale and format.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      way,
      parts,
      times,
      until,
      clock,
      colors,
      better,
      numbers,
      masked,
      messages,
      wordsProp?.way,
      target?.label,
      ahead?.label,
      lift?.label,
      passingRise?.label,
      aheadKey,
    ],
  );
  const beyondStyle: BeyondStyle = {
    signed: signedFormat(locale ?? tag, format),
    written: numbers.written,
    colors,
    better,
    masked: masked ? unit : undefined,
  };
  // By itself it says of its usual level what a group's column says of its lanes.
  const saysUsual: UsualContext | undefined =
    against && !grouped && shown.includes(against)
      ? {
          points: heldPoints,
          write: numbers.value,
          style: beyondStyle,
          hidden: messages.masked.hidden,
          words: messages.charts,
        }
      : undefined;
  const saysOwn = saysUsual !== undefined;
  // What the table says beside the values of the series.
  const beside = useMemo(
    () => (saysWay ? wayTable(saysWay) : saysUsual && usualTable(saysUsual)),
    // Every text of it. `numbers` and `unit` are one per locale and format.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [saysWay, saysOwn, heldPoints, numbers, masked, messages, colors, better],
  );
  const readoutRows = (index: number): ReadoutRow[] => [
    ...valueRows(index),
    ...(saysWay ? wayRows(saysWay, index) : []),
    ...(saysUsual ? usualRows(saysUsual, index) : []),
  ];
  const valueRows = (index: number): ReadoutRow[] =>
    shown.flatMap((entry): ReadoutRow[] => {
      const { row } = rows[index]!;
      const number = numberIn(row, entry.key);
      const quiet = quietAt(row, entry);
      // A gap says nothing; a moment known without a value says so, in the caller's words. Beside
      // the values of other charts a gap is said too, or this one's name would be missing.
      if (number === null && !quiet && !group) return [];
      return [
        {
          key: entry.key,
          color: colorAt(entry, index),
          mark: "line",
          ...(entry === against && usualAt(index)),
          value:
            number === null
              ? quiet
                ? words.quiet
                : messages.charts.missing
              : masked
                ? messages.masked.hidden
                : numbers.value(number),
          masked: masked && number !== null ? unit : undefined,
          quiet: number === null,
          label: entry.label,
          forced: inkOf(entry),
        },
      ];
    });
  const points = useMemo(() => rows.map(({ row }) => row as Row), [rows]);
  const lines = useDetails(points, group ? undefined : details, {
    locale: locale ?? tag,
    format,
    masked,
  });
  // What the readout says of a point; with lines of the caller's it keeps room for them all.
  const contentOf = (index: number): ReadoutContent => ({
    title: momentAt(index),
    rows: readoutRows(index),
    details: lines && foldDetails(lines[index]!, messages.charts.others),
    ...listNotes(
      notesAt(index, places, strip?.dayOf, strip?.inOrder),
      false,
      messages.charts.others,
    ),
  });
  const reached = active !== null;
  const widest = useMemo(
    () => (lines && reached ? widestOf(rows.map((_, index) => contentOf(index))) : undefined),
    // Every text it reads; `lines` changes with the rows, the format, the language and `masked`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reached, lines, series, hidden, places, clock, messages, words.quiet],
  );
  const {
    plot,
    reach,
    fit,
    above: over,
  } = useReadoutPlace(details !== undefined || withFlags || way !== undefined);
  // Values alone are narrow enough to stand beside their point anywhere.
  const above = details !== undefined || lit.length > 0 || way !== undefined ? over : undefined;
  // What is said of the place being read: of a mark over several days each day and what happened on
  // it, else the point's values and marks. Without a readout only the marks are said: the figure
  // above says the value, and nothing else says what happened.
  const sayingOf = (index: number, mark: readonly number[] | undefined): ReadoutContent | null => {
    const others = messages.charts.others;
    if (mark && mark.length > 1)
      return listNotes(
        notesByDay(
          strip ? daysOf(strip, mark) : mark,
          places,
          momentAt,
          strip?.dayOf,
          strip?.inOrder,
        ),
        above !== undefined,
        others,
      );
    if (readout) return contentOf(index);
    if (lit.length === 0) return null;
    return {
      title: momentAt(index),
      ...listNotes(
        notesAt(index, places, strip?.dayOf, strip?.inOrder),
        above !== undefined,
        others,
      ),
    };
  };
  const sentence = (index: number) => {
    const values = readoutRows(index)
      // „Klickrate: Nichts zu messen“: words in the place of a value are set off from the name.
      .map((row) => `${row.label}${row.quiet ? ":" : ""} ${row.value}`)
      .join(", ");
    return sayParts([
      `${momentAt(index)}: ${values}`,
      sayDetails(lines?.[index] ?? []),
      ...sayMarked(places.at(index), words.markers),
    ]);
  };
  // The table's links: Enter on a point follows the one of its only linked marker.
  const table = useRef<HTMLTableElement>(null);
  const pointAt = (index: number): TimeSeriesChartActive<Row> => ({
    index,
    row: rows[index]!.row as Row,
    markers: places.at(index).map((marker) => marker.own),
  });

  // The caller hears of a change of point, and of the readout going: from the event itself.
  const show = (
    index: number,
    how: { touch?: boolean; keyboard?: boolean; mark?: readonly number[] } = {},
  ) => {
    if (activeIndex !== index) onActiveChange?.(pointAt(index));
    reach();
    setScrub((old) => ({
      index,
      shown: true,
      // A readout that was gone comes back where it is wanted, not travelling from where it left.
      entry: old?.shown ? old.entry : (old?.entry ?? 0) + 1,
      touch: how.touch ?? false,
      keyboard: how.keyboard ?? false,
      mark: how.mark,
    }));
    if (how.keyboard) setSaid(sentence(index));
  };
  const leaveDay = () => {
    if (activeIndex !== null) onActiveChange?.(null);
    setScrub((old) => (old?.shown ? { ...old, shown: false, touch: false } : old));
  };
  /** What the keys do with what happened, said after how they walk the points. */
  const opening = strip
    ? messages.charts.hintMarkers
    : raised?.flags.some(({ markers }) => markers.length > 1)
      ? messages.charts.hintOpen
      : undefined;
  // The days of an open list stay lit, wherever the pointer and the focus go, until it closes.
  const list = useMarkList({
    ...{ days: strip ?? raised, raised: raised && FLAG_STRIP, xs, times, plot },
    onOpen: (index, mark) => show(index, { mark }),
    onLeave: leaveDay,
  });
  const hide = () => {
    if (!list.opened) leaveDay();
  };

  // A click's own place too: a tap's click comes where the finger lifted, after the point went. On a
  // mark it is the nearest of the mark's days: beside them the chip is wider than they are.
  const placeAt = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = box.width > 0 ? (event.clientX - box.left) / box.width : 0;
    const mark = markAt(event)?.filter((index) => xs[index] !== undefined);
    if (!mark || mark.length === 0)
      return { index: bandDay(event, strip, xs, at) ?? nearest(xs, at), mark: undefined };
    return {
      index:
        mark[
          nearest(
            mark.map((index) => xs[index]!),
            at,
          )
        ]!,
      mark,
    };
  };
  const finger = useRef<number | null>(null);
  const keptMark = useKeptMark(scrub, finger, plot, hide);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" || rows.length === 0) return;
    // One finger owns the scrub until it lifts; a second one is ignored.
    if (finger.current !== null) return;
    finger.current = event.pointerId;
    keptMark.press();
    const { index, mark } = placeAt(event);
    show(index, { touch: true, mark });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (rows.length === 0 || list.opened) return;
    if (event.pointerType !== "mouse" && event.pointerId !== finger.current) return;
    const { index, mark } = placeAt(event);
    if (scrub?.shown && scrub.index === index && sameMark(scrub.mark, mark)) return;
    show(index, { touch: event.pointerType !== "mouse", mark });
  };
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (rows.length === 0) return;
    const place = placeAt(event);
    // Where points are chosen, a press on a raised chip chooses its own: one press, one answer.
    if (!(raised && onPointClick) && list.press(event, place)) return;
    // A marker's flag that is a link goes there; the point is not chosen with it.
    if (event.target instanceof Element && event.target.closest("a")) return;
    onPointClick?.(pointAt(place.index));
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") {
      if (event.type === "pointerleave") hide();
      return;
    }
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    if (!keptMark.stays(event)) hide();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (rows.length === 0) return;
    const last = rows.length - 1;
    // The point that still exists: rows may have gone since it was shown.
    const from = activeIndex;
    const first = () =>
      firstStop(rows.length, (index, of) => holdsFigure(rows[index]!.row, shown, of));
    const walked = strip && walkDays(strip, event.key, from);
    const to =
      event.key === "ArrowRight"
        ? from === null
          ? first()
          : Math.min(last, from + 1)
        : event.key === "ArrowLeft"
          ? from === null
            ? first()
            : Math.max(0, from - 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : walked;
    if (event.key === "Escape" && scrub?.shown) {
      event.preventDefault();
      hide();
      return;
    }
    if (event.key === "Enter" && from !== null) {
      if (followOnlyLink(places.at(from), table.current, event)) {
        event.preventDefault();
      } else if (onPointClick) {
        // A point without a link, or with several (whose flag is no link), is chosen.
        event.preventDefault();
        onPointClick(pointAt(from));
      } else if (list.openDay(from)) {
        event.preventDefault();
      }
      return;
    }
    if (event.key === " " && from !== null && list.openDay(from)) {
      event.preventDefault();
      return;
    }
    if (to === undefined) return;
    event.preventDefault();
    show(to, { keyboard: true });
  };

  // --- in a group -------------------------------------------------------------------------------

  const join = group?.join;
  const leave = group?.leave;
  const tell = group?.tell;
  useLayoutEffect(
    () => join?.({ id, element: plot.current!, moments, timeZone }),
    [join, id, moments, timeZone, plot],
  );
  useLayoutEffect(() => () => leave?.(id), [leave, id]);
  const sumIn = (entry: { key: string } | undefined) =>
    entry ? sumOf(held.map(({ row }) => numberIn(row, entry.key))) : null;
  // Before the charts have joined, the moments the group reads from its children stand for its own, but
  // only where they are all this chart has: figures of fewer would be others a moment later. One that
  // has others keeps its own rows, and what it had in a stretch it cannot say yet.
  const { early } = group ?? {};
  const { laneRows, isUnplaced } = useMemo(() => {
    const own = { laneRows: rows.map(({ row }) => row), isUnplaced: false };
    if (shared || !early || !inLanes) return own;
    const at = early.rowsAt(pointTimes(moments, early.clock, zone));
    if (at.filter((index) => index !== undefined).length !== held.length)
      return { ...own, isUnplaced: true };
    const laneRows = at.map((index) => (index === undefined ? undefined : data[index]));
    return { laneRows, isUnplaced: false };
  }, [shared, early, inLanes, rows, held, moments, zone, data]);
  /**
   * What the column says of a series; only the one held against its usual has one to be beyond, and
   * only a chart's one line is a part of the whole, or the whole.
   */
  const laneOf = (entry: TimeSeriesChartSeries<Row>): Lane => ({
    points:
      shared && entry === against
        ? heldPoints
        : laneRows.map((row) => pointOf(row, entry === against ? entry : { key: entry.key })),
    sum: sumIn(entry),
    ...(main.length === 1 &&
      entry === main[0] && {
        role: total === "own" ? undefined : total ? "total" : "part",
        given: beyond,
      }),
    isUnplaced,
    numbers,
    locale: locale ?? tag,
    words: messages.charts,
    style: beyondStyle,
  });
  // The same figures in a new list are nothing new.
  const beyondKey = beyond?.map(String).join(" ") ?? "";
  const reading = useMemo((): GroupReading => {
    const counting = countingFrom(main, incomplete, own.times, clock);
    return {
      label,
      time: shared,
      columns: series.map((entry) => ({ key: entry.key, label: entry.label })),
      read: readoutRows,
      // A figure still being counted is no value to rest on, however far apart the rows stand.
      has: (index) =>
        !(times[index]! >= counting) &&
        main.every((entry) => numberIn(rows[index]?.row, entry.key) !== null),
      holds: (index, of) => holdsFigure(rows[index]?.row, series, of),
      counting: Number.isFinite(counting) && !furtherApart(own.times, times) ? counting : undefined,
      empty: !hasValues,
      masked,
      total: Boolean(total),
      sum: main.length === 1 ? sumIn(main[0]) : null,
      beyond: (stretch) =>
        beyondInStretch(heldPoints, stretch, main.length === 1 ? beyond : undefined, beyondStyle),
      usualFrom: heldLine?.known ? heldPoints.findIndex(({ usual }) => usual !== null) : null,
      stoodOut: (heldLine?.runs.length ?? 0) > 0,
    };
    // Every text it reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    shared,
    rows,
    series,
    incomplete,
    tone,
    label,
    numbers,
    masked,
    words.quiet,
    messages,
    total,
    beyondKey,
    colors,
    better,
  ]);
  useLayoutEffect(() => tell?.(id, reading), [tell, id, reading]);

  // The words a series may need in the place of a figure, and the figures it has: what the column
  // keeps room for on every day.
  const room = useMemo(
    () =>
      !grouped
        ? []
        : series.map((entry) => {
            const texts: string[] = [];
            const notes = new Set<string>();
            for (const { row } of rows) {
              const number = numberIn(row, entry.key);
              if (number === null)
                notes.add(quietAt(row, entry) ? words.quiet : messages.charts.missing);
              else if (!masked) texts.push(numbers.value(number));
            }
            const own = { figures: patternsOf(texts), notes: [...notes] };
            if (!inLanes) return own;
            const wide = laneRoom(laneOf(entry));
            return {
              figures: [...new Set([...own.figures, ...wide.figures])],
              notes: [...new Set([...own.notes, ...wide.notes])],
              pairs: wide.pairs,
            };
          }),
    // `numbers` is one per locale and format.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      grouped,
      series,
      rows,
      locale,
      tag,
      format,
      masked,
      words.quiet,
      messages,
      inLanes,
      total,
      beyondKey,
    ],
  );
  const figuresAt = (day: number | undefined): GroupFigure[] => {
    const read = day === undefined || !rows[day] ? [] : readoutRows(day);
    return series.map((entry, order) => {
      const row = read[order];
      return {
        key: entry.key,
        label: entry.label,
        // Of a line held against its usual the colour it is drawn in there, grey over the whole time.
        color: rows[day ?? -1]
          ? colorAt(entry, day!)
          : entry === against && heldLine?.known
            ? "var(--lf-text-muted)"
            : colorOf(entry),
        forced: inkOf(entry),
        text: hasValues ? row?.value : messages.charts.missing,
        words: !hasValues || row?.quiet === true,
        masked: masked && hasValues ? unit : undefined,
        aside: row?.usual,
        ...room[order]!,
        ...(lanes &&
          day === undefined &&
          (nothing ? { text: undefined } : laneFigure(laneOf(entry), lanes))),
      };
    });
  };

  // --- drawing --------------------------------------------------------------------------------

  const legendItems: LegendItem[] = series.map((entry) => ({
    key: entry.key,
    label: entry.label,
    // Held against its usual it is grey, but for what stands out.
    color: entry === against && heldLine?.known ? "var(--lf-text-muted)" : colorOf(entry),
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
  const chartSplit = useMemo(() => splitAt(incomplete, own, clock), [incomplete, own, clock]);
  // The days ahead of a line on its way are estimated, not counted: its own run ends today.
  const waySplit = way
    ? splitAt(onWay?.incomplete ?? incomplete, { times: times.slice(0, way.today + 1), xs }, clock)
    : null;
  const activeX = active ? xs[active.index]! : 0;
  const step = rows.length > 1 ? 1 / (rows.length - 1) : 1;
  // The readout: what it says, and where. Of a mark over several days it stands beside them all, on
  // the side with more room.
  const content =
    activeIndex === null || group || list.opened ? null : sayingOf(activeIndex, active?.mark);
  const from = lit.length > 1 ? xs[lit[0]!]! : activeX;
  const to = lit.length > 1 ? xs[lit.at(-1)!]! : activeX;
  const beforeIt = from + to > 1;
  const saying: Saying | null = content && {
    content,
    before: beforeIt,
    x: above ? (from + to) / 2 : beforeIt ? from : to,
    lit: lit.length > 0,
  };

  // The marks of a strip in this plot, a group's in each of its charts; and the room for one over it.
  // Which chart of a group is the first is known once it has joined: until then each keeps the room,
  // and `chart-group` shows only that of the first.
  const inPlot = group ? shared && group.strip : strip;
  const isFirst = group?.first === undefined || group.first === id;
  const stripOver = marksAt === "over" && isFirst ? (group ? group.strip : strip) : undefined;
  const stripUnder = strip !== undefined && !stripOver;

  // What the grey is, and from which day on the line is held against it; the line itself where
  // nothing stood out.
  const usualFrom = saysUsual && heldLine ? heldPoints.findIndex(isCompared) : -1;
  const usualKey =
    usualFrom === -1
      ? undefined
      : (heldLine!.runs.length > 0 ? messages.charts.usualLevel : messages.charts.allAsUsual)(
          usualFrom === 0
            ? undefined
            : shortLabel(times[usualFrom]!, interval, {
                ...{ locale: locale ?? tag, withYear, zone: clock.zone },
              }),
        );

  const wayTold = saysWay && wayTexts(saysWay);
  const todayX = way ? xs[way.today]! : 0;
  const tier = wayTold && riseTier(wayTold, todayX, measured, aside?.width && aside.width + 12);
  const wayEnd = way ? (way.end ?? way.now) : 0;
  const wayDay = way?.end === null ? undefined : wayTold?.day;
  // The words of today stand over the markers' flags; a strip keeps a row of the grid under them.
  const flagStrip = flagged ? FLAG_STRIP : 0;

  return (
    <figure
      // In a group the group is the figure, and this its part.
      role={group ? "presentation" : undefined}
      data-slot="time-series-chart"
      aria-label={group ? undefined : label}
      aria-busy={pending || undefined}
      className={cn(
        group
          ? "relative col-span-full grid min-w-0 grid-cols-subgrid"
          : "flex min-w-0 flex-col gap-4",
        // The names under it, as a list, take its whole width.
        way ? "@container/way" : strip && "@container",
        className,
      )}
      style={{ ...style, "--chart-height": `${height}px` } as CSSProperties}
      {...props}
    >
      {!group && series.length > 1 && <ChartLegend items={legendItems} onToggle={toggle} />}
      <UsualKey text={usualKey} />
      {wayTold && !measured && <WayKeys texts={wayTold} tier={tier} />}
      {group && (
        <GroupHead
          name={label}
          figures={figuresAt(group.day)}
          lane={inLanes}
          dates={shared ? undefined : headsAt()}
        />
      )}

      <div
        ref={group ? undefined : axisGridRef}
        className={cn(
          "relative grid gap-x-3",
          group
            ? "col-span-2 col-start-1 grid-cols-subgrid pt-(--group-strip)"
            : "grid-rows-[auto_auto] gap-y-2",
          // Each part of a strip keeps its own room, as some take none at a width.
          strip && [
            "gap-y-0 [--marks-full:100cqw]",
            // The keys walk its marks, so the ring goes round them too, and round the dates.
            "rounded-xs has-[>[data-slot=time-series-chart-plot]:focus-visible]:outline-2 has-[>[data-slot=time-series-chart-plot]:focus-visible]:outline-offset-8 has-[>[data-slot=time-series-chart-plot]:focus-visible]:outline-accent",
          ],
          // Where the words beside the plot are higher than it, the marks of time stay under it.
          measured && (stripUnder ? "grid-rows-[auto_auto_1fr]" : "grid-rows-[auto_1fr]"),
          // Room above the plot for the markers' flags.
          flagged && "pt-9",
          !group && axisGrid,
          aside && valuesGiveWay.grid,
        )}
        style={
          wayTold &&
          ({
            paddingTop: flagStrip + LANE,
            "--readout-after": measured ? `${MEASURE}px` : undefined,
          } as CSSProperties)
        }
      >
        {stripOver && (
          // In a row before the first: the plot and its axis keep theirs.
          <MarkStripRoom
            strip={stripOver}
            className={cn("col-start-2 row-[span_1/1]", group && "@2xl/group:hidden")}
          />
        )}
        {/* The axis' column is as wide as its widest label: every label once, unseen. */}
        <div
          ref={axisSizerRef}
          aria-hidden
          className={cn(
            "invisible col-start-1 row-start-1 grid h-(--chart-height) text-xs tabular-nums",
            axisSizer,
            aside && valuesGiveWay.values,
          )}
        >
          {masked && scaled ? (
            // As wide as a masked number of the axis: nothing of the values is written here.
            <MaskedValue unit={unit} count={AXIS_GLYPHS} className="col-start-1 row-start-1" />
          ) : (
            scaled &&
            axis.ticks.map((tick) => (
              <span key={tick} className="col-start-1 row-start-1">
                {axisLabel(tick)}
              </span>
            ))
          )}
        </div>
        {rows.length > 0 &&
          scaled &&
          (aside ? <div className={cn("contents", valuesGiveWay.values)}>{values}</div> : values)}

        {wayTold && (
          <WayLane texts={wayTold} x={todayX} tier={tier} apart={stripOver !== undefined} />
        )}
        <PlotRow grouped={grouped}>
          <div
            ref={plot}
            data-slot="time-series-chart-plot"
            data-live={live || undefined}
            data-scrubbing={active?.shown && active.touch ? "touch" : undefined}
            // In a group the group is what the pointer and the keys walk.
            {...(!group && {
              role: "group",
              "aria-roledescription": words.chart,
              // The keys are named only where there is something to walk.
              "aria-label":
                rows.length > 0 ? `${label}. ${words.hint}${opening ? ` ${opening}` : ""}` : label,
              tabIndex: rows.length > 0 ? 0 : undefined,
              onPointerDown,
              onPointerMove,
              onPointerUp: onPointerEnd,
              onPointerCancel: onPointerEnd,
              onPointerLeave: onPointerEnd,
              onClick,
              onKeyDown,
              onBlur: hide,
            })}
            className={cn(
              "relative col-start-2 row-start-1 h-(--chart-height) touch-pan-y select-none",
              lanes && "mt-(--group-lift)",
              // A plot whose points can be chosen says so under the pointer.
              !group && onPointClick && "cursor-pointer",
              // The flags are kept inside the plot's width by its own (`MarkerLayer`), and so is a
              // readout with lines of the caller's, or of a way (`aboveAlong`).
              (withFlags || details || group || way) && "@container",
              // Browsers in which a size container stacks its content for itself would draw the
              // marks of time over a readout taller than the plot. Only while it shows, or the
              // chart stays over a page's sticky bar.
              !group && (details || way) && active?.shown && "z-10",
              // What a mark says may be taller than the plot too; still under a page's bar.
              !group && !details && !way && lit.length > 0 && "z-1",
              "rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
              strip && "focus-visible:outline-hidden",
            )}
          >
            {/* The lines of the value axis: hairlines, zero below the axis a step stronger. */}
            {/* Lanes without any value say so once, in the first one, and draw nothing. */}
            {(rows.length > 0 || (group && !(inLanes && nothing))) && (
              <AxisLines
                ticks={
                  !scaled || axis.marked
                    ? valueTicks.slice(foot, foot + 1)
                    : measured
                      ? // Where the target is a round value its own line takes that one's place.
                        valueTicks.filter((tick) => tick.leaving || tick.value !== aim)
                      : valueTicks
                }
                line={(value) => (value === 0 && axis.ticks[0]! < 0 ? "bg-line" : "bg-hairline")}
              />
            )}

            {group?.places && !group.strip && (
              <>
                <MarkerLayer
                  places={group.places}
                  layouts={group.layouts}
                  xs={xs}
                  ink={ink}
                  onMarkerClick={group.onMarkerClick}
                  only="rules"
                  className={through}
                />
                {group.first === id && (
                  <MarkerLayer
                    places={group.places}
                    layouts={group.layouts}
                    xs={xs}
                    lit={activeIndex === null ? [] : (active?.mark ?? [activeIndex])}
                    ink={ink}
                    live
                    opens
                    onMarkerClick={group.onMarkerClick}
                    only="marks"
                  />
                )}
              </>
            )}
            {lanes && placed && (
              <>
                <StretchOutline stretches={lanes} first={group.first === id} className={through} />
                {group.first === id && <StretchMarks stretches={lanes} />}
              </>
            )}
            {inPlot && (
              <StripLayer
                strip={inPlot}
                places={group?.places ?? places}
                xs={xs}
                lit={lit}
                at={activeIndex}
                ink={ink}
                side={marksAt}
                holds={!group || group.first === id}
                last={!group || group.last === id}
                // A group's marks come with its days, once its charts have named them.
                drawIn={drawIn && !group}
                live={live}
                pending={pending}
                onMarkerClick={group ? group.onMarkerClick : onMarkerClick}
                className={group ? through : undefined}
              />
            )}
            {way && (
              <TodayLine x={todayX} up={up(way.now)} over={stripOver ? 0 : flagStrip + LANE_FOOT} />
            )}
            {flagged && <MarkLight lit={light} glow={crosshair === "line"} />}
            {withMarkers && !strip && (
              <MarkerLayer
                places={places}
                layouts={layouts}
                xs={xs}
                lit={lit}
                ink={ink}
                drawIn={drawIn}
                live={live}
                opens={onPointClick === undefined}
                onMarkerClick={onMarkerClick}
                className={cn("transition-opacity spring-settle", pending && "opacity-45")}
              />
            )}

            {(group ? !hasValues : rows.length === 0) ? (
              <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-fg-muted">
                {empty === undefined && untold ? messages.charts.empty : empty}
              </p>
            ) : placed ? (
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
                {drawnWay && (
                  <>
                    <WayClip id={`${id}-level`} drawn={drawnWay} />
                    <WayGround drawn={drawnWay} colors={colors} better={better} />
                  </>
                )}
                {drawn.map((entry, order) => {
                  if (entry === against && heldLine)
                    return (
                      <UsualLines
                        key={entry.key}
                        name={entry.key}
                        points={heldLine.points}
                        levels={heldLine.levels}
                        draw={heldLine.draw}
                        runs={heldLine.runs}
                        known={heldLine.known}
                        lit={heldLine.lit}
                        colors={colors}
                        better={better}
                      />
                    );
                  const shape = shapes[order]!;
                  const color = colorOf(entry);
                  const split =
                    way && entry === onWay
                      ? waySplit
                      : entry.incomplete === undefined
                        ? chartSplit
                        : splitAt(entry.incomplete, own, clock);
                  // By its place, not its key, which may hold a space or a bracket.
                  const run = `${id}-${order}`;
                  // Where the line bridges moments without a value, it is drawn fainter (`bridge`).
                  const spans =
                    bridge === "faint"
                      ? bridges(shape.points, rowsOf[order] ?? [], (row) =>
                          quietAt(rows[row]?.row, entry),
                        )
                      : [];
                  // On a level it will leave again the line is drawn in the colour of that.
                  const rises = entry === onWay && (drawnWay?.stretches.length ?? 0) > 0;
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
                  /** A line as it stands: fainter where it is bridged, dashed where it is counted. */
                  const inParts = (stroke: (cut: LineCut) => ReactNode) =>
                    (spans.length > 0 ? (["measured", "bridged"] as const) : [null]).map((part) => (
                      <g
                        key={part ?? "whole"}
                        data-bridge={part === "bridged" ? "" : undefined}
                        clipPath={part ? `url(#${run}-${part})` : undefined}
                        className={part === "bridged" ? "opacity-40" : undefined}
                      >
                        {stroke({ clipPath: split !== null ? `url(#${run}-done)` : undefined })}
                        {split !== null &&
                          stroke({ strokeDasharray: "1 5", clipPath: `url(#${run}-open)` })}
                      </g>
                    ));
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
                            <rect
                              x={-SIZE}
                              y={-SIZE}
                              width={SIZE + split * SIZE}
                              height={3 * SIZE}
                            />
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
                      <g clipPath={rises ? `url(#${id}-level)` : undefined}>
                        {inParts((cut) => (
                          <path
                            {...line}
                            d={morphless(shape, "line")}
                            {...cut}
                            style={{ stroke: color }}
                          />
                        ))}
                      </g>
                      {rises &&
                        inParts((cut) => (
                          <WayRise drawn={drawnWay!} colors={colors} better={better} cut={cut} />
                        ))}
                    </g>
                  );
                })}
              </svg>
            ) : null}

            {heldLine && placed && axis.bend && (
              <div
                aria-hidden
                className={cn(lane, drawIn && "chart-draw", pending && "opacity-45")}
              >
                <UsualCuts points={heldLine.points} at={axis.bend.at} curve={curve} />
              </div>
            )}

            {target && rows.length > 0 && scaled && (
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
                    // Measured to, it is a mark of its own and no line of the scale.
                    measured ? forcedBox.text : forcedRule,
                  )}
                />
                <span className="absolute right-0 bottom-1.5 text-xs leading-none whitespace-nowrap text-fg-muted">
                  {!measured && target.label}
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
                className={cn(lane, group && through, pointerFade)}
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
                        "absolute inset-y-0 right-0 w-px translate-x-1/2 bg-line transition-opacity spring-snap",
                        // On a day with a mark its light brings a line of its own.
                        lit.length > 0 && "opacity-0",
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
            {rows.length > 0 && placed && (
              <div
                aria-hidden
                className={cn(
                  lane,
                  "transition-opacity spring-settle",
                  pending && "opacity-45",
                  drawIn && "chart-draw",
                )}
              >
                {way && <WayDots way={way} xs={xs} up={up} />}
                {discs.map(({ entry, index, point, marked }) => {
                  const reached = activeIndex === index || lit.includes(index);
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
                          data-marked={marked || undefined}
                          className={cn(
                            "absolute right-0 bottom-0 size-2.5 translate-x-1/2 translate-y-1/2 transition-[scale] motion-reduce:transition-none",
                            reached ? "scale-100 spring-snap" : "scale-60 spring-leave",
                          )}
                        >
                          <span
                            className={cn(
                              "absolute inset-0 rounded-full ring-2 ring-(--surface-below) transition-opacity",
                              // At rest one under a mark keeps its ring, which lifts it off its line.
                              reached || marked
                                ? "opacity-100 spring-snap"
                                : "opacity-0 spring-leave",
                            )}
                          />
                          {/* Grown, it is the pointer's dot, and in forced colours inked as one. */}
                          <span
                            className={cn(
                              "absolute inset-0 rounded-full",
                              (reached ? forcedPointerDot : forcedBox)[inkOf(entry)],
                            )}
                            style={{ backgroundColor: colorAt(entry, index) }}
                          />
                          {/* Hollow at rest: a place on the line, not a value of its own. */}
                          {marked && (
                            <span
                              className={cn(
                                "absolute inset-0 m-auto size-[5px] rounded-full bg-(--surface-below) transition-[scale] motion-reduce:transition-none forced-colors:bg-[Canvas]",
                                reached ? "scale-0 spring-snap" : "scale-100 spring-leave",
                              )}
                            />
                          )}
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
                className={cn(lane, !group && "z-10", pointerFade)}
              >
                {shown.map((entry) => {
                  const number = numberIn(rows[active.index]!.row, entry.key);
                  return (
                    <PointerDot
                      key={entry.key}
                      x={activeX}
                      // A value no line reaches is its own disc, grown into this dot. Of a mark over
                      // several days none is the one being read, so no comparison is either.
                      up={
                        number === null ||
                        hasDisc(entry, active.index) ||
                        (lit.length > 1 && entry.kind === "comparison")
                          ? null
                          : up(number)
                      }
                      color={colorAt(entry, active.index)}
                      forced={inkOf(entry)}
                    />
                  );
                })}
                {drawnWay && (
                  <WayPointer drawn={drawnWay} index={active.index} x={activeX} up={up} />
                )}
              </div>
            )}

            {!group && rows.length > 0 && (
              <ChartSheet
                saying={saying}
                above={above}
                // Above a plot too narrow for it the chips stand in one row.
                strip={flagged ? FLAG_STRIP : stripOver ? stripHeight() : 0}
                widest={widest}
                namesWrap={way !== undefined}
                covered={list.covers}
                plot={plot}
                onFit={fit}
              />
            )}
          </div>
        </PlotRow>
        {aside && (
          <div data-slot="time-series-chart-aside" className="col-start-3 row-start-1">
            {aside.render({ domain: axis.domain, height })}
          </div>
        )}
        {aside && wayDay !== undefined && <WayDay>{wayDay}</WayDay>}

        {!group && (
          <TimeLabels
            ticks={ticks}
            start={start}
            end={end}
            locale={locale ?? tag}
            clock={clock}
            centred={centred}
            className={cn(
              stripUnder ? "row-start-3" : "row-start-2",
              // Under names its days keep further off, or they read as one more row of them.
              strip && (stripUnder && strip.names.some(({ rows }) => rows > 0) ? "mt-4" : "mt-2"),
            )}
          />
        )}
        {stripUnder && <MarkStripRoom strip={strip} className="col-start-2 row-start-2" />}
        {/* Twelve px under the dates, whether the rows keep a gap or, with a strip, none. */}
        {aside?.foot?.(cn(valuesGiveWay.under, strip ? "mt-3" : "mt-1"))}
        {strip && (
          <MarkNamesList
            strip={strip}
            label={words.markers}
            onMarkerClick={onMarkerClick}
            // As wide as the chart is with what stands beside its plot.
            className={measured ? besideWay : aside ? valuesGiveWay.under : undefined}
          />
        )}
        {measured && way && wayTold && (
          <>
            <WayBeside
              day={wayDay}
              target={aim}
              // Where the two read the same there is no distance, and none is drawn.
              end={wayTold.answer?.value === 0 ? aim : wayEnd}
              lift={way.lift}
              up={up}
              height={height}
              color={wayTold.answer?.good?.ink}
            />
            <WayAside
              texts={wayTold}
              y={{ target: (1 - up(aim)) * height, end: (1 - up(wayEnd)) * height }}
              height={height}
              tier={tier}
              steps={lift !== undefined && way.end !== null}
              under={stripUnder}
              locale={locale ?? tag}
              format={typeof format === "function" ? numbers.value : format}
              masked={masked}
            />
          </>
        )}
      </div>
      {(strip ?? raised) && (
        <MarkList
          list={list}
          days={strip ?? raised}
          xs={xs}
          side={marksAt}
          box={() => plot.current!.getBoundingClientRect()}
          label={words.markers}
          also={words.details}
          momentAt={momentAt}
          rowsAt={readout ? readoutRows : undefined}
          onMarkerClick={onMarkerClick}
        />
      )}

      {/* Hidden by a box around it: `sr-only` on the table itself clips the table's box, and
          Safari draws a caption outside that box, so the caption showed over the plot. */}
      {!group && rows.length > 0 && (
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
                {beside?.heads.map(({ key, label }) => (
                  <th key={key} scope="col">
                    {label}
                  </th>
                ))}
                <MarkerHeads
                  details={details || withPeriods ? words.details : undefined}
                  markers={withFlags ? words.markers : undefined}
                />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ row }, index) => (
                <tr key={index}>
                  <th scope="row">{momentAt(index, true)}</th>
                  {series.map((entry) => {
                    const number = numberIn(row, entry.key);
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
                  {beside?.cells[index]?.map((text, column) => (
                    <td key={column}>{text}</td>
                  ))}
                  <MarkerCells
                    details={lines !== undefined || withPeriods}
                    happened={withFlags}
                    also={lines && sayDetails(lines[index]!)}
                    markers={places.at(index)}
                    onMarkerClick={onMarkerClick}
                  />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!group && (
        <p aria-live="polite" className="sr-only">
          {said}
        </p>
      )}
    </figure>
  );
}

/** The path React renders: the final shape. `useMorph` moves it there when it changes. */
function morphless(shape: Shape, kind: "line" | "area") {
  return kind === "area"
    ? areaPath(shape.points, shape.base, shape.curve)
    : linePath(shape.points, shape.curve);
}
