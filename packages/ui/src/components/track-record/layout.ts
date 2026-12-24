/**
 * Where everything of a `TrackRecord` stands: the axis all rows share, the marks of each row, how high
 * a row has to be and which figures of the scale have room.
 *
 * It is worked out on the server for a few widths of the plot (`TIERS`), each for the narrowest the
 * figure is drawn at there, and `track-record.css` takes the one that fits. A mark stands at its value,
 * which is a share of the width; wider than its tier the marks only stand further apart, so what does
 * not touch there never does. Pure and server-safe.
 */
import { pct, type RowAxis, rowAxis } from "@/internal/chart/row-axis";
import { niceStep } from "@/internal/chart/scale";
import { textWidthAtMost } from "@/internal/text-width";

import { type JudgedKind, type Placed, placed, type TrackRecordChance } from "./judge";

/**
 * From which width of the figure (in rem) a layout is taken, the narrowest its plot is there (in px),
 * and how large the marks of a try that moved something may be, the largest first.
 */
export const TIERS = [
  { name: "a", from: 0, plot: 240, discs: [10, 8] },
  { name: "b", from: 19.5, plot: 312, discs: [10, 8] },
  { name: "c", from: 48.5, plot: 456, discs: [12, 10, 8] },
] as const;

/** More marks over each other than this, and they stand in columns; more still, and all are smaller. */
const LANES = 5;
/** Between two marks, and between a mark and the edge of the ground, in px. */
const GAP = 2;
/** The most a mark is moved sideways from its value: half of the largest and the gap, in px. */
const FARTHEST = 12 / 2 + GAP;
/** What a row is higher than its marks, in px. */
const AROUND = 12;
/**
 * One value behind a break: how high its line is, what its sign and the gaps between take, and the
 * least plot, in px, that is left when its figure stands beside it.
 */
export const BEYOND = { height: 22, signs: 30, plot: 80 };
/** The least room between two figures of the scale, and between the last one and the unit, in px. */
const APART = 10;
const SPACE = 4;
/** How far the outermost figure may reach past the plot, in px. */
const PAST = 6;

const sizeOf = (outcome: Placed["outcome"], disc: number) =>
  ({ worked: disc, worse: disc, chance: 6, few: 8, open: 10 })[outcome];

/** A share of the plot's width and some px beside it. */
export type Point = { at: number; px: number };
/** Where something stands across the plot: at a point, but not left of `least` nor right of `most`. */
export type Across = Point & { least?: Point; most?: Point };

const pointIn = ({ at, px }: Point, width: number) => at * width + px;
/** The place in px in a plot this wide. Where the two limits cross, the left one holds, as in CSS. */
export const acrossIn = ({ least, most, ...point }: Across, width: number) =>
  Math.max(
    least ? pointIn(least, width) : -Infinity,
    Math.min(most ? pointIn(most, width) : Infinity, pointIn(point, width)),
  );

const pointCss = ({ at, px }: Point) =>
  px === 0 ? pct(at) : `${pct(at)} ${px < 0 ? "-" : "+"} ${Math.round(Math.abs(px) * 10) / 10}px`;
/** The same place in CSS, for every width; a `point` is a percentage unless told otherwise. */
export function acrossCss({ least, most, ...own }: Across, point = pointCss): string {
  if (least && most) return `clamp(${point(least)}, ${point(own)}, ${point(most)})`;
  if (least) return `max(${point(least)}, ${point(own)})`;
  return most ? `min(${point(most)}, ${point(own)})` : `calc(${point(own)})`;
}

/** A mark of a row: where its middle stands, and how wide it is, in px. */
export type Spot = {
  x: number;
  size: number;
  /** It gives way to the others: a try that is not judged moves none that is. */
  aside?: boolean;
};

/** How far apart the lanes are these marks stand in, in px. */
const laneOf = (spots: readonly { size: number }[]) =>
  Math.max(0, ...spots.map(({ size }) => size)) + GAP;

/**
 * How far each mark steps aside, up or down in px, so that all of them can be counted. There are
 * lanes; a mark stands in the first one and leaves it only where it would touch another. Sideways none
 * is moved. The lanes in use stand round the row's middle. Up to three, only those of the judged marks
 * do, and with `onLine` the first one, which most stand in, stays on it: so one mark that steps aside
 * does not take the others along.
 */
export function swarm(spots: readonly Spot[], { onLine = false } = {}): number[] {
  const lane = laneOf(spots);
  const at = spots.map(() => 0);
  const taken = new Map<number, Spot[]>();
  const touches = (to: number, { x, size }: Spot) =>
    taken.get(to)?.some((other) => Math.abs(other.x - x) < (other.size + size) / 2 + GAP);
  const order = spots
    .map((spot, index) => ({ spot, index }))
    .sort((a, b) => Number(a.spot.aside ?? 0) - Number(b.spot.aside ?? 0) || a.spot.x - b.spot.x);
  for (const { spot, index } of order) {
    // 0, up, down, two up, two down …
    let to = 0;
    while (touches(to, spot)) to = to < 0 ? -to : -to - 1;
    taken.set(to, [...(taken.get(to) ?? []), spot]);
    at[index] = to;
  }
  const middle = (lanes: readonly number[]) => (Math.min(...lanes) + Math.max(...lanes)) / 2;
  const firm = at.filter((_, index) => !spots[index]!.aside);
  const few = Math.max(...at) - Math.min(...at) < 3;
  const off = few && onLine ? 0 : middle(few && firm.length > 0 ? firm : at);
  return at.map((lanes) => (lanes - off) * lane);
}

/** A mark as one tier draws it. */
export type Mark = {
  key: string;
  size: number;
  x: Across;
  /** Up or down from the row's middle, in px. */
  y: number;
  /** How much of the line of the usual is left out under it, in px: none where it stands beside it. */
  cut: number;
};

/** How high a row's marks are together, in px. */
const heightOf = (marks: readonly Mark[]) =>
  2 * Math.max(0, ...marks.map(({ y, size }) => Math.abs(y) + size / 2));

type Ground = { from: number; to: number };

/**
 * The marks of one row, each at its value. One so close to the edge of the ground that it would lie on
 * it steps off it, by its own half and 2px at the most, so there is no doubt on which side it is. What
 * lies on the ground and what lies on either side of it is spread out by itself. Too many near one
 * value stand in columns, as long as none of them is moved further than that.
 */
function marksOf(
  tries: readonly Placed[],
  { axis, ground, disc, width }: { axis: RowAxis; ground: Ground; disc: number; width: number },
): Mark[] {
  const zoned = tries.map(({ outcome, tried, ...one }) => {
    const at = axis.at(tried.value);
    const zone = at < ground.from ? "below" : at > ground.to ? "above" : "within";
    return { ...one, at, zone, outcome, size: sizeOf(outcome, disc) } as const;
  });
  // On a ground hardly wider than a mark there is no room to stay clear of both its edges, nor to
  // keep the three apart: what lies on it stands at its value.
  const narrow =
    (ground.to - ground.from) * width < laneOf(zoned.filter(({ zone }) => zone === "within")) + GAP;
  const spots = zoned.map(({ key, at, zone, outcome, size }) => {
    const off = size / 2 + GAP;
    const held = {
      below: { most: { at: ground.from, px: -off } },
      within: narrow
        ? {}
        : { least: { at: ground.from, px: off }, most: { at: ground.to, px: -off } },
      above: { least: { at: ground.to, px: off } },
    }[zone];
    const x: Across = { at, px: 0, ...held };
    return { key, size, zone, x, aside: outcome === "open" || outcome === "few" };
  });
  const usual = axis.at(0) * width;

  const spread = (group: typeof spots, onLine = false): Mark[] => {
    const lane = laneOf(group);
    const places = group.map(({ x, size, aside }) => ({ x: acrossIn(x, width), size, aside }));
    const y = swarm(places, { onLine });
    return group.map(({ key, size, x }, index) => ({
      key,
      size,
      x,
      y: y[index]!,
      cut: Math.abs(places[index]!.x - usual) < size / 2 + GAP ? lane : 0,
    }));
  };

  if (narrow) return spread(spots);

  return (["below", "within", "above"] as const).flatMap((zone) => {
    const group = spots.filter((spot) => spot.zone === zone);
    const onLine = zone === "within";
    const marks = spread(group, onLine);
    if (new Set(marks.map(({ y }) => y)).size <= LANES) return marks;
    const column = columnsIn(zone, {
      ground: { from: ground.from * width, to: ground.to * width },
      usual,
      lane: laneOf(group),
    });
    // Moved by px and not to a share, so that it is no more on a wider plot.
    const moved = group.map(({ x, ...spot }) => {
      const at = x.at * width;
      return { ...spot, x: { at: x.at, px: column(at) - at } };
    });
    return moved.some(({ x }) => Math.abs(x.px) > FARTHEST) ? marks : spread(moved, onLine);
  });
}

/**
 * The columns a crowded side of a row falls into, a `lane` apart or a little more, all in px. On the
 * ground they are counted from the usual, so that a nought stays on its line, and end clear of both
 * edges; beside it from the edge.
 */
function columnsIn(
  zone: "below" | "within" | "above",
  { ground: { from, to }, usual, lane }: { ground: Ground; usual: number; lane: number },
): (x: number) => number {
  if (zone !== "within") {
    const [edge, side] = zone === "below" ? [from, -1] : [to, 1];
    const off = lane / 2 + 1;
    return (x) => edge + side * (Math.floor((side * (x - edge)) / lane) * lane + off);
  }
  const off = (lane + GAP) / 2;
  const held = (x: number) => Math.min(to - off, Math.max(from + off, x));
  const middle = held(usual);
  return (x) => {
    const end = x < middle ? from + off : to - off;
    const steps = Math.floor(Math.abs(end - middle) / lane);
    if (steps === 0) return middle;
    const step = (end - middle) / steps;
    return middle + Math.round((held(x) - middle) / step) * step;
  };
}

/**
 * Up to which value the scale runs. One try far beyond all the others would press them into a corner,
 * so it stands behind a break in the axis with its value beside it. At the most two do; more of them
 * are no exception. What the scale shows anyway, the ground and a little beyond it (`least`), presses
 * nobody.
 */
export function reachOf(values: readonly number[], least = 0): number {
  const sizes = values.map(Math.abs).sort((a, b) => b - a);
  for (const at of [0, 1]) {
    const [most, next] = [sizes[at] ?? 0, sizes[at + 1] ?? 0];
    if (next > 0 && most > Math.max(next, least) * 2.5) return Math.max(next, least);
  }
  return sizes[0] ?? 0;
}

/** What the scale says, as text: a figure of it, the word for the usual, and what is counted. */
export type ScaleWords = {
  tick: (value: number) => string;
  usual: string;
  /** Left out, the figures need no word; it stands after the last one, or over them. */
  unit?: string;
};

/** The scale as one tier draws it. */
export type Scale = {
  /** What the plot leaves free on both sides, in px: for a value behind a break, and for the unit. */
  left: number;
  right: number;
  /** The figures there is room for. */
  ticks: ReadonlySet<number>;
  /** The unit after the last figure; `over` the scale where it has no room there, null without one. */
  unit: Point | "over" | null;
};

const FONT = 12;

/** Which figures of the scale have room in a plot `plot` px wide, and where the unit hangs. */
function scaleIn(
  plot: number,
  {
    axis,
    steps,
    beyond,
    words,
  }: {
    axis: RowAxis;
    /** The figures of the scale as multiples of its step, nought among them. */
    steps: { step: number; from: number; to: number };
    beyond: { left: number; right: number };
    words: ScaleWords;
  },
): Scale {
  const half = (value: number) =>
    textWidthAtMost(value === 0 ? words.usual : words.tick(value), FONT) / 2;
  const unit = words.unit === undefined ? 0 : SPACE + textWidthAtMost(words.unit, FONT);

  /** The scale with every `each`th figure, or undefined where they would touch. */
  const tried = (each: number, hung: boolean): Scale | undefined => {
    const all: number[] = [];
    for (let at = Math.ceil(steps.from / each); at * each <= steps.to; at++)
      all.push(at === 0 ? 0 : at * each * steps.step);
    const last = all.at(-1) ?? 0;
    const end = axis.at(last);
    if (hung && !(last > 0)) return undefined;
    // Where the usual, or the last figure and the unit, don't fit beside the plot, it leaves them room.
    const usual = axis.at(0);
    const left = Math.ceil(
      Math.max(beyond.left, usual < 1 ? (half(0) - PAST - usual * plot) / (1 - usual) : 0),
    );
    const past = half(last) + (hung ? unit : -PAST);
    const wanted = end > 0 ? (past - (1 - end) * (plot - left)) / end : 0;
    const right = Math.ceil(Math.max(beyond.right, wanted));
    if (hung && right > beyond.right && right > plot * 0.3) return undefined;
    const width = plot - left - right;
    const boxes = all
      .map((value) => {
        const x = axis.at(value) * width;
        return { value, from: x - half(value), to: x + half(value) };
      })
      // One that would reach past the start is left out alone.
      .filter(({ value, from }) => value === 0 || from >= -PAST - left);
    if (boxes.some(({ from }, index) => index > 0 && from < boxes[index - 1]!.to + APART))
      return undefined;
    return {
      left,
      right,
      ticks: new Set(boxes.map(({ value }) => value)),
      unit: hung
        ? { at: end, px: half(last) + SPACE }
        : unit > 0 && boxes.length > 1
          ? "over"
          : null,
    };
  };

  for (const hung of unit > 0 ? [true, false] : [false])
    for (let each = 1; each <= Math.max(1, -steps.from, steps.to); each *= 2) {
      const scale = tried(each, hung);
      if (scale) return scale;
    }
  return { ...beyond, ticks: new Set([0]), unit: null };
}

/** A row and its tries that have a place, from the lowest value to the highest. */
export type Row = {
  judged: JudgedKind;
  /** On the axis. */
  marks: readonly Placed[];
  /** Behind a break at the start and at the end, the outermost first. */
  below: readonly Placed[];
  above: readonly Placed[];
};

/** Everything of a row that has a place, as the keys go through it: from low to high. */
export const inOrder = ({ below, marks, above }: Row): Placed[] => [
  ...below,
  ...marks,
  ...above.toReversed(),
];

export type Tier = {
  scale: Scale;
  /** Whether what lies behind a break has its figure beside it; without room its readout says it. */
  figures: boolean;
  /** How large a mark is that worked, or did the contrary. */
  disc: number;
  /** The marks of all rows by their key, and how high each row is, by its kind's key. */
  marks: ReadonlyMap<string, Mark>;
  heights: ReadonlyMap<string, number>;
};

export type Layout = {
  axis: RowAxis;
  ground: Ground;
  rows: readonly Row[];
  /** Every figure of the scale; each tier shows some of them. */
  ticks: readonly number[];
  words: ScaleWords;
  tiers: readonly Tier[];
};

/** The scale leaves room beyond the ground on both sides, so that it never looks like the whole. */
const BESIDE = 1.7;
const AIR = 0.03;

export function layoutOf(
  kinds: readonly JudgedKind[],
  {
    chance,
    words,
    beyondLabel,
    hidden = false,
  }: {
    chance: TrackRecordChance;
    /** The amounts are masked: the scale then names the usual alone. */
    hidden?: boolean;
    /** The words on the scale, given all of its figures. */
    words: (ticks: readonly number[]) => ScaleWords;
    /** What stands beside a value behind a break. */
    beyondLabel: (value: number) => string;
  },
): Layout {
  const valueOf = ({ tried }: Placed) => tried.value;
  const values = kinds.flatMap(({ tries }) => tries.filter(placed).map(valueOf));
  const most = reachOf(values, Math.max(...chance.map(Math.abs)) * BESIDE);
  const rows = kinds.map((judged): Row => {
    const sorted = judged.tries.filter(placed).sort((a, b) => valueOf(a) - valueOf(b));
    return {
      judged,
      below: sorted.filter((one) => valueOf(one) < -most),
      marks: sorted.filter((one) => Math.abs(valueOf(one)) <= most),
      above: sorted.filter((one) => valueOf(one) > most).reverse(),
    };
  });

  const kept = values.filter((value) => Math.abs(value) <= most);
  const axis = rowAxis([...kept, ...chance.map((end) => end * BESIDE)], AIR);
  const ground = axis.span(...chance);

  const [low, high] = axis.domain;
  const step = niceStep(high - low, 6, { integer: values.every(Number.isInteger) });
  const steps = hidden
    ? { step, from: 0, to: 0 }
    : { step, from: Math.ceil(low / step), to: Math.floor(high / step) };
  const ticks = Array.from({ length: steps.to - steps.from + 1 }, (_, index) => {
    const at = steps.from + index;
    return at === 0 ? 0 : at * step;
  });
  const said = words(ticks);

  const tiers = TIERS.map(({ plot, discs }): Tier => {
    const lane = (side: "below" | "above", withFigures: boolean) => {
      const labels = rows.flatMap((row) =>
        row[side].map((one) => (withFigures ? textWidthAtMost(beyondLabel(valueOf(one)), 14) : 0)),
      );
      return labels.length === 0 ? 0 : Math.ceil(BEYOND.signs + discs[0] + Math.max(...labels));
    };
    const figures = plot - lane("below", true) - lane("above", true) >= BEYOND.plot;
    const scale = scaleIn(plot, {
      axis,
      steps,
      beyond: { left: lane("below", figures), right: lane("above", figures) },
      words: said,
    });
    const width = plot - scale.left - scale.right;
    // One size of mark for all rows, and one least height.
    const drawn = (disc: number) =>
      rows.map(({ marks }) => marksOf(marks, { axis, ground, disc, width }));
    const smallest = discs.at(-1)!;
    let [disc, marks]: [number, Mark[][]] = [smallest, []];
    for (disc of discs) {
      marks = drawn(disc);
      if (marks.every((row) => heightOf(row) <= LANES * (disc + GAP))) break;
    }
    const least = Math.min(Math.max(0, ...marks.map(heightOf)), 2 * disc + GAP);
    return {
      scale,
      figures,
      disc,
      marks: new Map(marks.flat().map((mark) => [mark.key, mark])),
      heights: new Map(
        rows.map(({ judged, below, above }, index) => {
          const beyond = Math.max(below.length, above.length);
          const height = Math.max(
            least + AROUND,
            Math.ceil(heightOf(marks[index]!)) + AROUND,
            beyond > 1 ? beyond * BEYOND.height + GAP : 0,
          );
          // Even, so that its middle is a whole px and the marks are sharp.
          return [judged.key, height + (height % 2)];
        }),
      ),
    };
  });
  return { axis, ground, rows, ticks, words: said, tiers };
}
