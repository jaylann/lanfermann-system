import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

const plate = "flex shrink-0 items-center justify-center text-fg-muted";

/**
 * The flat face. Its edge is a ring, which forced colours drop with every shadow: there a border
 * stands in for it, inside the plate's size.
 */
const flat =
  "bg-surface inset-ring inset-ring-hairline forced-colors:border forced-colors:border-[CanvasText]";

/**
 * The flat plate as class names, shared with `EmptyMedia` so the two stay one cut. No
 * `"use client"`.
 */
export const iconTile = {
  md: "size-10 rounded-lg",
  sm: "size-9 rounded-md",
  face: `${plate} ${flat}`,
} as const;

const iconTileVariants = cva(plate, {
  variants: {
    variant: {
      flat,
      // A fitting's face: the light, edge and shadow of a secondary button, in its colour on
      // every ground and in the dark. `depth-raised` keeps a `ButtonBorder` outline in forced
      // colours.
      raised: "bg-raised depth-raised",
    },
    size: { md: iconTile.md, sm: iconTile.sm },
  },
  defaultVariants: { variant: "flat", size: "md" },
});

export type IconTileProps = ComponentProps<"span"> &
  VariantProps<typeof iconTileVariants> & {
    /** `md` (the default) is 40px with an `Icon` at 20; `sm` is 36px with one at 18. */
    size?: "md" | "sm";
    /**
     * `flat` (the default): a hairline on the surface, for a symbol that is only looked at.
     * `raised`: the face of a fitting, for a mark that stands beside raised parts, such as the
     * logo of an integration among the company's raised chips.
     */
    variant?: "flat" | "raised";
  };

/**
 * A small plate for a symbol: the mark of an integration in a list, a kind of thing beside its
 * name, the symbol of an empty state. Flat with a hairline by default, because it is looked at,
 * not pressed; `variant="raised"` where it stands among raised parts. Put an `Icon` or a small
 * logo inside; it is decoration, so the name stands in the text beside it. Server-safe.
 */
export function IconTile({ size = "md", variant = "flat", className, ...props }: IconTileProps) {
  return (
    <span
      data-slot="icon-tile"
      data-size={size}
      data-variant={variant}
      aria-hidden
      className={cn(iconTileVariants({ variant, size }), className)}
      {...props}
    />
  );
}
