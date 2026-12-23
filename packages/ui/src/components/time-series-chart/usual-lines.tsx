import { memo, useMemo } from "react";

import { forcedBetween, forcedKeyLine, forcedStroke } from "@/internal/chart/forced-colors";
import type { Curve, MaybePoint } from "@/internal/chart/path";
import { cutsOf } from "@/internal/chart/spike-axis";
import {
  type Stretch,
  type UsualBetter,
  type UsualColors,
  usualPaint,
  usualShape,
} from "@/internal/chart/usual";
import { dotted, usualInk } from "@/internal/chart/usual-marks";
import { cn } from "@/lib/cn";

const STROKE = 1.75;

const line = {
  fill: "none",
  strokeWidth: STROKE,
  strokeLinejoin: "round",
  strokeLinecap: "round",
  vectorEffect: "non-scaling-stroke",
} as const;

/** Still being counted. */
// The gap comes first, or the first dot is a bulge at the end of the line.
const open = { strokeDasharray: dotted(STROKE), strokeDashoffset: STROKE / 2 };

/** The ground of what chance allows, which exists as a colour inside utilities only. */
const chance = "color-mix(in oklab, var(--lf-text) var(--lf-chance), var(--surface-below))";

/** A line held against its usual level, as the chart's points give it. */
type UsualLine = {
  xs: readonly number[];
  /** The runs of its points that are beyond chance. */
  runs: readonly Stretch[];
  curve: Curve;
  /** The first point still being counted. */
  counting: number;
};

/**
 * The pieces such a line is drawn in, by the `data-shape` of their paths. From points as they stand
 * at one moment, so a line that goes to other values stays cut where it crosses its level.
 */
export const usualPieces =
  ({ xs, runs, curve, counting }: UsualLine) =>
  (points: readonly MaybePoint[], levels: readonly MaybePoint[]): ReadonlyMap<string, string> => {
    const shape = usualShape(
      xs.map((x, index) => ({
        x,
        y: points[index]?.y ?? null,
        usual: levels[index]?.y ?? null,
      })),
      runs,
      curve,
      counting,
    );
    return new Map([
      ["ground", shape.ground],
      ["base", shape.base],
      ["quiet", shape.quiet],
      ["quiet-open", shape.quietOpen],
      ...shape.stretches.flatMap(({ index, area, line: solid, open }): [string, string][] => [
        [`area-${index}`, area],
        [`line-${index}`, solid],
        [`open-${index}`, open],
      ]),
    ]);
  };

type Pieces = ReturnType<typeof usualPieces>;

/**
 * A line against its usual level: grey where it is as usual or chance explains it, in colour where
 * it is not, with the level under it only there. The same grey says „as usual“ throughout; a line
 * nobody knows the usual of is in the text colour, since it says no such thing.
 *
 * While one stretch is read the others step back towards the grey, and stay what they are.
 */
export const UsualLines = memo(function UsualLines({
  name,
  points,
  levels,
  draw,
  runs,
  known,
  lit,
  colors,
  better,
}: {
  /** The series, for the motion that writes these paths (`useMorph`). */
  name: string;
  points: readonly MaybePoint[];
  levels: readonly MaybePoint[];
  draw: Pieces;
  runs: readonly Stretch[];
  /** Somebody knows what is usual for at least one of its points. */
  known: boolean;
  /** The points of the stretch being read. */
  lit: readonly [from: number, to: number] | undefined;
  colors: UsualColors | undefined;
  better: UsualBetter | undefined;
}) {
  const pieces = useMemo(() => draw(points, levels), [draw, points, levels]);
  const at = (shape: string) => ({
    "data-series": name,
    "data-shape": shape,
    d: pieces.get(shape) ?? "",
  });
  const quiet = cn(known ? usualInk : "stroke-fg", forcedStroke[known ? "quiet" : "text"]);
  const drawn = runs.map(({ from, to, direction = "more" }, index) => {
    const { ink, fill } = usualPaint(direction, better, colors);
    const back = lit !== undefined && (to < lit[0] || from > lit[1]);
    return {
      index,
      ink: back ? `color-mix(in oklab, ${ink} 45%, var(--lf-line))` : ink,
      fill: back ? `color-mix(in oklab, ${fill} 30%, ${chance})` : fill,
    };
  });
  return (
    <g className="transition-opacity spring-settle in-data-live:starting:opacity-0">
      <path {...at("ground")} className={cn("fill-chance", forcedBetween.quiet)} />
      {drawn.map(({ index, fill }) => (
        <path
          key={index}
          {...at(`area-${index}`)}
          className={cn("transition-[fill] spring-settle", forcedBetween.text)}
          style={{ fill }}
        />
      ))}
      <path {...at("base")} {...line} className={cn(usualInk, forcedStroke.quiet)} />
      <path {...at("quiet")} {...line} className={quiet} />
      <path {...at("quiet-open")} {...line} {...open} className={quiet} />
      {drawn.map(({ index, ink }) =>
        [`line-${index}`, `open-${index}`].map((shape, counted) => (
          <path
            key={shape}
            {...at(shape)}
            {...line}
            {...(counted === 1 ? open : {})}
            className={cn("transition-[stroke] spring-settle", forcedStroke.text)}
            style={{ stroke: ink }}
          />
        )),
      )}
    </g>
  );
});

/** A line that rises or falls less than this, in heights of the plot per width, looks flat there. */
const FLAT = 9;

/** How far the strokes of a cut are turned from lying almost flat, so that they cross their line. */
const turnOf = (slope: number) => {
  const turn = Math.abs(slope) < FLAT ? "rotate(-26deg)" : undefined;
  return slope > 0 ? `scaleX(-1) ${turn ?? ""}` : turn;
};

/**
 * The line is cut where its axis gives way for a spike (`at`, a share of the height): two short
 * strokes, and nothing between them. Placed in the plot, as a drawing of its own that no width
 * stretches.
 */
export function UsualCuts({
  points,
  at,
  curve,
}: {
  points: readonly MaybePoint[];
  at: number;
  curve: Curve;
}) {
  return cutsOf(points, at, curve).map(({ x, slope }, index) => (
    <svg
      key={index}
      aria-hidden
      data-slot="time-series-chart-cut"
      width={13}
      height={11}
      className="absolute -translate-x-1/2 translate-y-1/2"
      style={{ left: `${x * 100}%`, bottom: `${at * 100}%`, transform: turnOf(slope) }}
    >
      <path
        d="M0.5 5.5L12.5 1.5V5.5L0.5 9.5Z"
        className="forced-colors:fill-[Canvas]!"
        style={{ fill: "var(--surface-below)" }}
      />
      <path
        d="M1.5 5.2L11.5 1.8M1.5 9.2L11.5 5.8"
        fill="none"
        strokeLinecap="round"
        strokeWidth={1.25}
        className={cn(usualInk, forcedStroke.quiet)}
      />
    </svg>
  ));
}

/** The one mark that needs a word: the grey level, and since when anybody knows it. */
export function UsualKey({ text, className }: { text: string | undefined; className?: string }) {
  if (text === undefined) return null;
  return (
    <span
      data-slot="time-series-chart-usual-key"
      className={cn(
        "inline-flex items-center gap-2 text-xs/5 whitespace-nowrap text-fg-muted",
        className,
      )}
    >
      <span className={cn("h-0.5 w-3 rounded-full bg-line", forcedKeyLine.quiet)} />
      {text}
    </span>
  );
}
