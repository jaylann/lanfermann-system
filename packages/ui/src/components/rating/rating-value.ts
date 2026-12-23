/**
 * What a rating draws and says, worked out from its number. Server-safe, no hooks.
 */

/** How many stars there are where nobody says. */
const DEFAULT_MAX = 5;

/** The edge of a star and the gap after it, in px. */
export const starSizes = {
  sm: { edge: 14, gap: 2 },
  md: { edge: 20, gap: 3 },
} as const;
export type RatingSize = keyof typeof starSizes;

/** How wide `max` stars are, in px. */
export function starsWidth(max: number, size: RatingSize = "sm"): number {
  const { edge, gap } = starSizes[size];
  return max * edge + (max - 1) * gap;
}

/** A rating as it is drawn and as it is said: both from the same number, so they never differ. */
export type RatingStarsGiven = {
  /** How many stars there are, a whole number from 1. */
  max: number;
  /**
   * The stars given, within 0 and `max`, to two decimals: 4.996 is 5, in the drawing and in the
   * words. `null` where there is no rating.
   */
  given: number | null;
  /** How many of them are whole. */
  whole: number;
  /** How much of the star after those is given, above 0 and under 1; 0 where none has begun. */
  begun: number;
};

export function starsGiven(value: number | null, max: number = DEFAULT_MAX): RatingStarsGiven {
  const stars = Number.isFinite(max) ? Math.max(1, Math.round(max)) : DEFAULT_MAX;
  if (value === null || Number.isNaN(value)) return { max: stars, given: null, whole: 0, begun: 0 };
  const given = Math.round(Math.min(stars, Math.max(0, value)) * 100) / 100;
  const whole = Math.floor(given);
  return { max: stars, given, whole, begun: Math.round((given - whole) * 100) / 100 };
}

/** How near a begun star's fill comes to either side: the least that is still seen as begun. */
const begunEdge: Record<RatingSize, number> = { sm: 0.32, md: 0.24 };

/**
 * How far across a begun star is filled, as a share of its width. By the star's area, not by its
 * width: the two arms at its sides hold almost nothing, so a fill that began at the very tip
 * would show nothing of the first tenth. And it stops short of either side (`begunEdge`): the
 * arms are all outline there, so a star that has just begun (4.05) would look empty and one that
 * is nearly given (4.95) whole. What that costs: at 14px 4.7 and 4.95 are drawn alike.
 */
export function begunWidth(begun: number, size: RatingSize): number {
  const edge = begunEdge[size];
  return Math.min(1 - edge, Math.max(edge, 0.17 + 0.66 * begun));
}
