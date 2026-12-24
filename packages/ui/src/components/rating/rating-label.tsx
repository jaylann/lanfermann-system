"use client";

import { formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

/**
 * What assistive tech hears of a `Rating`: „4,4 von 5 Sternen“, in the language of the nearest
 * `LocaleProvider`. A client leaf, so the stars themselves stay server-safe. With `figure` the
 * same number as it is seen where a row of stars has no room, „4,4 von 10“. Internal.
 */
export function RatingLabel({
  given,
  max,
  figure = false,
}: {
  given: number | null;
  max: number;
  figure?: boolean;
}): string {
  const { tag, messages } = useLocale();
  if (given === null) return messages.rating.none;
  const value = formatNumber(given, { locale: tag, maximumFractionDigits: 2 });
  return figure ? messages.rating.figure(value, max) : messages.rating.given(value, max);
}
