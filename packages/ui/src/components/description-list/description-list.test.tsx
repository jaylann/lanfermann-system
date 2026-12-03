import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { DescriptionItem } from "./description-item";
import { DescriptionDetails, DescriptionList, DescriptionTerm } from "./description-list";

const terms = (html: string) =>
  [...html.matchAll(/<dt[^>]*>([^<]*)<\/dt>/g)].map((match) => match[1]);
const list = (items: readonly DescriptionItem[]) =>
  renderToStaticMarkup(<DescriptionList items={items} />);

describe("a description list from items", () => {
  it("draws each fact as its term and its details, in order", () => {
    const html = list([
      { term: "Rechnungsnummer", details: "R-2026-0112" },
      { term: "Betrag", details: "1.240,00 €" },
    ]);
    expect(terms(html)).toEqual(["Rechnungsnummer", "Betrag"]);
    expect(html).toContain(">R-2026-0112</dd>");
    expect(html).toContain(">1.240,00 €</dd>");
  });

  it("leaves out a fact without a value, label and all, but keeps a zero", () => {
    const html = list([
      { term: "Leer", details: null },
      { term: "Fehlt", details: undefined },
      { term: "Aus", details: false },
      { term: "Ohne Text", details: "" },
      { term: "Keine Anhänge", details: [] },
      { term: "Mahnungen", details: 0 },
    ]);
    expect(terms(html)).toEqual(["Mahnungen"]);
    expect(html.match(/<dd/g)).toHaveLength(1);
    expect(html).toContain(">0</dd>");
  });

  it("puts a fact's action at the end of its row, and keeps no room for an empty one", () => {
    const html = list([
      {
        term: "IBAN",
        details: "DE89 3704 0044 0532 0130 00",
        action: <button>Kopieren</button>,
      },
      { term: "Bezahlt am", details: "12. November 2026", action: false },
    ]);
    expect(html.match(/<button>Kopieren<\/button>/g)).toHaveLength(1);
    // The row without an action is laid out as one without: no flex row, no empty slot.
    expect(html.match(/justify-between/g)).toHaveLength(1);
  });

  it("draws children after the facts", () => {
    const html = renderToStaticMarkup(
      <DescriptionList items={[{ term: "Kunde", details: "Bäckerei Kornprobst" }]}>
        <DescriptionTerm>Stand</DescriptionTerm>
        <DescriptionDetails>Versendet</DescriptionDetails>
      </DescriptionList>,
    );
    expect(terms(html)).toEqual(["Kunde", "Stand"]);
  });

  it("draws an empty list for no facts", () => {
    expect(list([])).toMatch(/<dl[^>]*><\/dl>/);
  });
});
