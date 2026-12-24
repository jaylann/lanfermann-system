"use client";

import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowDownRight01Icon,
  ArrowUp01Icon,
  ArrowUpRight01Icon,
  LeftToRightListBulletIcon,
  MoreHorizontalIcon,
  SidebarRight01Icon,
  TableIcon,
  ViewOffIcon,
} from "@hugeicons/core-free-icons";
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/button/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/context-menu/context-menu";
import { EditableName } from "@/components/editable-name/editable-name";
import { Empty, EmptyActions, EmptyMedia, EmptyText, EmptyTitle } from "@/components/empty/empty";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/menu/menu";
import { useScrollEdges } from "@/components/scroll-fade/use-scroll-edges";
import type { Selection } from "@/components/selection/use-selection";
import { Skeleton, SkeletonGroup } from "@/components/skeleton/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/tooltip/tooltip";
import { Glide, GlideFrame, glidePlace, onFaded, useLeaveWhenFaded } from "@/internal/glide";
import { ArrowUpGlyph, ChevronDownGlyph } from "@/internal/glyphs";
import { listTint } from "@/internal/list-mark";
import { type Place, placeProps, useLive, usePresence } from "@/internal/presence";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { may, mayCreate, newSection } from "./abilities";
import {
  type ColumnFit,
  type FitColumn,
  listFit,
  tableFit,
  tableTrack,
  type ViewFit,
} from "./column-fit";
import { useHeldFit } from "./column-hold";
import { columnRooms } from "./column-room";
import {
  ColumnResize,
  ColumnSpan,
  columnTrack,
  columnTrackVar,
  columnWidthVar,
  titleMostVar,
} from "./database-view-column-resize";
import {
  ordersByHand,
  placeKey,
  takesMoves,
  useDatabaseView,
  useRecordWords,
} from "./database-view-context";
import { useHeaderHome } from "./header-home";
import { ItemMenuEntries } from "./item-menu";
import {
  clampWidth,
  type DatabaseColumnType,
  type DatabaseSection,
  groupsInOrder,
  hideProperty,
  holdsSeveral,
  type KeyStep,
  leastWidth,
  minColumnWidth,
  placeAt,
  propertyNotes,
  shownProperties,
  stepTarget,
} from "./model";
import type { OptionChipLook } from "./option-chip";
import {
  DraftField,
  GroupName,
  ItemMark,
  nonModal,
  rowKeyShown,
  sectionName,
  titleLangOf,
  UnreadMark,
  UnreadWord,
  useRecordName,
  useViewSelection,
} from "./parts";
import { PropertyEditor } from "./property-editor";
import { propertyIcon, titleIcon } from "./property-icon";
import { quickActions, RowActionKeys } from "./row-actions";
import { placesWithNotes, RowNote, useNoteFocus, useRowNotes } from "./row-note";
import { useHeadersOwnScroller, useStuckHeaders } from "./stuck-header";
import type {
  DatabaseItem,
  DatabaseNumberChange,
  DatabaseProperty,
  DatabaseViewConfig,
} from "./types";

/** How many rows a group shows before „N weitere anzeigen“. */
const PAGE = 50;

type Entry = { key: string; item: DatabaseItem; section: string };
const entryKey = (entry: Entry) => entry.key;

const KEY_STEPS: Record<string, KeyStep> = {
  ArrowUp: "up",
  ArrowDown: "down",
  Home: "top",
  End: "bottom",
};

/**
 * Where a cell leaves: the attributes the stylesheet's steps read
 * (`database-columns.generated.css`). A table that scrolls sideways keeps every column.
 */
const leaveAt = (step: ColumnFit["step"]) =>
  step ? { "data-leaves-below": step.leaves } : undefined;

/**
 * Where a row has quick keys, its last shown cell keeps their room (`--row-keys-room`, the keys
 * and their fade, `row-keys.css`), so they lie over that cell alone: a narrow last column (a
 * tick, a figure) widens rather than let them reach the column before, its rule or „Öffnen“.
 * Always, not under the pointer only, so nothing moves when they come. Which cell is last
 * follows the steps: the last one, and one whose next cell leaves before it does
 * (`data-last-below`, which the stylesheet's steps read as well).
 */
const keysRoom = "[--row-cell-room:var(--row-keys-room,0px)]";

/**
 * The most a value takes in a table that scrolls sideways, where a column of options is as wide
 * as they are: 14rem with its cell, or the width that is set. None while a column is fitted to
 * its widest value. Held on what the cell holds, not on the cell, whose rule stands at the
 * column's end wherever that is.
 */
const valueMost = "*:max-w-(--row-value-most,none) group-data-fitting/view:*:max-w-none!";
/** The same for a column's name, whose key has the cell's 16px of padding inside it. */
const nameMost =
  "*:max-w-[calc(var(--row-value-most,100vw)+1rem)] group-data-fitting/view:*:max-w-none!";

/** Every part of the list lines up on the list's own columns: the title, each property, the key. */
const subgrid = "col-span-full grid grid-cols-subgrid";

/**
 * A table is a grid as Notion's: a hairline after the title and after every property (the
 * header's included, so each column's rule runs from the header's top to the last row's line),
 * and one above and under the header and under every row, all of one strength: the quietest
 * edge the kit has. No rule before the first column.
 */
const tableRule = "self-stretch border-e border-hairline";

/**
 * A property's cell in a table: as high as its row, its chips on one line, cut where the column
 * is narrower, so every row keeps one height. Several chips and a number with its change wrap in a
 * box one line high instead: what has no room goes whole (`DatabaseViewValue`). 8px of padding, and the value's key 4px more, puts
 * the value where its column's name starts (or, a number, ends).
 */
const tableCell = cn(
  tableRule,
  "px-2 [&_[data-slot=database-view-value]]:overflow-hidden [&_[data-slot=database-view-value]:not([data-type=multiSelect],[data-type=number])]:flex-nowrap",
);

/**
 * How a table stands in a box narrower than its columns (`DatabaseViewTable`'s `narrow`).
 * `hide`: columns leave, the last ones first. `scroll`: every column stays, no narrower than its
 * values need, and the table scrolls sideways inside its box; while it does, its header leaves
 * with the page. `scroll-stuck`: the same, and the header keeps its place under the page's bar
 * (`useStuckHeaders`).
 */
export type DatabaseTableNarrow = "hide" | "scroll" | "scroll-stuck";

/**
 * The title's cell of a table that scrolls sideways and pins it (the box says so with
 * `data-overflow` and `data-pin`): it
 * stays at the start while the other columns pass under it, on the view's ground.
 */
const pinned = [
  "group-[[data-overflow][data-pin]]/view:sticky group-[[data-overflow][data-pin]]/view:left-0 group-[[data-overflow][data-pin]]/view:z-1",
  "group-[[data-overflow][data-pin]]/view:bg-[var(--database-view-head,var(--lf-ground))]",
].join(" ");

/**
 * A row's pinned title wears what its row wears, since it covers the row there: the wash under
 * the pointer (a layer over the ground, as the row's is over the page) and, fading in over that
 * as the row's own does (`listTint`), the tint of a chosen row, which covers its rule and so
 * draws it again.
 */
const pinnedInRow = [
  pinned,
  "group-[[data-overflow][data-pin]]/view:group-hover/row:bg-linear-to-r group-[[data-overflow][data-pin]]/view:group-hover/row:from-hover group-[[data-overflow][data-pin]]/view:group-hover/row:to-hover",
  "group-[[data-overflow][data-pin]]/view:group-data-popup-open/row:bg-linear-to-r group-[[data-overflow][data-pin]]/view:group-data-popup-open/row:from-hover group-[[data-overflow][data-pin]]/view:group-data-popup-open/row:to-hover",
  "group-[[data-overflow][data-pin]]/view:before:pointer-events-none group-[[data-overflow][data-pin]]/view:before:absolute group-[[data-overflow][data-pin]]/view:before:inset-0 group-[[data-overflow][data-pin]]/view:before:-end-px group-[[data-overflow][data-pin]]/view:before:border-e group-[[data-overflow][data-pin]]/view:before:border-hairline group-[[data-overflow][data-pin]]/view:before:-z-1 group-[[data-overflow][data-pin]]/view:before:bg-tint group-[[data-overflow][data-pin]]/view:before:opacity-0 group-[[data-overflow][data-pin]]/view:before:transition-opacity group-[[data-overflow][data-pin]]/view:before:spring-settle group-[[data-overflow][data-pin]]/view:group-data-selected/row:before:opacity-100",
  "group-[[data-overflow][data-pin]]/view:forced-colors:before:hidden",
].join(" ");

/**
 * A table's columns: the title's, each shown property's, and the rows' keys'. Each column's
 * track is a property of the table with its automatic track as the fallback, so a column
 * someone has set a width for (the view's `widths`) takes that, and a pull on a column's edge
 * can write one on every move (`database-view-column-resize.tsx`).
 *
 * A date, a number, a tick or faces keep their whole width (cut, they would say something
 * else). Texts, options and addresses take up to 14rem and give way down to their least; a
 * table that scrolls sideways has room for every option whole (`column-fit.ts`).
 */
function tableStyle(
  shown: readonly DatabaseProperty[],
  widths: DatabaseViewConfig["widths"],
  {
    title,
    titleMost,
    chips,
    scrolls,
    pins,
  }: Pick<ViewFit, "title" | "titleMost"> & {
    chips: OptionChipLook;
    scrolls: boolean;
    pins: boolean;
  },
): CSSProperties {
  const columns: { id: string; type: DatabaseColumnType; least: number; automatic: string }[] = [
    { id: "title", type: "title", least: minColumnWidth("title"), automatic: title },
    ...shown.map((property) => ({
      id: property.id,
      type: property.type,
      least: leastWidth(property, chips),
      automatic: tableTrack(property, scrolls),
    })),
  ];
  const set: Record<string, string> = {};
  if (titleMost !== undefined) set[titleMostVar] = titleMost;
  columns.forEach(({ id, type, least }, index) => {
    const kept = widths?.[id];
    if (kept === undefined) return;
    const width = clampWidth(least, kept);
    set[columnTrackVar(index)] = columnTrack(type, width, { scrolls, pins });
    set[columnWidthVar(index)] = `${width}px`;
  });
  const tracks = columns.map(
    ({ automatic }, index) => `var(${columnTrackVar(index)},${automatic})`,
  );
  return { ...set, gridTemplateColumns: `${tracks.join(" ")} auto` };
}

/** A shown property as its cells are drawn: how narrow they get, and where they leave. */
type ShownColumn = ColumnFit & { property: DatabaseProperty };

export type DatabaseViewListProps = { className?: string };

/**
 * The records as rows, Notion's list: the title at the start, the shown properties at the end,
 * each lined up with the same property in every other row, under the groups of the view. A row
 * is chosen as a file is, opened with Enter or a double click (or „Öffnen“ under the pointer),
 * renamed with F2, and its values change where they stand. Alt and the arrows move it, also into
 * the group before or after. „Neu“ under a group writes a new record in place.
 *
 * The title keeps 12rem (40% of a narrow list). Properties that no longer fit beside it leave
 * from the end, the same ones in every row; order `shown` by what matters most. The details
 * hold them all.
 */
export function DatabaseViewList({ className }: DatabaseViewListProps) {
  return <RecordRows className={className} />;
}

export type DatabaseViewTableProps = {
  className?: string;
  /**
   * The column whose header menu stands open from the start (a property's id, or `title`), for
   * a still picture.
   */
  defaultOpenHeader?: string;
  /**
   * What a table does in a box narrower than its columns. `hide` (the default) takes columns
   * away from the end, before their options and texts get narrower than 6rem (several options
   * 7.5rem, all of them 8rem in a table of 72rem or more) and before a figure is cut. `scroll` keeps
   * them all, each as wide as its values need (an option whole up to 14rem, a text at least
   * 10rem; `minWidth` asks for more), and scrolls the table sideways inside its box, its header
   * leaving with the page. `scroll-stuck` does the same and keeps the header under
   * the page's bar. A table that fits is the same in all three.
   */
  narrow?: DatabaseTableNarrow;
  /**
   * In a table that scrolls sideways, the title's column stays at the start while the others
   * pass under it: for a wide table on a desktop, where the names have room to stand beside the
   * columns looked at. Without it the title scrolls away with them, which leaves a phone's width
   * to the values. Off unless given, and on as soon as the view has `renderNote`: a note stays
   * in sight, and its button has to say whose it is. Also while no record has a note, or answering
   * the last one would move the columns.
   */
  pinTitle?: boolean;
};

/**
 * The records as a table, Notion's: the list's rows (chosen, opened, renamed, moved and changed
 * as there) on a grid of light rules, under a header row that names each column with its
 * symbol. Grouped, each group is a small table of its own under its heading, with its own
 * header. A press on a column's name sorts by it either way or hides it; the column the view is
 * sorted by carries an arrow after its name. A header stays in sight while its rows scroll under
 * it, under an `AppShellBar` where there is one, and narrows with the rows: their columns leave
 * together. `--database-view-stuck` puts it elsewhere, under a bar of the page's own (`auto`: it
 * does not stick). Leave it out under an `AppShellBar`: it also counts in a box that scrolls by
 * itself, where the header belongs at the box's top.
 */
export function DatabaseViewTable({
  className,
  defaultOpenHeader,
  narrow = "hide",
  pinTitle,
}: DatabaseViewTableProps) {
  return (
    <RecordRows
      className={className}
      table
      defaultOpenHeader={defaultOpenHeader}
      narrow={narrow}
      pinTitle={pinTitle}
    />
  );
}

/** The rows of a list, and of a table with its header (`table`). */
function RecordRows({
  className,
  table = false,
  defaultOpenHeader,
  narrow = "hide",
  pinTitle,
}: {
  className?: string;
  table?: boolean;
  defaultOpenHeader?: string;
  narrow?: DatabaseTableNarrow;
  pinTitle?: boolean;
}) {
  const scrolls = table && narrow !== "hide";
  const state = useDatabaseView(table ? "DatabaseViewTable" : "DatabaseViewList");
  const {
    sections,
    view,
    properties,
    draft,
    startNew,
    newLabel,
    groupProperty,
    selected,
    commit,
    announce,
    loading,
    items,
    visible,
    query,
    label,
    updateView,
    can,
    look,
    rowActions,
    renderNote,
  } = state;
  const pins = scrolls && (pinTitle ?? renderNote !== null);
  const words = useRecordWords();
  const { tag, messages } = useLocale();
  const shown = useMemo(() => shownProperties(properties, view), [properties, view]);
  const grouped = sections.some((section) => section.group !== null);
  const several = groupProperty ? holdsSeveral(groupProperty) : false;

  const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set());
  // Grouped otherwise the groups are others, also where one has the same key („Ohne Angabe“, or a
  // band two numbers name by its tone): it does not come folded.
  const [foldedBy, setFoldedBy] = useState(view.groupBy);
  if (foldedBy !== view.groupBy) {
    setFoldedBy(view.groupBy);
    setFolded(new Set());
  }
  const [limits, setLimits] = useState<Readonly<Record<string, number>>>({});
  const limitOf = (key: string) => limits[key] ?? PAGE;

  // A list shows its groups that hold records, and the one being written into.
  const groups = useMemo(
    () =>
      sections.filter(
        (section) =>
          section.group === null || section.items.length > 0 || draft?.section === section.key,
      ),
    [sections, draft?.section],
  );

  const entries = useMemo(
    () =>
      groups.flatMap((section) =>
        section.items.slice(0, limits[section.key] ?? PAGE).map((item) => ({
          key: placeKey(section.key, item.id, several),
          item,
          section: section.key,
        })),
      ),
    [groups, limits, several],
  );
  const points = words.changePoints;
  const { chips } = look;
  const roomOf = useMemo(() => columnRooms({ locale: tag, points, chips }), [tag, points, chips]);
  const quickKeys = useMemo(
    () => items.reduce((most, item) => Math.max(most, quickActions(rowActions(item)).length), 0),
    [items, rowActions],
  );
  const widths = table ? view.widths : undefined;
  const newFit = useMemo(() => {
    const setFor = (id: string, least: number) => {
      const px = widths?.[id];
      return px === undefined ? undefined : clampWidth(least, px);
    };
    const all = shown.map((property): FitColumn => ({
      property,
      // From every record of the view, also those the search or a filter hides: columns that
      // came and went with what is typed would be worse than one that leaves a little early.
      room: roomOf(property, items),
      set: setFor(property.id, leastWidth(property, chips)),
      least: leastWidth(property, chips),
      sorted: view.sort?.property === property.id,
    }));
    return table
      ? tableFit(all, {
          quickKeys,
          scrolls,
          title: setFor("title", minColumnWidth("title")),
          // The title's column is the first.
          widthOf: (index) => columnWidthVar(index + 1),
        })
      : listFit(all, quickKeys);
  }, [chips, shown, roomOf, items, quickKeys, table, scrolls, widths, view.sort]);
  const box = useRef<HTMLDivElement>(null);
  // A table that scrolls sideways: the box says with `data-overflow` that its columns are wider
  // than it is, and only then scrolls, so a table that fits keeps the header that sticks to
  // the page. The edge where more columns wait fades.
  const none = useRef<HTMLDivElement>(null);
  // An empty state stands in the table's place, and the table that follows it is another element.
  const empty = visible.length === 0 && draft === null;
  const drawn = !loading && !empty;
  const layout = JSON.stringify([
    scrolls,
    widths?.["title"],
    ...shown.map(({ id }) => [id, widths?.[id]]),
  ]);
  const { fit, onFocus } = useHeldFit(box, drawn, newFit, layout);
  const columns = useMemo(
    () =>
      shown.map((property, index): ShownColumn => ({ vars: {}, ...fit.columns[index], property })),
    [shown, fit],
  );
  useScrollEdges(scrolls ? box : none, "x", drawn);
  useStuckHeaders(box, scrolls && narrow === "scroll-stuck", drawn);
  useHeadersOwnScroller(box, table, drawn);
  const { places, left } = usePresence(entries, entryKey, box);
  useLeaveWhenFaded(places, left);
  const notes = useRowNotes(places);
  const live = useLive();
  const [glide] = useState(() => new Glide(box));

  const keys = useMemo(
    () =>
      places
        .filter((place) => !place.leaving && !folded.has(place.item.section))
        .map((place) => place.key),
    [places, folded],
  );
  const selection = useViewSelection({ keys, layout: "list" });

  // A row moved into another group is drawn anew there: the focus follows it.
  const refocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const key = refocus.current;
    if (key === null) return;
    refocus.current = null;
    const row = box.current?.querySelector<HTMLElement>(
      `[data-selection-item="${CSS.escape(key)}"]`,
    );
    if (row && document.activeElement !== row) row.focus({ preventScroll: true });
    row?.scrollIntoView({ block: "nearest" });
  });

  const moveByKey = (entry: Entry, step: KeyStep) => {
    const runs = groups.map((section) => ({
      key: section.key,
      ids: section.items.map((item) => item.id),
    }));
    const target = stepTarget(
      runs,
      { section: entry.section, id: entry.item.id },
      step,
      "vertical",
    );
    // In a sorted view (or one without an order of its own) only a step into another group
    // changes anything, and that only where the group's property may change.
    const across = target !== null && target.section !== entry.section;
    if (
      !target ||
      (across ? !takesMoves(groupProperty, target.section) : !ordersByHand(view, can))
    ) {
      announce(words.atEdge);
      return;
    }
    const to = groups.find((section) => section.key === target.section);
    const from = groups.find((section) => section.key === entry.section);
    if (!to || !from) return;
    const moving = selected.has(entry.item.id)
      ? from.items.map((item) => item.id).filter((id) => selected.has(id))
      : [entry.item.id];
    const others = to.items.map((item) => item.id).filter((id) => !moving.includes(id));
    const place = placeAt(others, Math.min(target.index, others.length));
    commit({
      type: "move",
      ids: moving,
      from: from.group ? moving.map((id) => ({ id, group: from.group! })) : undefined,
      group: to.group ?? undefined,
      place,
      via: "keyboard",
    });
    refocus.current = placeKey(to.key, entry.item.id, several);
    const title = entry.item.title || words.untitled;
    announce(
      to.key === from.key
        ? words.movedHere(title, place.index + 1, others.length + moving.length)
        : words.moved(
            title,
            sectionName(to, groupProperty, messages),
            place.index + 1,
            others.length + moving.length,
          ),
    );
  };

  if (loading) return <ListSkeleton label={words.loading} table={table} className={className} />;

  if (empty && items.length === 0) {
    const start = newSection(can, sections, groupProperty, view.hiddenGroups);
    return (
      <Empty className={className}>
        <EmptyMedia>
          <Icon icon={table ? TableIcon : LeftToRightListBulletIcon} size={20} />
        </EmptyMedia>
        <EmptyTitle>{words.emptyTitle}</EmptyTitle>
        <EmptyText>{words.emptyText}</EmptyText>
        {start !== undefined && (
          <EmptyActions>
            <Button onClick={() => startNew({ section: start, index: 0 })}>
              <Icon icon={Add01Icon} size={16} />
              {newLabel}
            </Button>
          </EmptyActions>
        )}
      </Empty>
    );
  }

  if (empty) {
    return (
      <p
        data-slot="database-view-nothing"
        className={cn("py-6 text-center text-fg-muted", className)}
      >
        {query.trim() ? words.nothingFound(query.trim()) : words.noMatch}
      </p>
    );
  }

  const bySection = new Map<string, Place<Entry>[]>();
  for (const place of places) {
    const list = bySection.get(place.item.section) ?? [];
    list.push(place);
    bySection.set(place.item.section, list);
  }

  return (
    <div
      ref={box}
      data-slot={table ? "database-view-table" : "database-view-list"}
      data-live={live ? "" : undefined}
      data-choosing={selected.size > 0 ? "" : undefined}
      data-narrow={scrolls ? narrow : undefined}
      data-scroll-fade={scrolls ? "x" : undefined}
      // The start is the pinned title, which never fades; one that scrolls away fades too.
      data-fade-edges={pins ? "end" : undefined}
      data-pin={pins ? "" : undefined}
      aria-label={label}
      onFocusCapture={onFocus}
      {...selection.containerProps}
      className={cn(
        "group/view @container/list grid min-w-0 content-start",
        // A table's columns keep their widths: the rest of the width stays empty after them.
        table && "justify-start",
        // Where its headers stick: where the page says, else under the bar of an app's shell.
        table && "[--database-view-top:var(--database-view-stuck,var(--app-shell-top,0px))]",
        table && "data-own-scroller:[--app-shell-top:0px]",
        scrolls && "data-overflow:overflow-x-auto data-overflow:overscroll-x-contain",
        className,
      )}
      style={
        table
          ? tableStyle(shown, widths, { ...fit, chips, scrolls, pins })
          : {
              // Not `repeat(0, auto)`, which is no template at all: ⋯ then fell to a line of its own.
              gridTemplateColumns: `${fit.title} ${"auto ".repeat(shown.length)}auto`,
            }
      }
    >
      {groups.map((section, index) => (
        <ListGroup
          key={section.key}
          section={section}
          places={bySection.get(section.key) ?? []}
          notes={notes}
          grouped={grouped}
          columns={columns}
          folded={folded.has(section.key)}
          onFold={() =>
            setFolded((old) => {
              const next = new Set(old);
              if (next.has(section.key)) next.delete(section.key);
              else next.add(section.key);
              return next;
            })
          }
          onHide={() => updateView({ hiddenGroups: [...(view.hiddenGroups ?? []), section.key] })}
          limit={limitOf(section.key)}
          onMore={() =>
            setLimits((old) => ({ ...old, [section.key]: limitOf(section.key) + PAGE }))
          }
          selection={selection}
          left={left}
          onMoveKey={moveByKey}
          table={table}
          scrolls={scrolls}
          pins={pins}
          // One menu open at a time: the first group's header holds it.
          defaultOpenHeader={index === 0 ? defaultOpenHeader : undefined}
        />
      ))}
      <GlideFrame
        glide={glide}
        change={`${groups.map((section) => section.key).join(",")}\n${placesWithNotes(places, notes)}`}
        groups={groupsInOrder(groups)}
      />
    </div>
  );
}

/** The rows' shapes while the records load; a table's under a strip as high as its header. */
function ListSkeleton({
  label,
  table,
  className,
}: {
  label: string;
  table: boolean;
  className?: string;
}) {
  return (
    <SkeletonGroup label={label} className={cn("flex flex-col", className)}>
      {table && (
        <span
          aria-hidden
          className="flex min-h-(--control-md) items-center border-b border-hairline px-2 pointer-coarse:min-h-11"
        >
          <Skeleton className="w-16 text-sm" />
        </span>
      )}
      {[64, 48, 72, 56, 40, 60].map((width, index) => (
        <span key={index} className="flex min-h-(--control-lg) items-center gap-3 px-2">
          <Skeleton shape="block" className="size-4 rounded-xs" />
          <Skeleton className="text-control" style={{ width: `${width}%` }} />
          <Skeleton shape="block" className="ms-auto h-5 w-20 rounded-sm" />
        </span>
      ))}
    </SkeletonGroup>
  );
}

type ListGroupProps = {
  section: DatabaseSection;
  places: Place<Entry>[];
  /** The page's notes by the key of their record's place. */
  notes: ReadonlyMap<string, ReactNode>;
  grouped: boolean;
  columns: readonly ShownColumn[];
  folded: boolean;
  onFold: () => void;
  onHide: () => void;
  limit: number;
  onMore: () => void;
  selection: Selection;
  left: (key: string) => void;
  onMoveKey: (entry: Entry, step: KeyStep) => void;
  table: boolean;
  /** The table scrolls sideways when narrow: no column leaves. */
  scrolls: boolean;
  /** Its title stays at the start then. */
  pins: boolean;
  /** In a table, the column whose header menu stands open from the start. */
  defaultOpenHeader?: string;
};

/**
 * One group of rows under its heading, which folds it shut and open. In a table the group's
 * rows stand under a header of their own, closed by a rule under the last row, with „Neu“
 * below it.
 */
function ListGroup({
  section,
  places,
  notes,
  grouped,
  columns,
  folded,
  onFold,
  onHide,
  limit,
  onMore,
  selection,
  left,
  onMoveKey,
  table,
  scrolls,
  pins,
  defaultOpenHeader,
}: ListGroupProps) {
  const { draft, startNew, newLabel, can, groupProperty } = useDatabaseView("DatabaseViewList");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const name = sectionName(section, groupProperty, messages);
  const ids = section.items.map((item) => item.id);
  const drafting = draft?.section === section.key ? draft : null;
  const more = section.items.length - limit;
  const creates = mayCreate(can, section.group);
  const rows = places.map((place) => (
    <ListRow
      key={place.key}
      place={place}
      note={notes.get(place.key)}
      columns={columns}
      selection={selection}
      left={left}
      onMoveKey={onMoveKey}
      table={table}
      scrolls={scrolls}
      pins={pins}
    />
  ));
  if (drafting) {
    // The draft stands among the rows at its place; past those that are kept leaving.
    let at = 0;
    let seen = 0;
    while (at < rows.length && seen < drafting.index) {
      if (!places[at]?.leaving) seen += 1;
      at += 1;
    }
    rows.splice(
      at,
      0,
      <div
        key={`draft-${drafting.index}`}
        role="row"
        className={cn(
          subgrid,
          "items-center bg-hover",
          table
            ? "min-h-(--control-md) border-b border-hairline ps-2 pointer-coarse:min-h-11"
            : "min-h-(--control-lg) rounded-md px-2",
        )}
      >
        <div role="gridcell" className="col-span-full flex min-w-0 items-center gap-2.5">
          <UnreadMark unread={false} />
          <span aria-hidden className="size-(--check-size) shrink-0" />
          <DraftField
            section={section.key}
            group={section.group}
            sectionIds={ids}
            index={drafting.index}
            className="min-w-0 flex-1 text-control text-fg"
          />
        </div>
      </div>,
    );
  }

  return (
    <div
      role="rowgroup"
      aria-label={grouped ? name : undefined}
      data-slot="database-view-group"
      className={cn(subgrid, grouped && (table ? "not-first:mt-6" : "not-first:mt-4"))}
    >
      {grouped && (
        <div role="row" className={cn(subgrid, "group/header")}>
          <div
            role="gridcell"
            className={cn(
              "col-span-full flex min-h-9 items-center gap-2 px-1",
              // In a table that scrolls sideways the heading stays in sight: as wide as the
              // box, at its start.
              scrolls &&
                "group-data-overflow/view:sticky group-data-overflow/view:left-0 group-data-overflow/view:w-[100cqi]",
            )}
          >
            <button
              type="button"
              aria-expanded={!folded}
              aria-label={words.fold(name)}
              onClick={onFold}
              className="touch-target relative flex size-6 shrink-0 items-center justify-center rounded-sm text-fg-muted hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            >
              <ChevronDownGlyph
                className={cn("transition-[rotate] spring-glide", folded && "-rotate-90")}
              />
            </button>
            <GroupName section={section} />
            <span className="text-sm text-fg-muted tabular-nums">{section.items.length}</span>
            {/* 2px apart: on a touch screen their targets lie under their faces (touch.css). */}
            <span className="touch-row flex items-center gap-0.5 opacity-0 transition-opacity spring-snap group-focus-within/header:opacity-100 group-hover/header:opacity-100 pointer-coarse:opacity-100">
              {creates && (
                <Button
                  variant="quiet"
                  size="sm"
                  iconOnly
                  aria-label={words.newIn(name, newLabel)}
                  onClick={() => startNew({ section: section.key, index: 0 })}
                >
                  <Icon icon={Add01Icon} size={16} />
                </Button>
              )}
              <Menu {...nonModal}>
                <MenuTrigger
                  render={<Button variant="quiet" size="sm" iconOnly aria-label={words.more} />}
                >
                  <Icon icon={MoreHorizontalIcon} size={16} />
                </MenuTrigger>
                <MenuContent>
                  <MenuItem icon={ViewOffIcon} onClick={onHide}>
                    {words.hideGroup}
                  </MenuItem>
                </MenuContent>
              </Menu>
            </span>
          </div>
        </div>
      )}
      {/* Folds by its row's height, from the full height to none: the rows below are pushed. */}
      <div
        data-slot="database-view-fold"
        data-folded={folded ? "" : undefined}
        className={cn(
          subgrid,
          "grid-rows-[1fr] transition-[grid-template-rows] spring-settle data-folded:grid-rows-[0fr] motion-reduce:transition-none",
        )}
      >
        {/* Clipped, not a scroller: a table's header still sticks to the page's scroll. */}
        <div inert={folded} className={cn(subgrid, "min-h-0 content-start overflow-clip")}>
          {table && (
            <TableHeader columns={columns} defaultOpen={defaultOpenHeader} scrolls={scrolls} />
          )}
          {rows}
          {more > 0 && (
            <div role="row" className={subgrid}>
              <div role="gridcell" className="col-span-full">
                <button
                  type="button"
                  onClick={onMore}
                  className={cn(
                    "flex w-full items-center gap-2.5 px-2 text-sm text-fg-muted hover:bg-hover hover:text-fg-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                    table
                      ? "h-(--control-md) border-b border-hairline pointer-coarse:h-11"
                      : "h-8 rounded-md",
                  )}
                >
                  {/* Its words start where the titles do. */}
                  <UnreadMark unread={false} />
                  <span aria-hidden className="size-(--check-size) shrink-0" />
                  {words.showMore(more)}
                </button>
              </div>
            </div>
          )}
          {creates && (
            <div role="row" className={subgrid}>
              <div role="gridcell" className="col-span-full">
                <button
                  type="button"
                  data-slot="database-view-add"
                  onClick={() => startNew({ section: section.key, index: section.items.length })}
                  className={cn(
                    "flex w-full items-center gap-2.5 px-2 text-sm text-fg-muted hover:bg-hover hover:text-fg-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                    // Under the table's last rule, on its rows' height.
                    table ? "h-(--control-md) pointer-coarse:h-11" : "h-8 rounded-md",
                  )}
                >
                  <UnreadMark unread={false} />
                  <span className="flex size-(--check-size) items-center justify-center">
                    <Icon icon={Add01Icon} size={14} />
                  </span>
                  {newLabel}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The two lines of a row with a note: its own and the note's. Where a row is higher than 36px (a
 * list's, a table's on a touch screen) its own line gives up the rest, so the note stands nearer
 * to its own name than to the next. A list's gives up what lies below its name as well, not where
 * chips on several lines reach down to the note.
 */
const notedRow = {
  table:
    "grid-rows-[minmax(var(--control-md),auto)_auto] pointer-coarse:grid-rows-[minmax(calc(var(--control-lg)-0.25rem),auto)_auto]",
  // The row's own 4px stand above it.
  list: "grid-rows-[minmax(calc(var(--control-lg)-0.75rem),auto)_auto]",
} as const;

/**
 * The row's ring (the keyboard's focus; in forced colours, chosen) once more, over what covers
 * its own: a pinned title and a note stand on a face of their own, and an outline is drawn under
 * what is placed inside its box.
 */
const ringOver = [
  "after:pointer-events-none after:absolute after:inset-0 after:-bottom-px after:z-3",
  "focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent",
  "forced-colors:data-selected:not-focus-visible:after:[outline:1px_solid_CanvasText] forced-colors:data-selected:not-focus-visible:after:-outline-offset-1",
].join(" ");

type ListRowProps = {
  place: Place<Entry>;
  /** The page's note on the record (`renderNote`), where it has one. */
  note: ReactNode;
  columns: readonly ShownColumn[];
  selection: Selection;
  left: (key: string) => void;
  onMoveKey: (entry: Entry, step: KeyStep) => void;
  table: boolean;
  scrolls: boolean;
  pins: boolean;
};

/**
 * A row: its mark, its title, its properties in the list's columns, its menu. Each is a cell of
 * its own, so a table's column header names the cells under it. The title and the properties
 * stand in one box, the row's body, which the quick keys lie over at its end (`row-keys.css`).
 */
function ListRow({
  place,
  note,
  columns,
  selection,
  left,
  onMoveKey,
  table,
  scrolls,
  pins,
}: ListRowProps) {
  const { editing, setEditing, commit, open, can, rowActions, look } =
    useDatabaseView("DatabaseViewList");
  const words = useRecordWords();
  const { item } = place.item;
  const key = place.key;
  const own = selection.itemProps(key);
  const chosen = selection.isSelected(key);
  const renaming = editing === item.id;
  const presence = placeProps(place, left);
  const menu = selection.menuProps(key);
  const rename = () => setEditing(item.id);
  const { unread, titleId, unreadId, nameProps } = useRecordName(item, renaming);
  const quick = quickActions(rowActions(item));
  // None while the title is renamed: the field's end and its caret could stand under them.
  const keys = quick.length > 0 && !renaming;
  const noted = note !== undefined;
  const noteId = useId();
  const noteFocus = useNoteFocus();

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      if (event.key === "F2" && may(can, "rename", item)) {
        event.preventDefault();
        rename();
        return;
      }
      const step =
        event.altKey && !event.metaKey && !event.ctrlKey ? KEY_STEPS[event.key] : undefined;
      if (step) {
        event.preventDefault();
        onMoveKey(place.item, step);
        return;
      }
    }
    own.onKeyDown(event);
  };

  return (
    <ContextMenu {...menu}>
      <ContextMenuTrigger
        {...own}
        {...presence}
        onKeyDown={onKeyDown}
        onTransitionEnd={onFaded(presence.onTransitionEnd)}
        onTransitionCancel={onFaded(presence.onTransitionCancel)}
        role="row"
        data-slot="database-view-row"
        data-glide={key}
        data-joining={place.joining ? "" : undefined}
        data-selected={chosen ? "" : undefined}
        {...nameProps}
        aria-describedby={noted ? noteId : undefined}
        render={<div />}
        className={cn(
          subgrid,
          noted && notedRow[table ? "table" : "list"],
          "group/row relative cursor-default items-center select-none",
          table
            ? [
                // One line on the control's height, a rule under it.
                "min-h-(--control-md) border-b border-hairline pointer-coarse:min-h-11",
                // Brought into view with the keys, a table's row stops below its sticky header.
                "scroll-mt-[calc(var(--database-view-top)+var(--control-md))] pointer-coarse:scroll-mt-[calc(var(--database-view-top)+2.75rem)]",
              ]
            : // Two records' chips stand 8px apart where they wrap, a record's own lines 4px.
              cn("min-h-(--control-lg) rounded-md px-2 pt-1", !noted && "pb-1"),
          "hover:bg-hover data-popup-open:bg-hover",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
          listTint,
          table && (noted || pins) && ringOver,
          glidePlace,
          !table &&
            "group-data-[rows=lines]/database:rounded-none group-data-[rows=lines]/database:border-b group-data-[rows=lines]/database:border-hairline",
        )}
      >
        {/* The title's and the properties' columns: what the quick keys lie over at its end
            fades out under them (`row-keys.css`). */}
        <div
          data-slot="database-view-row-body"
          data-quick={keys ? "" : undefined}
          style={keys ? ({ "--row-quick": quick.length } as CSSProperties) : undefined}
          className="col-[1/-2] grid grid-cols-subgrid items-center self-stretch"
        >
          <div
            role="gridcell"
            className={cn(
              "flex min-w-0 items-center gap-2.5",
              table ? cn(tableRule, "px-2") : "py-1",
              scrolls && pinnedInRow,
            )}
          >
            <UnreadMark unread={unread} />
            <ItemMark icon={item.icon} scope="row" />
            {renaming ? (
              <EditableName
                value={item.title}
                editing
                select="all"
                label={words.title}
                lang={item.titleLang}
                onEditingChange={(next) => {
                  if (!next) setEditing(null);
                }}
                onRename={(title) => {
                  commit({ type: "update", ids: [item.id], patch: { title } });
                  return undefined;
                }}
                className="min-w-0 flex-1 text-control text-fg"
              />
            ) : (
              <>
                <UnreadWord unread={unread} id={unreadId} />
                <span
                  id={titleId}
                  data-slot="database-view-title"
                  lang={titleLangOf(item)}
                  className={cn(
                    // It takes the rest of the cell, so „Öffnen“ after it stands at the cell's end.
                    "min-w-0 flex-1 truncate text-control",
                    item.title ? "text-fg" : "text-fg-muted",
                    unread && "font-medium",
                  )}
                >
                  {item.title || words.untitled}
                </span>
              </>
            )}
            {open && !renaming && (
              <button
                type="button"
                data-slot="database-view-open"
                data-last-below={keys ? columns[0]?.step?.leaves : undefined}
                // For the pointer only: Enter on the row opens it. As a Tab stop it would show
                // when the row has the focus and vanish as soon as Tab left the row for it,
                // dropping the focus on the page.
                tabIndex={-1}
                onClick={() => open(item.id)}
                className={cn(
                  "touch-target relative inline-flex h-6 shrink-0 items-center gap-1 rounded-sm bg-raised depth-plug px-1.5 text-xs font-medium text-fg-body",
                  // At the title cell's end edge, so it has the same x in every row (and in any
                  // layout that reuses this cell). Under the pointer or the keyboard's focus only,
                  // and out of the way until then: the title has the whole cell.
                  "hidden group-hover/row:inline-flex group-focus-visible/row:inline-flex pointer-coarse:hidden!",
                  "hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                  // Where the title's cell is the last before ⋯ (no property shown, or the first
                  // has left: `data-last-below`), the quick keys lie over its end: „Öffnen“
                  // stands clear of them and their fade.
                  keys &&
                    (columns.length === 0 ? "me-(--row-keys-clear)" : "me-(--row-cell-room,0px)"),
                )}
              >
                <Icon icon={SidebarRight01Icon} size={12} />
                {words.open}
              </button>
            )}
          </div>
          {columns.map(({ property, step, vars }, index) => (
            <div
              key={property.id}
              role="gridcell"
              data-slot="database-view-cell"
              {...leaveAt(step)}
              data-last-below={keys ? step?.last : undefined}
              style={vars as CSSProperties}
              className={cn(
                // At least its `--row-cell-min` and its `--row-cell-room`, else nothing.
                "flex min-w-[max(var(--row-cell-min,0px),var(--row-cell-room,0px))] items-center",
                table ? tableCell : "max-w-56 ps-4",
                // Where columns leave, the ones that stay keep a least of their own, a wider one
                // from 72rem on (`tableFit`): a chip is a word beside any title.
                table &&
                  !scrolls &&
                  "[--row-cell-min:var(--row-cell-narrow,0px)] @6xl/list:[--row-cell-min:var(--row-cell-wide,0px)]",
                scrolls && valueMost,
                keys && index === columns.length - 1 && keysRoom,
                // A list puts a figure at its column's end, also one whose change has no room; a
                // table starts every value at the left, as its column's name does (Notion's).
                !table &&
                  property.type === "number" &&
                  "justify-end [&_[data-slot=database-view-value]]:justify-end",
              )}
            >
              <PropertyEditor
                item={item}
                property={property}
                place="row"
                line={table}
                // A table's number with a change: the changes line up at the column's end.
                spread={
                  table &&
                  look.changes === "end" &&
                  property.type === "number" &&
                  Boolean(property.change)
                }
                // A tick has no key around it: 4px more puts it where its column's name starts.
                className={table && property.type === "checkbox" ? "px-1" : undefined}
              />
            </div>
          ))}
        </div>
        {/* At the end, in the last column: the ⋯ key has one x in every row. The quick keys
            stand before it, over the body's end, and take no room of their own. */}
        {/* 2px apart: where their targets grow (a coarse pointer), each keeps its own press. */}
        <div
          role="gridcell"
          data-slot="database-view-row-end"
          className={cn(
            "touch-row col-[-2/-1] flex items-center justify-end",
            table ? "px-(--row-end-pad)" : "ps-(--row-end-pad)",
          )}
        >
          {/* What the quick keys are placed from: they stand 2px before it. */}
          <span data-slot="database-view-row-keys" className="relative flex">
            <RowActionKeys item={item} actions={keys ? quick : []} />
            <Menu {...menu} {...nonModal}>
              <MenuTrigger
                render={
                  <Button
                    variant="quiet"
                    size="sm"
                    iconOnly
                    aria-label={words.more}
                    data-slot="database-view-row-more"
                    // It also shows while a value's popup is open, and always on a touch screen.
                    className={cn(
                      rowKeyShown,
                      "group-has-data-popup-open/row:opacity-100 pointer-coarse:opacity-100",
                    )}
                  />
                }
              >
                <Icon icon={MoreHorizontalIcon} size={16} />
              </MenuTrigger>
              <MenuContent align="end">
                <ItemMenuEntries id={item.id} onRename={rename} />
              </MenuContent>
            </Menu>
          </span>
        </div>
        {noted && table && (
          // The columns' rules beside the note, down to the row's line: they end only where it
          // stands over them.
          <div aria-hidden className="col-[1/-2] row-start-2 grid grid-cols-subgrid self-stretch">
            <span className={cn(tableRule, scrolls && pinnedInRow)} />
            {columns.map(({ property, step }) => (
              <span key={property.id} {...leaveAt(step)} className={tableRule} />
            ))}
          </div>
        )}
        {noted && (
          // The page's note, as wide as the row and asking for no width itself (`contain`), so no
          // column is measured by it. Over the first line, which its button's target reaches into.
          <div
            role="gridcell"
            className="relative z-2 col-span-full row-start-2 min-w-0 [contain:inline-size]"
          >
            <RowNote
              id={noteId}
              row={table ? "table" : "list"}
              {...noteFocus}
              className={cn(
                table && "px-2",
                // At the box's start however far the table is scrolled, and clear of the fade at
                // its end: always, or it would wrap anew as the page wakes and the box scrolls.
                scrolls && "sticky left-0 max-w-[100cqi] pe-(--scroll-fade-size,2.5rem)",
              )}
            >
              {note}
            </RowNote>
          </div>
        )}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ItemMenuEntries id={item.id} onRename={rename} />
      </ContextMenuContent>
    </ContextMenu>
  );
}

type TableHeaderProps = {
  columns: readonly ShownColumn[];
  /** The column whose menu stands open from the start. */
  defaultOpen?: string;
  /** The table scrolls sideways when narrow: no column leaves. */
  scrolls: boolean;
};

/**
 * A table's header: the title's column and each shown property's, named with their symbols, in
 * the rows' own columns, between two rules. It stays at the top of what scrolls while its rows
 * pass under it; in a grouped table it leaves with its group.
 */
function TableHeader({ columns, defaultOpen, scrolls }: TableHeaderProps) {
  const { view, properties, updateView, look } = useDatabaseView("DatabaseViewTable");
  const words = useRecordWords();
  const row = useRef<HTMLDivElement>(null);

  // A hidden column takes its key with it: the focus goes to the key that now stands in its
  // place, or the last one.
  const refocus = useRef<number | null>(null);
  useLayoutEffect(() => {
    const at = refocus.current;
    if (at === null) return;
    refocus.current = null;
    const keys = [
      ...(row.current?.querySelectorAll<HTMLElement>('[data-slot="database-view-header-key"]') ??
        []),
    ].filter((key) => key.offsetParent !== null);
    keys[Math.min(at, keys.length - 1)]?.focus();
  });

  return (
    <div
      ref={row}
      role="row"
      data-slot="database-view-header"
      className={cn(
        subgrid,
        "sticky top-(--database-view-top) z-10 min-h-(--control-md) border-y border-hairline",
        // The view's ground unless the page sets another (a header over a tinted region).
        "bg-[var(--database-view-head,var(--lf-ground))]",
        // On a touch screen each key is a finger high.
        "pointer-coarse:min-h-11",
        // Where the table scrolls sideways and its header is kept under the page's bar by
        // script (`useStuckHeaders`): moved down by as far as the page has scrolled past it.
        scrolls && "[translate:0_var(--database-view-head-y,0px)]",
        // Such a table's box is what the header would stick to, and the page's bar is not over
        // it: kept down by the bar's height there, the header would cover the first row.
        scrolls && "group-data-overflow/view:top-0",
      )}
    >
      {/* Once one column has said what it counts, its neighbours say it at once. */}
      <TooltipProvider>
        <HeaderCell
          id="title"
          index={0}
          type="title"
          leastSet={minColumnWidth("title")}
          label={words.title}
          icon={titleIcon}
          defaultOpen={defaultOpen === "title"}
          className={scrolls ? pinned : undefined}
          scrolls={scrolls}
        />
        {columns.map(({ property, step, vars }, index) => (
          <HeaderCell
            key={property.id}
            id={property.id}
            // The title's column is the first.
            index={index + 1}
            type={property.type}
            leastSet={leastWidth(property, look.chips)}
            label={property.label}
            icon={propertyIcon(property)}
            defaultOpen={defaultOpen === property.id}
            hint={property.hint}
            notes={propertyNotes(property)}
            change={property.type === "number" ? property.change : undefined}
            onHide={() => {
              // The title's key is the first; this column's is the one after its place.
              refocus.current = index + 1;
              updateView({ shown: hideProperty(properties, view, property.id) });
            }}
            step={step}
            vars={vars}
            scrolls={scrolls}
          />
        ))}
      </TooltipProvider>
      {/* Over the rows' menu keys, in the last column as theirs: named for a screen reader,
          which counts the columns. */}
      <div role="columnheader" className="col-[-2/-1]">
        <span className="sr-only">{words.actions}</span>
      </div>
    </div>
  );
}

type HeaderCellProps = {
  /** The property's id, or `title`. */
  id: string;
  /** The column's place in the table, the title's being 0. */
  index: number;
  /** What the column holds: its property's type, or `title`. */
  type: DatabaseColumnType;
  /** The narrowest its edge can be pulled to, in px. */
  leastSet: number;
  label: string;
  icon: IconSvgElement;
  defaultOpen: boolean;
  /** Hides the column. None for the title, which every row has. */
  onHide?: () => void;
  /** What the property's values count or mean, at the top of its menu. */
  hint?: string;
  /** What is said over the column's name: the hint, and what its change is held against. */
  notes?: readonly string[];
  /** A number's change, where its column shows one: the menu then sorts by it as well. */
  change?: DatabaseNumberChange;
  /** Where the column leaves; none for the title and in a table that scrolls sideways. */
  step?: ColumnFit["step"];
  /** The custom properties of the column's cells. */
  vars?: ShownColumn["vars"];
  scrolls: boolean;
  className?: string;
};

/** A column's sort as one choice of its menu: by the value, or by its change, either way. */
type HeaderSort = "asc" | "desc" | "change-asc" | "change-desc";

/**
 * A column's name, a key that opens its menu: sort either way, or hide it. The title's (the one
 * without `onHide`) puts its symbol where the rows' marks stand and its name over their titles.
 * On its end edge stands the edge that sets the column's width (`ColumnResize`).
 */
function HeaderCell({
  id,
  index,
  type,
  leastSet,
  label,
  icon,
  defaultOpen,
  onHide,
  hint,
  notes = [],
  change,
  step,
  vars,
  scrolls,
  className,
}: HeaderCellProps) {
  const [open, setOpen] = useState(defaultOpen);
  const keyRef = useRef<HTMLButtonElement>(null);
  const home = useHeaderHome(keyRef, index);
  const { view, updateView } = useDatabaseView("DatabaseViewTable");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const title = onHide === undefined;
  const least = scrolls
    ? `var(${columnWidthVar(index)}, 0px)`
    : view.widths?.[id] === undefined
      ? undefined
      : leastSet;
  const direction = view.sort?.property === id ? view.sort.direction : null;
  const sorted: HeaderSort | null =
    direction === null ? null : view.sort?.by === "change" ? `change-${direction}` : direction;
  const key = (
    <MenuTrigger
      render={
        <button
          ref={keyRef}
          type="button"
          data-slot="database-view-header-key"
          // Heard once, with the name: the menu's copy is for the eye.
          aria-description={notes.length > 0 ? notes.join(", ") : undefined}
          // The menu's alone: an open tooltip marks the key as well, and would hold the columns
          // as someone at work does (`useHeldFit`).
          data-popup-open={open ? "" : undefined}
          className={cn(
            "col-start-1 row-start-1 flex min-w-0 cursor-default items-center text-sm whitespace-nowrap text-fg-muted select-none",
            // On the cells' padding: the name starts where the values do.
            title ? "gap-2.5 px-2" : "gap-1.5 px-3",
            "hover:bg-hover hover:text-fg data-popup-open:bg-hover data-popup-open:text-fg",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
          )}
        />
      }
    >
      {/* The title's column names it past the unread mark's place, over the rows' titles. */}
      {title && <UnreadMark unread={false} />}
      {title ? (
        <span className="flex size-(--check-size) shrink-0 items-center justify-center">
          <Icon icon={icon} size={16} />
        </span>
      ) : (
        <Icon icon={icon} size={16} />
      )}
      <span className="min-w-0 truncate">{label}</span>
      {direction !== null && (
        <ArrowUpGlyph
          className={cn(
            "shrink-0 text-fg transition-[rotate] spring-seat",
            direction === "desc" && "rotate-180",
          )}
        />
      )}
    </MenuTrigger>
  );
  return (
    <div
      role="columnheader"
      {...leaveAt(step)}
      // Named by its column alone: the edge inside it has a name of its own, which is not the
      // column's.
      aria-label={label}
      aria-sort={direction === null ? undefined : direction === "asc" ? "ascending" : "descending"}
      // One cell that holds the key and, under it, what asks for a set width (`ColumnSpan`).
      className={cn(
        "relative grid min-w-0 grid-cols-[minmax(0,1fr)]",
        tableRule,
        scrolls ? nameMost : "max-w-(--row-name-most,none) group-data-fitting/view:max-w-none!",
        className,
      )}
      // A property's column with a width is held to it by its header: to the width itself in a
      // table that scrolls sideways, else to its type's least, where the table runs out of room.
      // The title's least is its track's own (45% of a narrow table).
      style={{ ...vars, ...(title ? undefined : { minWidth: least }) }}
    >
      <Menu
        {...nonModal}
        open={open}
        onOpenChange={(next) => {
          if (next) home.letGo();
          setOpen(next);
        }}
      >
        {notes.length > 0 ? (
          <Tooltip disabled={open}>
            <TooltipTrigger render={key} />
            {/* Its words start over the column's symbol. */}
            <TooltipContent align="start" alignOffset={4} className="wrap-break-word">
              {notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </TooltipContent>
          </Tooltip>
        ) : (
          key
        )}
        <MenuContent align="start" anchor={home.anchor} finalFocus={home.finalFocus}>
          {hint && (
            <p
              aria-hidden
              data-slot="database-view-hint"
              className="max-w-56 px-2 pt-1 pb-1.5 text-sm wrap-break-word text-fg-muted"
            >
              {hint}
            </p>
          )}
          {/* A choice here is done at once, as an action is: the menu closes on it. */}
          {/* Typed by the direction: unsorted (`null`) is still a controlled value, with no row
              chosen; `undefined` would let the group keep a choice of its own. */}
          <MenuRadioGroup<HeaderSort | null>
            value={sorted}
            onValueChange={(value) => {
              home.hold();
              updateView({
                sort: {
                  property: id,
                  direction: value?.endsWith("desc") ? "desc" : "asc",
                  ...(value?.startsWith("change") ? { by: "change" as const } : {}),
                },
              });
            }}
          >
            <MenuRadioItem value="asc" closeOnClick icon={ArrowUp01Icon}>
              {words.sortAscending}
            </MenuRadioItem>
            <MenuRadioItem value="desc" closeOnClick icon={ArrowDown01Icon}>
              {words.sortDescending}
            </MenuRadioItem>
            {change && (
              <>
                <MenuSeparator />
                {/* What the change is held against, said once here and not in every cell. */}
                {change.context && change.context !== hint && (
                  <p
                    aria-hidden
                    data-slot="database-view-change-context"
                    className="max-w-56 px-2 pt-1 pb-1.5 text-sm wrap-break-word text-fg-muted"
                  >
                    {change.context}
                  </p>
                )}
                <MenuRadioItem value="change-asc" closeOnClick icon={ArrowDownRight01Icon}>
                  {words.sortChangeAscending}
                </MenuRadioItem>
                <MenuRadioItem value="change-desc" closeOnClick icon={ArrowUpRight01Icon}>
                  {words.sortChangeDescending}
                </MenuRadioItem>
              </>
            )}
          </MenuRadioGroup>
          {onHide && (
            <>
              <MenuSeparator />
              <MenuItem icon={ViewOffIcon} onClick={onHide}>
                {words.hideProperty}
              </MenuItem>
            </>
          )}
        </MenuContent>
      </Menu>
      {!title && <ColumnSpan index={index} />}
      <ColumnResize id={id} index={index} type={type} least={leastSet} label={label} />
    </div>
  );
}
