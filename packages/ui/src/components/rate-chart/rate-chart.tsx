"use client";

import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { ChartSheet, type Saying } from "@/components/time-series-chart/chart-sheet";
import {
  followOnlyLink,
  listNotes,
  MarkerCell,
  notesAt,
  notesByDay,
} from "@/components/time-series-chart/marker-layer";
import { PointerDot } from "@/components/time-series-chart/pointer-dot";
import { StripLayer } from "@/components/time-series-chart/strip-layer";
import { useKeptMark } from "@/components/time-series-chart/use-kept-mark";
import type { Confidence } from "@/internal/chart/chance";
import { sayParts } from "@/internal/chart/details";
import { forcedPointer } from "@/internal/chart/forced-colors";
import { chartFormat } from "@/internal/chart/format";
import { keyMarkers, pointerFade, type Scrub } from "@/internal/chart/group";
import type { ChartIncomplete } from "@/internal/chart/incomplete";
import { lane, laneAt } from "@/internal/chart/lane";
import { MarkList, MarkNamesList, useMarkList } from "@/internal/chart/mark-list";
import { bandDay, markAt, sameMark } from "@/internal/chart/mark-pointer";
import { MarkStripRoom } from "@/internal/chart/mark-strip";
import {
  daysOf,
  type MarksLook,
  marksLook,
  planStrip,
  walkDays,
} from "@/internal/chart/mark-strip-plan";
import { type ChartMarker, spokenOf } from "@/internal/chart/markers";
import type { ReadoutContent, ReadoutRow } from "@/internal/chart/readout";
import { nearest, share as shareIn } from "@/internal/chart/scale";
import {
  crossesYear,
  pointLabel,
  tickLabel,
  type TimeInterval,
  timeTicks,
  unitStart,
} from "@/internal/chart/time";
import { useReadoutPlace, useSaid } from "@/internal/chart/use-details";
import { type UsualBetter, type UsualColors, usualPaint } from "@/internal/chart/usual";
import { useLive } from "@/internal/presence";
import { useZone } from "@/internal/use-zone";
import { cn } from "@/lib/cn";
import { dateFormatter, formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { RateAnswer, type RateAnswerWords } from "./rate-answer";
import { RateGround, RateMark, RateMarks } from "./rate-marks";
import {
  type Course,
  courseOf,
  dateLevels,
  directionOf,
  placesOf,
  type RateStretch,
  type Read,
  says,
} from "./rate-reading";
import { rateShape } from "./rate-shape";

export type { RateStretch };

/** The words a `RateChart` says on its own (`words`). */
export type RateChartWords = RateAnswerWords & {
  alone: string;
  chart: string;
  hint: string;
  period: string;
  share: string;
  counted: string;
  compared: string;
  markers: string;
};

/** A stretch the pointer, a finger or the keys are on (`onActiveChange`), or chose (`onPointClick`). */
export type RateChartActive = {
  /** Its place among the stretches, oldest first. */
  index: number;
  stretch: RateStretch;
  /** What happened in it: the caller's own objects, in the caller's order. */
  markers: readonly ChartMarker[];
};

export type RateChartProps = Omit<ComponentProps<"figure">, "children" | "onChange"> & {
  /**
   * The stretches of time, oldest first (they are sorted if not), each with what was counted in it:
   * the two counts, never the rate alone, since how far chance swings it depends on how many it was
   * counted on. A stretch nobody counted stays in the list with `null`, or is left out: either way
   * the line breaks there. Days missing between two that are less than half a stretch are no hole.
   */
  data: readonly RateStretch[];
  /** What the chart shows, in a few words: its accessible name and the caption of its table. */
  label: string;
  /**
   * What the share is of, in the form it takes after a number: „Besuchen“ gives „69 von 1.240
   * Besuchen“ in the readout and in the table.
   */
  of: string;
  /**
   * The usual share, 0 to 1, that every stretch is held against: the year before, a promised rate.
   * Without it, or where it is no share, the share all stretches make together.
   */
  usual?: number;
  /**
   * How sure it has to be before a stretch counts as clearly different: how many of a hundred
   * stretches that are as usual lie in their room. With 0.95 about one in twenty stands out by
   * chance all the same; take 0.99 for a long course (a year of weeks), where that is several. On
   * few counts it is about right only: where a usual stretch has four to ten of them, up to one in
   * ten may stand out with 0.95.
   */
  confidence?: Confidence;
  /** Which side is good news: `less` for cancellations or errors, `neither` where it is only different. */
  better?: UsualBetter;
  /**
   * The two colours of a clear difference. `status` (the default): green for good news, red for bad.
   * `accent`: Indigo in place of the green, for a page that keeps to one hue. Either way words and
   * a place above or under the usual say it as well.
   */
  colors?: UsualColors;
  /**
   * How a share is written, as `Intl.NumberFormat` options. Without it in percent with one decimal,
   * two where the usual share is under one percent.
   */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /**
   * The time zone the days are counted and written in (`"Europe/Berlin"`): the reader's unless
   * given, and on a server Berlin's. An ISO date (`2026-11-20`) is that day everywhere.
   */
  timeZone?: string;
  /** What one stretch stands for, where it names no `to`. Read from the data when left out. */
  interval?: TimeInterval;
  /** The height of the plot in px; the answer over it and the dates under it come on top. */
  height?: number;
  /**
   * What happened when: each under the stretch that holds its day, with the symbol of its kind, and
   * in the readout, the table and the keys' announcement by its words. A `TimeSeriesChart` takes
   * the same ones.
   */
  markers?: readonly ChartMarker[];
  /**
   * How they stand in the strip under the plot. `chips`: a chip on every stretch something happened
   * in. `names` writes a name beside each (a marker's `short`, else its `label`), with its `value`
   * and its day; where they don't all have room they are a list under the chart. A marker that is
   * `minor` has a notch instead of a chip. Pressing one opens a list of all that happened there.
   *
   * Left out, it is `chips` until one of the markers says whether it is `minor`: then it is `names`,
   * as in a `TimeSeriesChart`.
   */
  marks?: MarksLook;
  /**
   * Which stretches are still being counted: `true` the last one (this month), `{ from }` every one
   * from a moment on, `{ last }` the last few. The line runs into them dotted, to a dashed ring.
   */
  incomplete?: ChartIncomplete;
  /** Whether the line draws itself in, left to right, where the chart first shows. */
  drawIn?: boolean;
  /** Told when the stretch under the pointer or the keys changes, and `null` when it leaves. */
  onActiveChange?: (active: RateChartActive | null) => void;
  /** Told which stretch a click, a tap or Enter chose. A click on a marker's link is that link's. */
  onPointClick?: (active: RateChartActive) => void;
  /**
   * Told which linked marker was followed, for an app that opens it in place
   * (`event.preventDefault()`), as in a `TimeSeriesChart`.
   */
  onMarkerClick?: (marker: ChartMarker, event: MouseEvent<HTMLAnchorElement>) => void;
  /** Data is being fetched again: the chart keeps its picture, quieter, until it arrives. */
  pending?: boolean;
  /**
   * Whether the shares and the counts are hidden: glyphs or „Ausgeblendet“ stand in their place. The
   * picture stays, and so does how many stretches differ. Left out, it follows the nearest
   * `MaskProvider`.
   */
  masked?: boolean;
  /** What stands in the plot without any count. */
  empty?: ReactNode;
  /**
   * The chart's own words, for one chart worded without a `LocaleProvider`: those of its answer
   * (`above`, `below`, `within`, `usual`, `few`, `unknown`, `counting`), what stands under a share
   * with nothing beside it (`alone`), what assistive tech calls the plot and how its keys are
   * explained (`chart`, `hint`), and the heads of the table (`period`, `share`, `counted`,
   * `compared`, `markers`). Each one left out is the provider's.
   */
  words?: Partial<RateChartWords>;
};

/** Up to this many stretches each are named by their first day; more have a time axis. */
const NAMED = 14;

/** The room over and under the line, in px: a figure stands past the furthest mark of either side. */
const INSET = { top: 24, bottom: 28 };

/**
 * Did a rate really change, or is that chance? The share of orders among visits, of cancellations
 * among bookings, of failures among calls, stretch by stretch: a line against its usual share, on
 * a soft ground as wide as chance allows for what was counted there. In it the line is quiet; where
 * it leaves it, it takes a colour and says its share. The answer stands over it in words, and is
 * the legend: „2 klar höher, 2 klar niedriger, 8 im Rahmen des Zufalls, 7,8 % üblich“.
 *
 * It takes counts, not rates (`part` of `whole`): 5 % of 40 visits says nothing, 5 % of 40,000
 * does. A stretch counted on too few is a hollow ring on the usual line, one nobody counted a gap,
 * and one still being counted a dashed ring: none of them is a low share.
 *
 * There is no value axis: what is read is whether a share left its room, and the shares that did
 * are written. For the course of an amount, or of a rate whose level is the news, take a
 * `TimeSeriesChart`; for rates of things that are no course (countries, sources), a table.
 *
 * Keyboard: the plot is one stop; the arrows walk the stretches, Home and End jump, Escape leaves,
 * and each is said aloud. A visually hidden table holds all of them.
 */
export function RateChart({
  data,
  label,
  of,
  usual,
  confidence,
  better = "more",
  colors = "status",
  format: formatProp,
  locale,
  timeZone,
  interval,
  height = 240,
  markers,
  marks,
  incomplete,
  drawIn = true,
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
}: RateChartProps) {
  const { messages, tag: provided } = useLocale();
  const tag = locale ?? provided;
  const words: RateChartWords = {
    ...messages.charts.rate,
    chart: messages.charts.chart,
    hint: messages.charts.hintValues,
    markers: messages.charts.markers,
    ...wordsProp,
  };
  const live = useLive();
  const zone = useZone(timeZone);
  const masked = useMasked(maskedProp);
  const [said, setSaid] = useSaid(masked);

  const course = useMemo(
    () => courseOf(data, { usual, confidence, incomplete, interval, zone }),
    [data, usual, confidence, incomplete, interval, zone],
  );
  const { stretches, clock } = course;
  const digits = course.usual !== null && course.usual < 0.01 ? 2 : 1;
  const format = useMemo(
    (): Intl.NumberFormatOptions =>
      formatProp ?? {
        style: "percent",
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      },
    [formatProp, digits],
  );
  const write = useCallback(
    (share: number) =>
      chartFormat(
        tag,
        // None at all is no rounded little: „0 %“.
        share === 0 && !formatProp ? { ...format, minimumFractionDigits: 0 } : format,
      ).value(share),
    [tag, format, formatProp],
  );
  const unit = useMemo(() => (masked ? maskUnit(tag, format) : undefined), [masked, tag, format]);
  const xs = useMemo(() => stretches.map(({ x }) => x), [stretches]);
  const hiddenValue = masked ? messages.masked.hidden : undefined;
  const places = useMemo(
    () => placesOf(keyMarkers(markers, hiddenValue), course),
    [markers, hiddenValue, course],
  );
  const marked = places.flags.length + places.spans.length > 0;
  const look = places.flags.length > 0 ? (marksLook(markers, marks) ?? "chips") : undefined;
  const strip = useMemo(
    () =>
      look
        ? planStrip(places, { times: course.times, xs, clock, before: 0 }, look, tag)
        : undefined,
    [look, places, course, xs, clock, tag],
  );

  const known = stretches.some(({ whole }) => whole !== null);
  const compared = course.usual !== null && known;
  const withYear = stretches.length > 0 && crossesYear(course.start, course.end - 1, clock.zone);
  const periodOf = ({ start, last }: Read, year = withYear) => {
    if (last === null)
      return pointLabel(start, clock.interval, { locale: tag, withYear: year, zone: clock.zone });
    return dateFormatter(tag, {
      day: "numeric",
      month: "short",
      ...(year && { year: "numeric" }),
      ...(clock.interval === "hour" && { hour: "2-digit", minute: "2-digit" }),
      timeZone: clock.zone,
    }).formatRange(start, last);
  };
  const momentAt = (index: number) => periodOf(stretches[index]!);
  const titleOf = (one: Read) => (one.open ? `${periodOf(one)}, ${words.counting}` : periodOf(one));

  // --- the stretch under the pointer ----------------------------------------------------------

  const [scrub, setScrub] = useState<Scrub | null>(null);
  const active = scrub && stretches[scrub.index] ? scrub : null;
  const activeIndex = active?.shown ? active.index : null;
  const { plot, reach, fit, above } = useReadoutPlace(true);
  const lit: readonly number[] = useMemo(() => {
    if (activeIndex === null) return [];
    if (active?.mark) return active.mark;
    return places.flags.some(({ index }) => index === activeIndex) ? [activeIndex] : [];
  }, [active?.mark, activeIndex, places]);

  const count = (value: number) => formatNumber(value, { locale: tag });
  const countedOf = ({ part, whole }: Read) =>
    `${count(part!)} ${messages.charts.of} ${count(whole!)} ${of}`;
  const rowsOf = (one: Read): ReadoutRow[] => {
    const row = (key: string, value: string, label: string): ReadoutRow => ({
      key,
      mark: "none",
      color: "transparent",
      value: masked ? messages.masked.hidden : value,
      masked: unit,
      label,
    });
    const counted =
      one.whole === null || masked
        ? []
        : [row("counted", count(one.part!), `${messages.charts.of} ${count(one.whole)} ${of}`)];
    if (!says(one))
      return [
        { ...row("none", "", words[one.verdict]), masked: undefined, quiet: true },
        ...counted,
      ];
    return [
      row("share", write(one.share!), words[one.verdict]),
      row("usual", write(course.usual!), words.usual),
      ...counted,
    ];
  };
  const contentOf = (index: number, mark: readonly number[] | undefined): ReadoutContent => {
    const { others } = messages.charts;
    if (mark && mark.length > 1)
      return listNotes(
        notesByDay(strip ? daysOf(strip, mark) : mark, places, momentAt),
        above !== undefined,
        others,
      );
    const one = stretches[index]!;
    return {
      title: titleOf(one),
      rows: rowsOf(one),
      ...listNotes(notesAt(index, places), false, others),
    };
  };
  const sentence = (one: Read) => {
    const happened = places.at(one.index).map(spokenOf);
    return sayParts([
      `${titleOf(one)}: ${rowsOf(one)
        .map(({ value, label }) => `${value} ${label}`.trim())
        .join(", ")}`,
      happened.length > 0 ? `${words.markers}: ${happened.join(", ")}` : undefined,
    ]);
  };
  const activeAt = (index: number): RateChartActive => ({
    index,
    stretch: stretches[index]!.own,
    markers: places.at(index).map(({ own }) => own),
  });

  const table = useRef<HTMLTableElement>(null);
  const finger = useRef<number | null>(null);
  const show = (
    index: number,
    how: { touch?: boolean; keyboard?: boolean; mark?: readonly number[] } = {},
  ) => {
    if (activeIndex !== index) onActiveChange?.(activeAt(index));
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
    if (how.keyboard) setSaid(sentence(stretches[index]!));
  };
  const leave = () => {
    // Also where the stretch it was on is gone with the data.
    if (scrub?.shown) onActiveChange?.(null);
    setScrub((old) => (old?.shown ? { ...old, shown: false, touch: false } : old));
  };
  // The stretches of an open list stay lit, wherever the pointer and the focus go, until it closes.
  const list = useMarkList({
    ...{ strip, xs, times: course.times, plot },
    onOpen: (index, mark) => show(index, { mark }),
    onLeave: leave,
  });
  const hide = () => {
    if (!list.opened) leave();
  };
  const keptMark = useKeptMark(scrub, finger, plot, hide);

  /** The stretch under the pointer; on a mark the nearest of those it stands for. */
  const placeAt = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = box.width > 0 ? (event.clientX - box.left) / box.width : 0;
    const mark = markAt(event)?.filter((index) => stretches[index]);
    if (mark?.length)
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
    const within = stretches.findIndex(({ left, right }) => at >= left && at < right);
    const index = bandDay(event, strip, xs, at) ?? (within === -1 ? nearest(xs, at) : within);
    return { index, mark: undefined };
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // One finger owns the reading until it lifts; a second one is ignored.
    if (event.pointerType === "mouse" || finger.current !== null) return;
    finger.current = event.pointerId;
    keptMark.press();
    const { index, mark } = placeAt(event);
    show(index, { touch: true, mark });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (list.opened) return;
    if (event.pointerType !== "mouse" && event.pointerId !== finger.current) return;
    const { index, mark } = placeAt(event);
    if (scrub?.shown && scrub.index === index && sameMark(scrub.mark, mark)) return;
    show(index, { touch: event.pointerType !== "mouse", mark });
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
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const place = placeAt(event);
    // A click on a mark is the mark's.
    if (list.press(event, place) || !onPointClick) return;
    onPointClick(activeAt(place.index));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = stretches.length - 1;
    if (event.key === "Escape" && activeIndex !== null) {
      event.preventDefault();
      hide();
      return;
    }
    if (event.key === "Enter" && activeIndex !== null) {
      if (followOnlyLink(places.at(activeIndex), table.current, event)) event.preventDefault();
      else if (onPointClick) {
        event.preventDefault();
        onPointClick(activeAt(activeIndex));
      } else if (list.openDay(activeIndex)) event.preventDefault();
      return;
    }
    if (event.key === " " && activeIndex !== null && list.openDay(activeIndex)) {
      event.preventDefault();
      return;
    }
    const keys: Record<string, number> = {
      ArrowRight: activeIndex === null ? last : Math.min(last, activeIndex + 1),
      ArrowLeft: activeIndex === null ? last : Math.max(0, activeIndex - 1),
      Home: 0,
      End: last,
    };
    const to = keys[event.key] ?? (strip && walkDays(strip, event.key, activeIndex));
    if (to === undefined) return;
    event.preventDefault();
    show(to, { keyboard: true });
  };

  // --- drawing --------------------------------------------------------------------------------

  const one = active ? stretches[active.index]! : null;
  const direction = one && directionOf(one);
  const x = one?.x ?? 0;
  const from = lit.length > 1 ? xs[lit[0]!]! : x;
  const to = lit.length > 1 ? xs[lit.at(-1)!]! : x;
  const before = from + to > 1;
  const saying: Saying | null =
    activeIndex === null || list.opened
      ? null
      : {
          content: contentOf(activeIndex, active?.mark),
          before,
          x: above ? (from + to) / 2 : before ? from : to,
          lit: lit.length > 0,
        };
  const drawn = height - INSET.top - INSET.bottom;
  const shape = useMemo(() => rateShape(course, drawn), [course, drawn]);
  const up = (share: number) => (INSET.bottom + shareIn(share, course.domain) * drawn) / height;
  const only = stretches.find(({ share }) => share !== null);

  return (
    <figure
      data-slot="rate-chart"
      aria-label={label}
      aria-busy={pending || undefined}
      className={cn(
        "flex min-w-0 flex-col gap-4",
        // The names under it, as a list, take its whole width.
        strip && "@container",
        className,
      )}
      style={{ ...style, "--chart-height": `${height}px` } as CSSProperties}
      {...props}
    >
      {!known ? (
        <p className="flex h-(--chart-height) items-center justify-center px-6 text-center text-sm text-fg-muted">
          {empty === undefined ? messages.charts.empty : empty}
        </p>
      ) : !compared ? (
        <p className="flex flex-col gap-1 text-sm text-fg-muted">
          <span className="text-2xl leading-none font-medium text-fg tabular-nums">
            {masked ? (
              <>
                <MaskedValue unit={unit} />
                <span className="sr-only">{messages.masked.hidden}</span>
              </>
            ) : (
              only && write(only.share!)
            )}
          </span>
          {words.alone}
        </p>
      ) : (
        <>
          <RateAnswer
            course={course}
            better={better}
            colors={colors}
            words={words}
            write={write}
            masked={unit}
            hidden={messages.masked.hidden}
          />
          <div>
            {/* The ring of the plot goes round its marks and its dates as well. */}
            <div className="rounded-xs has-[>:focus-visible]:outline-2 has-[>:focus-visible]:outline-offset-4 has-[>:focus-visible]:outline-accent">
              <div
                ref={plot}
                data-slot="rate-chart-plot"
                data-live={live || undefined}
                data-scrubbing={active?.shown && active.touch ? "touch" : undefined}
                role="group"
                aria-roledescription={words.chart}
                aria-label={`${label}. ${words.hint}${strip ? ` ${messages.charts.hintMarkers}` : ""}`}
                tabIndex={0}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
                onPointerLeave={onPointerEnd}
                onClick={onClick}
                onKeyDown={onKeyDown}
                onBlur={hide}
                className={cn(
                  "@container relative h-(--chart-height) touch-pan-y transition-opacity spring-settle select-none",
                  pending && "opacity-45",
                  onPointClick && "cursor-pointer",
                  // The readout may be taller than the plot: over the dates, under a page's bar.
                  active?.shown && "z-1",
                  "focus-visible:outline-hidden",
                )}
              >
                <RateGround
                  course={course}
                  shape={shape}
                  inset={INSET}
                  better={better}
                  colors={colors}
                  drawIn={drawIn}
                />
                {/* Over the ground, which would hide it, and under the line. */}
                {active && (
                  <div
                    key={`crosshair-${active.entry}`}
                    aria-hidden
                    data-shown={active.shown || undefined}
                    className={cn(lane, pointerFade)}
                  >
                    <div className={cn(lane, "chart-follow")} style={laneAt(x)}>
                      <div
                        className={cn(
                          "absolute inset-y-0 right-0 w-px translate-x-1/2 bg-line",
                          forcedPointer,
                        )}
                      />
                    </div>
                  </div>
                )}
                {strip && (
                  <StripLayer
                    strip={strip}
                    places={places}
                    xs={xs}
                    lit={lit}
                    ink="var(--lf-text)"
                    side="under"
                    holds
                    drawIn={drawIn}
                    live={live}
                    onMarkerClick={onMarkerClick}
                  />
                )}
                <RateMarks
                  course={course}
                  shape={shape}
                  height={drawn}
                  inset={INSET}
                  better={better}
                  colors={colors}
                  write={write}
                  masked={unit}
                  hushed={activeIndex !== null && !list.opened ? "all" : lit}
                  drawIn={drawIn}
                />
                {active && one && (
                  <div
                    key={`point-${active.entry}`}
                    aria-hidden
                    data-shown={active.shown || undefined}
                    className={cn(lane, pointerFade)}
                  >
                    {(one.open || one.verdict === "few") && (
                      // Its own ring, a little larger, where a measured one has the dot.
                      <RateMark
                        key={one.index}
                        x={x}
                        at={up(says(one) ? one.share! : course.usual!)}
                        kind={one.open ? "open" : "few"}
                        tone={direction ? usualPaint(direction, better, colors).ink : undefined}
                        read
                      />
                    )}
                    <PointerDot
                      x={x}
                      // One still being counted keeps its ring: a disc says measured.
                      up={says(one) && !one.open ? up(one.share!) : null}
                      color={
                        direction ? usualPaint(direction, better, colors).ink : "var(--lf-text)"
                      }
                      forced="text"
                    />
                  </div>
                )}
                <ChartSheet
                  saying={saying}
                  above={above}
                  strip={0}
                  widest={undefined}
                  plot={plot}
                  onFit={fit}
                />
              </div>
              {strip && <MarkStripRoom strip={strip} />}
              <RateDates
                course={course}
                first={[
                  ...places.flags.map(({ index }) => index),
                  ...stretches.flatMap(({ index, open }) => (open ? [index] : [])),
                ]}
                tag={tag}
              />
            </div>
            {strip && (
              <MarkNamesList strip={strip} label={words.markers} onMarkerClick={onMarkerClick} />
            )}
          </div>
          <MarkList
            list={list}
            strip={strip}
            xs={xs}
            side="under"
            box={() => plot.current!.getBoundingClientRect()}
            label={words.markers}
            // With its share, which the light would run through in the plot.
            momentAt={(index) => {
              const one = stretches[index]!;
              return says(one) && !masked
                ? `${momentAt(index)} · ${write(one.share!)}`
                : momentAt(index);
            }}
            onMarkerClick={onMarkerClick}
          />
          {/* Hidden by a box around it: Safari draws a table's caption outside a hidden table. */}
          <div className="sr-only">
            <table ref={table}>
              <caption>{label}</caption>
              <thead>
                <tr>
                  <th scope="col">{words.period}</th>
                  <th scope="col">{words.share}</th>
                  <th scope="col">{words.compared}</th>
                  <th scope="col">{words.counted}</th>
                  {marked && <th scope="col">{words.markers}</th>}
                </tr>
              </thead>
              <tbody>
                {stretches.map((one) => (
                  <tr key={one.index}>
                    <th scope="row">
                      {periodOf(one, true)}
                      {one.open && `, ${words.counting}`}
                    </th>
                    <td>
                      {one.share === null
                        ? "–"
                        : masked
                          ? messages.masked.hidden
                          : write(one.share)}
                    </td>
                    <td>{words[one.verdict]}</td>
                    <td>
                      {one.whole === null ? "–" : masked ? messages.masked.hidden : countedOf(one)}
                    </td>
                    {marked && (
                      <MarkerCell markers={places.at(one.index)} onMarkerClick={onMarkerClick} />
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p aria-live="polite" className="sr-only">
            {said}
          </p>
        </>
      )}
    </figure>
  );
}

/** When: the first day of each stretch under its mark, or a time axis where there are many. */
function RateDates({
  course: { stretches, start, end, clock },
  first,
  tag,
}: {
  course: Course;
  /** The stretches whose days are written before any other: something happened there, or still runs. */
  first: readonly number[];
  tag: string;
}) {
  const { interval, zone } = clock;
  const yearOf = (time: number) =>
    dateFormatter(tag, { year: "numeric", timeZone: zone }).format(time);
  const levels = dateLevels(stretches.length, first);
  const labels =
    stretches.length > NAMED
      ? timeTicks(start, end, { interval, zone }).map((tick) => ({
          key: tick.time,
          x: (tick.time - start) / (end - start),
          level: tick.level,
          smallest: true,
          text: tickLabel(tick, tag, zone),
        }))
      : stretches.map(({ index, start: time, x }) => {
          const before = stretches[index - 1];
          const turn = before !== undefined && yearOf(before.start) !== yearOf(time);
          // One that begins within its month begins on a day.
          const whole = interval !== "week" && time === unitStart(time, interval, zone);
          const unit = whole ? interval : "day";
          return {
            key: index,
            x,
            // `chart-ticks` has two widths, and the smallest phones are one more.
            level: Math.max(0, levels[index]! - 1),
            smallest: levels[index] === 0,
            text:
              turn && unit === "day"
                ? // „5. Jan. 26“: a stretch begins on no New Year's Day, so the day stays.
                  dateFormatter(tag, {
                    day: "numeric",
                    month: "short",
                    year: "2-digit",
                    timeZone: zone,
                  }).format(time)
                : tickLabel({ time, level: 0, unit, turn }, tag, zone),
          };
        });
  return (
    <div
      aria-hidden
      className="chart-ticks relative mt-3 h-3 text-xs leading-none text-fg-muted tabular-nums"
    >
      {labels.map(({ key, x, level, smallest, text }) => (
        <span
          key={key}
          data-level={level}
          className={cn(
            "absolute top-0 left-0 whitespace-nowrap",
            !smallest && "@max-[19rem]:hidden",
          )}
          style={{
            translate: `clamp(0px, calc(${(x * 100).toFixed(3)}cqw - 50%), calc(100cqw - 100%)) 0`,
          }}
        >
          {text}
        </span>
      ))}
    </div>
  );
}
