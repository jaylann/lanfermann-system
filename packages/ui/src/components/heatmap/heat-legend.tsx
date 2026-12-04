"use client";

import type { ComponentProps } from "react";

import { heatStepColor, heatSteps, type HeatTone } from "@/components/heatmap/heat-scale";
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
      <span className="mr-0.5">{labels?.[0] ?? messages.charts.less}</span>
      {heatSteps.map((step) => (
        <span
          key={step}
          data-slot="heat-legend-step"
          className="size-3 rounded-[3px]"
          style={{ backgroundColor: heatStepColor(step, tone) }}
        />
      ))}
      <span className="ml-0.5">{labels?.[1] ?? messages.charts.more}</span>
    </div>
  );
}
