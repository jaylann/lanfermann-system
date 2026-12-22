"use client";

import {
  type FocusEvent,
  type ReactNode,
  type SyntheticEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { whoseClick } from "@/components/selection/use-selection";
import type { Place } from "@/internal/presence";
import { cn } from "@/lib/cn";

import { useDatabaseView } from "./database-view-context";
import { holdsEntries } from "./item-menu";
import { UnreadMark, useOpensOnClick } from "./parts";
import type { DatabaseItem } from "./types";

/**
 * The page's notes (`renderNote`) on the records drawn, by the key of their place; those without
 * one are not in it. Asked once per place, so a row, its glide and its name read the same one. A
 * record on its way out keeps the note it was last drawn with, so it fades as it stood: the page
 * may not know it any more and is not asked.
 */
export function useRowNotes(
  places: readonly Place<{ item: DatabaseItem }>[],
): ReadonlyMap<string, ReactNode> {
  const { renderNote } = useDatabaseView("RowNote");
  const [drawn] = useState(() => new Map<string, ReactNode>());
  const notes = new Map<string, ReactNode>();
  if (renderNote) {
    for (const { key, item, leaving } of places) {
      const note = leaving ? drawn.get(key) : renderNote(item.item);
      if (holdsEntries(note)) notes.set(key, note);
    }
  }
  useLayoutEffect(() => {
    drawn.clear();
    for (const [key, note] of notes) drawn.set(key, note);
  });
  return notes;
}

/**
 * What a `GlideFrame` takes as its places: a note that comes or goes changes its row's height,
 * and the rows after it glide as they do when a row leaves.
 */
export function placesWithNotes(
  places: readonly { key: string }[],
  notes: ReadonlyMap<string, ReactNode>,
): string {
  return places.map(({ key }) => (notes.has(key) ? `${key}\t` : key)).join("\n");
}

/**
 * Keeps the keyboard on a record whose note went, or lost a button, from under the focus: it was
 * pressed and has done its work. The record takes the focus then, unless the page has put it
 * somewhere itself. A dialog opened from the note hands its focus up too (React's events leave a
 * portal): the record takes over from it only once the note is gone, and the dialog with it.
 * Spread what it returns on the note.
 */
export function useNoteFocus() {
  const held = useRef<{
    focused: Element;
    note: HTMLElement;
    record: HTMLElement | null;
    inside: boolean;
  } | null>(null);
  useLayoutEffect(() => {
    if (!held.current || document.activeElement === held.current.focused) return;
    const { note, record, inside } = held.current;
    held.current = null;
    if (document.activeElement !== document.body) return;
    if (inside || !note.isConnected) record?.focus({ preventScroll: true });
  });
  return {
    onFocus: ({ currentTarget: note, target: focused }: FocusEvent<HTMLElement>) => {
      const record = note.closest<HTMLElement>("[data-selection-item]");
      held.current = { focused, note, record, inside: note.contains(focused) };
    },
    onBlur: () => {
      held.current = null;
    },
  };
}

/**
 * Keeps what happens in a dialog opened from the note from the row: React hands it on out of the
 * portal, and a right click or a long press there would open the record's menu.
 */
function keepInPortal(event: SyntheticEvent<HTMLElement>) {
  if (!event.currentTarget.contains(event.target as Node)) event.stopPropagation();
}

/**
 * The note's face where it stands on a table's rules, which end where its words cross them: the
 * row's own, whatever the row wears (the view's ground, the wash under the pointer, the tint that
 * fades in over both).
 */
const onRules = [
  "isolate -me-2 bg-[var(--database-view-head,var(--lf-ground))] pe-2",
  "group-hover/row:bg-linear-to-r group-hover/row:from-hover group-hover/row:to-hover",
  "group-data-popup-open/row:bg-linear-to-r group-data-popup-open/row:from-hover group-data-popup-open/row:to-hover",
  "before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:bg-tint before:opacity-0 before:transition-opacity before:spring-settle group-data-selected/row:before:opacity-100",
  "forced-colors:bg-none forced-colors:before:hidden",
].join(" ");

export type RowNoteProps = {
  /** What describes the record (`aria-describedby`); none on the copy a hand carries. */
  id?: string;
  children: ReactNode;
  /** In a row: it starts where the titles do. In a table it also covers the rules it crosses. */
  row?: "list" | "table";
  className?: string;
} & Partial<ReturnType<typeof useNoteFocus>>;

/**
 * The page's note on a record: its chips, its words and its button on one line, which wraps where
 * it is too narrow. Words that would break beside the chips take a line of their own, with room
 * kept for the button after them.
 *
 * A press in it is the page's: it opens nothing and lifts no card (`data-no-drag`). With a mouse
 * a click beside its button still chooses the record.
 */
export function RowNote({ id, children, row, className, onFocus, onBlur }: RowNoteProps) {
  const opens = useOpensOnClick();
  return (
    <div className={cn("flex min-w-0", row && "gap-2.5", className)}>
      {row && (
        <>
          <UnreadMark unread={false} />
          <span aria-hidden className="w-(--check-size) shrink-0" />
        </>
      )}
      <div
        id={id}
        data-slot="database-view-note"
        data-no-drag=""
        onClick={(event) => {
          if (whoseClick(event, opens) === "open") event.stopPropagation();
        }}
        onDoubleClick={(event) => event.stopPropagation()}
        onContextMenu={keepInPortal}
        onTouchStart={keepInPortal}
        onFocus={onFocus}
        onBlur={onBlur}
        className={cn(
          "touch-row relative flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1.5 text-sm text-pretty wrap-anywhere text-fg-muted pointer-coarse:gap-y-2.5",
          "[&>:not([data-slot],:last-child)]:max-w-[max(100%-8.5rem,min(100%,20rem))]",
          row && "pb-2 pointer-coarse:pb-2.5",
          row === "table" && onRules,
        )}
      >
        {children}
      </div>
    </div>
  );
}
