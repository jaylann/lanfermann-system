import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, CSSProperties } from "react";

import { cn } from "@/lib/cn";

import {
  type SeamDirection,
  seamHalfWidth,
  seamHeight,
  seamLift,
  seamOutline,
  type SeamRaised,
} from "./seam-outline";

const seamVariants = cva(
  [
    "pointer-events-none relative z-1 h-0",
    // The tongue is as wide as the page's content column, and never reaches into its gutter.
    "[--seam-half:36rem]",
    // The shape shrinks on a phone; the gutter is the Container's.
    "[--seam-gutter:1.25rem] [--seam-scale:0.7] sm:[--seam-gutter:2rem] sm:[--seam-scale:1]",
  ],
  {
    variants: {
      /**
       * Which of the two parts lies on the other. The one that does is the plate: the edge is its
       * edge, and it shades the other one. `above` and `below` mean the place on the page.
       */
      raised: {
        /** The part above lies on the one below. */
        above: "",
        /** The part below lies on the one above: its edge faces up and takes the light. */
        below: "",
      },
      /** Which way the middle of the edge goes on the page, whoever is raised. */
      direction: {
        /** Down: a raised upper part dips in as a tongue, a raised lower one has a notch. */
        down: "",
        /** Up: a raised upper part has a notch, a raised lower one rises as a tongue. */
        up: "",
      },
      /** The colour of the part that stands above the seam. */
      above: {
        ground: "[--seam-above:var(--lf-ground)]",
        well: "[--seam-above:var(--lf-well)]",
        surface: "[--seam-above:var(--lf-surface)]",
      },
      /** The colour of the part that stands below it. */
      below: {
        ground: "[--seam-below:var(--lf-ground)]",
        well: "[--seam-below:var(--lf-well)]",
        surface: "[--seam-below:var(--lf-surface)]",
      },
    },
    defaultVariants: { raised: "above", direction: "down", above: "ground", below: "ground" },
  },
);

export type SeamProps = Omit<ComponentProps<"div">, "children"> & VariantProps<typeof seamVariants>;

const layer = "absolute inset-0";

/*
 * The plate's edge is three copies of one outline, stacked: the edge colour moved 1px out, the
 * face tinted with what the light does inside the edge, and the face moved 1px in. What shows of
 * each lower copy is the strip the copy above it leaves uncovered: the tint, then the edge, as on
 * a raised button. An edge that faces down is shaded (a button's foot), one that faces up is lit
 * (its top). The tinted copy keeps the face's colour under its tint, so it stays opaque.
 *
 * In one `direction` the plate has a notch, which reaches into the strip the plate is drawn on, so
 * the other part's colour (`under`) stands below it there. A tongue lies on the other part itself.
 */
const plates: Record<
  SeamRaised,
  { depth: string; notch: SeamDirection; under: string; layers: string[] }
> = {
  above: {
    depth: "depth-seam",
    notch: "up",
    under: "bg-(--seam-below)",
    layers: [
      "translate-y-px bg-(--depth-seam-edge) forced-colors:bg-[color:CanvasText]",
      "bg-(--seam-above) bg-[linear-gradient(var(--depth-seam-lo),var(--depth-seam-lo))]",
      "-translate-y-px bg-(--seam-above) forced-colors:bg-[color:Canvas]",
    ],
  },
  below: {
    depth: "depth-seam-lit",
    notch: "down",
    // It ends a pixel early, under the plate: at a zoom that is no whole number its last row
    // would show through the plate as a line across the page.
    under: "bottom-px bg-(--seam-above)",
    layers: [
      "-translate-y-px bg-(--depth-seam-edge) forced-colors:bg-[color:CanvasText]",
      "bg-(--seam-below) bg-[linear-gradient(var(--depth-seam-hi),var(--depth-seam-hi))]",
      "translate-y-px bg-(--seam-below) forced-colors:bg-[color:Canvas]",
    ],
  },
};

/**
 * Where one section of a website ends and the next begins, drawn as the edge of two plates: the
 * plate above lies on the part below and throws a short shadow onto it. Across the content column
 * its edge dips down as a tongue (`direction="down"`) or rises as a notch (`"up"`); choose per
 * seam, by what the sections say. Put it between two `Section`s, in place of the rule that would
 * open the second. It takes no room: it is drawn into the padding of the sections around it.
 *
 * With `raised="below"` the part below lies on top: its edge faces up and takes the light. `above`
 * and `below` still name the places on the page, and `direction` the way the middle of the edge
 * goes there, so a raised lower part rises as a tongue with `"up"` and has a notch with `"down"`.
 * A section that both its neighbours lie over looks pressed in:
 *
 * ```tsx
 * <Seam direction="up" above="ground" below="well" />
 * <Section className="bg-well">…</Section>
 * <Seam raised="below" direction="down" above="well" below="ground" />
 * ```
 *
 * The other way round, `raised="below"` over the section and none under it, it lies over both.
 *
 * Seams go with sections that alternate between the ground and the well (`bg-well` on every other
 * one), so the two plates really differ. Tell the seam both colours: the raised one fills the
 * plate's face, the other what shows in a notch. The page's closing (a `Cta`) needs none: its
 * block closes the page by itself. It is decoration and is hidden from assistive technology: the
 * sections carry the structure.
 */
export function Seam({ raised, direction, above, below, className, style, ...props }: SeamProps) {
  const top: SeamRaised = raised ?? "above";
  const way: SeamDirection = direction ?? "down";
  const plate = plates[top];
  const clip: CSSProperties = { clipPath: seamOutline[top][way] };
  return (
    <div
      aria-hidden
      data-slot="seam"
      data-direction={way}
      data-raised={top}
      className={cn(seamVariants({ raised, direction, above, below }), className)}
      style={{ "--seam-w": seamHalfWidth, ...style } as CSSProperties}
      {...props}
    >
      {/* The strip ends a band into the plate's own part and clips whatever spills past it. */}
      <div
        data-slot="seam-strip"
        className="absolute inset-x-0 overflow-hidden"
        style={{ top: seamLift[top][way], height: seamHeight[top] }}
      >
        {/* Outside the shadow's filter, which would otherwise take the whole strip for the plate. */}
        {way === plate.notch && (
          <div className={cn(layer, plate.under, "forced-colors:bg-[color:Canvas]")} />
        )}
        <div data-slot="seam-plate" className={cn(layer, plate.depth)}>
          {plate.layers.map((look) => (
            <div key={look} style={clip} className={cn(layer, look)} />
          ))}
        </div>
      </div>
    </div>
  );
}
