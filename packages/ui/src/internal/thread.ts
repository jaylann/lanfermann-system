/**
 * The thread that ties words to a mark they don't stand beside: the marks of a `Slider`, and the names
 * of an `OutlierPlot` that stand off their disc. One line, one px wide, that goes straight out of the
 * mark, takes one bend where the words were pushed aside, and goes straight into them.
 *
 * Pure and server-safe. Internal.
 */

/** Its colour at rest. */
export const threadInk = "stroke-line forced-colors:stroke-[CanvasText]";

/**
 * How far a thread leans, in px: by so much at most, or it lies flat; and by so much at least, or it
 * looks crooked: where less would do, the words stand straight over their mark.
 */
export const LEAN = { most: 34, least: 8 };

/** The whole pixel whose middle is nearest to a place, a share of the way: a thread there is sharp. */
export const placeOf = (at: number) => `round(calc(${at * 100}% - 0.5px), 1px)`;

/** Down a thread, from the mark to the words: where it begins, where the bend does, and their ends. */
export type ThreadFall = { begin: number; out: number; in: number; end: number };

/** The path of a thread that leaves the mark at `x` and reaches the words at `to`. */
export function threadPath(x: number, to: number, { begin, out, in: into, end }: ThreadFall) {
  const middle = (out + into) / 2;
  return x === to
    ? `M${x} ${begin}V${end}`
    : `M${x} ${begin}V${out}C${x} ${middle} ${to} ${middle} ${to} ${into}V${end}`;
}

/** Places along the same thread, close enough to tell what it touches. */
export function threadPoints(x: number, to: number, { begin, out, in: into, end }: ThreadFall) {
  const middle = (out + into) / 2;
  const bend = Array.from({ length: 9 }, (_, at): [x: number, y: number] => {
    const [on, back] = [at / 8, 1 - at / 8];
    const held = 3 * back * on;
    return [x + (to - x) * (held * on + on ** 3), out * back ** 3 + middle * held + into * on ** 3];
  });
  return [[x, begin] as [number, number], ...bend, [to, end] as [number, number]];
}
