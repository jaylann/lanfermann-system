"use client";

import { type CSSProperties, memo, type ReactNode, useState } from "react";

import { cn } from "@/lib/cn";

import { forcedPointer } from "./forced-colors";
import type { KeyedMarker } from "./group";
import { lane, laneAt } from "./lane";
import { arrival, follow, MarkChip, type OnMarkerClick } from "./mark-chip";
import { facesOf, MARK, type MarkFaces, type MarkLayout } from "./mark-layout";
import { NAME, type NamedMark, nameOf } from "./mark-names";
import type { Notch, NotchLayout, NotchPlace } from "./mark-notches";
import { type MarksSide, type MarkStrip as Plan, STRIP, stripHeight } from "./mark-strip-plan";
import { MarkValue } from "./mark-value";
import { flagLook, type MarkerFlag, markerPaint } from "./markers";
import { useLeaving } from "./use-leaving";

type Strip = Plan<KeyedMarker>;

/** A line of the system's text colour in forced colours, where every background is gone. */
const inked = "forced-colors:bg-[CanvasText] forced-colors:opacity-100";
/** A line of the strip, at rest and while its day is read: then as strong as its light in the plot. */
const inkOf = (reached: boolean) =>
  cn(
    "transition-[background-color,opacity,scale] spring-settle",
    reached ? "bg-(--mark) opacity-70 spring-snap" : "bg-fg-muted",
    inked,
  );

const round = (value: number) => Math.round(value * 1000) / 1000;

/** A place `from` px off the plot, on the side the strip stands on. */
const away = (side: MarksSide, from: number): CSSProperties =>
  side === "over" ? { bottom: `calc(100% + ${from}px)` } : { top: `calc(100% + ${from}px)` };

/**
 * Where a line 1px wide begins that stands on a place of the plot, from the plot's end: on a pixel of
 * the screen, so lines side by side come out equally strong, and all of one day stand on each other.
 */
const lineAt = ({ x, shift }: NotchPlace) =>
  `round(${round((x - 1) * 100)}cqw + ${round(shift - 0.5)}px, var(--chart-pixel))`;
/** The lane of such a line, which stands past the lane's end (`left-full`). */
const onLine = (x: number, shift = 0): CSSProperties => ({
  translate: `${lineAt({ x, shift })} 0`,
});
/** From the line on one place to that on another. */
const widthFrom = (from: NotchPlace, to: NotchPlace) => `calc(${lineAt(to)} - ${lineAt(from)})`;
const exactly = (x: number): NotchPlace => ({ x, shift: 0 });

/** A notch is higher where more than one thing happened. */
const notchOf = (count: number) => (count > 1 ? 8 : 5);

/** The height of one of the strip's layouts, by its rows of names. */
const heightOf = (strip: Strip, rows: number) =>
  strip.told.length === 0 ? STRIP.bare : stripHeight(rows);

/** The symbols of a shared chip in the order of their days, as their lines stand. */
const inOrder = (
  markers: readonly KeyedMarker[],
  days: readonly MarkerFlag<KeyedMarker>[],
): MarkFaces<KeyedMarker> => {
  const faces = facesOf(markers);
  const place = (marker: KeyedMarker) => days.findIndex((day) => day.markers.includes(marker));
  return { ...faces, shown: faces.shown.toSorted((a, b) => place(a) - place(b)) };
};

/** The colour of what is lit: the one its markers share, else the line's (`--ink`). */
const markOf = (markers: readonly KeyedMarker[]): CSSProperties => {
  const { tone } = flagLook(markers);
  return { "--mark": tone === undefined ? "var(--ink)" : markerPaint(tone).fill } as CSSProperties;
};

/** A line from the plot's edge outwards, on its day. */
function Tie({
  x,
  side,
  reached,
  height,
}: {
  x: number;
  side: MarksSide;
  reached: boolean;
  height: number;
}) {
  return (
    <div className={lane} style={onLine(x)}>
      <span
        data-slot="chart-strip-tie"
        className={cn("absolute left-full w-px", inkOf(reached))}
        style={{ ...away(side, 0), height }}
      />
    </div>
  );
}

/**
 * What holds the days of a shared chip: a bar under it with a leg on the first and the last of them,
 * which are the lines of those two. In three parts, a corner on the line of either day and the bar
 * under both: one box would end on whole pixels, and a leg then beside its day's line in the plot.
 */
function Bracket({
  from,
  to,
  side,
  starts,
  ends,
  whole,
}: {
  from: number;
  to: number;
  side: MarksSide;
  /** Whether its first day is read, its last one, and all of them. */
  starts: boolean;
  ends: boolean;
  whole: boolean;
}) {
  const wide = widthFrom(exactly(from), exactly(to));
  const corner = (reached: boolean) =>
    cn(
      "absolute transition-[border-color,opacity] spring-settle forced-colors:border-[CanvasText] forced-colors:opacity-100",
      side === "over" ? "border-t" : "border-b",
      reached ? "border-(--mark) spring-snap" : "border-fg-muted",
      reached && !whole && "opacity-70",
    );
  const size = { ...away(side, 0), height: STRIP.chip - 1, width: `min(6px, ${wide} / 2 + 1px)` };
  return (
    <div
      data-slot="chart-strip-bracket"
      className={cn(
        lane,
        // Read as a whole it is fainter as one, since its parts lie on each other.
        "transition-opacity spring-settle forced-colors:opacity-100",
        whole && "opacity-70 spring-snap",
      )}
    >
      <div className={lane} style={onLine(to)}>
        <span
          className={cn("absolute right-0 h-px", inkOf(whole), "opacity-100")}
          style={{ ...away(side, STRIP.chip - 2), width: wide, clipPath: "inset(0 3px)" }}
        />
        <span
          className={cn(
            corner(ends),
            "-right-px border-r",
            side === "over" ? "rounded-tr-[4px]" : "rounded-br-[4px]",
          )}
          style={size}
        />
      </div>
      <div className={lane} style={onLine(from)}>
        <span
          className={cn(
            corner(starts),
            "left-full border-l",
            side === "over" ? "rounded-tl-[4px]" : "rounded-bl-[4px]",
          )}
          style={size}
        />
      </div>
    </div>
  );
}

/**
 * The notches at some widths of the plot: the exact day of each thing that happened, or of a few
 * neighbours where a day is too narrow to be told from the next (`layNotches`). A chip's line stands
 * on its own day. What lasted has a line from its first notch to its last.
 */
function Notches({
  layout: { tiers, notches },
  strip,
  xs,
  lit,
  at,
  side,
}: Drawn & { layout: NotchLayout }) {
  // Of a chip over several days all it counts is read: what lies between them as well. What lasted
  // is read on each of its days, also on one when nothing else happened.
  const [first, last] = lit.length > 0 ? [lit[0]!, lit.at(-1)!] : [at ?? Infinity, at ?? -Infinity];
  const reads = (from: number, to = from) => from <= last && to >= first;
  // One that stands for neighbours goes onto the day being read, under its light.
  const standing = (notch: Notch): NotchPlace =>
    lit.length === 1 && notch.days.includes(lit[0]!) ? exactly(xs[lit[0]!]!) : notch;
  const placeOf = (day: number, notch: Notch | undefined) =>
    notch ? standing(notch) : exactly(xs[day]!);
  return (
    <div data-tiers={tiers.join(" ")} className={cn(lane, "chart-marks")}>
      {strip.spans.map(({ from, to, marker }, one) => {
        const start = placeOf(
          from,
          notches.find(({ days }) => days.includes(from)),
        );
        const end = placeOf(
          to,
          notches.find(({ closes }) => closes.includes(one)),
        );
        return (
          <div key={marker.key} className={lane} style={onLine(end.x, end.shift)}>
            <span
              data-slot="chart-strip-span"
              className={cn("absolute right-0 h-px", inkOf(reads(from, to)))}
              style={{ ...away(side, STRIP.off), width: widthFrom(start, end) }}
            />
          </div>
        );
      })}
      {notches.map((notch) => {
        const { days, closes, count } = notch;
        const { x, shift } = standing(notch);
        const ending = closes.map((one) => strip.spans[one]!);
        const lasting = [...strip.spans.filter(({ from }) => days.includes(from)), ...ending];
        const reached =
          days.some((day) => reads(day)) || lasting.some(({ from, to }) => reads(from, to));
        // On the plot, as a chip's line does, stands what is read and the end of what counts.
        const near = reached || ending.some(({ marker }) => !marker.minor) ? 0 : STRIP.off;
        return (
          <div
            key={`${days.join(" ")}|${closes.join(" ")}`}
            className={lane}
            style={onLine(x, shift)}
          >
            <span
              data-slot="chart-strip-notch"
              className={cn(
                "absolute left-full w-px",
                side === "over" ? "origin-bottom" : "origin-top",
                inkOf(reached),
                reached && "motion-safe:scale-y-125",
              )}
              style={{
                ...away(side, near),
                // Both ends of a line are as high.
                height: notchOf(lasting.length > 0 ? 1 : count) + STRIP.off - near,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

/** Chips on their days, each with a line to the plot; one of several days with a bracket on them. */
function Chips({
  tiers: widths,
  layouts,
  xs,
  lit,
  side,
  arrives,
  onMarkerClick,
}: Omit<Drawn, "strip"> &
  Pressed & {
    /** The widths at which no names stand here, by their place in `NAME_TIERS`. */
    tiers: readonly number[];
    layouts: readonly MarkLayout<KeyedMarker>[];
    arrives: boolean;
  }) {
  return layouts.map(({ tiers, marks }) => (
    // Which of its layouts shows, the outer one says; the inner one only hides them all.
    <div key={tiers[0]} data-tiers={tiers.join(" ")} className={cn(lane, "chart-marks")}>
      <div data-tiers={widths.join(" ")} className={cn(lane, "chart-names")}>
        {marks.map(({ x, shift, days, markers, bracket }) => {
          const all = days.map(({ index }) => index);
          const read = lit.filter((day) => all.includes(day));
          const [first, last] = [xs[all[0]!]!, xs[all.at(-1)!]!];
          return (
            <div key={all.join(" ")} className={lane} style={markOf(markers)}>
              <Arrives x={x} on={arrives} what="fade">
                {bracket && (
                  <Bracket
                    from={first}
                    to={last}
                    side={side}
                    starts={read.includes(all[0]!)}
                    ends={read.includes(all.at(-1)!)}
                    whole={read.length === all.length}
                  />
                )}
                {(bracket ? all.slice(1, -1) : all).map((index) => (
                  <Tie
                    key={index}
                    x={xs[index]!}
                    side={side}
                    reached={read.includes(index)}
                    height={bracket ? STRIP.chip - 1 : STRIP.chip}
                  />
                ))}
              </Arrives>
              <div className={lane} style={laneAt(x)}>
                <span
                  className="absolute right-0 flex"
                  style={{
                    ...away(side, STRIP.chip),
                    // Centred on its days, by an edge no further out than a chip centred on it, and
                    // aside where a neighbour's count needs the room.
                    translate: `calc(clamp(calc(100% - ${MARK.over}px - ${round(x * 100)}cqw), 50%, calc(${round((1 - x) * 100)}cqw + ${MARK.over}px)) + ${round(shift)}px)`,
                  }}
                >
                  <Arrives x={x} on={arrives} what="drop" side={side}>
                    <MarkChip
                      days={all}
                      markers={markers}
                      faces={inOrder(markers, days)}
                      lit={read.length > 0}
                      onMarkerClick={onMarkerClick}
                      className="cursor-pointer"
                    />
                  </Arrives>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  ));
}

/** Chips with their names beside them, in rows. */
function Names({
  names,
  xs,
  lit,
  side,
  arrives,
  onMarkerClick,
}: Omit<Drawn, "strip"> &
  Pressed & {
    names: readonly NamedMark<KeyedMarker>[];
    arrives: boolean;
  }) {
  return names.map(({ index, marker, markers, date, row, before, aside }) => {
    const x = xs[index]!;
    const from = STRIP.chip + row * NAME.row;
    const reached = lit.includes(index);
    const link = marker.href
      ? { href: marker.href, tabIndex: -1, onClick: follow(marker, onMarkerClick) }
      : undefined;
    const Name = link ? "a" : "span";
    return (
      <div key={marker.key} className={lane} style={markOf(markers)}>
        <Arrives x={x} on={arrives} what="fade">
          {/* On behind the chip: where that stands aside, its round end would leave a gap. */}
          <Tie x={x} side={side} reached={reached} height={from + 6} />
        </Arrives>
        <div className={lane} style={laneAt(x)}>
          <span
            className="absolute right-0 flex"
            style={{ ...away(side, from), translate: `calc(50% + ${round(aside)}px)` }}
          >
            <Arrives x={x} on={arrives} what="drop" side={side}>
              <MarkChip
                days={[index]}
                // What it did stands with its name.
                markers={markers.map((one) => ({ ...one, value: undefined }))}
                lit={reached}
                onMarkerClick={onMarkerClick}
                className="cursor-pointer"
              />
            </Arrives>
            <Arrives
              x={x}
              on={arrives}
              what="fade"
              className={cn("absolute inset-y-0", before ? "right-full" : "left-full")}
            >
              <span
                data-slot="chart-strip-name"
                data-mark={index}
                className={cn(
                  "pointer-events-auto flex h-full cursor-pointer items-center gap-1.5 text-sm whitespace-nowrap",
                  before ? "pr-2" : "pl-2",
                )}
              >
                <Name
                  {...link}
                  className={cn(
                    "text-fg",
                    link &&
                      "underline decoration-transparent decoration-1 underline-offset-[0.25em] transition-colors spring-snap hover:decoration-current",
                  )}
                >
                  {nameOf(marker)}
                </Name>
                <MarkValue of={marker} />
                <span className="text-fg-muted tabular-nums">{date}</span>
              </span>
            </Arrives>
          </span>
        </div>
      </div>
    );
  });
}

/**
 * What it holds comes in as the line is drawn past its day, where the chart first shows: a chip
 * drops onto its place out of the strip's far side, the rest fades in. Without that (`on`) it
 * stands there.
 */
function Arrives({
  x,
  on,
  what,
  side = "over",
  className,
  children,
}: {
  x: number;
  on: boolean;
  what: "drop" | "fade";
  side?: MarksSide;
  className?: string;
  children: ReactNode;
}) {
  // Read once: a mark that joins later does not wait for a line that has long been drawn.
  const [delay] = useState(() => (on ? arrival(x) : undefined));
  const arrive = {
    "--arrive": `${delay}ms`,
    "--drop": side === "over" ? "-10px" : "10px",
  } as CSSProperties;
  if (what === "drop" || className !== undefined)
    return (
      <span
        className={cn(
          "flex",
          delay !== undefined && (what === "drop" ? "chart-mark-drop" : "chart-mark-fade"),
          className,
        )}
        style={delay === undefined ? undefined : arrive}
      >
        {children}
      </span>
    );
  return (
    <div
      className={cn(lane, delay !== undefined && "chart-mark-fade")}
      style={delay === undefined ? undefined : arrive}
    >
      {children}
    </div>
  );
}

/** The notches are uncovered with the line, where the chart first shows (`on`). */
function Uncovered({ on, children }: { on: boolean; children: ReactNode }) {
  const [draws] = useState(on);
  // The wipe cuts off what is over and under its box, which so reaches past the plot.
  return (
    <div className={cn("pointer-events-none absolute inset-x-0 -inset-y-3", draws && "chart-draw")}>
      <div className="absolute inset-x-0 inset-y-3">{children}</div>
    </div>
  );
}

type Drawn = {
  strip: Strip;
  /** Where each point stands, as a share of the width. */
  xs: readonly number[];
  /** The days being read that something happened on. */
  lit: readonly number[];
  /** The day the pointer is at, whether anything happened on it or not: what lasted is read there. */
  at?: number;
  side: MarksSide;
};
type Pressed = { onMarkerClick?: OnMarkerClick };

/**
 * The strip of marks along a plot (`planStrip`): a notch on every day something happened, a chip on
 * those that count, and beside it its name where there is room for all of them. It stands over or
 * under the plot it is drawn in, whose box has to be a size container (`@container`) as wide as its
 * points stand, and takes no room there: `MarkStripRoom` keeps it.
 *
 * It is drawn for every width at once and shows what fits, so a server draws it. The box that reads
 * the pointer finds the strip by `data-marks-band` (`bandDay`) and a chip or a name by `data-mark`.
 */
export const MarkStrip = memo(function MarkStrip({
  strip,
  xs,
  lit,
  at,
  side = "over",
  ink = "var(--lf-text)",
  drawIn = false,
  live = false,
  onMarkerClick,
  className,
}: Omit<Drawn, "side"> &
  Pressed & {
    side?: MarksSide;
    /** The colour of what is lit: the line's. */
    ink?: string;
    /** Whether the marks arrive with the line, where the chart first shows. */
    drawIn?: boolean;
    /** Whether the chart has stood for a frame: what joins later comes in at once. */
    live?: boolean;
    className?: string;
  }) {
  const drawn = { xs, lit, side };
  const arrives = drawIn && !live;
  return (
    <div
      aria-hidden
      data-slot="chart-strip"
      className={cn(lane, className)}
      style={{ "--ink": ink, "--mark": ink } as CSSProperties}
    >
      {strip.names.map(({ tiers, rows }) => (
        // What the pointer finds beside the marks: the nearest day something happened. Past the
        // plot's ends as far as a chip on its first and last day.
        <div
          key={tiers[0]}
          data-marks-band=""
          data-tiers={tiers.join(" ")}
          className="pointer-events-auto chart-names absolute -inset-x-3 cursor-pointer"
          style={{ ...away(side, 0), height: heightOf(strip, rows) }}
        />
      ))}
      <Uncovered on={arrives}>
        {strip.notches.map((layout) => (
          <Notches key={layout.tiers[0]} layout={layout} strip={strip} at={at} {...drawn} />
        ))}
      </Uncovered>
      {strip.names.map(({ tiers, names }) =>
        names.length > 0 ? (
          <div key={tiers[0]} data-tiers={tiers.join(" ")} className={cn(lane, "chart-names")}>
            <Names names={names} arrives={arrives} onMarkerClick={onMarkerClick} {...drawn} />
          </div>
        ) : (
          <Chips
            key={tiers[0]}
            tiers={tiers}
            layouts={strip.chips}
            arrives={arrives}
            onMarkerClick={onMarkerClick}
            {...drawn}
          />
        ),
      )}
    </div>
  );
});

/**
 * The room of a strip, in the flow beside its plot: a box of the plot's width, as high as the strip
 * is there. `className` puts it in the plot's column.
 */
export function MarkStripRoom({ strip, className }: { strip: Strip; className?: string }) {
  return (
    <div aria-hidden data-slot="chart-strip-room" className={cn("@container", className)}>
      {strip.names.map(({ tiers, rows }) => (
        <div
          key={tiers[0]}
          data-box=""
          data-tiers={tiers.join(" ")}
          className="chart-names"
          style={{ height: heightOf(strip, rows) }}
        />
      ))}
    </div>
  );
}

/** The lines of what counts, at rest through a whole plot: which day the curve moved on. */
export function MarkStripRules({
  strip,
  xs,
  className,
}: {
  strip: Strip;
  xs: readonly number[];
  className?: string;
}) {
  return (
    <div aria-hidden className={cn(lane, className)}>
      {strip.ruled.map(({ index }) => (
        <div key={index} className={lane} style={onLine(xs[index]!)}>
          <span
            data-slot="chart-strip-rule"
            className={cn("absolute inset-y-0 left-full w-px bg-fg-muted opacity-18", inked)}
          />
        </div>
      ))}
    </div>
  );
}

/** The ground of a light fades out to its sides, and at its ends: towards the strip, and at the foot. */
const ACROSS = "linear-gradient(to right, transparent, black, transparent)";
const along = (top: boolean, bottom: boolean) =>
  `linear-gradient(to bottom, ${top ? "transparent" : "black"}, black 24px, black calc(100% - 24px), ${bottom ? "transparent" : "black"})`;

/**
 * The light on the days being read that something happened on: a line and a soft ground, one light
 * also where it runs through several plots. The one before goes out where it stood.
 */
export function MarkStripLight({
  days,
  xs,
  side,
  ends = true,
  ink = "var(--lf-text)",
  className,
}: {
  days: readonly number[];
  xs: readonly number[];
  /** Where the strip stands at this plot: its line goes on there, its ground fades out. */
  side?: MarksSide;
  /** It ends at this plot, on the side away from the strip: off where it goes on into another one. */
  ends?: boolean;
  /** Its colour: the line's. */
  ink?: string;
  className?: string;
}) {
  const now = days.length > 0 ? { key: days.join(" "), days } : null;
  const gone = useLeaving(now);
  if (!now && !gone) return null;
  const under = side === "under";
  const fade = along(side === "over" || (under && ends), under || ends);
  const beam = (light: NonNullable<typeof now>, leaving: boolean) => (
    <div
      key={`${light.key}${leaving ? " gone" : ""}`}
      className={cn(
        lane,
        "transition-opacity",
        leaving
          ? "opacity-0 spring-leave starting:opacity-100"
          : "spring-settle starting:opacity-0",
      )}
    >
      {light.days.map((index) => {
        const x = xs[index];
        if (x === undefined) return null;
        return (
          <div key={index} className={lane} style={onLine(x)}>
            <span
              className="absolute inset-y-0 -right-[18.5px] w-9 bg-(--mark) [mask-composite:intersect] opacity-7 forced-colors:hidden"
              style={{ maskImage: `${ACROSS}, ${fade}` }}
            />
            <span
              data-slot="chart-strip-light"
              className={cn(
                "absolute inset-y-0 left-full w-px bg-(--mark) opacity-70 forced-colors:w-0.5 forced-colors:opacity-100",
                forcedPointer,
              )}
            />
          </div>
        );
      })}
    </div>
  );
  return (
    <div aria-hidden className={cn(lane, className)} style={{ "--mark": ink } as CSSProperties}>
      {gone && beam(gone, true)}
      {now && beam(now, false)}
    </div>
  );
}
