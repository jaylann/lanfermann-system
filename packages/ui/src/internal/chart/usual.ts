/**
 * A line against its usual level: one line, the quiet level it is held against, and the stretches
 * of it that are more or less than chance explains.
 *
 * The line is one curve, cut and not redrawn: a stretch is a piece of the very cubic the line runs
 * on, so the quiet part and the coloured part share their point and their direction there and meet
 * without a kink. Where the line crosses its usual level inside a stretch, the crossing is solved
 * on the two curves, so the area between them closes in a point.
 *
 * Which stretch is beyond chance is the caller's to say (`Stretch`). Nothing here judges it: a line
 * without a stretch is drawn quiet, however far it runs from its level.
 *
 * What lies between the line and its level is filled in colour over a stretch (`area`). A stretch
 * mostly ends while the line is still on its way back to the level; the rest of that body is then
 * filled as well, on the ground of chance (`ground`, painted with `--color-chance`), so the colour
 * ends at a day inside one body that closes on the level by itself. Without it the area was cut off
 * upright in the open. Paint both opaque (`fill` of `usualPaint`): the coloured part lies on the
 * whole body, and no seam shows between them.
 *
 * Places are shares, as in `path.ts`: x and y from 0 to 1, y downwards, so a smaller y is more.
 * Paths are written into the box of `SIZE` by `SIZE` units. Pure and server-safe.
 */
import { type Curve, fixed, lonePoints, type MaybePoint, type Point, slopesOf } from "./path";
import { extent, known, share } from "./scale";

/** Which side of its usual level a line is on. */
export type Direction = "more" | "less";

/**
 * One moment of the line. `y` is null where nothing was measured, `usual` where nobody knows what
 * is usual; neither is ever drawn as nought.
 */
export type UsualPoint = { x: number; y: number | null; usual: number | null };

/** The points that are beyond chance, the first and the last included (indices of the points). */
export type Stretch = {
  from: number;
  to: number;
  /** Told by the caller; else the side on which the stretch has the larger area. */
  direction?: Direction;
};

/** One stretch, ready to be drawn. */
export type StretchShape = {
  /** Its place among the stretches handed in. */
  index: number;
  direction: Direction;
  /** Where it starts and ends across the plot: a little outside its points, see `usualShape`. */
  start: number;
  end: number;
  /** The line over the stretch, a piece of the same curve as the quiet rest. */
  line: string;
  /** The piece of it that is still being counted, to be dashed. `line` ends where it begins. */
  open: string;
  /** What lies between the line and its usual level on the stretch's own side, closed shapes. */
  area: string;
};

/** A value no line reaches: alone, or between two gaps. It is marked with a dot. */
export type LoneValue = { x: number; y: number; usual: number | null; direction: Direction | null };

export type UsualShape = {
  /** The usual level, broken where it is not known; at one point alone, as wide as its day. */
  usual: string;
  /** The usual level only where a stretch, and the body it is part of, stands on it. */
  base: string;
  /** The bodies that run on before or after a stretch, whole: painted under the stretches. */
  ground: string;
  /** The line outside the stretches: as usual, or no more than chance. */
  quiet: string;
  /** The piece of it that is still being counted, to be dashed. */
  quietOpen: string;
  stretches: StretchShape[];
  lone: LoneValue[];
};

/** A tone laid thin on whatever the drawing stands on. Opaque, so it covers the ground of chance. */
const paintOf = (ink: string, text: string, share = 22): UsualPaint => ({
  ink,
  fill: `color-mix(in oklab, ${ink} ${share}%, var(--surface-below))`,
  text,
});

const paints = {
  success: paintOf("var(--lf-success)", "text-success"),
  danger: paintOf("var(--lf-danger)", "text-danger"),
  accent: paintOf("var(--lf-accent)", "text-accent"),
  // Thinner: the text colour is the strongest of them, and as much of it would be the loudest area.
  neutral: paintOf("var(--lf-text)", "text-fg", 15),
};

/** The colour of a stretch: `ink` for its line, `fill` for its area, `text` a figure's class. */
export type UsualPaint = { ink: string; fill: string; text: string };

/**
 * Which two colours say it, the `colors` of every part that holds a figure against its usual level.
 * `status`, the default: green for what is good news, red for what is not. `accent`: Indigo in
 * place of the green, for a page that keeps to one hue. Both ship (Justin, 2026-12-23).
 */
export type UsualColors = "status" | "accent";

/** Which side is good news, the `better` of the same parts; `neither` where it is only different. */
export type UsualBetter = Direction | "neither";

/**
 * The colours of a stretch beyond chance, and the only place that names them: every drawing of a
 * line against its usual level, and every figure beside one, takes them from here (`usualPaint`).
 */
export const usualTones: Record<UsualColors, Record<"better" | "worse" | "neither", UsualPaint>> = {
  status: { better: paints.success, worse: paints.danger, neither: paints.neutral },
  accent: { better: paints.accent, worse: paints.danger, neither: paints.neutral },
};

/**
 * The colour of a stretch. `better` says which side is good news: `more` for visitors and revenue,
 * `less` for a load time or cancellations, where the two colours of either set change places.
 */
export function usualPaint(
  direction: Direction,
  better: UsualBetter = "more",
  colors: UsualColors = "status",
): UsualPaint {
  const tones = usualTones[colors];
  if (better === "neither") return tones.neither;
  return direction === better ? tones.better : tones.worse;
}

/** Where a value stands in a plot whose `domain` runs from its foot to its head. */
const down = (value: number | null | undefined, domain: [number, number]) =>
  known(value) ? 1 - share(value, domain) : null;

/**
 * Values, evenly apart, and what is usual for each, as points of a plot. Without a `domain` the
 * lowest and the highest of both fill it: a small curve shows a shape, not an amount.
 */
export function usualPoints(
  values: readonly (number | null)[],
  usual: readonly (number | null)[],
  domain?: [number, number],
): UsualPoint[] {
  let [low, high] = domain ?? extent([...values, ...usual]) ?? [0, 1];
  // All the same: the line runs through the middle.
  if (low === high) [low, high] = [low - 1, high + 1];
  return values.map((value, index) => ({
    x: values.length > 1 ? index / (values.length - 1) : 0.5,
    y: down(value, [low, high]),
    usual: down(usual[index], [low, high]),
  }));
}

/** The height of one curve between two points: a cubic in Bernstein form over t from 0 to 1. */
type Cubic = readonly [number, number, number, number];

/** A curve between each point and the next; none where one of the two is missing. */
type Curved = { x: readonly number[]; at: readonly (Cubic | null)[]; straight: boolean[] };

const third = 1 / 3;

const isFlat = ([a, b, c, d]: Cubic) => a === b && b === c && c === d;

/** The curve through `points`, the one `linePath` draws, as a cubic from each point to the next. */
function curved(points: readonly MaybePoint[], xs: readonly number[], curve: Curve): Curved {
  const at: (Cubic | null)[] = Array.from({ length: Math.max(0, points.length - 1) }, () => null);
  const straight = at.map(() => curve === "linear");
  for (let start = 0; start < points.length; start++) {
    if (!points[start]) continue;
    let end = start;
    while (points[end + 1]) end++;
    const run = points.slice(start, end + 1) as { x: number; y: number }[];
    const slopes = curve === "smooth" ? slopesOf(run) : [];
    for (let i = 0; i < run.length - 1; i++) {
      const [a, b] = [run[i]!, run[i + 1]!];
      const step = (b.x - a.x) * third;
      const [out, into] =
        curve === "smooth"
          ? [step * slopes[i]!, step * slopes[i + 1]!]
          : [(b.y - a.y) * third, (b.y - a.y) * third];
      at[start + i] = [a.y, a.y + out, b.y - into, b.y];
      // Flat as well: most of a level is, and as a straight it takes a third of the markup.
      if (run.length === 2 || isFlat(at[start + i]!)) straight[start + i] = true;
    }
    start = end;
  }
  return { x: xs, at, straight };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A cubic from `t0` to `t1` as a cubic of its own (de Casteljau): the same curve, cut. */
function cut([a, b, c, d]: Cubic, t0: number, t1: number): Cubic {
  const at = (u: number, v: number, w: number) => {
    const [p, q, r] = [mix(a, b, u), mix(b, c, u), mix(c, d, u)];
    return mix(mix(p, q, v), mix(q, r, v), w);
  };
  // The blossom of the cubic: its values at every mix of the two ends.
  return [at(t0, t0, t0), at(t0, t0, t1), at(t0, t1, t1), at(t1, t1, t1)];
}

const valueAt = (cubic: Cubic, t: number) => cut(cubic, t, t)[0];

/** Closer than this two curves are one: a thousandth of a pixel on any plot. */
const NONE = 1e-7;

/** Every t in 0 to 1 where a cubic is zero, found between its turning points, in order. */
function roots(cubic: Cubic): number[] {
  const [a, b, c, d] = cubic;
  if (cubic.every((value) => Math.abs(value) < NONE)) return [];
  // The derivative, a quadratic: its roots part the cubic into runs that only rise or only fall.
  const [p, q, r] = [b - a, c - b, d - c];
  const [A, B, C] = [p - 2 * q + r, 2 * (q - p), p];
  const turns: number[] = [];
  if (Math.abs(A) < 1e-12) {
    if (Math.abs(B) > 1e-12) turns.push(-C / B);
  } else {
    const under = B * B - 4 * A * C;
    if (under > 0) {
      turns.push((-B - Math.sqrt(under)) / (2 * A), (-B + Math.sqrt(under)) / (2 * A));
    }
  }
  const stops = [0, ...turns.filter((t) => t > 0 && t < 1).sort((m, n) => m - n), 1];
  const found: number[] = [];
  const add = (t: number) => {
    if (found.length === 0 || t - found[found.length - 1]! > 1e-9) found.push(t);
  };
  for (let i = 1; i < stops.length; i++) {
    let [from, to] = [stops[i - 1]!, stops[i]!];
    const [before, after] = [valueAt(cubic, from), valueAt(cubic, to)];
    if (Math.abs(before) < NONE) add(from);
    else if (Math.abs(after) >= NONE && before * after < 0) {
      for (let step = 0; step < 48; step++) {
        const middle = (from + to) / 2;
        if (valueAt(cubic, middle) * before > 0) from = middle;
        else to = middle;
      }
      add((from + to) / 2);
    }
    if (Math.abs(after) < NONE) add(to);
  }
  return found;
}

/** A part of the plot between two neighbouring points: from `t0` to `t1` of the way. */
type Part = { i: number; t0: number; t1: number };

/** `from` to `to` across the plot, point by point. Places outside the points are cut off. */
function partsOf(xs: readonly number[], from: number, to: number): Part[] {
  const parts: Part[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const [a, b] = [xs[i]!, xs[i + 1]!];
    if (b <= from || a >= to || b <= a) continue;
    const t0 = from <= a ? 0 : (from - a) / (b - a);
    const t1 = to >= b ? 1 : (to - a) / (b - a);
    if (t1 - t0 > 1e-9) parts.push({ i, t0, t1 });
  }
  return parts;
}

/** One part of a curve as a path command that goes on from its start, or from its end back. */
function drawn({ x, at, straight }: Curved, { i, t0, t1 }: Part, back = false): string {
  const [from, to] = [x[i]!, x[i + 1]!];
  const [a, b, c, d] = cut(at[i]!, t0, t1);
  const [start, end] = [mix(from, to, t0), mix(from, to, t1)];
  if (straight[i]) return back ? `L${fixed(start)},${fixed(a)}` : `L${fixed(end)},${fixed(d)}`;
  const [near, far] = [mix(start, end, third), mix(start, end, 2 * third)];
  return back
    ? `C${fixed(far)},${fixed(c)} ${fixed(near)},${fixed(b)} ${fixed(start)},${fixed(a)}`
    : `C${fixed(near)},${fixed(b)} ${fixed(far)},${fixed(c)} ${fixed(end)},${fixed(d)}`;
}

/** Where a part of a curve begins, or ends. */
function endOf({ x, at }: Curved, { i, t0, t1 }: Part, last = false): string {
  const t = last ? t1 : t0;
  return `${fixed(mix(x[i]!, x[i + 1]!, t))},${fixed(valueAt(at[i]!, t))}`;
}

/**
 * A piece of a curve as an open path, broken at its gaps; `back` writes it from its end. Flat parts
 * in a row are one straight.
 */
function piece(curve: Curved, from: number, to: number, back = false): string {
  const parts = partsOf(curve.x, from, to).filter(({ i }) => curve.at[i]);
  if (back) parts.reverse();
  const joins = (one?: Part, other?: Part) => one && other && Math.abs(one.i - other.i) === 1;
  return parts
    .map((part, index) => {
      const [before, after] = [parts[index - 1], parts[index + 1]];
      const start = joins(before, part) ? "" : `M${endOf(curve, part, back)}`;
      const onward = joins(part, after) && isFlat(curve.at[part.i]!) && isFlat(curve.at[after!.i]!);
      return start + (onward ? "" : drawn(curve, part, back));
    })
    .join("");
}

/**
 * One closed shape between the line and its level, on one side of it, across from `from` to `to`.
 * Its path is written only where it is drawn.
 */
type Lobe = { side: Direction; path: () => string; size: number; from: number; to: number };

/** What lies between the line and its level from `from` to `to`: closed shapes, in order. */
function between(line: Curved, level: Curved, from: number, to: number): Lobe[] {
  const lobes: Lobe[] = [];
  let open: { side: Direction; parts: Part[]; size: number } | null = null;
  const place = ({ i }: Part, t: number) => mix(line.x[i]!, line.x[i + 1]!, t);
  const close = () => {
    if (!open) return;
    const { side, parts, size } = open;
    const [first, last] = [parts[0]!, parts[parts.length - 1]!];
    const path = () =>
      `M${endOf(line, first)}` +
      parts.map((part) => drawn(line, part)).join("") +
      `L${endOf(level, last, true)}` +
      parts
        .toReversed()
        .map((part) => drawn(level, part, true))
        .join("") +
      "Z";
    lobes.push({ side, path, size, from: place(first, first.t0), to: place(last, last.t1) });
    open = null;
  };
  for (const { i, t0, t1 } of partsOf(line.x, from, to)) {
    const [a, b] = [line.at[i], level.at[i]];
    if (!a || !b) {
      close();
      continue;
    }
    const apart = gapOf(a, b);
    const stops = [t0, ...roots(apart).filter((t) => t > t0 + 1e-9 && t < t1 - 1e-9), t1];
    const width = line.x[i + 1]! - line.x[i]!;
    for (let s = 1; s < stops.length; s++) {
      const part = { i, t0: stops[s - 1]!, t1: stops[s]! };
      const [p, q, r, u] = cut(apart, part.t0, part.t1);
      // The mean of its four heights is a cubic's exact area.
      const size = ((p + q + r + u) / 4) * (part.t1 - part.t0) * width;
      if (Math.abs(size) < 1e-12) {
        close();
        continue;
      }
      const side: Direction = size > 0 ? "more" : "less";
      // A crossing ends a shape, also where both sides of it are the same (the line only touches).
      if (open && (open.side !== side || s > 1)) close();
      open ??= { side, parts: [], size: 0 };
      open.parts.push(part);
      open.size += Math.abs(size);
    }
    // One that ends on its level begins anew after it.
    if (Math.abs(valueAt(apart, t1)) < NONE) close();
  }
  close();
  return lobes;
}

/** How far the line stands over its level (a smaller y is more). */
const gapOf = (line: Cubic, level: Cubic): Cubic => [
  level[0] - line[0],
  level[1] - line[1],
  level[2] - line[2],
  level[3] - line[3],
];

/**
 * How far a stretch reaches past its first or last point `i`, as a share of the way to the next
 * point outwards (`step`).
 *
 * To the crossing, where the line comes back to its level on that way: the area closes there by
 * itself. Where it only comes nearer, to that point: the way there is part of the rise. Half the
 * way, the time the point itself stands for, where the line moves off again, where the line or the
 * level is not known, and where the next point begins another stretch (`shared`), which has the
 * other half. A point on the level is the crossing itself: the other stretch begins at it.
 */
function reach(line: Curved, level: Curved, i: number, step: 1 | -1, shared: boolean): number {
  const at = step === 1 ? i : i - 1;
  const [a, b] = [line.at[at], level.at[at]];
  if (!a || !b) return 0.5;
  const [p, q, r, s] = gapOf(a, b);
  const apart: Cubic = step === 1 ? [p, q, r, s] : [s, r, q, p];
  if (Math.abs(apart[0]) < NONE) return shared && Math.abs(apart[3]) >= NONE ? 0 : 0.5;
  const crossing = roots(apart).find((t) => t > 1e-6);
  if (crossing !== undefined || shared) return crossing ?? 0.5;
  return Math.abs(apart[3]) <= Math.abs(valueAt(apart, 0.5)) ? 1 : 0.5;
}

/**
 * The line cut into what is as usual and the stretches that are not, with the area between each of
 * them and the usual level.
 *
 * A stretch names points, and a point has no width, so it reaches a little past its first and its
 * last one: to where the line leaves its level and comes back to it, at most to the next point.
 * One day far above the usual is so drawn from foot to foot. Two stretches side by side meet where
 * the line crosses its level between them, else half way. A point in two stretches belongs to the
 * first of them.
 *
 * `counting` is the first point still being counted: from the point before it on the line comes
 * apart (`open`, `quietOpen`), to be dashed as a `TimeSeriesChart` dashes it.
 */
export function usualShape(
  points: readonly UsualPoint[],
  stretches: readonly Stretch[],
  curve: Curve = "smooth",
  counting = points.length,
): UsualShape {
  const xs = points.map(({ x }) => x);
  const values = points.map(({ x, y }): MaybePoint => (y === null ? null : { x, y }));
  const levels = points.map(({ x, usual }): MaybePoint =>
    usual === null ? null : { x, y: usual },
  );
  const line = curved(values, xs, curve);
  const level = curved(levels, xs, curve);
  const last = points.length - 1;
  /** A level that is known at one point alone, as wide as the time that point stands for. */
  const dayWide = ({ index, point: { x, y } }: { index: number; point: Point }) => {
    const [before, after] = [xs[index - 1], xs[index + 1]];
    const [from, to] = [
      before === undefined ? (after === undefined ? 0 : x) : mix(before, x, 0.5),
      after === undefined ? (before === undefined ? 1 : x) : mix(x, after, 0.5),
    ];
    return `M${fixed(from)},${fixed(y)}L${fixed(to)},${fixed(y)}`;
  };

  const opens = counting > last ? Infinity : (xs[Math.max(0, counting - 1)] ?? 0);
  const settled = (from: number, to: number) => piece(line, from, Math.min(to, opens));
  // From its last point back, so a dash begins on the last day whatever its length.
  const open = (from: number, to: number) => piece(line, Math.max(from, opens), to, true);

  const owner: (number | null)[] = points.map(() => null);
  const spans = stretches
    .map((stretch, index) => ({ stretch, index }))
    .sort((a, b) => a.stretch.from - b.stretch.from)
    .flatMap(({ stretch, index }) => {
      let [from, to] = [Math.max(0, stretch.from), Math.min(last, stretch.to)];
      while (from <= to && (owner[from] !== null || values[from] === null)) from++;
      while (to >= from && (owner[to] !== null || values[to] === null)) to--;
      if (from > to) return [];
      for (let i = from; i <= to; i++) owner[i] ??= index;
      return [{ stretch, index, from, to }];
    });

  const shapes = spans.map(({ stretch, index, from, to }, place): StretchShape => {
    const [before, after] = [spans[place - 1], spans[place + 1]];
    const back = from === 0 ? 0 : reach(line, level, from, -1, before?.to === from - 1);
    const on = to === last ? 0 : reach(line, level, to, 1, after?.from === to + 1);
    const start = from === 0 ? xs[0]! : mix(xs[from]!, xs[from - 1]!, back);
    const end = to === last ? xs[last]! : mix(xs[to]!, xs[to + 1]!, on);
    const lobes = between(line, level, start, end);
    const size = lobes.reduce((sum, one) => sum + (one.side === "more" ? one.size : -one.size), 0);
    const direction = stretch.direction ?? sideOf(size, points, from, to);
    const own = lobes.filter(({ side }) => side === direction);
    return {
      index,
      direction,
      start,
      end,
      line: settled(start, end),
      open: open(start, end),
      area: own.map(({ path }) => path()).join(""),
    };
  });

  const [first, end] = [xs[0] ?? 0, xs[last] ?? 1];
  let [quiet, quietOpen, done] = ["", "", first];
  for (const stretch of [...shapes, { start: end, end }]) {
    quiet += settled(done, stretch.start);
    quietOpen += open(done, stretch.start);
    done = stretch.end;
  }
  // The bodies a stretch is part of, as far as they run on before and after it.
  const bodies = between(line, level, first, end).flatMap((lobe) => {
    const part = shapes.filter(
      ({ direction, start, end: stop }) =>
        direction === lobe.side && lobe.from < stop - 1e-9 && lobe.to > start + 1e-9,
    );
    return part.length > 0 ? [{ ...lobe, part }] : [];
  });
  const beyond = bodies.filter(({ from, to, part }) =>
    part.some(({ start, end: stop }) => from < start - 1e-9 || to > stop + 1e-9),
  );
  /** The places the usual level is needed at: under each stretch and the rest of its body. */
  const under: { from: number; to: number }[] = [];
  const places = [...shapes.map(({ start, end: stop }) => ({ from: start, to: stop })), ...bodies];
  for (const { from, to } of places.sort((one, other) => one.from - other.from)) {
    const before = under[under.length - 1];
    if (before && from <= before.to + 1e-9) before.to = Math.max(before.to, to);
    else under.push({ from, to });
  }

  return {
    usual: piece(level, first, end) + lonePoints(levels).map(dayWide).join(""),
    base: under.map(({ from, to }) => piece(level, from, to)).join(""),
    ground: beyond.map(({ path }) => path()).join(""),
    quiet,
    quietOpen,
    stretches: shapes,
    lone: lonePoints(values).map(({ index, point }) => ({
      ...point,
      usual: points[index]!.usual,
      direction: shapes.find((shape) => shape.index === owner[index])?.direction ?? null,
    })),
  };
}

/**
 * The side a stretch is on: that of its larger area, and where it covers none (a value alone
 * between two gaps) that of its values.
 */
function sideOf(size: number, points: readonly UsualPoint[], from: number, to: number): Direction {
  if (size !== 0) return size < 0 ? "less" : "more";
  let sum = 0;
  for (const { y, usual } of points.slice(from, to + 1)) {
    if (y !== null && usual !== null) sum += usual - y;
  }
  return sum < 0 ? "less" : "more";
}
