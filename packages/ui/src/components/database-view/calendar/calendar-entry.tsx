"use client";

import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { type KeyboardEvent, type ReactNode, useRef } from "react";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/context-menu/context-menu";
import { EditableName } from "@/components/editable-name/editable-name";
import { Icon } from "@/components/icon/icon";
import { MenuItem } from "@/components/menu/menu";
import { Popover, PopoverContent } from "@/components/popover/popover";
import { withKey } from "@/internal/link-click";
import { listTint } from "@/internal/list-mark";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { may } from "../abilities";
import { CALENDAR_SECTION, useDatabaseView, useRecordWords } from "../database-view-context";
import { ItemMenuEntries } from "../item-menu";
import { optionById, valuesOf } from "../model";
import { optionHue, StatusMark } from "../option-chip";
import { OptionSymbol } from "../option-symbol";
import { titleLangOf, UnreadWord, useNextDraft, useRecordName } from "../parts";
import { DateSheet } from "../property-editor";
import type { DatabaseItem, DatabaseOption } from "../types";
import { holdsTime, needsTime } from "./calendar-rules";
import { type DatabaseCalendarRoom, useCalendarScope } from "./calendar-scope";
import type { CalendarEntry } from "./calendar-time";
import { clockTime } from "./calendar-words";

const PART = "DatabaseViewCalendar";

/** The option that marks an entry: its status's or its select's, where the view shows one. */
function useMarkOption(item: DatabaseItem): DatabaseOption | undefined {
  const { mark } = useCalendarScope();
  return mark ? optionById(mark, valuesOf(item.values[mark.id])[0]) : undefined;
}

/** The box of a mark that is drawn by the page, in the option's hue unless it has its own. */
function MarkBox({
  small,
  inert,
  className,
  children,
}: {
  small: boolean;
  /** Whatever it holds takes no press and no focus: they are the entry's. */
  inert?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden
      inert={inert}
      data-slot="database-view-calendar-mark"
      className={cn(
        "flex shrink-0 items-center justify-center text-(--option-mark,var(--option))",
        small ? "size-3 [&>svg]:size-3" : "size-3.5 [&>svg]:size-3.5",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Whether React draws anything for it: `renderMark` may return nothing for a record. */
const draws = (node: ReactNode) =>
  node !== undefined && node !== null && typeof node !== "boolean" && node !== "";

/**
 * The mark before an entry, in its option's hue: the page's own (`renderMark`), else the
 * option's symbol where it has one (a project's, a kind's), else the record's (`icon`), else the
 * system's mark, a ring for where a status stands or a dot. A symbol says more than a hue alone,
 * and a view marked by a select whose options carry symbols reads by them.
 */
export function EntryMark({
  item,
  option,
  small = false,
}: {
  item: DatabaseItem;
  option?: DatabaseOption;
  /** 12px in place of 14: under a day's number in a phone's month. */
  small?: boolean;
}) {
  const { renderMark } = useCalendarScope();
  const own = renderMark?.(item, { small });
  if (draws(own)) {
    return (
      // Whatever the page draws keeps to the mark's square, so three of them fit under a day: a
      // drawing or a picture fills it, whole, one inside a box of its own is no larger, a letter
      // is small enough, and what is still too wide is cut.
      <MarkBox
        small={small}
        inert
        className={cn(
          "relative overflow-hidden leading-none *:max-h-full *:max-w-full [&_img]:object-contain [&>img]:size-full",
          small
            ? "text-[0.625rem] [&_img]:max-h-3 [&_img]:max-w-3 [&_svg]:max-h-3 [&_svg]:max-w-3"
            : "text-xs [&_img]:max-h-3.5 [&_img]:max-w-3.5 [&_svg]:max-h-3.5 [&_svg]:max-w-3.5",
        )}
      >
        {own}
      </MarkBox>
    );
  }
  if (option?.src) {
    return (
      <OptionSymbol
        option={option}
        size="mark"
        // What is drawn in the text's colour takes the icons' here: a shape, a fallback's icon.
        className={cn("text-(--option-mark,var(--option))", small && "size-3 *:size-3")}
      />
    );
  }
  if (option?.icon) {
    return (
      <Icon
        icon={option.icon}
        size={small ? 12 : 14}
        data-slot="database-view-calendar-mark"
        className="shrink-0 text-(--option-mark,var(--option))"
      />
    );
  }
  if (item.icon !== undefined) return <MarkBox small={small}>{item.icon}</MarkBox>;
  const ring = <StatusMark phase={option?.phase} className="shrink-0" />;
  // Beside marks of the page's it stands in a square as wide as theirs, so that the words of all
  // entries start on one line.
  if (renderMark && !small) {
    return <span className="flex size-3.5 shrink-0 items-center justify-center">{ring}</span>;
  }
  return ring;
}

/**
 * What a week's card leaves out by its own width, where two stand side by side in a narrow
 * column: a time is whole or not seen. `first` where the mark and the time don't both fit: the
 * mark goes, which the card's wash repeats, or the time under a mark that warns. `head` and
 * `title` where the time alone doesn't: it goes as well, and the title takes its line. It stays
 * in the markup, since the entry's name is its title alone. `long` is a time in twelve hours.
 */
const NARROW = {
  short: {
    first: "@max-[4.25rem]/entry:sr-only",
    head: "@max-[3rem]/entry:sr-only",
    title: "@max-[3rem]/entry:line-clamp-2 @max-[3rem]/entry:whitespace-normal",
  },
  long: {
    first: "@max-[5.5rem]/entry:sr-only",
    head: "@max-[4.25rem]/entry:sr-only",
    title: "@max-[4.25rem]/entry:line-clamp-2 @max-[4.25rem]/entry:whitespace-normal",
  },
};

/**
 * What an entry shows, without its keys: its mark in its option's hue, its time where it has
 * one, its title. One line in a month's cell, in the strip of days alone and in a list; in a
 * grid of hours the time stands over the title, which takes the lines the card has. The copy a
 * hand carries is the same face.
 */
export function EntryFace({
  item,
  time,
  room,
  title,
}: {
  item: DatabaseItem;
  time: string | null;
  room: DatabaseCalendarRoom;
  /** What stands in the title's place: the title, or its field while it is renamed. */
  title: ReactNode;
}) {
  const { tag } = useLocale();
  const { renderEntry, markWarns } = useCalendarScope();
  const option = useMarkOption(item);
  if (renderEntry) return <>{renderEntry(item, { room, time })}</>;
  const clock = time === null ? null : clockTime(time, tag);
  if (room === "week" || room === "day") {
    const warns = markWarns({ item });
    const narrow =
      room === "week" && clock !== null ? NARROW[clock.length > 5 ? "long" : "short"] : null;
    return (
      <span className="@container/entry relative flex min-w-0 flex-1">
        <span
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col px-2 py-1",
            narrow && "@max-[6rem]/entry:px-1.5",
          )}
        >
          <span
            className={cn(
              "flex h-4 min-w-0 items-center gap-1.5 text-xs leading-4 text-(--entry-quiet) tabular-nums",
              !warns && narrow?.head,
            )}
          >
            <span className={cn("flex shrink-0 empty:hidden", !warns && narrow?.first)}>
              <EntryMark item={item} option={option} />
            </span>
            <span
              data-slot="database-view-calendar-time"
              className={cn("truncate", warns && narrow?.first)}
            >
              {clock}
            </span>
          </span>
          <span
            className={cn(
              "min-w-0 text-sm leading-5 font-medium break-words",
              room === "day" ? "line-clamp-2" : "truncate",
              !warns && narrow?.title,
            )}
          >
            {title}
          </span>
        </span>
      </span>
    );
  }
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1.5 px-1.5">
      <EntryMark item={item} option={option} />
      {clock !== null && (
        <span className="shrink-0 text-xs text-(--entry-quiet) tabular-nums">{clock}</span>
      )}
      <span className="min-w-0 flex-1 truncate text-sm">{title}</span>
    </span>
  );
}

/**
 * The cut of an entry by its room. On the cell it is a quiet line that takes the highlight; in
 * a grid of hours it stands on its option's wash, the word in the hue's ink. `--entry-quiet` is
 * the colour of its time.
 *
 * A page's face that says `data-bare` (`renderEntry`) has the page's ground in place of the
 * wash, and words in the page's colours as on a cell. The entry reads it off the face with
 * `:has()`, so it is there with the server's first paint. In forced colours, which drop a wash,
 * a card is outlined. A bare one has a faint edge there under its face instead, just where the
 * face draws its own: a dashed one stays dashed, and a face without any still ends somewhere.
 */
export function entryCut(room: DatabaseCalendarRoom): string {
  if (room === "week" || room === "day") {
    return cn(
      "h-full rounded-md [--entry-quiet:var(--option-ink)]",
      // Not on a focused one: this selector outweighs the focus ring's.
      "forced-colors:not-focus-visible:not-has-[[data-bare]:not([data-bare=false])]:outline",
      "bg-(--option-soft) text-(--option-ink) [--option-mark:var(--option-ink)]",
      "has-[[data-bare]:not([data-bare=false])]:bg-ground has-[[data-bare]:not([data-bare=false])]:text-fg",
      "forced-colors:has-[[data-bare]:not([data-bare=false])]:relative forced-colors:has-[[data-bare]:not([data-bare=false])]:isolate",
      "forced-colors:has-[[data-bare]:not([data-bare=false])]:before:absolute forced-colors:has-[[data-bare]:not([data-bare=false])]:before:inset-0 forced-colors:has-[[data-bare]:not([data-bare=false])]:before:-z-1",
      "forced-colors:has-[[data-bare]:not([data-bare=false])]:before:rounded-[inherit] forced-colors:has-[[data-bare]:not([data-bare=false])]:before:border forced-colors:has-[[data-bare]:not([data-bare=false])]:before:opacity-45",
      // A hairline of the ground between cards that stand side by side or under each other.
      "ring-1 ring-ground",
    );
  }
  return "h-6 rounded-sm text-fg [--entry-quiet:var(--lf-text-muted)]";
}

export type CalendarEntryItemProps = {
  entry: CalendarEntry;
  room: DatabaseCalendarRoom;
  className?: string;
};

/**
 * One record on its day: chosen as a row is (a click, Cmd, Shift, the arrows), opened with
 * Enter or a double click, renamed in place (F2), moved to another day with Alt and the arrows
 * or by carrying it there, and with a menu of its own. „Verschieben auf …“ in that menu opens
 * its date beside it. A record with an address (`href`) is a link over its whole face, whose
 * plain press stays the entry's.
 */
export function CalendarEntryItem({ entry, room, className }: CalendarEntryItemProps) {
  const { item, time } = entry;
  const scope = useCalendarScope();
  const { selection, calendar } = scope;
  const { editing, setEditing, commit, can, open } = useDatabaseView(PART);
  const words = useRecordWords();
  const option = useMarkOption(item);
  const own = selection.itemProps(item.id);
  const chosen = selection.isSelected(item.id);
  const menu = selection.menuProps(item.id);
  const renaming = editing === item.id;
  const rename = () => setEditing(item.id);
  const { unread, titleId, unreadId, nameProps } = useRecordName(item, renaming);
  // The page's own face draws neither the title's element nor „Ungelesen“, which the name points
  // at: the entry is then named by the words of that face.
  const named = scope.renderEntry ? { "data-unread": nameProps["data-unread"] } : nameProps;
  const anchor = useRef<HTMLElement | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const dating = scope.dating === item.id;
  const moves = scope.moves(item);
  const hours = room === "week" || room === "day";

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      if (event.key === "F2" && may(can, "rename", item)) {
        event.preventDefault();
        rename();
        return;
      }
      if (event.altKey && !event.metaKey && !event.ctrlKey && event.key.startsWith("Arrow")) {
        event.preventDefault();
        scope.moveByKey(entry, event.key, room);
        return;
      }
      // The focus stands on the entry and not on its link: Enter is handed on where it is the
      // link's, with the keys held, so Cmd and Enter open a new tab.
      if (event.key === "Enter" && link.current && !event.altKey && (withKey(event) || !open)) {
        event.preventDefault();
        const { ctrlKey, metaKey, shiftKey } = event;
        link.current.dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey }),
        );
        return;
      }
    }
    own.onKeyDown(event);
  };

  const title = renaming ? (
    <EditableName
      value={item.title}
      editing
      select="all"
      label={words.title}
      lang={item.titleLang}
      onEditingChange={(next) => {
        if (!next) setEditing(null);
      }}
      onRename={(next) => {
        commit({ type: "update", ids: [item.id], patch: { title: next } });
        return undefined;
      }}
      className="min-w-0 flex-1"
    />
  ) : (
    <>
      <UnreadWord unread={unread} id={unreadId} />
      <span
        id={titleId}
        data-slot="database-view-title"
        lang={titleLangOf(item)}
        className={cn(unread && "font-medium", !item.title && "opacity-70")}
      >
        {item.title || words.untitled}
      </span>
    </>
  );

  const face = <EntryFace item={item} time={time} room={room} title={title} />;
  const entries = (
    <ItemMenuEntries id={item.id} onRename={rename}>
      {moves ? (
        <MenuItem icon={Calendar03Icon} onClick={() => scope.setDating(item.id)}>
          {words.calendar.moveOn}
        </MenuItem>
      ) : null}
    </ItemMenuEntries>
  );

  return (
    <>
      <ContextMenu {...menu}>
        <ContextMenuTrigger
          {...own}
          ref={(node: HTMLElement | null) => {
            anchor.current = node;
            own.ref(node);
          }}
          onKeyDown={onKeyDown}
          onContextMenu={(event) => {
            // With Shift the browser's own menu of the link opens in place of the entry's (the
            // keys' event is the entry's own, with Shift and F10 as well).
            // Base UI also stops it from the document, which must not hear it then.
            if (!event.shiftKey || !link.current?.contains(event.target as Node)) return;
            event.preventBaseUIHandler();
            event.stopPropagation();
          }}
          onTouchStart={(event) => {
            // The carry's long press lifts the entry: Base UI's own long press would open the
            // menu beside it (see the board's card).
            if (!scope.takesTouch(event)) return;
            event.preventBaseUIHandler();
            event.stopPropagation();
          }}
          role="row"
          data-slot="database-view-calendar-entry"
          data-calendar-entry={scope.still ? undefined : item.id}
          data-room={room}
          data-selected={chosen ? "" : undefined}
          data-carried={scope.carried === item.id ? "" : undefined}
          {...named}
          render={<div />}
          className={cn(
            "group/card relative flex min-w-0 cursor-default touch-manipulation items-stretch select-none [-webkit-touch-callout:none]",
            optionHue[option?.color ?? "default"],
            entryCut(room),
            // Under the pointer the face takes the highlight, laid over it.
            "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-hover after:opacity-0 after:transition-opacity after:spring-snap hover:after:opacity-100 data-popup-open:after:opacity-100",
            "focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
            // Chosen: the tint on the cell, the accent's edge on a wash, both on a bare card.
            hours
              ? "data-selected:inset-ring-2 data-selected:inset-ring-accent data-selected:has-[[data-bare]:not([data-bare=false])]:bg-tint"
              : listTint,
            // While a hand carries its copy the entry keeps its place, unseen.
            "data-carried:opacity-0",
            className,
          )}
        >
          <div
            role="gridcell"
            className={cn(
              "flex min-w-0 flex-1 items-stretch",
              // A bare card's face draws an edge of its own, which lies over the entry's ring: the
              // chosen edge is a layer over the face here, whatever the face is (faint, placed).
              // In forced colours, which drop the ring, it is every chosen card's.
              hours && [
                "relative isolate rounded-[inherit] after:pointer-events-none after:absolute after:inset-0 after:z-1 after:rounded-[inherit] after:border-accent",
                "group-data-selected/card:group-has-[[data-bare]:not([data-bare=false])]/card:after:border-2 forced-colors:group-data-selected/card:after:border-2",
              ],
            )}
          >
            {item.href !== undefined && (!renaming || scope.renderEntry) ? (
              <a
                ref={link}
                href={item.href}
                data-slot="database-view-calendar-link"
                // Where the page opens records, a plain press is the entry's (`useSelection`).
                data-selection-link={open ? "" : undefined}
                // The entry is carried, not its address; and it holds the grid's one stop.
                draggable={false}
                tabIndex={-1}
                onFocus={() => anchor.current?.focus({ preventScroll: true })}
                className="flex min-w-0 flex-1 cursor-default items-stretch"
              >
                {face}
              </a>
            ) : (
              face
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>{entries}</ContextMenuContent>
      </ContextMenu>
      {moves && (
        <Popover
          open={dating}
          onOpenChange={(open) => {
            if (!open) scope.setDating(null);
          }}
        >
          <PopoverContent
            anchor={anchor}
            align="start"
            aria-label={words.calendar.moveOn}
            className="w-auto gap-2 p-2"
          >
            <DateSheet
              value={item.values[calendar.property.id]}
              time={holdsTime(calendar.property)}
              timeRequired={needsTime(calendar.property)}
              takes={scope.limited ? (at) => scope.movesTo(item, at) : undefined}
              save={(next) =>
                commit({
                  type: "update",
                  ids: [item.id],
                  patch: { values: { [calendar.property.id]: next } },
                })
              }
              onDone={() => scope.setDating(null)}
            />
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}

/**
 * The title field of a record that is being written on a day or at a time. Enter makes it and
 * opens the next field in the same place; Escape, or leaving it empty, drops it; leaving it with
 * a title makes it.
 */
export function CalendarDraft({ at, className }: { at: string; className?: string }) {
  const { create, draft, visible } = useDatabaseView(PART);
  const goOn = useNextDraft(null);
  const { calendar } = useCalendarScope();
  const words = useRecordWords();
  const byEnter = useRef(false);
  const made = useRef(false);
  const index = draft?.index ?? 0;
  return (
    <div
      // A new field after each record made, so the next title starts empty.
      key={index}
      data-slot="database-view-draft"
      className={cn(
        "flex h-6 min-w-0 items-center rounded-sm bg-surface px-1.5 text-sm text-fg inset-ring-2 inset-ring-accent",
        className,
      )}
      onClick={(event) => event.stopPropagation()}
      onKeyDownCapture={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) byEnter.current = true;
        else if (event.key === "Escape") byEnter.current = false;
      }}
    >
      <EditableName
        value=""
        editing
        select="all"
        label={words.titlePlaceholder}
        placeholder={words.titlePlaceholder}
        onEditingChange={(editing) => {
          if (editing) return;
          const next = byEnter.current && made.current;
          byEnter.current = false;
          made.current = false;
          goOn(next ? { section: CALENDAR_SECTION, index: index + 1, at } : null);
        }}
        onRename={(title) => {
          const ids = visible.map((item) => item.id);
          create(title, null, ids, ids.length, undefined, undefined, {
            [calendar.property.id]: at,
          });
          made.current = true;
          return undefined;
        }}
        className="w-full min-w-0"
      />
    </div>
  );
}
