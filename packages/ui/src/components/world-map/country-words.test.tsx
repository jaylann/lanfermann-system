import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { useAmount } from "@/internal/chart/amount";

import { useCountryWords } from "./country-words";
import type { WorldMapCountry } from "./types";
import { tallyOf } from "./world";

const euro = { style: "currency", currency: "EUR" } as const;
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

/** What the map would say of each of `codes`, with the amounts shown or hidden. */
function say(data: readonly WorldMapCountry[], codes: readonly string[], masked: boolean) {
  const { rows, ranked, worded } = tallyOf(data);
  let said: { amount: string; sentence: string; hidden: boolean }[] = [];
  function Words() {
    const written = useAmount(undefined, euro, "de");
    const told = useCountryWords({
      rows,
      counts: new Set([...ranked, ...worded]),
      names: undefined,
      unit: undefined,
      format: euro,
      written,
      language: "de",
      masked,
      onCountryPress: undefined,
    });
    said = codes.map((code) => ({
      amount: plain(told.amount(code)),
      sentence: plain(told.sentence(code)),
      hidden: told.hidden(code) !== undefined,
    }));
    return null;
  }
  renderToString(<Words />);
  return said;
}

describe("what a map says of a country without an amount", () => {
  const data = [
    { code: "DE", value: 83471.5 },
    { code: "NO", value: 0 },
    { code: "ES", value: null },
    { code: "SE", value: 5, text: "5,00 Euro" },
    { code: "SE", value: -5, text: "minus 5,00 Euro" },
  ];
  const none = ["FR", "NO", "ES", "SE"];

  it("is the same whether the amounts are hidden or shown", () => {
    const hidden = say(data, none, true);
    expect(hidden).toEqual(say(data, none, false));
    expect(hidden[0]).toEqual({ amount: "0,00 €", sentence: "Frankreich: 0,00 €", hidden: false });
    expect(new Set(hidden.map(({ amount }) => amount))).toEqual(new Set(["0,00 €"]));
  });

  it("is told apart from a hidden amount, also one that has no colour", () => {
    const rows = [
      { code: "DE", value: 1 },
      { code: "PL", value: -12.5 },
      { code: "CH", value: null, text: "12,50 CHF" },
      { code: "IT", value: 0, text: "kaum etwas" },
    ];
    for (const { amount, hidden } of say(rows, ["DE", "PL", "CH", "IT"], true)) {
      expect(amount).toBe("Ausgeblendet");
      expect(hidden).toBe(true);
    }
  });
});
