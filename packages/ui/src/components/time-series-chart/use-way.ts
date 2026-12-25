"use client";

import { useMemo, useState } from "react";

import { type ChartFormat, farApart } from "@/internal/chart/format";
import type { Shape } from "@/internal/chart/morph";
import type { UsualBetter } from "@/internal/chart/usual";
import { reachedOf, readWay, type Way, type WayRow } from "@/internal/chart/way";

import { type DrawnWay, drawWay } from "./way-marks";

/**
 * A chart's way to its target, read from its rows; undefined where it has none. It is read anew only
 * where a field or a figure changes, not with every object a caller writes in place.
 */
export function useWay(
  held: readonly { row: unknown }[],
  /** The fields of a row that say something of the way (`ahead`, `lift`, `passing`). */
  { value, ahead, low, high, next, without, risen }: Record<keyof WayRow, string | undefined>,
  {
    target,
    better,
    lift,
    ranks,
    numbers,
  }: {
    target: number | undefined;
    better: UsualBetter | undefined;
    lift: number | undefined;
    /** Its values are places in a ranking: the best is 1. */
    ranks: boolean;
    /** How the chart writes its values. */
    numbers: ChartFormat;
  },
  read: (row: unknown, key: string) => number | null,
): Way | undefined {
  const way = useMemo(() => {
    if (value === undefined || !(ahead || without || target !== undefined)) return undefined;
    const of = (row: unknown, key: string | undefined) =>
      key === undefined ? null : read(row, key);
    const rows = held.map(({ row }) => ({
      value: read(row, value),
      ahead: of(row, ahead),
      low: of(row, low),
      high: of(row, high),
      next: of(row, next),
      without: of(row, without),
      risen: of(row, risen),
    }));
    const side = ranks || better === "less" ? "less" : "more";
    return readWay(rows, { target, side, lift, ranks });
  }, [held, value, ahead, low, high, next, without, risen, target, better, lift, ranks, read]);
  // Apart from the rest: a `format` written inline is another one in each render, and only where it
  // tells another day the way is another.
  const reached = useMemo(
    () => (way ? reachedOf(way, (one, other) => farApart(numbers, one, other)) : null),
    [way, numbers],
  );
  return useMemo(() => way && { ...way, reached }, [way, reached]);
}

/** The way as it is drawn, and every shape of the chart that moves with it. */
export function useDrawnWay({
  way,
  shapes,
  rowsOf,
  order,
  xs,
  height,
  up,
}: {
  way: Way | undefined;
  /** The lines of the chart in the order they are drawn, and which row each of their points is of. */
  shapes: readonly Shape[];
  rowsOf: readonly (readonly number[])[];
  /** Which of them is on its way; -1 for none. */
  order: number;
  xs: readonly number[];
  height: number;
  /** A value's share of the plot's height, from its foot. It changes only as the shapes do. */
  up: (value: number) => number;
}): (DrawnWay & { moving: readonly Shape[] }) | undefined {
  // Where the last picked step parted from the first way: with none picked it goes back from there.
  const [partedAt, setPartedAt] = useState<number | null>(null);
  const parted = way?.lift === null ? partedAt : null;
  const drawn = useMemo(() => {
    const [shape, rowOf] = [shapes[order], rowsOf[order]];
    if (!way || !shape || !rowOf) return undefined;
    const drawn = drawWay({ way, xs, up, height, line: { shape, rowOf }, parted });
    return { ...drawn, moving: [...shapes, ...drawn.shapes] };
    // `up` is derived from what the shapes are.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [way, shapes, rowsOf, order, xs, height, parted]);
  if (drawn && drawn.parts !== null && drawn.parts !== partedAt) setPartedAt(drawn.parts);
  return drawn;
}
