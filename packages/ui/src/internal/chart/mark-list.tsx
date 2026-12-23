"use client";

import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { type MouseEvent, type RefObject, useEffect, useRef, useState } from "react";

import { Icon } from "@/components/icon/icon";
import { linkVariants } from "@/components/link/link-variants";
import { Popover, PopoverContent } from "@/components/popover/popover";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { cn } from "@/lib/cn";

import type { KeyedMarker } from "./group";
import { follow, NO_SYMBOL, type OnMarkerClick } from "./mark-chip";
import { NAME_TIERS } from "./mark-names";
import { daysOf, type MarksSide, type MarkStrip, STRIP, stripHeight } from "./mark-strip-plan";
import { MarkValue } from "./mark-value";
import { MarkWords } from "./mark-words";
import { markerPaint } from "./markers";

/** How far to either side of a finger a day still is what it pressed, in px. */
const FINGER = 22;

/** How wide the sheet is, in px, where the chart has the room. */
const SHEET = 336;
/** How far it reaches past the chart in a narrow one: no line's end looks out from behind it. */
const PAST = 8;
/** More things than this on one day are counted at its head: they are more than a glance sees. */
const GLANCE = 3;

/** What is open: the days it lists, those of them that are lit, and the one being read. */
type Opened = {
  days: readonly number[];
  lit: readonly number[];
  at: number;
  /** There is no room beside the light: read as it opens, so it does not change sides after. */
  narrow: boolean;
  /** Where the chart begins and ends, in px from its plot's start: the sheet keeps within it. */
  chart: { from: number; to: number };
  time: number;
};

/**
 * Everything on the days that are pressed in a strip, whether by a chip that counts them („+8“), a
 * notch or the keys: which days are open, and what opens them.
 */
export function useMarkList({
  strip,
  xs,
  times,
  plot,
  onOpen,
  onLeave,
}: {
  /** Undefined for a chart without a strip: nothing opens then. */
  strip: MarkStrip<KeyedMarker> | undefined;
  xs: readonly number[];
  times: readonly number[];
  /** The plot the strip stands at. */
  plot: RefObject<HTMLElement | null>;
  /** Told which day is read while the list is open, and which are lit with it. */
  onOpen: (index: number, days: readonly number[]) => void;
  /** Told when the reader goes elsewhere from an open list, not back to the chart with Escape. */
  onLeave: () => void;
}) {
  const [last, setLast] = useState<Opened>();
  // The list goes with its days: other data may have others in their places.
  const opened =
    last &&
    strip &&
    times[last.at] === last.time &&
    last.days.every((day) => strip.flags.some(({ index }) => index === day))
      ? last
      : null;
  const gone = last !== undefined && opened === null;
  useEffect(() => {
    if (!gone) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- its days went with the data
    setLast(undefined);
    onLeave();
  }, [gone, onLeave]);
  const width = () => plot.current!.getBoundingClientRect().width;
  const open = (next: Pick<Opened, "days" | "lit" | "at">) => {
    if (next.days.length === 0) return;
    const own = plot.current!.getBoundingClientRect();
    const whole = plot.current!.closest("figure")?.getBoundingClientRect() ?? own;
    setLast({
      ...next,
      time: times[next.at]!,
      narrow: own.width < NAME_TIERS[1],
      chart: { from: whole.left - own.left - PAST, to: whole.right - own.left + PAST },
    });
    onOpen(next.at, next.lit);
  };
  return {
    opened,
    close: (back: boolean) => {
      setLast(undefined);
      if (!back) onLeave();
    },
    /** Opens the day at `index`, or none where nothing happened on it; whether it did. */
    openDay: (index: number): boolean => {
      const day = strip?.flags.find((flag) => flag.index === index);
      if (day) open({ days: [index], lit: [index], at: index });
      return day !== undefined;
    },
    /**
     * A click in the plot's box where `index` is read, on a mark or not: opens what is there if it
     * was one in the strip, and says whether it was. Under a finger that is every day near it. A
     * click on a link is the link's.
     */
    press: (
      event: MouseEvent,
      { index, mark }: { index: number; mark?: readonly number[] },
    ): boolean => {
      const target = event.target as Element;
      if (!strip || !target.closest("[data-marks-band],[data-mark]")) return false;
      if (target.closest("a")) return true;
      if (mark && mark.length > 0) {
        open({ days: daysOf(strip, mark), lit: mark, at: mark.includes(index) ? index : mark[0]! });
        return true;
      }
      // Some browsers' click does not say what pressed: then what the device is pressed with does.
      const { pointerType } = event.nativeEvent as Partial<globalThis.PointerEvent>;
      const finger = pointerType
        ? pointerType === "touch"
        : window.matchMedia("(pointer: coarse)").matches;
      const near = finger ? FINGER / width() : 0;
      const days = strip.flags
        .map((flag) => flag.index)
        .filter((day) => Math.abs(xs[day]! - xs[index]!) <= near);
      open({ days, lit: days, at: index });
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
  onMarkerClick,
}: {
  marker: KeyedMarker;
  kind?: string | null;
  date?: string;
  onMarkerClick: OnMarkerClick | undefined;
}) {
  const words = <MarkWords label={marker.label} also={[kind]} />;
  return (
    <li className="flex items-start gap-2 text-sm">
      <Icon
        icon={marker.icon ?? NO_SYMBOL}
        size={14}
        className="mt-[3px] shrink-0"
        style={{ color: markerPaint(marker.tone).fill }}
      />
      <span className="min-w-0 flex-1 text-pretty wrap-break-word text-fg">
        {marker.href ? (
          <a
            href={marker.href}
            onClick={follow(marker, onMarkerClick)}
            className={cn(linkVariants({ variant: "row" }), "inline whitespace-normal")}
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

/**
 * The sheet that lists what is open (`useMarkList`), a day under the other. It stands beside the
 * light on its days, which so stays in sight through the whole plot; in a narrow one there is no room
 * beside it, and it stands on the strip's far side.
 */
export function MarkList({
  list: { opened, close },
  strip: plan,
  xs: places,
  side = "over",
  box,
  label,
  momentAt: write,
  onMarkerClick,
}: {
  list: ReturnType<typeof useMarkList>;
  strip: MarkStrip<KeyedMarker> | undefined;
  xs: readonly number[];
  side?: MarksSide;
  /** Where the plot stands in the window, or all plots the strip's light runs through. */
  box: () => DOMRect;
  /** What the listed things are called: the sheet's name („Ereignisse“). */
  label: string;
  /** A day written out. */
  momentAt: (index: number) => string;
  onMarkerClick?: OnMarkerClick;
}) {
  // It keeps what it said while it leaves, also where that has gone from the chart.
  const now = opened && plan && { shown: opened, strip: plan, xs: places, momentAt: write };
  const [kept, setKept] = useState(now);
  const sheet = useRef<HTMLDivElement>(null);
  if (now && (now.shown !== kept?.shown || now.strip !== kept.strip)) setKept(now);
  const said = now ?? kept;
  if (!said) return null;
  const { shown, strip, xs, momentAt } = said;
  const { narrow, lit, chart } = shown;
  const wide = Math.min(SHEET, chart.to - chart.from);
  const anchor = () => {
    const { left, top, width, height } = box();
    const [from, to] = [xs[lit[0]!] ?? 0, xs[lit.at(-1)!] ?? 0];
    if (!narrow) return new DOMRect(left + from * width, top, (to - from) * width, height);
    // Centred on its days as far as it stays within the chart.
    const middle = Math.max(chart.from + wide / 2, ((from + to) / 2) * width);
    const room = strip.told.length > 0 ? stripHeight() : STRIP.bare;
    return new DOMRect(
      left + Math.min(chart.to - wide / 2, middle),
      side === "over" ? top - room : top + height,
      0,
      room,
    );
  };
  return (
    <Popover
      // Another day's is another sheet, not this one moved.
      key={shown.days.join(" ")}
      open={opened !== null}
      onOpenChange={(next, { reason }) => !next && close(reason === "escape-key")}
    >
      <PopoverContent
        ref={sheet}
        // Not the first link in it: a long list would open scrolled down to that.
        initialFocus={sheet}
        aria-label={label}
        side={narrow ? (side === "over" ? "top" : "bottom") : "right"}
        // It grows away from the strip, whose lit chip it so never covers.
        align={narrow ? "center" : side === "over" ? "start" : "end"}
        sideOffset={narrow ? 6 : 18}
        // From the plot's foot up, as far as it has to.
        alignOffset={narrow || side === "under" ? 0 : 8}
        anchor={{ getBoundingClientRect: anchor }}
        className="max-w-full p-0"
        style={{ width: wide }}
      >
        <ScrollFade
          focusable
          className="flex max-h-[min(36rem,var(--available-height))] flex-col gap-3 rounded-[inherit] px-3.5 py-3"
        >
          {strip.flags
            .filter(({ index }) => shown.days.includes(index))
            .map(({ index, markers }) => (
              <div key={index} className="flex flex-col gap-1.5">
                <p className="flex justify-between gap-3 text-xs text-fg-muted tabular-nums">
                  {momentAt(index)}
                  {markers.length > GLANCE && (
                    <span>
                      {markers.length} {label}
                    </span>
                  )}
                </p>
                <ul className="flex flex-col gap-1.5">
                  {markers.map((marker) => (
                    <Happened
                      key={marker.key}
                      marker={marker}
                      date={strip.dayOf(marker, index)}
                      onMarkerClick={onMarkerClick}
                    />
                  ))}
                </ul>
              </div>
            ))}
        </ScrollFade>
      </PopoverContent>
    </Popover>
  );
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
