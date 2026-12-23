import { type FocusEvent, type PointerEvent, useMemo, useState } from "react";

import type { GroupStretch, GroupStretches, GroupTime } from "@/internal/chart/group";
import {
  type ChartStretch,
  daysText,
  placeStretches,
  wholeFrame,
} from "@/internal/chart/stretches";
import { chartClock } from "@/internal/chart/time";

import type { ChartReading } from "./group-table";
import type { ListedStretch } from "./stretch-list";

const YEAR = 366 * 86_400_000;

const known = (values: readonly (number | null)[]) =>
  values.filter((value): value is number => value !== null);
const sumOf = (values: readonly (number | null)[]) => {
  const all = known(values);
  return all.length === 0 ? null : all.reduce((sum, value) => sum + value, 0);
};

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
  defaultStretch: number | undefined;
  onStretchChange: ((index: number | null) => void) | undefined;
  time: GroupTime | undefined;
  charts: readonly ChartReading[];
  /** The moment being read. */
  reading: number | null;
  zone: string | undefined;
  locale: string;
  /** „bis“, between two days. */
  until: string;
}) {
  const [over, setOver] = useState<number | null>(null);
  const [pressed, setPressed] = useState<number | null>(defaultStretch ?? null);

  // Its days are days of the calendar, whatever the points of the charts stand for.
  const written = useMemo(() => {
    const days = chartClock([], { interval: "day", zone });
    const read = (stretches ?? [])
      .map((own, index) => ({ own, index, from: days.read(own.from), to: days.read(own.to) }))
      .filter(({ from, to }) => Number.isFinite(from) && Number.isFinite(to))
      .toSorted((a, b) => a.from - b.from);
    const withYear = (read.at(-1)?.to ?? 0) - (read[0]?.from ?? 0) > YEAR;
    const words = (from: number, to: number) =>
      daysText(from, to, { locale, zone: days.zone, until, withYear });
    return read.map(({ own, index, from, to }) => ({
      own,
      index,
      days: words(from, to),
      day: words(from, from),
    }));
  }, [stretches, zone, locale, until]);

  const placed = useMemo((): GroupStretch[] => {
    if (!time || time.times.length === 0) return [];
    const { edges } = wholeFrame(time.times, time.clock);
    return placeStretches(
      written.map(({ own }) => own),
      time.times,
      time.clock,
    ).map(({ index: place, from, to }) => {
      const { own, index, day } = written[place]!;
      const [start, end] = edges(from, to);
      return { index, own, from, to, start, end, day };
    });
  }, [written, time]);

  const inIt =
    reading === null
      ? undefined
      : placed.find(({ from, to }) => from <= reading && reading <= to)?.index;
  const at = over ?? inIt ?? pressed;
  const lit = placed.find(({ index }) => index === at) ?? null;

  const parts = useMemo(() => charts.filter((chart) => !chart.total), [charts]);
  const context = useMemo((): GroupStretches | undefined => {
    if (!stretches) return undefined;
    return {
      placed,
      lit,
      told: lit !== null && (over !== null || reading === null),
      beyond: lit && sumOf(parts.map((chart) => chart.beyond(lit.from, lit.to)?.amount ?? null)),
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
    setPressed(next);
    onStretchChange?.(next);
  };
  return {
    context,
    listed,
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
