"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { type ReactNode, useLayoutEffect, useRef } from "react";

import { FirstLine } from "@/components/first-line/first-line";
import { drawn } from "@/internal/drawn";
import { cn, mergeClassName } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";

import { fitStatTabs } from "./stat-tabs-fit";

export type StatTabsListProps = TabsPrimitive.List.Props & {
  /**
   * What the figures lay themselves out by. `window` (the default): two abreast on a phone, one
   * row from a window of 40rem. `container`: by the box around the list marked `@container`
   * (the card's content), one row from 32rem: for a card that a pane beside it can narrow while
   * the window stays wide. Without such a box they always stand two abreast. Either way, a row
   * without room for its figures stands two abreast as well.
   */
  layout?: "window" | "container";
};

/**
 * Figures as the tabs of what stands under them: the measures of one chart (clicks,
 * impressions, CTR, position), of which one is drawn. Each tab is a figure, its label with the
 * mark, the figure and how it moved; one soft highlight glides to the chosen one, as in a
 * `TabsList`, and its mark closes from ring to disc.
 *
 * Put it into `Tabs` in a `TabsList`'s place, with a `StatTab` per figure, two to five. The
 * figures share the width in equal columns; on a phone they stand two abreast and the highlight
 * travels down as well as across. Where the row has no room for a figure or its change on one
 * line, as in a narrow card in a wide window, they stand two abreast too; a label may be cut
 * short there, a figure is not. Two abreast is as narrow as it goes: where half the width is too
 * little for a figure (a card narrower than on a phone, a figure as long as „1.234.567 €“), it
 * still runs past its tab, so write it short („1,2 Mio. €“). Beside other content in a box as
 * wide as what it holds, the row keeps its figures' width. Name the row („Kennzahl“). For
 * figures that choose nothing, a `StatGroup` is the part.
 *
 * In a card whose width is not the window's (a pane beside it narrows it), mark the card's
 * content `@container` and set `layout="container"`: the figures then go by the card.
 */
export function StatTabsList({
  layout = "window",
  className,
  children,
  ref,
  ...props
}: StatTabsListProps) {
  const list = useRef<HTMLDivElement>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const watched = useRef(new Set<Element>());
  // One observer for the list's life. A new width, a font that arrives or a figure that grows
  // (each figure's box is as wide as the figure) is measured in the next frame: a layout changed
  // while the observer reports would size the list anew inside the report, which Base UI's own
  // observer of the list cannot take ("ResizeObserver loop").
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    let frame = 0;
    const resized = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitStatTabs(element));
    });
    resized.observe(element);
    observer.current = resized;
    const seen = watched.current;
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      observer.current = null;
      seen.clear();
    };
  }, []);
  // Measured after every render, before it is painted, so a render does not show a figure past
  // its tab where two abreast has room for it; the figures it brought are watched from now on. Until the script runs, a list
  // drawn on the server stands as its classes say.
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    fitStatTabs(element);
    const resized = observer.current;
    if (!resized) return;
    const values = new Set(element.querySelectorAll('[data-slot="stat-tab-value"]'));
    for (const value of values) {
      if (watched.current.has(value)) continue;
      resized.observe(value);
      watched.current.add(value);
    }
    for (const value of watched.current) {
      if (values.has(value)) continue;
      resized.unobserve(value);
      watched.current.delete(value);
    }
  });
  return (
    <TabsPrimitive.List
      ref={mergeRefs(list, ref)}
      data-slot="stat-tabs-list"
      className={mergeClassName(
        [
          // `isolate` lets the highlight sit behind the tabs without leaving the list.
          "group/stat-tabs relative isolate grid grid-cols-2 gap-1",
          layout === "window"
            ? "sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none"
            : // The nearest `@container`, not the list itself: a list that measured itself
              // could no longer take its figures' width beside something else.
              "@lg:auto-cols-fr @lg:grid-flow-col @lg:grid-cols-none",
          // A row without room for its figures (`stat-tabs-fit.ts`), in either layout.
          "data-squeezed:grid-flow-row data-squeezed:grid-cols-2",
        ],
        className,
      )}
      {...props}
    >
      {children}
      <TabsPrimitive.Indicator
        data-slot="stat-tabs-indicator"
        // Placed from the tab Base UI measures, and moved by `translate` in both directions:
        // two abreast, the highlight goes to the row below as it goes across.
        className="absolute top-0 left-0 -z-10 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) translate-y-(--active-tab-top) rounded-lg bg-hover transition-[translate,width,height] spring-glide forced-colors:outline forced-colors:-outline-offset-1"
      />
    </TabsPrimitive.List>
  );
}

export type StatTabProps = Omit<TabsPrimitive.Tab.Props, "children"> & {
  /** What the figure is: a noun („Besuche“, „Durchschnittliche Position“). */
  label: ReactNode;
  /**
   * Before the label's words, as `StatLabel` takes it: the mark of where the figure comes from,
   * about 14px, or an `IconTile size="xs"`. The ring before it stays what says which is chosen.
   */
  labelMark?: ReactNode;
  /**
   * How the figure moved, under it: a `StatChange` with `render={<span />}` (a paragraph may
   * not stand in a tab), or a muted line of what it is compared with.
   */
  change?: ReactNode;
  /** The figure itself: a formatted number, or a `RollingNumber` where it changes on screen. */
  children: ReactNode;
};

/**
 * One figure of a `StatTabsList`. Its mark hangs before the label, and the figure and its change
 * stand under the label on the label's own edge, so the figures of a row read as one line.
 */
export function StatTab({ label, labelMark, change, className, children, ...props }: StatTabProps) {
  const marked = drawn(labelMark);
  return (
    <TabsPrimitive.Tab
      data-slot="stat-tab"
      className={mergeClassName(
        [
          "group relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-2 gap-y-1 rounded-lg px-3.5 pt-3 pb-3.5 text-left select-none",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          "data-disabled:pointer-events-none",
        ],
        className,
      )}
      {...props}
    >
      <span data-slot="stat-tab-mark" aria-hidden className="mark group-data-active:mark-on" />
      <span
        data-slot="stat-tab-label"
        className={cn(
          "text-sm text-fg-muted transition-colors spring-snap group-hover:text-fg group-data-active:text-fg group-data-disabled:text-on-disabled",
          // With a mark only the words are cut short, as in a `StatLabel`.
          marked ? "flex min-w-0 items-start gap-1.5 whitespace-nowrap" : "truncate",
        )}
      >
        {marked ? (
          <>
            <FirstLine data-slot="stat-tab-label-mark">{labelMark}</FirstLine>
            <span className="min-w-0 truncate">{label}</span>
          </>
        ) : (
          label
        )}
      </span>
      <span
        data-slot="stat-tab-value"
        // As wide as the figure, not its column: the list watches it grow (`stat-tabs-fit.ts`).
        className="col-start-2 justify-self-start text-xl font-medium whitespace-nowrap text-fg tabular-nums group-data-disabled:text-on-disabled"
      >
        {children}
      </span>
      {change !== undefined && change !== null && (
        <span
          data-slot="stat-tab-change"
          // A figure that takes no press says nothing in colour either. While the list measures
          // its row, the change stands on one line.
          className="col-start-2 flex min-w-0 text-sm text-fg-muted group-data-disabled:**:text-on-disabled group-data-measuring/stat-tabs:w-max"
        >
          {change}
        </span>
      )}
    </TabsPrimitive.Tab>
  );
}
