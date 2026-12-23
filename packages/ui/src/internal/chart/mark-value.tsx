import { MaskedGlyphs } from "@/components/masked/masked-glyphs";
import { cn } from "@/lib/cn";

import type { ChartMarker } from "./markers";

/** What a marker did, with its sign: in its tone, or as glyphs where the chart is masked. */
export type MarkFigure = Pick<ChartMarker, "value" | "valueTone"> & {
  /** `value` holds the words assistive tech hears instead of the figure. */
  masked?: boolean;
};

/** Written beside the symbol or the words of a marker, in the text's own size. */
export function MarkValue({
  of: { value, valueTone, masked },
  className,
}: {
  of: MarkFigure;
  className?: string;
}) {
  if (value === undefined) return null;
  return (
    <span
      data-slot="chart-mark-value"
      className={cn(
        "font-medium whitespace-nowrap tabular-nums",
        valueTone === "success" && "text-success",
        valueTone === "danger" && "text-danger",
        className,
      )}
    >
      {masked ? <MaskedGlyphs /> : value}
    </span>
  );
}
