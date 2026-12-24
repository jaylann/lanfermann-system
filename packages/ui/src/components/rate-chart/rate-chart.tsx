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
import { MASK_LENGTH, MaskedValue } from "@/components/masked/masked-glyphs";
import { ChartSheet, type Saying } from "@/components/time-series-chart/chart-sheet";
import {
  followOnlyLink,
  listNotes,
  MarkerLayer,
  notesAt,
  notesByDay,
} from "@/components/time-series-chart/marker-layer";
import { PointerDot } from "@/components/time-series-chart/pointer-dot";
import { StripLayer } from "@/components/time-series-chart/strip-layer";
import { useKeptMark } from "@/components/time-series-chart/use-kept-mark";
import type { Confidence } from "@/internal/chart/chance";
import { sayParts } from "@/internal/chart/details";
import { forcedPointer } from "@/internal/chart/forced-colors";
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
import { type ChartMarker, hasFlag, sayMarked } from "@/internal/chart/markers";
import type { ReadoutContent, ReadoutRow } from "@/internal/chart/readout";
import { nearest, share as shareIn } from "@/internal/chart/scale";
import { crossesYear, type TimeInterval } from "@/internal/chart/time";
import { useReadoutPlace, useSaid } from "@/internal/chart/use-details";
import { type UsualBetter, type UsualColors, usualPaint } from "@/internal/chart/usual";
import { useLive } from "@/internal/presence";
import { useZone } from "@/internal/use-zone";
import { cn } from "@/lib/cn";
import { formatNumber, neverAsZero, numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { RateAnswer, type RateAnswerWords } from "./rate-answer";
import { RateDates } from "./rate-dates";
import { periodOf } from "./rate-days";
import { FEW, RateFew } from "./rate-few";
import { figureWidth, INSET, struckBy } from "./rate-figures";
import { RateGround, RateMark, RateMarks, RateTargetLine } from "./rate-marks";
import {
  countingFrom,
  courseOf,
  directionOf,
  isLevel,
  openFrom,
  placesOf,
  type RateStretch,
  type RateUsual,
  reaching,
  type Read,
  says,
  tooFewIn,
} from "./rate-reading";
import { rateShape } from "./rate-shape";
import { RateTable, type RateTableWords } from "./rate-table";

export type { RateStretch };

/** The words a `RateChart` says on its own (`words`). */
export type RateChartWords = RateAnswerWords &
  RateTableWords & {
    alone: string;
    per: string;
    /** Before how many a usual rests on where that is an estimate; the provider's when left out. */
    about?: string;
    tooFew: string;
    chart: string;
    hint: string;
  };

/**
 * A moment or a span marked under the stretches (`markers`): what happened, or with `flag: false` a
 * stretch that is only set off. The same as a `TimeSeriesChartMarker`, so one list serves both.
 */
export type RateChartMarker = ChartMarker;

/** A stretch the pointer, a finger or the keys are on (`onActiveChange`), or chose (`onPointClick`). */
export type RateChartActive = {
  /** Its place among the stretches, oldest first. */
  index: number;
  stretch: RateStretch;
  /** What happened in it: the caller's own objects, in the caller's order. */
  markers: readonly RateChartMarker[];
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
   * Besuchen“ in the readout and in the table, and „69 bei 1.240 Besuchen“ with `share={false}`.
   */
  of: string;
  /**
   * Whether the counts are a share: each of `part` is one of `whole`, and counts once. Set it to
   * `false` where one of them can bring several, or where some come from none of them: orders per
   * visit, calls per customer, faults per machine, whether the rate is over 100 % already or not. Such
   * counts swing further by chance than a share does, so the ground is wider, and more so the higher
   * the rate; it may be over 100 %, and the words say „bei“ in place of „von“. The chart does not
   * guess it from the counts, or its ground would change on the first day that holds more than its
   * whole. To write 1,24 and not 124 %, give `format`.
   */
  share?: boolean;
  /**
   * The usual share that every stretch is held against. A number, 0 to 1, is taken as exact: a
   * promised rate, a law's limit. Where it was counted itself (the year before, the four weeks before),
   * give the counts, `{ part, whole }`: it is then as uncertain as they are few, the ground widens by
   * that, and a stretch is clearly different just where a comparison of the two shares says so (the
   * test of two shares on the angle scale, as good as one with a pooled share). Leave the stretches of
   * `data` out of them.
   *
   * Where only the rate is known and about how many it rests on (a report's „8 %, rund 1.200 Befragte“),
   * give those, `{ rate: 0.08, about: 1200 }`: the ground is as wide as with so many counts, and they
   * are never said to be counted. Where the chart writes them, with too few in every stretch, it says
   * „8,0 % von etwa 1.200 üblich“. Give the number as round as it is known; a fraction of a case is
   * never written.
   *
   * Without it the usual is the share all stretches make together, and so it is where what is given can
   * be none: a rate that can be no share, or a `whole` or an `about` that is 0, less or no number. The
   * rate beside such an `about` is dropped with it; by itself it would be taken as exact.
   * Each stretch is part of the share of all, which pulls that a little towards every one, and the
   * ground is a little wider than it has to be: 4 % with twelve stretches, 15 % with four, 41 % with
   * two. So it rather says chance than clear; with only a few stretches, name the usual.
   */
  usual?: number | { part: number; whole: number } | { rate: number; about: number };
  /**
   * A second level, as a quiet line with its name: a goal, a promised rate, the one a slider stands at.
   * It judges nothing: what is clear is still held against the usual. Its name and its rate stand in
   * the answer over the plot, after the line they are drawn with, and never in the plot, so give the
   * `label` the form of `words.usual`, a word or three after the figure („Ziel“, „laut Vertrag“). The
   * scale reaches to it. Where there is no answer, with one stretch alone or too few in all of them,
   * there is no level either. A `TimeSeriesChart` takes the same.
   */
  target?: { value: number; label: string };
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
  /**
   * The height of the plot in px; the answer over it and the dates under it come on top. Where no
   * stretch holds enough to say anything it is 96 at the most, or as high as the sentence there.
   */
  height?: number;
  /**
   * What happened when: each under the stretch that holds its day, with the symbol of its kind, and
   * in the readout, the table and the keys' announcement by its words. A `TimeSeriesChart` takes
   * the same ones.
   */
  markers?: readonly RateChartMarker[];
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
  onMarkerClick?: (marker: RateChartMarker, event: MouseEvent<HTMLAnchorElement>) => void;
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
   * with nothing beside it (`alone`), in the plot where no stretch holds enough (`tooFew`), between
   * two counts that are no share (`per`) and before how many a usual rests on where that is an estimate
   * (`about`), what assistive tech calls the plot and how its keys are explained (`chart`, `hint`), and
   * the heads of the table (`period`, `share`, or `rate` where it is none, `counted`, `compared`,
   * `details`, `markers`). Each one left out is the provider's.
   */
  words?: Partial<RateChartWords>;
};

/** Nothing being read: one value, so that the strip is not drawn anew. */
const NO_STRETCHES: readonly number[] = [];

/** The usual by its numbers, as it is often written in place: another object on every render. */
function useUsual(usual: RateUsual | undefined): RateUsual | undefined {
  const [first, second, about] =
    typeof usual !== "object"
      ? [usual]
      : "about" in usual
        ? [usual.rate, usual.about, true]
        : [usual.part, usual.whole, false];
  return useMemo(() => {
    if (first === undefined || second === undefined) return first;
    return about ? { rate: first, about: second } : { part: first, whole: second };
  }, [first, second, about]);
}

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
 * Where no stretch holds enough to be judged, a sentence says so in place of the plot, with what was
 * counted in all of them; each is still read. A page can then make its stretches longer, months for
 * weeks, until about four cases are expected in each of them, or word the sentence for its reader
 * (`words.tooFew`).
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
  share = true,
  usual,
  target,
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
  const words = useMemo(
    (): Required<RateChartWords> => ({
      ...messages.charts.rate,
      tooFew: messages.ofHundred.tooFew,
      about: messages.charts.way.about,
      chart: messages.charts.chart,
      hint: messages.charts.hintValues,
      details: messages.charts.details,
      markers: messages.charts.markers,
      ...wordsProp,
    }),
    [messages, wordsProp],
  );
  const live = useLive();
  const zone = useZone(timeZone);
  const masked = useMasked(maskedProp);
  const [said, setSaid] = useSaid(masked);

  const named = useUsual(usual);
  const read = useMemo(
    () => courseOf(data, { usual: named, share, confidence, interval, zone }),
    [data, named, share, confidence, interval, zone],
  );
  // By its number: `incomplete` is often written in place, another object on every render.
  const open = openFrom(read, incomplete);
  const course = useMemo(() => countingFrom(read, open), [read, open]);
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
      neverAsZero(
        share,
        numberFormatter(
          tag,
          // None at all is no rounded little: „0 %“.
          share === 0 && !formatProp ? { ...format, minimumFractionDigits: 0 } : format,
        ),
      ),
    [tag, format, formatProp],
  );
  const unit = useMemo(() => (masked ? maskUnit(tag, format) : undefined), [masked, tag, format]);
  const xs = useMemo(() => stretches.map(({ x }) => x), [stretches]);
  const hiddenValue = masked ? messages.masked.hidden : undefined;
  const places = useMemo(
    () => placesOf(keyMarkers(markers, hiddenValue), course),
    [markers, hiddenValue, course],
  );
  const dated = useMemo(
    () => [
      ...places.flags.map(({ index }) => index),
      ...stretches.flatMap(({ index, open }) => (open ? [index] : [])),
    ],
    [places, stretches],
  );
  // What has no flag is its ground alone, as wide as its stretches, which need not be equally long:
  // four places each, so that half way to the next one is their own edge (`MarkerLayer`).
  const grounds = useMemo(() => {
    const spans = places.spans
      .filter(({ marker }) => !hasFlag(marker))
      .map((span) => ({ ...span, from: 4 * span.from + 1, to: 4 * span.to + 2 }));
    return {
      places: { ...places, flags: [], spans },
      xs: stretches.flatMap(({ left, right }) => [left, left, right, right]),
    };
  }, [places, stretches]);
  const flagged = useMemo(
    () => ({ ...places, spans: places.spans.filter(({ marker }) => hasFlag(marker)) }),
    [places],
  );
  const look = places.flags.length > 0 ? (marksLook(markers, marks) ?? "chips") : undefined;
  const strip = useMemo(
    () =>
      look
        ? planStrip(places, { times: course.times, xs, clock, before: 0 }, look, tag)
        : undefined,
    [look, places, course, xs, clock, tag],
  );

  const known = stretches.some(({ share }) => share !== null);
  const withYear = stretches.length > 0 && crossesYear(course.start, course.end - 1, clock.zone);
  const momentAt = (index: number) => periodOf(stretches[index]!, clock, { locale: tag, withYear });
  const titleOf = ({ index, open }: Read) =>
    open ? `${momentAt(index)}, ${words.counting}` : momentAt(index);

  // --- the stretch under the pointer ----------------------------------------------------------

  const [scrub, setScrub] = useState<Scrub | null>(null);
  const active = scrub && stretches[scrub.index] ? scrub : null;
  const mark = active?.mark;
  const activeIndex = active?.shown ? active.index : null;
  const { plot, reach, fit, above } = useReadoutPlace(true);
  const lit: readonly number[] = useMemo(() => {
    if (activeIndex === null) return NO_STRETCHES;
    const flagged = (day: number) => places.flags.some(({ index }) => index === day);
    // Other data may have taken what the pointer is on.
    if (mark) return mark.every(flagged) ? mark : NO_STRETCHES;
    return flagged(activeIndex) ? [activeIndex] : NO_STRETCHES;
  }, [mark, activeIndex, places]);

  const count = (value: number) => formatNumber(value, { locale: tag });
  const joined = course.share ? messages.charts.of : words.per;
  const among = useCallback(
    (whole: number) => `${joined} ${formatNumber(whole, { locale: tag })} ${of}`,
    [joined, of, tag],
  );
  const rowsOf = (one: Read): ReadoutRow[] => {
    const row = (key: string, value: string, label: string): ReadoutRow => ({
      key,
      mark: "none",
      color: "transparent",
      value: hiddenValue ?? value,
      masked: unit,
      label,
    });
    const counted =
      one.whole === null || masked ? [] : [row("counted", count(one.part!), among(one.whole))];
    if (!says(one))
      return [
        {
          ...{ key: "none", mark: "none", color: "transparent" },
          ...{ value: "", label: words[one.verdict], quiet: true },
        },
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
    const one = stretches[index]!;
    return {
      title: titleOf(one),
      rows: rowsOf(one),
      ...listNotes(notesAt(index, places, strip?.dayOf, strip?.inOrder), false, others),
    };
  };
  const sentence = (one: Read) => {
    return sayParts([
      `${titleOf(one)}: ${rowsOf(one)
        .map(({ value, label }) => `${value} ${label}`.trim())
        .join(", ")}`,
      ...sayMarked(places.at(one.index), words.markers),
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
    how: { touch?: boolean; keyboard?: boolean; mark?: readonly number[] },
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
    ...{ days: strip, xs, times: course.times, plot },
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
  const tone = direction ? usualPaint(direction, better, colors).ink : undefined;
  const x = one?.x ?? 0;
  const from = lit.length > 1 ? xs[lit[0]!]! : x;
  const to = lit.length > 1 ? xs[lit.at(-1)!]! : x;
  const before = from + to > 1;
  const saying: Saying | null =
    activeIndex === null || list.opened
      ? null
      : {
          content: contentOf(activeIndex, mark),
          before,
          x: above ? (from + to) / 2 : before ? from : to,
          lit: lit.length > 0,
        };
  const few = useMemo(() => tooFewIn(course), [course]);
  // Also what the usual rests on, which may be the fewer of the two.
  const { usualOn } = course;
  const usualFigures =
    usualOn &&
    ("about" in usualOn
      ? `${write(usualOn.rate)} ${joined} ${words.about}\u00a0${count(Math.round(usualOn.about))}`
      : `${count(usualOn.part)} ${joined} ${count(usualOn.whole)}`);
  const fewCounted =
    !few || masked
      ? []
      : [
          `${count(few.part)} ${among(few.whole)}`,
          ...(usualFigures ? [`${usualFigures} ${words.usual}`] : []),
        ];
  const drawn = height - INSET.top - INSET.bottom;
  const wide = useMemo(
    () =>
      figureWidth(
        // A row of glyphs is as wide as so many digits, whatever it hides.
        unit
          ? [`${unit.before}${"0".repeat(MASK_LENGTH)}${unit.after}`]
          : stretches.flatMap((one) => (directionOf(one) ? [write(one.share!)] : [])),
      ),
    [unit, stretches, write],
  );
  // Named in the answer: no answer, no level.
  const goal = !few && target && isLevel(target.value, course) ? target : undefined;
  const level = goal?.value;
  const scaled = useMemo(() => reaching(course, level), [course, level]);
  const shape = useMemo(() => rateShape(scaled, drawn, wide), [scaled, drawn, wide]);
  const up = (share: number) => shareIn(share, scaled.domain);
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
      style={
        { ...style, "--chart-height": `${few ? Math.min(height, FEW) : height}px` } as CSSProperties
      }
      {...props}
    >
      {!known ? (
        <p className="flex h-(--chart-height) items-center justify-center px-6 text-center text-sm text-fg-muted">
          {empty === undefined ? messages.charts.empty : empty}
        </p>
      ) : course.usual === null ? (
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
          {!few && (
            <RateAnswer
              course={course}
              target={goal}
              better={better}
              colors={colors}
              words={words}
              write={write}
              masked={unit}
              hidden={messages.masked.hidden}
            />
          )}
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
                  "@container relative touch-pan-y transition-opacity spring-settle select-none",
                  // The sentence in place of a course may need more (`RateFew`).
                  !few && "h-(--chart-height)",
                  pending && "opacity-45",
                  onPointClick && "cursor-pointer",
                  // The readout may be taller than the plot: over the dates, under a page's bar.
                  active?.shown && "z-1",
                  "focus-visible:outline-hidden",
                )}
              >
                {!few && (
                  <RateGround
                    course={scaled}
                    shape={shape}
                    better={better}
                    colors={colors}
                    drawIn={drawIn}
                  />
                )}
                {level !== undefined && <RateTargetLine at={up(level)} height={drawn} />}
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
                {grounds.places.spans.length > 0 && (
                  <MarkerLayer
                    {...grounds}
                    layouts={[]}
                    ink="var(--lf-text)"
                    onMarkerClick={undefined}
                    only="rules"
                  />
                )}
                {strip && (
                  <StripLayer
                    strip={strip}
                    // Those without a flag stand under it already.
                    places={flagged}
                    xs={xs}
                    lit={lit}
                    at={activeIndex}
                    ink="var(--lf-text)"
                    side="under"
                    holds
                    drawIn={drawIn}
                    live={live}
                    onMarkerClick={onMarkerClick}
                  />
                )}
                {few ? (
                  <RateFew
                    sentence={words.tooFew}
                    counted={fewCounted}
                    hushed={activeIndex !== null}
                  />
                ) : (
                  <RateMarks
                    course={scaled}
                    shape={shape}
                    better={better}
                    colors={colors}
                    write={write}
                    masked={unit}
                    hushed={activeIndex !== null}
                    struck={
                      level === undefined
                        ? ""
                        : struckBy(up(level), shape.figures, up, drawn).join(" ")
                    }
                    drawIn={drawIn}
                  />
                )}
                {active && one && !few && (
                  <div
                    key={`point-${active.entry}`}
                    aria-hidden
                    data-shown={active.shown || undefined}
                    className={cn(lane, pointerFade)}
                  >
                    <div className="absolute inset-x-0" style={INSET}>
                      {(one.verdict === "few" || (one.open && says(one))) && (
                        // Its own ring, a little larger, where a measured one has the dot.
                        <RateMark
                          key={one.index}
                          x={x}
                          at={up(says(one) ? one.share! : course.usual)}
                          kind={one.verdict === "few" ? "few" : "open"}
                          tone={tone}
                          read
                        />
                      )}
                      <PointerDot
                        x={x}
                        // One still being counted keeps its ring: a disc says measured.
                        up={says(one) && !one.open ? up(one.share!) : null}
                        color={tone ?? "var(--lf-text)"}
                        forced="text"
                      />
                    </div>
                  </div>
                )}
                <ChartSheet
                  saying={saying}
                  above={above}
                  strip={0}
                  widest={undefined}
                  covered={list.covers}
                  plot={plot}
                  onFit={fit}
                />
              </div>
              {strip && <MarkStripRoom strip={strip} />}
              <RateDates course={course} first={dated} marked={strip !== undefined} locale={tag} />
            </div>
            {strip && (
              // It stands in the second column of a chart, whose first is its axis': none here.
              <div className="grid grid-cols-[0_minmax(0,1fr)] [--marks-full:100cqw]">
                <MarkNamesList strip={strip} label={words.markers} onMarkerClick={onMarkerClick} />
              </div>
            )}
          </div>
          <MarkList
            list={list}
            days={strip}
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
          <RateTable
            ref={table}
            course={course}
            places={places}
            label={label}
            among={among}
            words={words}
            write={write}
            hidden={hiddenValue}
            locale={tag}
            onMarkerClick={onMarkerClick}
          />
          <p aria-live="polite" className="sr-only">
            {said}
          </p>
        </>
      )}
    </figure>
  );
}
