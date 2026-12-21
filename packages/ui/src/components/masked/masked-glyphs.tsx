import { type ComponentProps, type CSSProperties, useId } from "react";

import { cn } from "@/lib/cn";

/**
 * How many glyphs stand for a masked value: the same for every value, so the width says
 * nothing of it.
 */
export const MASK_LENGTH = 6;

/** The shapes a glyph can take (`masked.css` draws them). */
const SHAPES = 8;

/**
 * Which shape stands at a place of the row: by the place and the row's `seed`, in an order that
 * looks like writing and repeats nothing side by side. No value has a hand in it.
 */
function shapeAt(place: number, seed: number): number {
  // An integer hash of the two numbers, so rows with neighbouring seeds share no run of
  // shapes; then a step on where a shape would repeat its neighbour.
  let mixed = Math.imul(seed + 1, 0x9e3779b1) + Math.imul(place + 1, 0x85ebca6b);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x2c1b3c6d);
  mixed = Math.imul(mixed ^ (mixed >>> 12), 0x297a2d39);
  const shape = ((mixed ^ (mixed >>> 15)) >>> 0) % SHAPES;
  if (place <= 0) return shape;
  return shape === shapeAt(place - 1, seed) ? (shape + 3) % SHAPES : shape;
}

/**
 * A number for a row of glyphs, so that two masked values side by side are not the same word:
 * from where the row stands in the page (React's id), the same on the server and in the
 * browser, and nothing of what it hides.
 */
export function useMaskSeed(): number {
  let seed = 0;
  for (const letter of useId()) seed += letter.charCodeAt(0);
  return seed;
}

/**
 * One glyph in the place of a character: a made-up letter, as wide as a digit of the text it
 * stands in and as tall as its capitals, on its baseline. `index` is its place in the row,
 * which with the row's `seed` decides its shape, and staggers the row's motion. `reel` is how many glyphs it holds
 * one above the other, the last one being its own: a `RollingNumber` rolls through them on its
 * way from a digit.
 */
export function MaskedGlyph({
  index = 0,
  reel = 1,
  seed = 0,
  className,
  style,
  ...props
}: ComponentProps<"span"> & { index?: number; reel?: number; seed?: number }) {
  return (
    <span
      data-slot="masked-glyph"
      className={className}
      style={{ "--slot": index, "--reel": reel, ...style } as CSSProperties}
      {...props}
    >
      <span data-slot="masked-glyph-reel">
        {Array.from({ length: reel }, (_, row) => (
          // The ones passed on the way are other shapes than the one it rests on.
          <span key={row} data-shape={shapeAt(index + (reel - 1 - row) * 2, seed)} />
        ))}
      </span>
    </span>
  );
}

export type MaskedValueProps = Omit<ComponentProps<"span">, "children"> & {
  /** What the format writes around its digits (`maskUnit`): it stays beside the glyphs. */
  unit?: { before: string; after: string };
  count?: number;
};

/** The glyphs of a masked figure with its unit beside them, as a chart writes one. */
export function MaskedValue({ unit, count, className, ...props }: MaskedValueProps) {
  return (
    <span
      data-slot="masked-value"
      aria-hidden
      className={cn("inline-flex whitespace-pre", className)}
      {...props}
    >
      {unit?.before}
      <MaskedGlyphs count={count} />
      {unit?.after}
    </span>
  );
}

export type MaskedGlyphsProps = Omit<ComponentProps<"span">, "children"> & {
  /** How many glyphs: six unless the place is small (an axis). Never by the value. */
  count?: number;
  /** Which glyphs: a number of the caller's that has nothing to do with the value. */
  seed?: number;
};

/**
 * The row of glyphs that stands for a value that is not shown: made-up letters, so it reads as
 * something written that cannot be read. Decoration to assistive tech: say beside it that
 * something is hidden. Plain markup, server-safe; `Masked` and `RollingNumber` draw it, and so
 * does a chart in the place of a number.
 */
export function MaskedGlyphs({
  count = MASK_LENGTH,
  seed: given,
  className,
  ...props
}: MaskedGlyphsProps) {
  const own = useMaskSeed();
  const seed = given ?? own;
  return (
    <span
      data-slot="masked-glyphs"
      aria-hidden
      className={cn("inline-flex select-none", className)}
      {...props}
    >
      {Array.from({ length: count }, (_, place) => (
        <MaskedGlyph key={place} index={place} seed={seed} />
      ))}
    </span>
  );
}
