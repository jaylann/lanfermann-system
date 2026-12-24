import type { ComponentProps } from "react";

import { forcedBox } from "@/internal/chart/forced-colors";
import { orderedPaint } from "@/internal/chart/ordered-scale";
import { type SeriesColor, seriesPaint } from "@/internal/chart/series-color";
import { swatchShape } from "@/internal/chart/swatch";
import { cn } from "@/lib/cn";

type SquareProps = Omit<ComponentProps<"span">, "children" | "color">;

export type SeriesSwatchProps = SquareProps & {
  /** The colour the part or the series wears in the chart: one of the six, or `muted`. */
  color: SeriesColor;
};

/** The square of a part in an ordered bar, which has a place and no colour of its own. */
export type SeriesSwatchStepProps = SquareProps & {
  /** The place of the part in a `SegmentedBar` with `scale="ordered"`, counted from 1. */
  step: number;
  /** How many parts that bar has: as many as its `data`, those of nought too. */
  of: number;
};

/**
 * The small square a chart's legend sets before a name, for a list a page writes itself: beside
 * a `SegmentedBar` with `legend={false}`, where each row is a link or says a count instead of a
 * share. It is the square the legends draw, so the list and the chart stay alike.
 *
 * Give it the `color` the part names in the chart. A part that names none wears the colour of
 * its place: 1 for the first, 2 for the second. Beside a bar with `scale="ordered"` say the place
 * instead: `step={1} of={3}` is the first of three parts.
 *
 * Always write the name beside it: the square is hidden from assistive tech, and nobody should have
 * to tell a part by its colour alone. A row without a colour in a chart takes none; for the state
 * of a thing there is `Badge`.
 */
export function SeriesSwatch({
  color,
  step,
  of,
  className,
  style,
  ...props
}:
  | (SeriesSwatchProps & { step?: never; of?: never })
  | (SeriesSwatchStepProps & { color?: never })) {
  const { fill } = color === undefined ? orderedPaint(step, of) : seriesPaint(color);
  return (
    <span
      data-slot="series-swatch"
      aria-hidden
      // Inline-block, so it also has its size in a line of text; in a flex row it is an item.
      className={cn("inline-block", swatchShape, forcedBox.kept, className)}
      style={{ backgroundColor: fill, ...style }}
      {...props}
    />
  );
}
