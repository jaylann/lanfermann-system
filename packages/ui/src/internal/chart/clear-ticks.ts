import { tabular, textWidth } from "@/internal/text-width";

import type { TimeTick } from "./time";

/**
 * The least width of a plot whose marks of time show each level (`chart-ticks` in `chart.css`; a test
 * compares the two), in px. Under the second there is only the first, so that has to hold on the
 * narrowest plot: that of a box of 280px, less its value axis.
 */
export const SHOWN_FROM = [220, 352, 576, 768] as const;

/** What parts two labels at least, in px. */
const APART = 6;

/** How the labels of an axis stand: `TimeLabels` draws them so. */
export type TickLabels = {
  /** Where a moment stands, as a share of the plot. */
  at: (time: number) => number;
  write: (tick: TimeTick) => string;
  /** Each centred on its day and held inside the plot, and not sliding along itself (`labelAlong`). */
  centred: boolean;
};

type Label = { x: number; wide: number };

const labelOf = (tick: TimeTick, { at, write }: TickLabels): Label => ({
  x: at(tick.time),
  // In `text-xs`.
  wide: textWidth(tabular(write(tick)), 12),
});

/** Where a label begins, and whether the plot's edge holds it off its day. */
function placed({ x, wide }: Label, width: number, centred: boolean) {
  if (!centred) return { from: x * (width - wide), held: false };
  const free = x * width - wide / 2;
  const from = Math.max(0, Math.min(width - wide, free));
  return { from, held: from !== free };
}

const meet = (before: Label, next: Label, width: number, centred: boolean) =>
  placed(next, width, centred).from < placed(before, width, centred).from + before.wide + APART;

/**
 * These without the first and the last ones that the plot's edge holds off their day and into the next
 * label: it is they that go, or a hole would follow them. Two are left in any case, and so is a new
 * year, whose label says the year.
 */
function withoutHeld<T extends { tick: TimeTick; label: Label }>(
  own: T[],
  width: number,
  centred: boolean,
): T[] {
  const inTheWay = (one: T, before: T, next: T) =>
    !(one.tick.turn && one.tick.unit !== "hour") &&
    placed(one.label, width, centred).held &&
    meet(before.label, next.label, width, centred);
  let [from, to] = [0, own.length];
  while (to - from > 2 && inTheWay(own[from]!, own[from]!, own[from + 1]!)) from++;
  while (to - from > 2 && inTheWay(own[to - 1]!, own[to - 2]!, own[to - 1]!)) to--;
  return own.slice(from, to);
}

/**
 * These marks if they can all be labelled in a plot of this width, and so in any wider one: without the
 * ones at its edge that go for their neighbour (`withoutHeld`), which would cost a whole set for a mark.
 * Undefined where two labels meet.
 */
export function clearOf<T extends TimeTick>(
  ticks: readonly T[],
  labels: TickLabels,
  width: number,
): T[] | undefined {
  const { centred } = labels;
  const own = ticks.map((tick) => ({ tick, label: labelOf(tick, labels) }));
  const kept = withoutHeld(own, width, centred);
  const met = kept.some(
    ({ label }, index) => index > 0 && meet(kept[index - 1]!.label, label, width, centred),
  );
  return met ? undefined : kept.map(({ tick }) => tick);
}

/** The steps of width, the narrowest first: at which of them a mark shows is its `level` and `skips`. */
const STEPS = [0, 1, 2, 3] as const;
export type Step = (typeof STEPS)[number];

/** Whether a mark shows at a step of width. */
export const showsAt = ({ level, skips }: TimeTick, step: Step): boolean =>
  level <= step && !skips?.some((one) => one === step);

/** A mark that shows at these steps, of which there is one at least. */
export function showing({ time, unit, turn }: TimeTick, steps: readonly Step[]): TimeTick {
  const level = Math.min(...steps) as Step;
  const skips = ([1, 2, 3] as const).filter((step) => step > level && !steps.includes(step));
  return { time, level, ...(skips.length > 0 && { skips }), unit, turn };
}

/**
 * Marks of time that stand clear of each other: of two that would meet the one the edge holds goes, else
 * the finer one, else the later, at the widths where there is no room for both. `widths` are those the
 * steps begin at; from the last one on nothing changes.
 */
export function clearTicks(
  ticks: readonly TimeTick[],
  labels: TickLabels,
  widths: readonly number[] = SHOWN_FROM,
): TimeTick[] {
  const { centred } = labels;
  const own = ticks.map((tick) => ({
    tick,
    label: labelOf(tick, labels),
    steps: [] as Step[],
  }));
  for (const step of STEPS) {
    const width = widths[step] ?? widths.at(-1)!;
    const kept: typeof own = [];
    const all = own.filter(({ tick }) => showsAt(tick, step));
    const inner = withoutHeld(all, width, centred);
    for (const next of inner) {
      const before = kept.at(-1);
      if (before && meet(before.label, next.label, width, centred)) {
        if (before.tick.level <= next.tick.level) continue;
        kept.pop();
      }
      kept.push(next);
    }
    // Where the neighbour one at the edge went for is gone as well, there is room for it again.
    const first = all.indexOf(inner[0]!);
    for (const one of all.slice(0, Math.max(0, first)).toReversed())
      if (!meet(one.label, kept[0]!.label, width, centred)) kept.unshift(one);
    for (const one of all.slice(first + inner.length))
      if (!meet(kept.at(-1)!.label, one.label, width, centred)) kept.push(one);
    for (const { steps } of kept) steps.push(step);
  }
  return own.flatMap(({ tick, steps }) => (steps.length > 0 ? [showing(tick, steps)] : []));
}
