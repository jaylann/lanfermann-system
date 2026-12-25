import { Children, Fragment, isValidElement, type ReactNode } from "react";

import { maskUnit } from "@/components/masked/mask-unit";
import { chartFormat } from "@/internal/chart/format";
import type { EarlyTime, GroupReading } from "@/internal/chart/group";
import { furtherApart } from "@/internal/chart/shared-time";
import { signedFormat } from "@/internal/chart/steps";
import { beyondAt } from "@/internal/chart/stretches";
import { pointTimes, type TimeValue } from "@/internal/chart/time";
import type { UsualBetter, UsualColors } from "@/internal/chart/usual";

import { beyondInStretch, countingFrom, sumOf } from "./lane-figure";
import { heldSeries, numberIn, ownSeries, pointOf } from "./series-rows";
import type { TimeSeriesChartProps } from "./time-series-chart";
import { TimeSeriesChartRow } from "./time-series-chart-row";

/**
 * What a `TimeSeriesChartGroup` can read of its charts before they have joined, on a server and in
 * the first pass: from the props of those among its children. It then says the same figures it says a
 * moment later, and its rows are as high. Of a chart another component renders nothing is known yet.
 *
 * Pure and server-safe.
 */

/** A chart as its element has it, whatever its rows are. */
type SeenChart = TimeSeriesChartProps<Record<string, unknown>>;

export type SeenChildren = {
  charts: readonly SeenChart[];
  /** A row of the caller's own is among them (`TimeSeriesChartRow`). */
  rows: boolean;
  /** There is a component that may render another chart, of which nothing is known. */
  more: boolean;
};

type SeenProps = {
  children?: ReactNode;
  data?: unknown;
  x?: unknown;
  series?: unknown;
  groupRow?: unknown;
};

/** The charts among `children`, as deep as fragments go: a component of the caller's is not looked into. */
export function seenIn(children: ReactNode): SeenChildren {
  const charts: SeenChart[] = [];
  let [rows, more] = [false, false];
  for (const child of Children.toArray(children)) {
    if (!isValidElement<SeenProps>(child)) continue;
    const { data, x, series, groupRow } = child.props;
    if (child.type === Fragment) {
      const inside = seenIn(child.props.children);
      charts.push(...inside.charts);
      rows ||= inside.rows;
      more ||= inside.more;
    } else if (Array.isArray(data) && typeof x === "string") {
      charts.push(child.props as unknown as SeenChart);
      // A component of the caller's may take its days and leave the rest to what it renders.
      more ||= !Array.isArray(series);
    } else if (child.type === TimeSeriesChartRow || groupRow === true) rows = true;
    else if (typeof child.type !== "string") more = true;
  }
  return { charts, rows, more };
}

/** The moments of a chart's rows. */
export const momentsOf = ({ data, x }: SeenChart): readonly TimeValue[] =>
  data.map((row) => row[x] as TimeValue);

/** What the head of a group's column, its chips and its list say of a chart. */
export type LaneReading = Pick<
  GroupReading,
  "label" | "counting" | "masked" | "total" | "sum" | "beyond" | "usualFrom" | "stoodOut"
> & { id: string };

/** Those of charts that have not joined, as each reads itself once it has (`time-series-chart.tsx`). */
export function earlyLanes(
  charts: readonly SeenChart[],
  time: EarlyTime,
  group: {
    zone: string | undefined;
    locale: string;
    masked: boolean;
    colors: UsualColors | undefined;
    better: UsualBetter | undefined;
  },
): LaneReading[] {
  const drawn = charts.filter(({ series }) => Array.isArray(series));
  return drawn.map((chart, place) => {
    const { data, series, format, incomplete, reversed, beyond, total = false } = chart;
    const at = time.rowsAt(pointTimes(momentsOf(chart), time.clock, group.zone));
    const rows = at.map((index) => (index === undefined ? undefined : data[index]));
    const own = ownSeries(series);
    const held = heldSeries(own, reversed);
    const points = rows.map((row) => pointOf(row, held));
    const masked = chart.masked ?? group.masked;
    const locale = chart.locale ?? group.locale;
    const style = {
      signed: signedFormat(locale, format),
      written: chartFormat(locale, format).written,
      colors: chart.colors ?? group.colors,
      better: chart.better ?? group.better,
      masked: masked ? maskUnit(locale, format) : undefined,
    };
    const times = time.times.filter((_, index) => at[index] !== undefined);
    const counting = countingFrom(own, incomplete, times, time.clock);
    const known = points.findIndex(({ usual }) => usual !== null);
    return {
      id: String(place),
      label: chart.label,
      masked,
      total: Boolean(total),
      counting:
        Number.isFinite(counting) && !furtherApart(times, time.times) ? counting : undefined,
      sum: own.length === 1 ? sumOf(rows.map((row) => numberIn(row, own[0]!.key))) : null,
      beyond: (stretch) =>
        beyondInStretch(points, stretch, own.length === 1 ? beyond : undefined, style),
      usualFrom: known === -1 ? null : known,
      stoodOut: points.some((point) => beyondAt(point) !== 0),
    };
  });
}
