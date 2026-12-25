"use client";

import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { type MouseEvent, type RefObject, useEffect, useRef, useState } from "react";

import { Icon } from "@/components/icon/icon";
import { linkVariants } from "@/components/link/link-variants";
import { Popover, PopoverContent, type PopoverContentProps } from "@/components/popover/popover";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import type { KeyedMarker } from "./group";
import { follow, NO_SYMBOL, type OnMarkerClick } from "./mark-chip";
import { MARK } from "./mark-layout";
import { sameMark } from "./mark-pointer";
import { daysOf, type ListedDays, type MarksSide, type MarkStrip } from "./mark-strip-plan";
import { MarkValue } from "./mark-value";
import { MarkWords } from "./mark-words";
import { hasFlag, markerPaint } from "./markers";
import { GroundKey, ReadoutBody, type ReadoutRow } from "./readout";

/** How far to either side of a finger a day still is what it pressed, in px. */
const FINGER = 22;

/** How wide the sheet is, in px, where the chart has the room. */
const SHEET = 336;
/** What parts it from the light it stands beside, from a raised chip, and from the marks under it. */
const BESIDE = 18;
const CLEAR = 8;
const OVER = 6;
/** How far it reaches past a narrow chart: no line's end looks out from behind it. */
const PAST = 8;
/** More things than this on one day are counted at its head: they are more than a glance sees. */
const GLANCE = 3;

/** What is open: the days it lists, those of them that are lit, and the one being read. */
type Opened = {
  days: readonly number[];
  lit: readonly number[];
  at: number;
  time: number;
  /** A readout spoke of it before, as under a mouse or the keys: a tap opens it at once. */
  read: boolean;
} & Place;

/** Where it stands, read as it opens, so that it does not change sides after. In px. */
type Place = {
  /** Beside the light, before or after it, or over the marks where neither side has the room. */
  stands: "before" | "after" | "over";
  /** Where the chart begins and ends, from its plot's start. */
  chart: { from: number; to: number };
  /** How far a raised chip pushes it off the light on either side. */
  aside: { before: number; after: number };
  /** How high the room of the marks is. */
  room: number;
};

/** Marks are drawn for every width of the plot, and all but one of them hidden (`chart-marks`). */
const isShown = (element: Element) =>
  element.getClientRects().length > 0 && getComputedStyle(element).visibility === "visible";

/** The place for the list of the days that are `lit`: on their readout's side, else on the other. */
function placeOf(
  plot: HTMLElement,
  { lit, at, xs, raised }: Pick<Opened, "lit" | "at"> & { xs: readonly number[]; raised?: number },
): Place {
  const figure = plot.closest("figure")!;
  const own = plot.getBoundingClientRect();
  const whole = figure.getBoundingClientRect();
  const [from, to] = [xs[lit[0]!]! * own.width, xs[lit.at(-1)!]! * own.width];
  const chart = { from: whole.left - own.left, to: whole.right - own.left };
  const aside = { before: 0, after: 0 };
  // A raised chip may be wider than its light, and pushed up by the window's foot the sheet comes to
  // stand beside it. Its middle and its own width: one still dropping in is drawn at another size.
  const chip =
    raised !== undefined &&
    [...figure.querySelectorAll<HTMLElement>("[data-mark]")].find(
      (each) => each.dataset.mark!.split(" ").includes(String(at)) && isShown(each),
    );
  if (chip) {
    const box = chip.getBoundingClientRect();
    const middle = (box.left + box.right) / 2 - own.left;
    const half = (chip.offsetWidth * MARK.lit) / 2;
    aside.before = Math.max(0, from - (middle - half) + CLEAR - BESIDE);
    aside.after = Math.max(0, middle + half - to + CLEAR - BESIDE);
  }
  // Beside the light it keeps off what stands after the plot: a group's column of values.
  const holds = {
    before: from - aside.before - BESIDE - SHEET >= chart.from,
    after: to + aside.after + BESIDE + SHEET <= own.width,
  };
  const sides = ["before", "after"] as const;
  const band = [...figure.querySelectorAll("[data-marks-band]")].find(isShown);
  return {
    stands:
      (from + to > own.width ? sides : sides.toReversed()).find((side) => holds[side]) ?? "over",
    chart,
    aside,
    room: raised ?? band?.getBoundingClientRect().height ?? 0,
  };
}

/**
 * Everything on the days that are pressed, whether by a chip that counts them („+8“), a notch or the
 * keys: which days are open, and what opens them.
 */
export function useMarkList({
  days: listed,
  raised,
  xs,
  times,
  plot,
  onOpen,
  onLeave,
}: {
  /** What can be opened. Undefined for a chart without marks: nothing opens then. */
  days: ListedDays<KeyedMarker> | undefined;
  /**
   * How high the raised chips stand over the plot, in px, for a chart that has them. Their readout
   * says all there is of a single event, so only days with more open. Undefined for a strip.
   */
  raised?: number;
  xs: readonly number[];
  times: readonly number[];
  /** The plot the marks stand at. */
  plot: RefObject<HTMLElement | null>;
  /** Told which day is read while the list is open, and which are lit with it. */
  onOpen: (index: number, days: readonly number[]) => void;
  /** Told when the reader goes elsewhere from an open list, not back to the chart. */
  onLeave: () => void;
}) {
  const [last, setLast] = useState<Opened>();
  // The list goes with its days: other data may have others in their places.
  const opened =
    last &&
    listed &&
    times[last.at] === last.time &&
    last.days.every((day) => listed.flags.some(({ index }) => index === day))
      ? last
      : null;
  const gone = last !== undefined && opened === null;
  useEffect(() => {
    if (!gone) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- its days went with the data
    setLast(undefined);
    onLeave();
  }, [gone, onLeave]);

  const close = (back: boolean) => {
    setLast(undefined);
    if (!back) onLeave();
  };
  /** Opens them, or closes them where they are open; whether there is anything to open. */
  const turn = (next: Pick<Opened, "days" | "lit" | "at" | "read">): boolean => {
    const { days, lit, at } = next;
    const count = (listed?.flags ?? [])
      .filter(({ index }) => days.includes(index))
      .reduce((sum, { markers }) => sum + markers.length, 0);
    if (count <= (raised === undefined ? 0 : 1)) return false;
    if (sameMark(opened?.days, days)) {
      close(false);
      return true;
    }
    setLast({
      ...next,
      ...placeOf(plot.current!, { lit, at, xs, raised }),
      time: times[at]!,
    });
    onOpen(at, lit);
    return true;
  };
  return {
    opened,
    close,
    raised: raised !== undefined,
    /** Whether it comes in the place of a readout, which so goes once it is covered. */
    covers: opened?.read === true,
    /** Gives the focus back to the chart, as Escape does. */
    giveBack: () =>
      plot.current?.closest<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true }),
    /** Whether a press is on a mark that opens: the click then closes the list, or opens another. */
    takes: ({ target }: Event): boolean => {
      if (!(target instanceof Element) || target.closest("a")) return false;
      const mark = target.closest(
        raised === undefined ? "[data-marks-band],[data-mark]" : "[data-opens]",
      );
      return mark !== null && plot.current!.closest("figure")!.contains(mark);
    },
    /** Opens the day at `index`, or none where nothing more is to be said of it; whether it did. */
    openDay: (index: number): boolean =>
      turn({ days: [index], lit: [index], at: index, read: true }),
    /**
     * A click in the plot's box where `index` is read, on a mark or not: opens what is there if it
     * was one, and says whether it was. Beside the marks of a strip that is the day under a mouse,
     * and every day near a finger. A click on a link is the link's.
     */
    press: (
      event: MouseEvent,
      { index, mark }: { index: number; mark?: readonly number[] },
    ): boolean => {
      const target = event.target as Element;
      if (!listed || !target.closest("[data-marks-band],[data-mark]")) return false;
      if (target.closest("a")) return true;
      // Some browsers' click does not say what pressed: then what the device is pressed with does.
      const { pointerType } = event.nativeEvent as Partial<globalThis.PointerEvent>;
      const finger = pointerType
        ? pointerType === "touch"
        : window.matchMedia("(pointer: coarse)").matches;
      if (mark && mark.length > 0) {
        const at = mark.includes(index) ? index : mark[0]!;
        turn({ days: daysOf(listed, mark), lit: mark, at, read: !finger });
        return true;
      }
      const near = finger ? FINGER / plot.current!.getBoundingClientRect().width : 0;
      const days = listed.flags
        .map((flag) => flag.index)
        .filter((day) => Math.abs(xs[day]! - xs[index]!) <= near);
      turn({ days, lit: days, at: index, read: !finger });
      return true;
    },
  };
}

/**
 * One thing that happened as a list writes it: its symbol and all of its words, and at the right edge
 * when it was and what it did. A figure in the words would read as part of the sentence.
 */
function Happened({
  marker,
  kind = marker.kind,
  date,
  entry = false,
  onMarkerClick,
}: {
  marker: KeyedMarker;
  kind?: string | null;
  date?: string;
  /** On a touch screen a link is pressed anywhere on its row, which is as high as a finger needs. */
  entry?: boolean;
  onMarkerClick: OnMarkerClick | undefined;
}) {
  const color = markerPaint(marker.tone).fill;
  const words = <MarkWords label={marker.label} also={[kind]} />;
  return (
    <li
      className={cn(
        "flex items-start gap-2 text-sm",
        // Every row alike, so that they stand evenly; only those that lead somewhere are pressed.
        entry && "pointer-coarse:min-h-11 pointer-coarse:py-3",
        entry && marker.href && "touch-entry",
      )}
    >
      {hasFlag(marker) ? (
        <Icon
          icon={marker.icon ?? NO_SYMBOL}
          size={14}
          className="mt-[3px] shrink-0"
          style={{ color }}
        />
      ) : (
        <GroundKey quiet={marker.quiet} color={color} />
      )}
      <span className="min-w-0 flex-1 text-pretty wrap-break-word text-fg">
        {marker.href ? (
          <a
            href={marker.href}
            onClick={follow(marker, onMarkerClick)}
            className={cn(
              linkVariants({ variant: "row" }),
              "inline whitespace-normal",
              entry && "touch-entry-link",
            )}
          >
            {words}
            {/* As a readout says that its day leads somewhere. */}
            <Icon
              icon={ArrowUpRight01Icon}
              size={14}
              className="ml-1 inline align-[-2px] text-fg-muted"
            />
          </a>
        ) : (
          words
        )}
      </span>
      {(date !== undefined || marker.value !== undefined) && (
        <span className="flex max-w-24 shrink-0 flex-col items-end text-right">
          {date !== undefined && <span className="text-fg-muted tabular-nums">{date}</span>}
          <MarkValue of={marker} />
        </span>
      )}
    </li>
  );
}

/** Its rows, which a finger finds one right under the other: their own height parts them there. */
const entries = "flex flex-col gap-1.5 pointer-coarse:gap-0";

/** What a list says, and of what: it keeps this while it leaves. */
type Said = {
  shown: Opened;
  days: ListedDays<KeyedMarker>;
  xs: readonly number[];
  momentAt: (index: number) => string;
  rowsAt: ((index: number) => readonly ReadoutRow[]) | undefined;
};

/**
 * The sheet that lists what is open (`useMarkList`), a day under the other. It stands beside the
 * light on its days, on the side their readout stood on, and within the chart: the light so stays in
 * sight through the whole plot. Where neither side has the room it stands on the marks' far side.
 */
export function MarkList({
  list,
  days,
  xs,
  side = "over",
  box,
  label,
  also,
  momentAt,
  rowsAt,
  onMarkerClick,
}: {
  list: ReturnType<typeof useMarkList>;
  days: ListedDays<KeyedMarker> | undefined;
  xs: readonly number[];
  side?: MarksSide;
  /** Where the plot stands in the window, or all plots the marks' light runs through. */
  box: () => DOMRect;
  /** What the listed things are called: the sheet's name („Ereignisse“). */
  label: string;
  /** What the periods of a day are called, where they are listed after what happened (`periodsAt`). */
  also?: string;
  /** A day written out. */
  momentAt: (index: number) => string;
  /**
   * The values of a day, said before what happened where one day is open: its readout said them, and
   * the sheet has taken its place. Left out where they stand elsewhere, as in a group's column.
   */
  rowsAt?: (index: number) => readonly ReadoutRow[];
  onMarkerClick?: OnMarkerClick;
}) {
  const { messages } = useLocale();
  const { opened } = list;
  // It keeps what it said while it leaves, also where that has gone from the chart. And another
  // day's is another sheet, not this one moved: opened over an open one it stands there at once.
  const now: Said | null = opened && days ? { shown: opened, days, xs, momentAt, rowsAt } : null;
  const [last, setLast] = useState({ said: now, open: now !== null, sheet: 0 });
  if (now ? now.shown !== last.said?.shown || now.days !== last.said.days : last.open) {
    const other = last.open && now && !sameMark(now.shown.days, last.said?.shown.days);
    setLast({
      said: now ?? last.said,
      open: now !== null,
      sheet: last.sheet + (other ? 1 : 0),
    });
  }
  const sheet = useRef<HTMLDivElement>(null);
  const said = now ?? last.said;
  const listed = said?.days.flags.filter(({ index }) => said.shown.days.includes(index)) ?? [];
  const periodsAt = (index: number) => said?.days.periodsAt?.(index) ?? [];
  // A period over every day that is listed is said once, at the head of them all.
  const over =
    listed.length < 2
      ? []
      : periodsAt(listed[0]!.index).filter(({ key }) =>
          listed.every(({ index }) => periodsAt(index).some((period) => period.key === key)),
        );
  const entryAt = (index: number) => (marker: KeyedMarker) => (
    <Happened
      key={marker.key}
      marker={marker}
      date={said?.days.dayOf(marker, index)}
      entry
      onMarkerClick={onMarkerClick}
    />
  );
  return (
    <Popover
      // There before it opens, so that it comes in as every popover does.
      key={last.sheet}
      open={now !== null}
      onOpenChange={(next, details) => {
        if (next) return;
        if (details.reason === "outside-press" && list.takes(details.event)) {
          details.cancel();
          return;
        }
        // The last stop of the list was left by Tab: the focus would go to the end of the page.
        const past = details.reason === "focus-out" && details.event.type !== "focusout";
        list.close(past || details.reason === "escape-key");
        if (past) list.giveBack();
      }}
    >
      {said && (
        <PopoverContent
          ref={sheet}
          // Not the first link in it: a long list would open scrolled down to that.
          initialFocus={sheet}
          onKeyDown={({ key, shiftKey }) => {
            if (key !== "Tab" || !shiftKey) return;
            // Left backwards it would stay open, and the chart's keys would walk on behind it.
            requestAnimationFrame(() => {
              if (!sheet.current || sheet.current.contains(document.activeElement)) return;
              list.close(true);
              list.giveBack();
            });
          }}
          aria-label={label}
          {...standing(said, side, box, list.raised)}
          className="max-w-full p-0"
        >
          <ScrollFade
            focusable
            className="flex max-h-[min(36rem,var(--available-height))] flex-col gap-3 rounded-[inherit] px-3.5 py-3"
          >
            {over.length > 0 && (
              <ul data-slot="chart-list-periods" aria-label={also} className={entries}>
                {said.days.inOrder(over).map(entryAt(listed[0]!.index))}
              </ul>
            )}
            {listed.map(({ index, markers }) => {
              const rows = said.shown.days.length === 1 ? (said.rowsAt?.(index) ?? []) : [];
              const periods = periodsAt(index).filter((period) => !over.includes(period));
              const entry = entryAt(index);
              return (
                <div key={index} className="flex flex-col">
                  <p className="flex justify-between gap-3 text-xs text-fg-muted tabular-nums">
                    {said.momentAt(index)}
                    {markers.length > GLANCE && (
                      <span>
                        {/* A chart that calls them something else counts them by that. */}
                        {label === messages.charts.markers
                          ? messages.charts.markersCount(markers.length)
                          : `${markers.length} ${label}`}
                      </span>
                    )}
                  </p>
                  {rows.length > 0 && (
                    <ReadoutBody rows={rows} wraps className="mt-1 p-0 text-sm text-fg" />
                  )}
                  <ul
                    data-slot="chart-list-events"
                    className={cn(
                      entries,
                      rows.length > 0
                        ? "mt-2 border-t border-hairline pt-2 pointer-coarse:pt-0"
                        : "mt-1.5 pointer-coarse:mt-0",
                    )}
                  >
                    {said.days.inOrder(markers).map(entry)}
                  </ul>
                  {periods.length > 0 && (
                    <ul
                      data-slot="chart-list-periods"
                      aria-label={also}
                      className={cn(entries, "mt-3")}
                    >
                      {said.days.inOrder(periods).map(entry)}
                    </ul>
                  )}
                </div>
              );
            })}
          </ScrollFade>
        </PopoverContent>
      )}
    </Popover>
  );
}

/** Where the sheet stands in the window, as its popover takes it. */
function standing(
  { shown: { lit, stands, chart, aside, room }, xs }: Said,
  side: MarksSide,
  box: () => DOMRect,
  raised: boolean,
): Pick<
  PopoverContentProps,
  "side" | "align" | "sideOffset" | "alignOffset" | "anchor" | "collisionAvoidance" | "style"
> {
  const over = stands === "over";
  const edges = { from: chart.from - PAST, to: chart.to + PAST };
  const width = over ? Math.min(SHEET, edges.to - edges.from) : SHEET;
  const anchor = () => {
    const { left, top, width: plot, height } = box();
    const [from, to] = [(xs[lit[0]!] ?? 0) * plot, (xs[lit.at(-1)!] ?? 0) * plot];
    if (!over)
      return new DOMRect(
        left + from - aside.before,
        top,
        to + aside.after - from + aside.before,
        height,
      );
    // Centred on its days as far as it stays within the chart.
    const middle = Math.max(edges.from + width / 2, (from + to) / 2);
    return new DOMRect(
      left + Math.min(edges.to - width / 2, middle),
      side === "over" ? top - room : top + height,
      0,
      room,
    );
  };
  return {
    side: over ? (side === "over" ? "top" : "bottom") : stands === "before" ? "left" : "right",
    // It grows away from the marks, whose lit chip it so never covers.
    align: over ? "center" : side === "over" ? "start" : "end",
    sideOffset: over ? OVER : BESIDE,
    // From the plot's foot up, as far as it has to.
    alignOffset: over || side === "under" ? 0 : 8,
    anchor: { getBoundingClientRect: anchor },
    // By raised chips it never goes aside, where it would lie on them; beside the light it moves up
    // by no more than it has to.
    ...(raised && { collisionAvoidance: { align: "shift", fallbackAxisSide: "none" } }),
    style: { width },
  };
}

/**
 * The names of a strip as a list with their whole words, for the widths at which they don't all have
 * a place beside their chips. A row of the chart's grid, as wide as all of it (`--marks-full`).
 *
 * Whether it is due the plot's width decides, and only what lies in the plot's column can ask for
 * that: there it stands unseen and keeps the room, or none. The seen one lies over that room and is
 * hidden where there is none.
 */
export function MarkNamesList({
  strip,
  label,
  onMarkerClick,
  className,
}: {
  strip: MarkStrip<KeyedMarker>;
  label: string;
  onMarkerClick?: OnMarkerClick;
  className?: string;
}) {
  const without = strip.names.find(({ names }) => names.length === 0);
  const { listed } = strip;
  if (!listed || !without) return null;
  const list = (
    <ul
      aria-label={label}
      className="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-x-10 gap-y-2 border-t border-hairline pt-3"
    >
      {listed.map(({ marker, date }) => (
        <Happened
          key={marker.key}
          marker={marker}
          kind={null}
          date={date}
          onMarkerClick={onMarkerClick}
        />
      ))}
    </ul>
  );
  return (
    <div
      data-slot="chart-strip-names"
      className={cn("relative col-span-full grid grid-cols-subgrid overflow-x-clip", className)}
    >
      <div aria-hidden className="@container invisible col-start-2 min-w-0">
        <div
          data-box=""
          data-tiers={without.tiers.join(" ")}
          className="chart-names w-(--marks-full) pt-4"
          inert
        >
          {list}
        </div>
      </div>
      <div className="[container-type:size] absolute inset-0">
        <div className="pt-4 [@container(height<1px)]:hidden">{list}</div>
      </div>
    </div>
  );
}
