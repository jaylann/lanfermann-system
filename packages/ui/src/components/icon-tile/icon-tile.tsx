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
        // A fitting's face: the light, edge and shadow of a secondary button, in its colour on
        // every ground and in the dark. `depth-raised` keeps a `ButtonBorder` outline in forced
        // colours.
        raised: "bg-raised depth-raised",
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
    // Where a secondary button's quiet cut reads as flat, the raised plate wears the tile's
    // clearer one (`depth-tone-tile`: a white top light, a darker foot, edge and contact): at
    // the smallest size, and on the accent wash, where a neutral fitting has no top light at
    // all. A grey plate of 36 or 40px keeps the button's cut it stands beside.
    compoundVariants: [
      { variant: "raised", size: "xs", class: "depth-tone-tile" },
      { variant: "raised", tone: "accent", class: "depth-tone-tile" },
    ],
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
   * `raised`: the face of a fitting, for a mark that stands beside raised parts, such as the
   * logo of an integration among the company's raised chips.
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
};

/**
 * A logo in an `IconTile`, in place of an `Icon`: a box of the side the tile's size gives its
 * symbol (20px in `md`, 18 in `sm`, 12 in `xs`), which the picture fills. Pass a file as `src`
 * or an inline `<svg>` as its child; a logo keeps its own colours, so leave the tile's tone
 * muted. Outside a tile the box is 16px. Server-safe.
 */
export function IconTileImage({ src, className, children, ...props }: IconTileImageProps) {
  return (
    <span
      data-slot="icon-tile-image"
      className={cn(
        "flex size-(--icon-tile-symbol,1rem) shrink-0 items-center justify-center *:size-full *:object-contain",
        className,
      )}
      {...props}
    >
      {src === undefined ? children : <img src={src} alt="" />}
    </span>
  );
}
