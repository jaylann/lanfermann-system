"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { createContext, type ReactNode, useContext, useLayoutEffect, useRef } from "react";

import { FirstLine } from "@/components/first-line/first-line";
import { drawn } from "@/internal/drawn";
import { cn, mergeClassName } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";

import { fitStatTabs, seatStatTabs } from "./stat-tabs-fit";

type StatTabsLayout = "window" | "container";

export type StatTabsListProps = TabsPrimitive.List.Props & {
  /**
   * What the figures lay themselves out by. `window` (the default): two abreast on a phone, one
   * row from a window of 40rem. `container`: by the box around the list marked `@container`
   * (the card's content), one row from 32rem: for a card that a pane beside it can narrow while
   * the window stays wide. Without such a box they always stand two abreast. Either way, a row
   * without room for its figures stands two abreast as well. With `variant="cards"`, one card
   * stands under the other wherever the default stands two abreast.
   */
  layout?: "window" | "container";
  /**
   * How a figure stands. `default`: the figures share one row, on the card or the ground around
   * them, and the chosen one takes a soft highlight and a closed mark. `cards`: each is a card of
   * its own, on the page's ground, and the chosen one takes a 2px outline in the accent.
   */
  variant?: "default" | "cards";
};

/**
 * What a `StatTab` has to know of its list: `undefined` in the default look, and with
 * `variant="cards"` what the cards lay themselves out by.
 */
const CardsContext = createContext<StatTabsLayout | undefined>(undefined);

/**
 * The cards' layouts. Both of the wide ones have three tracks which every card takes over
 * (`subgrid`), one for its words, one for its figure and one for how it moved. In one row they stand
 * under each other, so the figures keep one line however many lines a name takes; where a figure
 * lacks a few px, all cards of the row come closer to what they hold (`data-closer`). One card under
 * the other they are columns, so the figures and the changes line up down the page; where the three
 * have no room beside each other, or names win at least what the list grows by (`data-tight`,
 * `stat-tabs-fit.ts`), a change goes under its figure. Where a long word has no room beside the
 * figure even then (`data-narrow`), the words take the card's whole width, and the figure and its
 * change stand under them, one at each end.
 */
const cardsList = {
  rows: "grid gap-y-3 grid-cols-[minmax(min(8rem,40%),1fr)_auto_auto] data-tight:grid-cols-[minmax(40%,1fr)_auto] data-narrow:grid-cols-[1fr_auto]",
  window:
    "sm:not-data-squeezed:auto-cols-fr sm:not-data-squeezed:grid-flow-col sm:not-data-squeezed:grid-cols-none sm:not-data-squeezed:grid-rows-[auto_auto_auto] sm:not-data-squeezed:gap-x-3 sm:not-data-squeezed:gap-y-0",
  container:
    "@lg:not-data-squeezed:auto-cols-fr @lg:not-data-squeezed:grid-flow-col @lg:not-data-squeezed:grid-cols-none @lg:not-data-squeezed:grid-rows-[auto_auto_auto] @lg:not-data-squeezed:gap-x-3 @lg:not-data-squeezed:gap-y-0",
};

const card = {
  // Closer is said of one row only, and only once the list has measured it (`stat-tabs-fit.ts`).
  rows: "col-span-full grid grid-cols-subgrid items-center px-5 py-3 group-data-[closer=most]/stat-tabs:px-3 group-data-[closer=some]/stat-tabs:px-4",
  window:
    "sm:group-not-data-squeezed/stat-tabs:col-span-1 sm:group-not-data-squeezed/stat-tabs:row-span-3 sm:group-not-data-squeezed/stat-tabs:grid-cols-1 sm:group-not-data-squeezed/stat-tabs:grid-rows-subgrid sm:group-not-data-squeezed/stat-tabs:items-start sm:group-not-data-squeezed/stat-tabs:py-4 sm:group-data-[closer=most]/stat-tabs:py-3",
  container:
    "@lg:group-not-data-squeezed/stat-tabs:col-span-1 @lg:group-not-data-squeezed/stat-tabs:row-span-3 @lg:group-not-data-squeezed/stat-tabs:grid-cols-1 @lg:group-not-data-squeezed/stat-tabs:grid-rows-subgrid @lg:group-not-data-squeezed/stat-tabs:items-start @lg:group-not-data-squeezed/stat-tabs:py-4 @lg:group-data-[closer=most]/stat-tabs:py-3",
};

const cardValue = {
  rows: "ms-3 justify-self-end group-data-tight/stat-tabs:not-last:self-end group-data-tight/stat-tabs:last:row-span-2 group-data-narrow/stat-tabs:ms-0 group-data-narrow/stat-tabs:mt-1 group-data-narrow/stat-tabs:justify-self-start",
  window:
    "sm:group-not-data-squeezed/stat-tabs:ms-0 sm:group-not-data-squeezed/stat-tabs:mt-2 sm:group-not-data-squeezed/stat-tabs:justify-self-start",
  container:
    "@lg:group-not-data-squeezed/stat-tabs:ms-0 @lg:group-not-data-squeezed/stat-tabs:mt-2 @lg:group-not-data-squeezed/stat-tabs:justify-self-start",
};

const cardChange = {
  rows: "ms-3 justify-end justify-self-end text-end *:justify-end group-data-tight/stat-tabs:col-start-2 group-data-tight/stat-tabs:self-start group-data-narrow/stat-tabs:mt-1",
  window:
    "sm:group-not-data-squeezed/stat-tabs:ms-0 sm:group-not-data-squeezed/stat-tabs:mt-1 sm:group-not-data-squeezed/stat-tabs:justify-start sm:group-not-data-squeezed/stat-tabs:justify-self-start sm:group-not-data-squeezed/stat-tabs:text-start sm:group-not-data-squeezed/stat-tabs:*:justify-start",
  container:
    "@lg:group-not-data-squeezed/stat-tabs:ms-0 @lg:group-not-data-squeezed/stat-tabs:mt-1 @lg:group-not-data-squeezed/stat-tabs:justify-start @lg:group-not-data-squeezed/stat-tabs:justify-self-start @lg:group-not-data-squeezed/stat-tabs:text-start @lg:group-not-data-squeezed/stat-tabs:*:justify-start",
};

/**
 * The words of a card wrap and are never cut. A long compound is hyphenated where the page names
 * its language and the browser knows how (Safari is not asked to: it cannot be told to leave
 * short words whole), and broken anywhere only where it is wider than a whole card. While the
 * list measures, each line of words is as wide as its longest word (`stat-tabs-fit.ts`).
 */
const cardWords =
  "min-w-0 break-words [hyphenate-limit-chars:15_6_5] supports-[hyphenate-limit-chars:15]:hyphens-auto group-data-measuring/stat-tabs:w-min group-data-measuring/stat-tabs:wrap-normal";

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
 *
 * `variant="cards"` puts each figure on a card of its own, for figures known by a short name that
 * needs a second line („LCP“, „Größtes Element sichtbar“: `description`) and judged by a word (a
 * `Badge`). Put the list on the ground, not into a `Card`, and what it chooses into a `Card` under
 * it. All cards are as wide and as high as each other, names wrap and are never cut, and the
 * figures stand on one line. The outline glides to the chosen card; under reduced motion it
 * changes in place. Where a figure or a word lacks a few pixels in the row, all cards keep less
 * around what they hold, 16 or 12px in place of 20. On a phone, or where even that is too little,
 * each card is one compact row, one under the other. Its word or change goes under the figure where
 * that gives the names more lines back than it makes the list higher. A very long word breaks where you put a soft hyphen
 * (`\u00AD`); without one, and where the browser cannot hyphenate, it breaks anywhere once it is
 * wider than the card.
 *
 * Where the page keeps the choice in its address, each tab is a link: see `StatTab`.
 */
export function StatTabsList({
  layout = "window",
  variant = "default",
  className,
  children,
  ref,
  ...props
}: StatTabsListProps) {
  const list = useRef<HTMLDivElement>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const watched = useRef(new Set<Element>());
  const cards = variant === "cards";
  // One observer for the list's life. A new width, a font that arrives or a figure that grows
  // (each figure's box is as wide as the figure) is measured in the next frame: a layout changed
  // while the observer reports would size the list anew inside the report, which Base UI's own
  // observer of the list cannot take ("ResizeObserver loop").
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    let frame = 0;
    let moved = false;
    const resized = new ResizeObserver((entries) => {
      moved ||= entries.some(({ target }) => target === element);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        fitStatTabs(element);
        // An outline that ran after its card while a pane is drawn wider would stand across it.
        if (moved && element.dataset.variant === "cards") seatStatTabs(element);
        moved = false;
      });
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
      data-variant={cards ? "cards" : undefined}
      className={mergeClassName(
        cards
          ? ["group/stat-tabs relative isolate", cardsList.rows, cardsList[layout]]
          : [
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
      <CardsContext value={cards ? layout : undefined}>{children}</CardsContext>
      <TabsPrimitive.Indicator
        data-slot="stat-tabs-indicator"
        // Placed from the tab Base UI measures, and moved by `translate` in both directions:
        // two abreast, the highlight goes to the row below as it goes across.
        className={
          cards
            ? // Behind the cards' faces and over their shadows, so on its way it runs along
              // their edges and through the gaps, and never strikes through a word. It stands 2px
              // out, and its third pixel is under the face: no seam at the corners. In forced
              // colours the card draws it (`cardChosen`).
              "pointer-events-none absolute -top-0.5 -left-0.5 -z-1 h-[calc(var(--active-tab-height)+4px)] w-[calc(var(--active-tab-width)+4px)] translate-x-(--active-tab-left) translate-y-(--active-tab-top) rounded-[calc(var(--radius-xl)+2px)] border-3 border-accent transition-[translate,height] spring-glide motion-reduce:transition-none forced-colors:hidden"
            : "absolute top-0 left-0 -z-10 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) translate-y-(--active-tab-top) rounded-lg bg-hover transition-[translate,width,height] spring-glide forced-colors:outline forced-colors:-outline-offset-1"
        }
      />
    </TabsPrimitive.List>
  );
}

/**
 * A `Card`'s face with its shadow on a layer of its own, under the outline that glides between
 * the cards (`-z-1`): drawn by the face, the shadow would lie on the outline and dull its foot. In
 * forced colours the edge stands outside the face, which would hide it; a disabled card's is
 * drawn there too, so that the card's own outline stays free for the focus. On an app's page the
 * far shadow goes, as `depth-card` has it, which cannot say so for a pseudo-element.
 */
const cardFace =
  "rounded-xl bg-surface inset-shadow-card before:pointer-events-none before:absolute before:inset-0 before:-z-2 before:rounded-[inherit] before:depth-card in-data-[slot=app-shell-main]:[--depth-card-far:transparent] forced-colors:before:outline-offset-0 data-disabled:bg-disabled data-disabled:shadow-flat data-disabled:inset-shadow-flat not-forced-colors:data-disabled:before:hidden forced-colors:data-disabled:before:outline-[GrayText] forced-colors:data-disabled:**:text-[GrayText]";

/**
 * The outline a chosen card draws itself: in what the server wrote, until Base UI has placed the
 * one that glides (`hidden` till then), and in forced colours, which need a system colour for it.
 * The two never show at once.
 */
const cardChosen =
  "data-active:after:pointer-events-none data-active:after:absolute data-active:after:-inset-0.5 data-active:after:hidden data-active:after:rounded-[calc(var(--radius-xl)+2px)] data-active:after:border-2 data-active:after:border-accent group-has-[>[data-slot=stat-tabs-indicator][hidden]]/stat-tabs:data-active:after:block forced-colors:data-active:after:block forced-colors:data-active:after:border-[Highlight]";

export type StatTabProps = Omit<TabsPrimitive.Tab.Props, "children"> & {
  /** What the figure is: a noun („Besuche“, „Durchschnittliche Position“). */
  label: ReactNode;
  /**
   * Before the label's words, as `StatLabel` takes it: the mark of where the figure comes from,
   * about 14px, or an `IconTile size="xs"`. The ring before it stays what says which is chosen.
   */
  labelMark?: ReactNode;
  /**
   * A quiet second line under the label: what a short name stands for („Größtes Element
   * sichtbar“ under „LCP“). On a card it wraps and is never cut; in the default look it may be
   * cut short, as the label is. Give every figure of a list one, or none.
   */
  description?: ReactNode;
  /**
   * How the figure moved, under it: a `StatChange` with `render={<span />}` (a paragraph may
   * not stand in a tab), a muted line of what it is compared with, or a `Badge` that judges it.
   */
  change?: ReactNode;
  /** The figure itself: a formatted number, or a `RollingNumber` where it changes on screen. */
  children: ReactNode;
};

/**
 * One figure of a `StatTabsList`. Its mark hangs before the label, and the figure and its change
 * stand under the label on the label's own edge, so the figures of a row read as one line. In a
 * list of cards it is a card of its own, without the mark.
 *
 * A tab can be a link, for a page that keeps the choice in its address: `nativeButton={false}`
 * and `render={<a href="?kennzahl=lcp" />}`, or a router's link, with the `value` of `Tabs` read
 * from the address alone: a press with a key held opens the browser's new tab, as on any link,
 * yet `onValueChange` of `Tabs` is called for it as well.
 */
export function StatTab({
  label,
  labelMark,
  description,
  change,
  className,
  children,
  ...props
}: StatTabProps) {
  const layout = useContext(CardsContext);
  const cards = layout !== undefined;
  const marked = drawn(labelMark);
  // On a card a change that draws nothing leaves no box: the figure alone then takes its place.
  const moved = cards ? drawn(change) : change !== undefined && change !== null;
  const name = (
    <span
      data-slot="stat-tab-label"
      className={
        cards
          ? cn(
              cardWords,
              "text-sm font-medium text-fg group-data-disabled:text-on-disabled",
              marked && "flex items-start gap-1.5",
            )
          : cn(
              "text-sm text-fg-muted transition-colors spring-snap group-hover:text-fg group-data-active:text-fg group-data-disabled:text-on-disabled",
              // With a mark only the words are cut short, as in a `StatLabel`.
              marked ? "flex min-w-0 items-start gap-1.5 whitespace-nowrap" : "truncate",
            )
      }
    >
      {marked ? (
        <>
          <FirstLine data-slot="stat-tab-label-mark">{labelMark}</FirstLine>
          <span className={cards ? "min-w-0" : "min-w-0 truncate"}>{label}</span>
        </>
      ) : (
        label
      )}
    </span>
  );
  const second = drawn(description) && (
    <span
      data-slot="stat-tab-description"
      className={cn(
        "text-sm text-fg-muted group-data-disabled:text-on-disabled",
        // Close under the label: the two are one name.
        cards ? cardWords : "col-start-2 -mt-1 truncate",
      )}
    >
      {description}
    </span>
  );
  return (
    <TabsPrimitive.Tab
      data-slot="stat-tab"
      className={mergeClassName(
        cards
          ? [
              "group relative min-w-0 text-start transition-colors spring-snap select-none hover:not-data-active:bg-well",
              cardFace,
              card.rows,
              card[layout],
              cardChosen,
              // 2px clear of the outline of the chosen card, so the two read as two, and the
              // same on the others, so a card with the focus never looks chosen.
              "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
              "data-disabled:pointer-events-none",
            ]
          : [
              "group relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-2 gap-y-1 rounded-lg px-3.5 pt-3 pb-3.5 text-left select-none",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              "data-disabled:pointer-events-none",
            ],
        className,
      )}
      {...props}
    >
      {cards ? (
        <span
          data-slot="stat-tab-words"
          className="flex min-w-0 flex-col group-data-narrow/stat-tabs:col-span-full group-data-tight/stat-tabs:row-span-2"
        >
          {name}
          {second}
        </span>
      ) : (
        <>
          <span data-slot="stat-tab-mark" aria-hidden className="mark group-data-active:mark-on" />
          {name}
          {second}
        </>
      )}
      <span
        data-slot="stat-tab-value"
        // As wide as the figure, not its column: the list watches it grow (`stat-tabs-fit.ts`).
        className={cn(
          "text-xl font-medium whitespace-nowrap text-fg tabular-nums group-data-disabled:text-on-disabled",
          cards ? [cardValue.rows, cardValue[layout]] : "col-start-2 justify-self-start",
        )}
      >
        {children}
      </span>
      {moved && (
        <span
          data-slot="stat-tab-change"
          // A figure that takes no press says nothing in colour either. While the list measures
          // its row, the change stands on one line.
          className={cn(
            "flex min-w-0 text-sm text-fg-muted group-data-disabled:**:text-on-disabled group-data-measuring/stat-tabs:w-max",
            cards
              ? [
                  cardChange.rows,
                  cardChange[layout],
                  "group-data-disabled:**:data-[slot=badge]:bg-transparent",
                ]
              : "col-start-2",
          )}
        >
          {change}
        </span>
      )}
    </TabsPrimitive.Tab>
  );
}
