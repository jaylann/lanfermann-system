"use client";

import { createContext, use, useLayoutEffect, useRef } from "react";

import type { SpringName } from "@/motion/springs";

/**
 * A change of the width a box gives what stands in it, told before the box starts to move: on
 * which spring of the table, for how long in ms, when it has come to rest, and how the page will
 * stand then. The length is the box's own transition's: a CSS transition that turns back part
 * way is shortened by as much as it had come, and what moves with it must be too. `ended`
 * settles when the box stands (or its motion was taken back, when the next change is told at
 * once).
 */
export type WidthChange = {
  spring: SpringName;
  duration: number;
  ended: Promise<unknown>;
  /**
   * Calls `read` with the page laid out as it will stand once the box has come to rest, and
   * returns what it returns: a part reads its own final size there, whatever it stands in. Only
   * while the change is being told; the page is as it was again when it returns, and nothing
   * that runs is stopped or told.
   */
  atEnd: <T>(read: () => T) => T;
};

type Listener = (change: WidthChange) => void;

/**
 * The announcements of a box whose width eases, such as the content column of a
 * `DetailPaneLayout` while its pane opens. It tells what stands in it before the first frame
 * moves, so a part whose layout would leap on the way (a `FileGrid` that drops a column at a
 * certain width) can plan one movement to where it will stand, on the same spring, instead of
 * following the width frame by frame. A side column that pushes content (`Sidebar`, `StickyRail`)
 * can announce the same.
 *
 * It holds a plain set of listeners: announcing renders nothing. A listener runs inside the
 * box's layout effect, after the change is written into the page and before it is painted.
 */
export class WidthChanges {
  private readonly listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  announce(change: WidthChange): void {
    for (const listener of this.listeners) listener(change);
  }
}

/**
 * The announcements of the nearest box whose width eases, or none. A part whose width does not
 * follow that box (the pane of a `DetailPaneLayout`, laid out at its full width) sets it back to
 * `null` for what it holds.
 */
export const WidthChangeContext = createContext<WidthChanges | null>(null);

/** Calls `listener` whenever the box around announces a change of its content's width. */
export function useWidthChange(listener: Listener): void {
  const changes = use(WidthChangeContext);
  const latest = useRef(listener);
  useLayoutEffect(() => {
    latest.current = listener;
  });
  useLayoutEffect(() => changes?.subscribe((change) => latest.current(change)), [changes]);
}
