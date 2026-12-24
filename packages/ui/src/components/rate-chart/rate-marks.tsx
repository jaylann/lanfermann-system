"use client";

import { memo, useId } from "react";

import type { MaskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { forcedBetween, forcedBox, forcedRule, forcedStroke } from "@/internal/chart/forced-colors";
import { lane } from "@/internal/chart/lane";
import { SIZE } from "@/internal/chart/path";
import { share as shareIn } from "@/internal/chart/scale";
import {
  type Direction,
  type UsualBetter,
  type UsualColors,
  usualPaint,
} from "@/internal/chart/usual";
import { dotted } from "@/internal/chart/usual-marks";
import { cn } from "@/lib/cn";

import { targetLine } from "./rate-answer";
import { type Figured, INSET, OUT } from "./rate-figures";
import { type Course, directionOf, MANY, says } from "./rate-reading";
import { RateRing } from "./rate-ring";
import type { RateShape } from "./rate-shape";

const pc = (share: number) => `${(share * 100).toFixed(3)}%`;
const cqw = (share: number) => `${(share * 100).toFixed(3)}cqw`;

/** A height in whole pixels: a hairline stays sharp. */
const snapped = (share: number) => `round(${pc(share)}, 1px)`;

const box = "absolute inset-0 size-full overflow-visible";
const view = { viewBox: `0 0 ${SIZE} ${SIZE}`, preserveAspectRatio: "none" } as const;

/** Flat at its ends: a round one would stand out past its stretch, and as a knuckle at each joint. */
const stroke = {
  fill: "none",
  strokeLinejoin: "round",
  vectorEffect: "non-scaling-stroke",
} as const;

/** What is clear is heavier too: on Indigo its colour is hardly another one than the quiet line's. */
const [QUIET, CLEAR] = [1.5, 2.25];

/**
 * The dots of what is still being counted. They are drawn from the plot's end back (`usualShape`),
 * where the last ring stands `tail` before it: counted from there, they lie the same on either side
 * of it, whatever the width of the plot. What lies at the ring's middle, the middle of a `gap` or of
 * a `dot`, is chosen for a gap at the ring's edges.
 */
const dots = (width: number, middle: "gap" | "dot", tail: number) => ({
  strokeLinecap: "round" as const,
  strokeDasharray: dotted(width),
  style: {
    // A pattern begins with its dash, which is half as long as the line is wide (`dotted`).
    strokeDashoffset: `calc(${cqw(-tail)} - ${middle === "gap" ? 1.25 * width : -width / 4}px)`,
  },
});

/** The class that lets a figure in from each of `FIGURE_WIDTHS` on. */
const TIERS = {
  0: "",
  288: "hidden @min-[288px]:block",
  448: "hidden @min-[448px]:block",
  640: "hidden @min-[640px]:block",
  832: "hidden @min-[832px]:block",
} satisfies Record<Figured["from"], string>;

/** A mark at its value: a disc as measured, a ring where it says nothing or nothing final yet. */
export function RateMark({
  x,
  at,
  tone,
  kind,
  small = false,
  read = false,
}: {
  x: number;
  at: number;
  /** A CSS colour. */
  tone?: string;
  kind: "solid" | "open" | "few";
  small?: boolean;
  /** The pointer or the keys are on it: a ring is a little larger then, as a disc is. */
  read?: boolean;
}) {
  return (
    <span
      data-slot="rate-chart-mark"
      data-kind={kind}
      className={cn(
        "absolute -translate-x-1/2 translate-y-1/2",
        kind === "solid" && cn("rounded-full", small ? "size-1.5" : "size-2", forcedBox.text),
      )}
      style={{
        left: pc(x),
        bottom: pc(at),
        ...(kind === "solid" && { backgroundColor: tone }),
      }}
    >
      {kind !== "solid" && (
        <RateRing
          tone={tone}
          dashed={kind === "open"}
          className={cn(
            "fill-(--surface-below) forced-colors:fill-[Canvas]",
            // Clear of the dots that run into it, as the disc of a measured one is.
            read && "size-3.5 rounded-full bg-(--surface-below) ring-2 ring-(--surface-below)",
          )}
        />
      )}
    </span>
  );
}

type Placed = {
  course: Course;
  shape: RateShape;
  better: UsualBetter;
  colors: UsualColors;
  /** Whether the course draws itself in where the chart first shows. */
  drawIn: boolean;
};

/**
 * What the course is held against: what chance allows around the usual, as one soft ground without
 * an outline, and the usual itself, a quiet line. Both stand from the first moment on. What lies
 * between the ground and a course that left it is drawn in with it, and stands here so that the
 * hairline at the pointer runs over all of it and under the line.
 */
export const RateGround = memo(function RateGround({
  course: { stretches, usual, domain },
  shape: { grounds, clear },
  better,
  colors,
  drawIn,
}: Placed) {
  if (usual === null) return null;
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="absolute inset-x-0" style={INSET}>
        <svg {...view} className={box}>
          {grounds.map((d, index) => (
            <path
              key={index}
              data-slot="rate-chart-chance"
              d={d}
              className={cn("fill-chance", forcedBetween.quiet)}
            />
          ))}
        </svg>
        <div
          data-slot="rate-chart-usual"
          className={cn("absolute inset-x-0 h-px translate-y-1/2 bg-line", forcedRule)}
          style={{ bottom: snapped(shareIn(usual, domain)) }}
        />
      </div>
      {/* Among many they are splinters, and the dots tell it. */}
      {stretches.length <= MANY && (
        <div className={cn("absolute inset-0", drawIn && "chart-draw")}>
          <div className="absolute inset-x-0" style={INSET}>
            <svg {...view} className={box}>
              {clear.map(({ area, direction }, index) => (
                <path
                  key={index}
                  d={area}
                  className={forcedBetween.text}
                  style={{ fill: usualPaint(direction, better, colors).fill }}
                />
              ))}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
});

/**
 * A level beside the usual, over the ground and under the course. It is moved by `translate` and at
 * once, as it may stand where a slider stands; its name and its rate are in the answer.
 */
export function RateTargetLine({ at, height }: { at: number; height: number }) {
  return (
    <div aria-hidden className="absolute inset-x-0" style={INSET}>
      <div className={lane} style={{ translate: `0 ${-Math.round(at * height)}px` }}>
        <div
          data-slot="rate-chart-target"
          className={cn("absolute inset-x-0 bottom-0", targetLine)}
        />
      </div>
    </div>
  );
}

type RateMarksProps = Placed & {
  /** How a share is written. */
  write: (share: number) => string;
  /** The room each of them has, in px (`figureWidth`). */
  wide: number;
  /** The figures are hidden: glyphs with this unit stand in their place. */
  masked: MaskUnit | undefined;
  /** The figures make room for what is said over them: one is read, or its list stands open. */
  hushed: boolean;
  /** The stretches whose figure a level runs through (`struckBy`), joined: the readout says it. */
  struck: string;
};

/**
 * The course as one line over the ground of chance (`RateGround`), in colour where it leaves it,
 * with the shares of the clearest stretches at their marks.
 */
export const RateMarks = memo(function RateMarks({
  course: { stretches, usual, domain },
  shape: { lines, clear, quiet, figures },
  better,
  colors,
  write,
  wide,
  masked,
  hushed,
  struck,
  drawIn,
}: RateMarksProps) {
  const id = `rate${useId().replace(/[^\w-]/g, "")}`;
  if (usual === null) return null;
  const many = stretches.length > MANY;
  const up = (share: number) => shareIn(share, domain);
  const paint = (direction: Direction) => usualPaint(direction, better, colors);

  return (
    // As high as the plot: the figures over the highest mark are drawn in with it.
    <div aria-hidden className={cn("absolute inset-0", drawIn && "chart-draw")}>
      <div className="absolute inset-x-0" style={INSET}>
        {/* Cut at both ends of the plot: the round dots of what still runs would stand out past it. */}
        <svg {...view} className={cn(box, "[clip-path:inset(-100px_0)]")}>
          {quiet && (
            <defs>
              <clipPath id={`${id}-quiet`}>
                {quiet.map(([from, to], index) => (
                  <rect
                    key={index}
                    x={from * SIZE}
                    y={-SIZE}
                    width={Math.max(0, to - from) * SIZE}
                    height={3 * SIZE}
                  />
                ))}
              </clipPath>
            </defs>
          )}
          <g className={cn("stroke-fg-muted", forcedStroke.text)} strokeWidth={QUIET}>
            {lines.map(({ quiet: line, quietOpen, tail }, index) => (
              <g key={index}>
                {/* Whole, under the coloured parts: cut to them it would thin out where it is steep. */}
                <path {...stroke} d={line} />
                <g clipPath={quiet && `url(#${id}-quiet)`}>
                  {/* Safari clips to the box of what is drawn as well, which would cut the dots of a
                      level line in half: unseen, this one is higher than any. */}
                  {quiet && <path d={`M0,${-SIZE}V${2 * SIZE}`} stroke="transparent" />}
                  <path {...stroke} d={quietOpen} {...dots(QUIET, "gap", tail)} />
                </g>
              </g>
            ))}
          </g>
          {clear.map(({ line, open, direction, tail }, index) => (
            <g
              key={index}
              data-slot="rate-chart-clear"
              className={forcedStroke.text}
              style={{ stroke: paint(direction).ink }}
              strokeWidth={CLEAR}
            >
              <path {...stroke} d={line} />
              <path {...stroke} d={open} {...dots(CLEAR, "dot", tail)} />
            </g>
          ))}
        </svg>
        {stretches.map((one) => {
          if (one.verdict === "few")
            return <RateMark key={one.index} x={one.x} at={up(usual)} kind="few" />;
          const direction = directionOf(one);
          if (!says(one) || (!direction && !one.open)) return null;
          return (
            <RateMark
              key={one.index}
              x={one.x}
              at={up(one.share!)}
              kind={one.open ? "open" : "solid"}
              small={many}
              tone={direction ? paint(direction).ink : undefined}
            />
          );
        })}
        {figures.map(({ one, side, from, free: [before, after] }) => (
          <span
            key={one.index}
            data-slot="rate-chart-figure"
            className={cn(
              "absolute left-0 text-xs leading-none font-medium whitespace-nowrap text-fg tabular-nums",
              TIERS[from],
              // The readout lies over them, and its hairline would run through one.
              "transition-opacity",
              hushed || struck.split(" ").includes(String(one.index))
                ? "opacity-0 spring-snap"
                : "spring-leave",
            )}
            style={{
              // Centred on its mark, aside where only one side of it is free (`asideOf`), and inside
              // the plot at either edge.
              translate: `clamp(0px, calc(${cqw(one.x)} - 50% + clamp(${wide / 2}px - ${cqw(before)}, 0px, ${cqw(after)} - ${wide / 2}px)), calc(100cqw - 100%)) 0`,
              [side === "above" ? "bottom" : "top"]:
                `calc(${pc(side === "above" ? up(one.share!) : 1 - up(one.share!))} + ${OUT}px)`,
            }}
          >
            {masked ? <MaskedValue unit={masked} /> : write(one.share!)}
          </span>
        ))}
      </div>
    </div>
  );
});
