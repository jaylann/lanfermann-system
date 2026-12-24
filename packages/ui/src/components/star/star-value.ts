/**
 * What a star and a row of them draw, worked out from their numbers. Server-safe, no hooks.
 */

export const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));

/** Two decimals: what is said of a rating, and as fine as a drawing needs. */
export const short = (value: number) => Math.round(value * 100) / 100;

/** How many stars there are where nobody says. */
const DEFAULT_COUNT = 5;

/** Stars as they are drawn and as they are said: both from the same number, so they never differ. */
export type StarsGiven = {
  /** How many stars there are, a whole number from 1. */
  max: number;
  /** The stars given, within 0 and `max`, to two decimals: 4.996 is 5, drawn and said. */
  given: number;
  /** How many of them are whole. */
  whole: number;
  /** How much of the star after those is given, above 0 and under 1; 0 where none has begun. */
  begun: number;
};

export function countGiven(value: number, max: number = DEFAULT_COUNT): StarsGiven {
  const stars = Number.isFinite(max) ? Math.max(1, Math.round(max)) : DEFAULT_COUNT;
  const given = Number.isNaN(value) ? 0 : short(clamp(value, 0, stars));
  const whole = Math.floor(given);
  return { max: stars, given, whole, begun: short(given - whole) };
}

/** What either part of a begun star keeps at the least, in px: less is not seen as a part. */
const LEAST = 4.6;

/**
 * How far across a begun star is filled, as a share of its width. By the star's area, not by its
 * width: the two arms at its sides hold almost nothing, so a fill that began at the very tip
 * would show nothing of the first tenth. And it stops short of either side: a star that has just
 * begun (4.05) must not look empty, nor one that is nearly given (4.95) whole. What that costs:
 * at 14px 4.8 and 4.95 are drawn alike. The cut lies on half a pixel, so it is a clean line on a
 * display of two dots a pixel.
 */
export function begunWidth(begun: number, size: number): number {
  const off = begun - 0.5;
  const least = clamp(LEAST / size, 0.3, 0.5);
  const share = 0.5 + off * (0.52 + 0.23 * Math.abs(off));
  return Math.round(clamp(share, least, 1 - least) * size * 2) / (size * 2);
}

/**
 * The same in forced colours, of what `begunWidth` says. What is missing is an outline there, and
 * in the narrow end of an arm its two sides close up: one tenth would be an empty star and nine
 * tenths a whole one, so it stays about the middle.
 */
export const flatWidth = (width: number) => clamp(width, 0.42, 0.54);

/** How a row of stars is broken: after so many side by side, or so many under each other. */
export type StarLines = { columns?: number; rows?: number };

/**
 * Where each of `count` stars stands, by column and line, in the order they are counted: along the
 * lines, or with `rows` down the columns. Without either they are one row.
 */
export function starPlaces(count: number, { columns, rows }: StarLines) {
  const down = rows !== undefined;
  const run = Math.min(count, Math.max(1, Math.round(rows ?? columns ?? count) || count));
  const runs = Math.ceil(count / run);
  return {
    columns: down ? runs : run,
    rows: down ? run : runs,
    places: Array.from({ length: count }, (_, star) => {
      const [along, across] = [star % run, Math.floor(star / run)];
      return down ? { column: across, row: along } : { column: along, row: across };
    }),
  };
}

/** The edge of a star in px where nobody says: beside words. */
const DEFAULT_SIZE = 14;

/** The size a star can be drawn at. One that is none (0, less, not a number) is the usual one. */
export const sizeOf = (size: number = DEFAULT_SIZE) =>
  size > 0 && Number.isFinite(size) ? size : DEFAULT_SIZE;

/** The gap between two stars that belongs to their size, in px. */
export const gapFor = (size: number) => Math.max(2, Math.round(size * 0.14));

/** How long `count` stars and the gaps between them are, in px. */
export const extent = (count: number, size: number, gap = gapFor(size)) =>
  count * size + (count - 1) * gap;
