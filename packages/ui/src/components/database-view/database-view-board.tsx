"use client";

import { Add01Icon, MoreHorizontalIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import {
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type TouchEvent,
  useEffect,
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
import { Icon } from "@/components/icon/icon";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/menu/menu";
import { itemBeside, type ItemBox, type Selection } from "@/components/selection/use-selection";
import { Skeleton, SkeletonGroup } from "@/components/skeleton/skeleton";
import { Glide, GlideFrame, glidePlace, onFaded, useLeaveWhenFaded } from "@/internal/glide";
import { type Place, placeProps, useLive, usePresence } from "@/internal/presence";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { may, mayCreate } from "./abilities";
import { useBoardDrag } from "./board/use-board-drag";
import { textRoom } from "./column-room";
import {
  itemOfPlace,
  movesBetweenGroups,
  ordersByHand,
  placeKey,
  takesMoves,
  useDatabaseView,
  useRecordWords,
} from "./database-view-context";
import { hasReason, showsValue, UnknownWord } from "./database-view-value";
import { ItemMenuEntries } from "./item-menu";
import {
  type DatabaseSection,
  gatherUnknown,
  groupsInOrder,
  holdsSeveral,
  type KeyStep,
  placeAt,
  shownProperties,
  stepTarget,
  type UnknownGroup,
} from "./model";
import { optionHue } from "./option-chip";
import {
  cardTitleWeight,
  DraftField,
  GroupName,
  ItemMark,
  nonModal,
  sectionName,
  titleLangOf,
  UnreadDot,
  UnreadWord,
  useRecordName,
  useViewSelection,
} from "./parts";
import { PropertyEditor } from "./property-editor";
import { placesWithNotes, RowNote, useNoteFocus, useRowNotes } from "./row-note";
import type { DatabaseItem, DatabaseProperty } from "./types";
import { hintIds } from "./value-details";

/** How many cards a column shows before „N weitere anzeigen“. */
const PAGE = 50;

type Entry = { key: string; item: DatabaseItem; section: string };
const entryKey = (entry: Entry) => entry.key;

const KEY_STEPS: Record<string, KeyStep> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Home: "top",
  End: "bottom",
};

/** Up and down a board stay in the card's column: the nearest card above or below it there. */
export function cardAcross(
  boxes: readonly ItemBox[],
  from: string,
  direction: "up" | "down",
): string | null {
  const start = boxes.find((box) => box.id === from);
  if (!start) return null;
  const column = boxes.filter((box) => Math.abs(box.left - start.left) <= 2 && box.id !== from);
  const beyond = column.filter((box) =>
    direction === "down" ? box.top >= start.bottom - 1 : box.bottom <= start.top + 1,
  );
  if (beyond.length === 0) return null;
  beyond.sort((a, b) => (direction === "down" ? a.top - b.top : b.top - a.top));
  return beyond[0]?.id ?? null;
}

/** Up to this width, in px, a word such as „k. A.“ would look lost on a row of its own. */
const SHORT_WORD = 96;

/**
 * The values of a card that nobody knows, a line for each word and reason: „Klicks, Klickrate:
 * k. A.“. A card names no other value, but these would say nothing without their names, and a line
 * for each would be the first thing read on it. The line is one value to the view's hints
 * (`useValueDetails`), so its reason opens once. A name whose value can be changed is the key that
 * changes it.
 *
 * The names come first in the room there is, as nothing else on the card says them: a word that
 * does not fit beside them goes below them, and is cut only where the card itself is narrower.
 *
 * A name's open field outlives what happens to the others of its line, which is why the line is
 * known by its word and reason and not by whose value comes first. When the field's own value
 * arrives from elsewhere the field closes, with what was typed: its key now stands on the value, in
 * a line of its own.
 */
function UnknownValues({
  item,
  groups,
  interactive,
}: {
  item: DatabaseItem;
  groups: readonly UnknownGroup[];
  interactive: boolean;
}) {
  const id = useId();
  return groups.map(({ unknown, properties }, index) => {
    const short = textRoom(unknown.word) <= SHORT_WORD;
    const word = (
      <span id={`${id}-${index}`} className="inline-flex max-w-full min-w-0">
        <UnknownWord unknown={unknown} />
      </span>
    );
    return (
      <div
        key={JSON.stringify([unknown.word, unknown.reason])}
        data-slot="database-view-unknown-line"
        data-value-details={hasReason(unknown) ? hintIds(properties) : undefined}
        className="-mx-1 flex min-h-6 max-w-[calc(100%+0.5rem)] min-w-0 flex-wrap items-center gap-x-1 rounded-sm px-1 text-sm text-fg-muted transition-[background-color] spring-snap data-showing:bg-hover"
      >
        {properties.map((property, at) => {
          const last = at === properties.length - 1;
          return (
            // Each name keeps its comma, and the last one a short word too, so that neither stands
            // at the start of a row unless the name alone fills the card.
            <span
              key={property.id}
              className="inline-flex max-w-full min-w-0 flex-wrap items-center"
            >
              <span className="inline-flex max-w-full min-w-0 items-center">
                {interactive ? (
                  <PropertyEditor
                    item={item}
                    property={property}
                    place="card"
                    wordId={`${id}-${index}`}
                  />
                ) : (
                  <span data-slot="database-view-unknown-name" className="truncate">
                    {property.label}
                  </span>
                )}
                <span className="shrink-0">{!last ? ", " : short ? ":\u00a0" : ": "}</span>
              </span>
              {last && short && word}
            </span>
          );
        })}
        {!short && word}
      </div>
    );
  });
}

/**
 * Keeps the focus on a value's key while the value moves on its card: one that is filled in leaves
 * the line of the unknown ones for a line of its own, and its key is another element there. The
 * props go on the box that holds the keys.
 *
 * Only for a key, or the field it has opened, that goes from the page with the focus on it: React
 * reports no blur then. Every blur that is heard means that the reader has gone elsewhere, and
 * nothing brings them back. It has to be heard on its way down: what a field saves as it is left
 * can be drawn before the same event comes up again, while the focus is still between the two.
 */
function useKeyKept() {
  const ref = useRef<HTMLDivElement>(null);
  /** What holds the focus, a key or the field it has opened, and the property it belongs to. */
  const held = useRef<{ element: Element; property: string } | null>(null);
  useEffect(() => {
    if (!held.current || held.current.element.isConnected) return;
    const key = `[data-property="${CSS.escape(held.current.property)}"]`;
    // Once: a value that was taken away has no key, and one it gets later is nobody's to focus.
    held.current = null;
    // An element that goes with the focus on it leaves the focus on the page.
    if (document.activeElement !== document.body) return;
    ref.current?.querySelector<HTMLElement>(key)?.focus({ preventScroll: true });
  });
  return {
    ref,
    onFocus: ({ target }: FocusEvent) => {
      const box = ref.current;
      // What a key has opened is drawn elsewhere on the page, but its events arrive here too.
      const key = box?.contains(target)
        ? target
        : box?.querySelector('[data-property][aria-expanded="true"]');
      const property = key instanceof HTMLElement ? key.dataset.property : undefined;
      held.current = property === undefined ? null : { element: target, property };
    },
    onBlurCapture: () => {
      held.current = null;
    },
  };
}

/** A card's face: its title, then each shown value it holds. The clone a hand carries is the same. */
export function CardBody({
  item,
  shown,
  title,
  interactive,
  note,
}: {
  item: DatabaseItem;
  shown: readonly DatabaseProperty[];
  /** What stands in the title's place: the title, or its field while it is renamed. */
  title: ReactNode;
  interactive: boolean;
  /** The page's note (`RowNote`), the card's last line. */
  note?: ReactNode;
}) {
  const filled = shown.filter((property) => showsValue(property, item.values[property.id]));
  const unknown = gatherUnknown(shown, item);
  const keyKept = useKeyKept();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 items-start gap-2 pe-6">
        {/*
         * In the title's line, before it: an unread title stands in by the dot and its gap, a read
         * one keeps the card's edge (Justin, 2026-12-15). One title line high, so the dot sits on
         * the first line's middle however many lines the title takes. 6px, and 6px to what
         * follows, as in a row.
         */}
        {item.unread === true && (
          <span
            aria-hidden
            data-slot="database-view-unread"
            data-unread=""
            className="-me-0.5 flex h-lh shrink-0 items-center text-control"
          >
            <UnreadDot />
          </span>
        )}
        {item.icon !== undefined && (
          <span aria-hidden className="mt-0.5 flex shrink-0 text-fg-muted">
            {item.icon}
          </span>
        )}
        {title}
      </div>
      {(filled.length > 0 || unknown.length > 0) && (
        <div
          {...keyKept}
          className={cn(
            "flex min-w-0 flex-col items-start gap-1",
            unknown.length > 0 && "touch-row",
          )}
        >
          {filled.map((property) => (
            // The copy reads what the card shows, in the same box: its change, its band, its line.
            <PropertyEditor
              key={property.id}
              item={item}
              property={interactive ? property : { ...property, readOnly: true }}
              place="card"
            />
          ))}
          <UnknownValues item={item} groups={unknown} interactive={interactive} />
        </div>
      )}
      {note}
    </div>
  );
}

/** The cut of a card: a bevelled part that is handled, or a flat panel with a hairline. */
export const cardFace = [
  "relative isolate flex min-w-0 flex-col rounded-xl bg-surface p-3 text-left",
  "depth-bevel group-data-[cards=flat]/database:depth-none group-data-[cards=flat]/database:inset-ring group-data-[cards=flat]/database:inset-ring-hairline",
].join(" ");

/**
 * The edge of a chosen card (`data-selected`): the accent around a bevelled face, a 2px ring
 * inside a flat one. The card wears it and so does the copy a hand carries of it, so nothing
 * changes when the copy hands over to the card (Justin, 2026-12-16, #339).
 */
const cardChosenEdge =
  "data-selected:depth-bevel-chosen group-data-[cards=flat]/database:data-selected:inset-ring-2 group-data-[cards=flat]/database:data-selected:inset-ring-accent";

export type DatabaseViewBoardProps = {
  className?: string;
};

/**
 * The records as cards in columns, Notion's board: a column for each option of the property the
 * view is grouped by, its name and count at its head and „Neu“ at its foot. A card is chosen as
 * a file is and opened with Enter or a double click; it is carried to another column or place by
 * dragging (a long press on a touch screen), and with Alt and the arrows. Chosen cards travel
 * together. Give the board a height (`className="h-[70vh]"`) to keep the columns' heads in
 * sight while it scrolls.
 */
export function DatabaseViewBoard({ className }: DatabaseViewBoardProps) {
  const state = useDatabaseView("DatabaseViewBoard");
  const {
    sections,
    view,
    properties,
    draft,
    groupProperty,
    selected,
    commit,
    announce,
    loading,
    items,
    label,
    look,
    updateView,
    can,
    marksUnread,
  } = state;
  const words = useRecordWords();
  const { messages } = useLocale();
  const shown = useMemo(() => shownProperties(properties, view), [properties, view]);
  const several = groupProperty ? holdsSeveral(groupProperty) : false;
  const [limits, setLimits] = useState<Readonly<Record<string, number>>>({});
  const limitOf = (key: string) => limits[key] ?? PAGE;

  const columns = sections;
  const entries = useMemo(
    () =>
      columns.flatMap((section) =>
        section.items.slice(0, limits[section.key] ?? PAGE).map((item) => ({
          key: placeKey(section.key, item.id, several),
          item,
          section: section.key,
        })),
      ),
    [columns, limits, several],
  );
  const scroller = useRef<HTMLDivElement>(null);
  const lane = useRef<HTMLDivElement>(null);
  const { places, left } = usePresence(entries, entryKey, lane);
  useLeaveWhenFaded(places, left);
  const notes = useRowNotes(places);
  const live = useLive();
  const [glide] = useState(() => new Glide(lane));

  const keys = useMemo(
    () => places.filter((place) => !place.leaving).map((place) => place.key),
    [places],
  );
  const selection = useViewSelection({
    keys,
    layout: "grid",
    across: cardAcross,
    beside: itemBeside,
  });

  // Where a card moved with the keys or a menu is drawn anew: the focus follows it.
  const refocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const key = refocus.current;
    if (key === null) return;
    refocus.current = null;
    const card = lane.current?.querySelector<HTMLElement>(
      `[data-selection-item="${CSS.escape(key)}"]`,
    );
    if (card && document.activeElement !== card) card.focus({ preventScroll: true });
    card?.scrollIntoView({ block: "nearest", inline: "nearest" });
  });

  /** Moves records into a column at a place among its cards, as one change. */
  const moveInto = (
    moving: readonly string[],
    fromSection: string,
    toKey: string,
    index: number,
    via: "pointer" | "keyboard" | "menu",
  ) => {
    const to = columns.find((section) => section.key === toKey);
    const from = columns.find((section) => section.key === fromSection);
    if (!to) return null;
    // Within its column a card keeps the sort's place (or the page's) where it has no own order;
    // across columns it moves only where the column's property may change.
    const allowed =
      toKey === fromSection ? ordersByHand(view, can) : takesMoves(groupProperty, toKey);
    if (!allowed) return null;
    const others = to.items.map((item) => item.id).filter((id) => !moving.includes(id));
    const place = placeAt(others, Math.min(index, others.length));
    commit({
      type: "move",
      ids: moving,
      from: from?.group ? moving.map((id) => ({ id, group: from.group! })) : undefined,
      group: to.group ?? undefined,
      place,
      via,
    });
    return { to, place, count: others.length + moving.length };
  };

  /**
   * The records a hand or a key carries from a card: every chosen one where it is chosen, but only
   * those of its own column where no record may change columns.
   */
  const carriedFrom = (key: string): string[] => {
    const id = itemOfPlace(key);
    if (!selected.has(id)) return [id];
    const own = places.find((place) => place.key === key)?.item.section;
    return columns
      .filter((section) => takesMoves(groupProperty, section.key) || section.key === own)
      .flatMap((section) => section.items.map((item) => item.id))
      .filter((other, index, all) => selected.has(other) && all.indexOf(other) === index);
  };

  const moveByKey = (entry: Entry, step: KeyStep) => {
    const runs = columns.map((section) => ({
      key: section.key,
      ids: section.items.map((item) => item.id),
    }));
    const target = stepTarget(
      runs,
      { section: entry.section, id: entry.item.id },
      step,
      "horizontal",
    );
    const across = target !== null && target.section !== entry.section;
    if (
      !target ||
      (across ? !takesMoves(groupProperty, target.section) : !ordersByHand(view, can))
    ) {
      announce(words.atEdge);
      return;
    }
    const moving = carriedFrom(entry.key);
    const done = moveInto(moving, entry.section, target.section, target.index, "keyboard");
    if (!done) return;
    refocus.current = placeKey(done.to.key, entry.item.id, several);
    const title = entry.item.title || words.untitled;
    announce(
      done.to.key === entry.section
        ? words.movedHere(title, done.place.index + 1, done.count)
        : words.moved(
            title,
            sectionName(done.to, groupProperty, messages),
            done.place.index + 1,
            done.count,
          ),
    );
  };

  const drag = useBoardDrag({
    scroller,
    lane,
    // A card is carried only where it can land somewhere else.
    enabled: !loading && (movesBetweenGroups(groupProperty) || ordersByHand(view, can)),
    tilt: look.tilt,
    landing: look.landing,
    looks: {
      "data-chips": look.chips,
      "data-cards": look.cards,
      "data-columns": look.columns,
      "data-tilt": look.tilt ? "" : undefined,
    },
    carried: (key) => {
      const ids = carriedFrom(key);
      const section = places.find((place) => place.key === key)?.item.section ?? "";
      // Each carried record by the place it is drawn in, the grabbed one first.
      const keysOf = ids.map((id) =>
        id === itemOfPlace(key)
          ? key
          : (places.find((place) => !place.leaving && itemOfPlace(place.key) === id)?.key ?? id),
      );
      return { keys: [key, ...keysOf.filter((other) => other !== key)], section };
    },
    onDrop: ({ keys: carriedKeys, from, to, index }) => {
      const moving = [...new Set(carriedKeys.map(itemOfPlace))];
      const ordered = columns
        .flatMap((section) => section.items.map((item) => item.id))
        .filter((id, at, all) => moving.includes(id) && all.indexOf(id) === at);
      const done = moveInto(ordered, from, to, index, "pointer");
      if (!done) return [];
      const title = items.find((item) => item.id === moving[0])?.title || words.untitled;
      announce(
        moving.length > 1
          ? words.movedMany(moving.length, sectionName(done.to, groupProperty, messages))
          : done.to.key === from
            ? words.movedHere(title, done.place.index + 1, done.count)
            : words.moved(
                title,
                sectionName(done.to, groupProperty, messages),
                done.place.index + 1,
                done.count,
              ),
      );
      // The grabbed card's place first: the copy lands on it.
      return moving.map((id) => placeKey(done.to.key, id, several));
    },
    onCancel: (key) =>
      announce(
        words.cancelled(
          items.find((item) => item.id === itemOfPlace(key))?.title || words.untitled,
        ),
      ),
    renderClone: (key) => {
      const item = items.find((entry) => entry.id === itemOfPlace(key));
      if (!item) return null;
      return (
        <div
          data-slot="database-view-carry-face"
          data-selected={selected.has(item.id) ? "" : undefined}
          className={cn(cardFace, cardChosenEdge)}
        >
          <CardBody
            item={item}
            shown={shown}
            interactive={false}
            note={notes.has(key) && <RowNote className="pt-0.5">{notes.get(key)}</RowNote>}
            title={
              <span
                lang={titleLangOf(item)}
                className={cn(
                  "min-w-0 text-control text-pretty break-words text-fg",
                  cardTitleWeight(item, marksUnread),
                )}
              >
                {item.title || words.untitled}
              </span>
            }
          />
        </div>
      );
    },
  });

  if (loading) return <BoardSkeleton label={words.loading} className={className} />;

  const bySection = new Map<string, Place<Entry>[]>();
  for (const place of places) {
    const list = bySection.get(place.item.section) ?? [];
    list.push(place);
    bySection.set(place.item.section, list);
  }

  return (
    <div
      ref={scroller}
      data-slot="database-view-board"
      data-live={live ? "" : undefined}
      data-choosing={selected.size > 0 ? "" : undefined}
      aria-label={label}
      aria-description={words.moveHint}
      {...selection.containerProps}
      className={cn(
        "group/view relative -mx-2 -my-2 min-w-0 overflow-x-auto overscroll-x-contain px-2 py-2 [overflow-anchor:none]",
        "data-dragging:snap-none pointer-coarse:snap-x pointer-coarse:snap-mandatory",
        className,
      )}
    >
      <div
        ref={lane}
        data-slot="database-view-lane"
        className="relative flex w-max min-w-full items-stretch gap-3"
      >
        {drag.socket}
        {columns.map((section) => (
          <BoardColumn
            key={section.key}
            section={section}
            places={bySection.get(section.key) ?? []}
            notes={notes}
            shown={shown}
            limit={limitOf(section.key)}
            onMore={() =>
              setLimits((old) => ({ ...old, [section.key]: limitOf(section.key) + PAGE }))
            }
            onHide={() => updateView({ hiddenGroups: [...(view.hiddenGroups ?? []), section.key] })}
            selection={selection}
            left={left}
            onMoveKey={moveByKey}
            takesTouch={drag.takesTouch}
            draftIndex={draft?.section === section.key ? draft.index : null}
          />
        ))}
        <GlideFrame
          glide={glide}
          change={`${columns.map((section) => section.key).join(",")}\n${placesWithNotes(places, notes)}`}
          groups={groupsInOrder(columns)}
        />
      </div>
      {drag.layer}
    </div>
  );
}

function BoardSkeleton({ label, className }: { label: string; className?: string }) {
  return (
    <SkeletonGroup label={label} className={cn("overflow-hidden", className)}>
      <div className="flex gap-3">
        {[3, 2, 4, 2].map((count, column) => (
          <span key={column} className="flex w-72 shrink-0 flex-col gap-2 rounded-xl bg-well p-2">
            <Skeleton className="mx-1 my-2.5 w-24 text-sm" />
            {Array.from({ length: count }, (_, index) => (
              <Skeleton key={index} shape="block" className="h-24 w-full rounded-xl" />
            ))}
          </span>
        ))}
      </div>
    </SkeletonGroup>
  );
}

/**
 * Quiet words in a column (its count, „N weitere anzeigen“, „Neu“) take the body text on a
 * tinted column: the muted text does not keep 4.5:1 on a hue's wash, and the body text does on
 * the wash and on the well, so on the column's mix of the two (`tokens.test.ts`).
 */
const onWash = "group-data-[columns=tinted]/database:text-fg-body";

type BoardColumnProps = {
  section: DatabaseSection;
  places: Place<Entry>[];
  /** The page's notes by the key of their record's place. */
  notes: ReadonlyMap<string, ReactNode>;
  shown: readonly DatabaseProperty[];
  limit: number;
  onMore: () => void;
  onHide: () => void;
  selection: Selection;
  left: (key: string) => void;
  onMoveKey: (entry: Entry, step: KeyStep) => void;
  takesTouch: (event: TouchEvent) => boolean;
  draftIndex: number | null;
};

/** One column: its head, its cards, „Neu“ at its foot. */
function BoardColumn({
  section,
  places,
  notes,
  shown,
  limit,
  onMore,
  onHide,
  selection,
  left,
  onMoveKey,
  takesTouch,
  draftIndex,
}: BoardColumnProps) {
  const { startNew, newLabel, can, groupProperty } = useDatabaseView("DatabaseViewBoard");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const name = sectionName(section, groupProperty, messages);
  const ids = section.items.map((item) => item.id);
  const more = section.items.length - limit;
  const creates = mayCreate(can, section.group);
  const hue = section.option ? optionHue[section.option.color ?? "default"] : optionHue.default;

  const cards = places.map((place) => (
    <BoardCard
      key={place.key}
      place={place}
      note={notes.get(place.key)}
      shown={shown}
      selection={selection}
      left={left}
      onMoveKey={onMoveKey}
      takesTouch={takesTouch}
    />
  ));
  if (draftIndex !== null) {
    let at = 0;
    let seen = 0;
    while (at < cards.length && seen < draftIndex) {
      if (!places[at]?.leaving) seen += 1;
      at += 1;
    }
    cards.splice(
      at,
      0,
      <div
        key={`draft-${draftIndex}`}
        role="row"
        data-slot="database-view-draft-card"
        className={cn(cardFace, "depth-bevel-chosen")}
      >
        <div role="gridcell">
          <DraftField
            section={section.key}
            group={section.group}
            sectionIds={ids}
            index={draftIndex}
            multiline
            className="text-control font-medium text-fg"
          />
        </div>
      </div>,
    );
  }

  return (
    <div
      role="rowgroup"
      aria-label={name}
      data-slot="database-view-column"
      data-board-column={section.key}
      className={cn(
        // `isolate`: the well (`before:-z-1`) stays behind the cards but in front of an
        // ancestor's own background (a card, a `Ground` region), which would cover it.
        "group/column relative isolate flex w-72 shrink-0 flex-col rounded-xl pointer-coarse:w-[min(18rem,85vw)] pointer-coarse:snap-start",
        "before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:bg-well",
        // A tinted column takes half its hue's wash, so the filled chip at its head still
        // stands out as a pill (the ground's own token: an alias would resolve on `:root`).
        "group-data-[columns=tinted]/database:before:bg-[color-mix(in_oklab,var(--option-soft)_50%,var(--lf-well))]",
        hue,
      )}
    >
      <div role="row" className="group/header sticky top-0 z-2 rounded-t-xl">
        <div role="gridcell" className="flex min-h-11 items-center gap-2 px-3">
          <GroupName section={section} />
          <span className={cn("text-sm text-fg-muted tabular-nums", onWash)}>
            {section.items.length}
          </span>
          {/* 2px apart: on a touch screen their targets lie under their faces (touch.css). */}
          <span className="touch-row ms-auto flex items-center gap-0.5 opacity-0 transition-opacity spring-snap group-focus-within/header:opacity-100 group-hover/column:opacity-100 pointer-coarse:opacity-100">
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
              <MenuContent align="end">
                <MenuItem icon={ViewOffIcon} onClick={onHide}>
                  {words.hideGroup}
                </MenuItem>
              </MenuContent>
            </Menu>
          </span>
        </div>
      </div>
      <div data-board-list className="flex flex-1 flex-col gap-2 px-2 pb-2">
        {cards}
        {more > 0 && (
          <div role="row" data-board-tail>
            <div role="gridcell">
              <button
                type="button"
                onClick={onMore}
                className={cn(
                  "flex h-8 w-full items-center rounded-md px-2 text-sm text-fg-muted hover:bg-hover hover:text-fg-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                  onWash,
                )}
              >
                {words.showMore(more)}
              </button>
            </div>
          </div>
        )}
        {creates && (
          <div role="row" data-board-tail>
            <div role="gridcell">
              <button
                type="button"
                data-slot="database-view-add"
                onClick={() => startNew({ section: section.key, index: section.items.length })}
                className={cn(
                  "flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm text-fg-muted hover:bg-hover hover:text-fg-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                  onWash,
                )}
              >
                <Icon icon={Add01Icon} size={14} />
                {newLabel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

type BoardCardProps = {
  place: Place<Entry>;
  /** The page's note on the record (`renderNote`), where it has one. */
  note: ReactNode;
  shown: readonly DatabaseProperty[];
  selection: Selection;
  left: (key: string) => void;
  onMoveKey: (entry: Entry, step: KeyStep) => void;
  /** Whether a touch that begins on the card is the board's long press (`useBoardDrag`). */
  takesTouch: (event: TouchEvent) => boolean;
};

/** A card: its title and values on a bevelled face, its menu, its mark. */
function BoardCard({ place, note, shown, selection, left, onMoveKey, takesTouch }: BoardCardProps) {
  const { editing, setEditing, commit, can, marksUnread } = useDatabaseView("DatabaseViewBoard");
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

  const title = renaming ? (
    <EditableName
      value={item.title}
      editing
      multiline
      label={words.title}
      lang={item.titleLang}
      onEditingChange={(next) => {
        if (!next) setEditing(null);
      }}
      onRename={(next) => {
        commit({ type: "update", ids: [item.id], patch: { title: next } });
        return undefined;
      }}
      className={cn("min-w-0 flex-1 text-control text-fg", cardTitleWeight(item, marksUnread))}
    />
  ) : (
    <>
      <UnreadWord unread={unread} id={unreadId} />
      <span
        id={titleId}
        data-slot="database-view-title"
        lang={titleLangOf(item)}
        className={cn(
          "min-w-0 text-control text-pretty break-words",
          cardTitleWeight(item, marksUnread),
          item.title ? "text-fg" : "text-fg-muted",
        )}
      >
        {item.title || words.untitled}
      </span>
    </>
  );

  return (
    <ContextMenu {...menu}>
      <ContextMenuTrigger
        {...own}
        {...presence}
        onKeyDown={onKeyDown}
        onTouchStart={(event) => {
          // The board's long press lifts the card, and let go without moving opens this menu.
          // Base UI's own would open it at 500 ms beside the lifted card: the touchmove that calls
          // it off is not sent while the finger is still within the browser's slop. Its stop is
          // kept, so no menu or drawer around the board takes this touch either.
          if (!takesTouch(event)) return;
          event.preventBaseUIHandler();
          event.stopPropagation();
        }}
        onTransitionEnd={onFaded(presence.onTransitionEnd)}
        onTransitionCancel={onFaded(presence.onTransitionCancel)}
        role="row"
        data-slot="database-view-card"
        data-board-place={key}
        data-glide={key}
        data-joining={place.joining ? "" : undefined}
        data-selected={chosen ? "" : undefined}
        {...nameProps}
        aria-describedby={note === undefined ? undefined : noteId}
        render={<div />}
        className={cn(
          cardFace,
          "group/card cursor-default touch-manipulation select-none [-webkit-touch-callout:none]",
          // The chosen edge eases in on `settle` and what is given up leaves on `leave`.
          cardChosenEdge,
          // Under the pointer the face takes the highlight, laid over it.
          "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-hover after:opacity-0 after:transition-opacity after:spring-snap hover:after:opacity-100 data-popup-open:after:opacity-100",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          glidePlace,
          "board-place",
        )}
      >
        <div role="gridcell">
          <CardBody
            item={item}
            shown={shown}
            title={title}
            interactive
            note={
              note !== undefined && (
                <RowNote id={noteId} className="pt-0.5" {...noteFocus}>
                  {note}
                </RowNote>
              )
            }
          />
          <span className="absolute end-2 top-2 flex items-center gap-1">
            <Menu {...menu} {...nonModal}>
              <MenuTrigger
                render={
                  <Button
                    variant="quiet"
                    size="sm"
                    iconOnly
                    aria-label={words.more}
                    className="size-6 bg-surface opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 pointer-coarse:hidden"
                  />
                }
              >
                <Icon icon={MoreHorizontalIcon} size={16} />
              </MenuTrigger>
              <MenuContent align="end">
                <ItemMenuEntries id={item.id} onRename={rename} />
              </MenuContent>
            </Menu>
            <ItemMark scope="card" />
          </span>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ItemMenuEntries id={item.id} onRename={rename} />
      </ContextMenuContent>
    </ContextMenu>
  );
}
