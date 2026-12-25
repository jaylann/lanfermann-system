import { chartFormat, type ChartFormatFunction } from "@/internal/chart/format";
import { numberFormat, textUnit, toPlaces, unitPlaces } from "@/internal/number-places";

/** What stands before and after the digits of a format: a currency sign, a percent sign. */
export type MaskUnit = { before: string; after: string };

/**
 * What a format writes around its digits, read off a zero so that nothing of a value is in it
 * (a compact „Mio.“ would say how large the value is, and a zero has none). Beside the glyphs of a
 * masked figure it says what kind of figure is hidden. Of a function it is read off its text for
 * nought in the same way (`textUnit`); one that writes nought in words („nichts“) has no unit.
 */
export function maskUnit(
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions | ChartFormatFunction | undefined,
): MaskUnit {
  const around =
    typeof format === "function"
      ? textUnit(chartFormat(locale, format).value(0), locale)
      : unitPlaces(toPlaces(numberFormat(locale, format), 0));
  const unit: MaskUnit = { before: "", after: "" };
  for (const { key, text } of around) unit[key === "post" ? "after" : "before"] += text;
  return unit;
}
