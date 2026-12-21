import { numberFormat, toPlaces } from "@/internal/number-places";

/** What stands before and after the digits of a format: a currency sign, a percent sign. */
export type MaskUnit = { before: string; after: string };

/**
 * What a format writes around its digits, read off a zero so that nothing of a value is in it
 * (a compact „Mio.“ would say how large the value is, and a zero has none). Beside the glyphs of a
 * masked figure it says what kind of figure is hidden.
 */
export function maskUnit(
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions | undefined,
): MaskUnit {
  const unit: MaskUnit = { before: "", after: "" };
  for (const place of toPlaces(numberFormat(locale, format), 0).places) {
    if (place.kind !== "symbol") continue;
    if (place.key === "pre" || place.key === "pre2") unit.before += place.text;
    if (place.key === "post") unit.after += place.text;
  }
  return unit;
}
