import type { StarProps } from "./star";
import { StarDrawing } from "./star-drawing";
import { countGiven } from "./star-value";

export type StarRowProps = Omit<StarProps, "fill" | "label"> & {
  /**
   * How many of the stars are given: a whole number, or one that fills its last star as far as it
   * goes. Under 0 it is 0, over `count` it is `count`.
   */
  value: number;
  /** How many stars there are; 5 unless given. */
  count?: number;
  /** The space between two stars in px, side by side and under each other; follows `size`. */
  gap?: number;
  /**
   * What assistive tech hears, „6 von 10 Abenden“. Without it the stars are decoration: the
   * words beside them say the same. Or `aria-label`, or `aria-labelledby`, as on any picture.
   */
  label?: string;
} & (
    | {
        /** So many side by side, then the next line: counted along the lines. One row unless given. */
        columns?: number;
        rows?: never;
      }
    | {
        columns?: never;
        /**
         * So many under each other, then the next column: counted down the columns. As many as
         * `count` are one column.
         */
        rows?: number;
      }
  );

/**
 * Several stars of which some are given, in one row, in lines or in columns: a card of ten
 * visits, what a child saves up, how hard a recipe is, the class of a hotel. All of them are
 * always drawn, the given ones first, so it reads by shape and not by colour.
 *
 * A rating is a `Rating`, which is drawn from this and has its words. A row does not wrap by
 * itself: more stars than its place holds need `columns`. Plain markup and server-safe; for a
 * page with several React roots, see `Star`.
 */
export function StarRow({ value, count, ...props }: StarRowProps) {
  return <StarDrawing data-slot="star-row" stars={countGiven(value, count)} {...props} />;
}
