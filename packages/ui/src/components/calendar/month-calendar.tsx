"use client";

import { type KeyboardEvent, useLayoutEffect, useRef, useState } from "react";

import { ChevronLeftGlyph, ChevronRightGlyph } from "@/internal/glyphs";
import {
  formatMonth,
  fromMonthNumber,
  monthNames,
  monthNumber,
  monthOf,
  monthsAsDays,
  monthsOf,
} from "@/internal/iso-month";
import { MONTH_COLUMNS, monthsInGrid } from "@/internal/range-shape";
import { useToday } from "@/internal/today";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { calendarCell, calendarNavButton, type DateRange } from "./calendar";
import { ringOnSelection, type SelectionGrid, SelectionShape } from "./calendar-selection";

export type MonthCalendarProps = {
  /** What is chosen, as the days of whole months (`{ from: "2026-09-01", to: "2026-11-30" }`). */
  value: DateRange;
  /**
   * Called with the days of the months chosen. `done` says the choice is whole: without
   * `singleMonth`, the first press reports its month and waits for a second, which reports the
   * range.
   */
  onValueChange: (value: DateRange, done: boolean) => void;
  /** One month per press; without it a second press extends the month to a range of months. */
  singleMonth?: boolean;
  /** The first and the last day that can be chosen: the months wholly outside are disabled. */
  min?: string;
  max?: string;
  /** The day that counts as today, as an ISO date: its month wears the ring. */
  today?: string;
};

/** A year's months: four to a row, three rows from the top of the grid, rows in `--v`. */
const MONTHS: SelectionGrid = {
  columns: MONTH_COLUMNS,
  rowPitch: "--v",
  cell: '[data-slot="calendar-month"]',
  face: "auto-rows-(--calendar-cell) grid-cols-[repeat(4,var(--month-width))]",
  stand: {
    "--selection-top": "calc(-1 * var(--room))",
    "--selection-columns": String(MONTH_COLUMNS),
    "--selection-rows": "3",
    "--selection-row-pitch": "var(--v)",
  },
};

/**
 * A year of months to pick from: the year with a key back and one on, and twelve months, four
 * to a row. It is the `Calendar` with months for days: the same cells, today's month in the
 * ring, what is chosen one raised shape over them that glides to a new choice. One press picks
 * a month; without `singleMonth`, a second press makes the range from it to the month pressed then, and
 * between the two the range follows the pointer and the arrow keys.
 *
 * The keys: the arrows go a month on or back and a row up or down (into the year before or
 * after at the edge), Home and End to the ends of the row, Page Up and Page Down a year back and
 * on. Enter and Space pick. Months the limits leave out are passed over.
 */
export function MonthCalendar({ today, ...props }: MonthCalendarProps) {
  const now = useToday(today);
  const current = monthOf(now);
  const chosen = monthsOf(props.value);
  // A range that runs through this month opens on this year, as the days open on this month.
  const opening =
    chosen &&
    current &&
    monthNumber(chosen.from) <= monthNumber(current) &&
    monthNumber(current) <= monthNumber(chosen.to)
      ? current
      : (chosen?.from ?? current);
  // Nothing chosen and no day yet: the grid keeps its place unseen until the browser has said
  // what day it is, then starts on that year.
  return (
    <MonthGrid
      key={opening ? "year" : "blank"}
      {...props}
      year={opening?.year}
      current={current && monthNumber(current)}
    />
  );
}

function MonthGrid({
  value,
  onValueChange,
  singleMonth = false,
  min,
  max,
  year: opening,
  current,
}: Omit<MonthCalendarProps, "today"> & { year: number | undefined; current?: number }) {
  const { locale, messages } = useLocale();
  const names = monthNames(locale);
  const [year, setYear] = useState(opening ?? 0);
  // The month the keys move from, as a `monthNumber`.
  const [active, setActive] = useState<number>();
  // One month has been pressed and the range waits for the other.
  const [anchor, setAnchor] = useState<number>();
  const [aim, setAim] = useState<number>();
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useRef(false);

  // The first and the last month the limits reach into: those outside them are wholly outside
  // (`monthOutside`), and no more than two numbers to compare per month.
  const lowest = min ? monthOf(min) : undefined;
  const highest = max ? monthOf(max) : undefined;
  const off = (count: number) =>
    (lowest !== undefined && count < monthNumber(lowest)) ||
    (highest !== undefined && count > monthNumber(highest));
  const chosen = monthsOf(value);
  const selected =
    anchor !== undefined
      ? { from: Math.min(anchor, aim ?? anchor), to: Math.max(anchor, aim ?? anchor) }
      : chosen && { from: monthNumber(chosen.from), to: monthNumber(chosen.to) };
  const place =
    selected && monthsInGrid(year, fromMonthNumber(selected.from), fromMonthNumber(selected.to));

  const first = year * 12;
  const months = Array.from({ length: 12 }, (_, index) => first + index);
  const enabled = months.filter((count) => !off(count));
  // The one month of the year that Tab reaches: where the keys are, else what is chosen, else
  // this month, else the first that can be chosen.
  const firstChosen = selected && selected.to >= first ? Math.max(selected.from, first) : undefined;
  const tabStop = [active, firstChosen, current, enabled[0]].find(
    (count) => count !== undefined && count >= first && count < first + 12 && !off(count),
  );

  useLayoutEffect(() => {
    if (!focusAfter.current) return;
    focusAfter.current = false;
    root.current?.querySelector<HTMLElement>(`[data-month="${active}"]`)?.focus();
  }, [active]);

  /** Moves the keys' month to `count`, into its year, and the focus with it (`onFocus` aims). */
  const moveTo = (count: number) => {
    focusAfter.current = true;
    setActive(count);
    setYear(fromMonthNumber(count).year);
  };

  /** The first month from `from` on, `step` at a time, that can be chosen; within ten years. */
  const nearest = (from: number, step: number) => {
    for (let count = from, tries = 0; tries < 120; count += step, tries++) {
      if (!off(count)) return count;
    }
    return undefined;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // A key held with another is a shortcut of the browser's or a screen reader's.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const at = active ?? tabStop;
    if (at === undefined) return;
    const column = fromMonthNumber(at).month % MONTH_COLUMNS;
    let target: number | undefined;
    switch (event.key) {
      case "ArrowLeft":
        target = nearest(at - 1, -1);
        break;
      case "ArrowRight":
        target = nearest(at + 1, 1);
        break;
      case "ArrowUp":
        target = nearest(at - MONTH_COLUMNS, -MONTH_COLUMNS);
        break;
      case "ArrowDown":
        target = nearest(at + MONTH_COLUMNS, MONTH_COLUMNS);
        break;
      case "Home":
        target = nearest(at - column, 1);
        break;
      case "End":
        target = nearest(at - column + MONTH_COLUMNS - 1, -1);
        break;
      // A year on, or as far towards it as the limits go.
      case "PageUp":
        target = nearest(at - 12, 1);
        break;
      case "PageDown":
        target = nearest(at + 12, -1);
        break;
      default:
        return;
    }
    event.preventDefault();
    if (target !== undefined && target !== at) moveTo(target);
  };

  const press = (count: number) => {
    const month = fromMonthNumber(count);
    setActive(count);
    if (singleMonth) {
      onValueChange(monthsAsDays(month, month), true);
      return;
    }
    if (anchor === undefined) {
      setAnchor(count);
      onValueChange(monthsAsDays(month, month), false);
      return;
    }
    setAnchor(undefined);
    setAim(undefined);
    onValueChange(monthsAsDays(fromMonthNumber(anchor), month), true);
  };

  const noYearBefore = lowest !== undefined && first - 1 < monthNumber(lowest);
  const noYearAfter = highest !== undefined && first + 12 > monthNumber(highest);
  const turn = (step: -1 | 1) => setYear((shown) => shown + step);

  return (
    <div
      ref={root}
      data-slot="calendar"
      data-granularity="month"
      className={cn(
        // As wide as a month of days. A month's cell is the width of seven days shared by four,
        // and as tall as a day: `--u` is the pitch across, `--v` the pitch down.
        "relative w-fit text-control text-fg [--calendar-cell:var(--control-md)] [--calendar-gap:2px] pointer-coarse:[--calendar-cell:2.5rem]",
        "[--month-width:calc((7*(var(--calendar-cell)+var(--calendar-gap))-4*var(--calendar-gap))/4)] [--u:calc(var(--month-width)+var(--calendar-gap))] [--v:calc(var(--calendar-cell)+var(--calendar-gap))]",
        opening === undefined && "invisible",
      )}
    >
      <div data-slot="calendar-nav" className="touch-row absolute top-0 right-0 z-10 flex gap-0.5">
        <button
          type="button"
          data-slot="calendar-previous-year"
          aria-label={messages.calendar.previousYear}
          aria-disabled={noYearBefore || undefined}
          tabIndex={noYearBefore ? -1 : undefined}
          className={calendarNavButton}
          onClick={() => !noYearBefore && turn(-1)}
        >
          <ChevronLeftGlyph />
        </button>
        <button
          type="button"
          data-slot="calendar-next-year"
          aria-label={messages.calendar.nextYear}
          aria-disabled={noYearAfter || undefined}
          tabIndex={noYearAfter ? -1 : undefined}
          className={calendarNavButton}
          onClick={() => !noYearAfter && turn(1)}
        >
          <ChevronRightGlyph />
        </button>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex h-(--control-sm) items-center pl-2">
          <span
            data-slot="calendar-caption"
            role="status"
            aria-live="polite"
            className="text-control font-medium text-fg"
          >
            {year}
          </span>
        </div>
        <div className="relative">
          {/* A new year is a new grid: the selection is drawn there, it does not travel to it. */}
          <SelectionShape key={year} place={place} grid={MONTHS}>
            {months.map((count) => (
              <span
                key={count}
                className={cn(
                  "relative flex items-center justify-center",
                  count === current && ["font-semibold", ringOnSelection],
                )}
              >
                {names[count - first]}
              </span>
            ))}
          </SelectionShape>
          <div
            role="grid"
            data-slot="calendar-grid"
            aria-label={String(year)}
            aria-multiselectable={!singleMonth || undefined}
            className="flex flex-col gap-(--calendar-gap)"
            onKeyDown={onKeyDown}
          >
            {[0, 1, 2].map((row) => (
              <div
                role="row"
                key={row}
                data-slot="calendar-row"
                className="flex gap-(--calendar-gap)"
              >
                {months.slice(row * MONTH_COLUMNS, (row + 1) * MONTH_COLUMNS).map((count) => {
                  const isSelected =
                    selected !== undefined && selected.from <= count && count <= selected.to;
                  const disabled = off(count);
                  const name = formatMonth(fromMonthNumber(count), locale);
                  return (
                    <div
                      role="gridcell"
                      key={count}
                      data-slot="calendar-cell"
                      aria-selected={isSelected || undefined}
                    >
                      <button
                        type="button"
                        data-slot="calendar-month"
                        data-month={count}
                        aria-label={isSelected ? `${name}, ${messages.calendar.selected}` : name}
                        aria-current={count === current ? "date" : undefined}
                        disabled={disabled}
                        tabIndex={count === tabStop ? 0 : -1}
                        className={cn(
                          "h-(--calendar-cell) w-(--month-width)",
                          calendarCell({
                            today: count === current,
                            selected: isSelected,
                            disabled,
                          }),
                        )}
                        onClick={() => press(count)}
                        onMouseEnter={() => anchor !== undefined && setAim(count)}
                        onFocus={() => {
                          setActive(count);
                          if (anchor !== undefined) setAim(count);
                        }}
                      >
                        {names[count - first]}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
