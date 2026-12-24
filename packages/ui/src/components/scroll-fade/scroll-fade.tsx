"use client";

import { type ComponentProps, type CSSProperties, useRef } from "react";

import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";

import { useScrollEdges } from "./use-scroll-edges";

export type ScrollFadeProps = ComponentProps<"div"> & {
  /** The direction the box scrolls in, and so the edges that fade. The other way it clips. */
  axis?: "x" | "y";
  /**
   * The edges that may fade: both (the default), or only the one where the content starts or
   * ends. A list under a heading that stays put needs no fade at its start.
   */
  edges?: "both" | "start" | "end";
  /** How deep the fade is, as a CSS length. 40px unless set. */
  size?: string;
  /**
   * A stop for the keyboard while there is something to scroll, and none while the content
   * fits: for a box that holds nothing focusable, inside a part that already names it (a
   * pane's landmark). Leave `tabIndex` unset then. It draws its focus ring itself, inside its
   * edge, and does not fade while it shows, since the mask would cut the ring. A part that draws
   * the ring on a box around it hides this one (`focus-visible:outline-hidden`) and keeps the
   * fade with `data-scroll-ring={undefined}`.
   */
  focusable?: boolean;
};

/**
 * A box that scrolls inside itself and fades at the edge where more waits, instead of being cut
 * hard: a long list in a sheet, a row of chips, the side column of a page. An edge fades only
 * while there is something beyond it, so a box whose content fits looks like any other, and the
 * fade moves in and out on `settle`. It is a mask, not a tinted overlay: it works on every
 * ground and over a picture.
 *
 * Give the box its size (`max-h-64`, `h-full`); it sets its own `overflow`. Its background and
 * border belong on a box around it, since the mask fades everything the box paints, and so does
 * a focus outline, unless the box is `focusable`. What takes the keyboard focus inside is
 * scrolled clear of the fade, if there is room for the whole of it; `keepInView` does the same for
 * a part that follows something else. A box that holds nothing focusable must be reachable itself: give it `tabIndex={0}`, a `role` and a
 * name, as a `Table` does, or `focusable` where something around it carries the name.
 *
 * A bar of the caller's own that sticks to its foot (`sticky bottom-0`) would lie in the fade and
 * look disabled: put `data-scroll-foot` on it, and the foot does not fade while the bar is there
 * (`data-scroll-foot={shown || undefined}` for one that stays in the page). A `SaveBar` does that
 * by itself.
 *
 * What it holds stays inside it: an absolutely positioned part is placed against the box and
 * scrolls with it, unless a part in between is positioned itself. `className="static"` takes
 * that back, for a part that stands against something around the box.
 *
 * It scrolls along its `axis` only and clips the other way, so what spills a few pixels to the
 * side of a list (a halo, a row the bar has made narrower) never brings a second bar. Like any
 * scrolling box it clips at its padding, whatever `overflow-clip-margin` says: a focus outline
 * at its sides needs room inside, padding taken back by a margin (`-mx-1 px-1`). A box that has
 * to scroll both ways sets the other axis itself (`overflow-x-auto`).
 *
 * Its scroll bar is quiet: thin, and drawn only while the pointer is over the box, the keyboard
 * is inside it or it scrolls. The fade says that more waits; the bar is a handle for whoever
 * wants one. `[scrollbar-width:none]` takes it away, `[scrollbar-color:auto]` brings back the
 * system's.
 *
 * Where the scrolling element belongs to another part, use `useScrollEdges` on it and set
 * `data-scroll-fade` to the axis (and `data-scroll-bar="quiet"` for the quiet bar).
 */
export function ScrollFade({
  axis = "y",
  edges = "both",
  size,
  focusable = false,
  className,
  style,
  ref,
  ...props
}: ScrollFadeProps) {
  const box = useRef<HTMLDivElement>(null);
  useScrollEdges(box, axis, undefined, { focusable });
  return (
    <div
      ref={mergeRefs(box, ref)}
      data-slot="scroll-fade"
      data-scroll-fade={axis}
      data-fade-edges={edges === "both" ? undefined : edges}
      data-scroll-bar="quiet"
      data-scroll-ring={focusable ? "" : undefined}
      className={cn(
        // So a chart's hidden table, far down, does not make the page longer.
        "relative",
        focusable &&
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
        axis === "x" ? "overflow-x-auto overflow-y-clip" : "overflow-x-clip overflow-y-auto",
        className,
      )}
      style={size ? ({ "--scroll-fade-size": size, ...style } as CSSProperties) : style}
      {...props}
    />
  );
}
