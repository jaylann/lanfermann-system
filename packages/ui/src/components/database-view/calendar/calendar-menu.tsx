"use client";

import {
  type ReactNode,
  type RefObject,
  type TouchEvent as ReactTouchEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/context-menu/context-menu";
import { MenuSeparator } from "@/components/menu/menu";
import { listGroupLabel } from "@/internal/popup";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { holdsEntries } from "../item-menu";
import type { DatabaseProperty } from "../types";
import { startAt, startOn, type TakesDate } from "./calendar-rules";
import { type CalendarLanding, landingUnder } from "./calendar-scope";
import { rowOfTime } from "./calendar-slots";
import { momentOf } from "./calendar-time";
import { clockTime, fullDay, shortDay } from "./calendar-words";

/** An empty place: what a press there would write a record on, and where that would stand. */
type EmptyPlace = { at: string; landing: CalendarLanding };

/** What stands on a day with a press, a menu or a field of its own. */
const TAKEN = [
  '[data-slot="database-view-calendar-entry"]',
  '[data-slot="database-view-calendar-more"]',
  '[data-slot="database-view-draft"]',
].join();

/** The boxes that stand for a day or its hours. */
const PLACES =
  "[data-calendar-column], [data-calendar-day], [data-calendar-list], [data-calendar-head]";

/**
 * What lies under a point, for its place. A key's touch target reaches past the key (`touch-target`)
 * and so into the next day, whose press it takes at the edge; the menu names what it is about, so
 * it goes by the day the point is in. A key's event has its point on the element in focus.
 */
function elementUnder(target: Element, x: number, y: number): Element {
  const holds = (place: Element) => {
    const { left, right, top, bottom } = place.getBoundingClientRect();
    return x >= left && x < right && y >= top && y < bottom;
  };
  const pressed = target.closest(PLACES);
  if (!pressed || holds(pressed)) return target;
  // By the place each belongs to: a round corner is not hit itself, the key over it is.
  const under = document.elementsFromPoint(x, y).find((each) => {
    const place = each.closest(`${PLACES}, ${TAKEN}`);
    return place && holds(place);
  });
  return under ?? target;
}

/** A finger held this long opens the menu, as it does on every `ContextMenu`. */
const LONG_PRESS_MS = 500;
/** How far it may wander meanwhile, in px: further, it scrolls. */
const PRESS_TOLERANCE = 10;

/**
 * The empty place under a point, or `null`: on what stands on a day, beside the days, and where
 * nothing may be written. It is the place a press there writes on (`startAt`); on a day's name
 * what its „+“ and N begin with (`startOn`), and beside a card, where a press does nothing, the
 * quarter hour.
 */
function placeUnder(
  pressed: Element,
  clientX: number,
  clientY: number,
  property: DatabaseProperty,
  takes: TakesDate,
): EmptyPlace | null {
  // First by what was pressed: an entry held at a day's edge stays the entry's, though the finger
  // has slipped over it.
  if (pressed.closest(TAKEN)) return null;
  const target = elementUnder(pressed, clientX, clientY);
  if (target.closest(TAKEN)) return null;
  const named = target.closest<HTMLElement>("[data-calendar-head]")?.dataset.calendarHead;
  if (named !== undefined) {
    const at = startOn(property, named, takes);
    const time = momentOf(at)?.time ?? null;
    const row = time === null ? null : rowOfTime(time);
    return at === null ? null : { at, landing: { day: named, row, strip: row === null } };
  }
  // The list under a phone's month is the picked day's, but nothing is carried on to it.
  const listed = target.closest<HTMLElement>("[data-calendar-list]")?.dataset.calendarList;
  const landing =
    listed === undefined ? landingUnder(target, clientY) : { day: listed, row: null, strip: false };
  const at = landing && startAt(property, landing, takes);
  return landing && at !== null ? { at, landing } : null;
}

/** The page's entries, a part of its own so that they are asked for only while the menu stands. */
function PlaceEntries({ at, entriesAt }: { at: string; entriesAt: (at: string) => ReactNode }) {
  return entriesAt(at);
}

export type UseCalendarMenuOptions = {
  /** The calendar's box: what is pressed in it is asked for its place. */
  root: RefObject<HTMLElement | null>;
  /** The page's entries for a day or a moment; none where it gives no menu or makes no records. */
  entriesAt: ((at: string) => ReactNode) | undefined;
  property: DatabaseProperty;
  /** Whether a record may be made at a day or a moment. */
  takes: TakesDate;
  /** The day the calendar shows, which takes the focus where the place has gone out of sight. */
  shown: string;
};

/**
 * The page's menu of an empty place: by a right click, a finger held still, and the menu key or
 * Shift and F10 on a day's number. Where a record may not be made, or the page has no entries
 * for the place, nothing opens and the browser's own menu is left alone.
 *
 * One menu for the whole calendar, beside it and not around it: React hands a trigger around it
 * what is pressed in every popover opened from an entry as well. So the press is read here and
 * handed to the menu's trigger, which draws nothing. A finger held on an entry is the carry's
 * (`use-calendar-drag.tsx`), one that moves on scrolls, and what a finger held here has opened,
 * its lifting does not press.
 */
export function useCalendarMenu({
  root,
  entriesAt,
  property,
  takes,
  shown,
}: UseCalendarMenuOptions): {
  /** The place whose menu is open, to be marked. */
  asked: CalendarLanding | null;
  /** The menu, to be drawn in the calendar's box. */
  node: ReactNode;
  /** For the box around the days: a finger on a place with a menu is not also the page's. */
  onTouchStart: (event: ReactTouchEvent<HTMLElement>) => void;
} {
  const { tag } = useLocale();
  const trigger = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  /** The day's number or the strip that had the focus as a key opened the menu on it. */
  const home = useRef<HTMLElement | null>(null);
  const [place, setPlace] = useState<EmptyPlace | null>(null);
  const [open, setOpen] = useState(false);

  /** The place under a point, where the page has entries for it. */
  const offeredUnder = (target: Element, x: number, y: number): EmptyPlace | null => {
    const found = placeUnder(target, x, y, property, takes);
    return found && holdsEntries(entriesAt?.(found.at)) ? found : null;
  };
  // On a page that lives its place may be taken or its entries gone while the menu is open, which
  // then closes, and does not come back by itself (as the date sheet of a record does not).
  if (open && !(place && takes(place.at) && holdsEntries(entriesAt?.(place.at)))) setOpen(false);

  /** Opens the menu of the place under a point. `false` where there is none. */
  const openAt = (target: Element, x: number, y: number): boolean => {
    const found = offeredUnder(target, x, y);
    if (!found) return false;
    const active = document.activeElement;
    home.current = active instanceof HTMLElement && active === target ? active : null;
    setPlace(found);
    trigger.current?.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y }),
    );
    return true;
  };
  const latest = useRef(openAt);
  useLayoutEffect(() => {
    latest.current = openAt;
  });

  const given = entriesAt !== undefined;
  useEffect(() => {
    const box = root.current;
    if (!box || !given) return;
    /** The finger on the calendar, until it moves on: where it is, and whether it has opened. */
    let press: { x: number; y: number; timer: number; opened: boolean } | null = null;
    const giveUp = () => {
      if (press) window.clearTimeout(press.timer);
      press = null;
    };

    const onContextMenu = (event: MouseEvent) => {
      const { target } = event;
      if (!(target instanceof Element) || target === trigger.current) return;
      // Android's own long press comes with ours, before or after it.
      if (!press?.opened && !latest.current(target, event.clientX, event.clientY)) return;
      if (press) {
        window.clearTimeout(press.timer);
        press.opened = true;
      }
      event.preventDefault();
      event.stopPropagation();
    };
    const onTouchStart = (event: TouchEvent) => {
      giveUp();
      const { target } = event;
      const [touch, second] = event.touches;
      if (!touch || second || !(target instanceof Element)) return;
      const { clientX: x, clientY: y } = touch;
      const held = { x, y, timer: 0, opened: false };
      held.timer = window.setTimeout(() => {
        held.opened = target.isConnected && latest.current(target, x, y);
      }, LONG_PRESS_MS);
      press = held;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!press) return;
      // The menu stands: the calendar stays under it.
      if (press.opened) {
        if (event.cancelable) event.preventDefault();
        return;
      }
      const touch = event.touches[0];
      const far =
        !touch || Math.hypot(touch.clientX - press.x, touch.clientY - press.y) > PRESS_TOLERANCE;
      if (far) giveUp();
    };
    const onTouchEnd = (event: TouchEvent) => {
      // No click follows: it would open the day, or press the entry of the menu under the finger.
      if (press?.opened && event.cancelable) event.preventDefault();
      giveUp();
    };

    box.addEventListener("contextmenu", onContextMenu);
    box.addEventListener("touchstart", onTouchStart, { passive: true });
    box.addEventListener("touchmove", onTouchMove, { passive: false });
    box.addEventListener("touchend", onTouchEnd);
    box.addEventListener("touchcancel", giveUp);
    return () => {
      giveUp();
      box.removeEventListener("contextmenu", onContextMenu);
      box.removeEventListener("touchstart", onTouchStart);
      box.removeEventListener("touchmove", onTouchMove);
      box.removeEventListener("touchend", onTouchEnd);
      box.removeEventListener("touchcancel", giveUp);
    };
  }, [root, given]);

  /** A day's number in sight. The days beside those shown are drawn as well, inert. */
  const numberOf = (day: string) =>
    root.current?.querySelector<HTMLElement>(
      `[data-calendar-day-key="${CSS.escape(day)}"]:not([inert] *)`,
    );
  /**
   * Back to the day: where a key had opened the menu, else to the day's number, and where the page
   * has moved the calendar on meanwhile, to the day now shown.
   */
  const focusDay = () => {
    const active = document.activeElement;
    // An entry has opened something of the page's, which has taken the focus.
    if (active !== document.body && !popup.current?.contains(active)) return false;
    const from = home.current;
    if (from?.isConnected && !from.closest("[inert]")) return from;
    return numberOf(place?.landing.day ?? "") ?? numberOf(shown) ?? true;
  };

  const time = momentOf(place?.at)?.time ?? null;
  const named = (day: string) => (time === null ? day : `${day}, ${clockTime(time, tag)}`);
  return {
    asked: open && place ? place.landing : null,
    onTouchStart: (event) => {
      // As Base UI's own triggers do, so a menu of the page's around the calendar stays shut.
      const touch = event.touches.item(0);
      if (touch && offeredUnder(event.target as Element, touch.clientX, touch.clientY)) {
        event.stopPropagation();
      }
    },
    node: entriesAt ? (
      <ContextMenu open={open} onOpenChange={setOpen}>
        <ContextMenuTrigger ref={trigger} hidden />
        <ContextMenuContent
          ref={popup}
          aria-label={place ? named(fullDay(place.landing.day, tag)) : undefined}
          finalFocus={focusDay}
        >
          {place && (
            <>
              {/* Which day, and what time: under a finger the sheet lies over the place itself.
                  It is the menu's name to a screen reader, and so said once. */}
              <div
                aria-hidden
                data-slot="database-view-calendar-place"
                className={cn(listGroupLabel, "whitespace-nowrap")}
              >
                {named(shortDay(place.landing.day, tag))}
              </div>
              {/* Two muted lines in a row read as one: a line between, where the page's entries
                  begin with a heading of their own. */}
              <MenuSeparator
                aria-hidden
                className="hidden [&:has(+[role=group]>[data-slot=menu-group-label]:first-child)]:block"
              />
              <PlaceEntries at={place.at} entriesAt={entriesAt} />
            </>
          )}
        </ContextMenuContent>
      </ContextMenu>
    ) : null,
  };
}
