"use client";

import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { itemAcross } from "@/components/selection/use-selection";
import { PlusGlyph } from "@/internal/glyphs";
import { toIsoDate } from "@/internal/iso-date";
import { cn } from "@/lib/cn";
import { useNow } from "@/lib/use-now";
import { useLocale } from "@/locale/locale";

import { CALENDAR_SECTION, useDatabaseView } from "../database-view-context";
import { CalendarDraft, CalendarEntryItem } from "./calendar-entry";
import { askedDay, Line, MoreOfDay } from "./calendar-month";
import { holdsTime, startAt, startOn } from "./calendar-rules";
import { type CalendarScope, CalendarScopeContext, useCalendarScope } from "./calendar-scope";
import {
  CARD_SLOTS,
  drawnRow,
  firstHourOf,
  type Laid,
  layoutDay,
  MAX_LANES,
  rowAtOffset,
  rowOfTime,
  SLOTS_PER_DAY,
  timeOfRow,
} from "./calendar-slots";
import {
  addDays,
  type CalendarEntry,
  daysBetween,
  minutesOf,
  momentOf,
  weekFrom,
  weekOf,
} from "./calendar-time";
import { clockTime, dayNumber, fullDay, hourLabel, weekdayName } from "./calendar-words";
import { useCalendarRun } from "./use-calendar-run";

const PART = "DatabaseViewCalendar";

/** A quarter hour's height in px: an hour is 64px, a day 1536px. */
export const SLOT_PX = 16;
const DAY_PX = SLOTS_PER_DAY * SLOT_PX;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

/** The cut of a grid's cards by how many days stand side by side. */
export function gridRoom(columns: number, narrow: boolean): { span: number; maxLanes: number } {
  if (columns > 1) return { span: CARD_SLOTS.week, maxLanes: MAX_LANES.week };
  return { span: CARD_SLOTS.day, maxLanes: narrow ? MAX_LANES.week : MAX_LANES.day };
}

/**
 * How many days a grid draws out of sight beyond each edge of a week, and of one day: what a
 * swipe scrolls into sight before it rests, and for a week the seven that back and on scroll
 * by. A long swipe that nears their end has the run drawn anew under it.
 */
const BUFFER = { week: 10, day: 3 } as const;

/**
 * The days a grid of hours has in sight: a week's seven from the day it starts on (`first`, a
 * Monday unless two fingers moved it), or one where the box is narrow or a day is asked.
 */
export function gridDays(
  span: "week" | "day",
  date: string,
  narrow: boolean,
  first?: string | null,
): string[] {
  if (span !== "week" || narrow) return [date];
  const from = weekFrom(date, first);
  return Array.from({ length: 7 }, (_, index) => addDays(from, index));
}

const NO_ENTRIES: readonly CalendarEntry[] = [];

const timed = (entry: CalendarEntry): entry is CalendarEntry & { time: string } =>
  entry.time !== null;

/** A day's entries at their hours, laid out in lanes. */
function layoutOf(
  entries: readonly CalendarEntry[],
  room: { span: number; maxLanes: number },
  keeps: CalendarScope["keeps"],
) {
  return layoutDay(entries.filter(timed), (entry) => entry.time, room, keeps);
}

/** The entries of a grid's days in sight, by id: what its selection walks. */
export function gridKeys(
  days: readonly string[],
  byDay: ReadonlyMap<string, readonly CalendarEntry[]>,
  narrow: boolean,
  keeps: CalendarScope["keeps"],
): string[] {
  const room = gridRoom(days.length, narrow);
  return days.flatMap((day) => {
    const entries = byDay.get(day) ?? [];
    return [
      ...entries.filter((entry) => !timed(entry)).map((entry) => entry.item.id),
      ...layoutOf(entries, room, keeps).flatMap((one) =>
        one.kind === "item" ? [one.item.item.id] : [],
      ),
    ];
  });
}

/**
 * Up and down in a grid of hours stay in the entry's day: the days beside it have hours of their
 * own. In the hours the nearest card counts, also among cards side by side. The strip of entries
 * without a time comes before them, whatever the hours are scrolled to: a card scrolled away
 * lies higher on the screen than the strip.
 */
export function gridAcross(
  byDay: ReadonlyMap<string, readonly CalendarEntry[]>,
): typeof itemAcross {
  return (boxes, from, direction) => {
    const day = [...byDay.values()].find((entries) => entries.some(({ item }) => item.id === from));
    const strip = new Set(day?.filter((entry) => !timed(entry)).map(({ item }) => item.id));
    const hours = new Set(day?.filter(timed).map(({ item }) => item.id));
    const inStrip = boxes.filter((box) => strip.has(box.id));
    const inHours = boxes.filter((box) => hours.has(box.id));
    if (strip.has(from)) {
      const next = itemAcross(inStrip, from, direction);
      return next ?? (direction === "down" ? (inHours[0]?.id ?? null) : null);
    }
    const next = itemAcross(inHours, from, direction);
    return next ?? (direction === "up" ? (inStrip.at(-1)?.id ?? null) : null);
  };
}

/** The time it is on the records' clock: the page's, else the reader's, read every minute. */
function useClock(): { day: string; minutes: number } | null {
  const { calendar } = useDatabaseView(PART);
  const ms = useNow(60_000);
  return useMemo(() => {
    const given = momentOf(calendar.now);
    if (given) return { day: given.day, minutes: given.time ? minutesOf(given.time) : 0 };
    if (ms === undefined) return null;
    const at = new Date(ms);
    return { day: toIsoDate(at), minutes: at.getHours() * 60 + at.getMinutes() };
  }, [calendar.now, ms]);
}

export type CalendarTimeGridProps = {
  span: "week" | "day";
  byDay: ReadonlyMap<string, readonly CalendarEntry[]>;
  narrow: boolean;
  /**
   * What the days out of sight are drawn with: the calendar's scope, looked at only (`still`),
   * so their entries are not among those the keys, a press or the carry reach.
   */
  away: CalendarScope;
};

/**
 * A week or a day as columns of hours: a quarter hour is a row, an hour a hairline with its time
 * in the gutter. Entries stand at their time as cards, side by side where they overlap; those
 * with a day and no time stand in a strip above the hours. Today carries the line of now, and
 * the time gone by is a little quieter. Over a free quarter hour the pointer shows its time, and
 * a press there writes a new record at it. The grid scrolls in its own box and opens at seven,
 * or an hour before now. In a narrow box a week shows one day, under a strip of its seven.
 *
 * Its days are a run that goes on beyond both edges (`BUFFER`) in one box that scrolls both
 * ways: down through the hours, and sideways through the days, where the browser brings a swipe
 * to rest on a day's edge (`useCalendarRun`), so a week moves by a day or two as well as by
 * seven and need not start on a Monday. The days' heads and the days alone stay at the box's
 * top, the gutter of hours at its start. The days out of sight are inert.
 */
export function CalendarTimeGrid({ span, byDay, narrow, away }: CalendarTimeGridProps) {
  const scope = useCalendarScope();
  const { calendar, still, hoursScrollRef } = scope;
  const { tag, messages } = useLocale();
  const words = messages.databaseView.calendar;
  const { date, today } = calendar;
  const days = gridDays(span, date, narrow, calendar.first);
  const columns = days.length;
  const room = gridRoom(columns, narrow);
  const clock = useClock();

  // The days drawn: those in sight, and some beyond each edge for the scroll to bring in.
  const origin = days[0] ?? date;
  const buffer = columns > 1 ? BUFFER.week : BUFFER.day;
  const drawn = Array.from({ length: columns + 2 * buffer }, (_, index) => ({
    day: addDays(origin, index - buffer),
    out: index < buffer || index >= buffer + columns,
  }));
  const scroller = useRef<HTMLDivElement>(null);
  useCalendarRun({
    box: scroller,
    axis: "x",
    first: origin,
    days: 1,
    beyond: buffer,
    layout: columns,
    // A day's width as it is drawn: the box's, less the gutter, divided by the days in sight.
    size: (box) =>
      box.querySelector<HTMLElement>("[data-calendar-column]")?.getBoundingClientRect().width ?? 0,
    // A week's seven days move on; one day alone is another day, in the week it is in.
    tell: (first) => {
      const by = daysBetween(origin, first);
      if (columns > 1) calendar.shift(by);
      else calendar.show(addDays(date, by));
    },
  });
  // A day is the box's width, less the gutter, divided by the days in sight.
  const dayWidth: CSSProperties = { width: `calc((100cqw - ${GUTTER}) / ${columns})` };
  const each = (render: (day: string) => ReactNode, level = false) =>
    drawn.map(({ day, out }) => (
      <RunDay
        key={day}
        out={out}
        level={level}
        stop={columns === 1}
        style={dayWidth}
        scope={out ? away : scope}
      >
        {render(day)}
      </RunDay>
    ));

  // It opens at seven, or an hour before now where today is in sight later.
  const todayShown = days.includes(today);
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const hour = firstHourOf(todayShown && clock?.day === today, clock?.minutes ?? null);
    // Where the last period stood, so a turn keeps the hour in sight; else the day's start.
    box.scrollTop = hoursScrollRef.current ?? hour * 4 * SLOT_PX - 8;
    if (!still) hoursScrollRef.current = box.scrollTop;
    // Once per page: the clock moving on does not scroll the grid under a reader.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The heads and the strip lie over the top of the hours, so a card that takes the focus is
  // scrolled out from under them. How high they are goes by the fullest strip.
  const head = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = scroller.current;
    const top = head.current;
    if (!box || !top) return;
    const measure = () => {
      box.style.scrollPaddingTop = `${top.offsetHeight}px`;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(top);
    return () => observer.disconnect();
  }, []);

  return (
    <div data-slot="database-view-calendar-grid" className="flex min-h-0 flex-1 flex-col">
      {span === "week" && narrow && <WeekStrip />}
      <div
        ref={scroller}
        onScroll={(event) => {
          if (!still) hoursScrollRef.current = event.currentTarget.scrollTop;
        }}
        data-slot={still ? undefined : "database-view-calendar-hours"}
        // One box for both ways: the hours scroll down, the days sideways, where the browser
        // rests on a day's edge (the gutter's width is kept free before it). `overscroll-none`:
        // at midnight the hours stop and do not stretch away from the line under the days'
        // heads, and a swipe through the days is not the browser's way back. No bars: the run
        // of days has no end to measure.
        style={{ scrollPaddingInlineStart: GUTTER }}
        className="@container relative min-h-0 flex-1 snap-x snap-mandatory [scrollbar-width:none] overflow-auto overscroll-none border-y border-hairline [overflow-anchor:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex w-max min-w-full flex-col">
          {/* The days' heads and the days alone stay at the top while the hours scroll. */}
          <div
            ref={head}
            className="sticky top-0 z-4 flex flex-col border-b border-hairline bg-ground"
          >
            {/* A day alone is named by the title over the calendar, or by the strip of its week. */}
            {columns > 1 && (
              <div className="flex border-b border-hairline">
                <span aria-hidden className={cn(gutter, "z-1")} />
                {each((day) => (
                  <DayHead day={day} />
                ))}
              </div>
            )}
            <div className="flex">
              <span
                aria-hidden
                className={cn(
                  gutter,
                  // No padding of its own: its width is the room before the first day, to the pixel.
                  "z-1 flex items-start justify-end text-[0.6875rem] leading-4 text-fg-muted",
                )}
              >
                <span className="pe-2 pt-2">{words.allDay}</span>
              </span>
              {each(
                (day) => (
                  <AllDay
                    day={day}
                    entries={(byDay.get(day) ?? NO_ENTRIES).filter((e) => !timed(e))}
                    stop={columns === 1 && !byDay.get(day)?.length}
                  />
                ),
                true,
              )}
            </div>
          </div>
          <div className="relative flex" style={{ height: DAY_PX }}>
            <div aria-hidden className={cn(gutter, "z-3")}>
              {HOURS.slice(1).map((hour) => (
                <span
                  key={hour}
                  style={{ top: hour * 4 * SLOT_PX }}
                  className="absolute end-2 -translate-y-1/2 text-[0.6875rem] leading-4 text-fg-muted tabular-nums"
                >
                  {hourLabel(hour, tag)}
                </span>
              ))}
            </div>
            <div aria-hidden className="pointer-events-none absolute inset-y-0 start-14 end-0">
              {HOURS.slice(1).map((hour) => (
                <span
                  key={hour}
                  style={{ top: hour * 4 * SLOT_PX }}
                  className="absolute inset-x-0 border-t border-hairline"
                />
              ))}
            </div>
            {each((day) => (
              <DayColumn
                day={day}
                entries={byDay.get(day) ?? NO_ENTRIES}
                room={room}
                roomy={columns === 1}
                now={clock && clock.day === day ? clock.minutes : null}
                past={clock !== null && day < clock.day}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The gutter's width: the hours' labels, and the room kept free before the first day. */
const GUTTER = "3.5rem";

/**
 * The gutter of hours, and its corners beside the days' heads: it stays at the box's start
 * while the days scroll by under it. It is a pixel wider than the room before the first day
 * and carries the line there, so that line stands; the first day's own lies under it.
 */
const gutter = "sticky start-0 -me-px box-content w-14 shrink-0 border-e border-hairline bg-ground";

/**
 * A day's place in the run of days, as wide as the box's days in sight share: where the scroll
 * rests. One out of sight is inert (no key, press or assistive tech reaches it) and drawn with
 * the scope that is only looked at, until a scroll has brought it in and come to rest.
 */
function RunDay({
  out,
  level,
  stop,
  style,
  scope,
  children,
}: {
  out: boolean;
  /**
   * In a row that is as tall as its days in sight need: a day out of sight adds no height (the
   * days alone, which would else be as tall as the fullest day beyond the edge).
   */
  level: boolean;
  /** One day in sight: a swipe goes one day on and no further. */
  stop: boolean;
  style: CSSProperties;
  scope: CalendarScope;
  children: ReactNode;
}) {
  return (
    <div
      inert={out}
      style={style}
      className={cn(
        "flex min-w-0 shrink-0 snap-start",
        stop && "snap-always",
        // Laid out as if it held nothing, and cut at the row's height.
        level && out && "overflow-y-clip contain-size",
      )}
    >
      <CalendarScopeContext value={scope}>{children}</CalendarScopeContext>
    </div>
  );
}

/**
 * A day's name over its column: the weekday and its number, today's on its disc, and as on a
 * month's day the key that writes a new record on it, or N on the number. It goes into the strip
 * of days alone, or, where every date has its time, to the first one free to choose (`startOn`).
 */
function DayHead({ day }: { day: string }) {
  const { calendar, creates, takes, startDraft } = useCalendarScope();
  const { newLabel } = useDatabaseView(PART);
  const { tag, messages } = useLocale();
  const words = messages.databaseView.calendar;
  const isToday = day === calendar.today;
  const name = fullDay(day, tag);
  // Kept: a day that takes no time is asked for each of its quarter hours, and the head is drawn
  // anew with every entry chosen or carried.
  const { property } = calendar;
  const start = useMemo(
    () => (creates ? startOn(property, day, takes) : null),
    [creates, property, day, takes],
  );
  return (
    <Line
      group={name}
      head={day}
      // Its row as wide as the column: the wash and the press reach across the head.
      className="min-w-0 flex-1 border-s border-hairline *:flex-1"
      cell="group/head relative items-center gap-1 px-2 py-1.5 hover:bg-hover"
    >
      {/* The key's own words are the day's number, which its name holds; the weekday beside it
          is for the eye, and the key's press reaches over the whole head. */}
      <span aria-hidden className="text-xs font-medium text-fg-muted">
        {weekdayName(day, tag)}
      </span>
      <button
        type="button"
        data-calendar-day-key={day}
        aria-label={words.openDay(name)}
        aria-current={isToday ? "date" : undefined}
        onClick={() => calendar.show(day, "day")}
        onKeyDown={(event) => {
          if (event.key.toLowerCase() !== "n" || start === null) return;
          if (event.altKey || event.metaKey || event.ctrlKey) return;
          event.preventDefault();
          event.stopPropagation();
          startDraft(start);
        }}
        className={cn(
          "flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-full px-1.5 text-xs tabular-nums",
          "after:absolute after:inset-0",
          "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
          isToday
            ? "bg-accent font-semibold text-on-accent forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]"
            : "text-fg-body",
        )}
      >
        {dayNumber(day)}
      </button>
      {start !== null && (
        <button
          type="button"
          // For the pointer: N on the day's number does the same.
          tabIndex={-1}
          aria-label={words.newOn(name, newLabel)}
          data-slot="database-view-calendar-add"
          onClick={() => startDraft(start)}
          // Over the day's press, which reaches across the head. A column under 5.75rem has no
          // room for it beside the day.
          className="touch-target relative z-1 ms-auto -me-1 flex size-6 cursor-pointer items-center justify-center rounded-sm text-fg-muted opacity-0 transition-opacity spring-snap group-hover/head:opacity-100 hover:bg-hover hover:text-fg focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent @max-[44rem]:hidden pointer-coarse:opacity-100"
        >
          <PlusGlyph />
        </button>
      )}
    </Line>
  );
}

/** The seven days of the week over a narrow grid, which shows one of them. */
function WeekStrip() {
  const { calendar, asked } = useCalendarScope();
  const { tag } = useLocale();
  return (
    <div role="rowgroup" className="flex pb-2">
      <div role="row" className="flex min-w-0 flex-1">
        {weekOf(calendar.date).map((day) => {
          const shown = day === calendar.date;
          const isToday = day === calendar.today;
          // The day shown is marked below, where its record would stand.
          const marked = !shown && asked?.day === day;
          return (
            <div
              key={day}
              role="gridcell"
              data-calendar-head={day}
              data-asked={marked ? "" : undefined}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-md py-1.5",
                shown ? "bg-tint" : "hover:bg-hover",
                marked && askedDay,
              )}
            >
              <span aria-hidden className="text-xs font-medium text-fg-muted">
                {weekdayName(day, tag)}
              </span>
              <button
                type="button"
                data-calendar-day-key={day}
                aria-label={fullDay(day, tag)}
                aria-pressed={shown}
                onClick={() => calendar.show(day)}
                className={cn(
                  "flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-full px-1.5 text-xs tabular-nums",
                  "after:absolute after:inset-0",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                  isToday
                    ? "font-semibold text-accent inset-ring-[1.5px] inset-ring-accent"
                    : "text-fg-body",
                )}
              >
                {dayNumber(day)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** A day's entries that have no time, in the strip over the hours. */
function AllDay({
  day,
  entries,
  stop,
}: {
  day: string;
  entries: readonly CalendarEntry[];
  /**
   * A day alone without any entry: nothing else in the box of hours takes the focus, and without
   * it no key scrolls them. The strip does, which stays in sight and names the day.
   */
  stop: boolean;
}) {
  const { calendar, creates, takes, startDraft, landing, asked } = useCalendarScope();
  const { draft } = useDatabaseView(PART);
  const { tag, messages } = useLocale();
  const words = messages.databaseView.calendar;
  const start = creates ? startAt(calendar.property, { day, row: null, strip: true }, takes) : null;
  const marked = asked?.day === day && asked.row === null;
  const drafting = draft?.section === CALENDAR_SECTION && draft.at === day;
  return (
    <div
      role="rowgroup"
      aria-label={`${fullDay(day, tag)}, ${words.allDay}, ${words.entries(entries.length)}`}
      data-calendar-day={day}
      data-calendar-strip=""
      tabIndex={stop ? 0 : undefined}
      data-landing={landing?.day === day && landing.row === null ? "" : undefined}
      data-asked={marked ? "" : undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget && start !== null) startDraft(start);
      }}
      className={cn(
        "flex min-h-9 min-w-0 flex-1 flex-col gap-0.5 border-s border-hairline p-1.5",
        "data-landing:bg-tint data-landing:inset-ring-2 data-landing:inset-ring-accent",
        marked && askedDay,
        // Clear of the gutter, which lies over the strip's first pixel.
        "focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent",
      )}
    >
      {entries.map((entry) => (
        <CalendarEntryItem key={entry.item.id} entry={entry} room="allDay" />
      ))}
      {drafting && (
        <Line>
          <CalendarDraft at={day} className="flex-1" />
        </Line>
      )}
    </div>
  );
}

/** A box at a row of a day's column, in its lane. */
function Placed({
  row,
  span,
  lane = 0,
  lanes = 1,
  className,
  children,
}: {
  row: number;
  span: number;
  lane?: number;
  lanes?: number;
  className?: string;
  children: ReactNode;
}) {
  const style: CSSProperties = {
    top: row * SLOT_PX,
    height: span * SLOT_PX,
    insetInlineStart: `${(lane / lanes) * 100}%`,
    width: `${100 / lanes}%`,
  };
  return (
    <div style={style} className={cn("absolute flex min-w-0 pe-1 pb-px", className)}>
      {children}
    </div>
  );
}

type DayColumnProps = {
  day: string;
  entries: readonly CalendarEntry[];
  room: { span: number; maxLanes: number };
  /** A day's one column: taller cards with room for two lines. */
  roomy: boolean;
  /** Now's minute of the day where this day is today, else `null`. */
  now: number | null;
  /** A day gone by. */
  past: boolean;
};

/** One day's hours: its cards, the ghost of a new one, and on today the line of now. */
function DayColumn({ day, entries, room, roomy, now, past }: DayColumnProps) {
  const { calendar, keeps, creates, takes, startDraft, landing, carried, asked } =
    useCalendarScope();
  const { draft } = useDatabaseView(PART);
  const { tag, messages } = useLocale();
  const words = messages.databaseView.calendar;
  const laid = useMemo(() => layoutOf(entries, room, keeps), [entries, room, keeps]);
  // A property without times takes a new record on the day alone.
  const clocked = holdsTime(calendar.property);
  const startIn = (row: number) => startAt(calendar.property, { day, row, strip: false }, takes);

  const [ghost, setGhost] = useState<number | null>(null);
  const free = (event: MouseEvent<HTMLElement>) => event.target === event.currentTarget;
  const rowOf = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return rowAtOffset(event.clientY - box.top, box.height);
  };
  const handlers = creates
    ? {
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
          const next = event.pointerType !== "touch" && free(event) ? rowOf(event) : null;
          setGhost(next !== null && startIn(next) !== null ? next : null);
        },
        onPointerLeave: () => setGhost(null),
        onClick: (event: MouseEvent<HTMLElement>) => {
          if (!free(event)) return;
          const start = startIn(rowOf(event));
          if (start !== null) startDraft(start);
        },
      }
    : {};

  const drafted =
    draft?.section === CALENDAR_SECTION && draft.at?.startsWith(`${day}T`) ? draft.at : null;
  const draftTime = drafted ? momentOf(drafted)?.time : null;
  const landingRow = landing?.day === day ? landing.row : null;
  const askedRow = asked?.day === day ? asked.row : null;
  // While an entry is carried only its landing is marked, not the quarter hour under the pointer;
  // and while a menu is open its place, wherever the pointer has gone.
  const marked = landingRow ?? askedRow ?? (drafted || carried !== null ? null : ghost);
  const count = entries.filter(timed).length;

  return (
    <div
      role="rowgroup"
      aria-label={`${fullDay(day, tag)}, ${words.entries(count)}`}
      data-slot="database-view-calendar-column"
      data-calendar-column={day}
      {...handlers}
      className="relative min-w-0 flex-1 border-s border-hairline"
    >
      {/* Time gone by: a whole day, or today down to now. */}
      {(past || now !== null) && (
        <span
          aria-hidden
          style={past ? undefined : { height: ((now ?? 0) / (24 * 60)) * DAY_PX }}
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 bg-well/60",
            past && "bottom-0",
          )}
        />
      )}
      {marked !== null && (
        <Placed
          row={drawnRow(marked, room.span)}
          span={room.span}
          className="pointer-events-none z-1"
        >
          <span
            aria-hidden
            data-slot="database-view-calendar-ghost"
            data-asked={askedRow !== null ? "" : undefined}
            className={cn(
              "flex min-w-0 flex-1 items-start gap-1 rounded-md border border-dashed px-2 py-1 text-xs leading-4 tabular-nums",
              landingRow !== null
                ? "border-accent bg-tint text-accent"
                : "border-line text-fg-muted data-asked:bg-hover forced-colors:data-asked:border-2",
            )}
          >
            {landingRow === null && <PlusGlyph className="mt-0.5 size-3" />}
            {clocked ? clockTime(timeOfRow(marked), tag) : null}
          </span>
        </Placed>
      )}
      {laid.map((one) => (
        <LaidEntry
          // A „+n“ keeps its element while its row changes: its list may be open.
          key={one.kind === "item" ? one.item.item.id : `more ${one.id}`}
          one={one}
          day={day}
          roomy={roomy}
        />
      ))}
      {drafted && draftTime && (
        <Placed row={drawnRow(rowOfTime(draftTime), room.span)} span={room.span} className="z-2">
          <Line className="flex-1" cell="items-stretch">
            <CalendarDraft at={drafted} className="h-full flex-1 items-start rounded-md py-1" />
          </Line>
        </Placed>
      )}
      {now !== null && (
        <span
          aria-hidden
          data-slot="database-view-calendar-now"
          style={{ top: (now / (24 * 60)) * DAY_PX }}
          className="pointer-events-none absolute inset-x-0 z-1 border-t-2 border-accent forced-colors:border-[Highlight]"
        >
          <span className="absolute -start-1 -top-[5px] size-2 rounded-full bg-accent forced-colors:bg-[Highlight]" />
        </span>
      )}
    </div>
  );
}

/** A card at its time, or the „+n“ that stands for the entries the lanes have no room for. */
function LaidEntry({
  one,
  day,
  roomy,
}: {
  one: Laid<CalendarEntry & { time: string }>;
  day: string;
  roomy: boolean;
}) {
  const { row, span, lane, lanes } = one;
  if (one.kind === "item") {
    return (
      <Placed row={row} span={span} lane={lane} lanes={lanes}>
        <CalendarEntryItem entry={one.item} room={roomy ? "day" : "week"} className="flex-1" />
      </Placed>
    );
  }
  return (
    <Placed row={row} span={span} lane={lane} lanes={lanes}>
      <Line className="flex-1" cell="items-stretch">
        <MoreOfDay day={day} entries={one.items} more={one.items.length} card />
      </Line>
    </Placed>
  );
}
