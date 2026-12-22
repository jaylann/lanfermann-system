"use client";

import { formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

/**
 * What assistive tech hears of a `Rating`: „4,4 von 5 Sternen“, in the language of the nearest
 * `LocaleProvider`. A client leaf, so the stars themselves stay server-safe. Internal.
 */
export function RatingLabel({ given, max }: { given: number | null; max: number }): string {
  const { tag, messages } = useLocale();
  if (given === null) return messages.rating.none;
  return messages.rating.given(formatNumber(given, { locale: tag, maximumFractionDigits: 2 }), max);
}
