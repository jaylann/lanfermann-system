"use client";

import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

import { zoomOf } from "@/internal/glide";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { useDatabaseView } from "./database-view-context";
import {
  clampWidth,
  COLUMN_STEP,
  COLUMN_STEP_LARGE,
  type DatabaseColumnType,
  MAX_COLUMN_WIDTH,
  withWidth,
} from "./model";

/** How far a press on a column's edge travels before it is a pull, in px. */
const DRAG_SLOP = 4;

/**
 * The custom properties a table's columns are sized by, on the table itself, counted from the
 * title's column (0): the track of a column that has a width set, and that width as a length
 * (what the column's header asks for, see `ColumnSpan`). A column without them keeps its
 * automatic track, the fallback in the table's template. They are properties so that a pull can
 * write a width on every move without a render, and every group's header and rows follow.
 */
export const columnTrackVar = (index: number): string => `--database-view-column-${index}`;
export const columnWidthVar = (index: number): string => `--database-view-column-width-${index}`;

/**
 * The most a title keeps where the first column's stars need the room (`ViewFit.titleMost`), on
 * the table itself, so that a title being pulled is held to it as well.
 */
export const titleMostVar = "--database-view-title-most";

/** Below this width a table is narrow: Tailwind's `2xl`, 42rem. */
const NARROW = "42rem";

/**
 * The track of a column set to a width.
 *
 * In a table that scrolls sideways (`scrolls`) it is that width, which the column's header asks
 * for as its least: there is no room to run out of. A last column set narrower than its rows'
 * quick keys keeps their room. The title's keeps to 45% of a narrow table, or a width set on a
 * desktop would fill a phone, and, where it is pinned (`pins`), of any: the other columns are
 * read in what it leaves.
 *
 * In a table that takes columns away, a set width is the most a column takes. The title's takes
 * that width where there is room and narrows to its least where there is not, no further than an
 * automatic one does. A property's is as wide as its content asks for up to the width, and its
 * header asks for exactly that (`ColumnSpan`): so the column is as wide as set, narrows before
 * the table would grow wider than its box, and takes no room at all once a narrow table hides
 * its cells.
 */
export function columnTrack(
  type: DatabaseColumnType,
  px: number,
  { scrolls, pins }: { scrolls: boolean; pins: boolean },
): string {
  if (type !== "title") return scrolls ? `minmax(auto,${px}px)` : `fit-content(${px}px)`;
  if (pins) return `min(${px}px,45%)`;
  // From 42rem on the second length is longer than any width a column can have.
  if (scrolls) return `min(${px}px,max(45%,(100% - ${NARROW}) * 999))`;
  return `minmax(min(${px}px,15rem,45%,var(${titleMostVar},100%)),${px}px)`;
}

/** How a table is drawn, as it says itself: the track of a column someone pulls follows it. */
const drawnAs = (table: HTMLElement) => ({
  scrolls: table.dataset.narrow !== undefined,
  pins: table.dataset.pin !== undefined,
});

/**
 * What makes a property's column as wide as it is set, inside its header cell: a box of no
 * height that asks for the set width, and gives way where the column gets less. Nothing where
 * no width is set.
 */
export function ColumnSpan({ index }: { index: number }) {
  return (
    <span
      aria-hidden
      data-slot="database-view-column-span"
      className="pointer-events-none col-start-1 row-start-1 h-0 max-w-full"
      style={{ width: `var(${columnWidthVar(index)}, 0px)` }}
    />
  );
}

/** A pull on a column's edge, from the press to the release. */
type Pull = {
  pointer: number;
  table: HTMLElement;
  startX: number;
  /** The column's width when it was pressed, as it is drawn. */
  start: number;
  zoom: number;
  /** 1 where the column's end is on the right, -1 where it is on the left. */
  sign: 1 | -1;
  moved: boolean;
  /** The width it is drawn at now. */
  width: number;
  /** What the table's two properties held before, to go back to. */
  was: readonly [string, string];
};

/** The header cell an edge belongs to, and the table it stands in. */
function partsOf(handle: HTMLElement): { cell: HTMLElement; table: HTMLElement } | null {
  const cell = handle.closest<HTMLElement>('[role="columnheader"]');
  const table = handle.closest<HTMLElement>('[data-slot="database-view-table"]');
  return cell && table ? { cell, table } : null;
}

function read(table: HTMLElement, index: number): readonly [string, string] {
  return [
    table.style.getPropertyValue(columnTrackVar(index)),
    table.style.getPropertyValue(columnWidthVar(index)),
  ];
}

function write(table: HTMLElement, index: number, [track, width]: readonly [string, string]): void {
  if (track) table.style.setProperty(columnTrackVar(index), track);
  else table.style.removeProperty(columnTrackVar(index));
  if (width) table.style.setProperty(columnWidthVar(index), width);
  else table.style.removeProperty(columnWidthVar(index));
}

/** How wide a header cell is drawn, in its own px. */
function drawnWidth(cell: HTMLElement, table: HTMLElement): number {
  return cell.getBoundingClientRect().width / zoomOf(table);
}

/**
 * The width at which a column shows its widest value whole: its name's and every shown row's.
 * Measured by letting the column take what its content asks for, for one read; nothing is
 * drawn that way.
 */
function fittingWidth(cell: HTMLElement, table: HTMLElement, index: number, least: number): number {
  const was = read(table, index);
  const { minWidth } = cell.style;
  write(table, index, ["max-content", "0px"]);
  cell.style.minWidth = "0px";
  // Its cells ask for all they hold, not only for the most an automatic column takes.
  table.toggleAttribute("data-fitting", true);
  const width = drawnWidth(cell, table);
  table.toggleAttribute("data-fitting", false);
  cell.style.minWidth = minWidth;
  write(table, index, was);
  return clampWidth(least, Math.ceil(width));
}

export type ColumnResizeProps = {
  /** The column's key in the view's `widths`: the property's id, or `title`. */
  id: string;
  /** Its place among the table's columns, the title's being 0. */
  index: number;
  /** The column's name, for the edge's own name. */
  label: string;
  /** What the column holds. */
  type: DatabaseColumnType;
  /** The least it can be, in px. */
  least: number;
};

/**
 * The edge of a table's column, at the end of its header cell: pulled, the column follows the
 * pointer, written on every move with no transition, and its width is written into the view
 * once, when the edge is let go. A double click (or Enter) fits the column to its widest shown
 * value, and on a column that is fitted gives it back to its automatic width. With the
 * keyboard, Left and Right move the edge by 16px, with Shift by 64px, and Home takes the column
 * to its least. Escape, or a press taken away by the system, puts a pulled column back.
 *
 * Its header cell must be positioned; the table must carry the column's two properties in its
 * template (`columnTrackVar`, `columnWidthVar`).
 */
export function ColumnResize({ id, index, label, type, least }: ColumnResizeProps) {
  const { view, updateView } = useDatabaseView("DatabaseViewTable");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const pull = useRef<Pull | null>(null);
  // An automatic column's width is not known until it is looked at: read when the edge takes
  // the focus, which is when assistive tech says it.
  const [measured, setMeasured] = useState<number | null>(null);

  const kept = view.widths?.[id];
  const set = kept === undefined ? undefined : clampWidth(least, kept);

  const keep = (px: number | null) => {
    if (px === (set ?? null)) return;
    updateView({ widths: withWidth(view, id, px) });
  };

  const fit = (handle: HTMLElement) => {
    const parts = partsOf(handle);
    if (!parts) return;
    const fitting = fittingWidth(parts.cell, parts.table, index, least);
    // Fitted already (within a px of rounding): back to the automatic width.
    keep(set !== undefined && Math.abs(set - fitting) <= 1 ? null : fitting);
  };

  const end = (handle: HTMLElement, commit: boolean) => {
    const held = pull.current;
    if (!held) return;
    pull.current = null;
    if (handle.hasPointerCapture(held.pointer)) handle.releasePointerCapture(held.pointer);
    delete handle.dataset.dragging;
    if (!held.moved) return;
    if (commit && held.width !== set) keep(held.width);
    else write(held.table, index, held.was);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // One hand at a time; the main button only.
    if (event.button !== 0 || pull.current) return;
    const handle = event.currentTarget;
    const parts = partsOf(handle);
    if (!parts) return;
    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      // A pointer that is gone already cannot be captured: the pull then ends with the first
      // move that finds no button down.
    }
    const start = drawnWidth(parts.cell, parts.table);
    pull.current = {
      pointer: event.pointerId,
      table: parts.table,
      startX: event.clientX,
      start,
      zoom: zoomOf(parts.table),
      sign: getComputedStyle(handle).direction === "rtl" ? -1 : 1,
      moved: false,
      width: Math.round(start),
      was: read(parts.table, index),
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const held = pull.current;
    if (!held || held.pointer !== event.pointerId) return;
    const handle = event.currentTarget;
    // Let go without our knowing (the pointer was not captured): keep what it shows.
    if (event.buttons === 0 && !handle.hasPointerCapture(event.pointerId)) {
      end(handle, true);
      return;
    }
    const dx = ((event.clientX - held.startX) / held.zoom) * held.sign;
    if (!held.moved && Math.abs(dx) < DRAG_SLOP) return;
    if (!held.moved) {
      held.moved = true;
      handle.dataset.dragging = "";
    }
    const width = clampWidth(least, held.start + dx);
    if (width === held.width && held.table.style.getPropertyValue(columnWidthVar(index))) return;
    held.width = width;
    // Where the hand has it, at once: a transition retargeted on every move stalls (motion.md).
    write(held.table, index, [columnTrack(type, width, drawnAs(held.table)), `${width}px`]);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const handle = event.currentTarget;
    if (event.key === "Escape" && pull.current) {
      event.preventDefault();
      end(handle, false);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || pull.current) return;
    const parts = partsOf(handle);
    if (!parts) return;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight": {
        const towardsEnd =
          (event.key === "ArrowRight") === (getComputedStyle(handle).direction !== "rtl");
        const step = event.shiftKey ? COLUMN_STEP_LARGE : COLUMN_STEP;
        const from = set ?? Math.round(drawnWidth(parts.cell, parts.table));
        event.preventDefault();
        keep(clampWidth(least, from + (towardsEnd ? step : -step)));
        return;
      }
      case "Home":
        event.preventDefault();
        keep(least);
        return;
      case "Enter":
        event.preventDefault();
        fit(handle);
        return;
      default:
        return;
    }
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={words.columnWidth(label)}
      aria-valuenow={set ?? measured ?? least}
      aria-valuemin={least}
      aria-valuemax={MAX_COLUMN_WIDTH}
      aria-valuetext={set === undefined ? words.columnAutomatic : words.columnPixels(set)}
      tabIndex={0}
      data-slot="database-view-column-resize"
      data-set={set === undefined ? undefined : ""}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => end(event.currentTarget, true)}
      onPointerCancel={(event) => end(event.currentTarget, false)}
      onDoubleClick={(event) => fit(event.currentTarget)}
      onKeyDown={onKeyDown}
      onFocus={(event) => {
        const parts = partsOf(event.currentTarget);
        if (parts) setMeasured(clampWidth(least, drawnWidth(parts.cell, parts.table)));
      }}
      className={cn(
        // 9px across the column's rule, its middle on the rule; a finger gets 44px.
        "group/resize touch-target absolute inset-y-0 -end-[5px] z-1 w-[9px] cursor-col-resize touch-none select-none",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
      )}
    >
      {/* The rule in the accent while the edge is under the pointer, has the focus or is held. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-accent opacity-0 transition-opacity spring-snap",
          "group-hover/resize:opacity-100 group-focus-visible/resize:opacity-100 group-data-dragging/resize:opacity-100",
          "forced-colors:bg-[Highlight]",
        )}
      />
    </div>
  );
}
