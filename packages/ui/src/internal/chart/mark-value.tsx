import type { MaskUnit } from "@/components/masked/mask-unit";
import { MaskedGlyphs, MaskedValue } from "@/components/masked/masked-glyphs";
import { cn } from "@/lib/cn";

import type { ChartMarker } from "./markers";

/** What a marker did, with its sign: in its tone, or as glyphs where the chart is masked. */
export type MarkFigure = Pick<ChartMarker, "value" | "valueTone"> & {
  /**
   * `value` holds the words assistive tech hears instead of the figure. What of it stays beside the
   * glyphs, its unit or which way it went, is given as a `MaskUnit`.
   */
  masked?: boolean | MaskUnit;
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
      {typeof masked === "object" ? (
        <MaskedValue unit={masked} />
      ) : masked ? (
        <MaskedGlyphs />
      ) : (
        value
      )}
    </span>
  );
}
