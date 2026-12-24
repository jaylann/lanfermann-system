"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { itemBeside, type Selection } from "@/components/selection/use-selection";
import { Skeleton, SkeletonGroup } from "@/components/skeleton/skeleton";
import { useLive } from "@/internal/presence";
import { cn } from "@/lib/cn";
import { isTypingTarget } from "@/lib/shortcut";
import { useLocale } from "@/locale/locale";

import { may, mayCreate } from "./abilities";
import { entryCut, EntryFace } from "./calendar/calendar-entry";
import { useCalendarMenu } from "./calendar/calendar-menu";
import { CalendarMonth, monthKeys, monthRows } from "./calendar/calendar-month";
import { hasTimeAsked, valueAtRow } from "./calendar/calendar-rules";
import {
  type CalendarLanding,
  type CalendarScope,
  CalendarScopeContext,
  type DatabaseCalendarEntryContext,
  type DatabaseCalendarMarkContext,
  type DatabaseCalendarRoom,
  useCalendarScope,
} from "./calendar/calendar-scope";
import { SLOT_MINUTES } from "./calendar/calendar-slots";
import {
  addDays,
  type CalendarEntry,
  daysBetween,
  inSight,
  minutesOf,
  momentOf,
  onDay,
  timeOfMinutes,
  valueOf,
} from "./calendar/calendar-time";
import { CalendarTimeGrid, gridAcross, gridDays, gridKeys } from "./calendar/calendar-time-grid";
import { clockTime, fullDay } from "./calendar/calendar-words";
import { useCalendar, useCalendarEntries } from "./calendar/use-calendar";
import { useCalendarDrag } from "./calendar/use-calendar-drag";
import { type DatabaseCalendarShortcuts, useCalendarKeys } from "./calendar/use-calendar-keys";
import { cardAcross } from "./database-view-board";
import { CALENDAR_SECTION, useDatabaseView, useRecordWords } from "./database-view-context";
import { optionById, shownProperties, valuesOf } from "./model";
import type { DatabaseNewStart } from "./new-record";
import { optionHue } from "./option-chip";
import { titleLangOf, useViewSelection } from "./parts";
import type { DatabaseChoiceProperty, DatabaseItem } from "./types";

const PART = "DatabaseViewCalendar";

/** Below this width, in px, a month's cells have no room for rows and a week none for seven days. */
const NARROW = 560;

export type DatabaseViewCalendarProps = {
  /** Classes for the calendar's box: a height (`h-[70vh]`) lets a month fill it. */
  className?: string;
  /**
   * The page's own face of an entry, in place of the view's (a mark, the time, the title): a
   * post's chip with its channel. It is told the room it stands in, which decides its cut: one
   * line 24px high in a `month`'s cell, in the `allDay` strip and in a `list`, a card as high as
   * its box in a `week`'s or a `day`'s column. The view draws the entry's box, its highlight,
   * its focus and its menu around it, and names the entry by the words the face holds, so let it
   * say the title. Where the record has an address (`href`) the face stands in its link: put no
   * link and no key into it.
   *
   * In the hours a card stands on the wash of its state. A face that means „nothing is here yet“
   * (a slot held for someone) leaves it out with `data-bare` on its element: the card has the
   * page's ground then, words in the page's colours, and the edge the face draws
   * (`border border-line rounded-md`, or none). Its focus ring, its highlight and its chosen look
   * stay the view's, so paint no ground of your own over them. In a line there is no wash, and
   * the attribute changes nothing.
   */
  renderEntry?: (item: DatabaseItem, context: DatabaseCalendarEntryContext) => ReactNode;
  /**
   * The page's own mark of an entry, in place of the view's (its option's symbol, the record's
   * `icon`, a ring or a dot): whose slot it is, a post's channel. It is all a phone's month shows
   * of an entry, under the day's number, where `renderEntry` has no room and is not asked, and it
   * stands before the words of the view's own face.
   *
   * Return one `Icon`, one picture (an `<img>` with an empty `alt`) or one small box: it is drawn
   * in a square of 14px, or of 12px under a day (`small`), which it cannot leave. An `Icon` takes
   * the hue of the entry's option unless it has a colour of its own; a letter needs one
   * (`text-fg`), since the hue is too light for text. Return `null` for a record that keeps the
   * view's mark, and `null` itself, since a component that draws nothing leaves the place empty.
   * Return `null` too where something went wrong: the view's red mark is what tells it on a full
   * day. A picture that may be missing brings its own stand-in; a link or a button does nothing.
   *
   * It is decoration to assistive tech, which hears how many entries a day has and reads their
   * words in the day's list: put no word in it that stands nowhere else. A day with more entries
   * than marks fit shows two and „+n“, chosen by the entries' options as ever, after those that
   * `keeps` and `markWarns` name. It is called with every draw: keep it quick, and use no hooks
   * in it.
   */
  renderMark?: (item: DatabaseItem, context: DatabaseCalendarMarkContext) => ReactNode;
  /**
   * Whether a record stays in sight where its day has more entries than fit: the one that is open
   * in a composer beside the calendar, so its writer sees where it lands. It has a line in a
   * month's cell, a lane in the hours and a mark on a phone's month, in its place by its time,
   * and „+n“ counts the others. The view does not mark it: how it looks is the page's to say
   * (`renderEntry`, `renderMark`). A filter or a search still leaves it out, and nothing is
   * scrolled to it (`calendarDate` shows its day).
   *
   * Name one, or the few that are being written: where there is no room for all, the first of the
   * day stay. It is called with every draw for each entry of the days drawn: keep it quick.
   */
  keeps?: (item: DatabaseItem) => boolean;
  /**
   * For a phone's month only: whether a record's mark warns (`renderMark`), as that of a slot
   * that nobody confirmed. The month keeps it in sight on a full day, in its place by its time.
   * Such a day shows two marks and „+n“, picked by the entries' options, which do not tell this
   * record from the others of its option.
   *
   * One that warns stands beside one that `keeps` names, or else beside a red one; a second one
   * that warns is chosen as any other is. Where „+n“ has two digits a single mark is left: the
   * kept one's, else that of one that warns, and a red one is counted.
   *
   * In a week, a card too narrow for its mark and its time drops the mark. One that warns stays,
   * and the time is not shown in its place.
   *
   * The view draws no warning of its own: that is `renderMark`'s. The day's list and what
   * assistive tech hears stay as they are, so let the record's words say what is wrong as well.
   * It is called with every draw: keep it quick.
   */
  markWarns?: (item: DatabaseItem) => boolean;
  /**
   * Whether a record may be made at, or moved to, a day (`"2026-12-21"`) or a moment
   * (`"2026-12-21T09:30"`): `false` for the past, where nothing is planned behind today. Every
   * day and moment unless given. Where one is moved it is handed that record, whether it is
   * carried, moved with the keys or given a date from „Verschieben auf …“, whose sheet offers
   * only the days and times that are allowed; for a new one there is none. Whether a record may
   * move at all is `can.move` on the `DatabaseView`.
   *
   * Keep it quick and pure: the sheet asks it for each day it draws, and for a day that refuses
   * the record's time up to about 100 times, a quarter hour apart, to find the times it does
   * take. A stretch of less than 15 minutes between two quarter hours is not found: such a day
   * is drawn as one that cannot be chosen. Where every date has its time (`timeRequired`) each
   * day of a week is asked the same way for the time its „+“ begins with, once for as long as
   * the function stays the same: hand in one that does not change with every render.
   */
  allows?: (at: string, item?: DatabaseItem) => boolean;
  /**
   * The page's own menu of an empty place, for a page with more to start there than one kind of
   * record: an appointment, or a time held free for one. It opens by a right click, a long press
   * and, on a day's number, the menu key or Shift and F10, on the place a press would write a
   * record on, which stays marked while it is open: a month's day, a quarter hour of a week or a
   * day, the strip of days alone over the hours, a day's name. `at` is that day (`"2026-12-21"`)
   * or moment (`"2026-12-21T09:30"`), as `allows` takes it; `start` is what `onCreate` would be
   * handed for a press there (the values of the filters and `newItemValues` with it), for an
   * entry that makes the same record.
   *
   * Write the entries as `MenuItem`s, as `itemMenu` does, and return them directly: `null` (or an
   * empty fragment) is no menu, and the browser's own opens. It is not asked where no record may
   * be made (`can.create`, `allows`), nor on an entry, which has `itemMenu`. The press itself
   * stays as it is. Nobody sees that the menu is there, so offer what is in it elsewhere on the
   * page too. Keep the function quick and pure: it is asked before the menu opens, with every
   * drawing while it is open, and each time a finger is put down on an empty place, so for a tap
   * or a swipe as well.
   */
  menu?: (at: string, start: DatabaseNewStart) => ReactNode;
  /**
   * Where the letters M, W and D (month, week, day) and T (today) answer. Anywhere on the `page`
   * unless given, as F raises the search dock: they rest while the focus is in a field, a menu,
   * a list, a dialog or a drawer, in another `DatabaseView`, and, with two calendars on the page,
   * outside of both views. With `focus` they answer only in the calendar itself, and `false`
   * turns them off, for a page whose readers need single keys free (those who speak to their
   * computer; WCAG 2.1.4). An M, W, D or T of the page's own (`useShortcut`) comes first, and
   * the calendar's then does nothing. Page Up and Page Down, and N on a day, always answer.
   */
  shortcuts?: DatabaseCalendarShortcuts;
};

const everywhere = () => true;
const nothingKept = () => false;
const nothingWarns = () => false;

/**
 * The height of a calendar the page gives none: its hours, and a month's weeks, scroll in a box
 * of their own. A month's holds five rows of nine rem under the weekdays' names, or in a lower
 * window as much as leaves the toolbar in sight.
 */
const calendarHeight = {
  month: "h-[47rem] max-h-[80dvh]",
  hours: "h-[44rem] max-h-[80dvh]",
} as const;

/**
 * The records on the days of a date property, Notion's calendar: a month of days, or a week or
 * a day of hours (the view's `calendar.span`). An entry is chosen as a row is, opened with Enter
 * or a double click, and moved to another day with Alt and the arrows, by carrying it there, or
 * from „Verschieben auf …“ in its menu. A press on a day's free space writes a new record there.
 * M, W and D show the month, the week and the day and T today, from anywhere on the page
 * (`shortcuts`), Page Up and Page Down the period before and after. No period is a page: a
 * month scrolls week by week and a week or a day sideways day by day, by a wheel, two fingers
 * or a finger, and comes to rest on a week's or a day's edge. So a month may show the end of
 * one month and the start of the next, and a week need not start on a Monday.
 *
 * It is what `DatabaseViewContent` draws for a `calendar` view; `DatabaseViewCalendarNav` in the
 * toolbar holds its title and its keys.
 */
export function DatabaseViewCalendar({
  className,
  renderEntry,
  renderMark,
  keeps = nothingKept,
  markWarns = nothingWarns,
  allows = everywhere,
  menu,
  shortcuts = "page",
}: DatabaseViewCalendarProps) {
  const calendar = useCalendar(PART);
  const { loading, calendar: shared } = useDatabaseView(PART);
  const { setPageKeys } = shared;
  // The keys of the toolbar name the letters while these answer there: not before the calendar
  // is drawn, which listens for them.
  const answers = shortcuts === "page" && !loading && Boolean(calendar?.date);
  useLayoutEffect(() => {
    setPageKeys(answers);
    return () => setPageKeys(false);
  }, [setPageKeys, answers]);
  const { messages } = useLocale();
  const words = messages.databaseView;
  if (!calendar) {
    return (
      <p data-slot="database-view-nothing" className="px-2 py-8 text-center text-sm text-fg-muted">
        {words.calendar.noDate}
      </p>
    );
  }
  // Until the reader's day is known there is no period to draw.
  if (loading || calendar.date === "") {
    return (
      <CalendarSkeleton
        label={words.loading}
        className={cn(calendarHeight[calendar.span === "month" ? "month" : "hours"], className)}
      />
    );
  }
  return (
    <Calendar
      calendar={calendar}
      className={className}
      renderEntry={renderEntry}
      renderMark={renderMark}
      keeps={keeps}
      markWarns={markWarns}
      allows={allows}
      menu={menu}
      shortcuts={shortcuts}
    />
  );
}

function Calendar({
  calendar,
  className,
  renderEntry,
  renderMark,
  keeps,
  markWarns,
  allows,
  menu,
  shortcuts,
}: {
  calendar: NonNullable<ReturnType<typeof useCalendar>>;
  className?: string;
  renderEntry: DatabaseViewCalendarProps["renderEntry"];
  renderMark: DatabaseViewCalendarProps["renderMark"];
  keeps: NonNullable<DatabaseViewCalendarProps["keeps"]>;
  markWarns: NonNullable<DatabaseViewCalendarProps["markWarns"]>;
  allows: NonNullable<DatabaseViewCalendarProps["allows"]>;
  menu: DatabaseViewCalendarProps["menu"];
  shortcuts: DatabaseCalendarShortcuts;
}) {
  const state = useDatabaseView(PART);
  const {
    view,
    properties,
    can,
    commit,
    announce,
    startNew,
    newStart,
    selected,
    label,
    look,
    visible,
    items,
  } = state;
  const { tag } = useLocale();
  const words = useRecordWords();
  const { property, span, date } = calendar;
  const { byDay } = useCalendarEntries(property.id);
  const live = useLive();

  // Whether the box is too narrow for a month's rows, measured before the first paint.
  const root = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    const measure = () => setNarrow(box.clientWidth < NARROW);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // A narrow month lists one day under its grid: the one pressed while it is in sight, else
  // the day shown.
  const first = calendar.first;
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const picked =
    pickedDay !== null && inSight("month", date, pickedDay, first, calendar.weeks)
      ? pickedDay
      : date;
  const [rows, setRows] = useState(3);

  // The weeks a month has in sight, and the days a grid of hours has: the keys walk their
  // entries, not those of what is drawn beyond the edges.
  const weeks = useMemo(() => monthRows(first, calendar.weeks), [first, calendar.weeks]);
  const sight = useMemo(
    () => (span === "month" ? null : gridDays(span, date, narrow, first)),
    [span, date, narrow, first],
  );
  const keepsEntry = useCallback((entry: CalendarEntry) => keeps(entry.item), [keeps]);
  const warnsEntry = useCallback(
    (entry: Pick<CalendarEntry, "item">) => markWarns(entry.item),
    [markWarns],
  );
  const keys = useMemo(
    () =>
      sight === null
        ? monthKeys(weeks, byDay, rows, narrow ? picked : null, keepsEntry)
        : gridKeys(sight, byDay, narrow, keepsEntry),
    [sight, weeks, byDay, rows, narrow, picked, keepsEntry],
  );
  const selection = useViewSelection({
    keys,
    layout: "grid",
    // Up and down stay in the day; among an hour's cards in lanes the nearest counts.
    across: span === "month" ? cardAcross : gridAcross(byDay),
    beside: itemBeside,
  });

  // The status or select the view shows first marks its entries.
  const mark = useMemo(
    () =>
      shownProperties(properties, view).find(
        (one): one is DatabaseChoiceProperty => one.type === "status" || one.type === "select",
      ),
    [properties, view],
  );

  const creates = mayCreate(can, null) && !property.readOnly;
  const moves = useCallback(
    (item: DatabaseItem) => calendar.moves && may(can, "move", item),
    [calendar.moves, can],
  );
  const movesTo = useCallback(
    (item: DatabaseItem, at: string) =>
      moves(item) && hasTimeAsked(property, at, item.values[property.id]) && allows(at, item),
    [moves, property, allows],
  );
  const takes = useCallback((at: string) => allows(at), [allows]);
  const startDraft = useCallback(
    (at: string) => startNew({ section: CALENDAR_SECTION, index: 0, at }),
    [startNew],
  );

  // An entry moved with the keys is drawn anew in its new place: the focus follows it.
  const refocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = refocus.current;
    if (id === null) return;
    refocus.current = null;
    root.current
      ?.querySelector<HTMLElement>(`[data-calendar-entry="${CSS.escape(id)}"]`)
      ?.focus({ preventScroll: true });
  });

  const moveByKey = useCallback(
    (entry: CalendarEntry, key: string, room: DatabaseCalendarRoom) => {
      const timed = room === "week" || room === "day";
      const days: Record<string, number> = timed
        ? { ArrowLeft: -1, ArrowRight: 1 }
        : { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      const minutes: Record<string, number> = timed
        ? { ArrowUp: -SLOT_MINUTES, ArrowDown: SLOT_MINUTES }
        : {};
      const byDays = days[key] ?? 0;
      const byMinutes = entry.time === null ? 0 : (minutes[key] ?? 0);
      const at = entry.time === null ? null : minutesOf(entry.time) + byMinutes;
      // A time stays within its day: the first and the last quarter hour are its edges.
      const stays = at !== null && (at < 0 || at >= 24 * 60);
      const day = addDays(entry.day, byDays);
      const time = at === null ? null : timeOfMinutes(at);
      const next = valueOf(day, time);
      if ((byDays === 0 && byMinutes === 0) || stays || !movesTo(entry.item, next)) {
        announce(words.atEdge);
        return;
      }
      commit({
        type: "update",
        ids: [entry.item.id],
        patch: { values: { [property.id]: next } },
      });
      refocus.current = entry.item.id;
      // A day out of sight brings its period with it: a month's rows move on by a week, a
      // week's seven days by seven (from the weekday they start on), one day alone is the day.
      if (sight === null) {
        const from = calendar.first;
        if (day < from) calendar.show(day, undefined, addDays(from, -7));
        else if (day > addDays(from, calendar.weeks * 7 - 1)) {
          calendar.show(day, undefined, addDays(from, 7));
        }
      } else if (!sight.includes(day)) {
        if (sight.length > 1) calendar.turn(daysBetween(date, day) < 0 ? -1 : 1);
        else calendar.show(day);
      }
      const title = entry.item.title || words.untitled;
      const name = fullDay(day, tag);
      announce(
        time === null
          ? words.calendar.movedTo(title, name)
          : words.calendar.movedToAt(title, name, clockTime(time, tag)),
      );
    },
    [movesTo, announce, calendar, commit, date, property.id, sight, tag, words],
  );

  const [dating, setDating] = useState<string | null>(null);
  // A sheet that closes because its record may no longer move does not come back once it may.
  if (dating !== null && !items.some((one) => one.id === dating && moves(one))) setDating(null);
  // How far the hours are scrolled, kept across spans: a day opened from a week stands at the
  // hour the week stood at.
  const hoursScrollRef = useRef<number | null>(null);

  // The value a carried entry takes where it lands: a quarter hour's time in a column of hours
  // (the day alone where the property holds no times), the day alone in the strip above them,
  // and in a month the day with the time it had.
  const valueAt = (item: DatabaseItem, target: CalendarLanding): string => {
    if (target.row !== null) return valueAtRow(property, target.day, target.row);
    return target.strip ? target.day : onDay(item.values[property.id], target.day);
  };
  const drag = useCalendarDrag({
    root,
    lifts: (id) => {
      const item = items.find((one) => one.id === id);
      return item !== undefined && moves(item);
    },
    tilt: look.tilt,
    landing: look.landing,
    looks: { "data-chips": look.chips },
    takes: (id, target) => {
      const item = items.find((one) => one.id === id);
      return item !== undefined && movesTo(item, valueAt(item, target));
    },
    onDrop: (id, target) => {
      const item = items.find((one) => one.id === id);
      if (!item) return false;
      const next = valueAt(item, target);
      if (next === item.values[property.id]) return false;
      // The rules may have changed since the entry came over this day.
      if (!movesTo(item, next)) {
        announce(words.cancelled(item.title || words.untitled));
        return false;
      }
      commit({ type: "update", ids: [id], patch: { values: { [property.id]: next } } });
      const moment = momentOf(next);
      const title = item.title || words.untitled;
      const name = fullDay(target.day, tag);
      announce(
        moment?.time
          ? words.calendar.movedToAt(title, name, clockTime(moment.time, tag))
          : words.calendar.movedTo(title, name),
      );
      return true;
    },
    onCancel: (id) =>
      announce(words.cancelled(items.find((one) => one.id === id)?.title || words.untitled)),
    renderClone: (id, room) => {
      const item = items.find((one) => one.id === id);
      if (!item) return null;
      return <EntryClone item={item} room={room as DatabaseCalendarRoom} property={property.id} />;
    },
  });

  const placeMenu = useCalendarMenu({
    root,
    entriesAt:
      menu && creates
        ? (at) => menu(at, newStart({ section: CALENDAR_SECTION, index: 0, at }))
        : undefined,
    property,
    takes,
    shown: date,
  });

  const scope = useMemo<CalendarScope>(
    () => ({
      calendar,
      selection,
      mark,
      renderEntry,
      renderMark,
      keeps: keepsEntry,
      markWarns: warnsEntry,
      takes,
      moves,
      movesTo,
      limited: allows !== everywhere,
      creates,
      startDraft,
      moveByKey,
      dating,
      setDating,
      carried: drag.carried,
      landing: drag.target,
      asked: placeMenu.asked,
      takesTouch: drag.takesTouch,
      still: false,
      hoursScrollRef,
    }),
    [
      hoursScrollRef,
      calendar,
      selection,
      mark,
      renderEntry,
      renderMark,
      keepsEntry,
      warnsEntry,
      takes,
      moves,
      movesTo,
      allows,
      creates,
      startDraft,
      moveByKey,
      dating,
      drag.carried,
      drag.target,
      drag.takesTouch,
      placeMenu.asked,
    ],
  );

  // No period is a page that turns: a month is a run of weeks that scrolls week by week, a
  // grid of hours a run of days that scrolls day by day (`useCalendarRun`). What they draw
  // beyond their edges, for the scroll to bring in, is drawn still: nothing in it is chosen,
  // pressed or carried.
  const away = useMemo<CalendarScope>(
    () => ({
      ...scope,
      selection: stillSelection(selection),
      still: true,
      creates: false,
      dating: null,
      carried: null,
      landing: null,
      asked: null,
    }),
    [scope, selection],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    const target = event.target as HTMLElement;
    // The sheet opened from an entry hands its keys on too, though it stands elsewhere.
    if (!event.currentTarget.contains(target) || isTypingTarget(target)) return;
    if (event.key === "PageUp") calendar.turn(-1);
    else if (event.key === "PageDown") calendar.turn(1);
    else return;
    event.preventDefault();
  };

  // Another span is drawn anew, and what had the focus goes with the old one: the same entry
  // takes it in the new span, else the day shown, else the calendar's stop. A day alone without
  // entries has none of them: the calendar's own box keeps the focus, so the next letter answers.
  const leaving = useRef<{ entry: string | undefined } | null>(null);
  useCalendarKeys({
    root,
    shortcuts,
    onToday: calendar.showToday,
    onSpan: (next) => {
      // The span shown already: nothing for the page to hear of or to keep.
      if (next === span) return;
      const active = document.activeElement;
      if (root.current?.contains(active)) {
        const entry = active?.closest<HTMLElement>("[data-calendar-entry]")?.dataset.calendarEntry;
        leaving.current = { entry };
      }
      calendar.setSpan(next);
    },
  });
  useLayoutEffect(() => {
    const left = leaving.current;
    leaving.current = null;
    const now = document.activeElement;
    if (left === null || (now !== document.body && now !== root.current)) return;
    const find = (selector: string) => root.current?.querySelector<HTMLElement>(selector);
    const to =
      (left.entry !== undefined && find(`[data-calendar-entry="${CSS.escape(left.entry)}"]`)) ||
      find(`[data-calendar-day-key="${date}"]`) ||
      find('[data-calendar-entry][tabindex="0"]') ||
      root.current;
    to?.focus({ preventScroll: true });
    // Only another span takes the focus away.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [span]);

  const empty = visible.length === 0;
  const page =
    span === "month" ? (
      <CalendarMonth
        byDay={byDay}
        narrow={narrow}
        picked={picked}
        onPick={setPickedDay}
        rows={rows}
        onRows={setRows}
        hint={empty && creates}
        away={away}
      />
    ) : (
      <CalendarTimeGrid span={span} byDay={byDay} narrow={narrow} away={away} />
    );

  return (
    <CalendarScopeContext value={scope}>
      <div
        ref={root}
        // No stop for Tab: where the focus stays when a new span has nothing else to take it.
        tabIndex={-1}
        data-slot="database-view-calendar"
        data-span={span}
        data-narrow={narrow ? "" : undefined}
        data-choosing={selected.size > 0 ? "" : undefined}
        aria-label={label}
        aria-description={calendar.moves && can.move !== false ? words.moveHint : undefined}
        {...selection.containerProps}
        onKeyDown={onKeyDown}
        className={cn(
          "group/view relative flex min-w-0 flex-col",
          // Outside the box: the days' heads and the hours' gutter would lie over a ring within.
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          // Narrow, a month's box of weeks has a height of its own, and the picked day's list
          // stands under it at whatever length it has.
          span === "month" ? !narrow && calendarHeight.month : calendarHeight.hours,
          className,
        )}
      >
        <div
          // Another span is another calendar: it fades in where the old one stood.
          key={span}
          data-slot="database-view-calendar-page"
          data-live={live ? "" : undefined}
          onTouchStart={placeMenu.node ? placeMenu.onTouchStart : undefined}
          className={cn(
            "flex min-h-0 flex-1 flex-col transition-opacity spring-settle data-live:starting:opacity-0",
            // A finger held on a day opens its menu, and neither chooses words nor the phone's own.
            placeMenu.node && "[-webkit-touch-callout:none] pointer-coarse:select-none",
          )}
        >
          {page}
        </div>
        {placeMenu.node}
        {drag.layer}
      </div>
    </CalendarScopeContext>
  );
}

const nothing = () => {};

/**
 * A selection for the days drawn out of sight, which are only looked at while a scroll brings
 * them by: their entries are drawn as the real ones are (what is chosen stays marked), but none
 * takes the focus, a press or a place among the items the keys walk.
 */
function stillSelection(selection: Selection): Selection {
  return {
    ...selection,
    itemProps: (id) => ({
      ref: nothing,
      tabIndex: -1,
      "aria-selected": selection.isSelected(id),
      "data-selection-item": `still ${id}`,
      onClick: nothing,
      onDoubleClick: nothing,
      onMouseDown: nothing,
      onKeyDown: nothing,
      onFocus: nothing,
      onBlur: nothing,
    }),
    menuProps: () => ({ onOpenChange: nothing, onOpenChangeComplete: nothing }),
  };
}

/** The copy of an entry a hand carries: its face in its cut, as it stood in its room. */
function EntryClone({
  item,
  room,
  property,
}: {
  item: DatabaseItem;
  room: DatabaseCalendarRoom;
  property: string;
}) {
  const { mark } = useCalendarScope();
  const words = useRecordWords();
  const option = mark ? optionById(mark, valuesOf(item.values[mark.id])[0]) : undefined;
  return (
    <div
      data-slot="database-view-carry-face"
      className={cn(
        "flex min-w-0 items-stretch bg-ground",
        optionHue[option?.color ?? "default"],
        entryCut(room),
        "h-full",
      )}
    >
      <EntryFace
        item={item}
        time={momentOf(item.values[property])?.time ?? null}
        room={room}
        title={<span lang={titleLangOf(item)}>{item.title || words.untitled}</span>}
      />
    </div>
  );
}

/**
 * A month's shape while the records are on their way, its five rows as high as a wide month's
 * will be.
 */
function CalendarSkeleton({ label, className }: { label: string; className?: string }) {
  // Which cells hold how many lines: fixed, so the shape stands still from render to render.
  const lines = [
    1, 0, 2, 0, 1, 0, 0, 0, 2, 0, 1, 0, 3, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 2, 0, 0, 1,
  ];
  return (
    <SkeletonGroup label={label} className={cn("flex min-w-0 flex-col overflow-hidden", className)}>
      {/* As high as the weekdays' names over a month. */}
      <div className="shrink-0 border-y border-hairline py-1.5 text-xs">{"\u00a0"}</div>
      {Array.from({ length: 5 }, (_, week) => (
        <div
          key={week}
          className="grid min-h-[5.625rem] flex-1 grid-cols-7 border-b border-hairline ps-9"
        >
          {Array.from({ length: 7 }, (_, day) => (
            <span key={day} className="flex min-w-0 flex-col gap-1.5 border-s border-hairline p-2">
              <Skeleton shape="block" className="size-5 rounded-full" />
              {Array.from({ length: lines[(week * 7 + day) % lines.length] ?? 0 }, (_, line) => (
                <Skeleton key={line} shape="block" className="h-4 w-full rounded-sm" />
              ))}
            </span>
          ))}
        </div>
      ))}
    </SkeletonGroup>
  );
}
