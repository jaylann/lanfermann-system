"use client";

import type { ComponentProps } from "react";

import { heatStepColor, heatSteps, type HeatTone } from "@/components/heatmap/heat-scale";
import { forcedBox } from "@/internal/chart/forced-colors";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

export type HeatLegendProps = Omit<ComponentProps<"div">, "children"> & {
  /** The words at the two ends of the scale. „Weniger“ and „Mehr“ when left out. */
  labels?: [less: string, more: string];
  /** The hue the steps run to, as the figure it explains draws them. */
  tone?: HeatTone;
};

/**
 * The key of a figure drawn in the heat scale: its five steps from nothing to the busiest
 * quarter, between two words. `Heatmap` and `HeatGrid` draw it themselves; place it beside a
 * figure of one's own that uses `heatStepColor`. Word the ends as the figure counts („Weniger“,
 * „Mehr“; „Ruhig“, „Viel los“).
 *
 * Hidden from assistive tech, which reads the figure's values in words: give the figure a table
 * or a list of them.
 *
 * In forced colours the steps keep their colours, each with an edge in the system's text
 * colour, so nothing is an empty square. A figure of one's own does the same for its marks:
 * `forced-color-adjust: none`, and an edge.
 */
export function HeatLegend({ labels, tone = "accent", className, ...props }: HeatLegendProps) {
  const { messages } = useLocale();
  return (
    <div
      data-slot="heat-legend"
      aria-hidden
      className={cn("flex items-center gap-1.5 text-xs text-fg-muted", className)}
      {...props}
    >
      <span data-slot="heat-legend-label" className="mr-0.5">
        {labels?.[0] ?? messages.charts.less}
      </span>
      {heatSteps.map((step) => (
        <span
          key={step}
          data-slot="heat-legend-step"
          className={cn("size-3 rounded-[3px]", forcedBox.kept)}
          style={{ backgroundColor: heatStepColor(step, tone) }}
        />
      ))}
      <span data-slot="heat-legend-label" className="ml-0.5">
        {labels?.[1] ?? messages.charts.more}
      </span>
    </div>
  );
}
