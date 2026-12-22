"use client";

import { type ComponentProps, useRef, useState } from "react";

import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { useOwnScroller } from "@/internal/own-scroller";
import { useReducedMotion } from "@/internal/reduced-motion";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";

export type StickyRailProps = ComponentProps<"div"> & {
  /**
   * Whether a rail that opens and shuts is open: a key in the page's header sets it. Left out,
   * the rail always stands and never moves.
   */
  shown?: boolean;
};

/**
 * A side column beside a list longer than the window: the folders of a gallery or of a list of
 * links. It sticks as a `StickyDetailPane` does, under the app's bar while the page scrolls
 * (`--app-shell-top`) and on the pane's line (`--detail-pane-top`, 1.5rem), and it is never taller
 * than the window: what it holds beyond that scrolls inside it and fades at the edge where more
 * waits. In a box of the page's that scrolls by itself it keeps to that box: on the same line under
 * the box's top, and no taller than the box. Rendered on the server it stands as on the page until
 * the script runs; a page that sets `--app-shell-top: 0px` on the box itself has it clear of the
 * bar's height from the start. It is a part of the page: over a rail that fits, and from the end of
 * a longer one on, the wheel and a swipe move the page. What it holds takes the focus itself
 * (links, keys); the column is no stop of its own.
 *
 * Put it before the list in a row (`flex`), with no gap: the rail brings its gutter. It is
 * 13.5rem wide with a 1.5rem gutter after it; `--sticky-rail-width` and `--sticky-rail-gap`
 * change them (on the rail or a parent). Set its width through them, not with a width class: a
 * rail that opens and shuts lays what it holds out at that width, and only a rail that always
 * stands fills a column a class makes wider or narrower. The key that opens it carries
 * `aria-expanded` and `aria-controls` with the rail's `id`. With `shown` it opens and shuts: opening, its column widens on `settle` and
 * pushes the list narrower while what it holds fades in; shutting, it narrows on `leave` and
 * fades. Shut, it is out of reach of the keyboard and of assistive tech. Under reduced motion
 * the column changes at once and only the fade remains. Only for a wide window: on a narrow one
 * the same content belongs in a `Drawer`.
 */
export function StickyRail({
  shown,
  className,
  children,
  onTransitionEnd,
  ref,
  ...props
}: StickyRailProps) {
  const column = useRef<HTMLDivElement>(null);
  useOwnScroller(column);
  const folds = shown !== undefined;
  const open = shown !== false;
  const reduced = useReducedMotion();
  // The column clips what it holds only while it moves and while it is shut: at rest, the focus
  // outlines at its edges show whole.
  const [resting, setResting] = useState(true);
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    // Under reduced motion the column does not move, so it is at rest at once.
    setResting(reduced);
  }
  return (
    <div
      ref={mergeRefs(column, ref)}
      data-slot="sticky-rail"
      data-shut={open ? undefined : ""}
      inert={!open}
      onTransitionEnd={(event) => {
        onTransitionEnd?.(event);
        if (event.target === event.currentTarget) setResting(true);
      }}
      className={cn(
        "[--sticky-rail-gap:1.5rem] [--sticky-rail-width:13.5rem]",
        "[--sticky-rail-stuck:calc(var(--app-shell-top,0px)+var(--detail-pane-top,1.5rem))]",
        "data-own-scroller:[--app-shell-top:0px]",
        "sticky top-[calc(var(--sticky-rail-stuck)-var(--own-scroller-inset,0px))] flex max-h-[calc(min(100svh,var(--own-scroller-height,100svh))-var(--sticky-rail-stuck)-1.5rem)] w-[calc(var(--sticky-rail-width)+var(--sticky-rail-gap))] shrink-0 flex-col self-start",
        // The column goes from nothing to the rail and its gutter. A layout property, as for a
        // `DetailPaneLayout`: the list beside it has to be pushed, not covered.
        folds &&
          "transition-[width] spring-settle data-shut:w-0 data-shut:spring-leave motion-reduce:transition-none",
        !(open && resting) && "overflow-x-clip",
        className,
      )}
      {...props}
    >
      <div
        data-slot="sticky-rail-content"
        // Laid out at the rail's full width, so what it holds never reflows while the column
        // moves: the column's edge uncovers it.
        className={cn(
          "flex min-h-0 flex-col pe-(--sticky-rail-gap)",
          folds ? "w-[calc(var(--sticky-rail-width)+var(--sticky-rail-gap))]" : "w-full",
          folds && "transition-opacity",
          folds && (open ? "opacity-100 spring-settle" : "opacity-0 spring-leave"),
        )}
      >
        {/* The 4px of padding, taken back by the margin, keep the focus outlines of the rows
            at its edges inside the scrolling box, which clips. */}
        <ScrollFade data-slot="sticky-rail-scroll" className="-m-1 min-h-0 [scrollbar-width:thin]">
          {/* Cut where the scrolling box cuts: the touch target of the last key, which reaches
              further out than the padding, then gives a rail that fits nothing to scroll to. */}
          <div
            data-slot="sticky-rail-list"
            className="p-1 in-data-[pointer=coarse]:overflow-clip pointer-coarse:overflow-clip"
          >
            {children}
          </div>
        </ScrollFade>
      </div>
    </div>
  );
}
