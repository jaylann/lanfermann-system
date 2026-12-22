"use client";

import { createContext, useContext, useState } from "react";
import {
  DayButton,
  type DayButtonProps,
  DayPicker,
  type DayProps,
  type Matcher,
  type Modifiers,
  type MonthGridProps,
  type MonthProps,
} from "react-day-picker";
import { de, enUS } from "react-day-picker/locale";

import { buttonVariants } from "@/components/button/button-variants";
import { ChevronLeftGlyph, ChevronRightGlyph } from "@/internal/glyphs";
import { parseIsoDate, toIsoDate } from "@/internal/iso-date";
import { useToday } from "@/internal/today";
import { cn } from "@/lib/cn";
import { dateFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";
import { getMessages, type Locale, localeTags } from "@/locale/messages";

import { CalendarSelection } from "./calendar-selection";

/** A range of days as ISO dates, both ends included. `""` for an end that is not set. */
export type DateRange = { from: string; to: string };

type CalendarCommon = {
  /** The first and the last day that can be chosen, as ISO dates. */
  min?: string;
  max?: string;
  /**
   * The day that counts as today, as an ISO date. The real one unless given; a page rendered on
   * a server only learns the real one in the browser, so its ring appears a moment later.
   */
  today?: string;
  /**
   * Shows `value` and lets nobody choose: a preview of a range that is picked elsewhere (the
   * windows of a `DateRangeField` with `calendar="preview"`). The range is drawn as ever, the
   * month keys still turn the months, and the days are text, not buttons: nothing in the grid
   * takes a press or the keyboard focus, and assistive tech hears a preview. It opens on the
   * month `value` starts in, and goes there again whenever `value` starts somewhere else.
   */
  readOnly?: boolean;
  /**
   * How many months stand side by side: one (the default), or two, so a range that crosses
   * the end of a month is seen whole. With two, each grid shows its own month's days only,
   * and below `sm` the second stands under the first.
   */
  months?: 1 | 2;
  className?: string;
};

export type CalendarProps = CalendarCommon &
  (
    | {
        /** One day. */
        mode?: "single";
        /** The chosen day as an ISO date (`2026-11-14`), or `""` for none (controlled). */
        value?: string;
        /** The day chosen at first (uncontrolled). */
        defaultValue?: string;
        onValueChange?: (value: string) => void;
        /**
         * Whether a day can be chosen, where `min` and `max` do not say it (weekdays only, days
         * that are taken). Every day unless given. It is asked for each day drawn.
         */
        allows?: (day: string) => boolean;
      }
    | {
        /** A first and a last day. */
        mode: "range";
        /** The chosen range (controlled). */
        value?: DateRange;
        /** The range chosen at first (uncontrolled). */
        defaultValue?: DateRange;
        /** Called once both ends are chosen, with the earlier one first. */
        onValueChange?: (value: DateRange) => void;
      }
  );

/** What is chosen, as a range of days (one day is a range of itself). `undefined` for nothing. */
const Chosen = createContext<{ from: Date; to: Date } | undefined>(undefined);
/** The month a grid shows. */
const ShownMonth = createContext<Date | undefined>(undefined);
/** The day that counts as today, as an ISO date. */
const Today = createContext<string>("");
/**
 * How the grids are drawn: with the days of the months before and after (one month), and
 * whether anything in them can be chosen.
 */
const Drawn = createContext({ outside: true, readOnly: false });

/** The month, handing its date to the grid inside it. */
function Month({ calendarMonth, displayIndex: _, ...props }: MonthProps) {
  return (
    <ShownMonth value={calendarMonth.date}>
      <div {...props} />
    </ShownMonth>
  );
}

/** The grid of days, with what is chosen drawn over it (`CalendarSelection`). */
function MonthGrid(props: MonthGridProps) {
  const month = useContext(ShownMonth);
  const chosen = useContext(Chosen);
  const today = useContext(Today);
  const { outside, readOnly } = useContext(Drawn);
  return (
    <div className="relative">
      {month && (
        // A new month is a new grid: the selection is drawn there, it does not travel to it.
        <CalendarSelection
          key={toIsoDate(month)}
          month={month}
          chosen={chosen}
          today={today}
          outside={outside}
        />
      )}
      <table {...props} aria-readonly={readOnly || undefined} />
    </div>
  );
}

/**
 * One day of a calendar that only shows (`readOnly`): the day's number as text in its cell,
 * with today's ring, and nothing to press or to focus. The cell says the day's whole name, and
 * that it lies in the range shown.
 */
function PreviewDay({ day, modifiers, className, children, ...props }: DayProps) {
  const { locale } = useLocale();
  const chosen = useContext(Chosen);
  const shown =
    chosen !== undefined &&
    toIsoDate(chosen.from) <= day.isoDate &&
    day.isoDate <= toIsoDate(chosen.to);
  return (
    <td
      {...props}
      className={className}
      aria-label={
        modifiers.hidden
          ? undefined
          : dayWords[locale].preview(day.date, Boolean(modifiers.today), shown)
      }
    >
      {!modifiers.hidden && (
        <span
          data-slot="calendar-day"
          className={cn(
            "size-(--calendar-cell)",
            calendarCell({
              outside: modifiers.outside,
              today: modifiers.today,
              disabled: modifiers.disabled,
              still: true,
            }),
          )}
        >
          {children}
        </span>
      )}
    </td>
  );
}

/**
 * One day of the month. Today wears the ring (open: possible), what is chosen is Indigo
 * (filled: chosen), the same pair a radio and a tab mark use. A press dips the day.
 *
 * A chosen day does not change itself: the selection is drawn once for the whole month, over
 * the days, with their numbers on it (`CalendarSelection`). Only the day that has the keyboard focus
 * comes forward through it, so its outline shows; on the selection the outline is light and
 * lies inside the day, where an Indigo one would not be seen.
 */
function CalendarDay({ className, modifiers, ...props }: DayButtonProps) {
  return (
    <DayButton
      modifiers={modifiers}
      data-slot="calendar-day"
      className={cn("size-(--calendar-cell)", calendarCell(modifiers), className)}
      {...props}
    />
  );
}

/**
 * The look of a cell of a calendar, a day or a month: what it says about itself (`today` is
 * today's day or this month), without its size. The selection is drawn over it. `still` is a
 * cell that only shows (a read-only calendar's): nothing answers the pointer or a press.
 */
export function calendarCell(state: {
  outside?: boolean;
  today?: boolean;
  selected?: boolean;
  disabled?: boolean;
  still?: boolean;
}): string {
  return cn(
    "relative inline-flex items-center justify-center rounded-md text-control text-fg select-none",
    !state.still && [
      "transition-[background-color,scale] spring-seat hover:bg-hover hover:spring-snap active:scale-[0.92] active:spring-snap motion-reduce:active:scale-100",
      "focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    ],
    state.outside && "text-fg-muted",
    state.today &&
      "font-semibold after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring-[1.5px] after:inset-ring-line",
    state.selected && [
      "focus-visible:text-on-accent focus-visible:-outline-offset-2 focus-visible:outline-on-accent",
      state.today && ["focus-visible:after:inset-ring-0"],
      "forced-colors:focus-visible:text-[HighlightText] forced-colors:focus-visible:[forced-color-adjust:none]",
    ],
    state.disabled && "pointer-events-none text-on-disabled",
  );
}

/** The keys that go a month (a year, over months) back and on. */
export const calendarNavButton = cn(
  buttonVariants({ variant: "quiet", size: "sm", iconOnly: true }),
  "text-fg-muted hover:text-fg aria-disabled:pointer-events-none aria-disabled:text-on-disabled",
);

/**
 * Stands in for today while the day is not known (see `Calendar`). The picker must always be
 * given a day: left without one it reads the clock itself, while rendering.
 */
const NO_DAY = new Date(1900, 0, 1);

/**
 * A day of the picker's (midnight where the reader is) as that day in UTC. The formats below are
 * made once and written in UTC, so a day keeps its name when the reader's zone changes under an
 * open page.
 */
const inUtc = (day: Date) => Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());

/**
 * A day's name for assistive tech: "Mittwoch, 18. November 2026", in English "Wednesday,
 * November 18, 2026", with "Heute" before it and "ausgewählt" after it where they apply. The
 * picker's own English name writes the day as "18th", which does not contain the "18" the day
 * shows: a name has to hold what is seen, or voice control cannot press it. German is word for
 * word what the picker says itself. Made once per language, so the picker is handed the same
 * labels on every render and keeps what it has worked out.
 *
 * A calendar that only shows (`readOnly`) names a day the same way, with "im Zeitraum" after
 * it where the day lies in the range shown, and its grid says that it is a preview: "November
 * 2026, Vorschau".
 */
function wordsOfDays(locale: Locale) {
  const words = getMessages(locale).calendar;
  const written = dateFormatter(localeTags[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const month = dateFormatter(localeTags[locale], {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const name = (date: Date, today: boolean) => {
    const day = written.format(inUtc(date));
    return today ? `${words.today}, ${day}` : day;
  };
  return {
    /** The picker's labels of a calendar to choose from. */
    picking: {
      labelDayButton: (date: Date, modifiers: Modifiers) => {
        const named = name(date, Boolean(modifiers.today));
        return modifiers.selected ? `${named}, ${words.selected}` : named;
      },
    },
    /** The picker's labels of a calendar that only shows. */
    showing: {
      labelGrid: (date: Date) => words.preview(month.format(inUtc(date))),
    },
    /** A day's name in a calendar that only shows. */
    preview: (date: Date, today: boolean, shown: boolean) =>
      shown ? `${name(date, today)}, ${words.shown}` : name(date, today),
  };
}

const dayWords: Record<Locale, ReturnType<typeof wordsOfDays>> = {
  de: wordsOfDays("de"),
  en: wordsOfDays("en"),
};

/** The day a week starts on, as react-day-picker counts them. */
const MONDAY = 1 as const;

/**
 * What both kinds of calendar share: the limits, the look, German weekdays from Monday, and the
 * month to open on: the one of what is chosen, else today's. With `months={2}` each grid keeps
 * to its own month: the days of the months beside it would draw a range twice.
 */
function useCalendarProps(
  { min, max, className, readOnly = false, months = 1 }: CalendarCommon,
  chosen?: Date,
  allows?: (day: string) => boolean,
) {
  const { locale } = useLocale();
  const outside = months === 1;
  const first = parseIsoDate(min);
  const last = parseIsoDate(max);
  const disabled: Matcher[] = [
    ...(first ? [{ before: first }] : []),
    ...(last ? [{ after: last }] : []),
    ...(allows ? [(date: Date) => !allows(toIsoDate(date))] : []),
  ];
  // From the context, not the prop: it also holds the day the browser reports.
  const now = parseIsoDate(useContext(Today));
  // Nothing chosen and no day yet: there is no month to show. The calendar keeps its place and
  // stays blank until the browser has said what day it is, then starts again on that month.
  const blank = !chosen && !now;
  return {
    start: blank ? "blank" : "month",
    drawn: { outside, readOnly },
    props: {
      // The picker's own words for the month keys and the grid, in the language.
      locale: locale === "en" ? enUS : de,
      labels: readOnly ? dayWords[locale].showing : dayWords[locale].picking,
      // The week runs from Monday on the left in both languages, whatever the page around it
      // does; the selection is drawn for that.
      weekStartsOn: MONDAY,
      dir: "ltr",
      numberOfMonths: months,
      showOutsideDays: outside,
      fixedWeeks: true,
      today: now ?? NO_DAY,
      defaultMonth: chosen ?? now,
      startMonth: first,
      endMonth: last,
      disabled,
      components: {
        Month,
        MonthGrid,
        DayButton: CalendarDay,
        ...(readOnly && { Day: PreviewDay }),
        Chevron: ({ orientation }: { orientation?: "left" | "right" | "up" | "down" }) =>
          orientation === "left" ? <ChevronLeftGlyph /> : <ChevronRightGlyph />,
      },
      "data-slot": "calendar",
      className: cn(
        // The days stand 2px apart, so today's ring never touches what is chosen next to it.
        // On a phone they are larger: an invisible target around each would only overlap the
        // next. `--u` is the pitch from one day to the next, which the selection is drawn in.
        "relative w-fit text-control text-fg [--calendar-cell:var(--control-md)] [--calendar-gap:2px] [--u:calc(var(--calendar-cell)+var(--calendar-gap))] pointer-coarse:[--calendar-cell:2.5rem]",
        blank && "invisible",
        className,
      ),
      classNames: {
        // Two months: side by side from `sm` up, one under the other on a phone.
        months: outside ? "flex" : "flex flex-col gap-4 sm:flex-row",
        month: "flex flex-col gap-1.5",
        month_caption: "flex h-(--control-sm) items-center pl-2",
        caption_label: "text-control font-medium text-fg",
        // The month keys stand 2px apart: on a touch screen their targets lie under their
        // faces, or the next month's would take the right third of the previous (touch.css).
        nav: "absolute top-0 right-0 z-10 flex gap-0.5 touch-row",
        button_previous: calendarNavButton,
        button_next: calendarNavButton,
        // The spacing also lies around the grid; the margin takes that back.
        month_grid: "-m-(--calendar-gap) border-separate border-spacing-(--calendar-gap)",
        weekday:
          "h-(--control-sm) w-(--calendar-cell) text-center text-sm font-normal text-fg-muted",
        // Where another month's days are left out their cells are empty: they keep the size
        // of a day, or a week without days of this month would fold away.
        day: outside ? "p-0 text-center" : "size-(--calendar-cell) p-0 text-center",
      },
    },
  };
}

/**
 * A month to pick from: one day, or with `mode="range"` a first and a last day. German weekdays,
 * Monday first, six rows always, so the sheet it sits in does not change height from month to
 * month. Dates go in and come out as ISO strings.
 *
 * It is the calendar of a `DateField` and a `DateRangeField`; on its own it suits a page that is
 * about one date.
 *
 * With `readOnly` it shows a day or a range that is chosen elsewhere, and nothing in it can be
 * pressed; `months={2}` puts two months side by side, for a range across the end of a month.
 */
export function Calendar(props: CalendarProps) {
  // Read in the browser only (`useToday`); pass `today` for the right day from the first paint.
  const today = useToday(props.today);
  return (
    <Today value={today}>
      {props.readOnly ? (
        <PreviewCalendar {...props} />
      ) : props.mode === "range" ? (
        <RangeCalendar {...props} />
      ) : (
        <SingleCalendar {...props} />
      )}
    </Today>
  );
}

/**
 * A calendar that only shows: no `mode` reaches the picker, so it draws its days as text
 * (`PreviewDay`) and keeps no selection of its own. The month is held here, to follow the
 * value: a range that starts in another month than the one before turns the calendar there,
 * and the month keys turn it from then on.
 */
function PreviewCalendar({
  value,
  defaultValue,
  mode: _mode,
  onValueChange: _onValueChange,
  ...common
}: CalendarProps) {
  const given = value ?? defaultValue;
  const range = typeof given === "string" ? { from: given, to: given } : given;
  const from = parseIsoDate(range?.from);
  const to = parseIsoDate(range?.to) ?? from;
  const { start, drawn, props } = useCalendarProps(common, from);
  const starts = range?.from ?? "";
  const [month, setMonth] = useState(from);
  const [followed, setFollowed] = useState(starts);
  if (followed !== starts) {
    setFollowed(starts);
    setMonth(from);
  }
  return (
    <Chosen value={from && { from, to: to ?? from }}>
      <Drawn value={drawn}>
        <DayPicker
          key={start}
          {...props}
          // Nothing shown: today's month, once the day is known.
          month={month ?? props.defaultMonth}
          onMonthChange={setMonth}
        />
      </Drawn>
    </Chosen>
  );
}

function SingleCalendar({
  value,
  defaultValue,
  onValueChange,
  allows,
  ...common
}: Extract<CalendarProps, { mode?: "single" }>) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const selected = parseIsoDate(value ?? inner);
  const { start, drawn, props } = useCalendarProps(common, selected, allows);
  return (
    <Chosen value={selected && { from: selected, to: selected }}>
      <Drawn value={drawn}>
        <DayPicker
          key={start}
          mode="single"
          // A second press on the chosen day keeps it: a date field is cleared in the field.
          required
          selected={selected}
          onSelect={(date) => {
            const next = toIsoDate(date);
            if (value === undefined) setInner(next);
            onValueChange?.(next);
          }}
          {...props}
        />
      </Drawn>
    </Chosen>
  );
}

/**
 * The first press sets one end, the second the other; whichever is earlier becomes the start. A
 * third press begins a new range. Between the two presses the range follows the pointer and the
 * arrow keys, so it is seen before it is chosen.
 */
function RangeCalendar({
  value,
  defaultValue,
  onValueChange,
  ...common
}: Extract<CalendarProps, { mode: "range" }>) {
  const [inner, setInner] = useState(defaultValue ?? { from: "", to: "" });
  const range = value ?? inner;
  // One end has been pressed and the other not yet.
  const [anchor, setAnchor] = useState<Date>();
  const [aim, setAim] = useState<Date>();
  const from = parseIsoDate(range.from);
  const to = parseIsoDate(range.to);
  // A range that runs through today opens on today's month („Letzte 90 Tage“ would otherwise
  // open three months back); any other on the month it starts in.
  const now = parseIsoDate(useContext(Today));
  const opening = from && to && now && from <= now && now <= to ? now : from;
  const { start, drawn, props } = useCalendarProps(common, opening);
  const other = aim ?? anchor;
  const selected =
    anchor && other
      ? { from: anchor < other ? anchor : other, to: anchor < other ? other : anchor }
      : { from, to };

  return (
    <Chosen value={selected.from && { from: selected.from, to: selected.to ?? selected.from }}>
      <Drawn value={drawn}>
        <DayPicker
          key={start}
          mode="range"
          selected={selected}
          // The picker works out a range of its own for every press; ours is the one that
          // counts. (Without `onSelect` it would not take `selected` as given.)
          onSelect={(_, day, modifiers) => {
            if (modifiers.disabled) return;
            if (!anchor) {
              setAnchor(day);
              setAim(undefined);
              return;
            }
            const next = {
              from: toIsoDate(day < anchor ? day : anchor),
              to: toIsoDate(day < anchor ? anchor : day),
            };
            setAnchor(undefined);
            setAim(undefined);
            if (value === undefined) setInner(next);
            onValueChange?.(next);
          }}
          onDayMouseEnter={(day) => anchor && setAim(day)}
          onDayFocus={(day) => anchor && setAim(day)}
          {...props}
        />
      </Drawn>
    </Chosen>
  );
}
