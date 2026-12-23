/**
 * The outline of the star and what light leaves along its edges, worked out from its proportions,
 * so that a bevel follows the edges at any width. A box gets this from `box-shadow`, a star does
 * not. Server-safe, no hooks.
 */

/** The grid a star is drawn on: fine enough for whole numbers, which keeps the paths short. */
export const GRID = 1000;

/** It stands with its middle, not with its box, on the grid's middle: by its box it sits low. */
const CENTRE = { x: 500, y: 496.5 };
/** Half the angle of a tip, in degrees. */
const HALF_TIP = 23.5;
/** From the middle to the line of an edge. */
const STOUT = 213.6;
/**
 * How round a tip is: only just taken off, so the star keeps five points at 14px, where the
 * library's rounder `StarIcon` closes up into a disc.
 */
const TIP = 56;

type Point = { x: number; y: number };

/** Where the ten edges look, clockwise from the right one of the upper tip. */
const LOOKS: Point[] = Array.from({ length: 10 }, (_, edge) => {
  const arm = (Math.ceil(edge / 2) * 2 * Math.PI) / 5;
  const look = arm + (edge % 2 === 0 ? 1 : -1) * (Math.PI / 2 - (HALF_TIP * Math.PI) / 180);
  return { x: Math.sin(look), y: -Math.cos(look) };
});
/** From a tip's corner to where its round begins, as a share of the round's radius. */
const REACH = 1 / Math.tan((HALF_TIP * Math.PI) / 180);

const written = (x: number, y: number) => `${Math.round(x)} ${Math.round(y)}`;

/** Where the lines of two edges meet, each given by where it looks and how far out it stands. */
function meet(a: Point, outA: number, b: Point, outB: number): Point {
  const area = a.x * b.y - a.y * b.x;
  return {
    x: CENTRE.x + (outA * b.y - outB * a.y) / area,
    y: CENTRE.y + (outB * a.x - outA * b.x) / area,
  };
}

/** The star with tips of `radius`, each edge within the outline by what `inset` says of how much it looks up (1) or down (-1). */
function contour(radius: number, inset: (up: number) => number): string {
  const reach = radius * REACH;
  const round = Math.round(radius);
  const out = LOOKS.map(({ y }) => STOUT - inset(-y));
  const corners = LOOKS.map((after, edge) => {
    const last = (edge + 9) % 10;
    const before = LOOKS[last]!;
    const { x, y } = meet(before, out[last]!, after, out[edge]!);
    if (edge % 2 === 1 || round === 0) return written(x, y);
    const begin = written(x + before.y * reach, y - before.x * reach);
    const end = written(x - after.y * reach, y + after.x * reach);
    return `${begin}A${round} ${round} 0 0 1 ${end}`;
  });
  return `M${corners.join("L")}Z`;
}

/** The whole star, `inset` within the outline all round, where its tips get sharper, or outside it below 0. */
export const outline = (inset: number) => contour(Math.max(0, TIP - inset), () => inset);

/** An edge that looks this little up or down takes no light and no shade. */
const STEEP = 0.3;

/**
 * What a light from above leaves along the upper edges, `wide` where an edge looks straight up and
 * nothing where it stands upright: a box's inset shadow, on a star. Below 0 the shade along the
 * lower edges. It begins `from` within the outline. For `evenodd`.
 */
export const lip = (wide: number, from = 0) =>
  // Both edges keep the tips' round, so that the lip runs over them.
  contour(TIP, () => from) +
  contour(TIP, (up) =>
    Math.max(from, Math.abs(wide) * Math.max(0, ((wide > 0 ? up : -up) - STEEP) / (1 - STEEP))),
  );
