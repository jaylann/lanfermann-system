"use client";

import { useMemo } from "react";

import { useLocale } from "@/locale/locale";

import { useDatabaseView } from "../database-view-context";
import { calendarOf, calendarWithSpan } from "../model";
import type { DatabaseCalendarSpan, DatabaseProperty } from "../types";
import {
  addDays,
  type CalendarEntry,
  daysBetween,
  entriesByDay,
  inSight,
  monthInSight,
  monthTop,
  sameMonth,
  startOfMonth,
  startOfWeek,
  stepPeriod,
} from "./calendar-time";
import { periodTitle } from "./calendar-words";

/** What a calendar view shows and how it is turned: read by its grid and by the toolbar's keys. */
export type CalendarView = {
  /** The date property the records stand on. */
  property: DatabaseProperty;
  span: DatabaseCalendarSpan;
  /** The day whose period is shown; `""` until the reader's day is known. */
  date: string;
  /**
   * The first day in sight. Of a week: its Monday, or the day two fingers moved it to. Of a
   * month: the Monday of the first of its rows in sight. `""` while there is no day.
   */
  first: string;
  /** How many rows of weeks a month has in sight; `1` for a week and a day. */
  weeks: number;
  /**
   * The month a period is named after, as `"2026-12"`: for a scrolled month the one that fills
   * most of its rows, whose days are the ones drawn in full. `""` while there is no day.
   */
  month: string;
  today: string;
  /** The period's title: „Dezember 2026“. Empty while there is no day. */
  title: string;
  /** The same for a phone's row: „14.–20. Dez. · KW 51“. */
  shortTitle: string;
  /** Whether today is among the days shown. */
  todayInSight: boolean;
  /** Whether a record may be put on another day here: not where the property is read only. */
  moves: boolean;
  /**
   * Shows the period before (`-1`) or after (`1`). A week goes seven days on from the day it
   * starts on, so one moved off its Monday stays off it. A month goes to the month before or
   * after the one it is named after, with that month's first week as the first row.
   */
  turn: (by: -1 | 1) => void;
  /**
   * Moves a week's seven days on by some days (back, for a negative number), and the day shown
   * with them: what two fingers do to a week's grid.
   */
  shift: (days: number) => void;
  /** Shows today: a week from its Monday, a month from the first week of today's month. */
  showToday: () => void;
  /**
   * Shows a day's own period in a span: a week from its number, a day from its number. A week
   * or a month that has the day in sight stays as it is; another starts on its Monday, or at
   * its month's first week. With `first` (and the span as it is) the days in sight start
   * there: a month's rows moved on by a week for a day just beyond them.
   */
  show: (day: string, span?: DatabaseCalendarSpan, first?: string) => void;
  /** Says how many rows of weeks a month's box holds. */
  setWeeks: (weeks: number) => void;
  setSpan: (span: DatabaseCalendarSpan) => void;
};

/**
 * The calendar the shown view is, or `null` where it is laid out otherwise or the records have
 * no date property.
 */
export function useCalendar(part: string): CalendarView | null {
  const { view, properties, updateView, calendar } = useDatabaseView(part);
  const { tag, messages } = useLocale();
  const words = messages.databaseView.calendar;
  return useMemo(() => {
    if (view.type !== "calendar") return null;
    const made = calendarOf(properties, view);
    if (!made) return null;
    const { property, span } = made;
    const { date, first, weeks, today, setDate, setWeeks } = calendar;
    const setSpan = (next: DatabaseCalendarSpan) => {
      const kept = calendarWithSpan(properties, view, next);
      if (kept) updateView({ calendar: kept });
    };
    // A scrolled month is named after the month that fills most of its rows, not after `date`,
    // which is any day in sight.
    const month =
      date === "" ? "" : span === "month" ? monthInSight(first, weeks) : date.slice(0, 7);
    const named = span === "month" && month !== "" ? `${month}-01` : date;
    const rows = span === "month" ? weeks : undefined;
    return {
      property,
      span,
      date,
      first,
      weeks,
      month,
      today,
      title: date === "" ? "" : periodTitle(span, named, tag, words.week, false, first),
      shortTitle: date === "" ? "" : periodTitle(span, named, tag, words.week, true, first),
      todayInSight: date !== "" && today !== "" && inSight(span, date, today, first, rows),
      moves: !property.readOnly,
      turn: (by) => {
        if (date === "") return;
        if (span === "month") {
          // The month named, not the day shown, is the one to step from. The next one stands
          // with its first week at the top, and the day keeps its number where that is in sight.
          const kept = stepPeriod("month", sameMonth(date, named) ? date : named, by);
          // (A box of a row or two starts a week later where the first week is mostly the
          // month before, or it would be named after that one.)
          const week = startOfWeek(startOfMonth(kept));
          const top = monthInSight(week, weeks) === kept.slice(0, 7) ? week : addDays(week, 7);
          const into = daysBetween(top, kept);
          setDate(into >= 0 && into < weeks * 7 ? kept : addDays(top, 6), top);
        }
        // A week moved off its Monday keeps the day it starts on.
        else if (span === "week") setDate(addDays(date, by * 7), addDays(first, by * 7));
        else setDate(stepPeriod(span, date, by));
      },
      shift: (days) => {
        if (date !== "" && days !== 0) setDate(addDays(date, days), addDays(first, days));
      },
      showToday: () => {
        if (today === "") return;
        setDate(today, span === "month" ? monthTop(today, weeks) : startOfWeek(today));
      },
      show: (day, next, from) => {
        if (next && next !== span) setSpan(next);
        setDate(day, next && next !== span ? undefined : from);
      },
      setWeeks,
      setSpan,
    };
  }, [view, properties, updateView, calendar, tag, words]);
}

/** The shown records by their day, and those the calendar cannot place. */
export function useCalendarEntries(property: string): {
  byDay: Map<string, CalendarEntry[]>;
  undated: ReturnType<typeof entriesByDay>["undated"];
} {
  const { visible } = useDatabaseView("DatabaseViewCalendar");
  return useMemo(() => entriesByDay(visible, property), [visible, property]);
}
