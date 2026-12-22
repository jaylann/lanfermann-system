"use client";

import { memo, type ReactNode, type Ref, useMemo } from "react";

import type { Amount } from "@/internal/chart/amount";
import { renderAs } from "@/internal/render-as";
import { useLocale } from "@/locale/locale";

import type { WorldMapCountry } from "./types";
import { countryName, leads, type Tally } from "./world";

/** What a `WorldMap` says of a country, by its code: in the line above, under the map, in its table. */
export type CountryWords = {
  name: (code: string) => string;
  /** The caller's own words for its amount, where it has some and they may be read. */
  text: (code: string) => string | undefined;
  /** The second fact after the amount, where it may be read. */
  detail: (code: string) => string | undefined;
  /** The amount in words; „Ausgeblendet“ while the amounts are hidden. */
  amount: (code: string) => string;
  /** All of it, as assistive tech hears it: „Deutschland: 412 Besucher, 57 %“. */
  sentence: (code: string) => string;
  /** Whether a press on it does something. */
  opens: (code: string) => boolean;
  /** Its name as it is drawn. */
  named: (code: string, className?: string) => ReactNode;
  /** Its name, as its link or its key where it leads somewhere. */
  linked: (code: string, className?: string) => ReactNode;
};

/**
 * The words for the countries of a map. The same ones while the figures, the language and the
 * caller's handler stay, so a pointer that crosses the map does not write the table anew.
 */
export function useCountryWords({
  rows,
  counts,
  written,
  language,
  masked,
  onCountryPress,
}: {
  rows: Tally<WorldMapCountry>["rows"];
  /** Whether a country has an amount and a place on the map. */
  counts: { has: (code: string) => boolean };
  written: Amount;
  language: string;
  masked: boolean;
  onCountryPress: ((country: WorldMapCountry) => void) | undefined;
}): CountryWords {
  const { hidden } = useLocale().messages.masked;
  return useMemo(() => {
    const name = (code: string) => rows.get(code)?.row.name ?? countryName(code, language);
    /** The row whose words may be read: not hidden, and not one of several, whose sum they miss. */
    const open = (code: string) => {
      const found = rows.get(code);
      return masked || found?.several ? undefined : found?.row;
    };
    const text = (code: string) => open(code)?.text;
    const detail = (code: string) => open(code)?.detail;
    const amount = (code: string) =>
      masked ? hidden : (text(code) ?? written.amount(rows.get(code)?.value ?? 0));
    const opens = (code: string) => {
      const row = counts.has(code) ? rows.get(code)?.row : undefined;
      return row !== undefined && (leads(row) || onCountryPress !== undefined);
    };
    /**
     * A name `Intl` wrote. The server's list of names and the browser's can differ by a word
     * („Falklandinseln“, „Falklandinseln (Malwinen)“): then the server's stays, and nothing is
     * drawn again for it.
     */
    const named = (code: string, className?: string) => (
      <span suppressHydrationWarning className={className}>
        {name(code)}
      </span>
    );
    const linked = (code: string, className?: string) => {
      const row = rows.get(code)?.row;
      if (!row || !opens(code)) return named(code, className && "truncate");
      if (!leads(row)) {
        return (
          <button
            type="button"
            tabIndex={-1}
            data-country={code}
            className={className}
            onClick={() => onCountryPress?.(row)}
          >
            {named(code)}
          </button>
        );
      }
      return renderAs(
        "a",
        row.render,
        { href: row.href, "data-country": code, className, children: named(code) },
        { tabIndex: -1 },
      );
    };
    const sentence = (code: string) =>
      [`${name(code)}: ${amount(code)}`, detail(code)].filter(Boolean).join(", ");
    return { name, text, detail, amount, sentence, opens, named, linked };
  }, [rows, counts, written, language, masked, hidden, onCountryPress]);
}

/**
 * The amounts as a table for assistive tech. Not drawn again with every country the pointer
 * reaches: of a map of the whole world it was most of the work.
 */
export const CountryTable = memo(function CountryTable({
  ref,
  label,
  unit,
  codes,
  words,
}: {
  ref: Ref<HTMLDivElement>;
  label: string;
  /** The head of the amounts, where they have a unit. */
  unit: string | undefined;
  codes: readonly string[];
  words: CountryWords;
}) {
  const { charts } = useLocale().messages;
  return (
    // Hidden by a box around it, as a table's caption would leak in Safari.
    <div ref={ref} className="sr-only">
      <table aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{charts.country}</th>
            <th scope="col">{unit ?? charts.amount}</th>
          </tr>
        </thead>
        <tbody>
          {codes.map((code) => (
            <tr key={code}>
              <th scope="row">{words.linked(code)}</th>
              <td>{[words.amount(code), words.detail(code)].filter(Boolean).join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
