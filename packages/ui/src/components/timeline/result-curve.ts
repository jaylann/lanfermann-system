import type { SparklineProps } from "@/components/sparkline/sparkline";
import { usualDepartures } from "@/internal/chart/departures";
import { lastIncomplete } from "@/internal/chart/incomplete";
import { extent, known, share } from "@/internal/chart/scale";
import { type Direction, usualShape } from "@/internal/chart/usual";

/**
 * The height of a result's curve, in px: as high as the figure and its note beside it. Odd, as every
 * height of such a curve is, so that a level in the middle of one is a sharp line.
 */
export const HEIGHT = 43;
/** The width of a `Sparkline`'s line. */
export const STROKE = 1.5;

export type CurveOptions = Pick<SparklineProps, "usual" | "stretch" | "reach" | "incomplete"> & {
  data: readonly (number | null)[];
};

export type Place = {
  /** The place on the curve: from its first day (0) to its last (1), and in px from its head. */
  x: number;
  top: number;
  /** The side it stands out on there, null where the curve is as usual or held against nothing. */
  direction: Direction | null;
};

/**
 * Where a `Sparkline` has the level of what is usual, in px from its head, and where one of its days
 * stands on its line. It is laid out as the curve itself is, so what is drawn over it fits it (a test
 * holds the two together). Null where nobody knows what is usual, or nothing about that day.
 */
export function placesOn(
  curve: CurveOptions,
  day: number | undefined,
): { level: number | null; day: Place | null } {
  const { data, usual, stretch = [], reach, incomplete = false } = curve;
  const each = typeof usual === "number" ? data.map(() => usual) : (usual ?? []);
  if (!data.some((value, index) => known(value) && known(each[index]))) {
    return { level: null, day: plainPlace(data, day, usual !== undefined) };
  }
  const room = HEIGHT - STROKE;
  const away = usualDepartures(data, each, [stretch].flat(), { reach, room, stroke: STROKE });
  const down = (y: number) => STROKE / 2 + y * room;
  const usualDay = away.points.findLast((point) => point.usual !== null);
  const level = usualDay ? down(usualDay.usual!) : null;
  const own = day === undefined ? undefined : away.points[day];
  if (!own || own.y === null) return { level, day: null };
  const counting = lastIncomplete(incomplete, data.length) ?? data.length;
  // A stretch begins where its line leaves the level, which is a little before its first day.
  const { stretches } = usualShape(away.points, away.stretches, "smooth", counting);
  const over = stretches.find(({ start, end }) => own.x >= start && own.x <= end);
  return { level, day: { x: own.x, top: down(own.y), direction: over?.direction ?? null } };
}

/** A day on a line that is held against nothing: the lowest and the highest fill its height. */
function plainPlace(
  data: readonly (number | null)[],
  day: number | undefined,
  zero: boolean,
): Place | null {
  const value = day === undefined ? null : data[day];
  const range = extent(data);
  if (!known(value) || !range) return null;
  let [low, high] = zero ? [Math.min(0, range[0]), Math.max(0, range[1])] : range;
  if (low === high) [low, high] = [low - 1, high + 1];
  const pad = (high - low) * 0.08;
  const y = 1 - share(value, [low - (zero && low === 0 ? 0 : pad), high + pad]);
  return { x: data.length > 1 ? day! / (data.length - 1) : 0.5, top: y * HEIGHT, direction: null };
}
