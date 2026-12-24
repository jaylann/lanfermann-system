/**
 * How a `DatabaseView` writes a number, as one function for the column and for a page's own text.
 * Its own file because it is server-safe: what writes a cell (`database-view-value.tsx`) is client
 * code, and a Server Component cannot call a function of that.
 */
import { formatDuration, neverAsZero, numberFormatter } from "@/lib/format";

import type { DatabaseNumberProperty } from "./types";

/**
 * What says how a number is written: the part of a number property that does, and the language. A
 * property is one already (`{ ...property, locale }`).
 */
export type DatabaseNumberOptions = Pick<
  DatabaseNumberProperty,
  "format" | "currency" | "decimals" | "unit"
> & {
  /** German unless given. */
  locale?: Intl.LocalesArgument;
};

/** The seconds one of a duration's own unit holds. */
export function durationUnit(unit: DatabaseNumberProperty["unit"]): number {
  return unit === "ms" ? 0.001 : 1;
}

/**
 * A number exactly as a `DatabaseView`'s column writes it, for the text beside a list: „2,7 %“,
 * „1.234,50 €“, „12 min 34 s“. The options are those of the number property, so a page that has the
 * property hands it over, and one that has none names what it needs. The column writes its numbers
 * with this, so the two cannot differ.
 *
 * ```ts
 * formatDatabaseNumber(0.00004, { format: "percent", decimals: 2 }); // „< 0,01 %“
 * formatDatabaseNumber(2000, { format: "duration", unit: "ms", decimals: 1 }); // „2,0 s“
 * formatDatabaseNumber(value, { ...property, locale: "en-US" });
 * ```
 *
 * Without `format` it is a plain number, money is in euros unless said otherwise, and a share
 * (0.25 is 25 %) keeps a tenth below ten percent. With `decimals` there are exactly as many, in a
 * length of time as long as it is under a minute. A share, an amount or a plain number that is not 0
 * never reads as 0 („< 0,1 %“), nor does a length of time with `decimals`.
 */
export function formatDatabaseNumber(
  value: number,
  { format, currency = "EUR", decimals, unit, locale }: DatabaseNumberOptions = {},
): string {
  const exact =
    decimals === undefined
      ? {}
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
  switch (format) {
    case "money":
      return neverAsZero(value, numberFormatter(locale, { style: "currency", currency, ...exact }));
    case "percent": {
      // Whole from ten percent on; below, a tenth says what a whole number would round away
      // („2,7 %“, not „3 %“).
      const maximumFractionDigits = Math.abs(value) < 0.1 ? 1 : 0;
      return neverAsZero(
        value,
        numberFormatter(locale, { style: "percent", maximumFractionDigits, ...exact }),
      );
    }
    case "duration":
      return formatDuration(value * durationUnit(unit), { locale, decimals });
    default:
      return neverAsZero(value, numberFormatter(locale, exact));
  }
}
