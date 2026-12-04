import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DescriptionGrid, DescriptionGridItem } from "./description-grid";

const terms = (html: string) =>
  [...html.matchAll(/<dt[^>]*>([^<]*)<\/dt>/g)].map((match) => match[1]);

describe("a description grid from items", () => {
  it("draws each fact as its term over its details, in order", () => {
    const html = renderToStaticMarkup(
      <DescriptionGrid
        items={[
          { term: "Art", details: "PDF-Dokument" },
          { term: "Seiten", details: 4 },
        ]}
      />,
    );
    expect(terms(html)).toEqual(["Art", "Seiten"]);
    expect(html).toContain(">PDF-Dokument</dd>");
    expect(html).toContain(">4</dd>");
  });

  it("leaves out a fact without a value, but keeps a zero", () => {
    const html = renderToStaticMarkup(
      <DescriptionGrid
        items={[
          { term: "Leer", details: null },
          { term: "Fehlt", details: undefined },
          { term: "Aus", details: false },
          { term: "Ohne Text", details: "" },
          { term: "Anhänge", details: 0 },
        ]}
      />,
    );
    expect(terms(html)).toEqual(["Anhänge"]);
  });

  it("gives a wide fact the whole row, and leaves out an action it has no room for", () => {
    const html = renderToStaticMarkup(
      <DescriptionGrid
        items={[
          { term: "Größe", details: "1,2 MB", action: <button>Kopieren</button> },
          { term: "Adresse", details: "https://lanfermann.dev/rechnungen/r-2026-0112", wide: true },
        ]}
      />,
    );
    expect(html.match(/col-span-2/g)).toHaveLength(1);
    expect(html.indexOf("col-span-2")).toBeGreaterThan(html.indexOf("Größe"));
    expect(html).not.toContain("Kopieren");
  });

  it("draws children after the facts", () => {
    const html = renderToStaticMarkup(
      <DescriptionGrid items={[{ term: "Art", details: "PDF-Dokument" }]}>
        <DescriptionGridItem term="Geändert">31. März</DescriptionGridItem>
      </DescriptionGrid>,
    );
    expect(terms(html)).toEqual(["Art", "Geändert"]);
  });

  it("draws an empty grid for no facts", () => {
    expect(renderToStaticMarkup(<DescriptionGrid items={[]} />)).toMatch(/^<dl[^>]*><\/dl>$/);
  });
});
