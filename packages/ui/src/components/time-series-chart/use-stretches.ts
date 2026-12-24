import { type FocusEvent, type PointerEvent, useCallback, useMemo, useState } from "react";

import { overAYear } from "@/internal/chart/frame";
import type { EarlyTime, GroupStretch, GroupStretches } from "@/internal/chart/group";
import {
  type ChartStretch,
  daysOf,
  daysText,
  placeStretches,
  stretchAt,
} from "@/internal/chart/stretches";
import { chartClock, pointLabel } from "@/internal/chart/time";

import type { LaneReading } from "./early-lanes";
import type { ListedStretch } from "./stretch-list";

/** The same days are the same stretch, wherever it stands in a list that has changed. */
const keyOf = ({ from, to }: ChartStretch) =>
  [from, to].map((day) => (day instanceof Date ? day.getTime() : day)).join(" ");

/** The stretch whose chip, bracket or row an event is on. */
export function stretchUnder({ target }: { target: EventTarget }): number | undefined {
  const on = target instanceof Element ? target.closest<HTMLElement>("[data-stretch]") : null;
  return on ? Number(on.dataset.stretch) : undefined;
}

/**
 * What a group with `stretches` reads of them: where they stand, which one is read, and what every
 * chart has to say of it. One is read under the pointer (its chip, its row), while a moment in it is
 * read, and where it was pressed, which stays.
 */
export function useStretches({
  stretches,
  stretch,
  defaultStretch,
  onStretchChange,
  time,
  charts,
  allRead,
  reading,
  readingX,
  zone,
  locale,
  until,
}: {
  stretches: readonly ChartStretch[] | undefined;
  /** The one that is pressed, where the caller keeps it. */
  stretch: number | null | undefined;
  defaultStretch: number | undefined;
  onStretchChange: ((index: number | null) => void) | undefined;
  /** The moments of the charts, or those that are seen before they have joined. */
  time: EarlyTime | undefined;
  charts: readonly LaneReading[];
  /** They are all there are: none is still to come. */
  allRead: boolean;
  /** The moment being read. */
  reading: number | null;
  /** Where the pointer reads it across the plot, as a share: two stretches may share its moment. */
  readingX: number | undefined;
  zone: string | undefined;
  locale: string;
  /** „bis“, between two days. */
  until: string;
}) {
  // Under the pointer, or reached by the keyboard, by its chip or its row.
  const [over, setOver] = useState<number | null>(null);
  const [kept, setKept] = useState<string | null>(() => {
    const first = defaultStretch === undefined ? undefined : stretches?.[defaultStretch];
    return first ? keyOf(first) : null;
  });
  const keptAt = stretches?.findIndex((each) => keyOf(each) === kept) ?? -1;
  const pressed = stretch === undefined ? (keptAt === -1 ? null : keptAt) : stretch;

  // Its days are days of the calendar, whatever the points of the charts stand for.
  const { written, long } = useMemo(() => {
    const clock = chartClock([], { interval: "day", zone });
    const read = (stretches ?? [])
      .map((own, index) => ({ own, index, days: daysOf(own, clock) }))
      .filter(({ days: [first] }) => Number.isFinite(first))
      .toSorted((a, b) => a.days[0] - b.days[0]);
    const all = read.flatMap(({ days }) => days);
    const long = overAYear(time ?? { start: Math.min(...all), end: Math.max(...all) });
    return {
      long,
      written: read.map(({ own, index, days: [first, last] }) => ({
        own,
        index,
        days: daysText(first, last, { locale, zone: clock.zone, until, withYear: long }),
        // On a chip over its place on the time axis, which has the years.
        day: pointLabel(first, "week", { locale, zone: clock.zone }),
      })),
    };
  }, [stretches, zone, locale, until, time]);

  const placed = useMemo(
    (): GroupStretch[] =>
      time
        ? placeStretches(
            written.map(({ own }) => own),
            time.times,
            time.clock,
          ).map((place) => {
            const { own, index, day } = written[place.index]!;
            return { ...place, index, own, day };
          })
        : [],
    [written, time],
  );

  /** The stretch one of the group's moments lies in, for a pointer at `x`. */
  const at = (moment: number | null | undefined, x?: number) =>
    typeof moment === "number" ? stretchAt(placed, moment, x)?.index : undefined;
  const read = over ?? at(reading, readingX) ?? pressed;
  const lit = placed.find(({ index }) => index === read) ?? null;

  // The sum of the others has no part of its own, unless there are no others.
  const parts = useMemo(() => {
    const parts = charts.filter((chart) => !chart.total);
    return parts.length > 0 ? parts : charts;
  }, [charts]);
  // Before the charts have named their days every stretch is listed, by its days and its words.
  const listed = useMemo((): ListedStretch[] => {
    if (!time) return written.map(({ own, index, days }) => ({ own, index, days }));
    const daysOf = new Map(written.map(({ index, days }) => [index, days]));
    return placed.map(({ index, own, from, to }) => {
      const each = parts.map((chart) => ({ chart, beyond: chart.beyond({ index, from, to }) }));
      const had = each.flatMap(({ chart, beyond }) =>
        beyond ? [{ id: chart.id, name: chart.label, beyond }] : [],
      );
      return {
        index,
        own,
        days: daysOf.get(index)!,
        unknown: each.every(({ beyond }) => beyond === undefined),
        counting: parts.some(
          ({ counting }) => counting !== undefined && time.times[to]! >= counting,
        ),
        // Nothing is said while one is still to come: it may have moved more than those that are known,
        // and until then the whole would pass for a part.
        parts: allRead
          ? had.toSorted((a, b) => Math.abs(b.beyond.amount) - Math.abs(a.beyond.amount))
          : undefined,
      };
    });
  }, [written, placed, parts, time, allRead]);

  // A stretch is pressed, and where it lies is not known before the charts have named their days.
  const unplaced = pressed !== null && lit === null && stretches?.[pressed] !== undefined;
  const told = listed.find(({ index }) => index === lit?.index)?.parts;
  const context = useMemo((): GroupStretches | undefined => {
    if (!stretches) return undefined;
    const whole = charts.find((chart) => chart.total);
    return {
      placed,
      lit,
      beyond: told?.length
        ? {
            amount: told.reduce((sum, { beyond }) => sum + beyond.amount, 0),
            masked: told.some(({ beyond }) => beyond.masked !== undefined),
          }
        : null,
      // A share beside a sum would give away the whole that is hidden.
      totalSum: whole && !whole.masked ? whole.sum : null,
      waits: allRead ? undefined : lit ? "sum" : unplaced ? "all" : undefined,
    };
  }, [stretches, placed, lit, told, charts, allRead, unplaced]);

  const press = useCallback(
    (index: number) => {
      const next = pressed === index ? null : index;
      setKept(next === null ? null : keyOf(stretches![next]!));
      onStretchChange?.(next);
    },
    [pressed, stretches, onStretchChange],
  );
  return {
    context,
    listed,
    /** The days need their year: the charts run over more than one. */
    long,
    at,
    pressed: placed.some(({ index }) => index === pressed) ? pressed : null,
    press,
    /** The stretch the pointer is on by its chip or its row; whether there is one. */
    point: (event: PointerEvent): boolean => {
      const index = stretchUnder(event) ?? null;
      setOver(event.pointerType === "mouse" ? index : null);
      return index !== null;
    },
    /** Reached by the keyboard, a key or a link of a row reads its stretch as the pointer does. */
    focus: (event: FocusEvent) => {
      if (event.target.matches(":focus-visible")) setOver(stretchUnder(event) ?? null);
    },
    leave: () => setOver(null),
  };
}
