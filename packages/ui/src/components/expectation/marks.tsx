import { type ReactNode, useId, useMemo } from "react";

import { forcedBetween, forcedFill, forcedStroke } from "@/internal/chart/forced-colors";
import { type Point, SIZE } from "@/internal/chart/path";
import { pct } from "@/internal/chart/row-axis";
import type { UsualPaint } from "@/internal/chart/usual";
import { dotted } from "@/internal/chart/usual-marks";
import { cn } from "@/lib/cn";

import { lineOf, type Moment, type Plot, toldArea } from "./plot";
import type { Reading, Standing } from "./reading";

// What an expectation is drawn with, large and in a row: over each other in one box, each layer as
// large as the plot, in shares of it.

const view = { viewBox: `0 0 ${SIZE} ${SIZE}`, preserveAspectRatio: "none" } as const;
const layer = "absolute inset-0 size-full overflow-visible";
const stroke = {
  fill: "none",
  strokeLinejoin: "round",
  strokeLinecap: "round",
  vectorEffect: "non-scaling-stroke",
} as const;

export type Paint = (standing: Standing | null) => UsualPaint | null;

/**
 * What stands still: the ground of chance, and the line of as before. A ground that is known only at
 * the least has no edge: it runs out in steps, the widest and faintest first. Forced colours have one
 * grey for it, and there it ends where it is known to.
 */
export const GroundLayer = ({ plot }: { plot: Plot }) => (
  <svg {...view} aria-hidden className={layer}>
    {plot.fade.map((step, index) => (
      <path key={index} d={step} className="fill-chance opacity-25 forced-colors:hidden" />
    ))}
    <path d={plot.ground} className={cn("fill-chance", forcedBetween.quiet)} />
    <path
      {...stroke}
      d={`M0,${plot.y(0) * SIZE}H${SIZE}`}
      strokeWidth={1}
      strokeLinecap="butt"
      className={cn("stroke-line", forcedStroke.quiet)}
    />
  </svg>
);

/** What runs along the days: the expected change, what was measured, and where that leads. */
export function LineLayer({
  reading,
  plot,
  paint,
  isSmall = false,
}: {
  reading: Reading;
  plot: Plot;
  paint: Paint;
  /** In a row: thinner, and without what lies between a line and chance. */
  isSmall?: boolean;
}) {
  const id = useId();
  const width = isSmall ? 1.5 : 2;
  const { now, size, since } = reading;
  // Kept while a day is read, which draws the rest anew.
  const line = useMemo(() => lineOf(reading, plot), [reading, plot]);
  const area = useMemo(() => (isSmall ? "" : toldArea(reading, plot)), [isSmall, reading, plot]);
  const told = since === null ? null : plot.x(since) * SIZE;
  const tone = now && paint(now.standing);
  const today = now && plot.at(now.n, now.change);
  const [plain, coloured] = [`url(#${id}-plain)`, `url(#${id}-told)`];
  return (
    <svg {...view} aria-hidden className={layer}>
      {told !== null && (
        // One line, parted at the ring: two that meet there would show under each other.
        <defs>
          <clipPath id={`${id}-plain`}>
            <rect x={-SIZE} y={-SIZE} width={SIZE + told} height={3 * SIZE} />
          </clipPath>
          <clipPath id={`${id}-told`}>
            <rect x={told} y={-SIZE} width={2 * SIZE} height={3 * SIZE} />
          </clipPath>
        </defs>
      )}
      {area && (
        <path
          d={area}
          clipPath={coloured}
          // A hair of its own colour around it, or the page shines through where it meets chance.
          strokeWidth={0.5}
          vectorEffect="non-scaling-stroke"
          className={cn(forcedBetween.text, "forced-colors:stroke-none!")}
          style={{ fill: tone?.fill, stroke: tone?.fill }}
        />
      )}
      <path
        {...stroke}
        d={`M0,${plot.y(0) * SIZE}L${SIZE},${plot.y(size) * SIZE}`}
        strokeWidth={isSmall ? 1 : 1.5}
        // Small it runs close to what was measured, and on Indigo the two would read as one double line.
        className={cn(isSmall ? "stroke-line" : "stroke-fg-muted", forcedStroke.quiet)}
      />
      {today && plot.leads && !isSmall && (
        <path
          {...stroke}
          // From the end back, so that its last dot is a whole one.
          d={`M${SIZE},${plot.y(now.change) * SIZE}L${today.x * SIZE},${today.y * SIZE}`}
          strokeWidth={2}
          strokeDasharray={dotted(2)}
          className={cn("stroke-fg", forcedStroke.text)}
          style={{ stroke: tone?.ink }}
        />
      )}
      {now && (
        <path
          {...stroke}
          d={line}
          clipPath={told === null ? undefined : plain}
          strokeWidth={width}
          className={cn("stroke-fg", forcedStroke.text)}
        />
      )}
      {told !== null && (
        <path
          {...stroke}
          d={line}
          clipPath={coloured}
          strokeWidth={width}
          className={forcedStroke.text}
          style={{ stroke: tone?.ink }}
        />
      )}
    </svg>
  );
}

/** A box of one px whose middle is a place of the plot, for what keeps its size there. */
const placeAt = ({ x, y }: Point) => ({
  left: `calc(${pct(x)} - 0.5px)`,
  top: `calc(${pct(y)} - 0.5px)`,
});

const Spot = ({ at, children }: { at: Point; children: ReactNode }) => (
  <svg
    aria-hidden
    width={1}
    height={1}
    className="pointer-events-none absolute overflow-visible"
    style={placeAt(at)}
  >
    {children}
  </svg>
);

/** The marked day: an open ring, and large a pin from it up to its date. */
export const MomentMark = ({
  moment: { at, standing },
  paint,
  pin,
  pinClassName,
  ringClassName,
}: {
  moment: Moment;
  paint: Paint;
  /** How far up the pin reaches, in px; none in a row. */
  pin?: number;
  pinClassName?: string;
  ringClassName?: string;
}) => (
  <Spot at={at}>
    {pin !== undefined && (
      <path
        d={`M0.5,${0.5 - pin}V0.5`}
        strokeWidth={1}
        className={cn("stroke-line", forcedStroke.quiet, pinClassName)}
      />
    )}
    <circle
      cx={0.5}
      cy={0.5}
      r={pin === undefined ? 3.5 : 4.25}
      strokeWidth={pin === undefined ? 1 : 1.5}
      className={cn(
        "fill-(--surface-below) stroke-fg forced-colors:fill-[Canvas]",
        forcedStroke.text,
        ringClassName,
      )}
      style={{ stroke: paint(standing)?.ink }}
    />
  </Spot>
);

/** Where it stands today: the only filled disc there is. */
export const NowMark = ({
  at,
  standing,
  paint,
  isSmall = false,
}: {
  at: Point;
  standing: Standing | null;
  paint: Paint;
  isSmall?: boolean;
}) => (
  <Spot at={at}>
    <circle
      cx={0.5}
      cy={0.5}
      r={isSmall ? 3 : 5}
      strokeWidth={isSmall ? 0 : 4}
      // The ring of the ground lies outside of the disc.
      className={cn(
        "fill-fg stroke-(--surface-below) [paint-order:stroke]",
        "forced-colors:stroke-[Canvas]",
        forcedFill.text,
      )}
      style={{ fill: paint(standing)?.ink }}
    />
  </Spot>
);

/** Where days are left out. */
export const CutMark = ({ x }: { x: number }) => (
  <span
    aria-hidden
    data-slot="expectation-cut"
    className="absolute inset-y-0 w-1 -translate-x-1/2 bg-(--surface-below)"
    style={{ left: pct(x) }}
  />
);
