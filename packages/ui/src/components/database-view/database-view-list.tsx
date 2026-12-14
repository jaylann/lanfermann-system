"use client";

import {
  Add01Icon,
  LeftToRightListBulletIcon,
  MoreHorizontalIcon,
  SidebarRight01Icon,
  ViewOffIcon,
} from "@hugeicons/core-free-icons";
import { type KeyboardEvent, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/context-menu/context-menu";
import { EditableName } from "@/components/editable-name/editable-name";
import { Empty, EmptyActions, EmptyMedia, EmptyText, EmptyTitle } from "@/components/empty/empty";
import { Icon } from "@/components/icon/icon";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/menu/menu";
import type { Selection } from "@/components/selection/use-selection";
import { Skeleton, SkeletonGroup } from "@/components/skeleton/skeleton";
import { Glide, GlideFrame, glidePlace, onFaded, useLeaveWhenFaded } from "@/internal/glide";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { listTint } from "@/internal/list-mark";
import { type Place, placeProps, useLive, usePresence } from "@/internal/presence";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import {
  movesBetweenGroups,
  ordersByHand,
  placeKey,
  useDatabaseView,
} from "./database-view-context";
import { ItemMenuEntries } from "./item-menu";
import {
  type DatabaseSection,
  holdsSeveral,
  type KeyStep,
  placeAt,
  shownProperties,
  stepTarget,
} from "./model";
import {
  DraftField,
  GroupName,
  ItemMark,
  nonModal,
  sectionName,
  UnreadMark,
  UnreadWord,
  useViewSelection,
} from "./parts";
import { PropertyEditor } from "./property-editor";
import { RowActionKeys } from "./row-actions";
import type { DatabaseItem, DatabaseProperty } from "./types";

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
 * Below these widths of the list a row shows fewer properties, so its title keeps room: the
 * first two stay down to 42rem, the first down to 18rem (a phone keeps one), none below.
 */
const narrowHides = ["@max-2xs/list:hidden", "@max-md/list:hidden", "@max-2xl/list:hidden"];
const hideAt = (index: number) => narrowHides[Math.min(index, narrowHides.length - 1)] ?? "";

/** Every part of the list lines up on the list's own columns: the title, each property, the key. */
const subgrid = "col-span-full grid grid-cols-subgrid";

export type DatabaseViewListProps = { className?: string };

/**
 * The records as rows, Notion's list: the title at the start, the shown properties at the end,
 * each lined up with the same property in every other row, under the groups of the view. A row
 * is chosen as a file is, opened with Enter or a double click (or „Öffnen“ under the pointer),
 * renamed with F2, and its values change where they stand. Alt and the arrows move it, also into
 * the group before or after. „Neu“ under a group writes a new record in place.
 */
export function DatabaseViewList({ className }: DatabaseViewListProps) {
  const state = useDatabaseView("DatabaseViewList");
  const {
    sections,
    view,
    properties,
    draft,
    setDraft,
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
  } = state;
  const { messages } = useLocale();
  const words = messages.databaseView;
  const shown = useMemo(() => shownProperties(properties, view), [properties, view]);
  const grouped = sections.some((section) => section.group !== null);
  const several = groupProperty ? holdsSeveral(groupProperty) : false;

  const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set());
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
  const box = useRef<HTMLDivElement>(null);
  const { places, left } = usePresence(entries, entryKey, box);
  useLeaveWhenFaded(places, left);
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
    if (!target || (across ? !movesBetweenGroups(groupProperty) : !ordersByHand(view, can))) {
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
            sectionName(to, words.noValue),
            place.index + 1,
            others.length + moving.length,
          ),
    );
  };

  if (loading) return <ListSkeleton label={words.loading} className={className} />;

  if (items.length === 0 && draft === null) {
    const first = groups[0] ?? sections[0];
    return (
      <Empty className={className}>
        <EmptyMedia>
          <Icon icon={LeftToRightListBulletIcon} size={20} />
        </EmptyMedia>
        <EmptyTitle>{words.emptyTitle}</EmptyTitle>
        <EmptyText>{words.emptyText}</EmptyText>
        {first && can.create && (
          <EmptyActions>
            <Button onClick={() => setDraft({ section: first.key, index: 0 })}>
              <Icon icon={Add01Icon} size={16} />
              {words.new}
            </Button>
          </EmptyActions>
        )}
      </Empty>
    );
  }

  if (visible.length === 0 && draft === null) {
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
      data-slot="database-view-list"
      data-live={live ? "" : undefined}
      data-choosing={selected.size > 0 ? "" : undefined}
      aria-label={label}
      {...selection.containerProps}
      className={cn("group/view @container/list grid min-w-0 content-start", className)}
      style={{ gridTemplateColumns: `minmax(0,1fr) repeat(${shown.length}, auto) auto` }}
    >
      {groups.map((section) => (
        <ListGroup
          key={section.key}
          section={section}
          places={bySection.get(section.key) ?? []}
          grouped={grouped}
          shown={shown}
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
        />
      ))}
      <GlideFrame
        glide={glide}
        change={`${groups.map((section) => section.key).join(",")}\n${places.map((place) => place.key).join("\n")}`}
      />
    </div>
  );
}

function ListSkeleton({ label, className }: { label: string; className?: string }) {
  return (
    <SkeletonGroup label={label} className={cn("flex flex-col", className)}>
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
  grouped: boolean;
  shown: readonly DatabaseProperty[];
  folded: boolean;
  onFold: () => void;
  onHide: () => void;
  limit: number;
  onMore: () => void;
  selection: Selection;
  left: (key: string) => void;
  onMoveKey: (entry: Entry, step: KeyStep) => void;
};

/** One group of rows under its header, which folds it shut and open. */
function ListGroup({
  section,
  places,
  grouped,
  shown,
  folded,
  onFold,
  onHide,
  limit,
  onMore,
  selection,
  left,
  onMoveKey,
}: ListGroupProps) {
  const { draft, setDraft, can, marksUnread } = useDatabaseView("DatabaseViewList");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const name = sectionName(section, words.noValue);
  const ids = section.items.map((item) => item.id);
  const drafting = draft?.section === section.key ? draft : null;
  const more = section.items.length - limit;
  const rows = places.map((place) => (
    <ListRow
      key={place.key}
      place={place}
      shown={shown}
      selection={selection}
      left={left}
      onMoveKey={onMoveKey}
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
        className={cn(subgrid, "min-h-(--control-lg) items-center rounded-md bg-hover px-2")}
      >
        <div role="gridcell" className="col-span-full flex min-w-0 items-center gap-2.5">
          <UnreadMark unread={false} className="-me-1" />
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
      className={cn(subgrid, grouped && "not-first:mt-4")}
    >
      {grouped && (
        <div role="row" className={cn(subgrid, "group/header")}>
          <div role="gridcell" className="col-span-full flex min-h-9 items-center gap-2 px-1">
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
              {can.create && (
                <Button
                  variant="quiet"
                  size="sm"
                  iconOnly
                  aria-label={words.newIn(name)}
                  onClick={() => setDraft({ section: section.key, index: 0 })}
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
        <div inert={folded} className={cn(subgrid, "min-h-0 content-start overflow-hidden")}>
          {rows}
          {more > 0 && (
            <div role="row" className={subgrid}>
              <div role="gridcell" className="col-span-full">
                <button
                  type="button"
                  onClick={onMore}
                  className={cn(
                    "flex h-8 w-full items-center rounded-md px-2 ps-[calc(0.5rem+var(--check-size)+0.625rem)] text-sm text-fg-muted hover:bg-hover hover:text-fg-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                    // Past the unread mark's place as well (`UnreadMark`, 0.75rem with its gap).
                    marksUnread && "ps-[calc(1.25rem+var(--check-size)+0.625rem)]",
                  )}
                >
                  {words.showMore(more)}
                </button>
              </div>
            </div>
          )}
          {can.create && (
            <div role="row" className={subgrid}>
              <div role="gridcell" className="col-span-full">
                <button
                  type="button"
                  data-slot="database-view-add"
                  onClick={() => setDraft({ section: section.key, index: section.items.length })}
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm text-fg-muted hover:bg-hover hover:text-fg-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                >
                  <UnreadMark unread={false} className="-me-1" />
                  <span className="flex size-(--check-size) items-center justify-center">
                    <Icon icon={Add01Icon} size={14} />
                  </span>
                  {words.new}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type ListRowProps = {
  place: Place<Entry>;
  shown: readonly DatabaseProperty[];
  selection: Selection;
  left: (key: string) => void;
  onMoveKey: (entry: Entry, step: KeyStep) => void;
};

/** A row: its mark, its title, its properties in the list's columns, its menu. */
function ListRow({ place, shown, selection, left, onMoveKey }: ListRowProps) {
  const { editing, setEditing, commit, open, can } = useDatabaseView("DatabaseViewList");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const { item } = place.item;
  const key = place.key;
  const own = selection.itemProps(key);
  const chosen = selection.isSelected(key);
  const renaming = editing === item.id;
  const presence = placeProps(place, left);
  const menu = selection.menuProps(key);
  const rename = () => setEditing(item.id);
  const unread = item.unread === true;
  // An unread row is named by its title, which says „Ungelesen“ first (`UnreadWord`).
  const titleId = useId();
  const namedByTitle = unread && !renaming;

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      if (event.key === "F2" && can.rename) {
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
        data-unread={unread ? "" : undefined}
        aria-label={namedByTitle ? undefined : item.title || words.untitled}
        aria-labelledby={namedByTitle ? titleId : undefined}
        render={<div />}
        className={cn(
          subgrid,
          "group/row relative min-h-(--control-lg) cursor-default items-center rounded-md px-2 select-none",
          "hover:bg-hover data-popup-open:bg-hover",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
          listTint,
          glidePlace,
          "group-data-[rows=lines]/database:rounded-none group-data-[rows=lines]/database:border-b group-data-[rows=lines]/database:border-hairline",
        )}
      >
        <div role="gridcell" className={cn(subgrid, "items-center")}>
          <div className="flex min-w-0 items-center gap-2.5 py-1">
            <UnreadMark unread={unread} className="-me-1" />
            <ItemMark icon={item.icon} scope="row" />
            {renaming ? (
              <EditableName
                value={item.title}
                editing
                select="all"
                label={words.title}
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
              <span
                id={titleId}
                data-slot="database-view-title"
                className={cn(
                  // It takes the rest of the cell, so „Öffnen“ after it stands at the cell's end.
                  "min-w-0 flex-1 truncate text-control",
                  item.title ? "text-fg" : "text-fg-muted",
                  unread && "font-medium",
                )}
              >
                <UnreadWord unread={unread} />
                {item.title || words.untitled}
              </span>
            )}
            {open && !renaming && (
              <button
                type="button"
                data-slot="database-view-open"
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
                )}
              >
                <Icon icon={SidebarRight01Icon} size={12} />
                {words.open}
              </button>
            )}
          </div>
          {shown.map((property, index) => (
            <div
              key={property.id}
              data-slot="database-view-cell"
              className={cn(
                "flex max-w-56 min-w-0 items-center ps-4",
                property.type === "number" && "justify-end",
                hideAt(index),
              )}
            >
              <PropertyEditor item={item} property={property} place="row" />
            </div>
          ))}
          {/* At the end: the ⋯ key has one x in every row, however many keys stand before it. */}
          <div className="flex items-center justify-end gap-0.5 ps-2">
            <RowActionKeys item={item} />
            <Menu {...menu} {...nonModal}>
              <MenuTrigger
                render={
                  <Button
                    variant="quiet"
                    size="sm"
                    iconOnly
                    aria-label={words.more}
                    className="opacity-0 group-hover/row:opacity-100 group-focus-visible/row:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 pointer-coarse:opacity-100"
                  />
                }
              >
                <Icon icon={MoreHorizontalIcon} size={16} />
              </MenuTrigger>
              <MenuContent align="end">
                <ItemMenuEntries id={item.id} onRename={rename} />
              </MenuContent>
            </Menu>
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ItemMenuEntries id={item.id} onRename={rename} />
      </ContextMenuContent>
    </ContextMenu>
  );
}
