import type { ComponentProps } from "react";

import { forcedBox } from "@/internal/chart/forced-colors";
import { type SeriesColor, seriesPaint } from "@/internal/chart/series-color";
import { swatchShape } from "@/internal/chart/swatch";
import { cn } from "@/lib/cn";

export type SeriesSwatchProps = Omit<ComponentProps<"span">, "children" | "color"> & {
  /** The colour the part or the series wears in the chart: one of the six, or `muted`. */
  color: SeriesColor;
};

/**
 * The small square a chart's legend sets before a name, for a list a page writes itself: beside
 * a `SegmentedBar` with `legend={false}`, where each row is a link or says a count instead of a
 * share. It is the square the legends draw, so the list and the chart stay alike.
 *
 * Give it the `color` the part names in the chart. A part that names none wears the colour of
 * its place: 1 for the first, 2 for the second. Always write the name beside it: the square is
 * hidden from assistive tech, and nobody should have to tell a part by its colour alone. A row
 * without a colour in a chart takes none; for the state of a thing there is `Badge`.
 */
export function SeriesSwatch({ color, className, style, ...props }: SeriesSwatchProps) {
  return (
    <span
      data-slot="series-swatch"
      aria-hidden
      // Inline-block, so it also has its size in a line of text; in a flex row it is an item.
      className={cn("inline-block", swatchShape, forcedBox.kept, className)}
      style={{ backgroundColor: seriesPaint(color).fill, ...style }}
      {...props}
    />
  );
}
