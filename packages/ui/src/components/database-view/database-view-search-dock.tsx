"use client";

import {
  type RefObject,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { Rating } from "@/components/rating/rating";
import { RatingLabel } from "@/components/rating/rating-label";
import { starsGiven } from "@/components/rating/rating-value";
import {
  SearchDock,
  type SearchDockItem,
  type SearchDockThumb,
  type SearchDockValue,
} from "@/components/search-dock/search-dock";
import type { DockPosition } from "@/internal/dock";
import { formatNumber } from "@/lib/format";
import { alternatives } from "@/lib/shortcut";
import { useLocale } from "@/locale/locale";

import { momentOf } from "./calendar/calendar-time";
import {
  DatabaseSearchDockContext,
  DEFAULT_DOCK_KEYS,
  searchKeyOf,
  useDatabaseView,
  useRecordWords,
} from "./database-view-context";
import { formatDateValue } from "./database-view-value";
import {
  calendarOf,
  type DatabaseSection,
  isEmpty,
  optionById,
  propertyById,
  valuesOf,
} from "./model";
import { OptionChip } from "./option-chip";
import type { DatabaseItem, DatabaseOption, DatabaseProperty, DatabaseViewConfig } from "./types";

/** The matches the dock lists at most; the count says how many there are in all. */
const MATCHES = 5;

/** What stands beside a match: an option's chip, or the stars somebody gave. */
export type MatchHint =
  | { type: "option"; option: DatabaseOption }
  | { type: "rating"; value: number; max: number | undefined };

/**
 * What a match in the dock shows as its hint: its value of the property the view is grouped by, or
 * else of the first shown status, select or rating that holds one. So the order of the view's
 * properties is the page's say, and a record without stars shows what comes after them.
 */
export function matchHint(
  item: DatabaseItem,
  properties: readonly DatabaseProperty[],
  view: DatabaseViewConfig,
): MatchHint | undefined {
  const order = [view.groupBy, ...(view.shown ?? properties.map((property) => property.id))];
  for (const id of order) {
    const property = propertyById(properties, id);
    if (property?.type === "rating") {
      const value = item.values[property.id];
      if (typeof value === "number" && !isEmpty(value)) {
        return { type: "rating", value, max: property.max };
      }
    } else if (property?.type === "status" || property?.type === "select") {
      const option = optionById(property, valuesOf(item.values[property.id])[0]);
      if (option) return { type: "option", option };
    }
  }
  return undefined;
}

/** The most stars a match shows as a row; a longer one would leave a phone no room for the title. */
const ROW_OF_STARS = 5;

/**
 * The stars beside a match: the row of stars the list behind the dock shows, or, for a property
 * of more than five, „7 von 10“. How many there are decides and not the room, so one list never
 * mixes the two. Assistive tech hears the whole sentence either way.
 */
function HintStars({ value, max }: { value: number; max: number | undefined }) {
  const { tag, messages } = useLocale();
  const stars = starsGiven(value, max);
  if (stars.max <= ROW_OF_STARS) {
    return (
      <Rating
        value={value}
        max={max}
        // On the highlighted row's wash the outline of an empty star is too faint.
        className="in-data-highlighted:[--rating-empty:var(--lf-text-muted)]"
      />
    );
  }
  const given = formatNumber(stars.given ?? 0, { locale: tag, maximumFractionDigits: 2 });
  return (
    <span data-slot="database-view-hint-stars" className="text-sm text-fg-body tabular-nums">
      <span aria-hidden>{messages.rating.figure(given, stars.max)}</span>
      <span className="sr-only">
        <RatingLabel given={stars.given} max={stars.max} />
      </span>
    </span>
  );
}

/**
 * The first `limit` records as the view shows them, group by group (a record that stands in two
 * groups once): the matches in the dock stand in the order the eye finds them on the page.
 */
export function firstShown(sections: readonly DatabaseSection[], limit: number): DatabaseItem[] {
  const seen = new Set<string>();
  const found: DatabaseItem[] = [];
  for (const section of sections) {
    for (const item of section.items) {
      if (found.length === limit) return found;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      found.push(item);
    }
  }
  return found;
}

/**
 * The first `limit` matches of a calendar, in the order someone looks for them: what lies ahead
 * from today on, the nearest first, then what has gone by, the latest first, then the records
 * without a date. A calendar shows one period, so most matches are out of sight: the dock is
 * how they are reached.
 */
export function firstDated(
  items: readonly DatabaseItem[],
  property: string,
  today: string,
  limit: number,
): { item: DatabaseItem; day: string | null }[] {
  const ahead: { item: DatabaseItem; day: string; value: string }[] = [];
  const gone: { item: DatabaseItem; day: string; value: string }[] = [];
  const undated: { item: DatabaseItem; day: null }[] = [];
  for (const item of items) {
    const value = item.values[property];
    const moment = momentOf(value);
    if (!moment || typeof value !== "string") undated.push({ item, day: null });
    else (moment.day >= today ? ahead : gone).push({ item, day: moment.day, value });
  }
  // A day and a day with a time order as strings: „2026-12-17“ before „2026-12-17T09:30“.
  ahead.sort((a, b) => a.value.localeCompare(b.value));
  gone.sort((a, b) => b.value.localeCompare(a.value));
  return [...ahead, ...gone, ...undated].slice(0, limit);
}

/** Whether `element` stands in the dock's place (the dock, its key), `box` being the dock. */
function inDock(box: HTMLElement | null, element: Element | null): boolean {
  if (!element) return false;
  return box?.closest('[data-slot="search-dock-place"]')?.contains(element) ?? false;
}

/**
 * Whether `element` can be seen: the part of its box left by the window and by every ancestor
 * that clips it (a scrolling list, a board's column) is not empty, and at that part's middle the
 * page shows the element itself, not a sticky bar, a dock or a popup laid over it.
 */
function inSight(element: Element): boolean {
  const box = element.getBoundingClientRect();
  let left = Math.max(box.left, 0);
  let top = Math.max(box.top, 0);
  let right = Math.min(box.right, window.innerWidth);
  let bottom = Math.min(box.bottom, window.innerHeight);
  for (let up = element.parentElement; up && up !== document.body; up = up.parentElement) {
    const style = getComputedStyle(up);
    if (style.overflowX === "visible" && style.overflowY === "visible") continue;
    const clip = up.getBoundingClientRect();
    left = Math.max(left, clip.left);
    top = Math.max(top, clip.top);
    right = Math.min(right, clip.right);
    bottom = Math.min(bottom, clip.bottom);
  }
  if (right - left < 1 || bottom - top < 1) return false;
  const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
  return hit !== null && element.contains(hit);
}

/**
 * Who takes the keyboard when the dock lets it go with nowhere to give it back to (raised from
 * the toolbar's chip, which left as it opened, or from a pill that is gone now its search is
 * cleared): the toolbar's key, where the search lives on, while it stands in the window; else
 * the view's record in sight that had the focus last (the rows' tab stop), or the first in sight.
 * Never anything out of sight: the focus is moved without scrolling, so far down a long list the
 * key at the top would take it unseen, and the next Tab would jump the page up to it.
 */
function standInOf(box: HTMLElement | null): HTMLElement | null {
  const key = searchKeyOf(box);
  if (key && !key.closest("[inert]") && inSight(key)) return key;
  const view = box?.closest('[data-slot="database-view"]');
  if (!view) return null;
  const records = [
    ...view.querySelectorAll<HTMLElement>(
      '[data-slot="database-view-row"], [data-slot="database-view-card"], [data-calendar-entry]',
    ),
  ].filter((record) => !record.closest("[inert]") && inSight(record));
  return records.find((record) => record.tabIndex === 0) ?? records[0] ?? null;
}

/** The face of the pill the dock leaves (`box` being the dock), the key that raises it again. */
function pillOf(box: HTMLElement | null): HTMLElement | null {
  return (
    box
      ?.closest('[data-slot="search-dock-place"]')
      ?.querySelector<HTMLElement>('[data-slot="search-dock-pill-open"]') ?? null
  );
}

/**
 * Keeps where the keyboard is as the dock opens. From the dock's own place (its round key)
 * there is nowhere to go back to; a second raise while the dock is open (`open`) keeps the first.
 */
function remember(cameFrom: RefObject<HTMLElement | null>, box: HTMLElement | null, open: boolean) {
  const active = document.activeElement;
  if (active && inDock(box, active)) {
    if (!open) cameFrom.current = null;
    return;
  }
  cameFrom.current = active instanceof HTMLElement ? active : null;
}

export type DatabaseViewSearchDockProps = {
  /**
   * The keys that raise it from anywhere on the page: F and `/` unless given. One (`"/"`) or
   * several; `false` turns them off, for a page whose readers need single keys free.
   */
  shortcut?: string | readonly string[] | false;
  /**
   * Where it stands (`SearchDock`): `column` by default, as the bar of what is chosen: at the
   * window's foot across the view (clear of a `DetailPane` in it) while the view is in the
   * window, so typing down to nothing and clearing again never moves it. With that bar, put both
   * into a `DockStack`, which then decides.
   */
  position?: DockPosition;
  /** What it is cut from (`SearchDock`): the light sheet unless given. */
  ground?: "ink" | "paper";
  /**
   * The round key at the foot that raises it (`SearchDock`): on a touch screen by default, and
   * `none` where a `DatabaseViewSearchKey` stands in the toolbar.
   */
  trigger?: "coarse" | "always" | "none";
  /**
   * The small picture a match shows in its symbol's place (`SearchDockItem.thumb`), for records
   * whose look tells them apart better than their names: a file, a photo of the job. A record it
   * gives nothing for keeps the empty place, so every label starts at the same line.
   */
  thumb?: (item: DatabaseItem) => SearchDockThumb | undefined;
  /**
   * Where a search kept while the dock is closed is said, once. `pill` (the default): in the
   * dock's own pill at the foot („„tisch“ · 7 Treffer“), which stays in sight however far the
   * list is scrolled; its face raises the dock again and its cross clears the search. `chip`: in
   * a chip under the toolbar („Suche: tisch“), for a view whose toolbar stays in sight (a short
   * list, a toolbar that sticks); the dock then leaves no pill. A view without a
   * `DatabaseViewToolbar` keeps the pill either way.
   */
  keptSearch?: "pill" | "chip";
  /** Open from the start, for a still picture. */
  defaultOpen?: boolean;
  className?: string;
};

/**
 * The view's search as a dock at the foot of the window, for a list too long to scroll back to
 * the toolbar: F (or `/`) raises it from anywhere, and the records filter as it is typed into,
 * the dock counting them. Where the view opens records (`onOpen`), it lists the first matches
 * as a quick finder: the arrows move through them and Enter opens one. Beside each stands what
 * the eye knows it by, its option or its stars: of the property the view is grouped by, or else
 * of the first `status`, `select` or `rating` it shows that the record holds, so the order of
 * the view's properties (`shown`) decides which. In a calendar it lists
 * them always, each with its date, what lies ahead first: a pick shows the period its day lies
 * in and chooses the record there (and opens it where the view opens records), since most
 * matches of a calendar lie outside the period in sight. Escape clears the search
 * and closes the dock. Closed some other way (a press elsewhere, a search, an opened match) it
 * keeps the search and becomes its pill, which says it and raises the dock again or clears it;
 * with `keptSearch="chip"` the toolbar says it instead, in a chip under it („Suche: tisch“).
 * The keyboard goes back to where it was before the dock opened; raised from the pill, to the
 * pill again; and where neither is there any more (a cleared search), to the toolbar's key while
 * it is in the window, else to a record in sight, never scrolling the page.
 *
 * Put `DatabaseViewSearchKey` in the toolbar where `DatabaseViewSearch` would stand, and this
 * inside the `DatabaseView`, after the content; with a `DatabaseViewSelectionBar`, both into a
 * `DockStack`, the dock first. A view searches in one form, the dock or
 * the field (`DatabaseViewSearch`), not both; and one dock on a page, as two would both answer
 * to F.
 */
export function DatabaseViewSearchDock({
  shortcut,
  position,
  ground,
  trigger,
  thumb,
  keptSearch = "pill",
  defaultOpen = false,
  className,
}: DatabaseViewSearchDockProps) {
  const {
    query,
    setQuery,
    visible,
    sections,
    open: openRecord,
    loading,
    properties,
    view,
    look,
    calendar,
    setSelected,
  } = useDatabaseView("DatabaseViewSearchDock");
  const { tag } = useLocale();
  // A calendar's matches are listed whether or not the view opens records: most lie in another
  // period, and a pick shows the period of the one picked.
  const dated = view.type === "calendar" ? calendarOf(properties, view) : null;
  const datedBy = dated?.property.id ?? null;
  const host = useContext(DatabaseSearchDockContext);
  const setDock = host?.setDock;
  const words = useRecordWords();
  const [open, setOpen] = useState(defaultOpen);
  const keys = shortcut === false ? [] : alternatives(shortcut ?? DEFAULT_DOCK_KEYS);
  const keysId = keys.join(" ");
  const box = useRef<HTMLDivElement>(null);
  // Read by `raise`, which stays one function for good.
  const isOpen = useRef(open);
  useLayoutEffect(() => {
    isOpen.current = open;
  });

  // The pill says a kept search where the page asks for it, or where no toolbar could.
  const pill = keptSearch === "pill" || !host?.chipped;

  // Where the keyboard was before the dock opened, by any way: its keys, its round key or pill,
  // the toolbar's key or chip. Escape, a search and an opened match give it back there, always
  // from here: the dock's own memory is only set by its own ways of opening, and goes stale.
  const cameFrom = useRef<HTMLElement | null>(null);
  // Settled after the commit that closes the dock or clears the search, once the pill is there
  // again (it is inert while the dock is open) and the list shows what the search left.
  // `toPill`: the pill takes the focus. `handOver`: the stand-in (`standInOf`) does.
  // `afterClear`: the pill's cross had it, and the stand-in takes it if the search was cleared.
  const toPill = useRef(false);
  const handOver = useRef(false);
  const afterClear = useRef(false);
  const giveBack = (kept: boolean) => {
    const back = cameFrom.current;
    cameFrom.current = null;
    if (back?.isConnected && !back.closest("[inert]")) {
      back.focus({ preventScroll: true });
      return;
    }
    // Raised from the pill (the dock's own place, so nothing was remembered), the search goes
    // back into it: the pill it came from takes the focus.
    if (back === null && pill && kept) {
      toPill.current = true;
      return;
    }
    // Raised by the toolbar's chip, which leaves as the dock opens, or from the pill of a
    // search that is now cleared: a stand-in takes it. A chip on its way out is still there,
    // but inert: the stand-in takes it as well.
    handOver.current = true;
  };
  // After every commit: each flag is asked once, by the commit that follows its setting. The
  // pill's cross also asks whether the search is cleared: a page that holds the query may refuse
  // it, and the next words typed must not move the focus. The focus is moved only while it is
  // still the dock's (in its place, or let go to the page's body): a match opened into a dialog
  // or a drawer that took it in the same commit keeps it.
  useLayoutEffect(() => {
    const active = document.activeElement;
    const ours = active === null || active === document.body || inDock(box.current, active);
    const pillNow = ours && toPill.current && !open;
    const standNow = ours && (handOver.current || (afterClear.current && query.trim() === ""));
    toPill.current = false;
    handOver.current = false;
    afterClear.current = false;
    if (pillNow) {
      pillOf(box.current)?.focus({ preventScroll: true });
      return;
    }
    if (!standNow) return;
    const stand = standInOf(box.current);
    if (stand) stand.focus({ preventScroll: true });
    else {
      const active = document.activeElement;
      if (active instanceof HTMLElement && inDock(box.current, active)) active.blur();
    }
  });

  // Raised by the toolbar's parts: seen and in reach in this very commit, so the focus can go
  // in within the press and a phone raises its keyboard. Reads only refs: one function for good.
  const raise = useCallback(() => {
    remember(cameFrom, box.current, isOpen.current);
    flushSync(() => setOpen(true));
    box.current
      ?.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]')
      ?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    setDock?.({ keys: keysId === "" ? [] : keysId.split(" "), open, raise, keptSearch });
  }, [setDock, keysId, open, raise, keptSearch]);
  useLayoutEffect(() => () => setDock?.(null), [setDock]);

  const value = useMemo<SearchDockValue>(() => ({ text: query, tokens: [] }), [query]);

  const items = useMemo<SearchDockItem[] | undefined>(() => {
    if (query.trim() === "") return undefined;
    if (datedBy !== null) {
      return firstDated(visible, datedBy, calendar.today, MATCHES).map(({ item, day }) => {
        const title = item.title.trim();
        return {
          value: item.id,
          label: title || words.untitled,
          lang: title ? item.titleLang : undefined,
          thumb: thumb?.(item),
          // When it is: what tells two appointments of one name apart, and where a pick leads.
          detail:
            day === null ? (
              <span className="text-sm text-fg-muted">{words.calendar.undated}</span>
            ) : (
              <span className="text-sm text-fg-muted tabular-nums">
                {formatDateValue(String(item.values[datedBy]), tag)}
              </span>
            ),
          action: day === null ? undefined : words.calendar.show,
        };
      });
    }
    if (openRecord === null) return undefined;
    return firstShown(sections, MATCHES).map((item) => {
      const hint = matchHint(item, properties, view);
      const title = item.title.trim();
      return {
        value: item.id,
        label: title || words.untitled,
        // The stand-in for no title is the page's word.
        lang: title ? item.titleLang : undefined,
        thumb: thumb?.(item),
        detail:
          hint?.type === "rating" ? (
            <HintStars value={hint.value} max={hint.max} />
          ) : hint ? (
            <OptionChip option={hint.option} look={look.chips} />
          ) : undefined,
        action: words.open,
      };
    });
  }, [
    openRecord,
    query,
    sections,
    properties,
    view,
    look.chips,
    words,
    thumb,
    datedBy,
    visible,
    calendar.today,
    tag,
  ]);

  const pick = (id: string) => {
    if (datedBy === null) {
      openRecord?.(id);
      return;
    }
    // In a calendar a pick leads to the record: the period its day lies in is shown and the
    // record is chosen there, so the eye finds it. Where the view opens records, it opens too.
    const day = momentOf(visible.find((item) => item.id === id)?.values[datedBy])?.day;
    if (day !== undefined) calendar.setDate(day);
    setSelected([id]);
    openRecord?.(id);
  };

  return (
    <SearchDock
      ref={box}
      value={value}
      onValueChange={(next, { reason }) => {
        // The pill's cross, with the keyboard on it (the dock is closed): the pill leaves, and
        // the stand-in takes the keyboard, as the toolbar's key does from the chip's cross.
        if (reason === "clear" && !open && inDock(box.current, document.activeElement)) {
          afterClear.current = true;
        }
        setQuery(next.text);
        // One Escape clears the search and closes the dock (the dock alone would only clear).
        if (reason === "escape") {
          giveBack(false);
          setOpen(false);
        }
      }}
      open={open}
      onOpenChange={(next, { reason }) => {
        // Told within the dock's own opening, before the focus moves in.
        if (next) remember(cameFrom, box.current, false);
        // A press elsewhere leaves the focus where it went. Within an Escape, a search or a pick
        // the dock first hands it to its stale memory, which blurs the field and reports a
        // focus-out before the real reason: the memory here outlives that, and the next opening
        // writes it anew.
        else if (reason !== "focus-out") giveBack(reason !== "escape" && query.trim() !== "");
        setOpen(next);
      }}
      items={items}
      onItemPick={(item) => pick(item.value)}
      count={visible.length}
      busy={loading}
      shortcut={keys}
      // The search is said once while the dock is closed: in the pill, or in the toolbar's chip
      // where the page asks for it (`keptSearch`); and no round key beside the toolbar's own.
      pill={pill}
      trigger={trigger ?? (host?.keyed ? "none" : "coarse")}
      position={position}
      ground={ground}
      placeholder={words.searchPlaceholder}
      words={{ found: words.hits }}
      aria-label={words.search}
      className={className}
    />
  );
}
