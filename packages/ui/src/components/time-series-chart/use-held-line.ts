import { useMemo } from "react";

import type { GroupStretches } from "@/internal/chart/group";
import type { Shape } from "@/internal/chart/morph";
import type { MaybePoint } from "@/internal/chart/path";
import { placeOn, type SpikeAxis } from "@/internal/chart/spike-axis";
import { type HeldPoint, unusualRuns } from "@/internal/chart/stretches";

import { usualPieces } from "./usual-lines";

/**
 * What a chart draws of the one line that is held against its usual level: its runs beyond it, the
 * level's own points, and how the two are cut into pieces. Undefined for a chart without such a line.
 */
export function useHeldLine({
  shapes,
  rowsOf,
  order,
  held,
  times,
  xs,
  counting,
  axis,
  lit,
}: {
  /** The lines of the chart in the order they are drawn, and which row each of their points is of. */
  shapes: readonly Shape[];
  rowsOf: readonly (readonly number[])[];
  /** Which of them it is; -1 for none. */
  order: number;
  /** Each of the group's moments as the line is held against its usual there. */
  held: readonly HeldPoint[];
  times: readonly number[];
  xs: readonly number[];
  /** The time from which on its values are still being counted. */
  counting: number;
  axis: SpikeAxis;
  /** The stretch being read. */
  lit: GroupStretches["lit"] | undefined;
}) {
  const line = useMemo(() => {
    const [shape, rowOf] = [shapes[order], rowsOf[order]];
    if (!shape || !rowOf) return undefined;
    const points = rowOf.map((row) => held[row]!);
    const runs = unusualRuns(points);
    const open = rowOf.findIndex((row) => times[row]! >= counting);
    const draw = usualPieces({
      xs: rowOf.map((row) => xs[row]!),
      runs,
      curve: shape.curve,
      counting: open === -1 ? rowOf.length : open,
    });
    const levels = points.map(({ usual }, place): MaybePoint =>
      usual === null ? null : { x: xs[rowOf[place]!]!, y: 1 - placeOn(axis, usual) },
    );
    const level: Shape = { ...shape, key: `${shape.key} usual`, points: levels };
    return {
      rowOf,
      runs,
      known: points.some(({ usual }) => usual !== null),
      points: shape.points,
      levels,
      draw,
      /** The chart's lines as they move to other values, this one with its level beside it. */
      moving: shapes.flatMap((each) =>
        each === shape ? [level, { ...shape, pieces: { beside: level.key, draw } }] : [each],
      ),
    };
  }, [shapes, rowsOf, order, held, times, xs, counting, axis]);

  // The points of the stretch being read, which may lie between two of the line's own.
  const litPoints = useMemo((): readonly [number, number] | undefined => {
    if (!lit || !line) return undefined;
    const inside = line.rowOf.flatMap((row, at) => (row >= lit.from && row <= lit.to ? [at] : []));
    return [inside[0] ?? -1, inside.at(-1) ?? -1];
  }, [lit, line]);

  return line && { ...line, lit: litPoints };
}
