/**
 * What a rating is and how large its stars are. Server-safe, no hooks.
 */
import { countGiven, extent, type StarsGiven } from "@/components/star/star-value";

/** The edge of a star in px. */
export const starSizes = { sm: 14, md: 20 } as const;
export type RatingSize = keyof typeof starSizes;

/** How wide `max` stars in a row of text are, in px. */
export const starsWidth = (max: number) => extent(max, starSizes.sm);

/** The stars of a rating; `given` is `null` where there is none, which is not a rating of 0. */
export function starsGiven(
  value: number | null,
  max?: number,
): Omit<StarsGiven, "given"> & { given: number | null } {
  if (value !== null && !Number.isNaN(value)) return countGiven(value, max);
  return { ...countGiven(0, max), given: null };
}
