"use client";

import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { usePlatform } from "@/components/shortcut/shortcut";
import { useToday } from "@/internal/today";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { daysInSight, isDay, monthFrom, monthWeeks, weekFrom } from "./calendar/calendar-time";
import {
  allAbilities,
  type DatabaseDraft,
  type DatabaseSearchDock,
  DatabaseSearchDockContext,
  type DatabaseSearchDockPart,
  DatabaseViewContext,
  type DatabaseViewLook,
  type DatabaseViewState,
  defaultLook,
} from "./database-view-context";
import {
  applyChange,
  patchView,
  placeAt,
  propertyById,
  reflects,
  sectionsOf,
  valuesForNew,
  visibleItems,
} from "./model";
import { runRowShortcut } from "./row-actions";
import type {
  DatabaseChange,
  DatabaseGroup,
  DatabaseItem,
  DatabaseProperty,
  DatabaseRowAction,
  DatabaseValue,
  DatabaseViewAbilities,
  DatabaseViewConfig,
} from "./types";

export type DatabaseViewProps = Omit<
  ComponentProps<"div">,
  "children" | "defaultValue" | "onChange" | "aria-label"
> & {
  /** What the records are, for assistive tech: „Aufträge“. */
  "aria-label": string;
  /** The columns every record has. */
  properties: readonly DatabaseProperty[];
  /** The records, where the page keeps them (with `onItemsChange`). */
  items?: readonly DatabaseItem[];
  /** The records at first, where the view keeps them. */
  defaultItems?: readonly DatabaseItem[];
  /**
   * Called with the records as they are after a change, and the change itself: set the first,
   * save the second. It may return a promise: the change shows at once and stays while the page
   * saves; a promise that fails takes it back, and the view says so. Where the page keeps the
   * records, a change it does not write into `items` (and returns no promise for) is taken back.
   */
  onItemsChange?: (items: DatabaseItem[], change: DatabaseChange) => void | Promise<unknown>;
  /**
   * The ways to look at the records, in the order of the switch. What is changed in them from
   * the toolbar (a sort, a filter, the grouping) is kept by the view and handed to
   * `onViewsChange`; new `views` from the page replace it.
   */
  views: readonly DatabaseViewConfig[];
  onViewsChange?: (views: DatabaseViewConfig[]) => void;
  /** The id of the view that is shown, where the page keeps it (with `onViewChange`). */
  view?: string;
  defaultView?: string;
  onViewChange?: (id: string) => void;
  /**
   * The chosen records' ids, where the page keeps them (with `onSelectedChange`). Ids that are
   * not among the records count as not chosen, without a call to `onSelectedChange`: a record the
   * page takes away (archived) drops out of what is chosen, and one that comes back (an undo)
   * is chosen again, until the selection next changes. A page that keeps them and takes records
   * away takes their ids out of `selected` itself, or its own count stays as it was.
   */
  selected?: readonly string[];
  /** The chosen records' ids at first, where the view keeps them; the same rule as `selected`. */
  defaultSelected?: readonly string[];
  onSelectedChange?: (ids: string[]) => void;
  /** What is typed into the search, where the page keeps it (with `onQueryChange`). */
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /**
   * Opens a record: its details beside the view (`DatabaseViewDetails` in a `DetailPane`), or
   * its own page. Enter, a double click, „Öffnen“ in its menu, and a tap on a touch screen.
   */
  onOpen?: (id: string) => void;
  /**
   * What a plain click on a record does with a mouse. `doubleClick` (the default): one click
   * chooses it, as a file manager does, and a double click or Enter opens it. `click`: one click
   * opens it (`onOpen`: a dialog, its page, whatever the page does there), and choosing is left
   * to a click with Cmd, Ctrl or Shift held and to the record's mark. For records that are
   * looked at far more often than they are chosen: the entries of a calendar. A touch screen
   * opens on a tap either way; without `onOpen` a click always chooses.
   */
  openOn?: "doubleClick" | "click";
  /** The records are on their way: the views show their shapes. */
  loading?: boolean;
  /** Values every new record starts with, beside its group's. */
  newItemValues?: Readonly<Record<string, DatabaseValue>>;
  /** Makes the id of a new record, and of a new view. A random one unless given. */
  createId?: () => string;
  /**
   * The looks a page may set (`DatabaseViewLook`): `{ chips: "dot" }` for quiet option chips;
   * the others are switches still open to choice.
   */
  look?: Partial<DatabaseViewLook>;
  /**
   * What people may do beside changing values (`DatabaseViewAbilities`), all of it unless
   * turned off: `can={{ create: false, delete: false }}` for records made and erased elsewhere.
   * Views are made and edited in the switch only where the page keeps them (`onViewsChange`).
   */
  can?: DatabaseViewAbilities;
  /**
   * The page's own entries in a record's menus (its ⋯ key, its context menu, a long press),
   * before the view's own (open, rename, duplicate, delete), with a line between. `ids` are the
   * records the menu is about: the one it was opened on, or every chosen one where it was opened
   * on one of them. Write them as `MenuItem`s (they close the menu when pressed), with
   * `shortcut` for a key the page binds itself. Return them directly, or `null` where there are
   * none for these records (an empty fragment counts as none as well): a component of the page's
   * that draws nothing would leave the line before the view's own entries standing alone.
   */
  itemMenu?: (ids: string[]) => ReactNode;
  /**
   * The page's actions on a record, as data (`DatabaseRowAction`): keys before a row's ⋯ under
   * the pointer or the keyboard's focus, laid over its last value (the date), which fades out
   * under them, entries at the top of its menus (on a touch screen the only way to them), and
   * single letters on a focused row. One or two, the most frequent: an inbox's
   * „Als gelesen markieren“ and „Archivieren“. With several records chosen, a menu or a letter
   * offers the actions of the record it is on and hands each the ids of all that are chosen
   * (`DatabaseRowAction.onAction`).
   */
  rowActions?: (item: DatabaseItem) => readonly DatabaseRowAction[];
  /**
   * For a calendar view: the day whose month, week or day is shown, as an ISO day
   * (`"2026-12-21"`), where the page keeps it (with `onCalendarDateChange`), in its address for
   * one. Today unless given. The span and the date property are the view's (`calendar` in its
   * `DatabaseViewConfig`) and reach the page with the views (`onViewsChange`). It is a day in
   * sight, not the period's first: a week that two fingers moved by two days shows Wednesday
   * to Tuesday, and which day it starts on is the view's to keep.
   */
  calendarDate?: string;
  /** The day a calendar shows at first, where the view keeps it. Today unless given. */
  defaultCalendarDate?: string;
  onCalendarDateChange?: (day: string) => void;
  /**
   * Called with the first and the last day a calendar draws, once it stands and whenever they
   * change (another period, another span): the window a page loads its records for. A month
   * is the rows of weeks its box has in sight, which a scroll moves week by week (so they may
   * be the end of one month and the start of the next); a week is the seven days in sight,
   * from whichever weekday they start on, and changes with every day two fingers move it.
   */
  onCalendarRangeChange?: (from: string, to: string) => void;
  /**
   * The day that counts as today, as an ISO day. The reader's unless given: pass it where the
   * calendar is drawn on a server, or its first paint has no today and shows no period.
   */
  today?: string;
  /**
   * The time it is, as a moment on the records' clock (`"2026-12-21T10:40"`): where a calendar's
   * line of now stands. The reader's clock unless given; a page whose records live in another
   * zone than its readers gives its own and keeps it going.
   */
  now?: string;
  /** The toolbar, the views, the bar of what is chosen. */
  children: ReactNode;
};

type Pending = { id: number; change: DatabaseChange; settled: boolean };

const randomId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

/** What the same words said twice end in, so they are read again. */
const NO_BREAK = String.fromCharCode(0xa0);

const noActions = (): readonly DatabaseRowAction[] => [];

/** The view shown where none is configured. */
const NO_VIEW: DatabaseViewConfig = { id: "", label: "", type: "list" };

/**
 * A set of records seen as a list, a board or a table, as Notion shows a database: the same
 * records, one switch between their views. Rows and cards are chosen as files are (a click, Cmd,
 * Shift, the arrows), opened with Enter or a double click, renamed in place (F2), changed through
 * the chips of their values, and moved by dragging a card into another column (or Alt and the
 * arrows). „Neu“ at a group's foot writes a new record in place; Enter there starts the next.
 *
 * Compose it from its parts:
 *
 *   <DatabaseView aria-label="Aufträge" properties={…} items={…} onItemsChange={…} views={…}>
 *     <DatabaseViewToolbar>
 *       <DatabaseViewSwitch />
 *       <DatabaseViewFilter /> <DatabaseViewSort /> <DatabaseViewOptions />
 *       <DatabaseViewSearch /> <DatabaseViewNew />
 *     </DatabaseViewToolbar>
 *     <DatabaseViewContent />
 *     <DatabaseViewSelectionBar />
 *   </DatabaseView>
 *
 * For a long list, search in a dock at the foot instead (F or `/` raises it from anywhere):
 * `DatabaseViewSearchKey` where `DatabaseViewSearch` stood, and `DatabaseViewSearchDock` with
 * the bar in a `DockStack` (`position="sticky"`).
 *
 * The page keeps the records: it sets what `onItemsChange` hands it and saves the change, whose
 * neighbours (`place.after`, `place.before`) give a server what it needs for a rank. Name the
 * records in the plural for `aria-label`, and the views by what they show („Board“, „Liste“,
 * „Meine Aufträge“).
 */
export function DatabaseView({
  "aria-label": label,
  properties,
  items: itemsProp,
  defaultItems = [],
  onItemsChange,
  views: viewsProp,
  onViewsChange,
  view: viewProp,
  defaultView,
  onViewChange,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  onOpen,
  openOn = "doubleClick",
  loading = false,
  newItemValues,
  createId,
  look: lookProp,
  can: canProp,
  itemMenu,
  rowActions,
  calendarDate,
  defaultCalendarDate,
  onCalendarDateChange,
  onCalendarRangeChange,
  today: todayProp,
  now,
  className,
  onKeyDown,
  children,
  ...props
}: DatabaseViewProps) {
  const { tag, messages } = useLocale();
  const words = messages.databaseView;
  const platform = usePlatform();

  // The records: the page's, with the changes it has not written in yet laid over them, or the
  // view's own.
  const [own, setOwn] = useState<readonly DatabaseItem[]>(defaultItems);
  const controlled = itemsProp !== undefined;
  const base = itemsProp ?? own;
  const [pending, setPending] = useState<readonly Pending[]>([]);
  // A change leaves the overlay once the records show it or the page has answered for it.
  // Compared while rendering, as React asks for state that follows a prop.
  const live = pending.filter(
    (entry) => !entry.settled && !reflects(base, entry.change, properties),
  );
  const overlay = live.length === pending.length ? pending : live;
  if (overlay !== pending) setPending(overlay);
  const items = useMemo(
    () =>
      overlay.reduce<readonly DatabaseItem[]>(
        (acc, entry) => applyChange(acc, entry.change, properties),
        base,
      ),
    [base, overlay, properties],
  );

  // The views: kept here, so the toolbar can change them; new ones from the page replace them.
  const [views, setViews] = useState(viewsProp);
  const [givenViews, setGivenViews] = useState(viewsProp);
  if (givenViews !== viewsProp) {
    setGivenViews(viewsProp);
    setViews(viewsProp);
  }
  const [ownViewId, setOwnViewId] = useState(defaultView ?? viewsProp[0]?.id ?? "");
  const viewId = viewProp ?? ownViewId;
  const view = useMemo(
    () => views.find((entry) => entry.id === viewId) ?? views[0] ?? NO_VIEW,
    [views, viewId],
  );

  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const query = queryProp ?? ownQuery;

  const [ownSelected, setOwnSelected] = useState<readonly string[]>(defaultSelected);
  const selectedIds = selectedProp ?? ownSelected;
  // Only records that are there: one the page takes away (archived by its own action) is no
  // longer chosen, and no action is handed its id.
  const chosen = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selected = useMemo(() => {
    if (chosen.size === 0) return chosen;
    const present = new Set(items.map((item) => item.id));
    // The same set while nothing chosen has gone, so what reads it is not recomputed.
    return selectedIds.every((id) => present.has(id))
      ? chosen
      : new Set(selectedIds.filter((id) => present.has(id)));
  }, [chosen, selectedIds, items]);

  // Records made here stay in sight whatever the search and the filters say, until those
  // change: a record does not vanish under the hand that wrote it.
  const [kept, setKept] = useState<ReadonlySet<string>>(() => new Set());
  const keptFor = `${view.id}\n${query}\n${JSON.stringify(view.filters ?? [])}`;
  const [keptKey, setKeptKey] = useState(keptFor);
  if (keptKey !== keptFor) {
    setKeptKey(keptFor);
    if (kept.size > 0) setKept(new Set());
  }

  const visible = useMemo(
    () => visibleItems(items, properties, view, query, kept, tag),
    [items, properties, view, query, kept, tag],
  );
  const { sections, hidden } = useMemo(
    () => sectionsOf(visible, properties, view, { keepEmpty: true }),
    [visible, properties, view],
  );
  const groupProperty = propertyById(properties, view.groupBy);

  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<DatabaseDraft | null>(null);

  // One polite region says what happened. The same words twice end in a no-break space the
  // second time, so they are read again.
  const [said, setSaid] = useState("");
  const announce = useCallback((text: string) => {
    setSaid((last) => (last === text ? `${text}${NO_BREAK}` : text));
  }, []);

  // The latest of everything a callback made once reads.
  const latest = useRef({ items, controlled, onItemsChange, properties, words });
  useLayoutEffect(() => {
    latest.current = { items, controlled, onItemsChange, properties, words };
  });
  const counter = useRef(0);

  const settle = useCallback((id: number) => {
    setPending((list) =>
      list.some((entry) => entry.id === id && !entry.settled)
        ? list.map((entry) => (entry.id === id ? { ...entry, settled: true } : entry))
        : list,
    );
  }, []);

  const commit = useCallback(
    (change: DatabaseChange) => {
      const now = latest.current;
      const next = applyChange(now.items, change, now.properties);
      // A second change in the same moment (a keyboard step after a step) builds on this one.
      now.items = next;
      const id = (counter.current += 1);
      if (now.controlled) setPending((list) => [...list, { id, change, settled: false }]);
      else setOwn(next);
      let answer: void | Promise<unknown>;
      try {
        answer = now.onItemsChange?.(next, change);
      } catch {
        settle(id);
        announce(now.words.refused);
        return;
      }
      if (!now.controlled) return;
      if (answer && typeof answer === "object" && "then" in answer) {
        answer.then(
          () => settle(id),
          () => {
            settle(id);
            announce(latest.current.words.refused);
          },
        );
      } else {
        // The page answered at once: a frame later the records show the change, or it was not
        // taken and goes back.
        requestAnimationFrame(() => requestAnimationFrame(() => settle(id)));
      }
    },
    [announce, settle],
  );

  const setSelected = useCallback(
    (ids: readonly string[]) => {
      if (sameIds(ids, selectedIds)) return;
      if (selectedProp === undefined) setOwnSelected(ids);
      onSelectedChange?.([...ids]);
    },
    [selectedIds, selectedProp, onSelectedChange],
  );

  const create = useCallback(
    (
      title: string,
      group: DatabaseGroup | null,
      sectionIds: readonly string[],
      index: number,
      copied?: DatabaseItem["values"],
      titleLang?: string,
      extra?: DatabaseItem["values"],
    ) => {
      const id = createId?.() ?? randomId();
      const values = {
        ...(copied ?? valuesForNew(properties, view, group, newItemValues)),
        ...extra,
      };
      const item: DatabaseItem = { id, title, values };
      if (titleLang !== undefined) item.titleLang = titleLang;
      commit({ type: "create", item, place: placeAt(sectionIds, index) });
      setKept((old) => new Set(old).add(id));
      return id;
    },
    [commit, createId, newItemValues, properties, view],
  );

  const createViewId = useCallback(() => createId?.() ?? randomId(), [createId]);

  const setView = useCallback(
    (id: string) => {
      if (viewProp === undefined) setOwnViewId(id);
      setDraft(null);
      setEditing(null);
      onViewChange?.(id);
    },
    [viewProp, onViewChange],
  );

  const writeViews = useCallback(
    (next: readonly DatabaseViewConfig[], show?: string) => {
      setViews(next);
      onViewsChange?.([...next]);
      if (show === undefined) return;
      if (show !== view.id) {
        setView(show);
        return;
      }
      // The view shown, laid out anew: what was being written has no place to stand in it.
      setDraft(null);
      setEditing(null);
    },
    [onViewsChange, setView, view.id],
  );

  const updateView = useCallback(
    (patch: Partial<Omit<DatabaseViewConfig, "id">>) =>
      // Laid out anew, the view is drawn anew, as a switch draws another.
      writeViews(
        patchView(views, view.id, patch),
        patch.type !== undefined && patch.type !== view.type ? view.id : undefined,
      ),
    [views, view.id, view.type, writeViews],
  );

  const setQuery = useCallback(
    (next: string) => {
      if (queryProp === undefined) setOwnQuery(next);
      onQueryChange?.(next);
    },
    [queryProp, onQueryChange],
  );

  // The search dock, where the page put one: the toolbar's key and chip reach it here.
  const [dock, setDock] = useState<DatabaseSearchDock | null>(null);
  // Counted, not flagged: a page may hold two keys (one per breakpoint) and drop one.
  const [parts, setParts] = useState({ key: 0, chips: 0 });
  const attach = useCallback((part: DatabaseSearchDockPart) => {
    setParts((now) => ({ ...now, [part]: now[part] + 1 }));
    return () => setParts((now) => ({ ...now, [part]: now[part] - 1 }));
  }, []);
  const dockHost = useMemo(
    () => ({ dock, setDock, keyed: parts.key > 0, chipped: parts.chips > 0, attach }),
    [dock, parts, attach],
  );

  const look = useMemo(() => ({ ...defaultLook, ...lookProp }), [lookProp]);
  // Keyed by the values, not the object: a page that writes `can={{ … }}` inline must not
  // rebuild the state on every render.
  const { create: c, rename: r, duplicate: d, delete: x, reorder: o, views: v } = canProp ?? {};
  // Views are edited only where the page keeps them, unless the page says otherwise.
  const keepsViews = onViewsChange !== undefined;
  const can = useMemo(
    () => ({
      create: c ?? allAbilities.create,
      rename: r ?? allAbilities.rename,
      duplicate: d ?? allAbilities.duplicate,
      delete: x ?? allAbilities.delete,
      reorder: o ?? allAbilities.reorder,
      views: v ?? keepsViews,
    }),
    [c, r, d, x, o, v, keepsViews],
  );

  // A calendar's day: the page's, the view's own, or today once the reader's day is known.
  const today = useToday(todayProp);
  const [ownDate, setOwnDate] = useState(defaultCalendarDate);
  const shownDay = calendarDate ?? ownDate ?? today;
  const span = view.type === "calendar" ? (view.calendar?.span ?? "month") : null;
  // The first day in sight where a gesture set it: the day two fingers moved a week to, the
  // row a month was scrolled to. It is the view's own, not the page's: the page keeps a day
  // that is in sight, and another span starts anew.
  const [sightFirst, setSightFirst] = useState<string | null>(null);
  const [sightSpan, setSightSpan] = useState(span);
  if (sightSpan !== span) {
    setSightSpan(span);
    setSightFirst(null);
  }
  // How many rows of weeks a month's box holds, once it has measured them.
  const [monthRows, setMonthRows] = useState<number | null>(null);
  const setCalendarDate = useCallback(
    (day: string, first?: string) => {
      if (calendarDate === undefined) setOwnDate(day);
      if (first !== undefined) setSightFirst(first);
      setDraft(null);
      onCalendarDateChange?.(day);
    },
    [calendarDate, onCalendarDateChange],
  );
  const calendar = useMemo(() => {
    const date = isDay(shownDay) ? shownDay : "";
    const month = span === "month";
    const weeks = !month ? 1 : (monthRows ?? (date === "" ? 5 : monthWeeks(date).length));
    const first =
      date === "" ? "" : month ? monthFrom(date, weeks, sightFirst) : weekFrom(date, sightFirst);
    return { date, first, weeks, setDate: setCalendarDate, setWeeks: setMonthRows, today, now };
  }, [shownDay, span, monthRows, sightFirst, setCalendarDate, today, now]);
  // The days in sight, told to the page once they are known and whenever they change.
  const sight =
    span && calendar.date !== ""
      ? daysInSight(
          span,
          calendar.date,
          calendar.first,
          span === "month" ? calendar.weeks : undefined,
        )
      : null;
  const sightKey = sight ? `${sight.from}\n${sight.to}` : "";
  const onRange = useRef(onCalendarRangeChange);
  useLayoutEffect(() => {
    onRange.current = onCalendarRangeChange;
  });
  useEffect(() => {
    const [from, to] = sightKey.split("\n");
    if (from && to) onRange.current?.(from, to);
  }, [sightKey]);

  const marksUnread = useMemo(() => items.some((item) => item.unread !== undefined), [items]);
  const rowActionsOf = rowActions ?? noActions;

  const state = useMemo<DatabaseViewState>(
    () => ({
      label,
      properties,
      items,
      views,
      view,
      setView,
      updateView,
      writeViews,
      createViewId,
      query,
      setQuery,
      visible,
      sections,
      hiddenSections: hidden,
      groupProperty,
      selected,
      setSelected,
      commit,
      create,
      open: onOpen ?? null,
      opensOnClick: openOn === "click",
      editing,
      setEditing,
      draft,
      setDraft,
      announce,
      look,
      loading,
      can,
      marksUnread,
      rowActions: rowActionsOf,
      itemMenu: itemMenu ?? null,
      calendar,
    }),
    [
      label,
      properties,
      items,
      views,
      view,
      setView,
      updateView,
      writeViews,
      createViewId,
      query,
      setQuery,
      visible,
      sections,
      hidden,
      groupProperty,
      selected,
      setSelected,
      commit,
      create,
      onOpen,
      openOn,
      editing,
      draft,
      announce,
      look,
      loading,
      can,
      marksUnread,
      rowActionsOf,
      itemMenu,
      calendar,
    ],
  );

  return (
    <DatabaseViewContext value={state}>
      <div
        role="region"
        aria-label={label}
        data-slot="database-view"
        data-view={view.type}
        data-chips={look.chips}
        data-columns={look.columns}
        data-cards={look.cards}
        data-rows={look.rows}
        data-slot-look={look.slot}
        data-settle={look.landing}
        data-tilt={look.tilt ? "" : undefined}
        className={cn("group/database flex min-w-0 flex-col gap-3", className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          runRowShortcut(event, state, platform);
        }}
        {...props}
      >
        <DatabaseSearchDockContext value={dockHost}>{children}</DatabaseSearchDockContext>
        <span data-slot="database-view-announcer" aria-live="polite" className="sr-only">
          {said}
        </span>
      </div>
    </DatabaseViewContext>
  );
}

export { useDatabaseView } from "./database-view-context";
