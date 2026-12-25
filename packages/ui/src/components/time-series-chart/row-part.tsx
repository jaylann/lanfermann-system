"use client";

import { type ComponentProps, createContext, useContext, useMemo } from "react";

import { type EarlyTime, useChartGroup } from "@/internal/chart/group";
import { pointsOver } from "@/internal/chart/markers";
import type { TimeValue } from "@/internal/chart/time";
import { cn } from "@/lib/cn";

import type { TimeSeriesChartRowProps } from "./time-series-chart-row";

/**
 * Where a day stands across the plots, as a share of their width: undefined outside of their range,
 * and null while no chart has named its days.
 */
type PlaceOf = (day: TimeValue) => number | null | undefined;

const unknown: PlaceOf = () => null;
const PlaceContext = createContext(unknown);

function placesOver(time: EarlyTime | undefined): PlaceOf {
  if (!time || time.times.length === 0) return unknown;
  const { begin, end, pointOf } = pointsOver(time.times, time.clock);
  return (day) => {
    const at = time.clock.read(day);
    return at >= begin && at < end ? time.xs[pointOf(at)] : undefined;
  };
}

/**
 * What a `TimeSeriesChartRow` ends in: the part of it that knows the group. By `groupRow` the group
 * knows the element of one that a Server Component wrote (`early-lanes.ts`): there the row has run
 * before the group sees it, and what arrives is this part, with a lazy type.
 */
export function RowPart({
  label,
  groupRow: _,
  className,
  children,
  ...props
}: TimeSeriesChartRowProps & { groupRow: true }) {
  const group = useChartGroup();
  const time = group?.time ?? group?.early;
  const placeOf = useMemo(() => placesOver(time), [time]);
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="time-series-chart-row"
      className={cn(
        "relative col-span-full mt-4 grid min-w-0 grid-cols-subgrid items-center gap-y-1.5",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="col-span-full text-sm text-balance text-fg-muted @2xl/group:col-span-1 @2xl/group:col-start-3 @2xl/group:row-start-1 @2xl/group:max-w-39 @2xl/group:pl-3"
      >
        {label}
      </span>
      <div className="@container col-start-2 grid min-w-0">
        <PlaceContext value={placeOf}>{children}</PlaceContext>
      </div>
    </div>
  );
}

/** How far a sign on the first or the last day may reach past the plots, in px. */
const OVER = 12;

export type TimeSeriesChartRowItemProps = ComponentProps<"div"> & {
  /** Its day, in the forms `x` takes. */
  at: Date | string | number;
};

/**
 * What belongs to one day in a `TimeSeriesChartRow`: a sign, a short word. It stands centred on the
 * point its day is part of, where the line through the charts stands when that day is read, and by an
 * edge no further out than 12px. A day outside of the charts' range has none.
 *
 * Two on one point would lie on each other, and only the last could be pressed: two on one day, and
 * where a point is a week, two in one week. Put both into one item then, side by side.
 */
export function TimeSeriesChartRowItem({
  at,
  className,
  style,
  ...props
}: TimeSeriesChartRowItemProps) {
  const x = useContext(PlaceContext)(at);
  if (x === undefined) return null;
  const [before, after] = [round((x ?? 0) * 100), round((1 - (x ?? 0)) * 100)];
  return (
    <div
      data-slot="time-series-chart-row-item"
      className={cn(
        "relative col-start-1 row-start-1 w-max self-center justify-self-start",
        // Its height is known before its day is.
        x === null && "invisible",
        className,
      )}
      style={{
        left: `${before}%`,
        translate: `clamp(-${OVER}px - ${before}cqw, -50%, ${after}cqw + ${OVER}px - 100%)`,
        ...style,
      }}
      {...props}
    />
  );
}

const round = (value: number) => Math.round(value * 1000) / 1000;
