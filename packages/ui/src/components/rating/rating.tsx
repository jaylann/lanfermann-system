import type { ComponentProps } from "react";

import { StarRow } from "@/components/star/star-row";
import { cn } from "@/lib/cn";

import { RatingLabel } from "./rating-label";
import { type RatingSize, starsGiven, starSizes } from "./rating-value";

export type RatingProps = Omit<ComponentProps<"span">, "children"> & {
  /**
   * The stars given: a whole number, or an average, which fills its last star as far as it goes.
   * Under 0 it is 0, over `max` it is `max`. `null` where there is no rating: every star is
   * empty and assistive tech hears „Keine Bewertung“.
   */
  value: number | null;
  /** How many stars there are; 5 unless given. */
  max?: number;
  /** `sm` (the default) in a table row or a line of text; `md` beside a large figure, a `Stat`. */
  size?: RatingSize;
  /** What assistive tech hears in place of „4,6 von 5 Sternen“. */
  label?: string;
};

/**
 * Stars: how many of five somebody gave, or a crowd gave on average. All of them are always
 * drawn, the given ones raised and the others as the hollows they would lie in, so it reads by
 * shape and not by colour. For what is rated in stars at its source (a review, a shop's average);
 * a score out of a hundred is a `ScoreRing`, a share a `Meter`. Stars that count something else
 * are a `StarRow`, which it is drawn from.
 *
 * It shows a rating at a glance and does not measure it: at `sm` 4,8 and 4,95 look the same. A
 * column of averages needs a column with the number beside it; single reviews, which are whole
 * stars, do not.
 *
 * Assistive tech hears one sentence, „4,6 von 5 Sternen“, never five symbols. Where the number
 * already stands beside it as text (the figure of a `Stat`), give it `aria-hidden`, so it is not
 * said twice. Read, not operated: it stands still. Plain markup and server-safe.
 */
export function Rating({ value, max, size = "sm", label, className, ...props }: RatingProps) {
  const stars = starsGiven(value, max);
  return (
    <span
      data-slot="rating"
      data-size={size}
      data-empty={stars.given === null ? "" : undefined}
      className={cn("relative inline-flex shrink-0 items-center align-middle", className)}
      {...props}
    >
      <StarRow value={stars.given ?? 0} count={stars.max} size={starSizes[size]} />
      <span className="sr-only">
        {label ?? <RatingLabel given={stars.given} max={stars.max} />}
      </span>
    </span>
  );
}
