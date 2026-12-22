"use client";

import { CalendarRemove01Icon } from "@hugeicons/core-free-icons";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover/popover";
import { Segment, SegmentedControl } from "@/components/segmented-control/segmented-control";
import { ChevronLeftGlyph, ChevronRightGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { useCalendar, useCalendarEntries } from "./calendar/use-calendar";
import { useDatabaseView, useRecordWords } from "./database-view-context";
import { titleLangOf } from "./parts";
import { PropertyEditor } from "./property-editor";
import type { DatabaseCalendarSpan, DatabaseProperty } from "./types";

/** The spans in the order the switch offers them. */
export const calendarSpans: readonly DatabaseCalendarSpan[] = ["month", "week", "day"];

/** The letter of each span, told to assistive tech while it answers here (`useCalendarKeys`). */
const spanKeys: Readonly<Record<DatabaseCalendarSpan, string>> = {
  month: "M",
  week: "W",
  day: "D",
};

export type DatabaseViewCalendarNavProps = {
  /** `false` leaves the switch between month, week and day to „Ansicht“. */
  spans?: boolean;
  className?: string;
};

/**
 * A calendar view's own keys, in the toolbar: the period it shows as a title („Dezember 2026“),
 * the switch between month, week and day, and back, „Heute“ and on. It draws nothing while the
 * view is laid out as a list, a board or a table, so it stands in the toolbar for good. Back,
 * „Heute“ and on are three quiet keys. Records without a date are listed behind
 * „Ohne Termin“, each with the key that gives it one. It takes a line of its own under the
 * toolbar's keys, the title at its start and the keys at its end.
 */
export function DatabaseViewCalendarNav({ spans = true, className }: DatabaseViewCalendarNavProps) {
  const calendar = useCalendar("DatabaseViewCalendarNav");
  const { pageKeys } = useDatabaseView("DatabaseViewCalendarNav").calendar;
  const { messages } = useLocale();
  const words = messages.databaseView.calendar;
  if (!calendar) return null;
  const { span, title, todayInSight } = calendar;
  return (
    <div
      data-slot="database-view-calendar-nav"
      className={cn("order-last flex min-w-0 basis-full items-center gap-2", className)}
    >
      <div
        data-slot="database-view-calendar-title"
        // Said when the period changes, so the keys beside it need not say where they led.
        aria-live="polite"
        aria-atomic
        className="me-auto min-w-0 truncate text-lg font-semibold text-fg tabular-nums max-sm:text-base"
      >
        <span className="max-sm:hidden">{title}</span>
        <span className="sm:hidden">{calendar.shortTitle}</span>
      </div>
      <Undated property={calendar.property} />
      {spans && (
        <SegmentedControl
          aria-label={words.span}
          // The pill: a choice of how much is seen, beside the fitting that moves through it.
          shape="round"
          marks={false}
          value={span}
          onValueChange={(next) => {
            const chosen = calendarSpans.find((value) => value === next);
            if (chosen) calendar.setSpan(chosen);
          }}
          // On a phone the row has no room for it: „Ansicht“ holds the same choice.
          className="max-sm:hidden"
        >
          {calendarSpans.map((value) => (
            <Segment
              key={value}
              value={value}
              aria-keyshortcuts={pageKeys ? spanKeys[value] : undefined}
            >
              {words.spans[value]}
            </Segment>
          ))}
        </SegmentedControl>
      )}
      {/* Three quiet keys that belong together. „Heute“ stays flat wherever the calendar
          stands: its word is muted while today is in sight and takes the text's colour once it
          is not, so it says without a second face that there is a way back. */}
      <div
        role="group"
        aria-label={words.turn}
        className="touch-row flex shrink-0 items-center gap-0.5"
      >
        <Button
          variant="quiet"
          size="sm"
          iconOnly
          aria-label={words.previous[span]}
          onClick={() => calendar.turn(-1)}
        >
          <ChevronLeftGlyph />
        </Button>
        <Button
          variant="quiet"
          size="sm"
          data-in-sight={todayInSight ? "" : undefined}
          aria-keyshortcuts={pageKeys ? "T" : undefined}
          onClick={calendar.showToday}
          className={todayInSight ? "text-fg-muted" : "text-fg"}
        >
          {words.today}
        </Button>
        <Button
          variant="quiet"
          size="sm"
          iconOnly
          aria-label={words.next[span]}
          onClick={() => calendar.turn(1)}
        >
          <ChevronRightGlyph />
        </Button>
      </div>
    </div>
  );
}

/**
 * „Ohne Termin“ with their number: the records the calendar cannot place, listed with the key
 * that gives each a date. Nothing while every record has one.
 */
function Undated({ property }: { property: DatabaseProperty }) {
  const { undated } = useCalendarEntries(property.id);
  const { loading } = useDatabaseView("DatabaseViewCalendarNav");
  const words = useRecordWords();
  if (loading || undated.length === 0) return null;
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="quiet"
            size="sm"
            data-slot="database-view-calendar-undated"
            className="shrink-0 gap-1.5 text-fg-body data-popup-open:bg-hover"
          />
        }
      >
        {/* On a phone the title needs the row: the symbol and the number say it there. */}
        <Icon icon={CalendarRemove01Icon} size={16} className="sm:hidden" />
        <span className="max-sm:sr-only">{words.calendar.undated}</span>
        <span className="rounded-xs bg-surface-quiet px-1 text-xs font-semibold text-fg tabular-nums">
          {undated.length}
        </span>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label={words.calendar.undatedList}
        className="max-h-80 w-80 gap-0 overflow-y-auto p-1"
      >
        <ul className="flex flex-col">
          {undated.map((item) => (
            <li key={item.id} className="flex min-w-0 items-center gap-2 ps-2">
              <span
                lang={titleLangOf(item)}
                className={cn(
                  "min-w-0 flex-1 truncate text-control",
                  item.title ? "text-fg" : "text-fg-muted",
                )}
              >
                {item.title || words.untitled}
              </span>
              <span className="shrink-0">
                <PropertyEditor item={item} property={property} place="details" />
              </span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
