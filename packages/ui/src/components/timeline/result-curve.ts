import type { SparklineProps } from "@/components/sparkline/sparkline";
import { usualDepartures } from "@/internal/chart/departures";
import { lastIncomplete } from "@/internal/chart/incomplete";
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
  /** The side it stands out on there, null where the curve is as usual. */
  direction: Direction | null;
};

/**
 * Where a `Sparkline` against its usual has its level, in px from its head, and where one of its days
 * stands on it. Told by the maths the curve itself is drawn with, so what is laid over it fits it.
 * Null where nobody knows what is usual, or nothing about that day.
 */
export function placesOn(
  { data, usual, stretch = [], reach, incomplete = false }: CurveOptions,
  day: number | undefined,
): { level: number | null; day: Place | null } {
  const each = typeof usual === "number" ? data.map(() => usual) : (usual ?? []);
  const room = HEIGHT - STROKE;
  const away = usualDepartures(data, each, [stretch].flat(), { reach, room, stroke: STROKE });
  const down = (y: number) => STROKE / 2 + y * room;
  const level = away.points.findLast((point) => point.usual !== null)?.usual ?? null;
  const own = day === undefined ? undefined : away.points[day];
  if (!own || own.y === null) return { level: level === null ? null : down(level), day: null };
  const counting = lastIncomplete(incomplete, data.length) ?? data.length;
  // A stretch begins where its line leaves the level, which is a little before its first day.
  const { stretches } = usualShape(away.points, away.stretches, "smooth", counting);
  const over = stretches.find(({ start, end }) => own.x >= start && own.x <= end);
  return {
    level: level === null ? null : down(level),
    day: { x: own.x, top: down(own.y), direction: over?.direction ?? null },
  };
}
