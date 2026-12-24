"use client";

import { type ReactNode, useMemo, useRef } from "react";

import {
  forcedBetween,
  forcedBox,
  forcedFill,
  forcedPicked,
  forcedRule,
  forcedStroke,
} from "@/internal/chart/forced-colors";
import { lane, laneAt } from "@/internal/chart/lane";
import { type Shape, useMorph } from "@/internal/chart/morph";
import { areaPath, linePath, type MaybePoint, SIZE } from "@/internal/chart/path";
import {
  type Direction,
  type Stretch,
  type UsualBetter,
  type UsualColors,
  type UsualPaint,
  usualPaint,
  usualShape,
} from "@/internal/chart/usual";
import { dotted, usualInk } from "@/internal/chart/usual-marks";
import { betweenPath, nextValues, partsAt, type Way } from "@/internal/chart/way";
import { cn } from "@/lib/cn";

import { PointerDot } from "./pointer-dot";
import { nextAt } from "./way-text";

const stroke = {
  fill: "none",
  strokeWidth: 2,
  strokeLinejoin: "round",
  strokeLinecap: "round",
  vectorEffect: "non-scaling-stroke",
} as const;

/** Not measured, or not yet: the dots of a run still being counted. */
const dots = { ...stroke, strokeDasharray: dotted(stroke.strokeWidth) } as const;

/** The names of the shapes `useMorph` moves; a series' key is a field of a row and has no such one. */
const names = {
  ahead: " way ahead",
  next: " way next",
  low: " way low",
  ground: " way ground",
  level: " way level",
  rise: " way rise",
  under: " way under",
  left: " way left",
  piece: " way piece",
};

/** A way as it stands in the plot. */
export type DrawnWay = {
  way: Way;
  /** What moves when the figures or the axis change. */
  shapes: readonly Shape[];
  ahead: string;
  ground: string;
  next: string;
  /** The row from which on the way with the picked step is a line of its own; null where it is none. */
  parts: number | null;
  /** The pieces of the measured line on a level it will leave, by their `data-shape`. */
  rise: ReadonlyMap<string, string>;
  /** What is left of a rise on the days ahead, down to the estimate it closes on: its pieces alike. */
  left: ReadonlyMap<string, string>;
  leaves: readonly { index: number; direction: Direction }[];
  /** The stretches the line leaves its colour for, as shares of the width, and which way each goes. */
  stretches: readonly { index: number; from: number; to: number; direction: Direction }[];
};

/** Puts a way into the plot: where each of its marks stands, and the shapes that move it. */
export function drawWay({
  way,
  xs,
  up,
  height,
  line,
  parted,
}: {
  way: Way;
  xs: readonly number[];
  /** A value's share of the plot's height, from its foot. */
  up: (value: number) => number;
  height: number;
  /** The measured line as it is drawn, and which row each of its points stands for. */
  line: { shape: Shape; rowOf: readonly number[] };
  /** Where the way with the step picked before parted: with none it goes back to the first from there. */
  parted: number | null;
}): DrawnWay {
  const { rows, today, now, sets, passes } = way;
  const { base, curve } = line.shape;
  const point = (x: number, value: number | null): MaybePoint =>
    value === null ? null : { x, y: 1 - up(value) };
  const known = way.end !== null;
  const days = known ? rows.slice(today, way.last + 1).map((_, after) => today + after) : [];
  const along = (pick: (index: number) => number | null, reach = 1) =>
    days.map((index) =>
      point(xs[today]! + (xs[index]! - xs[today]!) * reach, index === today ? sets : pick(index)),
    );
  const next = nextValues(way, xs);
  // The last dot stands inside the ground, not half over its edge.
  const ahead = along((index) => rows[index]!.ahead, 0.997);
  const parts = partsAt(way, next, (value) => up(value) * height);
  // Without a step it lies on the first line, unseen, and leaves it as one is picked.
  const forked = along(
    // Where it parts it is on the first line, whether or not the caller says so.
    (index) => next[index] ?? (way.lift === null || index === parts ? rows[index]!.ahead : null),
    0.997,
  ).map((point, after) => (today + after < (parts ?? parted ?? 0) ? null : point));
  const high = along((index) => rows[index]!.high);
  const low = along((index) => rows[index]!.low);

  // The measured line against the level it will go back to, by the line's own points.
  const { rowOf } = line;
  const placeOf = (row: number, step: 1 | -1) => {
    for (let at = row; at >= 0 && at < rows.length; at += step) {
      const place = rowOf.indexOf(at);
      if (place !== -1) return place;
    }
    return -1;
  };
  const runs = way.passing.flatMap((run) => {
    const [from, to] = [placeOf(run.from, 1), placeOf(run.to, -1)];
    return from === -1 || to < from ? [] : [{ from, to }];
  });
  const levels = rowOf.map((row) => point(xs[row]!, rows[row]!.without));
  // Cut anew on every frame while it moves, so only from the days round a known level: three more on
  // each side give the curve there its slopes.
  const first = Math.max(0, levels.findIndex((level) => level !== null) - 3);
  const near = rowOf.slice(first, levels.findLastIndex((level) => level !== null) + 4);
  const against = (
    at: readonly number[],
    runs: readonly Stretch[],
    points: readonly MaybePoint[],
    usual: readonly MaybePoint[],
  ) =>
    usualShape(
      at.map((x, place) => ({ x, y: points[place]?.y ?? null, usual: usual[place]?.y ?? null })),
      runs,
      curve,
    );
  const shapeOf = (points: readonly MaybePoint[], usual: readonly MaybePoint[]) =>
    against(
      near.map((row) => xs[row]!),
      runs.map(({ from, to }) => ({ from: from - first, to: to - first })),
      points.slice(first),
      usual.slice(first),
    );
  // What is left of the rise, from today's figure to the day it closes on the estimate.
  const closing = passes === null ? [] : days.slice(0, passes - today + 4);
  const under = closing.map((index) =>
    point(xs[index]!, index === today ? sets : rows[index]!.ahead),
  );
  const left = closing.map((index) => {
    const { ahead, risen } = rows[index]!;
    // After the last day the rows say something of it, it is gone.
    return point(xs[index]!, index === today ? now : index > passes! ? ahead : risen);
  });
  const leftOf = (points: readonly MaybePoint[], level: readonly MaybePoint[]) =>
    against(
      closing.map((index) => xs[index]!),
      [{ from: 0, to: passes! - today }],
      points,
      level,
    );
  const piecesOf = ({ base: level, stretches }: ReturnType<typeof shapeOf>) =>
    new Map([
      ["level", level],
      ...stretches.flatMap(({ index, area, line }): [string, string][] => [
        [`area-${index}`, area],
        [`line-${index}`, line],
      ]),
    ]);
  const ground = (top: readonly MaybePoint[], foot: readonly MaybePoint[]) =>
    new Map([["ground", betweenPath(top, foot, curve)]]);
  const risen = runs.length > 0 ? shapeOf(line.shape.points, levels) : undefined;
  const closes = closing.length > 0 ? leftOf(left, under) : undefined;
  const end = line.shape.points.length - 1;

  return {
    way,
    shapes: [
      ...(known
        ? [
            { key: names.ahead, points: ahead, base, curve },
            { key: names.next, points: forked, base, curve },
            { key: names.low, points: low, base, curve },
            {
              ...{ key: names.ground, points: high, base, curve },
              pieces: { beside: names.low, draw: ground },
            },
          ]
        : []),
      ...(risen
        ? [
            { key: names.level, points: levels, base, curve },
            {
              ...{ key: names.rise, points: line.shape.points, base, curve },
              pieces: {
                beside: names.level,
                draw: (points: readonly MaybePoint[], usual: readonly MaybePoint[]) =>
                  piecesOf(shapeOf(points, usual)),
              },
            },
          ]
        : []),
      ...(closes
        ? [
            { key: names.under, points: under, base, curve },
            {
              ...{ key: names.left, points: left, base, curve },
              pieces: {
                beside: names.under,
                draw: (points: readonly MaybePoint[], level: readonly MaybePoint[]) =>
                  piecesOf(leftOf(points, level)),
              },
            },
          ]
        : []),
    ],
    ahead: linePath(ahead, curve),
    next: linePath(forked, curve),
    ground: betweenPath(high, low, curve),
    parts,
    rise: risen ? piecesOf(risen) : new Map(),
    left: closes ? piecesOf(closes) : new Map(),
    leaves: closes?.stretches ?? [],
    stretches: (risen?.stretches ?? []).map(({ index, start, end: stop, direction }) => ({
      index,
      direction,
      // The line's round ends belong to the piece they are on.
      from: runs[index]!.from === 0 ? -1 : start,
      to: runs[index]!.to === end ? 2 : stop,
    })),
  };
}

/** Which part of a line is drawn, and whether it is still being counted. */
export type LineCut = { strokeDasharray?: string; clipPath?: string };

type Tones = { colors: UsualColors | undefined; better: UsualBetter | undefined };

const at = (name: keyof typeof names, shape: string) => ({
  "data-series": names[name],
  "data-shape": shape,
});

/**
 * What lies under the measured line: the ground of what is possible, the two ways ahead, and the
 * level without a rise with what the rise lays on it. It goes into the plot's `<svg>`.
 */
export function WayGround({ drawn, colors, better }: Tones & { drawn: DrawnWay }): ReactNode {
  const { ahead, next, ground, parts, rise, stretches, left, leaves } = drawn;
  return (
    <g>
      {ahead !== "" && (
        <>
          <path
            {...at("ground", "ground")}
            d={ground}
            className={cn("fill-chance", forcedBetween.quiet)}
          />
          {leaves.map(({ index, direction }) => (
            <g key={index}>
              <path
                {...at("left", `area-${index}`)}
                d={left.get(`area-${index}`)}
                className={forcedBetween.text}
                // Thinner than what is measured, and as opaque: no ground of chance shows through.
                style={{
                  fill: `color-mix(in oklab, ${usualPaint(direction, better, colors).fill} 45%, var(--surface-below))`,
                }}
              />
              {/* Dotted, as all of it is from today on. */}
              <path
                {...at("left", `line-${index}`)}
                {...dots}
                d={left.get(`line-${index}`)}
                strokeDashoffset={-3}
                className={forcedStroke.text}
                style={{ stroke: usualPaint(direction, better, colors).ink }}
              />
            </g>
          ))}
          <path
            {...at("next", "line")}
            {...dots}
            d={next}
            data-shown={parts === null ? undefined : ""}
            className={cn(
              "stroke-accent opacity-0 transition-opacity spring-settle data-shown:opacity-100",
              forcedPicked.stroke,
            )}
          />
          {/* The first dot that is seen is a whole one: today's disc covers the 7px before it. */}
          <path
            {...at("ahead", "line")}
            {...dots}
            d={ahead}
            strokeDashoffset={-3}
            className={cn("stroke-fg", forcedStroke.text)}
          />
        </>
      )}
      {stretches.map(({ index, direction }) => (
        <path
          key={index}
          {...at("rise", `area-${index}`)}
          d={rise.get(`area-${index}`)}
          className={forcedBetween.text}
          style={{ fill: usualPaint(direction, better, colors).fill }}
        />
      ))}
      {stretches.length > 0 && (
        <path
          {...at("rise", "level")}
          {...stroke}
          // Flush with what lies on it: a round end would stand out past today.
          strokeLinecap="butt"
          d={rise.get("level")}
          className={cn(usualInk, forcedStroke.quiet)}
        />
      )}
    </g>
  );
}

/** The measured line where it stands on another level: in its place there, cut and dashed as it is. */
export function WayRise({
  drawn,
  colors,
  better,
  cut,
}: Tones & { drawn: DrawnWay; cut: LineCut }): ReactNode {
  return drawn.stretches.map(({ index, direction }) => (
    <path
      key={index}
      {...at("rise", `line-${index}`)}
      {...stroke}
      d={drawn.rise.get(`line-${index}`)}
      {...cut}
      className={forcedStroke.text}
      style={{ stroke: usualPaint(direction, better, colors).ink }}
    />
  ));
}

/** Where the measured line keeps its own colour: everywhere but on those stretches. */
export function WayClip({ id, drawn }: { id: string; drawn: DrawnWay }): ReactNode {
  const ends = [-1, ...drawn.stretches.map(({ to }) => to)];
  return (
    <clipPath id={id}>
      {ends.map((from, index) => {
        const to = drawn.stretches[index]?.from ?? 2;
        return to <= from ? null : (
          <rect
            key={index}
            x={from * SIZE}
            y={-SIZE}
            width={(to - from) * SIZE}
            height={3 * SIZE}
          />
        );
      })}
    </clipPath>
  );
}

const moving = "transition-[translate] spring-settle motion-reduce:transition-none";

/**
 * A dot of the plot, as large as the pointer's: what was measured last, or, `open`, the day on the
 * target. Dots end before it with room round it, `on` the ground they lie on; a line runs up to it.
 */
function WayDot({
  x,
  up,
  open = false,
  on,
}: {
  x: number;
  up: number;
  open?: boolean;
  on?: "chance" | "surface";
}) {
  return (
    <div aria-hidden className={lane} style={laneAt(x)}>
      <div className={cn(lane, moving)} style={laneAt(undefined, up)}>
        <span
          data-slot={open ? "time-series-chart-reached" : "time-series-chart-today"}
          className={cn(
            "absolute right-0 bottom-0 size-2.5 translate-x-1/2 translate-y-1/2 rounded-full",
            open
              ? "border-2 border-fg bg-(--surface-below) forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]!"
              : cn("bg-fg ring-2 ring-(--surface-below)", forcedBox.text),
            on === "chance" && "ring-4 ring-chance",
            on === "surface" && "ring-4 ring-(--surface-below)",
          )}
        />
      </div>
    </div>
  );
}

/** Today on its line, and the day it reaches the target, on whatever ground that stands. */
export function WayDots({
  way,
  xs,
  up,
}: {
  way: Way;
  xs: readonly number[];
  up: (value: number) => number;
}) {
  const { today, now, reached, target, range } = way;
  const ground = range === null ? "surface" : "chance";
  return (
    <>
      {reached !== null && target !== null && (
        <WayDot x={xs[reached]!} up={up(target)} open on={reached <= today ? undefined : ground} />
      )}
      <WayDot x={xs[today]!} up={up(now)} />
    </>
  );
}

/** What the pointer reads of the days ahead: the estimate, and with a step what that comes to. */
export function WayPointer({
  drawn,
  index,
  x,
  up,
}: {
  drawn: DrawnWay;
  /** The row being read, and where it stands. */
  index: number;
  x: number;
  up: (value: number) => number;
}) {
  const { way, parts } = drawn;
  const upOf = (value: number | null) => (value === null ? null : up(value));
  return (
    <>
      <PointerDot
        x={x}
        up={upOf(index > way.today ? way.rows[index]!.ahead : null)}
        color="var(--lf-text)"
        forced="text"
        inked={parts !== null}
      />
      <PointerDot
        x={x}
        up={upOf(parts === null ? null : nextAt(way, index))}
        color="var(--lf-accent)"
        forced="text"
      />
    </>
  );
}

const clipped = "transition-[clip-path] spring-settle motion-reduce:transition-none";

/** The line from today's words down to what was measured last: `over` px above the plot. */
export function TodayLine({ x, up, over }: { x: number; up: number; over: number }) {
  return (
    <div aria-hidden className={lane} style={laneAt(x)}>
      <span
        className={cn(
          "absolute right-0 bottom-0 w-px translate-x-1/2 bg-line",
          forcedRule,
          clipped,
        )}
        style={{ top: -over, clipPath: `inset(0 0 calc(${up} * var(--chart-height)) 0)` }}
      />
    </div>
  );
}

/** Shorter than this, in px, a dimension line looks like a letter. */
const SHORT = 32;
/** A step's piece never gets thinner than can be seen, however little it stands for. */
const THIN = 3;

/**
 * The open distance as a dimension line: a tick at the target, a tick where the figure goes, and what
 * the picked step takes of it, as high as its amount, on the end it takes it from. A short distance
 * without a step is a plain bar. The line is cut out of a box as high as the plot, so nothing is laid
 * out while it moves; the step's piece moves with the step's line, by the same hand (`useMorph`).
 */
export function WayMeasure({
  target,
  end,
  lift,
  up,
  height,
  color,
}: {
  target: number;
  end: number;
  lift: number | null;
  up: (value: number) => number;
  height: number;
  /** Its colour, where the target is safely met. */
  color: string | undefined;
}) {
  const y = (value: number) => (1 - up(value)) * height;
  // On whole pixels, or the ticks are blurred.
  const [from, to] = [Math.round(y(target)), Math.round(y(end))];
  // With a step on it the rest stays thin, so that the two are told apart.
  const short = lift === null && Math.abs(to - from) < SHORT;
  const next = lift === null ? to : y(end + lift);
  // Told by the step and not by where it ends: rounding may put that on the other side of the tick.
  const way = lift === null ? 0 : Math.sign(y(end + lift) - y(end));
  // Off the tick it stands on: the tick is the level, and the piece begins there.
  const foot = (to + way) / height;
  const head = (to + way * Math.max(THIN, Math.abs(next - to))) / height;
  const [points, shapes] = useMemo(() => {
    const points = [
      { x: 0, y: head },
      { x: 1, y: head },
    ];
    return [points, [{ key: names.piece, points, base: foot, curve: "linear" } as const]];
  }, [head, foot]);
  const svg = useRef<SVGSVGElement>(null);
  useMorph(svg, shapes);
  const ink = { backgroundColor: color ?? "var(--lf-text)" };
  const [side, round] = short ? [3, 2] : [5, 0];
  return (
    <span
      aria-hidden
      data-slot="time-series-chart-distance"
      data-short={short || undefined}
      className="absolute inset-0"
    >
      <span
        className={cn("absolute inset-0", forcedBox.text, clipped)}
        style={{
          ...ink,
          clipPath: `inset(${px(Math.min(from, to))} ${side}px ${px(height - Math.max(from, to))} ${side}px round ${round}px)`,
        }}
      />
      <svg
        ref={svg}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        preserveAspectRatio="none"
        className="absolute inset-y-0 left-0.5 h-full w-2 overflow-visible"
      >
        <path
          {...at("piece", "area")}
          d={areaPath(points, foot, "linear")}
          className={cn("fill-accent", forcedPicked.fill)}
        />
      </svg>
      {/* Over the piece, so that one that goes past the target still shows where that is. */}
      {[from, to].map((place, index) => (
        <span
          key={index}
          className={cn(lane, moving)}
          style={laneAt(undefined, 1 - place / height)}
        >
          <span
            className={cn(
              "absolute inset-x-0 bottom-0 h-0.5 translate-y-1/2 transition-opacity spring-settle",
              short && "opacity-0",
              forcedBox.text,
            )}
            style={ink}
          />
        </span>
      ))}
    </span>
  );
}

const px = (value: number) => `${Math.round(value * 100) / 100}px`;

/** Of the picked step: its piece on the measure (`next`), its way (`path`), or both (`fork`). */
type StepMark = "next" | "path" | "fork";
export type WayMark = "ahead" | "range" | StepMark | "target" | "rise" | "reached";

/** A piece of a mark as it is drawn in the plot, before the words that name it. */
export function WaySwatch({
  mark,
  paint,
  className,
}: {
  mark: WayMark;
  /** The colours of a rise. */
  paint?: UsualPaint;
  className?: string;
}) {
  return (
    <svg aria-hidden width={16} height={8} className={cn("shrink-0 overflow-visible", className)}>
      {mark === "next" && (
        <rect
          x={3}
          y={-1}
          width={10}
          height={10}
          rx={2}
          className={cn("fill-accent", forcedPicked.fill)}
        />
      )}
      {mark === "path" && (
        <path d="M1.5 4H15" {...dots} className={cn("stroke-accent", forcedPicked.stroke)} />
      )}
      {mark === "fork" && (
        <>
          <path d="M1.5 4H9" {...dots} className={cn("stroke-accent", forcedPicked.stroke)} />
          <rect
            x={12}
            y={-1}
            width={4}
            height={10}
            rx={1.5}
            className={cn("fill-accent", forcedPicked.fill)}
          />
        </>
      )}
      {mark === "range" && (
        <rect
          y={-1}
          width={16}
          height={10}
          rx={3}
          className={cn("fill-chance", forcedBetween.quiet)}
        />
      )}
      {/* The rise and the level it stands on, as they lie in the plot: one key names both. */}
      {mark === "rise" && (
        <>
          <rect
            y={-1}
            width={16}
            height={10}
            className={forcedBetween.text}
            style={{ fill: paint?.fill }}
          />
          <path
            d="M1 -1H15"
            {...stroke}
            className={forcedStroke.text}
            style={{ stroke: paint?.ink }}
          />
          <path d="M1 9H15" {...stroke} className={cn(usualInk, forcedStroke.quiet)} />
        </>
      )}
      {mark === "ahead" && (
        <path d="M1.5 4H15" {...dots} className={cn("stroke-fg", forcedStroke.text)} />
      )}
      {mark === "reached" && (
        <circle cx={8} cy={4} r={4} {...stroke} className={cn("stroke-fg", forcedStroke.text)} />
      )}
      {mark === "target" && (
        <rect y={3.5} width={16} height={1} className={cn("fill-fg-muted/60", forcedFill.text)} />
      )}
    </svg>
  );
}
