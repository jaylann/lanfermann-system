/**
 * Where everything in an `OutlierPlot` stands: its marks, the ground of chance, and the names beside
 * the parts that stand outside of it.
 *
 * Across, a place is a share of the plot, so it is right at every width; down, it is px, since the
 * plot's height is known. A px is one of a page whose letters have their usual size: they are written
 * as rem (`rem`), so all of it grows with the letters where a reader has set them larger. Whether two names touch depends on the width, which nobody measures: a
 * server draws the final picture. So the names are laid out for a few widths of the figure (`TIERS`),
 * each time for the narrowest one, and container queries take the right one (`outlier-tier`, in
 * `outliers.css`). Marks only move apart as a plot grows, so what is clear there stays clear.
 *
 * Pure and server-safe.
 */
import { type RowAxis, rowAxis } from "@/internal/chart/row-axis";
import { niceStep, share } from "@/internal/chart/scale";
import type { Direction } from "@/internal/chart/usual";
import { linesIn, roomFor, textWidthAtMost } from "@/internal/text-width";

import { isOutside, type Judged, type Outside } from "./outliers";
import { isMisread, linesDown, type NamePlace, type NameThread, onThread } from "./plot-threads";

/**
 * The widths of the figure it is laid out for, in px: from which one on, and how wide the plot between
 * its two margins is there at the least. Half of the rest is what a margin may always take for the
 * names that reach past the plot; more only where the other one leaves some. `large` ones have room
 * for a name on one line, with its amount. `outliers.css` has the same steps.
 */
export const TIERS = [
  { name: "a", from: 248, plot: 72, large: false },
  { name: "b", from: 300, plot: 120, large: false },
  { name: "c", from: 440, plot: 200, large: false },
  { name: "d", from: 608, plot: 288, large: true },
  { name: "e", from: 752, plot: 288, large: true },
] as const;

/** The largest and the smallest disc, and one whose edge is dashed, which needs a few dashes. */
const LARGEST = 36;
const SMALLEST = 8;
const DASHED = 12;
/** What the marks keep clear of the plot's two ends: above, half the first name's three lines. */
const INSET = { top: 38, bottom: LARGEST / 2 + 8 };
/** From a disc to its name. */
export const GAP = 8;
/** How far a name's middle may stand above or below its disc and still be read as its own. */
const ASIDE = 6;
/** What a name keeps clear of a disc, and of another name. */
const CLEAR = 2;
/** The same between two names of which one has several lines, or they would read as one. */
const APART = 6;
/** A line of a name is this much higher than its letters, above and below them. */
const LEADING = 4;
/** The least room a name is worth writing in. */
const LEAST = 44;
/** As wide as the widest figure is taken to be, where no wider step follows. */
const WIDEST = 1000;
/** The least the sizes of the parts span, so that nearly equal ones are not drawn far apart. */
const SPAN = 4;

/** From many (at the top) to few: where a part of a size stands, and the size at a height. */
export type Heights = {
  down: (of: number) => number;
  sizeAt: (y: number) => number;
  /** How much the logarithm of the size falls with every px down. */
  fall: number;
};

/** How much more the sizes would have to span to reach from end to end, as a logarithm. */
const shortOf = (sizes: readonly number[]) =>
  Math.log(SPAN) - Math.log(Math.max(...sizes) / Math.min(...sizes));

/** The sizes are so close that none of them stands near an end: no count may be written there. */
export const isLoose = (sizes: readonly number[]) => shortOf(sizes) > Math.log(SPAN) / 8;

export function heightsOf(sizes: readonly number[], height: number): Heights {
  let low = Math.log(Math.min(...sizes));
  let high = Math.log(Math.max(...sizes));
  const short = shortOf(sizes);
  if (short > 0) {
    low -= short / 2;
    high += short / 2;
  }
  const inner = height - INSET.top - INSET.bottom;
  return {
    down: (of) => INSET.top + ((high - Math.log(of)) / (high - low)) * inner,
    sizeAt: (y) => Math.exp(high - ((y - INSET.top) / inner) * (high - low)),
    fall: (high - low) / inner,
  };
}

/**
 * How far up and down the plot the ranges of others count for its width at a height, in px, where
 * there are as many parts as `CROWD`. Fewer say too little for a bend: they count from further off.
 */
const NEAR = 40;
const CROWD = 50;
/** The curve is worked out at every so many px, and is straight in between. */
const STEP = 4;
/**
 * How far a width may lean from what chance does as the sizes shrink, which is to grow with their
 * root: from not growing at all to growing as fast as they shrink (a half to either side), and a
 * little more where the curve rounds a corner between the two. Two parts of nearly one size may lean
 * any way at all, and carried on to sizes nobody has that would leave the plot.
 */
const LEAN = 0.55;

/**
 * One value for every step from the first point to the last: the mean of those that stand there, and
 * where there are none the straight line between the next ones. A crowd counts no more than the few
 * that way, and a gap is bridged.
 */
function evenly(points: readonly (readonly [y: number, value: number])[]) {
  const steps = new Map<number, number[]>();
  for (const [y, value] of points) {
    const step = Math.round(y / STEP);
    steps.set(step, [...(steps.get(step) ?? []), value]);
  }
  const known = [...steps]
    .map(([step, own]) => ({ step, value: own.reduce((sum, one) => sum + one) / own.length }))
    .sort((a, b) => a.step - b.step);
  return known.flatMap(({ step, value }, at) => {
    const next = known[at + 1] ?? { step: step + 1, value };
    return Array.from({ length: next.step - step }, (_, on) => ({
      y: (step + on) * STEP,
      value: value + ((next.value - value) * on) / (next.step - step),
    }));
  });
}

/**
 * A smooth curve through points that lie a little off each other: at each height the straight line
 * nearest to those around it, no steeper than `steepest` a px, and level where there is only one.
 */
function smooth(
  points: readonly (readonly [y: number, value: number])[],
  steepest: number,
): (y: number) => number {
  const near = NEAR * Math.max(1, CROWD / points.length);
  const even = evenly(points);
  const at = (from: number) => {
    let [weights, offs, values, squares, products] = [0, 0, 0, 0, 0];
    for (const { y, value } of even) {
      const off = y - from;
      const weight = Math.exp(-((off / near) ** 2) / 2);
      weights += weight;
      offs += weight * off;
      values += weight * value;
      squares += weight * off * off;
      products += weight * off * value;
    }
    const [off, value] = [offs / weights, values / weights];
    const spread = squares / weights - off * off;
    // Points on nearly one height don't say which way the curve leans.
    const slope = (products / weights - off * value) / (spread + STEP * STEP);
    return value - Math.min(steepest, Math.max(-steepest, slope)) * off;
  };
  const known = new Map<number, number>();
  const knownAt = (step: number) => {
    if (!known.has(step)) known.set(step, at(step * STEP));
    return known.get(step)!;
  };
  return (y) => {
    const step = Math.floor(y / STEP);
    return knownAt(step) + (knownAt(step + 1) - knownAt(step)) * (y / STEP - step);
  };
}

/** What chance allows, drawn as one ground. */
export type Ground = {
  /** At a height of the plot, from the others' rate to either side. */
  at: (y: number) => { low: number; high: number };
  /** The heights at which it leaves its curve, or comes back to it. */
  bends: readonly number[];
};

/** Parts closer than this down the plot share one width of the ground. */
const TOGETHER = 4;

/** A width of nought has no logarithm: this is as good as none. */
const NONE = 1e-9;

/**
 * The ground of chance, drawn from the ranges the caller gave. It has to be smooth, since every part
 * has a range of its own, a little off its neighbour's; and it has to be true, since a part within
 * chance must not stand outside of it, nor the other way round. So to each side it is one curve, as
 * near to all the ranges as it gets, and leaves it only where a part would stand on the wrong side,
 * and just as far as that.
 *
 * What the curve is fitted to is not the width of a range but the width times the root of the size,
 * which chance leaves about the same however many were counted. It follows a caller whose ranges do
 * something else: who asks for a least distance as well has a ground that goes straight up where
 * chance would be narrower than that.
 */
export function groundOf(
  parts: readonly Judged[],
  { down, sizeAt, fall }: Heights,
  stops = true,
): Ground {
  const sorted = [...parts].sort((a, b) => b.part.of - a.part.of);
  // A rate that can't be below nought has no ground there either: where the caller's ranges stop at
  // nought, so does it. Not where nothing may be measured (`stops`): that edge is a known rate.
  const isShare = stops && parts.every(({ rate, others, low }) => rate >= 0 && others + low >= 0);
  const floor = isShare ? -Math.max(...parts.map(({ others }) => others)) : -Infinity;

  /** By their logarithms, as a width is never below nought. */
  const scaled = (width: number, of: number) => Math.log(Math.max(NONE, width) * Math.sqrt(of));
  const curve = (sign: 1 | -1) => {
    const widths = sorted.map((held) => ({
      of: held.part.of,
      width: sign === 1 ? held.high : -held.low,
      // Cut off at nought, it doesn't say how far chance would go.
      whole: sign === 1 || !isShare || held.others + held.low > NONE,
    }));
    const told = [
      widths.filter(({ width, whole }) => width > 0 && whole),
      widths.filter(({ width }) => width > 0),
      widths,
    ].find((some) => some.length > 0)!;
    return smooth(
      told.map(({ of, width }) => [down(of), scaled(width, of)]),
      LEAN * fall,
    );
  };
  const [highs, lows] = [curve(1), curve(-1)];

  type Knot = { from: number; to: number; low: number; high: number };
  const knots: Knot[] = [];
  let run: Judged[] = [];
  const close = () => {
    if (run.length === 0) return;
    /** How far the curve has to be left here, so that each of them stands on its own side. */
    const off = (sign: 1 | -1) => {
      const side = sign === 1 ? highs : lows;
      const beyond = (held: Judged, by = 1) =>
        scaled(sign * held.gap * by, held.part.of) - side(down(held.part.of));
      const out = run.filter((held) => held.stand === (sign === 1 ? "more" : "less"));
      const most = Math.min(0, ...out.map((held) => beyond(held, 0.999)));
      const least = run.filter((held) => !out.includes(held)).map((held) => beyond(held));
      return Math.max(most, ...least);
    };
    const [from, to] = [down(run[0]!.part.of), down(run.at(-1)!.part.of)];
    knots.push({ from, to, low: off(-1), high: off(1) });
    run = [];
  };
  for (const held of sorted) {
    if (run.length > 0 && down(held.part.of) - down(run[0]!.part.of) > TOGETHER) close();
    run.push(held);
  }
  close();

  const isBent = ({ low, high }: Knot) => low !== 0 || high !== 0;
  const bends = knots
    .filter((knot, at) => [knots[at - 1], knot, knots[at + 1]].some((one) => one && isBent(one)))
    .flatMap(({ from, to }) => [from, to]);
  const at: Ground["at"] = (y) => {
    const next = knots.findIndex(({ to }) => to >= y);
    const [before, after] =
      next === -1 ? [knots.at(-1)!, knots.at(-1)!] : [knots[Math.max(0, next - 1)]!, knots[next]!];
    const way =
      before === after || y >= after.from ? 1 : (y - before.to) / (after.from - before.to);
    const root = Math.sqrt(sizeAt(y));
    const between = (side: "low" | "high") => {
      const own = (side === "high" ? highs : lows)(y);
      return Math.exp(own + before[side] + (after[side] - before[side]) * way) / root;
    };
    return { low: Math.max(floor, -between("low")), high: between("high") };
  };
  return { at, bends };
}

/** How large the disc of a part is: its area is what the part is worth, to the most of them all. */
export function discSizes(parts: readonly Outside[]): number[] {
  const most = Math.max(0, ...parts.map(({ worth }) => Math.abs(worth ?? 0)));
  return parts.map(({ worth, part }) => {
    const size = most === 0 ? 0 : Math.sqrt(Math.abs(worth ?? 0) / most) * LARGEST;
    // Even, so its middle is on a whole px, where the names' lines have theirs.
    return Math.max(part.incomplete ? DASHED : SMALLEST, 2 * Math.round(size / 2));
  });
}

/** A mark of the plot: `x` a share of its width, `y` and `size` in px. */
export type Spot = { key: string; x: number; y: number; size: number };
export type PlotDot = Spot & { held: Judged };
export type PlotDisc = Spot & {
  held: Outside;
  /** Another disc may reach into it: it takes an edge of the ground, so that the two stay two. */
  meets: boolean;
  /** It may cover the others' line, which is then seen through it, so that its side is. */
  crosses: boolean;
};

/**
 * What a name's label says, for its room; an amount left out is empty. On the first one the amount
 * stands over the name: large, with its unit and over the rate where there is room, else by itself.
 * A wide plot that has no place for so much writes the first one like the others: without its rate,
 * which the list under the plot then has.
 */
export type LabelWords = { amount: string; unit: string; name: string; rate: string };
/**
 * Where a label stands: its middle, in px down the plot, or on a thread the edge that hangs on it, and
 * how high it is at the most. `cut`: its name may need more lines than it gets. `first`: it is written
 * as the first one's, large and over its rate.
 */
export type Label = {
  y: number;
  cut: boolean;
  high: number;
  first: boolean;
  thread?: NameThread;
};
export type TierLayout = {
  /** The two margins beside the plot. */
  left: number;
  right: number;
  /** By key. A part without a label here has no room for one. */
  labels: ReadonlyMap<string, Label>;
  /** The marks of the scale that have room, by their value. */
  ticks: ReadonlySet<number>;
  /** The word that says what is measured has room at the scale's end; else it stands under it. */
  measure: boolean;
};

export type PlotLayout = {
  axis: RowAxis;
  height: number;
  /** The ground's outline: a share of the width, and px down. */
  ground: readonly (readonly [x: number, y: number])[];
  dots: readonly PlotDot[];
  /** In the order the parts are ranked in. */
  discs: readonly PlotDisc[];
  /**
   * The marks of the scale: round distances from the others, which are nought. `x` is a share of the
   * width, also past its ends, and `aside` how many px beside it the words stand. Where there is no
   * scale they are the two sides, -1 and 1.
   */
  ticks: readonly { value: number; x: number; aside: number }[];
  tiers: readonly TierLayout[];
};

/**
 * The sizes of the words, `[font, line]` in px, as `outlier-plot.tsx` sets them: `text-lg`, `text-sm`
 * and `text-xs` of the type scale (a test compares the two), each with a line of its own.
 */
export const TYPE = {
  large: { amount: [20, 28], name: [13.5, 20], rate: [12, 20] },
  small: { amount: [13.5, 20], name: [12, 16], rate: [0, 0] },
} as const;
/** Between an amount and the name after it. */
const BESIDE = 8;
/** The most lines a name takes before it is cut; the readout and the list have it whole. */
export const MOST_LINES = 3;

type Measured = ReturnType<typeof measure>;

/** How much room a label needs: on one line, at the least, and how high it is in a given room. */
function measure({ amount, unit, name, rate }: LabelWords, first: boolean, large: boolean) {
  const type = large ? TYPE.large : TYPE.small;
  const [size, line] = type.name;
  const wanted = roomFor(name, size, large ? 1 : 2, Infinity);
  const needed = (room: number) => linesIn(name, size, room);
  const lines = (room: number) => Math.min(MOST_LINES, needed(room));
  if (first) {
    const top = textWidthAtMost(large && unit ? `${amount} ${unit}` : amount, type.amount[0]);
    const fixed = Math.max(top, textWidthAtMost(rate, type.rate[0]));
    return {
      first,
      whole: Math.max(fixed, textWidthAtMost(name, size)),
      least: Math.max(LEAST, fixed),
      wanted: (most: number) => Math.max(LEAST, fixed, Math.min(most, wanted)),
      height: (room: number) => type.amount[1] + lines(room) * line + type.rate[1],
      isCut: (room: number) => needed(room) > MOST_LINES,
    };
  }
  // Where there is room the amount stands before the name; else the list says it.
  const before = large && amount ? textWidthAtMost(amount, size) + BESIDE : 0;
  return {
    first,
    whole: before + textWidthAtMost(name, size),
    least: before + LEAST,
    wanted: (most: number) => before + Math.max(LEAST, Math.min(most - before, wanted)),
    height: (room: number) => lines(room - before) * line,
    isCut: (room: number) => needed(room - before) > MOST_LINES,
  };
}

type LayoutOptions = {
  height: number;
  /** The words of a part that stands outside, plain, as wide as they are drawn. */
  wordsOf: (held: Outside, first: boolean) => LabelWords;
  /** The word under the line in the middle, the one at the scale's end, and how a tick is written. */
  middle: string;
  measure: string;
  /**
   * Left out, nothing may tell how far it is from one place to another, so there are no marks either:
   * they stand at round distances. The words of the two `sides` stand there instead, beside the middle.
   * The ground then stops nowhere, and the parts are to come with ranges that don't (`unstopped`).
   */
  tick?: (value: number) => string;
  sides?: readonly [lower: string, higher: string];
};

/** The font size of the scale's words. */
const SCALE = 12;

/** The plot of the parts that can be judged: one at the least. In the order they are ranked in. */
export function plotLayout(
  parts: readonly Judged[],
  { height, wordsOf, middle, measure: what, tick, sides }: LayoutOptions,
): PlotLayout {
  const heights = heightsOf(
    parts.map(({ part }) => part.of),
    height,
  );
  const { at: groundAt, bends } = groundOf(parts, heights, tick !== undefined);
  const ends = [groundAt(0), groundAt(height)].flatMap(({ low, high }) => [
    low * 1.12,
    high * 1.12,
  ]);
  // Where every rate is the others' and none has a range (nobody complained anywhere) there is
  // nothing to measure: the others' line stands in the middle, without a scale of billionths.
  const isFlat = parts.every((held) =>
    [held.gap, held.low, held.high].every((value) => Math.abs(value) <= NONE),
  );
  const axis = rowAxis(isFlat ? [-1, 1] : [...parts.map(({ gap }) => gap), ...ends], 0.04);

  const rows = [
    ...Array.from({ length: Math.ceil(height / 8) + 1 }, (_, at) => Math.min(height, at * 8)),
    ...bends,
  ].sort((a, b) => a - b);
  const side = (of: "low" | "high") => outline(rows, (y) => groundAt(y)[of]);
  const ground = [...side("low"), ...side("high").reverse()].map(
    ([value, y]) => [axis.at(value), y] as const,
  );

  const outside = parts.filter(isOutside);
  const sizes = discSizes(outside);
  const place = <H extends Judged>(held: H) => ({
    held,
    key: held.key,
    x: axis.at(held.gap),
    y: Math.round(heights.down(held.part.of)),
  });
  const placed = apart(
    outside.map((held, at) => ({ ...place(held), size: sizes[at]! })),
    (disc, y) => {
      const { low, high } = groundAt(y);
      return disc.held.gap < low || disc.held.gap > high;
    },
  );
  const discs = placed.map((disc) => ({
    ...disc,
    crosses: Math.abs(disc.x - axis.at(0)) * TIERS[0].plot < disc.size / 2,
    meets: placed.some(
      (other) =>
        other !== disc &&
        Math.hypot((other.x - disc.x) * TIERS[1].plot, other.y - disc.y) <
          (other.size + disc.size) / 2 + 2,
    ),
  }));
  const dots = parts
    .filter((held) => !isOutside(held))
    .map((held) => ({ ...place(held), size: parts.length > 100 ? 5 : 6 }));

  const step = niceStep(axis.domain[1] - axis.domain[0], 4);
  const marks = (isFlat || !tick ? [0] : Array.from({ length: 21 }, (_, at) => (at - 10) / 2))
    .map((steps) => ({ steps, value: steps * step, x: share(steps * step, axis.domain) }))
    .map(({ steps, value, x }) => ({
      value,
      x,
      aside: 0,
      // Past the plot's ends, and between two whole steps, only where a phone needs one (`scaleIn`).
      spare: !Number.isInteger(steps) || x < 0 || x > 1,
      width: textWidthAtMost(value === 0 || !tick ? middle : tick(value), SCALE),
    }));
  // Without a scale the two sides are named right beside the middle, as over an `OutlierList`.
  const named = (tick || isFlat ? [] : (sides ?? [])).map((word, at) => {
    const [way, width] = [at === 0 ? -1 : 1, textWidthAtMost(word, SCALE)];
    const aside = way * (marks[0]!.width / 2 + 2 * GAP + width / 2);
    return { value: way, x: axis.at(0), aside, spare: false, width };
  });
  const ticks = [...marks, ...named];
  const labelsFor = (large: boolean) =>
    outside.map((held, at) => measure(wordsOf(held, at === 0), at === 0, large));
  const labelsOf = { large: labelsFor(true), small: labelsFor(false) };
  const edge = (y: number) => {
    const { low, high } = groundAt(y);
    return { low: axis.at(low), high: axis.at(high) };
  };
  const tiers = TIERS.map((tier, at): TierLayout => {
    const labels = labelsOf[tier.large ? "large" : "small"];
    /** How wide a margin has to be beside a plot this wide, and at the most is. */
    const margin = (side: Direction, plot: number, most: number) => {
      const half = textWidthAtMost(middle, SCALE) / 2;
      const nought = axis.at(0) * plot;
      const needed = discs.flatMap((disc, at) => {
        if (disc.held.stand !== side) return [];
        const beyond = (side === "more" ? 1 - disc.x : disc.x) * plot;
        const wanted = labels[at]!.wanted(most + beyond - disc.size / 2 - GAP);
        return [Math.ceil(wanted + disc.size / 2 + GAP - beyond)];
      });
      const middleOver = Math.ceil(half - (side === "more" ? plot - nought : nought));
      return Math.min(most, Math.max(LARGEST / 2, middleOver, ...needed));
    };
    // First beside the narrowest plot. What one side leaves the other may have; and what both leave
    // makes the plot wider, which needs less beside it again.
    const spare = tier.from - tier.plot;
    const fair = spare / 2;
    let [left, right] = [margin("less", tier.plot, fair), margin("more", tier.plot, fair)];
    if (left < fair) right = margin("more", tier.plot, spare - left);
    else if (right < fair) left = margin("less", tier.plot, spare - right);
    const wider = tier.from - left - right;
    [left, right] = [margin("less", wider, left), margin("more", wider, right)];
    const plot = tier.from - left - right;
    const widest = (TIERS[at + 1]?.from ?? WIDEST) - left - right;

    const found = new Map<string, Label>();
    /** The names that stand already, by side, and in what form. */
    const names: Record<Direction, (NamePlace & { label: Measured })[]> = { more: [], less: [] };
    /** How much room there is from `begins` px beside a disc's middle to the figure's edge. */
    const roomFrom = ({ x, held: { stand } }: PlotDisc, begins: number) =>
      stand === "more" ? (1 - x) * plot + right - begins : x * plot + left - begins;
    const standsBeside = (disc: PlotDisc, label: Measured) => {
      const begins = disc.size / 2 + GAP;
      const room = roomFrom(disc, begins);
      if (room < label.least) return false;
      const { whole, first } = label;
      const high = label.height(room);
      const half = Math.ceil(high / 2);
      const [, line] = (tier.large ? TYPE.large : TYPE.small).name;
      const side = names[disc.held.stand];
      const y = standFor({ begins, whole, half, line }, disc, {
        height,
        discs,
        names: side,
        plot,
        widest,
        edge,
      });
      if (y === null) return false;
      side.push({ disc, label, begins, whole, top: y - half, bottom: y + half });
      found.set(disc.key, { y, high, first, cut: label.isCut(room) });
      return true;
    };
    const hangs = (disc: PlotDisc, label: Measured) => {
      const { stand } = disc.held;
      const outwards = outwardsOn(stand);
      const place = onThread(
        { ...label, disc },
        {
          discs,
          names: names[stand],
          outwards,
          ground: (y) => outwards(edge(y)[stand === "more" ? "high" : "low"]),
          margin: stand === "more" ? right : left,
          plot,
          widest,
          height,
        },
      );
      if (!place) return false;
      names[stand].push({ ...place, label });
      const { begins, top, bottom, thread } = place;
      found.set(disc.key, {
        y: thread.up ? bottom : top,
        high: bottom - top,
        first: label.first,
        cut: label.isCut(roomFrom(disc, begins)),
        thread,
      });
      return true;
    };
    const nameless = discs
      .map((disc, at) => ({ disc, label: labels[at]! }))
      .filter(({ disc, label }) => !standsBeside(disc, label));
    // Only in a wide plot, whose names say all of it: under a narrow one the list stands anyway.
    for (const { disc, label } of tier.large ? nameless : []) {
      if (hangs(disc, label) || !label.first) continue;
      // The first one, too large for any place, is written like the others.
      const plain = measure(wordsOf(disc.held, false), false, true);
      if (!standsBeside(disc, plain)) hangs(disc, plain);
    }
    // One that would now read as another disc's hangs on a thread as well, where it can. Then the next
    // one may read as its disc's.
    const rehang = (disc: PlotDisc) => {
      const { stand } = disc.held;
      const side = names[stand];
      const own = side.find((name) => name.disc === disc && !name.thread);
      if (!own || !isMisread(own, { names: side, outwards: outwardsOn(stand), plot, widest }))
        return false;
      names[stand] = side.filter((name) => name !== own);
      if (hangs(disc, own.label)) return true;
      names[stand] = side;
      return false;
    };
    while (discs.some(rehang));
    return {
      left,
      right,
      labels: found,
      ...scaleIn({ left, right, plot, widest }, ticks, textWidthAtMost(what, SCALE)),
    };
  });

  return {
    axis,
    height,
    ground,
    dots,
    discs,
    ticks: ticks.filter(({ value }) => tiers.some(({ ticks }) => ticks.has(value))),
    tiers,
  };
}

/**
 * One side of the ground, from the top down. Where it stops at a rate of nought it has a corner,
 * which is drawn at its own height and not at the next one that happens to be asked for.
 */
function outline(rows: readonly number[], at: (y: number) => number): [value: number, y: number][] {
  const points = rows.map((y): [number, number] => [at(y), y]);
  const stop = points.at(-1)![0];
  const first = points.findIndex(([value]) => value === stop);
  if (first <= 0 || first === points.length - 1) return points;
  let [free, held] = [points[first - 1]![1], points[first]![1]];
  while (held - free > 0.05) {
    const between = (free + held) / 2;
    if (at(between) === stop) held = between;
    else free = between;
  }
  return points.toSpliced(first, 0, [stop, held]);
}

/** How far a disc that covers another one is moved off it, at the most. */
const NUDGE = 6;

/**
 * Discs on nearly the same spot, moved apart until both are seen: the one that is worth less goes a
 * few px up or down, where the plot says how many it was counted on and a few more change nothing
 * that could be read. Never across, and never onto the ground (`isClear`).
 */
function apart<S extends Spot>(discs: readonly S[], isClear: (disc: S, y: number) => boolean): S[] {
  const placed: S[] = [];
  for (const disc of discs) {
    const spot = (y: number) =>
      placed.every((other) => {
        const least = Math.min(NUDGE, other.size / 2);
        return Math.hypot((other.x - disc.x) * TIERS[1].plot, other.y - y) >= least;
      });
    const ways = Array.from({ length: NUDGE * 2 + 1 }, (_, at) =>
      at % 2 === 0 ? at / 2 : -(at + 1) / 2,
    );
    const y = ways.map((way) => disc.y + way).find((to) => spot(to) && isClear(disc, to));
    placed.push(y === undefined ? disc : { ...disc, y });
  }
  return placed;
}

/** A place of the plot as a share of its width, from the far end of a side outwards. */
const outwardsOn = (side: Direction) => (x: number) => (side === "more" ? x : 1 - x);

/** A label to stand beside its disc: where it begins, as wide as it can get, and half as high as it is. */
type Beside = Pick<NamePlace, "begins" | "whole"> & {
  half: number;
  /** How high one of its lines is, and of every other name. */
  line: number;
};

/** Discs as near to each other as this, across, could each be the one a name stands beside. */
const COLUMN = 24;

/**
 * Where a label stands beside its disc: as near its middle as the others let it, or null where that
 * is too far from it. Text lies on nothing: not on another label, not on a disc further out, not on
 * the ground of chance.
 */
function standFor(
  { begins, whole, half, line }: Beside,
  disc: PlotDisc,
  {
    height,
    discs,
    names,
    plot,
    widest,
    edge,
  }: {
    height: number;
    discs: readonly PlotDisc[];
    /** The names that stand on its side already. */
    names: readonly NamePlace[];
    plot: number;
    widest: number;
    edge: (y: number) => { low: number; high: number };
  },
): number | null {
  const more = disc.held.stand === "more";
  const outwards = outwardsOn(disc.held.stand);
  const start = outwards(disc.x) * plot + begins;
  const inTheWay = discs.filter((other) => {
    if (other === disc) return false;
    const [middle, half] = [outwards(other.x) * plot, other.size / 2 + CLEAR];
    // One further out moves away from its start as the plot grows, one further in from its words.
    return (
      middle - half < start + whole &&
      (outwards(other.x) > outwards(disc.x) || middle + half > start)
    );
  });
  const beside = names.filter((other) => {
    const from = outwards(other.disc.x) * plot + other.begins;
    return from < start + whole + GAP && start < from + other.whole + GAP;
  });
  // Every line of a name is nearer to its own disc than to another one in the same column; two that
  // meet are one place, where the name can only stand beside both.
  const column = discs.filter(
    (other) =>
      Math.abs(other.x - disc.x) * plot < COLUMN &&
      Math.abs(other.y - disc.y) >= (other.size + disc.size) / 2,
  );
  const isOwn = (y: number) => {
    const reach = half - line / 2;
    return [y - reach, y + reach].every((at) =>
      column.every((other) => Math.abs(at - disc.y) < Math.abs(at - other.y)),
    );
  };
  const isFree = (y: number) => {
    if (y - half < CLEAR || y + half > height - CLEAR || !isOwn(y)) return false;
    const letters = half - LEADING;
    if (inTheWay.some((other) => Math.abs(other.y - y) < letters + other.size / 2 + CLEAR))
      return false;
    const isTight = beside.some(({ top, bottom }) => {
      // Two names of one line each may stand closer than one that has several lines.
      const apart = Math.max(2 * half, bottom - top) > line ? APART : CLEAR;
      return top < y + half + apart && y - half < bottom + apart;
    });
    if (isTight) return false;
    // The ground grows with the plot, what parts a label from its disc does not: so it is judged at the
    // widest plot.
    const over = Math.max(
      ...linesDown(y - letters, Math.min(height, y + letters)).map((at) => {
        const { low, high } = edge(at);
        return (more ? high - disc.x : disc.x - low) * widest;
      }),
    );
    return over <= disc.size / 2 + GAP - CLEAR;
  };
  const most = disc.size / 2 + ASIDE;
  for (let aside = 0; aside <= most; aside++) {
    if (isFree(disc.y - aside)) return disc.y - aside;
    if (isFree(disc.y + aside)) return disc.y + aside;
  }
  return null;
}

/**
 * The scale under the plot: the middle one, then the outermost marks and those between, each where it
 * has room, and last the word at its end. On a phone no mark may have any beside the middle one: then
 * the nearest of the spare ones stands there, half a step on or past the plot's end, under the names,
 * so that there is a measure.
 */
function scaleIn(
  { left, right, plot, widest }: { left: number; right: number; plot: number; widest: number },
  ticks: readonly { value: number; x: number; aside: number; spare: boolean; width: number }[],
  what: number,
): Pick<TierLayout, "ticks" | "measure"> {
  // Everything moves in a straight line as the plot grows: what is clear at both ends of the tier's
  // widths is clear between them.
  const at = [plot, widest];
  type Word = (plot: number) => { from: number; to: number };
  const taken: Word[] = [];
  const take = (word: Word) => {
    const fits = at.every((plot) => {
      const { from, to } = word(plot);
      if (from < -left || to > plot + right) return false;
      return taken.every((other) => other(plot).from > to + GAP || other(plot).to < from - GAP);
    });
    if (fits) taken.push(word);
    return fits;
  };
  const shown = new Set<number>();
  const show = ({ value, x, aside, width }: (typeof ticks)[number]) => {
    const middle = (plot: number) => x * plot + aside;
    if (take((plot) => ({ from: middle(plot) - width / 2, to: middle(plot) + width / 2 })))
      shown.add(value);
  };
  const outwards = ticks.toSorted((a, b) => Math.abs(a.value) - Math.abs(b.value));
  show(outwards[0]!);
  for (const tick of outwards.slice(1).reverse()) if (!tick.spare) show(tick);
  for (const tick of outwards) if (tick.spare && shown.size < 2) show(tick);
  return {
    ticks: shown,
    measure: take((plot) => ({ from: plot + right - what, to: plot + right })),
  };
}

/**
 * The mark a pointer means: the one whose edge is nearest, within `reach` px of it, so a small one
 * among many can be hit and two that overlap are told apart. `at` is in px from the plot's corner.
 */
export function markNear<S extends Spot>(
  marks: readonly S[],
  at: { x: number; y: number },
  plot: number,
  reach: number,
): S | null {
  let near: S | null = null;
  let least = Infinity;
  for (const mark of marks) {
    const middle = Math.hypot(mark.x * plot - at.x, mark.y - at.y);
    const away = middle - mark.size / 2;
    // Inside two at once the smaller one is meant: the larger has room elsewhere.
    const rank = away <= 0 ? -1 / mark.size : away;
    if (away <= reach && rank < least) [near, least] = [mark, rank];
  }
  return near;
}
