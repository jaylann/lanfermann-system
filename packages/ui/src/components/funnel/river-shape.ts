import type { Band, RiverBed, RiverStretch } from "./river";

/**
 * The outlines of a `FunnelRiver`'s sections, as CSS `shape()`: real curves in percent of the box
 * and px, so nothing is measured, a section is as high as its row of figures, and its edge and its
 * tongue keep their size however high that is. Between two outlines of the same commands CSS
 * moves by itself (Safari does not do that for the path of an SVG).
 *
 * A section is one outline, banks and tongue in one, drawn twice: the edge, and the face a pixel
 * inside it. So the edge runs round its corners without a break. Pure and server-safe.
 */

/**
 * A section's box: from 2px over its line (that much lies under the section above) to 10px past
 * the next one (its tongue reaches into the section below).
 */
export const riverBox = { over: 2, past: 10 } as const;

/** How much of its way a section keeps its step's width for, beside the step's figures: then it bends. */
export const HOLD = 0.3;
/**
 * How far down its row a bank has come so far (`share`) on its way across. A bend is a curve whose
 * handles stand halfway down, so it leaves and arrives upright (`sectionShape`).
 */
export function bentAt(share: number): number {
  const along = 0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, Math.max(0, share))) / 3);
  return HOLD + (1 - HOLD) * (1.5 * along * (1 - along) + along ** 3);
}
/** How far from a corner a circle's handle stands, as a share of its radius. */
const ROUND = 0.4477;
const CORNER = 4;
/** How deep a tongue reaches, in px and as a share of its stream's width. */
const TONGUE = { most: 6, share: 0.16 } as const;
/** About how wide the river and how high a row is, in px: only for how steep a bank runs. */
const USUAL = { river: 170, row: 84 } as const;
/** The narrowest river (`funnel-river.css`, `--river`), in px. */
const NARROWEST = 72;

const fixed = (value: number) => {
  const text = String(Math.round(value * 100) / 100);
  return text === "-0" ? "0" : text;
};

/** A share of the river's width, in CSS. */
export const percent = (share: number) => `${fixed(share * 100)}%`;

/** A length: a share of the box, px, and lengths in CSS times a factor. */
type Length = { share: number; px: number; more: readonly (readonly [string, number])[] };
const length = (share: number, px = 0): Length => ({ share, px, more: [] });
/** A length in px that may hang on the river's width. */
type Size = number | string;
const plus = (to: Length, size: Size, factor = 1): Length =>
  typeof size === "number"
    ? { ...to, px: to.px + size * factor }
    : factor === 0
      ? to
      : { ...to, more: [...to.more, [size, factor]] };
const css = ({ share, px, more }: Length) => {
  const terms = [
    ...(share !== 0 || (px === 0 && more.length === 0) ? [percent(share)] : []),
    ...(px !== 0 ? [`${fixed(px)}px`] : []),
    ...more.map(([size, factor]) => (factor === 1 ? size : `${size} * ${fixed(factor)}`)),
  ];
  return terms.length === 1 && more.length === 0 ? terms[0]! : `calc(${terms.join(" + ")})`;
};

/** `most` px, and no more than a `share` of a stream so wide: a narrow one keeps its proportions. */
const within = (most: number, wide: number, share: number): Size =>
  most <= 0
    ? 0
    : wide * share * NARROWEST >= most
      ? most
      : `min(${fixed(most)}px, var(--river) * ${(wide * share).toFixed(4)})`;

/** Down the box: `f` of the way from the section's line to the next one's, and `px` more. */
const down = (f: number, px = 0) =>
  length(f, riverBox.over - f * (riverBox.over + riverBox.past) + px);

/**
 * How far the handles of the face's bank stand up or down from those of the edge's, in px. The
 * face is a pixel in from the bank at a right angle, not sideways, or the edge would be thin on a
 * slant. How steep the bank is hangs on the river's and the row's size, which nothing here
 * measures; with the usual ones the edge is off by the cosine of a few degrees.
 */
const slant = (from: number, to: number) => {
  const steep = Math.atan((2 * Math.abs(to - from) * USUAL.river) / ((1 - HOLD) * USUAL.row));
  return (Math.sign(to - from) * Math.tan(steep / 2)) / 0.75;
};

/** How far above the box's end a bed ends that reaches so far down its row, `short` of the line. */
export const bedEnd = ({ until, short }: Pick<RiverBed, "until" | "short">) =>
  `calc(100% - ${css(down(until, -short))})`;

/** The outline of a section: its edge (`inset` 0), or the face inside it (1). */
export function sectionShape(
  {
    from,
    to,
    starts,
    foot,
    short,
  }: Pick<RiverStretch, "from" | "to" | "starts" | "foot" | "short">,
  inset: 0 | 1,
): string {
  const wide = { from: from[1] - from[0], to: to[1] - to[0] };
  const inFrom = within(inset, wide.from, 0.5);
  const inTo = within(inset, wide.to, 0.5);
  const topRound = starts ? within(CORNER - inset, wide.from, 0.5) : 0;
  const footRound = foot === "end" ? within(CORNER - inset, wide.to, 0.5) : 0;

  /** In from a bank at the top, `rounds` corners further in. */
  const top = (side: 0 | 1, rounds = 0) => {
    const way = side === 0 ? 1 : -1;
    return css(plus(plus(length(from[side]), inFrom, way), topRound, way * rounds));
  };
  /** Across the foot: 0 at the left bank, 1 at the right one. */
  const across = (t: number, rounds = 0) =>
    css(
      plus(
        plus(length(to[0] + wide.to * t), inTo, 1 - 2 * t),
        footRound,
        (t < 0.5 ? 1 : -1) * rounds,
      ),
    );
  // The face runs on under the section above, the edge begins where that one's ends: two edges
  // over each other would show as a darker dot on the bank.
  const head = down(0, starts ? inset : -inset);
  const headAt = (rounds: number) => css(plus(head, topRound, rounds));
  const hold = css(down(HOLD));
  const bend = (side: 0 | 1) =>
    css(down((1 + HOLD) / 2, inset * slant(from[side], to[side]) * (side === 0 ? -1 : 1)));
  // Where it goes on as the same step, again only the face runs on.
  const floor = down(1, foot === "on" ? inset : -inset - short);
  const deep = foot === "tongue" ? within(TONGUE.most, wide.to, TONGUE.share) : 0;
  const base = css(plus(floor, footRound, -1));
  const tip = css(plus(floor, deep));
  // Both banks end on the line, edge and face at the same height, or the edge would be thinner on
  // one side of a bend than on the other; only from there on is the face a pixel further in.
  const line = foot === "end" ? base : css(down(1));

  const feet =
    foot === "end"
      ? [
          `curve to ${across(1, 1)} ${css(floor)} with ${across(1)} ${css(plus(floor, footRound, -ROUND))} / ${across(1, ROUND)} ${css(floor)}`,
          `line to ${across(0, 1)} ${css(floor)}`,
          `curve to ${across(0)} ${base} with ${across(0, ROUND)} ${css(floor)} / ${across(0)} ${css(plus(floor, footRound, -ROUND))}`,
        ]
      : [
          `curve to ${across(0.7)} ${tip} with ${across(0.9)} ${base} / ${across(0.8)} ${tip}`,
          `line to ${across(0.3)} ${tip}`,
          `curve to ${across(0)} ${base} with ${across(0.2)} ${tip} / ${across(0.1)} ${base}`,
        ];

  return `shape(${[
    `from ${top(0, 1)} ${headAt(0)}`,
    `line to ${top(1, 1)} ${headAt(0)}`,
    `curve to ${top(1)} ${headAt(1)} with ${top(1, ROUND)} ${headAt(0)} / ${top(1)} ${headAt(ROUND)}`,
    `line to ${top(1)} ${hold}`,
    `curve to ${across(1)} ${line} with ${top(1)} ${bend(1)} / ${across(1)} ${bend(1)}`,
    `line to ${across(1)} ${base}`,
    ...feet,
    `line to ${across(0)} ${line}`,
    `curve to ${top(0)} ${hold} with ${across(0)} ${bend(0)} / ${top(0)} ${bend(0)}`,
    `line to ${top(0)} ${headAt(1)}`,
    `curve to ${top(0, 1)} ${headAt(0)} with ${top(0)} ${headAt(ROUND)} / ${top(0, ROUND)} ${headAt(0)}`,
    "close",
  ].join(", ")})`;
}

/**
 * The line under a tongue, a pixel high and inside the banks of the section it lies on: the light
 * that section catches along the tongue's edge.
 */
export function glintShape(to: Band): string {
  const wide = to[1] - to[0];
  const deep = within(TONGUE.most, wide, TONGUE.share);
  const inTo = within(1, wide, 0.5);
  const across = (t: number) => css(plus(length(to[0] + wide * t), inTo, 1 - 2 * t));
  const flat = (more: number) => css(down(1, more));
  const tip = (more: number) => css(plus(down(1, more), deep));
  return `shape(${[
    `from ${across(0)} ${flat(-1)}`,
    `curve to ${across(0.3)} ${tip(-1)} with ${across(0.1)} ${flat(-1)} / ${across(0.2)} ${tip(-1)}`,
    `line to ${across(0.7)} ${tip(-1)}`,
    `curve to ${across(1)} ${flat(-1)} with ${across(0.8)} ${tip(-1)} / ${across(0.9)} ${flat(-1)}`,
    `line to ${across(1)} ${flat(1)}`,
    `curve to ${across(0.7)} ${tip(1)} with ${across(0.9)} ${flat(1)} / ${across(0.8)} ${tip(1)}`,
    `line to ${across(0.3)} ${tip(1)}`,
    `curve to ${across(0)} ${flat(1)} with ${across(0.2)} ${tip(1)} / ${across(0.1)} ${flat(1)}`,
    "close",
  ].join(", ")})`;
}

/** The corners of a section, for a browser without `shape()`: it is cut straight there. */
export function sectionCorners({ from, to }: Pick<RiverStretch, "from" | "to">): string {
  return `polygon(${percent(from[0])} 0, ${percent(from[1])} 0, ${percent(to[1])} 100%, ${percent(to[0])} 100%)`;
}
