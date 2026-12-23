"use client";

import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover/popover";
import { PlusGlyph } from "@/internal/glyphs";
import { plainPress } from "@/internal/link-click";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { CALENDAR_SECTION, useDatabaseView, useRecordWords } from "../database-view-context";
import { optionById, valuesOf } from "../model";
import { optionHue } from "../option-chip";
import { titleLangOf } from "../parts";
import { CalendarDraft, CalendarEntryItem, EntryFace, EntryMark } from "./calendar-entry";
import { marksOf } from "./calendar-marks";
import { type CalendarScope, CalendarScopeContext, useCalendarScope } from "./calendar-scope";
import { addDays, type CalendarEntry, daysBetween, isoWeek } from "./calendar-time";
import { dayNumber, fullDay, longDay, monthName, weekdayName } from "./calendar-words";
import { dayInSight, isCloseRow, rowsThatFit, useCalendarRun } from "./use-calendar-run";

const PART = "DatabaseViewCalendar";

/** An entry's row in a cell, and the space between two, in px: `h-6` and `gap-0.5`. */
const ROW = 24;
const GAP = 2;
/** The rows a cell shows before it is measured. */
const ROWS_UNMEASURED = 3;
const NO_ENTRIES: readonly CalendarEntry[] = [];
/**
 * How many weeks a month draws out of sight beyond each edge of its box: more than a month, so
 * back and on scroll through weeks that are there.
 */
const MONTH_BEYOND = 10;

/** How many rows of `ROW` fit into a box, measured as it changes its height. */
function useRowsThatFit(): { ref: RefObject<HTMLDivElement | null>; rows: number } {
  const ref = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(ROWS_UNMEASURED);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => {
      const height = box.clientHeight;
      if (height > 0) setRows(Math.max(1, Math.floor((height + GAP) / (ROW + GAP))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return { ref, rows };
}

/**
 * The entries a cell draws and how many it leaves to „+n weitere“: all where they fit, else one
 * row less, which the line takes. A draft takes a row as well.
 */
export function fitEntries<T>(
  entries: readonly T[],
  rows: number,
  drafting: boolean,
): { shown: readonly T[]; more: number } {
  const room = Math.max(1, rows - (drafting ? 1 : 0));
  if (entries.length <= room) return { shown: entries, more: 0 };
  const shown = entries.slice(0, Math.max(0, room - 1));
  return { shown, more: entries.length - shown.length };
}

/** The entries the weeks in sight (`monthRows`) draw as rows, by id: what the selection walks. */
export function monthKeys(
  weeks: readonly (readonly string[])[],
  byDay: ReadonlyMap<string, readonly CalendarEntry[]>,
  rows: number,
  picked: string | null,
): string[] {
  // Narrow: only the picked day's entries are rows, under the grid.
  if (picked !== null) return (byDay.get(picked) ?? []).map((entry) => entry.item.id);
  return weeks.flatMap((week) =>
    week.flatMap((day) =>
      fitEntries(byDay.get(day) ?? [], rows, false).shown.map((entry) => entry.item.id),
    ),
  );
}

/** The weeks a month has in sight: `weeks` rows of seven days from the Monday `first`. */
export function monthRows(first: string, weeks: number): string[][] {
  return Array.from({ length: Math.max(0, weeks) }, (_, row) =>
    Array.from({ length: 7 }, (_, day) => addDays(first, row * 7 + day)),
  );
}

export type CalendarMonthProps = {
  byDay: ReadonlyMap<string, readonly CalendarEntry[]>;
  /** A box too narrow for rows in its cells: they show marks, and the picked day's entries below. */
  narrow: boolean;
  /** The day a narrow month lists; the grid's own state is the page's to keep nowhere. */
  picked: string;
  onPick: (day: string) => void;
  /** How many rows a cell holds, told back to the calendar that keeps the selection's keys. */
  onRows: (rows: number) => void;
  rows: number;
  hint?: boolean;
  /**
   * What the weeks out of sight are drawn with: the calendar's scope, looked at only (`still`),
   * so their entries are not among those the keys, a press or the carry reach.
   */
  away: CalendarScope;
};

/**
 * A month as a run of weeks, Monday first, with the week's number before each row. The run has
 * no end: it scrolls week by week in a box of its own under the weekdays' names and comes to
 * rest on a row, so the box may show the end of one month and the start of the next
 * (`useCalendarScroll`). The calendar is named after the month that fills most of the box; the
 * days of the other months lie on the well and are quieter, and a month's first day is written
 * with its month („1. Jan.“). Weeks beyond the box's edges are drawn for the scroll to bring in,
 * and are inert until it has.
 *
 * A cell shows its day, as many entries as it has room for and how many more there are. Today
 * wears the ring. The arrow keys walk the days from a day's number, which opens the day; N
 * writes a new record on it. A press on a cell's free space writes one there too.
 */
export function CalendarMonth({
  byDay,
  narrow,
  picked,
  onPick,
  onRows,
  rows,
  hint,
  away,
}: CalendarMonthProps) {
  const scope = useCalendarScope();
  const { calendar, creates, takes, startDraft, landing } = scope;
  const { draft } = useDatabaseView(PART);
  const { tag, messages } = useLocale();
  const words = messages.databaseView.calendar;
  const { date, today, first, weeks } = calendar;
  const fit = useRowsThatFit();
  useLayoutEffect(() => {
    if (fit.rows !== rows) onRows(fit.rows);
  }, [fit.rows, rows, onRows]);

  const box = useRef<HTMLDivElement>(null);
  useCalendarRun({
    box,
    axis: "y",
    first,
    days: 7,
    beyond: MONTH_BEYOND,
    layout: narrow,
    // A row is the box's height divided by the rows it has in sight (`rowsThatFit`), so they
    // fill it exactly; the box tells the calendar how many those are.
    size: (node) => node.clientHeight / rowsThatFit(node.clientHeight, narrow),
    measure: (node, moving) => {
      const height = node.clientHeight;
      if (height <= 0) return;
      const count = rowsThatFit(height, narrow);
      node.style.setProperty("--month-row", `${height / count}px`);
      node.toggleAttribute("data-close", isCloseRow(height / count, narrow));
      // Said also where it is what the month shown has by itself: the next may have another number.
      if (!moving) calendar.setWeeks(count);
    },
    // The title follows once the weeks rest: drawing them anew on the way sets the box's place
    // by script, which breaks the browser's own glide to a row (seen as a stop between two
    // rows and a jump).
    // The day shown stays while it is in sight; else it is one of the month now named.
    tell: (top) => {
      // A box resized under the scroll may hold another number of rows by now.
      const count = box.current ? rowsThatFit(box.current.clientHeight, narrow) : weeks;
      const into = daysBetween(top, date);
      const day = into >= 0 && into < count * 7 ? date : dayInSight(top, count);
      if (count !== weeks) calendar.setWeeks(count);
      calendar.show(day, undefined, top);
    },
  });
  // The weeks drawn: those in sight, and some beyond each edge for the scroll to bring in.
  const drawn = Array.from({ length: weeks + 2 * MONTH_BEYOND }, (_, row) => {
    const monday = addDays(first, (row - MONTH_BEYOND) * 7);
    return {
      week: Array.from({ length: 7 }, (_, day) => addDays(monday, day)),
      out: row < MONTH_BEYOND || row >= MONTH_BEYOND + weeks,
    };
  });
  const last = addDays(first, weeks * 7 - 1);

  // The day whose number is the days' one Tab stop, and the one to focus once it is drawn.
  const grid = useRef<HTMLDivElement>(null);
  const refocus = useRef<string | null>(null);
  // The box scrolls to the day's row by itself.
  const focusDay = (day: string) =>
    grid.current
      ?.querySelector<HTMLElement>(`[data-calendar-day-key="${day}"]`)
      ?.focus({ preventScroll: true });
  useLayoutEffect(() => {
    const day = refocus.current;
    if (day === null) return;
    refocus.current = null;
    focusDay(day);
  });
  const walk = (event: KeyboardEvent<HTMLElement>, day: string) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const step = steps[event.key];
    if (step !== undefined) {
      event.preventDefault();
      event.stopPropagation();
      const next = addDays(day, step);
      // A day beyond the rows in sight brings its week in: the rows move on by one, and it can
      // take the focus once they are drawn.
      if (next < first || next > last) {
        refocus.current = next;
        calendar.show(next, undefined, addDays(first, next < first ? -7 : 7));
      } else {
        focusDay(next);
        calendar.show(next);
      }
      return;
    }
    if ((event.key === "n" || event.key === "N") && creates && takes(day)) {
      event.preventDefault();
      event.stopPropagation();
      startDraft(day);
    }
  };

  const draftAt = draft?.section === CALENDAR_SECTION ? (draft.at ?? null) : null;

  return (
    <div
      ref={grid}
      data-slot="database-view-calendar-month"
      className="flex min-h-0 flex-1 flex-col"
    >
      <div aria-hidden className="flex shrink-0 border-y border-hairline bg-ground">
        {!narrow && <span className="w-9 shrink-0" />}
        <div className="grid min-w-0 flex-1 grid-cols-7">
          {(drawn[0]?.week ?? []).map((day) => (
            <span
              key={day}
              className={cn(
                "truncate py-1.5 text-xs font-medium text-fg-muted",
                narrow ? "text-center" : "border-s border-transparent px-2.5",
              )}
            >
              {weekdayName(day, tag)}
            </span>
          ))}
        </div>
      </div>
      <div
        ref={box}
        data-slot="database-view-calendar-weeks"
        className={cn(
          // The browser scrolls it and rests on a row. `overscroll-none`: the run of weeks has
          // no end to pull against, and the page behind does not scroll in its place. No bar:
          // it would say how far down an endless run one is.
          "relative snap-y snap-mandatory [scrollbar-width:none] overflow-y-auto overscroll-none [overflow-anchor:none] [&::-webkit-scrollbar]:hidden",
          // Narrow, the picked day's list stands under the box, which is six rows high.
          narrow ? "@container h-[21rem] shrink-0" : "min-h-0 flex-1",
        )}
      >
        {drawn.map(({ week, out }, at) => {
          const number = isoWeek(week[0] ?? date);
          return (
            <div
              key={week[0]}
              inert={out}
              data-slot="database-view-calendar-week"
              // As tall as the box divided by its rows in sight, once it is measured.
              className={cn(
                "flex shrink-0 snap-start border-b border-hairline",
                narrow ? "h-(--month-row,3.5rem)" : "h-(--month-row,9rem)",
              )}
            >
              <CalendarScopeContext value={out ? away : scope}>
                {!narrow && (
                  <Line group={words.weekLong(number)} className="w-9 shrink-0">
                    <button
                      type="button"
                      // For the pointer: the span's switch and a day's number reach the week by keys.
                      tabIndex={-1}
                      aria-label={words.openWeek(number)}
                      onClick={() => calendar.show(week[0] ?? date, "week")}
                      // The press reaches down the row; the highlight stays a key around the number.
                      className="group/week flex flex-1 cursor-pointer justify-center rounded-sm pt-1.5 text-xs text-fg-muted tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent in-data-close:pt-1"
                    >
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-full px-1 group-hover/week:bg-hover group-hover/week:text-fg">
                        {number}
                      </span>
                    </button>
                  </Line>
                )}
                <div className="grid min-w-0 flex-1 grid-cols-7">
                  {week.map((day) => (
                    <MonthCell
                      key={day}
                      day={day}
                      entries={byDay.get(day) ?? NO_ENTRIES}
                      // Every other month stands on the well, by the month itself and not by
                      // which one the title names: a day keeps its ground however far the
                      // weeks are scrolled, so nothing changes colour under the eye.
                      outside={Number(day.slice(5, 7)) % 2 === 1}
                      isToday={day === today}
                      tabStop={day === date}
                      narrow={narrow}
                      picked={narrow && day === picked}
                      onPick={onPick}
                      rows={rows}
                      fitRef={at === 0 && day === week[0] ? fit.ref : undefined}
                      drafting={draftAt === day}
                      landing={!out && landing?.day === day}
                      hint={hint === true && day === today}
                      onWalk={walk}
                    />
                  ))}
                </div>
              </CalendarScopeContext>
            </div>
          );
        })}
      </div>
      {narrow && <PickedDay day={picked} entries={byDay.get(picked) ?? NO_ENTRIES} />}
    </div>
  );
}

/**
 * A day whose menu is open (`data-asked`) keeps the wash of a hover, over its own ground, so a
 * day on the well or a picked one shows it too. It is not the accent's: that is a day picked, or
 * where a carried entry would land. Forced colours drop a wash, so there it is a dashed line.
 */
export const askedDay = cn(
  "relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-hover",
  "forced-colors:not-data-picked:outline-2 forced-colors:not-data-picked:-outline-offset-3 forced-colors:not-data-picked:outline-[CanvasText] forced-colors:not-data-picked:outline-dashed",
);

type MonthCellProps = {
  day: string;
  entries: readonly CalendarEntry[];
  outside: boolean;
  isToday: boolean;
  tabStop: boolean;
  narrow: boolean;
  picked: boolean;
  onPick: (day: string) => void;
  rows: number;
  fitRef: RefObject<HTMLDivElement | null> | undefined;
  drafting: boolean;
  landing: boolean;
  hint: boolean;
  onWalk: (event: KeyboardEvent<HTMLElement>, day: string) => void;
};

/** One day of a month: its number, its entries, and room to write a new one. */
function MonthCell({
  day,
  entries,
  outside,
  isToday,
  tabStop,
  narrow,
  picked,
  onPick,
  rows,
  fitRef,
  drafting,
  landing,
  hint,
  onWalk,
}: MonthCellProps) {
  const { calendar, creates, takes, startDraft, asked } = useCalendarScope();
  const marked = asked?.day === day;
  const { newLabel } = useDatabaseView(PART);
  const { tag, messages } = useLocale();
  const words = messages.databaseView.calendar;
  const name = fullDay(day, tag);
  const adds = creates && takes(day);
  const { shown, more } = fitEntries(entries, rows, drafting);
  // A press on the cell's free space, not on what stands in it.
  const onFree = (event: MouseEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (narrow) onPick(day);
    else if (adds) startDraft(day);
  };
  return (
    <div
      role="rowgroup"
      aria-label={`${name}, ${words.entries(entries.length)}`}
      data-slot="database-view-calendar-day"
      data-calendar-day={day}
      data-outside={outside ? "" : undefined}
      data-today={isToday ? "" : undefined}
      data-landing={landing ? "" : undefined}
      data-asked={marked ? "" : undefined}
      data-picked={picked ? "" : undefined}
      onClick={onFree}
      className={cn(
        "group/day relative flex min-w-0 flex-col gap-1 border-s border-hairline p-1.5",
        // A close row gives up its air before it gives up a line.
        "in-data-close:gap-0.5 in-data-close:pt-1 in-data-close:pb-0.5",
        // Narrow, no week's number stands before the first day: no rule at the grid's edge.
        narrow && "items-center px-0.5 first:border-s-0",
        outside && "bg-well",
        // Where a carried entry would land: the tint and the accent's edge, inside the cell.
        "data-landing:bg-tint data-landing:inset-ring-2 data-landing:inset-ring-accent",
        marked && askedDay,
        narrow &&
          "data-picked:bg-tint forced-colors:data-picked:outline-2 forced-colors:data-picked:-outline-offset-2 forced-colors:data-picked:outline-[Highlight]",
      )}
    >
      <Line
        className="h-6 shrink-0"
        cell={cn("items-center", narrow ? "justify-center" : "justify-between")}
        onClick={onFree}
      >
        <span className="flex min-w-0 items-center">
          <button
            type="button"
            tabIndex={tabStop ? 0 : -1}
            data-calendar-day-key={day}
            aria-label={narrow ? name : words.openDay(name)}
            aria-current={isToday ? "date" : undefined}
            aria-pressed={narrow ? picked : undefined}
            onClick={() => (narrow ? onPick(day) : calendar.show(day, "day"))}
            onKeyDown={(event) => onWalk(event, day)}
            className={cn(
              "flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-full px-1.5 text-xs tabular-nums",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
              // On a narrow month the whole cell is the day's press: the key is not positioned,
              // so its `::after` fills the cell. No `touch-target` beside it, which draws the same
              // `::after` and would move it into the days before (#571).
              narrow ? "after:absolute after:inset-0" : "touch-target relative",
              // Today stands on a filled disc (Justin, 2026-12-21: easier to find than a ring).
              isToday
                ? "bg-accent font-semibold text-on-accent forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]"
                : "text-fg-body hover:bg-hover",
            )}
          >
            {dayNumber(day)}
          </button>
          {/* Where one month goes over into the next, its first day says which it is. Beside the
            number, not in it: the short month („Dez.“) is not part of the key's spoken name. */}
          {!narrow && day.endsWith("-01") && (
            <span aria-hidden className="truncate text-xs text-fg-muted">
              {monthName(day, tag)}
            </span>
          )}
        </span>
        {adds && !narrow && (
          <button
            type="button"
            // For the pointer: N on the day's number does the same.
            tabIndex={-1}
            aria-label={words.newOn(name, newLabel)}
            data-slot="database-view-calendar-add"
            onClick={() => startDraft(day)}
            className="touch-target relative flex size-6 cursor-pointer items-center justify-center rounded-sm text-fg-muted opacity-0 transition-opacity spring-snap group-hover/day:opacity-100 group-data-asked/day:opacity-100 hover:bg-hover hover:text-fg focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent pointer-coarse:opacity-100"
          >
            <PlusGlyph />
          </button>
        )}
      </Line>
      {narrow ? (
        <DayMarks entries={entries} />
      ) : (
        <div
          ref={fitRef}
          onClick={onFree}
          className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden"
        >
          {shown.map((entry) => (
            <CalendarEntryItem key={entry.item.id} entry={entry} room="month" />
          ))}
          {drafting && (
            <Line className="shrink-0">
              <CalendarDraft at={day} className="flex-1" />
            </Line>
          )}
          {more > 0 && (
            <Line className="shrink-0">
              <MoreOfDay day={day} entries={entries} more={more} />
            </Line>
          )}
          {hint && entries.length === 0 && !drafting && (
            <Line className="pointer-events-none">
              <span className="px-1.5 text-xs text-pretty text-fg-muted in-data-close:leading-3.5">
                {words.emptyHint}
              </span>
            </Line>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * A narrow day's entries under its number, each by the mark it has in the list under the grid, so
 * a state is told apart by its drawing and not by its hue alone. A full day shows two and „+n“
 * (`marksOf`). The columns of the smallest screens (under 48px) close the marks up.
 */
function DayMarks({ entries }: { entries: readonly CalendarEntry[] }) {
  const { mark } = useCalendarScope();
  const optionOf = ({ item }: CalendarEntry) =>
    mark ? optionById(mark, valuesOf(item.values[mark.id])[0]) : undefined;
  const { shown, more } = marksOf(entries, optionOf);
  return (
    <div
      aria-hidden
      data-slot="database-view-calendar-marks"
      className="pointer-events-none flex h-3 items-center justify-center gap-0.5 @max-[21rem]:gap-px"
    >
      {shown.map((entry) => {
        const option = optionOf(entry);
        return (
          <span key={entry.item.id} className={cn("flex", optionHue[option?.color ?? "default"])}>
            <EntryMark item={entry.item} option={option} small />
          </span>
        );
      })}
      {more > 0 && (
        <span className="text-xs leading-3 font-medium text-fg-muted">{`+${more}`}</span>
      )}
    </div>
  );
}

/**
 * A line of a day that is no record: its head, „+n weitere“, a title being written. The
 * calendar is a grid of rows for assistive tech, so what stands in it is a row with one cell;
 * with `group` it is a group of its own (a week's number, which belongs to no day).
 */
export function Line({
  group,
  head,
  className,
  cell,
  onClick,
  children,
}: {
  group?: string;
  /** The day this names, over its hours: where the day's menu is asked for. */
  head?: string;
  className?: string;
  cell?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  children: ReactNode;
}) {
  const row = (
    <div role="row" className={cn("flex min-w-0", group === undefined && className)}>
      <div role="gridcell" onClick={onClick} className={cn("flex min-w-0 flex-1", cell)}>
        {children}
      </div>
    </div>
  );
  if (group === undefined) return row;
  return (
    <div
      role="rowgroup"
      aria-label={group}
      data-calendar-head={head}
      className={cn("flex", className)}
    >
      {row}
    </div>
  );
}

const moreKey =
  "flex h-6 min-w-0 flex-1 cursor-pointer items-center rounded-sm px-1.5 text-left text-xs font-medium text-fg-muted hover:bg-hover hover:text-fg data-popup-open:bg-hover data-popup-open:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

/** An entry in the list behind „+n weitere“ that opens: a key, or a link where it has an address. */
const listedEntry =
  "flex h-7 min-w-0 flex-1 cursor-pointer items-center rounded-sm text-left text-fg [--entry-quiet:var(--lf-text-muted)] hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

/**
 * „+n weitere“ under a day's entries: the whole day in a popover, so the month stays where it
 * is. A press on one opens it; the day's name at the top opens the day.
 */
export function MoreOfDay({
  day,
  entries,
  more,
  card = false,
}: {
  day: string;
  entries: readonly CalendarEntry[];
  more: number;
  /** In a grid of hours: a card in a lane that says „+n“, in place of a line. */
  card?: boolean;
}) {
  const { calendar } = useCalendarScope();
  const { open } = useDatabaseView(PART);
  const { tag } = useLocale();
  const words = useRecordWords();
  const [shown, setShown] = useState(false);
  const name = fullDay(day, tag);
  return (
    <Popover open={shown} onOpenChange={setShown}>
      <PopoverTrigger
        data-slot="database-view-calendar-more"
        aria-label={words.calendar.moreOn(more, name)}
        className={
          card
            ? "flex min-w-0 flex-1 cursor-pointer items-center justify-center rounded-md bg-surface text-xs font-medium text-fg-muted tabular-nums inset-ring inset-ring-hairline hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent data-popup-open:bg-hover"
            : moreKey
        }
      >
        {card ? `+${more}` : words.calendar.more(more)}
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={name} className="w-72 gap-1 p-1.5">
        <button
          type="button"
          aria-label={words.calendar.openDay(name)}
          onClick={() => {
            setShown(false);
            calendar.show(day, "day");
          }}
          className="flex h-7 cursor-pointer items-center rounded-sm px-1.5 text-left text-sm font-semibold text-fg hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        >
          {longDay(day, tag)}
        </button>
        <ul className="flex max-h-72 flex-col gap-0.5 overflow-y-auto">
          {entries.map(({ item, time }) => {
            const face = (
              <EntryFace
                item={item}
                time={time}
                room="list"
                title={
                  <span lang={titleLangOf(item)} className={cn(!item.title && "opacity-70")}>
                    {item.title || words.untitled}
                  </span>
                }
              />
            );
            return (
              <li key={item.id} className="flex min-w-0">
                {item.href !== undefined ? (
                  <a
                    href={item.href}
                    onClick={(event) => {
                      if (!open || !plainPress(event)) return;
                      event.preventDefault();
                      setShown(false);
                      open(item.id);
                    }}
                    className={listedEntry}
                  >
                    <MarkHue item={item}>{face}</MarkHue>
                  </a>
                ) : open ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShown(false);
                      open(item.id);
                    }}
                    className={listedEntry}
                  >
                    <MarkHue item={item}>{face}</MarkHue>
                  </button>
                ) : (
                  <span className="flex h-7 min-w-0 flex-1 items-center text-fg [--entry-quiet:var(--lf-text-muted)]">
                    <MarkHue item={item}>{face}</MarkHue>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/** Sets an entry's hue for the mark inside a face that is no entry of the grid. */
function MarkHue({ item, children }: { item: CalendarEntry["item"]; children: ReactNode }) {
  const { mark } = useCalendarScope();
  const option = mark ? optionById(mark, valuesOf(item.values[mark.id])[0]) : undefined;
  return (
    <span className={cn("flex min-w-0 flex-1 items-center", optionHue[option?.color ?? "default"])}>
      {children}
    </span>
  );
}

/**
 * Under a narrow month: the picked day in full and its entries as rows, each with its keys. An
 * empty day says so and offers the key that writes on it.
 */
function PickedDay({ day, entries }: { day: string; entries: readonly CalendarEntry[] }) {
  const { creates, takes, startDraft } = useCalendarScope();
  const { draft, newLabel } = useDatabaseView(PART);
  const { tag, messages } = useLocale();
  const words = messages.databaseView;
  const name = fullDay(day, tag);
  const drafting = draft?.section === CALENDAR_SECTION && draft.at === day;
  return (
    <div
      role="rowgroup"
      aria-label={name}
      data-slot="database-view-calendar-picked"
      data-calendar-list={day}
      className="flex flex-col gap-1 px-1 pt-3"
    >
      <Line className="h-8" cell="items-center justify-between gap-2 px-1.5">
        <span className="min-w-0 truncate text-sm font-semibold text-fg">{longDay(day, tag)}</span>
        {creates && takes(day) && (
          <button
            type="button"
            aria-label={words.calendar.newOn(name, newLabel)}
            onClick={() => startDraft(day)}
            className="touch-target relative flex size-7 cursor-pointer items-center justify-center rounded-sm text-fg-muted hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
          >
            <PlusGlyph />
          </button>
        )}
      </Line>
      {entries.map((entry) => (
        <CalendarEntryItem key={entry.item.id} entry={entry} room="list" className="h-9" />
      ))}
      {drafting && (
        <Line>
          <CalendarDraft at={day} className="h-9 flex-1" />
        </Line>
      )}
      {entries.length === 0 && !drafting && (
        <Line>
          <span className="px-1.5 py-1 text-sm text-fg-muted first-letter:uppercase">
            {words.calendar.entries(0)}
          </span>
        </Line>
      )}
    </div>
  );
}
