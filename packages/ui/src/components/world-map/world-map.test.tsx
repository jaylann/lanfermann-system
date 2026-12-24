import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import type { WorldMapCountry } from "./types";
import { WorldMap, type WorldMapProps } from "./world-map";

const visitors = { one: "Besucher", other: "Besucher" };
const orders = { one: "Bestellung", other: "Bestellungen" };

// React marks where one piece of text ends and the next begins; the no-break space before a sign
// is read as a plain one.
const text = (html: string) => html.replaceAll("<!-- -->", "").replace(/[\u00a0\u202f]/g, " ");
const draw = (data: readonly WorldMapCountry[], props?: Partial<WorldMapProps>) =>
  text(renderToString(<WorldMap label="Besucher nach Land" data={data} {...props} />));

/** The table for assistive tech, as `[name, amount]` by row. */
const table = (html: string) =>
  [...html.matchAll(/<th scope="row">(.*?)<\/th><td>(.*?)<\/td>/g)].map(([, name = "", amount]) => [
    name.replace(/<[^>]+>/g, ""),
    amount,
  ]);
/** The step a country is drawn in, or `undefined` where it is drawn without an amount. */
const stepOf = (html: string, code: string) =>
  new RegExp(`data-code="${code}" data-step="(\\d)"`).exec(html)?.[1];

describe("a world map's countries", () => {
  it("are drawn on the server, each with its step, and listed from the most to the least", () => {
    const html = draw(
      [
        { code: "FR", value: 40 },
        { code: "de", value: 1200 },
        { code: "AT", value: 1 },
        { code: "CH", value: 0 },
      ],
      { unit: orders },
    );
    expect(html.match(/<path d="[^"]+" data-code="DE"/g)).toHaveLength(1);
    expect(stepOf(html, "DE")).toBe("4");
    expect(stepOf(html, "AT")).toBe("1");
    expect(stepOf(html, "CH")).toBeUndefined();
    expect(html).toContain('data-code="CH"');
    expect(table(html)).toEqual([
      ["Deutschland", "1.200 Bestellungen"],
      ["Frankreich", "40 Bestellungen"],
      ["Österreich", "1 Bestellung"],
    ]);
  });

  it("are named in the page's language, or by the caller", () => {
    const data = [
      { code: "DE", value: 1200 },
      { code: "GB", value: 3, name: "England" },
    ];
    const html = text(
      renderToString(
        <LocaleProvider locale="en">
          <WorldMap label="Visitors by country" data={data} />
        </LocaleProvider>,
      ),
    );
    expect(table(html)).toEqual([
      ["Germany", "1,200"],
      ["England", "3"],
    ]);
  });

  it("keep one against a million apart, and stand alone", () => {
    const html = draw([
      { code: "DE", value: 1_000_000 },
      { code: "AT", value: 1 },
    ]);
    expect(stepOf(html, "DE")).not.toBe(stepOf(html, "AT"));
    const alone = draw([{ code: "LI", value: 1 }]);
    expect(stepOf(alone, "LI")).toBe("4");
    expect(table(alone)).toEqual([["Liechtenstein", "1"]]);
  });

  it("say the caller's own words for an amount, and a second fact after it", () => {
    const html = draw(
      [
        { code: "DE", value: 412, detail: "57 %" },
        { code: "MT", value: 4, text: "unter 10 Besucher", detail: "1 %" },
      ],
      { unit: visitors },
    );
    expect(table(html)).toEqual([
      ["Deutschland", "412 Besucher, 57 %"],
      ["Malta", "unter 10 Besucher, 1 %"],
    ]);
  });
});

describe("the names a page gives", () => {
  const data = [
    { code: "BA", value: 4 },
    { code: "GB", value: 3, name: "England" },
    { code: "", value: 2 },
    { code: "constructor", value: 1 },
  ];
  const names = { BA: "Bosnien-Herzegowina", GB: "Britannien", "": "Ohne Land", US: "" };

  it("are used by a table or a function, and a row's own comes first", () => {
    const expected = [
      ["Bosnien-Herzegowina", "4"],
      ["England", "3"],
      ["Ohne Land", "2"],
      ["Unbekannte Region", "1"],
    ];
    expect(table(draw(data, { names }))).toEqual(expected);
    const asFunction = (code: string) => (names as Record<string, string>)[code];
    expect(table(draw(data.slice(0, 3), { names: asFunction }))).toEqual(expected.slice(0, 3));
    // The line above, too.
    expect(draw(data, { names })).toMatch(/Am meisten: .*Bosnien-Herzegowina<\/span>/);
  });

  it("leave the kit's where they have none", () => {
    expect(table(draw([{ code: "US", value: 4 }], { names }))).toEqual([["USA", "4"]]);
    expect(table(draw([{ code: "DE", value: 4 }], { names: () => undefined }))).toEqual([
      ["Deutschland", "4"],
    ]);
  });
});

describe("a world map's country with a text and no value", () => {
  const francs = { code: "CH", value: null, text: "12,50 CHF", detail: "drei Verkäufe" };
  const euro = { style: "currency", currency: "EUR" } as const;

  it("is in the table after those with a value, as one with a value is", () => {
    const html = draw([francs, { code: "AT", value: 3 }, { code: "DE", value: 40 }], {
      format: euro,
    });
    expect(table(html)).toEqual([
      ["Deutschland", "40,00 €"],
      ["Österreich", "3,00 €"],
      ["Schweiz", "12,50 CHF, drei Verkäufe"],
    ]);
  });

  it("has no colour of the scale and is not the one with the most", () => {
    const html = draw([francs, { code: "AT", value: 3 }], { format: euro });
    expect(stepOf(html, "CH")).toBe("0");
    expect(stepOf(html, "AT")).toBe("4");
    // Of one amount alone there is no most.
    expect(html).not.toContain("Am meisten");
    expect(draw([francs])).not.toMatch(/Am meisten|world-map-named/);
  });

  it("alone keeps `empty` away and the keys on the map", () => {
    const html = draw([francs], { empty: "Noch kein Umsatz." });
    expect(html).not.toContain("Noch kein Umsatz.");
    expect(html).toMatch(/data-slot="world-map-map"[^>]*tabindex="0"/);
    expect(table(html)).toEqual([["Schweiz", "12,50 CHF, drei Verkäufe"]]);
  });

  it("leads where the others do, and is named under the map where that has no place for it", () => {
    const html = draw([
      { ...francs, href: "/ch" },
      { ...francs, code: "EU", name: "Europa" },
    ]);
    expect(html.match(/<a [^>]*href="\/ch"/g)?.length).toBeGreaterThanOrEqual(2);
    expect(html).toContain("Nicht auf der Karte:");
    expect(table(html).map(([name]) => name)).toEqual(["Schweiz", "Europa"]);
  });

  it("is nothing where its value is nought", () => {
    const html = draw([{ ...francs, value: 0 }], { empty: "Noch kein Umsatz." });
    expect(html).toContain("Noch kein Umsatz.");
    expect(table(html)).toEqual([]);
  });
});

describe("a world map given a country twice", () => {
  it("says the sum, and drops the words that were about one part of it", () => {
    const html = draw(
      [
        { code: "DE", value: 4, text: "unter 10 Besucher", detail: "1 %", name: "Inland" },
        { code: "de", value: 900, detail: "80 %" },
      ],
      { unit: visitors },
    );
    expect(table(html)).toEqual([["Inland", "904 Besucher"]]);
    expect(html).not.toMatch(/unter 10|1 %|80 %/);
  });
});

describe("a world map at rest", () => {
  const named = (html: string) => html.includes('data-slot="world-map-named"');

  it("names no country as the one with the most where every amount is below zero", () => {
    const refunds = [
      { code: "DE", value: -5 },
      { code: "FR", value: -9 },
    ];
    const html = draw(refunds, { unit: visitors });
    expect(html).not.toContain("Am meisten");
    expect(named(html)).toBe(false);
    expect(table(html).map(([name]) => name)).toEqual(["Deutschland", "Frankreich"]);
    expect(named(draw([...refunds, { code: "AT", value: 1 }]))).toBe(true);
  });

  it("says the caller's sentence to assistive tech as well, whole, and marks no country", () => {
    const summary = "Vier von fünf kommen aus dem Inland.";
    const html = draw([{ code: "DE", value: 5 }], { summary });
    const heard = html.replace(/<p aria-hidden="true"[^>]*>.*?<\/p>/gs, "");
    expect(heard).toContain(summary);
    expect(named(html)).toBe(false);
  });
});

describe("a world map without a place for something", () => {
  it("names it under the map and in the table, and never fails at a code", () => {
    const html = draw(
      [
        { code: "DE", value: 5 },
        { code: "", value: 9 },
        { code: "EU", value: 3, name: "EU, Land unbekannt" },
        { code: "constructor", value: 1 },
      ],
      { unit: visitors },
    );
    expect(html).toContain("Nicht auf der Karte:");
    expect(table(html)).toEqual([
      ["Deutschland", "5 Besucher"],
      ["Unbekannte Region", "9 Besucher"],
      ["EU, Land unbekannt", "3 Besucher"],
      ["Unbekannte Region", "1 Besucher"],
    ]);
  });

  it("says that no country is known where every amount is from nowhere, whatever `empty` says", () => {
    const html = draw([{ code: "", value: 9 }], { empty: "Noch war niemand da." });
    expect(html).toContain("Zu diesen Werten ist kein Land bekannt.");
    expect(html).not.toContain("Noch war niemand da.");
    expect(table(html)).toEqual([["Unbekannte Region", "9"]]);
  });

  it("has no tab stop, no key and no country's name while nothing has an amount", () => {
    for (const data of [[], [{ code: "DE", value: 0 }], [{ code: "FR", value: null }]]) {
      const html = draw(data, { empty: "In diesem Zeitraum war niemand da." });
      expect(html).toContain("In diesem Zeitraum war niemand da.");
      expect(html).toContain('data-code="DE"');
      // The scale keeps its row, so the page does not move when the first amounts arrive.
      expect(html).toContain("Weniger");
      expect(html).not.toMatch(/tabindex|data-step|Ganze Welt|Deutschland|Frankreich|NaN/i);
    }
  });
});

describe("a masked world map", () => {
  const data = [
    { code: "DE", value: 83471.5, detail: "91 %", href: "/laender/de" },
    { code: "AT", value: 1, text: "unter 52 Euro" },
    { code: "", value: 7316 },
  ];
  const euro = { style: "currency", currency: "EUR" } as const;
  /** What can be read, by eye or by assistive tech: the text and every label, no drawing. */
  const readable = (html: string) =>
    [...html.replace(/<svg.*?<\/svg>/gs, "").matchAll(/>([^<]+)|(?:aria-label|title)="([^"]*)"/g)]
      .map(([, inside, named]) => inside ?? named)
      .join(" ");

  it("tells where and never how much: no figure, no share, no word of the caller's", () => {
    const html = draw(data, { format: euro, masked: true });
    expect(readable(html)).toContain("Deutschland");
    expect(readable(html)).not.toMatch(/\d|unter/);
    expect(html).not.toMatch(/83\.?471|7\.?316|91 %|unter 52/);
    expect(stepOf(html, "DE")).toBe("4");
    expect(table(html)).toEqual([
      ["Deutschland", "Ausgeblendet"],
      ["Österreich", "Ausgeblendet"],
      ["Unbekannte Region", "Ausgeblendet"],
    ]);
  });

  it("keeps the currency a row's text is in", () => {
    const francs = { code: "CH", value: 13, text: "12,50 CHF", currency: "chf" };
    const nowhere = { ...francs, code: "", value: null, text: "9,00 $", currency: "USD" };
    const html = draw([francs, nowhere], { format: euro, unit: orders, masked: true });
    expect(table(html)).toEqual([
      ["Schweiz", "Ausgeblendet, CHF"],
      ["Unbekannte Region", "Ausgeblendet, $"],
    ]);
    // In the line above and under the map: the sign beside the glyphs, and no word for a count.
    const seen = readable(html.replace(/<table.*<\/table>/s, ""));
    expect(seen).toMatch(/Schweiz\s+· +CHF/);
    expect(seen).toMatch(/Unbekannte Region\s+\$/);
    expect(seen).not.toMatch(/€|Bestellungen|\d/);
    expect(table(draw([francs], { format: euro }))).toEqual([["Schweiz", "12,50 CHF"]]);
  });

  it("claims no currency for a text without a value, and the map's own for any other", () => {
    const seen = (row: WorldMapCountry) =>
      readable(draw([row], { format: euro, masked: true, summary: "Umsatz" }));
    const elsewhere = { code: "", value: null, text: "12,50 CHF" };
    expect(seen(elsewhere)).not.toMatch(/€|CHF|\d/);
    expect(seen({ ...elsewhere, value: 13 })).toContain("€");
    // Said without a text, of a row given twice or as no code of a currency, it says nothing.
    expect(seen({ code: "", value: 13, currency: "CHF" })).toContain("€");
    expect(seen({ code: "", value: 13, text: "12,50 Fr.", currency: "Franken" })).toContain("€");
    const twice = [{ code: "", value: 13, text: "12,50 CHF", currency: "CHF" }];
    expect(
      table(draw([...twice, ...twice], { format: euro, masked: true })).map(([, amount]) => amount),
    ).toEqual(["Ausgeblendet"]);
  });

  it("lists what is hidden, and no country that has nothing", () => {
    const rows = [
      { code: "DE", value: 1284.5 },
      { code: "FR", value: 0 },
      { code: "ES", value: null },
      { code: "CH", value: null, text: "12,50 CHF", currency: "CHF" },
      { code: "PL", value: -5 },
    ];
    expect(table(draw(rows, { format: euro, masked: true }))).toEqual([
      ["Deutschland", "Ausgeblendet"],
      ["Polen", "Ausgeblendet"],
      ["Schweiz", "Ausgeblendet, CHF"],
    ]);
  });

  it("does not tell one from many by its unit", () => {
    const html = draw([{ code: "DE", value: 1 }], { unit: orders, masked: true });
    expect(readable(html)).toContain("Bestellungen");
    expect(readable(html)).not.toMatch(/Bestellung\b/);
  });

  it("follows a provider, and its own `masked` wins over it", () => {
    const under = (masked?: boolean) =>
      text(
        renderToString(
          <MaskProvider masked>
            <WorldMap label="Umsatz nach Land" data={data} format={euro} masked={masked} />
          </MaskProvider>,
        ),
      );
    expect(under()).not.toContain("83.471,50");
    expect(under(false)).toContain("83.471,50 €");
  });
});

describe("a world map whose countries lead somewhere", () => {
  const tags = (html: string, tag: string) =>
    [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, "g"))].map(([found]) => found);

  it("has its links in the drawing and in the table, none of them a tab stop of its own", () => {
    const html = draw([
      { code: "DE", value: 5, href: "/laender/de" },
      { code: "FR", value: 3 },
      { code: "IT", value: 0, href: "/laender/it" },
    ]);
    const links = tags(html, "a");
    expect(links.length).toBeGreaterThanOrEqual(2);
    for (const link of links) {
      expect(link).toContain('href="/laender/de"');
      expect(link).toContain('tabindex="-1"');
    }
  });

  it("has no link anywhere for an empty address", () => {
    expect(tags(draw([{ code: "DE", value: 5, href: "" }]), "a")).toEqual([]);
  });

  it("takes a router's link in place of the `<a>`", () => {
    const html = draw([{ code: "DE", value: 5, render: <a href="/de" data-router="" /> }]);
    expect(tags(html, "a").length).toBeGreaterThanOrEqual(2);
    for (const link of tags(html, "a")) expect(link).toContain("data-router");
  });

  it("has keys where a press is only told to the page", () => {
    const html = draw([{ code: "DE", value: 5 }], { onCountryPress: () => {} });
    expect(tags(html, "a")).toEqual([]);
    expect(tags(html, "button").some((tag) => tag.includes('data-country="DE"'))).toBe(true);
  });
});
