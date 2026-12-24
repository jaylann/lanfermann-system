"use client";

import { mergeProps } from "@base-ui/react/merge-props";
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
import { DockPositionContext } from "@/internal/dock-column";
import { useToday } from "@/internal/today";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { abilitiesIn, sectionsToCreateIn, useAbilities } from "./abilities";
import { daysInSight, isDay, monthFrom, monthWeeks, weekFrom } from "./calendar/calendar-time";
import {
  type DatabaseDraft,
  type DatabaseSearchDock,
  DatabaseSearchDockContext,
  type DatabaseSearchDockPart,
  type DatabaseSummary,
  DatabaseViewContext,
  type DatabaseViewLook,
  type DatabaseViewState,
  defaultLook,
} from "./database-view-context";
import {
  type ActiveDatabase,
  activeDatabase,
  databaseOf,
  type DatabaseViewDatabase,
} from "./databases";
import {
  applyChange,
  patchView,
  placeAt,
  propertyById,
  reflects,
  valuesForNew,
  visibleItems,
} from "./model";
import { type DatabaseNewStart, newRecordStart } from "./new-record";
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
import { useValueDetails, ValueDetailsSheet } from "./value-details";

/** The props of a `DatabaseView` that holds one database: its columns, records and views. */
type OneDatabase = {
  /**
   * The columns every record has. Keep the array (a constant, or `useMemo`): how wide the values
   * of a property are is worked out once for each record, and again for all of them where the
   * property is a new object.
   */
  properties: readonly DatabaseProperty[];
  /** The records, where the page keeps them (with `onItemsChange`). */
  items?: readonly DatabaseItem[];
  /** The records at first, where the view keeps them. */
  defaultItems?: readonly DatabaseItem[];
  /**
   * The ways to look at the records, in the order of the switch. What is changed in them from
   * the toolbar (a sort, a filter, the grouping) is kept by the view and handed to
   * `onViewsChange`; new `views` from the page replace it.
   */
  views: readonly DatabaseViewConfig[];
  databases?: undefined;
  database?: undefined;
  defaultDatabase?: undefined;
  onDatabaseChange?: undefined;
};

/**
 * The props of a `DatabaseView` that holds several databases (`databases`), each with its own
 * columns, records and views, chosen in the one switch.
 */
type SeveralDatabases = {
  /**
   * The databases, in the order of the switch: the runs and the profiles of an agents page.
   * Only the one on screen is drawn; the switch lists every database's views under its name.
   */
  databases: readonly DatabaseViewDatabase[];
  /**
   * The id of the database on screen, where the page keeps it (with `onDatabaseChange`), in its
   * address for one. The first unless given.
   */
  database?: string;
  defaultDatabase?: string;
  /**
   * Told the database that is shown now. What was chosen, the record being written and the
   * search's place in the list are left behind with the old one (its search is kept for when it
   * comes back): a page that shows a record's details beside the view closes them here.
   */
  onDatabaseChange?: (id: string) => void;
  properties?: undefined;
  items?: undefined;
  defaultItems?: undefined;
  views?: undefined;
};

type DatabaseViewCommonProps = Omit<
  ComponentProps<"div">,
  "children" | "defaultValue" | "onChange" | "aria-label"
> & {
  /**
   * What the records are, for assistive tech: „Aufträge“. With several databases, what they are
   * together („Agenten“); each database's records are named by its own `name`.
   */
  "aria-label": string;
  /**
   * Called with the records as they are after a change, and the change itself: set the first,
   * save the second. It may return a promise: the change shows at once and stays while the page
   * saves; a promise that fails takes it back, and the view says so. Where the page keeps the
   * records, a change it does not write into `items` (and returns no promise for) is taken back.
   * With several databases it hears those that have no `onItemsChange` of their own, told the
   * database's id.
   */
  onItemsChange?: (
    items: DatabaseItem[],
    change: DatabaseChange,
    database?: string,
  ) => void | Promise<unknown>;
  /**
   * Where the page keeps the views. With several databases it hears those that have no
   * `onViewsChange` of their own, told the database's id.
   */
  onViewsChange?: (views: DatabaseViewConfig[], database?: string) => void;
  /**
   * The id of the view that is shown, where the page keeps it (with `onViewChange`). With
   * several databases, a view of the database on screen; another database's view is chosen
   * together with it (`onDatabaseChange`, then `onViewChange` with its id).
   */
  view?: string;
  defaultView?: string;
  /** Told the view that is shown now; with several databases also the id of its database. */
  onViewChange?: (id: string, database?: string) => void;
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
  /**
   * What is typed into the search, where the page keeps it (with `onQueryChange`). With several
   * databases the view keeps one per database unless the page does.
   */
  query?: string;
  defaultQuery?: string;
  /** Told the search; with several databases also the id of the database it searches. */
  onQueryChange?: (query: string, database?: string) => void;
  /**
   * Opens a record: its details beside the view (`DatabaseViewDetails` in a `DetailPane`), or
   * its own page. Enter, a double click, „Öffnen“ in its menu, and a tap on a touch screen. With
   * several databases it is told the database's id as well: two databases may share an id.
   */
  onOpen?: (id: string, database?: string) => void;
  /**
   * What a plain click on a record does with a mouse. `doubleClick` (the default): one click
   * chooses it, as a file manager does, and a double click or Enter opens it. `click`: one click
   * opens it (`onOpen`: a dialog, its page, whatever the page does there), and choosing is left
   * to a click with Cmd, Ctrl or Shift held and to the record's mark. For records that are
   * looked at far more often than they are chosen: the entries of a calendar. A touch screen
   * opens on a tap either way; without `onOpen` a click always chooses. An entry of a calendar
   * whose record has an address (`href`) is a link: there a click with one of those keys is the
   * browser's, and without `onOpen` a plain one follows it.
   */
  openOn?: "doubleClick" | "click";
  /** The records are on their way: the views show their shapes. */
  loading?: boolean;
  /** Values every new record starts with, beside its group's. */
  newItemValues?: Readonly<Record<string, DatabaseValue>>;
  /**
   * Makes the records itself: every „Neu“ (the toolbar's, a group's „+“ and foot, the empty
   * view's, a calendar's day) calls it in place of opening a title field, with the values the
   * record would start with (`newItemValues`, its group's, its day's) and its place. For a
   * record that needs a form before it exists (a profile's model, a run's prompt): open the
   * page's dialog, and add the record once it is made, through `items` and the server. Nothing
   * chains on Enter then. Without it, „Neu“ writes a title in place, Notion's way.
   */
  onCreate?: (start: DatabaseNewStart) => void;
  /**
   * The words of every „Neu“, for what this view makes: „Neues Profil“, „Neuer Lauf“. The foot
   * of a group, the empty view and the toolbar say it, and the „+“ of a group's head and of a
   * calendar's day are named by it. `DatabaseViewNew`'s own `children` still win in the toolbar.
   */
  newLabel?: string;
  /**
   * What the title of a record is called, in a word, sentence case, where the records are named
   * by something more telling: „Kanal“ for a list of channels, „Website“ for one of sites. It
   * heads the title's column and names it in the sort, its menu, its edge and the field that
   * changes a title, and it asks for the title of a new record. „Titel“ unless given.
   */
  titleLabel?: string;
  /** What stands where a record has no title: „Ohne Namen“. „Ohne Titel“ unless given. */
  untitledLabel?: string;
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
   * A line of the page's own on a record, always in sight: a state that asks for something, and
   * the button that answers it („Anmeldung fällig“, „Neu anmelden“). It is the row's second line,
   * under the name, and a card's last. In a table that scrolls sideways it stays at the start with
   * its button, however far the table is scrolled, and the title stays beside it, also while no
   * record has a note (`pinTitle`).
   *
   * Return a fragment of a `Badge` or two (a word or two in each), a short sentence in a `span`
   * (about 60 characters: it wraps, it is never cut) and a `Button size="sm"`. Return `null` where
   * a record has none, and its row stays one line; `null` itself, since a component that draws
   * nothing would leave an empty line. While the button works, give it `loading` and not
   * `disabled`, which would drop the keyboard's focus. A press in the note, or in a dialog opened
   * from it, opens no record and lifts no card. The record is described by the note for assistive
   * tech, so put nothing in it that changes by the second. It is called for every record drawn:
   * keep it quick, and use no hooks in it.
   *
   * A calendar does not draw it: its entries are one line high. Say it there in the entry itself
   * (`calendarEntry` of `DatabaseViewContent`).
   */
  renderNote?: (item: DatabaseItem) => ReactNode;
  /**
   * The page's actions on a record, as data (`DatabaseRowAction`): keys before a row's ⋯ under
   * the pointer or the keyboard's focus, laid over its last value (the date), which fades out
   * under them, entries at the top of its menus (on a touch screen the only way to them), and
   * single letters on a focused row. One or two, the most frequent: an inbox's
   * „Als gelesen markieren“ and „Archivieren“. With several records chosen, a menu or a letter
   * offers the actions of the record it is on and hands each the ids of all that are chosen
   * (`DatabaseRowAction.onAction`). It is asked for every record of the view, not only the ones
   * drawn (the last column keeps the keys' room): keep it quick.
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

/**
 * One database (`properties`, `items`, `views`), or several (`databases`), each of which may
 * bring its own callbacks, abilities and words; what it leaves out it takes from these props.
 */
export type DatabaseViewProps = DatabaseViewCommonProps & (OneDatabase | SeveralDatabases);

/** A change shown before the page has written it in, and the database it belongs to. */
type Pending = { id: number; change: DatabaseChange; settled: boolean; database: string };

/** Nothing kept per database yet. */
const NONE: Readonly<Record<string, never>> = {};
const NO_PROPERTIES: readonly DatabaseProperty[] = [];
const NO_VIEWS: readonly DatabaseViewConfig[] = [];
const NO_ITEMS: readonly DatabaseItem[] = [];
const NO_IDS: readonly string[] = [];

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
 *       <DatabaseViewSwitch /> <DatabaseViewToolbarSpacer />
 *       <DatabaseViewFilter /> <DatabaseViewSort /> <DatabaseViewOptions />
 *       <DatabaseViewSearch /> <DatabaseViewNew />
 *     </DatabaseViewToolbar>
 *     <DatabaseViewContent />
 *     <DatabaseViewSelectionBar />
 *   </DatabaseView>
 *
 * For a long list, search in a dock at the foot instead (F or `/` raises it from anywhere):
 * `DatabaseViewSearchKey` where `DatabaseViewSearch` stood, and `DatabaseViewSearchDock` with
 * the bar in a `DockStack`. The docks stand at the window's foot across the view: a search
 * down to nothing or a filter never moves them, and the view needs no height of its own.
 *
 * The page keeps the records: it sets what `onItemsChange` hands it and saves the change, whose
 * neighbours (`place.after`, `place.before`) give a server what it needs for a rank. Name the
 * records in the plural for `aria-label`, and the views by what they show („Board“, „Liste“,
 * „Meine Aufträge“).
 */
export function DatabaseView({
  "aria-label": label,
  properties: propertiesGiven,
  items: itemsGiven,
  defaultItems: defaultItemsGiven,
  onItemsChange: onItemsChangeGiven,
  views: viewsGiven,
  onViewsChange: onViewsChangeGiven,
  databases: databasesGiven,
  database: databaseProp,
  defaultDatabase,
  onDatabaseChange,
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
  newItemValues: newItemValuesGiven,
  onCreate: onCreateGiven,
  newLabel: newLabelGiven,
  titleLabel: titleLabelGiven,
  untitledLabel: untitledLabelGiven,
  createId,
  look: lookProp,
  can: canGiven,
  itemMenu: itemMenuGiven,
  renderNote: renderNoteGiven,
  rowActions: rowActionsGiven,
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

  // The database on screen. With several, only it is ever drawn and in the context: records'
  // ids are bare everywhere, and two databases may share one.
  const [ownDatabase, setOwnDatabase] = useState(defaultDatabase);
  const database = databasesGiven
    ? databaseOf(databaseProp ?? ownDatabase, databasesGiven, "")
    : "";
  const active = useMemo<ActiveDatabase>(
    () =>
      (databasesGiven &&
        activeDatabase(databasesGiven, database, {
          onItemsChange: onItemsChangeGiven,
          onViewsChange: onViewsChangeGiven,
          can: canGiven,
          rowActions: rowActionsGiven,
          itemMenu: itemMenuGiven,
          renderNote: renderNoteGiven,
          newItemValues: newItemValuesGiven,
          onCreate: onCreateGiven,
          newLabel: newLabelGiven,
          titleLabel: titleLabelGiven,
          untitledLabel: untitledLabelGiven,
        })) || {
        key: "",
        label,
        properties: propertiesGiven ?? NO_PROPERTIES,
        items: itemsGiven,
        defaultItems: defaultItemsGiven,
        onItemsChange: onItemsChangeGiven,
        views: viewsGiven ?? NO_VIEWS,
        onViewsChange: onViewsChangeGiven,
        can: canGiven,
        rowActions: rowActionsGiven,
        itemMenu: itemMenuGiven,
        renderNote: renderNoteGiven,
        newItemValues: newItemValuesGiven,
        onCreate: onCreateGiven,
        newLabel: newLabelGiven,
        titleLabel: titleLabelGiven,
        untitledLabel: untitledLabelGiven,
      },
    [
      databasesGiven,
      database,
      label,
      propertiesGiven,
      itemsGiven,
      defaultItemsGiven,
      onItemsChangeGiven,
      viewsGiven,
      onViewsChangeGiven,
      canGiven,
      rowActionsGiven,
      itemMenuGiven,
      renderNoteGiven,
      newItemValuesGiven,
      onCreateGiven,
      newLabelGiven,
      titleLabelGiven,
      untitledLabelGiven,
    ],
  );
  const {
    properties,
    items: itemsProp,
    onItemsChange,
    views: viewsProp,
    onViewsChange,
    can: canProp,
    itemMenu,
    renderNote,
    rowActions,
    newItemValues,
    onCreate,
    newLabel,
    titleLabel,
    untitledLabel,
  } = active;
  const defaultItems = active.defaultItems ?? NO_ITEMS;

  // The records: the page's, with the changes it has not written in yet laid over them, or the
  // view's own (one set per database).
  const [ownItems, setOwnItems] = useState<Readonly<Record<string, readonly DatabaseItem[]>>>(
    () => ({ [database]: defaultItems }),
  );
  const own = ownItems[database] ?? defaultItems;
  const controlled = itemsProp !== undefined;
  const base = itemsProp ?? own;
  const [pending, setPending] = useState<readonly Pending[]>([]);
  // A change leaves the overlay once the records show it or the page has answered for it.
  // Compared while rendering, as React asks for state that follows a prop. Another database's
  // change waits for its answer.
  const live = pending.filter((entry) =>
    entry.database === database
      ? !entry.settled && !reflects(base, entry.change, properties)
      : !entry.settled,
  );
  const overlay = live.length === pending.length ? pending : live;
  if (overlay !== pending) setPending(overlay);
  const items = useMemo(
    () =>
      overlay.reduce<readonly DatabaseItem[]>(
        (acc, entry) =>
          entry.database === database ? applyChange(acc, entry.change, properties) : acc,
        base,
      ),
    [base, overlay, properties, database],
  );

  // The views: kept here (per database), so the toolbar can change them; new ones from the page
  // replace them.
  const [viewsBy, setViewsBy] = useState<Readonly<Record<string, readonly DatabaseViewConfig[]>>>(
    () => ({ [database]: viewsProp }),
  );
  const [givenBy, setGivenBy] = useState<Readonly<Record<string, readonly DatabaseViewConfig[]>>>(
    () => ({ [database]: viewsProp }),
  );
  if (givenBy[database] !== viewsProp) {
    setGivenBy((all) => ({ ...all, [database]: viewsProp }));
    setViewsBy((all) => ({ ...all, [database]: viewsProp }));
  }
  const views = givenBy[database] === viewsProp ? (viewsBy[database] ?? viewsProp) : viewsProp;
  // The view each database shows, where the view keeps it: the one shown last.
  const [viewBy, setViewBy] = useState<Readonly<Record<string, string>>>(() =>
    defaultView === undefined ? NONE : { [database]: defaultView },
  );
  const viewId = viewProp ?? viewBy[database] ?? viewsProp[0]?.id ?? "";
  const view = useMemo(
    () => views.find((entry) => entry.id === viewId) ?? views[0] ?? NO_VIEW,
    [views, viewId],
  );

  // The search, one per database where the view keeps it.
  const [queryBy, setQueryBy] = useState<Readonly<Record<string, string>>>(() => ({
    [database]: defaultQuery,
  }));
  const query = queryProp ?? queryBy[database] ?? "";

  const [ownSelected, setOwnSelected] = useState<readonly string[]>(defaultSelected);
  // What was chosen belongs to the database it was chosen in: in another it is nothing, also
  // while a page that keeps it has not taken it back yet.
  const [selectionFor, setSelectionFor] = useState(database);
  const selectedIds = selectionFor === database ? (selectedProp ?? ownSelected) : NO_IDS;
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
  const keptFor = `${database}\n${view.id}\n${query}\n${JSON.stringify(view.filters ?? [])}`;
  const [keptKey, setKeptKey] = useState(keptFor);
  if (keptKey !== keptFor) {
    setKeptKey(keptFor);
    if (kept.size > 0) setKept(new Set());
  }

  const visible = useMemo(
    () => visibleItems(items, properties, view, query, kept, tag, words.stars),
    [items, properties, view, query, kept, tag, words.stars],
  );
  // Keyed by the values, not the object: a page that writes `can={{ … }}` inline does not
  // rebuild the state on every render. A test per record is keyed by itself, so what is drawn
  // asks the one just given (the database on screen's, a test over the page's own state).
  // Views are edited only where the page keeps them, unless the page says otherwise.
  const allowed = useAbilities(canProp, onViewsChange !== undefined);
  const groupProperty = propertyById(properties, view.groupBy);
  const can = useMemo(() => abilitiesIn(allowed, groupProperty), [allowed, groupProperty]);
  const [draft, setDraft] = useState<DatabaseDraft | null>(null);
  const started = draft?.section;
  const { sections, hidden } = useMemo(
    () => sectionsToCreateIn(can, visible, properties, view, started, items),
    [can, visible, properties, view, started, items],
  );

  const [editing, setEditing] = useState<string | null>(null);

  // Another database on screen: what was chosen, renamed or written in the last one stays
  // behind with it.
  // What was chosen there is held, so the page's `selected` still holding it (a new array of the
  // same ids, before it has heard of the change) is not laid onto the new database's records.
  const [shownDatabase, setShownDatabase] = useState(database);
  const [leftBehind, setLeftBehind] = useState<readonly string[]>(NO_IDS);
  let held = leftBehind;
  if (shownDatabase !== database) {
    held = selectionFor === shownDatabase ? (selectedProp ?? ownSelected) : NO_IDS;
    setShownDatabase(database);
    setLeftBehind(held);
    setOwnSelected(NO_IDS);
    setEditing(null);
    setDraft(null);
  }
  // A selection the page hands over anew is of the database on screen, unless it is the one
  // left behind.
  const [givenSelected, setGivenSelected] = useState(selectedProp);
  if (givenSelected !== selectedProp) {
    setGivenSelected(selectedProp);
    if (selectionFor === database || !sameIds(selectedProp ?? NO_IDS, held)) {
      setSelectionFor(database);
    }
  }

  // One polite region says what happened. The same words twice end in a no-break space the
  // second time, so they are read again.
  const [said, setSaid] = useState("");
  const announce = useCallback((text: string) => {
    setSaid((last) => (last === text ? `${text}${NO_BREAK}` : text));
  }, []);

  // The latest of everything a callback made once reads.
  const latest = useRef({
    items,
    controlled,
    onItemsChange,
    properties,
    words,
    database,
    leftBehind,
    onSelectedChange,
  });
  useLayoutEffect(() => {
    latest.current = {
      items,
      controlled,
      onItemsChange,
      properties,
      words,
      database,
      leftBehind,
      onSelectedChange,
    };
  });
  // The page hears once that what was chosen is gone with its database, whether the switch or
  // the page itself (its own tabs, its address) changed it.
  const toldFor = useRef(database);
  useEffect(() => {
    if (toldFor.current === database) return;
    toldFor.current = database;
    const now = latest.current;
    if (now.leftBehind.length > 0) now.onSelectedChange?.([]);
  }, [database]);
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
      const of = now.database;
      if (now.controlled) {
        setPending((list) => [...list, { id, change, settled: false, database: of }]);
      } else {
        setOwnItems((all) => ({ ...all, [of]: next }));
      }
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
      setSelectionFor(database);
      if (selectedProp === undefined) setOwnSelected(ids);
      onSelectedChange?.([...ids]);
    },
    [selectedIds, selectedProp, onSelectedChange, database],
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

  // What a „Neu“ starts there, as the page is handed it.
  const newStart = useCallback(
    (start: DatabaseDraft) => {
      // The groups as a draft there would stand in them; a calendar's day (`at`) is in none.
      const { sections } =
        start.at === undefined
          ? sectionsToCreateIn(can, visible, properties, view, start.section)
          : { sections: [] };
      return newRecordStart(start, { properties, view, sections, visible, newItemValues });
    },
    [can, properties, view, visible, newItemValues],
  );

  // Every „Neu“ comes here: a title field in place, or the page's own way to make the record,
  // with what the field's record would have started with. No field opens then, not even for a
  // frame.
  const startNew = useCallback(
    (start: DatabaseDraft) => {
      if (!onCreate) {
        setDraft(start);
        return;
      }
      setDraft(null);
      onCreate(newStart(start));
    },
    [onCreate, newStart],
  );

  const createViewId = useCallback(() => createId?.() ?? randomId(), [createId]);

  const setView = useCallback(
    (id: string) => {
      setViewBy((all) => ({ ...all, [database]: id }));
      setDraft(null);
      setEditing(null);
      if (databasesGiven) onViewChange?.(id, database);
      else onViewChange?.(id);
    },
    [onViewChange, database, databasesGiven],
  );

  const writeViews = useCallback(
    (next: readonly DatabaseViewConfig[], show?: string) => {
      setViewsBy((all) => ({ ...all, [database]: next }));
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
    [onViewsChange, setView, view.id, database],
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
      if (queryProp === undefined) setQueryBy((all) => ({ ...all, [database]: next }));
      if (databasesGiven) onQueryChange?.(next, database);
      else onQueryChange?.(next);
    },
    [queryProp, onQueryChange, database, databasesGiven],
  );

  // Every database as the switch lists it, with the views kept for it and the one it shows.
  const databases = useMemo<readonly DatabaseSummary[]>(
    () =>
      (databasesGiven ?? []).map((entry) => {
        const kept =
          entry.id === database
            ? views
            : givenBy[entry.id] === entry.views
              ? (viewsBy[entry.id] ?? entry.views)
              : entry.views;
        const shown =
          entry.id === database
            ? view.id
            : (kept.find((each) => each.id === viewBy[entry.id]) ?? kept[0])?.id;
        const keeps = (entry.onViewsChange ?? onViewsChangeGiven) !== undefined;
        return {
          id: entry.id,
          name: entry.name,
          icon: entry.icon,
          properties: entry.properties,
          views: kept,
          view: shown ?? "",
          editsViews: (entry.can ?? canGiven)?.views ?? keeps,
        };
      }),
    [
      databasesGiven,
      database,
      views,
      view.id,
      givenBy,
      viewsBy,
      viewBy,
      onViewsChangeGiven,
      canGiven,
    ],
  );

  // Another database, at one of its views (the one it showed last unless `show`), and the page
  // is told both. What was chosen goes once the database has changed (the effect above).
  const setDatabase = useCallback(
    (id: string, show?: string) => {
      const next = databases.find((entry) => entry.id === id);
      if (!next) return;
      if (id === database) {
        if (show !== undefined && show !== view.id) setView(show);
        return;
      }
      const shown = show ?? next.view;
      if (databaseProp === undefined) setOwnDatabase(id);
      setViewBy((all) => ({ ...all, [id]: shown }));
      onDatabaseChange?.(id);
      onViewChange?.(shown, id);
    },
    [databases, database, view.id, setView, databaseProp, onDatabaseChange, onViewChange],
  );

  // The views of a database written as a whole from the switch: the one on screen as
  // `writeViews`, another kept here and handed to its page, and shown where `show` says.
  const writeDatabaseViews = useCallback(
    (id: string, next: readonly DatabaseViewConfig[], show?: string) => {
      if (id === database) {
        writeViews(next, show);
        return;
      }
      const entry = databasesGiven?.find((each) => each.id === id);
      if (!entry) return;
      setGivenBy((all) => ({ ...all, [id]: entry.views }));
      setViewsBy((all) => ({ ...all, [id]: next }));
      if (entry.onViewsChange) entry.onViewsChange([...next]);
      else onViewsChangeGiven?.([...next], id);
      if (show !== undefined) setDatabase(id, show);
    },
    [database, writeViews, databasesGiven, onViewsChangeGiven, setDatabase],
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
  const [pageKeys, setPageKeys] = useState(false);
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
    return {
      date,
      first,
      weeks,
      setDate: setCalendarDate,
      setWeeks: setMonthRows,
      pageKeys,
      setPageKeys,
      today,
      now,
    };
  }, [shownDay, span, monthRows, sightFirst, setCalendarDate, pageKeys, today, now]);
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
  // With several databases a record is opened together with its database: ids may repeat.
  const open = useMemo(
    () =>
      !onOpen
        ? null
        : databasesGiven
          ? (id: string) => onOpen(id, database)
          : (id: string) => onOpen(id),
    [onOpen, databasesGiven, database],
  );

  // A new record's field asks for the title by the label alone, which needs no article.
  const recordWords = useMemo(
    () => ({
      ...words,
      title: titleLabel ?? words.title,
      titlePlaceholder: titleLabel ?? words.titlePlaceholder,
      untitled: untitledLabel ?? words.untitled,
    }),
    [words, titleLabel, untitledLabel],
  );

  const state = useMemo<DatabaseViewState>(
    () => ({
      label: active.label,
      database,
      databases,
      setDatabase,
      writeDatabaseViews,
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
      open,
      opensOnClick: openOn === "click",
      editing,
      setEditing,
      draft,
      setDraft,
      startNew,
      newStart,
      newLabel: newLabel ?? words.new,
      recordWords,
      announce,
      look,
      loading,
      can,
      marksUnread,
      rowActions: rowActionsOf,
      itemMenu: itemMenu ?? null,
      renderNote: renderNote ?? null,
      calendar,
    }),
    [
      active.label,
      database,
      databases,
      setDatabase,
      writeDatabaseViews,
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
      open,
      openOn,
      editing,
      draft,
      startNew,
      newStart,
      newLabel,
      words.new,
      recordWords,
      announce,
      look,
      loading,
      can,
      marksUnread,
      rowActionsOf,
      itemMenu,
      renderNote,
      calendar,
    ],
  );

  const { props: detailsProps, ...valueDetails } = useValueDetails(
    view.type === "board",
    onOpen !== undefined,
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
        {...mergeProps<"div">(detailsProps, props)}
      >
        {/* Its docks stand at the window's foot across the view, where no change of its records
            moves them (`column`, #430). */}
        <DockPositionContext value="column">
          <DatabaseSearchDockContext value={dockHost}>
            {children}
            <ValueDetailsSheet {...valueDetails} />
          </DatabaseSearchDockContext>
        </DockPositionContext>
        <span data-slot="database-view-announcer" aria-live="polite" className="sr-only">
          {said}
        </span>
      </div>
    </DatabaseViewContext>
  );
}

export { useDatabaseView } from "./database-view-context";
