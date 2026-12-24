"use client";

import { useLive } from "@/internal/presence";
import { cn } from "@/lib/cn";

import { DatabaseViewBoard } from "./database-view-board";
import { DatabaseViewCalendar, type DatabaseViewCalendarProps } from "./database-view-calendar";
import { useDatabaseView } from "./database-view-context";
import {
  type DatabaseTableNarrow,
  DatabaseViewList,
  DatabaseViewTable,
} from "./database-view-list";
import type { DatabaseViewType } from "./types";

export type DatabaseViewContentProps = {
  className?: string;
  /** Classes for the board alone: a height (`h-[70vh]`) keeps its columns' heads in sight. */
  boardClassName?: string;
  /** What a table does in a box narrower than its columns (`DatabaseViewTable`'s `narrow`). */
  tableNarrow?: DatabaseTableNarrow;
  /**
   * Whether a table that scrolls sideways keeps its title at the start (`DatabaseViewTable`'s
   * `pinTitle`).
   */
  tablePinTitle?: boolean;
  /** Classes for the calendar alone: a height (`h-[70vh]`) lets a month fill it. */
  calendarClassName?: string;
  /** The page's own face of a calendar's entry (`DatabaseViewCalendar`'s `renderEntry`). */
  calendarEntry?: DatabaseViewCalendarProps["renderEntry"];
  /**
   * The page's own mark of a calendar's entry, all a phone's month shows of one
   * (`DatabaseViewCalendar`'s `renderMark`).
   */
  calendarMark?: DatabaseViewCalendarProps["renderMark"];
  /**
   * Which record a calendar keeps in sight on a full day, as the one open in the page's composer
   * (`DatabaseViewCalendar`'s `keeps`).
   */
  calendarKeeps?: DatabaseViewCalendarProps["keeps"];
  /**
   * Which record's mark warns. A week's narrow card keeps it in place of the time, and a phone's
   * month keeps it in sight on a full day, in its place by its time. Where „+n“ has two digits
   * and leaves one mark, that of a kept one is shown, else one that warns, and a red one is
   * counted (`DatabaseViewCalendar`'s `markWarns`).
   */
  calendarMarkWarns?: DatabaseViewCalendarProps["markWarns"];
  /** Where a calendar takes a new or a moved record (`DatabaseViewCalendar`'s `allows`). */
  calendarAllows?: DatabaseViewCalendarProps["allows"];
  /** The menu of an empty place in a calendar (`DatabaseViewCalendar`'s `menu`). */
  calendarMenu?: DatabaseViewCalendarProps["menu"];
  /** Where a calendar's letters M, W, D and T answer (`DatabaseViewCalendar`'s `shortcuts`). */
  calendarShortcuts?: DatabaseViewCalendarProps["shortcuts"];
};

type LayoutProps = Omit<DatabaseViewContentProps, "className"> & { type: DatabaseViewType };

/** The part that lays out a view of each type. */
function Layout({
  type,
  boardClassName,
  tableNarrow,
  tablePinTitle,
  calendarClassName,
  calendarEntry,
  calendarMark,
  calendarKeeps,
  calendarMarkWarns,
  calendarAllows,
  calendarMenu,
  calendarShortcuts,
}: LayoutProps) {
  switch (type) {
    case "board":
      return <DatabaseViewBoard className={boardClassName} />;
    case "table":
      return <DatabaseViewTable narrow={tableNarrow} pinTitle={tablePinTitle} />;
    case "list":
      return <DatabaseViewList />;
    case "calendar":
      return (
        <DatabaseViewCalendar
          className={calendarClassName}
          renderEntry={calendarEntry}
          renderMark={calendarMark}
          keeps={calendarKeeps}
          markWarns={calendarMarkWarns}
          allows={calendarAllows}
          menu={calendarMenu}
          shortcuts={calendarShortcuts}
        />
      );
    default: {
      const never: never = type;
      return never;
    }
  }
}

/**
 * The view that is shown: the list, the board, the table or the calendar. A switch, or a view
 * laid out anew, fades the new one in where the old one stood (only once the page stands: on
 * load it is simply there).
 */
export function DatabaseViewContent({ className, ...layout }: DatabaseViewContentProps) {
  const { view, database } = useDatabaseView("DatabaseViewContent");
  const live = useLive();
  return (
    <div
      // Another database's view is drawn anew, as another view is: two may share an id.
      key={`${database}\n${view.id}\n${view.type}`}
      data-slot="database-view-content"
      data-live={live ? "" : undefined}
      className={cn(
        "min-w-0 transition-[opacity,translate] spring-settle",
        "data-live:starting:translate-y-(--motion-enter-offset) data-live:starting:opacity-0",
        className,
      )}
    >
      <Layout type={view.type} {...layout} />
    </div>
  );
}
