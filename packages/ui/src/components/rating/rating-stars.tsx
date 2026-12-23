import { STROKE_SHARE } from "@/components/icon/icon";
import { forcedInk } from "@/internal/forced-colors";
import { cn } from "@/lib/cn";

import {
  begunWidth,
  type RatingSize,
  type RatingStarsGiven,
  starSizes,
  starsWidth,
} from "./rating-value";

/** The grid a star is drawn on, as an icon's. */
const GRID = 24;
/** An outline carries an icon's weight: 7.5% of the star. */
const STROKE = GRID * STROKE_SHARE;

/**
 * The star: its tips are only just taken off, so it keeps five points at 14px, where the
 * library's rounder `StarIcon` closes up into a disc. It stands with its middle, not with its
 * box, on the grid's middle: by its box it sits half a pixel low in a row of text.
 */
const STAR = {
  x: 11.59,
  y: 2.26,
  d: "a.45 .45 0 0 1 .82 0l2.4 5.52a.3 .3 0 0 0 .25 .18l5.99 .57a.45 .45 0 0 1 .25 .79l-4.51 3.98a.3 .3 0 0 0 -.09 .29l1.31 5.88a.45 .45 0 0 1 -.67 .48l-5.19 -3.06a.3 .3 0 0 0 -.3 0l-5.19 3.06a.45 .45 0 0 1 -.67 -.48l1.31 -5.88a.3 .3 0 0 0 -.09 -.29l-4.51 -3.98a.45 .45 0 0 1 .25 -.79l5.99 -.57a.3 .3 0 0 0 .25 -.18z",
};

/** The stars from `from` up to `to` as one path, `pitch` apart. */
function row(from: number, to: number, pitch: number): string {
  let path = "";
  for (let star = from; star < to; star += 1) {
    path += `M${Math.round((STAR.x + star * pitch) * 100) / 100} ${STAR.y}${STAR.d}`;
  }
  return path;
}

/**
 * The row of stars, one drawing: decoration, the words are its caller's. The empty ones are an
 * outline in `line`; where they are what one is about to press, their key colours them through
 * `--rating-empty`.
 */
export function RatingStars({
  stars: { max, whole, begun },
  size,
  className,
}: {
  stars: RatingStarsGiven;
  size: RatingSize;
  className?: string;
}) {
  const { edge, gap } = starSizes[size];
  const pitch = ((edge + gap) * GRID) / edge;
  return (
    <svg
      data-slot="rating-stars"
      aria-hidden
      width={starsWidth(max, size)}
      height={edge}
      viewBox={`0 0 ${(max - 1) * pitch + GRID} ${GRID}`}
      strokeWidth={STROKE}
      strokeLinejoin="round"
      // A row that is read from the right fills from the right.
      className={cn("shrink-0 text-fg-body rtl:-scale-x-100", forcedInk, className)}
    >
      {max > whole && (
        <path
          d={row(whole, max, pitch)}
          className="fill-none stroke-(--rating-empty,var(--lf-line)) forced-colors:stroke-current"
        />
      )}
      {whole > 0 && <path d={row(0, whole, pitch)} className="fill-current stroke-current" />}
      {begun > 0 && (
        // A drawing inside a drawing shows nothing past its own box: the cut, without an id.
        <svg x={whole * pitch} y={0} width={GRID * begunWidth(begun, size)} height={GRID}>
          <path d={row(0, 1, pitch)} className="fill-current stroke-current" />
        </svg>
      )}
    </svg>
  );
}
