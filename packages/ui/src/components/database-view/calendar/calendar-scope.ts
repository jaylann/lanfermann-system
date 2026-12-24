"use client";

import { createContext, type ReactNode, type TouchEvent, useContext } from "react";

import type { Selection } from "@/components/selection/use-selection";

import type { DatabaseChoiceProperty, DatabaseItem } from "../types";
import { rowAtOffset } from "./calendar-slots";
import type { CalendarEntry } from "./calendar-time";
import type { CalendarView } from "./use-calendar";

/**
 * Where an entry is drawn, which decides its cut: one line in a `month`'s cell, a card at its
 * hour in a `week`'s or a `day`'s column, one line in the strip of entries without a time
 * (`allDay`), or a row of a list (a day's entries under a phone's month, behind „+n weitere“).
 */
export type DatabaseCalendarRoom = "month" | "week" | "day" | "allDay" | "list";

/** What the page's own entry is told beside the record. */
export type DatabaseCalendarEntryContext = {
  room: DatabaseCalendarRoom;
  /** The entry's time of day (`"09:30"`), or `null` where its date is a day alone. */
  time: string | null;
};

/** What the page's own mark is told beside the record. */
export type DatabaseCalendarMarkContext = {
  /** 12px, under a day's number in a phone's month, in place of 14px before an entry's words. */
  small: boolean;
};

/**
 * What a carried entry would land on, or a new one: a day, and in a grid of hours the quarter
 * hour's row. `strip` is the strip of days alone over the hours, where an entry gives up its
 * time; a month's day keeps it.
 */
export type CalendarLanding = { day: string; row: number | null; strip: boolean };

/** The place an element of the calendar belongs to, `clientY` the point in a column of hours. */
export function landingUnder(element: Element, clientY: number): CalendarLanding | null {
  const column = element.closest<HTMLElement>("[data-calendar-column]");
  if (column) {
    const box = column.getBoundingClientRect();
    const row = rowAtOffset(clientY - box.top, box.height);
    return { day: column.dataset.calendarColumn ?? "", row, strip: false };
  }
  const day = element.closest<HTMLElement>("[data-calendar-day]");
  if (!day) return null;
  const strip = day.dataset.calendarStrip !== undefined;
  return { day: day.dataset.calendarDay ?? "", row: null, strip };
}

/** What the parts of one calendar share. */
export type CalendarScope = {
  calendar: CalendarView;
  selection: Selection;
  /** The status or select whose option gives an entry its mark and hue; none where none is shown. */
  mark: DatabaseChoiceProperty | undefined;
  renderEntry:
    ((item: DatabaseItem, context: DatabaseCalendarEntryContext) => ReactNode) | undefined;
  renderMark: ((item: DatabaseItem, context: DatabaseCalendarMarkContext) => ReactNode) | undefined;
  /** Whether the page keeps an entry in sight on a full day (`keeps`). */
  keeps: (entry: CalendarEntry) => boolean;
  /**
   * Whether an entry's mark stays in sight where marks give way: on a full day of a phone's
   * month, and before the time on a week's narrow card (`markWarns`).
   */
  markWarns: (entry: Pick<CalendarEntry, "item">) => boolean;
  /** Whether a record may be made at a day or a moment. */
  takes: (at: string) => boolean;
  /** Whether a record may be moved at all (`can.move`, a property that is written here). */
  moves: (item: DatabaseItem) => boolean;
  /** Whether a record may be moved to a day or a moment: the one answer for every way there. */
  movesTo: (item: DatabaseItem, at: string) => boolean;
  /** The page says where records may stand (`allows`); else every day and time is open. */
  limited: boolean;
  /** Whether records may be made here at all. */
  creates: boolean;
  /** Opens the title field of a new record on a day or at a moment. */
  startDraft: (at: string) => void;
  /** Moves an entry with Alt and an arrow key. */
  moveByKey: (entry: CalendarEntry, key: string, room: DatabaseCalendarRoom) => void;
  /** The record whose date sheet is open from its menu („Verschieben auf …“). */
  dating: string | null;
  setDating: (id: string | null) => void;
  /** The record a hand carries, and where it would land. */
  carried: string | null;
  landing: CalendarLanding | null;
  /** The empty place whose menu is open (`calendar-menu.tsx`): it stays marked until it closes. */
  asked: CalendarLanding | null;
  /** Whether a touch that begins on an entry is the carry's long press. */
  takesTouch: (event: TouchEvent) => boolean;
  /**
   * The days drawn out of sight, beyond the edges of a month's weeks or a grid's days, for a
   * scroll to bring in: looked at only. Their entries carry no hooks for the keys, the carry or
   * a test to find them by.
   */
  still: boolean;
  /** How far the hours are scrolled, shared by every period so each opens where the last stood. */
  hoursScrollRef: { current: number | null };
};

export const CalendarScopeContext = createContext<CalendarScope | null>(null);

export function useCalendarScope(): CalendarScope {
  const scope = useContext(CalendarScopeContext);
  if (!scope) throw new Error("A calendar's part must be used inside a <DatabaseViewCalendar>.");
  return scope;
}
