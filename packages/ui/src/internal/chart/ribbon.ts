/**
 * The outline of a Sankey flow: a band of even height that leaves its source level, bends once
 * and arrives at its target level. Two cubic edges, the top one out and the bottom one back,
 * with their handles at `bend` of the way across; both stay cubics when the drawing is stretched
 * sideways, so the band keeps its shape at any width.
 *
 * It is a fill, not a stroke drawn as wide as the flow: a wide stroke folds over itself on the
 * inside of a steep bend, a fill whose edges are the same curve moved down never does. Pure and
 * server-safe.
 */

/** A flow's band: across from `x0` to `x1`, its centre from `y0` to `y1`, `width` high. */
export type Ribbon = { x0: number; x1: number; y0: number; y1: number; width: number };

const fixed = (value: number) => {
  const text = value.toFixed(2);
  // "120.50" to "120.5", "120.00" to "120", and never "-0".
  const trimmed = text.includes(".") ? text.replace(/\.?0+$/, "") : text;
  return trimmed === "-0" ? "0" : trimmed;
};

/**
 * The path of a ribbon, in the units it is given in (across in the drawing's units, down in px
 * where the drawing is as high as the plot). `bend` is how far across the handles reach, as a
 * share of the run: a half makes the gentlest S.
 */
export function ribbonPath({ x0, x1, y0, y1, width }: Ribbon, bend = 0.5): string {
  const half = Math.max(0, width) / 2;
  const reach = (x1 - x0) * bend;
  const a = x0 + reach;
  const b = x1 - reach;
  const top0 = y0 - half;
  const top1 = y1 - half;
  const bottom0 = y0 + half;
  const bottom1 = y1 + half;
  return [
    `M${fixed(x0)} ${fixed(top0)}`,
    `C${fixed(a)} ${fixed(top0)} ${fixed(b)} ${fixed(top1)} ${fixed(x1)} ${fixed(top1)}`,
    `L${fixed(x1)} ${fixed(bottom1)}`,
    `C${fixed(b)} ${fixed(bottom1)} ${fixed(a)} ${fixed(bottom0)} ${fixed(x0)} ${fixed(bottom0)}`,
    "Z",
  ].join("");
}
