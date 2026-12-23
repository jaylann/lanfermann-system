/**
 * A line against its usual level as one line that leaves it: the level is straight, and each day
 * stands as far from it as it was from its own usual. Only what stood out is drawn. An ordinary day
 * lies on the level, for chance explains it, so a rise or a fall is read at once: its direction, its
 * length and its form.
 *
 * It gives the points for `usualShape`, which cuts them into the level, the stretches and their
 * grounds. Pure and server-safe.
 */
import { type Direction, type Stretch, type UsualPoint, usualPoints } from "./usual";

export type DepartureOptions = {
  /**
   * How far from its usual a day has to be to fill the height, in the values' own unit, above
   * nought. Left out, each day is taken as a share of its usual, and as much again fills it.
   */
  reach?: number;
  /** How high the drawing is, in px, without the half stroke at its head and its foot. */
  room: number;
  /** The width of its line, in px. */
  stroke: number;
};

export type Departures = {
  points: UsualPoint[];
  /**
   * The stretches that leave the level, each with its direction: the one it was told, else its
   * larger side.
   */
  stretches: Stretch[];
};

const known = (value: number | null | undefined): value is number =>
  value != null && Number.isFinite(value);

/** The lowest and the highest of some departures, and the level, which is always between them. */
const around = (off: readonly (number | null)[]): [low: number, high: number] => {
  const all = off.filter(known);
  return [Math.min(0, ...all), Math.max(0, ...all)];
};

/**
 * Where each day stands against a straight level.
 *
 * The height holds `reach`, and at the least all there is to show: a day further off fills it, and
 * makes the rest of its curve smaller. It is never cut off. So the curves of a list are on one
 * scale as long as none goes further, and a fall always is where nought is the least there can be.
 * A rise stands on the foot of its place and a fall hangs from its head; with both in one curve the
 * level lies between them, on a whole pixel, and the two share the height.
 *
 * Beside a stretch, the days on the same side keep their height until the line is back on its
 * level: a slow rise is no box. What is off by less than a stroke lies on the level, as does a dip
 * of less than two inside a stretch, since either would only thicken the line. A day without a
 * value or without a usual is a gap, in the level as well: a level that ran on would call it usual.
 */
export function usualDepartures(
  values: readonly (number | null)[],
  usual: readonly (number | null)[],
  handed: readonly Stretch[],
  { reach, room, stroke }: DepartureOptions,
): Departures {
  // One that ends before it begins, or lies outside the days, is none.
  const stretches = handed.filter(({ from, to }) => from <= to && to >= 0 && from < values.length);
  const asked = known(reach) && reach > 0 ? reach : undefined;
  // A share of nothing says nothing, nor does one of less than nothing (a winter's degrees). A day
  // that is usually nought and was nought, a closed one, is as usual and needs no share.
  const shares =
    asked === undefined &&
    usual.every((one) => !known(one) || one >= 0) &&
    !stretches.some(({ from, to }) =>
      values.some((value, day) => day >= from && day <= to && usual[day] === 0 && !!value),
    );
  const off = values.map((value, day) => {
    const one = usual[day];
    if (!known(value) || !known(one)) return null;
    if (!shares) return value - one;
    return one === 0 ? 0 : value / one - 1;
  });
  const days = ({ from, to }: Stretch) => off.slice(Math.max(0, from), to + 1);
  const [least, most] = around(stretches.flatMap(days));
  // Amounts without a `reach` have nothing to be held against but their own furthest day.
  const full = asked ?? (shares ? 1 : 0);
  const px = room / (Math.max(most - least, full) || 1);

  const away: (number | null)[] = off.map((one) => (one === null ? null : 0));
  const own = new Set<number>();
  const told = stretches.map((stretch): Stretch => {
    const sum = days(stretch).reduce<number>((all, one) => all + (one ?? 0), 0);
    const direction: Direction = stretch.direction ?? (sum < 0 ? "less" : "more");
    return { ...stretch, direction };
  });
  for (const { from, to, direction } of told) {
    const side = direction === "less" ? -1 : 1;
    for (let day = Math.max(0, from); day <= Math.min(to, off.length - 1); day++) {
      own.add(day);
      const one = off[day]!;
      const slight = one !== null && one * side < 0 && Math.abs(one) * px < 2 * stroke;
      away[day] = slight ? 0 : one;
    }
  }
  for (const { from, to, direction } of told) {
    const side = direction === "less" ? -1 : 1;
    for (const [edge, step] of [
      [from, -1],
      [to, 1],
    ] as const) {
      for (let day = edge + step; !own.has(day) && (off[day] ?? 0) * side * px >= stroke;) {
        away[day] = off[day]!;
        day += step;
      }
    }
  }

  let [low, high] = around(away);
  if (high - low < full) [low, high] = high >= -low ? [low, low + full] : [high - full, high];
  // Nothing is off, and nothing says how much would be: the level is the foot.
  if (high === low) high = 1;
  // The level on a whole pixel from the foot: the range is made wider for it and never narrower,
  // which would push the furthest day out of the place. Only what is off by less than half a pixel
  // is let out of it, so that the level keeps to the edge.
  const foot = (-low / (high - low)) * room;
  const whole = Math.round(foot);
  if (foot < 0.5) low = 0;
  else if (room - foot < 0.5) high = 0;
  else if (whole < room) {
    if (whole > foot) low = (-high * whole) / (room - whole);
    else high = (-low * (room - whole)) / whole;
  }
  const level = away.map((one) => (one === null ? null : 0));
  // A stretch that lies on the level all along says nothing in colour.
  const offLevel = told.filter(({ from, to }) =>
    away.slice(Math.max(0, from), to + 1).some(Boolean),
  );
  return { points: usualPoints(away, level, [low, high]), stretches: offLevel };
}
