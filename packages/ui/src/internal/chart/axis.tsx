"use client";

import { useEffect, useState } from "react";

import { RollingFigure } from "@/components/rolling-number/rolling-number";
import { cn } from "@/lib/cn";

import { forcedRule } from "./forced-colors";
import { axisOptions, chartFormat, type ChartFormatFunction } from "./format";
import { lane, laneAt } from "./lane";
import { type Bend, placeOn, type SpikeAxis } from "./spike-axis";

/** A line of a value axis: its place in the order, its value, and its share up the plot. */
export type AxisTick = {
  key: number;
  value: number;
  at: number;
  leaving: boolean;
  /** It stands at a value of its own, the top of a spike, and at no step of the axis. */
  own: boolean;
};

type Kept = {
  ticks: readonly number[];
  domain: [number, number];
  bend: Bend | undefined;
  leaving: AxisTick[];
};

/**
 * A line's key: its place in the order, counted on another side of zero where the axis runs
 * downwards, so the lines of an axis that is turned over are not taken for the ones before.
 */
const keyOf = (index: number, [start, end]: [number, number]) => (start > end ? -1 - index : index);

/** Where an axis with these ends gives way, its last line stands at the spike's own value. */
export const ownLine = ({ domain, bend }: Pick<SpikeAxis, "domain" | "bend">): number | undefined =>
  bend && domain[1];

/**
 * The lines of a value axis, each kept by its place in the order rather than by its value: when
 * the range changes, the second line stays the second line, glides to its new height and its
 * number rolls to the new one (Justin, 2026-11-21). A line the new range has no place for fades
 * where it stood; one it adds fades in where it belongs. So do all of them where the axis is
 * turned over, as they would cross on their way. `bend` is where an axis gives way for a spike.
 */
export function useAxisTicks(
  ticks: readonly number[],
  domain: [number, number],
  bend?: Bend,
): AxisTick[] {
  const [kept, setKept] = useState<Kept>({ ticks, domain, bend, leaving: [] });
  // Compared while rendering, as React asks for state that follows a prop.
  if (
    !same(kept.ticks, ticks) ||
    !same(kept.domain, domain) ||
    kept.bend?.value !== bend?.value ||
    kept.bend?.at !== bend?.at
  ) {
    const standing = new Set(ticks.map((_, index) => keyOf(index, domain)));
    const gone = kept.ticks
      .map((value, index) => ({
        key: keyOf(index, kept.domain),
        value,
        at: placeOn(kept, value),
        leaving: true,
        own: value === ownLine(kept),
      }))
      .filter((tick) => !standing.has(tick.key));
    setKept({
      ticks,
      domain,
      bend,
      // Still on their way out, unless the new range has a place for them again.
      leaving: [
        ...kept.leaving.filter(
          (tick) => !standing.has(tick.key) && !gone.some((line) => line.key === tick.key),
        ),
        ...gone,
      ],
    });
  }

  // A line that leaves is dropped once it has faded.
  useEffect(() => {
    if (kept.leaving.length === 0) return;
    const timer = window.setTimeout(() => setKept((now) => ({ ...now, leaving: [] })), 450);
    return () => window.clearTimeout(timer);
  }, [kept.leaving]);

  return [
    ...ticks.map((value, index) => ({
      key: keyOf(index, domain),
      value,
      at: placeOn({ domain, bend }, value),
      leaving: false,
      own: value === ownLine({ domain, bend }),
    })),
    ...kept.leaving,
  ];
}

/** The glyphs of a masked axis number: fewer than a figure's six, in the axis' narrow column. */
export const AXIS_GLYPHS = 3;

/** How a line of the axis comes, moves and goes. */
function motionOf(tick: AxisTick) {
  return tick.leaving
    ? "opacity-0 transition-[translate,opacity] spring-leave"
    : // Under reduced motion a line stands at its new height at once, as the marks do.
      "transition-[translate,opacity] spring-settle motion-reduce:transition-[opacity] in-data-live:starting:opacity-0";
}

/**
 * The numbers of a value axis, in its column beside the plot (an absolute grid item spans to
 * the edge unless both its lines are named), as high as the plot (`--chart-height`, which every
 * chart sets) and not as its row, which may be higher: the head beside a chart of a group. Each
 * rolls to its new value as its line moves.
 */
export function AxisLabels({
  ticks,
  locale,
  format,
  masked,
  marked = false,
  className,
}: {
  ticks: readonly AxisTick[];
  locale?: Intl.LocalesArgument;
  format?: Intl.NumberFormatOptions | ChartFormatFunction;
  /** The chart is masked: every number of the axis is glyphs, the lines stay where they are. */
  masked?: boolean;
  /**
   * A short line beside each number but the foot's, where the plot has none across it: it would lie
   * on the usual level a line is held against.
   */
  marked?: boolean;
  /** Where in its row the plot stands, if not at the top. */
  className?: string;
}) {
  // The lines that stand decide the decimals together, as the column's sizer does. A line on
  // its way out keeps the ones it was written with, so it does not round as it fades.
  const standing = ticks.filter((tick) => !tick.leaving).map((tick) => tick.value);
  const own = ticks.find((tick) => tick.own && !tick.leaving)?.value;
  const written = (lines: readonly number[], own?: number) =>
    typeof format === "function"
      ? chartFormat(locale, format).axisFor(lines, own)
      : axisOptions(format, lines, locale);
  const lines = written(standing, own);
  const formatOf = (tick: AxisTick) =>
    tick.leaving ? written([...standing, tick.value], tick.own ? tick.value : undefined) : lines;
  return (
    <>
      {ticks.map((tick) => (
        <div
          key={tick.key}
          aria-hidden
          className={cn(
            lane,
            "bottom-auto col-[1/2] row-[1/2] h-(--chart-height)",
            motionOf(tick),
            className,
          )}
          style={laneAt(undefined, tick.at)}
        >
          <span
            className={cn(
              "absolute right-0 bottom-0 translate-y-1/2 text-xs whitespace-nowrap text-fg-muted tabular-nums",
              // Its digits roll by its line's height: on whole pixels they stand on one line.
              marked && "leading-4",
            )}
          >
            <RollingFigure
              value={tick.value}
              masked={masked}
              maskLength={AXIS_GLYPHS}
              locale={locale}
              format={formatOf(tick)}
            />
          </span>
          {marked && tick.at > 0 && (
            // Placed as the line it stands for would be (`AxisLines`), not from the number's own height.
            <span
              className={cn(
                "absolute -right-2.5 bottom-0 h-px w-1.5 translate-y-1/2 bg-line",
                forcedRule,
              )}
            />
          )}
        </div>
      ))}
    </>
  );
}

/**
 * The hairlines of a value axis, in the plot; `line` colours each by its value (zero). In
 * forced colours they are the system's grey, under marks in its text colour.
 */
export function AxisLines({
  ticks,
  line,
}: {
  ticks: readonly AxisTick[];
  line: (value: number) => string;
}) {
  return (
    <>
      {ticks.map((tick) => (
        <div
          key={tick.key}
          aria-hidden
          className={cn(lane, motionOf(tick))}
          style={laneAt(undefined, tick.at)}
        >
          <div
            className={cn(
              "absolute inset-x-0 bottom-0 h-px translate-y-1/2",
              line(tick.value),
              forcedRule,
            )}
          />
        </div>
      ))}
    </>
  );
}

function same(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
