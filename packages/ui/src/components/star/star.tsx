import type { SVGProps } from "react";

import { StarDrawing, type StarTone } from "./star-drawing";
import { countGiven } from "./star-value";

type OwnSVGProps = Omit<
  SVGProps<SVGSVGElement>,
  "aria-hidden" | "children" | "fill" | "height" | "ref" | "viewBox" | "width"
>;

export type StarProps = OwnSVGProps & {
  /**
   * How much of the star is given, from 0 to 1; 1 unless said. Between the two it is cut
   * upright by its area, and either part keeps enough of the star to be seen.
   */
  fill?: number;
  /**
   * Edge length in px, 14 unless given: beside words of 14px or 16px. Under 10 a star that has
   * begun is always half full.
   */
  size?: number;
  /**
   * Its colour: `neutral` (the default) is that of body text. A status tone only where
   * the star is good or bad news, and with words beside it.
   */
  tone?: StarTone;
  /**
   * What assistive tech hears, „Gemerkt“. Without it the star is decoration beside words.
   * `aria-label` says the same, and `aria-labelledby` names it by words on the page.
   */
  label?: string;
};

/**
 * One star that somebody gave, or did not: a favourite, a mark on a record, the star of a legend.
 * It is cut as a `Button` is, with a light upper edge and a short shade, and a star that is not
 * given is the hollow it would lie in. In forced colours it is full, or an outline.
 *
 * Several stars in one drawing are a `StarRow`, a rating with its words a `Rating`. It is looked
 * at, not pressed: what switches a favourite on and off is a `Toggle`. Plain markup and
 * server-safe.
 *
 * A page with several React roots rendered on the server gives each its own `identifierPrefix`, as
 * React asks wherever ids are made. Without it the stars of one root wear the colours of another's.
 */
export function Star({ fill = 1, ...props }: StarProps) {
  return <StarDrawing data-slot="star" stars={countGiven(fill, 1)} {...props} />;
}
