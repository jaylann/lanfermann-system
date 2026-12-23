"use client";

import {
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  memo,
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { sayParts } from "@/internal/chart/details";
import { pointFrame, weekHeads, wholeFrame } from "@/internal/chart/frame";
import {
  type ChartGroup,
  ChartGroupContext,
  type GroupMember,
  type GroupReading,
  type GroupTime,
  type KeyedMarker,
  pointerFade,
  type Scrub,
} from "@/internal/chart/group";
import {
  aboveAlong,
  coveredTo,
  type Edges,
  edgesAbove,
  lane,
  laneAt,
  overlap,
  type ReadoutPlot,
  readoutPlot,
} from "@/internal/chart/lane";
import { layMarks } from "@/internal/chart/mark-layout";
import { hasFlag, placeMarkers, spokenOf } from "@/internal/chart/markers";
import { Readout, type ReadoutContent, untitledSize } from "@/internal/chart/readout";
import { nearest } from "@/internal/chart/scale";
import { sameMoments, shareTime } from "@/internal/chart/shared-time";
import type { ChartStretch } from "@/internal/chart/stretches";
import {
  chartClock,
  crossesYear,
  pointLabel,
  type TimeInterval,
  timeTicks,
} from "@/internal/chart/time";
import { useSaid } from "@/internal/chart/use-details";
import type { UsualBetter, UsualColors } from "@/internal/chart/usual";
import { useLive } from "@/internal/presence";
import { useZone } from "@/internal/use-zone";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { DateRoom, laneDay } from "./group-head";
import { type ChartReading, GroupTable, rowsOf } from "./group-table";
import {
  FLAG_STRIP,
  followOnlyLink,
  listNotes,
  markAt,
  notesAt,
  notesByDay,
  sameMark,
} from "./marker-layer";
import { StretchList } from "./stretch-list";
import { TimeLabels } from "./time-labels";
import type { TimeSeriesChartMarker } from "./time-series-chart";
import { useKeptMark } from "./use-kept-mark";
import { stretchUnder, useStretches } from "./use-stretches";
import { UsualKey } from "./usual-lines";

/** A moment the pointer, a finger or the keys are on in a group of charts (`onActiveChange`). */
export type TimeSeriesChartGroupActive = {
  /** Its place among the moments of all charts as they are when it is told, oldest first. */
  index: number;
  /** The moment, as the first chart that has it names it in its `x`. */
  at: Date | string | number;
  /** The markers on it: the caller's own objects, in the caller's order, spans without a flag last. */
  markers: readonly TimeSeriesChartMarker[];
};

/**
 * A stretch of time in which something was unusual (`stretches`): its first and its last day, what
 * happened then, the symbol of its kind, and a link to more. Without a `label` the list says
 * „Nichts vermerkt“.
 */
export type TimeSeriesChartStretch = ChartStretch;

export type TimeSeriesChartGroupProps = ComponentProps<"figure"> & {
  /** What the charts show together, in a few words: the accessible name and the table's caption. */
  label: string;
  /**
   * What happened when, once for all charts: the flags stand over the first one, the rules and the
   * grounds of spans run through every one, however low it is. The forms and the rules are those of
   * a chart's own `markers`.
   */
  markers?: readonly TimeSeriesChartMarker[];
  /** Told which linked marker a click or Enter chose, as a chart's own `onMarkerClick` is. */
  onMarkerClick?: (marker: TimeSeriesChartMarker, event: MouseEvent<HTMLAnchorElement>) => void;
  /**
   * When something was unusual, for charts whose series are held against their usual level (`usual`,
   * `unusual`): each gets a chip and a bracket over the first plot and a row in a list under the
   * charts, which says its days, which charts moved and by how much, and what happened. Pointing at
   * one reads it in every chart at once, pressing it keeps it. They do not overlap, and the caller
   * says which there are. A plot has the chips it has room for, the list has them all. At rest the column says each chart's sum over the whole time and its share
   * of the `total`, so the values have to be amounts that add up (orders, visits), not rates. An
   * empty list is a quiet time: the same picture without a chip. Not beside `markers`: what happened
   * is named by its stretch, and the marks are not drawn.
   */
  stretches?: readonly TimeSeriesChartStretch[];
  /**
   * The stretch that is pressed, by its place in `stretches`, or `null` for none, where the page keeps
   * it (what stands beside the charts is about the same days). It changes with `onStretchChange` then.
   */
  stretch?: number | null;
  /** The stretch that is pressed at first, where the group keeps it. */
  defaultStretch?: number;
  /** Told when a stretch is pressed, by its place in `stretches`, and `null` when it is let go. */
  onStretchChange?: (stretch: number | null) => void;
  /**
   * Told which stretch's link was clicked in the list, for an app that opens it in place. The browser
   * follows the link unless the handler calls `event.preventDefault()`; a click that asks for a new
   * tab or window is the browser's and is not told.
   */
  onStretchClick?: (stretch: TimeSeriesChartStretch, event: MouseEvent<HTMLAnchorElement>) => void;
  /** The two colours of what is beyond the usual, in every chart that does not name its own. */
  colors?: UsualColors;
  /** Which side of the usual is good news, in every chart that does not say so itself. */
  better?: UsualBetter;
  /** Told when the moment under the pointer or the keyboard changes, and `null` when it leaves. */
  onActiveChange?: (active: TimeSeriesChartGroupActive | null) => void;
  /**
   * The time zone all its charts are read in, in the forms of a chart's own `timeZone`, which does
   * not count beside it. Left out, it is the one the first chart that names one names.
   */
  timeZone?: string;
  /** What one point stands for. Read from the chart with the closest points when left out. */
  interval?: TimeInterval;
  /** The language its dates and its charts are written in; the provider's when left out. */
  locale?: string;
  /**
   * The height of each chart's plot in px, unless the chart names its own: 80, or 64 with
   * `stretches`. The `total` among them stands 1.625 times as high.
   */
  height?: number;
};

/** Every month where there is room: the days of a stretch are looked up by them. */
const MONTHS: [number, number, number] = [12, 5, 3];

/** What the sheet says of a day; one that has gone keeps its words and its place while it fades. */
type Sheet = {
  entry: number;
  index: number;
  /** The days of the mark it is about, where the pointer is on one: it names each of them. */
  mark: readonly number[] | undefined;
  /** It names the day as well: the column's head, which does, is out of sight or under it. */
  dated: boolean;
  shown: boolean;
};

/** The sheet's words over their day. While it fades they stay, also when the days are others by now. */
const SheetWords = memo(
  ({
    x,
    title,
    said,
    place,
    strip,
  }: {
    shown: boolean;
    x: number;
    title: string | undefined;
    said: Pick<ReadoutContent, "notes" | "more">;
    place: ReadoutPlot;
    /** The room the marks take over the plots. */
    strip: number;
  }) => (
    <div className={cn(lane, "chart-follow")} style={laneAt(x)}>
      <Readout
        title={title}
        {...said}
        className="absolute top-0 right-0 chart-follow"
        style={aboveAlong(x, place, strip)}
      />
    </div>
  ),
  (_, next) => !next.shown,
);
SheetWords.displayName = "SheetWords";

const NO_TIMES: readonly number[] = [];
const NO_CLOCK = chartClock([]);

/** As wide as a day with its month in letters gets: „30. Sept.“. */
const LONG_DAY = Date.UTC(2026, 8, 30, 12);

/** How long before the last moment one may stand at rest because more charts have a value there. */
const LOOK_BACK = 7 * 86_400_000;

/** The order the charts stand in on the page, whatever the order they came in. */
const byPlace = (a: GroupMember, b: GroupMember) =>
  a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/**
 * The day a group shows while nobody reads one: the last on which every chart has a value and none
 * is still being counted. Sources report at different speeds, so the last day of all is often one
 * most charts lack.
 */
function dayAtRest(charts: readonly ChartReading[], times: readonly number[]): number | undefined {
  const asked = charts.filter((chart) => !chart.empty);
  const counted = (index: number) =>
    asked.every((chart) => chart.counting === undefined || times[index]! < chart.counting);
  const last = times.length - 1;
  if (last < 0 || charts.length === 0) return undefined;
  for (let index = last; index >= 0 && times[last]! - times[index]! <= LOOK_BACK; index--)
    if (counted(index) && asked.every((chart) => chart.has(index))) return index;
  for (let index = last; index >= 0; index--) if (counted(index)) return index;
  return last;
}

/**
 * Several measures over the same days, below each other on one time axis: how often a website was
 * shown and clicked, and how fast it was. Their units differ, so each is a slim `TimeSeriesChart`
 * with a value axis of its own, never a second axis in one plot. The pointer, a finger or the keys
 * on one stand on the same moment in all of them.
 *
 * ```tsx
 * <TimeSeriesChartGroup label="Website im November" markers={events}>
 *   <TimeSeriesChart label="Klicks" data={search} x="tag" series={clicks} />
 *   <TimeSeriesChart label="Ladezeit" data={speed} x="tag" series={loadTime} />
 * </TimeSeriesChartGroup>
 * ```
 *
 * A column at the right is their one readout: the day at its head, each chart's `label` and value
 * beside its line. While nobody reads a day it says the last one, looking back a week, that every
 * chart has a value for and none still counts (`incomplete`; a chart of months has no say in it
 * among days); else the last finished one. A moment a chart has no row for reads „Keine Daten“
 * there, never as zero; so do the days between the points of a chart of weeks among charts of days,
 * and a chart without any data, which keeps its place. The sheet over the plots says what happened
 * on a day (`markers`), and names the day where the column's head is scrolled away or under the
 * sheet.
 *
 * Sources need not write a day alike: a date, a time on it and midnight in Greenwich are the same
 * day in the group's `timeZone`, and weeks are the same that begin within three days of each other.
 * The day being read stays when another chart's data arrive. A caller that keeps it in its state
 * (`onActiveChange`) gives each chart the same `data` and `series` from render to render, or the
 * table is built anew at every step.
 *
 * The charts are the group's children, or what a component or a fragment of theirs renders, with no
 * element between: they stand on its grid, which is what lines their plots up. A chart keeps its
 * `format`, `zero`, `reversed` (a rank, which then rises with the figures beside it), `target`,
 * `incomplete`, `tone` and the rest, and leaves to the group what the group does for all: its own
 * `markers`, `details`, `readout`, `interval`, `onActiveChange`, `onPointClick` and `onMarkerClick`
 * do nothing here, nor does its `timeZone` beside the group's or that of a chart before it. Keep to
 * one series a chart, or two: each has a line in the column in the place of a legend, and more than
 * two are taller than the plot. The colour says nothing between charts, so leave it alone, unless a
 * series wears one elsewhere.
 *
 * The ways something came in, each against its usual level, are such a group with `stretches`: which
 * of them was unusual, when, and what happened then.
 *
 * ```tsx
 * <TimeSeriesChartGroup label="Bestellungen nach Weg" stretches={stretches}>
 *   <TimeSeriesChart total label="Alle Bestellungen" data={all} x="woche" series={orders} />
 *   <TimeSeriesChart label="Suche" data={search} x="woche" series={orders} />
 * </TimeSeriesChartGroup>
 * ```
 *
 * Keyboard: the group is one stop. The arrows walk the moments of all charts, Home and End jump,
 * Enter follows the link of a moment's only linked marker, or keeps the stretch the moment is in,
 * Escape leaves. The keys and links of the list of stretches are stops of their own. One hidden table
 * holds every value.
 */
export function TimeSeriesChartGroup({
  label,
  markers: markersProp,
  onMarkerClick,
  stretches,
  stretch,
  defaultStretch,
  onStretchChange,
  onStretchClick,
  colors,
  better,
  onActiveChange,
  timeZone,
  interval,
  locale,
  height = stretches ? 64 : 80,
  className,
  children,
  ...props
}: TimeSeriesChartGroupProps) {
  const { messages, tag } = useLocale();
  const words = messages.charts;
  const language = locale ?? tag;
  const live = useLive();
  // A stretch names what happened itself.
  const markers = stretches ? undefined : markersProp;
  const whole = stretches !== undefined;

  // --- its charts -----------------------------------------------------------------------------

  const [joined, setJoined] = useState<readonly GroupMember[]>([]);
  const [readings, setReadings] = useState<ReadonlyMap<string, GroupReading>>(() => new Map());
  // The same moments in a new list are nothing new: a caller that keeps the active day in its state
  // may write its data anew at every step.
  const join = useCallback((member: GroupMember) => {
    setJoined((old) => {
      const known = old.find((each) => each.id === member.id);
      return known?.element === member.element &&
        known.timeZone === member.timeZone &&
        sameMoments(known.moments, member.moments)
        ? old
        : [...old.filter((each) => each !== known), member].sort(byPlace);
    });
  }, []);
  const leave = useCallback((id: string) => {
    setJoined((old) => old.filter((each) => each.id !== id));
  }, []);
  const tell = useCallback((id: string, reading: GroupReading) => {
    setReadings((old) => new Map(old).set(id, reading));
    return () =>
      setReadings((old) => {
        const next = new Map(old);
        next.delete(id);
        return next;
      });
  }, []);
  // Charts that changed places have not joined anew.
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const watch = new MutationObserver(() =>
      setJoined((old) =>
        old.every((chart, index) => index === 0 || byPlace(old[index - 1]!, chart) < 0)
          ? old
          : [...old].sort(byPlace),
      ),
    );
    watch.observe(grid.current!, { childList: true });
    return () => watch.disconnect();
  }, []);

  const named = timeZone ?? joined.find((chart) => chart.timeZone)?.timeZone;
  const zone = useZone(named);
  const time = useMemo((): GroupTime | undefined => {
    if (joined.length === 0) return undefined;
    const shared = shareTime(
      joined.map((chart) => chart.moments),
      { interval, zone },
    );
    const { times, clock } = shared;
    return {
      ...shared,
      // With stretches a point stands in the middle of the week it stands for, else on its first day.
      ...(whole ? wholeFrame(times, clock) : pointFrame(times)),
      moments: new Map(joined.map((chart) => [chart.id, chart.moments])),
    };
  }, [joined, interval, zone, whole]);
  const times = time?.times ?? NO_TIMES;
  const clock = time?.clock ?? NO_CLOCK;
  const charts = useMemo(
    () =>
      joined.flatMap(({ id }): ChartReading[] => {
        const reading = readings.get(id);
        return reading && reading.time === time ? [{ id, ...reading }] : [];
      }),
    [joined, readings, time],
  );

  const start = times[0] ?? 0;
  const end = times.at(-1) ?? 0;
  const xs = time?.xs ?? NO_TIMES;
  const [left, right] = [time?.start ?? 0, time?.end ?? 0];
  const ticks = useMemo(
    // Whole weeks end where the next one begins, which has no point and so no name.
    () =>
      whole
        ? timeTicks(left, right - 1, { ...clock, counts: MONTHS })
        : timeTicks(left, right, clock),
    [left, right, clock, whole],
  );
  const withMarkers = (markers ?? []).length > 0;
  const flagged = (markers ?? []).some(hasFlag);
  const places = useMemo(
    () =>
      placeMarkers(
        (markers ?? []).map((marker, key): KeyedMarker => ({ ...marker, key, own: marker })),
        times,
        clock,
      ),
    [markers, times, clock],
  );
  const layouts = useMemo(() => layMarks(places.flags, xs), [places, xs]);
  // Each moment as the column writes it, and with its year for the table.
  const { moments, dated } = useMemo(() => {
    const written = (withYear: boolean) =>
      times.map((at) =>
        pointLabel(at, clock.interval, { locale: language, withYear, zone: clock.zone }),
      );
    const dated = written(true);
    if (whole && clock.interval === "week")
      return {
        dated,
        moments: weekHeads(times, clock, { locale: language, weekFrom: words.weekFrom }),
      };
    return { dated, moments: crossesYear(start, end, clock.zone) ? dated : written(false) };
  }, [times, clock, language, start, end, whole, words]);

  // --- the day being read ---------------------------------------------------------------------

  const [scrub, setScrub] = useState<(Scrub & { time: GroupTime }) | null>(null);
  // It is a moment, not a place: a chart that arrives may bring earlier ones.
  const active = useMemo((): Scrub | null => {
    if (!scrub || scrub.time === time) return scrub;
    const index = time?.indexOf(scrub.time.given[scrub.index]!);
    return index === undefined ? null : { ...scrub, index };
  }, [scrub, time]);
  const activeIndex = active?.shown ? active.index : null;
  const stretched = useStretches({
    stretches,
    stretch,
    defaultStretch,
    onStretchChange,
    time,
    charts,
    reading: activeIndex,
    readingX: active?.x,
    zone,
    locale: language,
    until: words.until,
  });
  const { context: lanes, listed } = stretched;
  const gone = scrub?.shown === true && active === null;
  useEffect(() => {
    if (!gone) return;
    onActiveChange?.(null);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the day went with the data
    setScrub(null);
  }, [gone, onActiveChange]);
  const [said, setSaid] = useSaid(
    joined
      .filter(({ id }) => readings.get(id)?.masked)
      .map(({ id }) => id)
      .join(" "),
  );

  const head = useRef<HTMLSpanElement>(null);
  // Narrow, a group with stretches has its head under the first chart.
  const foot = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const [place, setPlace] = useState<ReadoutPlot & { headless: boolean; date: Edges }>();
  // Read from the page when a day is reached and while the page scrolls under one being read.
  const reach = useCallback(() => {
    if (!plot.current || !head.current) return;
    const cut = coveredTo(plot.current);
    const read = readoutPlot(plot.current, cut);
    const box = plot.current.getBoundingClientRect();
    const zoom = read.width > 0 ? box.width / read.width : 1;
    const shown = head.current.getClientRects().length > 0 ? head.current : foot.current!;
    const line = shown.getBoundingClientRect();
    // The room it keeps for its widest date, so that no day differs from the next.
    const { left, right } = shown.lastElementChild!.getBoundingClientRect();
    // The date stands 4px inside its line.
    const top = line.top + 4 * zoom;
    const next = {
      ...read,
      headless: top < cut,
      date: {
        left: (left - box.left) / zoom,
        right: (right - box.left) / zoom,
        top: (top - box.top) / zoom,
        bottom: (line.bottom - box.top) / zoom - 4,
      },
    };
    setPlace((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, []);
  const reading = activeIndex !== null;
  useEffect(() => {
    if (!reading) return;
    const options = { capture: true, passive: true };
    window.addEventListener("scroll", reach, options);
    return () => window.removeEventListener("scroll", reach, options);
  }, [reading, reach]);

  const show = (
    index: number,
    how: Partial<Pick<Scrub, "touch" | "keyboard" | "mark" | "x">> = {},
  ) => {
    const marked = places.at(index);
    if (activeIndex !== index)
      onActiveChange?.({
        index,
        at: time!.given[index]!,
        markers: marked.map((marker) => marker.own),
      });
    reach();
    setScrub((old) => ({
      index,
      shown: true,
      entry: old?.shown ? old.entry : (old?.entry ?? 0) + 1,
      touch: how.touch ?? false,
      keyboard: how.keyboard ?? false,
      mark: how.mark,
      x: how.x,
      time: time!,
    }));
    if (!how.keyboard) return;
    // A mouse that rests on a chip has no say while the keys read another moment.
    stretched.leave();
    const values = rowsOf(charts, index).map(
      (row) =>
        `${row.label}${row.quiet ? ":" : ""} ${row.value}${row.beyond && row.usual ? ` (${row.usual})` : ""}`,
    );
    const inIt = stretched.at(index);
    const read = listed.find((stretch) => stretch.index === inIt);
    setSaid(
      sayParts([
        `${moments[index]}: ${values.join(", ")}`,
        read && `${read.days}: ${read.own.label ?? words.nothingNoted}`,
        marked.length > 0 ? `${words.markers}: ${marked.map(spokenOf).join(", ")}` : undefined,
      ]),
    );
  };
  const hide = () => {
    if (activeIndex !== null) onActiveChange?.(null);
    setScrub((old) => (old?.shown ? { ...old, shown: false, touch: false } : old));
  };

  // The day under the pointer, or null beside the plots: over an axis or the column. A finger that
  // went down on the plots keeps its day at either end. On a mark it is the nearest of its days.
  const placeAt = (
    event: PointerEvent<HTMLElement> | MouseEvent<HTMLElement>,
  ): { index: number; x: number; mark?: readonly number[] } | null => {
    const box = plot.current?.getBoundingClientRect();
    if (!box || box.width === 0 || times.length === 0) return null;
    const at = (event.clientX - box.left) / box.width;
    const x = Math.min(1, Math.max(0, at));
    const mark = markAt(event)?.filter((index) => xs[index] !== undefined);
    if (mark && mark.length > 0)
      return {
        index:
          mark[
            nearest(
              mark.map((index) => xs[index]!),
              at,
            )
          ]!,
        x,
        mark,
      };
    return (at < 0 || at > 1) && !("pointerId" in event && event.pointerId === finger.current)
      ? null
      : { index: nearest(xs, at), x };
  };
  const finger = useRef<number | null>(null);
  const keptMark = useKeptMark(active, finger, grid, hide);
  // Over what stands between the plots and is no plot: the list, its keys, a sheet it opened.
  const beside = ({ target, currentTarget }: { target: EventTarget; currentTarget: HTMLElement }) =>
    !(target instanceof Element) ||
    !currentTarget.contains(target) ||
    target.closest('[data-slot="time-series-chart-stretches"]') !== null;
  /** Whether what is pointed at is a stretch, or nothing of the plots, and so no moment. */
  const noMoment = (event: PointerEvent<HTMLDivElement>) =>
    lanes !== undefined && (stretched.point(event) || beside(event));
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" || finger.current !== null) return;
    if (noMoment(event)) return;
    const at = placeAt(event);
    if (at === null) return;
    finger.current = event.pointerId;
    keptMark.press();
    show(at.index, { touch: true, mark: at.mark, x: at.x });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" && event.pointerId !== finger.current) return;
    if (noMoment(event)) return hide();
    const at = placeAt(event);
    if (at === null) return hide();
    if (
      at.index !== activeIndex ||
      !sameMark(active?.mark, at.mark) ||
      stretched.at(at.index, at.x) !== stretched.at(at.index, active?.x)
    )
      show(at.index, { touch: event.pointerType !== "mouse", mark: at.mark, x: at.x });
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") {
      if (event.type !== "pointerleave") return;
      stretched.leave();
      hide();
      return;
    }
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    if (!keptMark.stays(event)) hide();
  };
  // A press on a chip or its bracket, or on the plots over the days of a stretch, keeps it.
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!lanes || beside(event)) return;
    const target = event.target as Element;
    // What stands in a chart without data (`empty`) keeps its own press.
    if (target.closest("button, a, input, textarea, select, [role='button']")) return;
    const at = target.closest('[data-slot="time-series-chart-plot"]') ? placeAt(event) : null;
    const pressed = stretchUnder(event) ?? stretched.at(at?.index, at?.x);
    if (pressed !== undefined) stretched.press(pressed);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && activeIndex === null && stretched.pressed !== null) {
      if (event.defaultPrevented) return;
      event.preventDefault();
      stretched.press(stretched.pressed);
      return;
    }
    // Not from inside a chart: what stands in one without data (`empty`) has keys of its own.
    if (times.length === 0 || event.target !== event.currentTarget) return;
    const last = times.length - 1;
    const stops: Record<string, number> = {
      ArrowRight: activeIndex === null ? last : Math.min(last, activeIndex + 1),
      ArrowLeft: activeIndex === null ? last : Math.max(0, activeIndex - 1),
      Home: 0,
      End: last,
    };
    const to = stops[event.key];
    if (to !== undefined) {
      event.preventDefault();
      show(to, { keyboard: true });
    } else if (event.key === "Escape" && activeIndex !== null) {
      event.preventDefault();
      hide();
    } else if (event.key === "Enter" && activeIndex !== null) {
      const inIt = stretched.at(activeIndex);
      if (inIt !== undefined) stretched.press(inIt);
      if (inIt !== undefined || followOnlyLink(places.at(activeIndex), table.current, event))
        event.preventDefault();
    }
  };

  // --- what the sheet says --------------------------------------------------------------------

  // One that arrives is a sheet of its own, at its full size over its day; one that leaves keeps
  // what it said and where. Compared while rendering, as React asks for state that follows another.
  const [sheets, setSheets] = useState<readonly Sheet[]>([]);
  // How large it is without the date, which so has no say in whether it needs one.
  const [bare, setBare] = useState<{ width: number; height: number }>();
  const headless = place?.headless ?? false;
  const strip = flagged ? FLAG_STRIP : 0;
  const covering =
    activeIndex !== null &&
    place !== undefined &&
    bare !== undefined &&
    places.at(activeIndex).length > 0 &&
    overlap(edgesAbove(xs[activeIndex]!, bare, place, strip), place.date);
  const wanted =
    activeIndex !== null && (headless || places.at(activeIndex).length > 0)
      ? {
          index: activeIndex,
          mark: (active?.mark?.length ?? 0) > 1 ? active?.mark : undefined,
          dated: headless || covering,
        }
      : null;
  const sheet = sheets.at(-1);
  if (wanted && !sheet?.shown)
    setSheets([...sheets.slice(-3), { ...wanted, shown: true, entry: (sheet?.entry ?? 0) + 1 }]);
  else if (
    wanted &&
    sheet &&
    (sheet.index !== wanted.index ||
      sheet.dated !== wanted.dated ||
      !sameMark(sheet.mark, wanted.mark))
  )
    setSheets([...sheets.slice(0, -1), { ...sheet, ...wanted }]);
  else if (!wanted && sheet?.shown) setSheets([...sheets.slice(0, -1), { ...sheet, shown: false }]);

  const entry = sheet?.shown ? sheet.entry : undefined;
  useLayoutEffect(() => {
    if (entry === undefined || activeIndex === null) return;
    const readout = plot.current?.querySelector('[data-shown] [data-slot="chart-readout"]');
    const next = readout ? untitledSize(readout) : undefined;
    setBare((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [entry, activeIndex, places]);

  // --- drawing --------------------------------------------------------------------------------

  // With stretches the column says the whole time at rest, or the stretch that is read, whose days
  // its chip and its row say.
  const day = activeIndex ?? (whole ? undefined : dayAtRest(charts, times));
  const since = charts.flatMap(({ usualFrom }) => (usualFrom === null ? [] : [usualFrom]));
  const usualFrom = since.length > 0 ? Math.min(...since) : null;
  const dayOf = (at: number) =>
    pointLabel(at, "week", { locale: language, withYear: stretched.long, zone: clock.zone });
  // The key names the one grey there is: the level under what stood out, else the lines themselves.
  const levelWords = charts.some((chart) => chart.stoodOut) ? words.usualLevel : words.allAsUsual;
  const usualText =
    usualFrom === null
      ? undefined
      : levelWords(usualFrom > 0 ? dayOf(times[usualFrom]!) : undefined);
  // The moment being read, or the key at rest, in one place: the head of the column.
  const headWords = (
    <>
      <span className="col-start-1 row-start-1">{day !== undefined && moments[day]}</span>
      {whole && (
        <>
          <UsualKey
            text={usualText}
            className={cn("col-start-1 row-start-1", day !== undefined && "invisible")}
          />
          {/* Room for it before the charts have told since when it is known. */}
          <UsualKey
            text={(stretches.length > 0 ? words.usualLevel : words.allAsUsual)(dayOf(LONG_DAY))}
            className="invisible col-start-1 row-start-1 h-0"
          />
        </>
      )}
      <DateRoom labels={moments} />
    </>
  );
  const first = joined[0]?.id;
  const context = useMemo(
    (): ChartGroup => ({
      layouts,
      height,
      timeZone: named,
      locale,
      colors,
      better,
      stretches: lanes,
      time,
      active,
      day,
      places,
      first,
      onMarkerClick,
      join,
      leave,
      tell,
    }),
    [
      layouts,
      height,
      named,
      locale,
      colors,
      better,
      lanes,
      time,
      active,
      day,
      places,
      first,
      onMarkerClick,
      join,
      leave,
      tell,
    ],
  );

  return (
    <figure
      data-slot="time-series-chart-group"
      aria-label={label}
      className={cn("@container/group min-w-0", className)}
      {...props}
    >
      <div
        ref={grid}
        data-slot="time-series-chart-group-plot"
        data-live={live || undefined}
        data-flagged={flagged || undefined}
        data-lanes={whole || undefined}
        data-stretched={listed.length > 0 || undefined}
        data-scrubbing={active?.shown && active.touch ? "touch" : undefined}
        role="group"
        aria-roledescription={words.chart}
        aria-label={times.length > 0 ? `${label}. ${words.hintValues}` : label}
        tabIndex={times.length > 0 ? 0 : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerLeave={onPointerEnd}
        onKeyDown={onKeyDown}
        onClick={onClick}
        onFocus={lanes && ((event: FocusEvent) => stretched.focus(event))}
        onBlur={() => {
          stretched.leave();
          hide();
        }}
        className={cn(
          "chart-group relative grid touch-pan-y gap-x-3 rounded-xs select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
          stretched.at(activeIndex) !== undefined && "cursor-pointer",
        )}
      >
        <span
          ref={head}
          aria-hidden
          data-slot="time-series-chart-group-day"
          className={cn(
            "col-span-full grid h-5 items-center justify-end justify-items-end text-sm whitespace-nowrap text-fg-muted tabular-nums @2xl/group:col-span-1 @2xl/group:col-start-3 @2xl/group:justify-start @2xl/group:justify-items-start @2xl/group:pl-3",
            // On one line with the marks beside it.
            flagged && "@2xl/group:h-7.5 @2xl/group:items-end @2xl/group:pb-1.5",
            // As high as the chips over the plot, on one line with their words.
            listed.length > 0 && "@2xl/group:h-9.5 @2xl/group:items-start @2xl/group:pt-0.5",
            // Narrow, it would be an empty line at rest: the key's place under the first chart is it.
            whole && cn(laneDay, "@max-2xl/group:hidden"),
          )}
        >
          {headWords}
        </span>

        <ChartGroupContext value={context}>{children}</ChartGroupContext>

        {listed.length > 0 && (
          // Narrow, the list follows the first chart, whose chips it explains, with dates of its own.
          <TimeLabels
            ticks={ticks}
            start={left}
            end={right}
            locale={language}
            clock={clock}
            className="chart-group-dates mt-2"
          />
        )}
        <TimeLabels
          ticks={ticks}
          start={left}
          end={right}
          locale={language}
          clock={clock}
          className={cn(whole && "chart-group-foot", "mt-2")}
        />
        {whole && (
          <div
            ref={foot}
            aria-hidden
            className={cn(
              "chart-group-key col-start-2 mt-2.5 grid h-5 items-center justify-start whitespace-nowrap text-fg-muted @2xl/group:hidden",
              laneDay,
            )}
          >
            {headWords}
          </div>
        )}
        {listed.length > 0 && (
          <StretchList
            stretches={listed}
            lit={lanes?.lit?.index ?? null}
            pressed={stretched.pressed}
            bare={joined.length === 1}
            long={stretched.long}
            onPress={stretched.press}
            onStretchClick={onStretchClick}
            className="chart-group-list col-span-full -mb-2"
          />
        )}

        {/* The column of the plots: where the pointer is read from, and what the sheet stands over. */}
        <div
          ref={plot}
          aria-hidden
          className={cn(
            "@container pointer-events-none absolute inset-0 col-[2/3]",
            // Only while it shows, or the group stays over a page's sticky bar.
            sheet?.shown && "z-10",
          )}
        >
          {place &&
            sheets.map((each) => (
              <div
                key={each.entry}
                data-shown={each.shown || undefined}
                className={cn(lane, pointerFade)}
              >
                <SheetWords
                  shown={each.shown}
                  x={
                    each.mark
                      ? ((xs[each.mark[0]!] ?? 0) + (xs[each.mark.at(-1)!] ?? 0)) / 2
                      : (xs[each.index] ?? 0)
                  }
                  title={each.dated && !each.mark ? moments[each.index] : undefined}
                  said={listNotes(
                    each.mark
                      ? notesByDay(each.mark, places, (index) => moments[index]!)
                      : notesAt(each.index, places),
                    true,
                    words.others,
                  )}
                  place={place}
                  strip={strip}
                />
              </div>
            ))}
        </div>
      </div>

      {times.length > 0 && (
        <GroupTable
          ref={table}
          label={label}
          time={words.time}
          markersHead={withMarkers ? words.markers : undefined}
          moments={dated}
          charts={charts}
          places={places}
          onMarkerClick={onMarkerClick}
        />
      )}
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </figure>
  );
}
