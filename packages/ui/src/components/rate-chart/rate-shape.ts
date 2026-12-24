/**
 * What a rate is drawn as: the ground of chance, the line, the parts of it that are clear, and their
 * figures. In a box of `SIZE` by `SIZE`, whatever the plot measures.
 */

import type { Room } from "@/internal/chart/chance";
import { linePath, type Point } from "@/internal/chart/path";
import { share as shareIn } from "@/internal/chart/scale";
import { usualShape } from "@/internal/chart/usual";

import { figuresOf } from "./rate-figures";
import { type Course, directionOf, type Read, runsOf, says } from "./rate-reading";

/** Less of the line than this past what chance allows, in px, is only its dot. */
const CRUMB = 1;

/** Less of what still runs than this past what chance allows, in px, is no row of dots yet. */
const TAIL = 10;

/**
 * The points of a run with the two ends of its stretches: a stretch is as wide as it is long, so
 * what it holds runs on level to where it begins and ends.
 */
function toEnds<P extends Point>(points: readonly P[], run: readonly Read[]): P[] {
  const [first, last] = [points[0]!, points.at(-1)!];
  return [{ ...first, x: run[0]!.left }, ...points, { ...last, x: run.at(-1)!.right }];
}

export type RateShape = ReturnType<typeof rateShape>;

/**
 * The shape of a course in a plot that is `height` px high from its lowest to its highest share, with
 * figures that are `wide` px wide (`figureWidth`).
 */
export function rateShape({ stretches, domain }: Course, height: number, wide: number) {
  const up = (share: number) => shareIn(share, domain);
  const y = (share: number) => 1 - up(share);
  const runs = runsOf(stretches.filter(says));
  // Smooth from stretch to stretch, and gone where nobody knows.
  const grounds = runs.map((run) => {
    const edge = (side: keyof Room) =>
      toEnds(
        run.map(({ x, room }) => ({ x, y: y(room![side]) })),
        run,
      );
    // One shape with its flat ends: a cap of its own at either end would leave a seam.
    return `${linePath(edge("high"))}${linePath(edge("low").toReversed()).replace("M", "L")}Z`;
  });
  /** A run as points of the plot, held against the edge of the ground on one side. */
  const along = (run: readonly Read[], side?: keyof Room) =>
    toEnds(
      run.map(({ x, share, room }) => ({
        x,
        y: y(share!),
        usual: side ? y(room![side]) : null,
      })),
      run,
    );
  /** Its first point still being counted; the one where it begins comes before all of them. */
  const counting = (run: readonly Read[]) => {
    const first = run.findIndex(({ open }) => open);
    return first === -1 ? undefined : first + 1;
  };
  const lines = runs.map((run) => {
    const { quiet, quietOpen } = usualShape(along(run), [], "smooth", counting(run));
    const last = run.at(-1)!;
    return { quiet, quietOpen, tail: last.right - last.x };
  });
  const clear = runs.flatMap((run) =>
    (
      [
        ["high", "more"],
        ["low", "less"],
      ] as const
    ).flatMap(([side, direction]) => {
      const past = (one: Read) => Math.abs(up(one.share!) - up(one.room![side])) * height;
      const parts = runsOf(run.filter((one) => directionOf(one) === direction)).filter(
        (part) => Math.max(...part.map(past)) >= CRUMB,
      );
      const spans = parts.map((part) => {
        const [from, to] = [run.indexOf(part[0]!), run.indexOf(part.at(-1)!)];
        return {
          from: from === 0 ? 0 : from + 1,
          to: to === run.length - 1 ? run.length + 1 : to + 1,
          direction,
        };
      });
      const last = run.at(-1)!;
      return usualShape(along(run, side), spans, "smooth", counting(run)).stretches.map((one) => {
        const end = parts[one.index]!.at(-1)!;
        // Dots that end under the disc they begin at would only be a stub on it.
        const stub = !end.open && past(end) < TAIL;
        return { ...one, open: stub ? "" : one.open, tail: last.right - last.x };
      });
    }),
  );
  // Of what is still being counted the quiet dots end where coloured ones begin: two rows of dots
  // on one path would fill each other's gaps.
  const cuts = clear
    .filter(({ open }) => open !== "")
    .map(({ start, end }) => [start, end] as const)
    .toSorted(([a], [b]) => a - b);
  const quiet =
    cuts.length === 0
      ? undefined
      : [...cuts, [2, 2] as const].map(([to], index) => [cuts[index - 1]?.[1] ?? -1, to] as const);
  return { grounds, lines, clear, quiet, wide, figures: figuresOf(stretches, up, height, wide) };
}
