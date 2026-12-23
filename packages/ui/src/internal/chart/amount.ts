"use client";

import { useMemo } from "react";

import { chartFormat, type ChartNumberFormat } from "@/internal/chart/format";

/** What a chart counts, in the singular and the plural: `{ one: "Angebot", other: "Angebote" }`. */
export type AmountUnit = { one: string; other: string };

/** How a chart of cells writes one value, with or without its unit. */
export type Amount = {
  /** The number alone, as `format` writes it: „12“, „18 %“. */
  value: (value: number) => string;
  /** The unit's word that goes with the number („Angebot“ or „Angebote“), empty without one. */
  unit: (value: number) => string;
  /** The number and its word: „12 Angebote“, or the number alone without a unit. */
  amount: (value: number) => string;
};

/**
 * How `Heatmap`, `HeatGrid` and `WorldMap` write a value in their readout and their hidden table:
 * the caller's `format` in `locale`, and the unit in the singular or the plural by the locale's
 * rules. The same writer while the three stay the same.
 */
export function useAmount(
  unit: AmountUnit | undefined,
  format: ChartNumberFormat | undefined,
  locale: string,
): Amount {
  return useMemo(() => {
    const numbers = chartFormat(locale, format);
    const plural = new Intl.PluralRules(locale);
    const word = (value: number) =>
      unit ? (plural.select(value) === "one" ? unit.one : unit.other) : "";
    return {
      value: numbers.value,
      unit: word,
      amount: (value) => (unit ? `${numbers.value(value)} ${word(value)}` : numbers.value(value)),
    };
  }, [unit, format, locale]);
}
