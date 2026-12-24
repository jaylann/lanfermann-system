/**
 * Where the name of a disc stands in an `OutlierPlot` when it has no place beside it: over or under
 * the disc, on the same thread as the words of a `Slider`'s marks (`internal/thread.ts`). Only a name
 * that would be missing otherwise hangs on one, and only where the plot is wide.
 *
 * Everything is told from a disc's middle, outwards from the others' line, so both sides of the plot
 * count alike, and in px. The plot has every width from `plot` to `widest`: what stands `far` px from
 * the disc in the narrower one moves away from it as it grows, and has to be clear all the way.
 *
 * Pure and server-safe.
 */
import { LEAN, type ThreadFall, threadPoints } from "@/internal/thread";

/** A thread of a disc: over it or under it, how far it leans outwards, and how long it is. */
export type NameThread = { up: boolean; lean: number; length: number };

/** The words begin this far before their thread, which ends under the amount. */
export const TIE = 12;
/** How long a thread may be. Shorter it is a stub, longer nobody follows it back to the disc. */
const LONG = { least: 10, most: 64 };
const LEANS = [0, LEAN.least, 16, 24, LEAN.most].flatMap((lean) => (lean ? [lean, -lean] : [lean]));
/** Straight out of the disc and straight into the words, so far each, or a third of its length. */
const STRAIGHT = 6;
/** What a name on a thread keeps clear of a disc and of the ground, another name, and any thread. */
const CLEAR = { mark: 6, name: 4, thread: 4 };
/** No other disc stands this close before a name, or it would read as that one's. */
const BEFORE = 24;

/** Every thread there may be, the plainest first: a short one, then one that leans, over the disc. */
const THREADS: readonly NameThread[] = Array.from(
  { length: (LONG.most - LONG.least) / 2 + 1 },
  (_, at) => LONG.least + 2 * at,
)
  .flatMap((length) =>
    // Its bend is no flatter than half of a right angle, or a short one is a hook.
    LEANS.filter((lean) => lean === 0 || Math.abs(lean) <= length - 2 * STRAIGHT).flatMap((lean) =>
      [true, false].map((up): NameThread => ({ up, lean, length })),
    ),
  )
  .sort((a, b) => a.length + Math.abs(a.lean) / 2 - (b.length + Math.abs(b.lean) / 2));

/** Down a thread that begins `from` px off, on its own way: where it does, bends, and ends. */
export function fallOf({ up, length }: NameThread, from: number): ThreadFall {
  const way = up ? -1 : 1;
  const straight = Math.min(STRAIGHT, length / 3);
  return {
    begin: way * from,
    out: way * (from + straight),
    in: way * (from + length - straight),
    end: way * (from + length),
  };
}

type Disc = { x: number; y: number; size: number };

/** A name that stands in the plot, beside its disc or on a thread. */
export type NamePlace = {
  disc: Disc;
  /** Where its words begin, and how wide they are on one line. */
  begins: number;
  whole: number;
  top: number;
  bottom: number;
  thread?: NameThread;
};

/** The words of a disc that has no name yet: how much room they need, and how high they are in it. */
export type Nameless = {
  disc: Disc;
  whole: number;
  least: number;
  height: (room: number) => number;
};

type Plot = {
  /** Every disc of the plot. */
  discs: readonly Disc[];
  /** The names that stand on this side already. */
  names: readonly NamePlace[];
  /** A place of the plot as a share of its width, from its far end outwards. */
  outwards: (x: number) => number;
  /** How far the ground of chance reaches outwards at a height, the same way. */
  ground: (y: number) => number;
  /** The margin beside the plot. */
  margin: number;
  plot: number;
  widest: number;
  height: number;
};

/** The place of a name on a thread, the nearest to its disc that is clear of everything, or null. */
export function onThread(
  { disc, whole, least, height: heightIn }: Nameless,
  { discs, names, outwards, ground, margin, plot, widest, height }: Plot,
): (NamePlace & { thread: NameThread }) | null {
  const own = outwards(disc.x);
  /** How far off something else is, in the narrowest plot and in the widest one. */
  const far = (x: number): [near: number, far: number] => {
    const off = outwards(x) - own;
    return off < 0 ? [off * widest, off * plot] : [off * plot, off * widest];
  };
  const others = discs
    .filter((other) => other !== disc)
    .map((other) => ({ other, at: far(other.x) }));
  const standing = names.map(({ thread, ...name }) => {
    const [from, to] = far(name.disc.x);
    return {
      at: [from, to] as const,
      words: { ...name, begins: from + name.begins, ends: to + name.begins + name.whole },
      points: thread ? pointsOf(thread, name.disc) : [],
    };
  });
  /** The words by how far their thread leans: where they begin and end, and how high they are there. */
  const laid = new Map(
    LEANS.map((lean) => {
      const begins = lean - TIE;
      const room = (1 - own) * plot + margin - begins;
      const high = room < least ? null : heightIn(room);
      return [lean, high === null ? null : { begins, ends: begins + whole, high }];
    }),
  );
  const isOnGround = (x: number, y: number) => {
    const off = ground(y) - own;
    return off * plot > x || off * widest > x;
  };

  // What costs the least is asked first: among many parts most threads there may be are blocked.
  const placeOn = (thread: NameThread) => {
    const words = laid.get(thread.lean);
    if (!words) return null;
    const { begins, ends, high } = words;
    const near = disc.y + (thread.up ? -1 : 1) * (disc.size / 2 + thread.length);
    const [top, bottom] = thread.up ? [near - high, near] : [near, near + high];
    if (top < 0 || bottom > height) return null;

    const isBlocked = others.some(({ other: { y, size }, at: [from, to] }) => {
      const around = size / 2 + CLEAR.mark;
      return (
        top - around < y &&
        y < bottom + around &&
        from - size / 2 < ends + 2 * CLEAR.mark &&
        to + size / 2 > begins - BEFORE
      );
    });
    if (isBlocked) return null;
    if (linesDown(top, bottom).some((y) => isOnGround(begins - CLEAR.mark, y))) return null;
    const isOnName = standing.some(
      ({ words: theirs }) =>
        top < theirs.bottom + CLEAR.name &&
        theirs.top < bottom + CLEAR.name &&
        begins < theirs.ends + 2 * CLEAR.name &&
        theirs.begins < ends + 2 * CLEAR.name,
    );
    if (isOnName) return null;

    const points = pointsOf(thread, disc);
    const isTangled = standing.some(
      ({ at: [from, to], words: theirs, points: line }) =>
        points.some((point) => isOn(point, theirs)) ||
        line.some(([x, y]) =>
          // Seen from here their thread is anywhere between its two places: so the words are widened.
          isOn([x + from, y], { begins: begins - (to - from), ends, top, bottom }),
        ) ||
        points.some(([x, y]) =>
          line.some(([tx, ty]) => between(x, tx + from, tx + to, y - ty) < CLEAR.thread),
        ),
    );
    if (isTangled) return null;
    const crosses = points.some(
      ([x, y]) =>
        isOnGround(x - 1, y) ||
        others.some(
          ({ other, at: [from, to] }) =>
            between(x, from, to, y - other.y) < other.size / 2 + CLEAR.thread,
        ),
    );
    return crosses ? null : { disc, begins, whole, top, bottom, thread };
  };

  for (const thread of THREADS) {
    const place = placeOn(thread);
    if (place) return place;
  }
  return null;
}

/** The heights at which words are held against the ground, which may leave its curve between them. */
export const linesDown = (top: number, bottom: number) => {
  const steps = Math.max(1, Math.ceil((bottom - top) / 8));
  return Array.from({ length: steps + 1 }, (_, at) => top + ((bottom - top) * at) / steps);
};

/** So close over or under a disc a name reads as that one's. */
const READ = 8;

/**
 * Whether a name beside its own disc stands right over or under another one whose name hangs on a
 * thread, away from it: then the words next to that disc are not its own.
 */
export function isMisread(
  { disc, begins, whole, top, bottom }: NamePlace,
  { names, outwards, plot, widest }: Pick<Plot, "names" | "outwards" | "plot" | "widest">,
) {
  return names.some(({ thread, disc: other }) => {
    const far = outwards(other.x) - outwards(disc.x);
    const off = Math.max(top - other.y, other.y - bottom) - other.size / 2;
    return thread && far * widest > begins && far * plot < begins + whole && off < READ;
  });
}

type Point = readonly [x: number, y: number];

const pointsOf = (thread: NameThread, { y, size }: Disc) =>
  threadPoints(0, thread.lean, fallOf(thread, size / 2)).map(([x, down]): Point => [x, y + down]);

/** Whether a point of a thread is on words, or hardly beside them. */
const isOn = (
  [x, y]: Point,
  { begins, ends, top, bottom }: { begins: number; ends: number; top: number; bottom: number },
) =>
  x > begins - CLEAR.thread &&
  x < ends + CLEAR.thread &&
  y > top - CLEAR.thread &&
  y < bottom + CLEAR.thread;

/** How far a point is from something that stands anywhere from `from` to `to`, `off` px over it. */
const between = (x: number, from: number, to: number, off: number) =>
  Math.hypot(x - Math.min(to, Math.max(from, x)), off);
