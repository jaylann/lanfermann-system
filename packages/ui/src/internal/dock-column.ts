"use client";

import { createContext, type RefObject, useContext, useLayoutEffect, useState } from "react";

import type { DockPosition } from "./dock";

/**
 * Where a docked part stands when it is given no `position`: `fixed` on a page, `column` inside
 * a `DatabaseView`, which provides it, so its search dock, its bar of what is chosen and a
 * `DockStack` around both stand at the window's foot across the view. Internal.
 */
export const DockPositionContext = createContext<DockPosition>("fixed");

/** Where a docked part stands: the place it is given, else the one of the box around it. */
export function useDockPosition(given: DockPosition | undefined): DockPosition {
  const around = useContext(DockPositionContext);
  return given ?? around;
}

/** The left edge and the width of a column, in the window's px. */
export type DockColumnEdges = { left: number; width: number };

/**
 * The edges of the column a part in the `column` place is centred on: the box it stands in
 * (`box`, as wide as its room), cut where a pane beside the content begins (`paneLeft`, the left
 * edge of an open `DetailPane`, or `null`), and to the window, so a part never centres on what
 * lies outside it.
 */
export function columnEdges(
  box: { left: number; right: number },
  paneLeft: number | null,
  windowWidth: number,
): DockColumnEdges {
  const left = Math.max(0, box.left);
  const right = Math.min(
    windowWidth,
    paneLeft === null ? box.right : Math.min(box.right, paneLeft),
  );
  return { left, width: Math.max(0, right - left) };
}

/**
 * The pane of the first `DetailPaneLayout` in `box`, where it stands beside the content (as a
 * sheet on a narrow window it is not in the page, and leaves the content its width).
 */
function paneIn(box: HTMLElement): HTMLElement | null {
  const layout = box.querySelector('[data-slot="detail-pane-layout"]');
  return layout?.querySelector<HTMLElement>(':scope > [data-slot="detail-pane"]') ?? null;
}

/**
 * Places a part in the `column` place (`dockPlaces.column`): at the window's foot, as wide as
 * the box it stands in, and clear of a pane beside the content there. Nothing the box holds can
 * move it: a list searched down to nothing or a filter that hides what is chosen leave it where
 * it is (#430).
 *
 * - Writes the column's edges onto the place (`--dock-column-left`, `--dock-column-width`) when
 *   they change: as the window or the box is resized, and on every frame while the pane's column
 *   glides or follows its grip, so the part travels with the pane's edge.
 * - Keeps the part's height as room at the end of the box (`room`, after the part), as a part in
 *   the flow did: the last records can be scrolled clear of the docks. A docked part keeps its
 *   height while it comes and goes (unseen, not gone), so the room is measured once and again
 *   when the window is resized.
 * - Says whether the box is out of the window (`away`): the part then leaves (`data-dock-away`,
 *   dock.css), unless the keyboard is in it or the search in it is open.
 */
export function useDockColumn(
  place: RefObject<HTMLElement | null>,
  room: RefObject<HTMLElement | null>,
  enabled: boolean,
): boolean {
  const [away, setAway] = useState(false);
  useLayoutEffect(() => {
    const placed = place.current;
    const spacer = room.current;
    const box = spacer?.parentElement;
    if (!enabled || !placed || !spacer || !box) return;

    let written = "";
    const edges = () => {
      const pane = paneIn(box);
      const { left, width } = columnEdges(
        spacer.getBoundingClientRect(),
        pane ? pane.getBoundingClientRect().left : null,
        document.documentElement.clientWidth,
      );
      const next = `${left} ${width}`;
      if (next === written) return;
      written = next;
      placed.style.setProperty("--dock-column-left", `${left}px`);
      placed.style.setProperty("--dock-column-width", `${width}px`);
    };
    const roomFor = () => {
      spacer.style.setProperty("height", `${placed.offsetHeight}px`);
    };
    roomFor();
    edges();

    // The pane's column glides (`grid-template-columns`): followed on every frame until it rests.
    let gliding = 0;
    let frame = 0;
    const follow = () => {
      edges();
      frame = gliding > 0 ? requestAnimationFrame(follow) : 0;
    };
    const glides = (event: TransitionEvent) =>
      event.propertyName === "grid-template-columns" &&
      event.target instanceof Element &&
      event.target.matches('[data-slot="detail-pane-layout"]');
    const started = (event: TransitionEvent) => {
      if (!glides(event)) return;
      gliding += 1;
      frame ||= requestAnimationFrame(follow);
    };
    const ended = (event: TransitionEvent) => {
      if (!glides(event)) return;
      gliding = Math.max(0, gliding - 1);
      edges();
    };
    box.addEventListener("transitionrun", started);
    box.addEventListener("transitionend", ended);
    box.addEventListener("transitioncancel", ended);

    // The pane's width set by its grip, or the pane opening at once (reduced motion): the
    // layout's own attributes say so, without a transition.
    const layout = box.querySelector('[data-slot="detail-pane-layout"]');
    const panes = new MutationObserver(edges);
    if (layout) {
      panes.observe(layout, {
        attributes: true,
        attributeFilter: ["style", "data-open", "data-drawer", "data-resizing"],
      });
    }

    // The room is as wide as the box: a size observer on it hears a sidebar folding or a scroll
    // bar coming. Only the room is observed: the place's width is written from here, and an
    // observer on it would be told of that change too late in the same turn.
    const sizes = new ResizeObserver(edges);
    sizes.observe(spacer);
    const resized = () => {
      roomFor();
      edges();
    };
    window.addEventListener("resize", resized);

    const sight = new IntersectionObserver(([entry]) => {
      if (entry) setAway(!entry.isIntersecting);
    });
    sight.observe(box);

    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener("transitionrun", started);
      box.removeEventListener("transitionend", ended);
      box.removeEventListener("transitioncancel", ended);
      panes.disconnect();
      sizes.disconnect();
      sight.disconnect();
      window.removeEventListener("resize", resized);
      placed.style.removeProperty("--dock-column-left");
      placed.style.removeProperty("--dock-column-width");
      spacer.style.removeProperty("height");
      setAway(false);
    };
  }, [place, room, enabled]);
  return away;
}
