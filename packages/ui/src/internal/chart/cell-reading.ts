"use client";

import { type PointerEvent, type RefObject, useEffect, useEffectEvent, useState } from "react";

import { cn } from "@/lib/cn";

import { forcedCurrent } from "./forced-colors";

/**
 * How the cells of a chart of rows and columns are read (`HeatGrid`, `ZoneGrid`): which cell the
 * pointer is on, which one an arrow leads to, and the shape and the ring the two share. A cell
 * says where it stands with `data-row` and `data-column`.
 */

/** Where a cell stands, counted from 0. */
export type CellPlace = { row: number; column: number };

/** How many rows and columns there are. */
export type CellCount = { rows: number; columns: number };

/**
 * A cell's shape: 3px round, its figure in the middle, and the ring around the one being read
 * (`data-current`). The cells stand 3px apart, so the ring fills the gap and covers no
 * neighbour.
 */
export const cellShape = cn(
  "flex min-w-0 items-center justify-center rounded-[3px] tabular-nums outline-offset-1 data-current:outline-2 data-current:outline-fg",
  forcedCurrent,
);

/**
 * The place of the cell in `box` an event happened in, or `null` outside every cell. What a popover
 * opened from a cell holds is not in the box, though its events come through it.
 */
export function cellAt(target: EventTarget | null, box: Element): CellPlace | null {
  if (!(target instanceof Element) || !box.contains(target)) return null;
  const cell = target.closest<HTMLElement>("[data-row][data-column]");
  if (!cell) return null;
  const row = Number(cell.dataset.row);
  const column = Number(cell.dataset.column);
  return Number.isInteger(row) && Number.isInteger(column) ? { row, column } : null;
}

/** Whether two places are the same cell. */
export const sameCell = (a: CellPlace | null, b: CellPlace | null) =>
  a !== null && b !== null && a.row === b.row && a.column === b.column;

/** The place, or `null` where there is no such cell (any more). */
export const cellIn = (place: CellPlace | null, { rows, columns }: CellCount) =>
  place !== null && place.row < rows && place.column < columns ? place : null;

/**
 * Where a key leads from a cell: an arrow one on, Home and End to the ends of the row, with Ctrl
 * to the first and the last cell of all. From no cell, the first arrow stands on the first one.
 * `null` for every other key and for a grid without cells.
 */
export function cellAfter(
  { key, ctrlKey }: { key: string; ctrlKey: boolean },
  from: CellPlace | null,
  { rows, columns }: CellCount,
): CellPlace | null {
  if (rows === 0 || columns === 0) return null;
  const row = from?.row ?? 0;
  const column = from?.column ?? 0;
  const step = from ? 1 : 0;
  switch (key) {
    case "ArrowUp":
      return { row: Math.max(0, row - step), column };
    case "ArrowDown":
      return { row: Math.min(rows - 1, row + step), column };
    case "ArrowLeft":
      return { row, column: Math.max(0, column - step) };
    case "ArrowRight":
      return { row, column: Math.min(columns - 1, column + step) };
    case "Home":
      return { row: ctrlKey ? 0 : row, column: 0 };
    case "End":
      return { row: ctrlKey ? rows - 1 : row, column: columns - 1 };
    default:
      return null;
  }
}

/** What a touch reads stays read until the next touch outside `box`, which lets go of it. */
export function useTouchElsewhere(
  box: RefObject<HTMLElement | null>,
  touched: boolean,
  letGo: (event: globalThis.PointerEvent) => void,
) {
  const release = useEffectEvent(letGo);
  useEffect(() => {
    if (!touched) return;
    const away = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && box.current?.contains(event.target)) return;
      release(event);
    };
    // Before the chart that is touched next reads its own, so that what two charts share ends with that.
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [box, touched]);
}

/**
 * The cell the pointer is on. A mouse reads what it passes over and lets go when it leaves; a
 * touch reads the cell it lands on, which stays read until the next touch outside `box`.
 */
export function usePointedCell(box: RefObject<HTMLElement | null>) {
  const [pointed, setPointed] = useState<CellPlace | null>(null);
  const [touched, setTouched] = useState(false);

  useTouchElsewhere(box, touched, () => {
    setPointed(null);
    setTouched(false);
  });

  return {
    pointed,
    /** Lets go of it, as when a key takes over. */
    release: () => setPointed(null),
    /** For the box around the cells. */
    handlers: {
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== "mouse") return;
        const place = cellAt(event.target, event.currentTarget);
        if (place && !sameCell(place, pointed)) setPointed(place);
      },
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") return;
        const place = cellAt(event.target, event.currentTarget);
        if (!place) return;
        setPointed(place);
        setTouched(true);
      },
      onPointerLeave: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") setPointed(null);
      },
    },
  };
}
