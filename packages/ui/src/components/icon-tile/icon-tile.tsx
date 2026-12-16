import { cva } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";

const plate = "flex shrink-0 items-center justify-center";

/**
 * The flat face. Its edge is a ring, which forced colours drop with every shadow: there a border
 * stands in for it, inside the plate's size.
 */
const flat =
  "bg-surface text-fg-muted inset-ring inset-ring-hairline forced-colors:border forced-colors:border-[CanvasText]";

/**
 * The flat plate as class names, shared with `EmptyMedia` so the two stay one cut. No
 * `"use client"`.
 */
export const iconTile = {
  md: "size-10 rounded-lg",
  sm: "size-9 rounded-md",
  xs: "size-5.5 rounded-sm",
  face: `${plate} ${flat}`,
} as const;

/** A raised tile whose face is a picture (`IconTileImage fill`) wears its cut over it. */
const FILLED_BY_PICTURE = "has-[>[data-slot=icon-tile-image][data-fill]]:depth-raised-over";

const iconTileVariants = cva(
  // In forced colours the plate has no ground of its own: on the canvas that changes nothing,
  // and in a highlighted row of a list, which draws the system's selection colours itself
  // (`listItem`), the symbol stands on the highlight as the row's words do, not on a plate in
  // its authored colour under text it was not made for.
  [plate, "forced-colors:bg-transparent"],
  {
    variants: {
      variant: {
        flat,
        // A fitting's face in a secondary button's colour, on every ground and in the dark, cut
        // more clearly than a button (`depth-tone-tile`: a white top light, a darker foot, edge
        // and contact shadow). A button's quiet cut read as flat on a plate this small, and on
        // the accent wash a neutral fitting has no top light at all (Justin, 2026-12-15).
        // `depth-raised` keeps a `ButtonBorder` outline in forced colours. Holding a picture to
        // its edges (`IconTileImage fill`) it draws the same cut over the picture, which would
        // hide it (`depth-raised-over`, on `::after`, so the tile is positioned): hub#1411.
        raised: ["relative bg-raised depth-raised depth-tone-tile", FILLED_BY_PICTURE],
      },
      // `--icon-tile-symbol` is the side of the symbol each size is made for; an
      // `IconTileImage` takes it, so a logo keeps the inset a symbol has.
      size: {
        md: [iconTile.md, "[--icon-tile-symbol:1.25rem]"],
        sm: [iconTile.sm, "[--icon-tile-symbol:1.125rem]"],
        // 12px in 22: an even inset of 5px, so the symbol's strokes stay on whole pixels (13px
        // would stand half a pixel off) and the inset stays near half the side, as in the others.
        xs: [iconTile.xs, "[--icon-tile-symbol:0.75rem]"],
      },
      // After the variant, so the accent wash replaces either face's ground and keeps its edge:
      // the hairline of the flat one, the light, edge and shadow of the raised one, whose gloss
      // is a see-through layer over whatever the ground is.
      tone: {
        muted: "text-fg-muted",
        accent: "bg-tint text-accent",
      },
    },
    defaultVariants: { variant: "flat", size: "md", tone: "muted" },
  },
);

export type IconTileProps = ComponentProps<"span"> & {
  /**
   * `md` (the default) is 40px with an `Icon` at 20; `sm` is 36px with one at 18; `xs` is 22px
   * with one at 12, for the rows of a menu, a select or a list.
   */
  size?: "md" | "sm" | "xs";
  /**
   * `flat` (the default): a hairline on the surface, for a symbol that is only looked at.
   * `raised`: the face of a fitting with a clear bevel, for a mark that stands beside raised
   * parts, such as the logo of an integration among the company's raised chips. Its face may
   * be a picture (`IconTileImage fill`): the cut is then drawn over it (`depth-raised-over`).
   */
  variant?: "flat" | "raised";
  /**
   * `muted` (the default): a grey symbol on the plate's own ground, and the tone for a logo in
   * its own colours. `accent`: the symbol in the accent colour on the soft accent wash, for the
   * product's own parts among other companies' logos. The edge of either variant stays.
   */
  tone?: "muted" | "accent";
};

/**
 * A small plate for a symbol: the mark of an integration in a list, a kind of thing beside its
 * name, the symbol of an empty state. Flat with a hairline by default, because it is looked at,
 * not pressed; `variant="raised"` where it stands among raised parts. Put an `Icon` inside, or a
 * logo in an `IconTileImage`, which gives it the room of the size's symbol, so a row of logos
 * and symbols has one outer size and one optical size. It is decoration, so the name stands in
 * the text beside it. Server-safe.
 */
export function IconTile({
  size = "md",
  variant = "flat",
  tone = "muted",
  className,
  ...props
}: IconTileProps) {
  return (
    <span
      data-slot="icon-tile"
      data-size={size}
      data-variant={variant}
      data-tone={tone}
      aria-hidden
      className={cn(iconTileVariants({ variant, size, tone }), className)}
      {...props}
    />
  );
}

export type IconTileImageProps = Omit<ComponentProps<"span">, "children"> & {
  /** The logo as a file: drawn whole inside the symbol's room (`object-fit: contain`). */
  src?: string;
  /** Or the logo drawn inline: one `<svg>`, which is stretched to the symbol's room. */
  children?: ReactNode;
  /**
   * The picture is the tile's whole face: a logo that is a square of its own (a cloud
   * service's tile), drawn to the tile's edges and cut to its corners (`object-fit: cover`).
   * In a raised tile the cut, its light, shade and gloss, is drawn over the picture, in the
   * tile's tone; a `depth-tone-*` class on the tile re-tints it. A flat tile's hairline lies
   * under the picture, so use a raised one.
   */
  fill?: boolean;
};

/**
 * A logo in an `IconTile`, in place of an `Icon`: a box of the side the tile's size gives its
 * symbol (20px in `md`, 18 in `sm`, 12 in `xs`), which the picture fills. Pass a file as `src`
 * or an inline `<svg>` as its child; a logo keeps its own colours, so leave the tile's tone
 * muted. Outside a tile the box is 16px. With `fill` the picture is the tile's whole face.
 * Server-safe.
 */
export function IconTileImage({
  src,
  fill = false,
  className,
  children,
  ...props
}: IconTileImageProps) {
  return (
    <span
      data-slot="icon-tile-image"
      data-fill={fill ? "" : undefined}
      className={cn(
        "flex shrink-0 items-center justify-center *:size-full",
        fill
          ? "size-full overflow-hidden rounded-[inherit] *:object-cover"
          : "size-(--icon-tile-symbol,1rem) *:object-contain",
        className,
      )}
      {...props}
    >
      {src === undefined ? children : <img src={src} alt="" />}
    </span>
  );
}
