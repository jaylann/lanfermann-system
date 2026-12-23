import { type FocusEvent, type PointerEvent, useMemo, useState } from "react";

import type { GroupStretch, GroupStretches, GroupTime } from "@/internal/chart/group";
import {
  type ChartStretch,
  daysOf,
  daysText,
  dayText,
  type Frame,
  overAYear,
  placeStretches,
} from "@/internal/chart/stretches";
import { chartClock } from "@/internal/chart/time";

import type { ChartReading } from "./group-table";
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
  reading,
  zone,
  locale,
  until,
}: {
  stretches: readonly ChartStretch[] | undefined;
  /** The one that is pressed, where the caller keeps it. */
  stretch: number | null | undefined;
  defaultStretch: number | undefined;
  onStretchChange: ((index: number | null) => void) | undefined;
  time: (GroupTime & Pick<Frame, "start" | "end">) | undefined;
  charts: readonly ChartReading[];
  /** The moment being read. */
  reading: number | null;
  zone: string | undefined;
  locale: string;
  /** „bis“, between two days. */
  until: string;
}) {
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
    const long =
      (time !== undefined && overAYear(time)) ||
      (all.length > 0 && overAYear({ start: Math.min(...all), end: Math.max(...all) }));
    return {
      long,
      written: read.map(({ own, index, days: [first, last] }) => ({
        own,
        index,
        days: daysText(first, last, { locale, zone: clock.zone, until, withYear: long }),
        // On a chip over its place on the time axis, which has the years.
        day: dayText(first, locale, clock.zone),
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

  const inIt =
    reading === null
      ? undefined
      : placed.find(({ from, to }) => from <= reading && reading <= to)?.index;
  const at = over ?? inIt ?? pressed;
  const lit = placed.find(({ index }) => index === at) ?? null;

  // The sum of the others has no part of its own, unless there are no others.
  const parts = useMemo(() => {
    const parts = charts.filter((chart) => !chart.total);
    return parts.length > 0 ? parts : charts;
  }, [charts]);
  const context = useMemo((): GroupStretches | undefined => {
    if (!stretches) return undefined;
    const each = lit ? parts.map((chart) => chart.beyond(lit.from, lit.to)) : [];
    const amounts = each.flatMap((beyond) => (beyond ? [beyond.amount] : []));
    return {
      placed,
      lit,
      told: lit !== null && (over !== null || reading === null),
      beyond:
        amounts.length === 0
          ? null
          : {
              amount: amounts.reduce((sum, amount) => sum + amount, 0),
              masked: each.some((beyond) => beyond?.masked !== undefined),
            },
      whole: charts.find((chart) => chart.total)?.sum ?? null,
    };
  }, [stretches, placed, lit, over, reading, parts, charts]);

  // Before the charts have named their days every stretch is listed, by its days and its words.
  const listed = useMemo((): ListedStretch[] => {
    if (!time) return written.map(({ own, index, days }) => ({ own, index, days }));
    const daysOf = new Map(written.map(({ index, days }) => [index, days]));
    return placed.map(({ index, own, from, to }) => {
      const each = parts.map((chart) => ({ chart, beyond: chart.beyond(from, to) }));
      return {
        index,
        own,
        days: daysOf.get(index)!,
        unknown: each.every(({ beyond }) => beyond === undefined),
        counting: parts.some(
          ({ counting }) => counting !== undefined && time.times[to]! >= counting,
        ),
        parts: each
          .flatMap(({ chart, beyond }) =>
            beyond ? [{ id: chart.id, name: chart.label, beyond }] : [],
          )
          .toSorted((a, b) => Math.abs(b.beyond.amount) - Math.abs(a.beyond.amount)),
      };
    });
  }, [written, placed, parts, time]);

  const press = (index: number) => {
    const next = pressed === index ? null : index;
    setKept(next === null ? null : keyOf(stretches![next]!));
    onStretchChange?.(next);
  };
  return {
    context,
    listed,
    /** The days need their year: the charts or the stretches run over more than one. */
    long,
    pressed: placed.some(({ index }) => index === pressed) ? pressed : null,
    press,
    release: () => pressed !== null && press(pressed),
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
