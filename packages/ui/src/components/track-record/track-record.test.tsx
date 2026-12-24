import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import { donations, drives, luck, offers, summed, unsettled } from "./story-data";
import { TrackRecord, type TrackRecordProps } from "./track-record";

const blood = { data: drives, chance: luck, unit: donations, label: "Aktionen nach Art" };
const draw = (props: Partial<TrackRecordProps> = {}) =>
  renderToString(<TrackRecord {...blood} {...props} />).replaceAll("<!-- -->", "");
/** What assistive tech reads: the table, a line for each row of it. */
const table = (html: string) =>
  [
    ...html.slice(html.indexOf("<table>"), html.indexOf("</table>")).matchAll(/<tr>(.*?)<\/tr>/g),
  ].map(([, row]) =>
    [...row!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, cell]) => cell).join(" | "),
  );

describe("the table behind a track record", () => {
  it("says every try with its day, what it brought and what came of it, under its kind", () => {
    const rows = table(draw());
    expect(rows[0]).toBe("Versuch | Tag | Gegenüber üblich | Ergebnis");
    expect(rows[1]).toBe("Termin in der Berufsschule: Gewirkt 11 von 13");
    expect(rows).toContain("Brief an frühere Spender: Gewirkt 6 von 9, 1 noch offen");
    expect(rows).toContain("Fußball auf der Leinwand: Gewirkt 1 von 1, Noch kein Urteil");
    expect(rows).toHaveLength(1 + drives.length + drives.flatMap(({ tries }) => tries).length);
    expect(rows.filter((row) => row.includes("+262 Spenden | gewirkt"))).toHaveLength(1);
    expect(rows.filter((row) => row.includes("−34 Spenden | geschadet"))).toHaveLength(1);
    expect(rows.filter((row) => row.includes("+1 Spende | kann Zufall sein"))).toHaveLength(1);
  });

  it("tells a nought, one nobody knows, one still open and one on too little data apart", () => {
    const rows = table(draw({ data: unsettled }));
    expect(rows.some((row) => row.endsWith("±0 Spenden | kann Zufall sein"))).toBe(true);
    expect(rows.some((row) => row.endsWith(" |  | nicht bekannt"))).toBe(true);
    expect(rows.some((row) => row.endsWith("+34 Spenden | noch offen"))).toBe(true);
    expect(rows.some((row) => row.endsWith("+12 Spenden | zu wenig Daten"))).toBe(true);
    expect(rows).toContain("Lastenrad vor dem Markt: noch nicht versucht, Noch kein Urteil");
    expect(rows).toContain("Aushang im Rathaus: 2 nicht bekannt, Noch kein Urteil");
  });

  it("speaks the language of the page", () => {
    const html = renderToString(
      <LocaleProvider locale="en">
        <TrackRecord {...blood} unit={{ one: "donation", other: "donations" }} />
      </LocaleProvider>,
    ).replaceAll("<!-- -->", "");
    expect(table(html)[0]).toBe("Try | Day | Against the usual | Result");
    expect(html).toContain("Worked");
    expect(html).toContain("+262 donations</td><td>worked");
    expect(html).not.toMatch(/Gewirkt|Üblich|Zufall/);
  });

  it("takes words of the caller's own and keeps the others", () => {
    const html = draw({ words: { worked: "Gehalten", outcomes: { worked: "hielt" } } });
    expect(table(html)[1]).toBe("Termin in der Berufsschule: Gehalten 11 von 13");
    expect(html).toContain("+262 Spenden</td><td>hielt");
    expect(html).toContain("kann Zufall sein");
  });
});

describe("the sum of a kind", () => {
  const plain = (html: string) => html.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");

  it("stands under its count, written as its tries are, with a head of its own", () => {
    const html = draw({ data: summed });
    expect(plain(html)).toContain("Gewirkt|Zusammen|");
    expect(plain(html)).toContain("|11|von 13|+492 Spenden|");
    expect(table(html)[1]).toBe(
      "Termin in der Berufsschule: Gewirkt 11 von 13. Zusammen +492 Spenden",
    );
    // Without one there is neither.
    expect(draw()).not.toContain("Zusammen");
  });

  it("is left out where nobody knows it, and is not a nought", () => {
    const [school, ...others] = drives;
    const html = draw({
      data: [
        { ...school!, sum: null },
        { ...others[0]!, sum: 0 },
      ],
    });
    expect(html.match(/data-slot="track-record-sum"/g)).toHaveLength(1);
    expect(html).toContain("±0 Spenden");
    expect(draw({ data: [{ ...school!, sum: null }] })).not.toContain("Zusammen");
  });

  it("is hidden with the amounts, and has the caller's words", () => {
    const html = draw({ data: summed, masked: true });
    expect(html).not.toContain("492");
    expect(html).toContain("Zusammen Ausgeblendet");
    expect(draw({ data: summed, words: { sum: "In Summe" } })).toContain(". In Summe +492");
  });

  it("keeps the page's word where the caller's is undefined", () => {
    const none = { sum: undefined, usual: undefined, outcomes: { worked: undefined } };
    expect(draw({ data: summed, words: none })).toBe(draw({ data: summed }));
  });
});

describe("what is no kind of its own", () => {
  it("stands last, and not among those without a verdict where it has one", () => {
    const html = draw({ data: summed });
    expect(
      table(html)
        .filter((row) => !row.includes(" | "))
        .at(-1),
    ).toMatch(/^Alles andere: Gewirkt 3 von 5\./);
    // Its group follows theirs, and none is headed twice.
    expect(html.match(/<ul/g)).toHaveLength(3);
    expect(html.slice(0, html.indexOf("<table>")).match(/Noch kein Urteil/g)).toHaveLength(1);
    // Without them it ends the others.
    const sure = summed.filter(({ tries }) => tries.length > 3);
    expect(draw({ data: sure }).match(/<ul/g)).toHaveLength(1);
  });
});

describe("what a track record draws on the server", () => {
  const marks = (html: string) =>
    [...html.matchAll(/data-outcome="([a-z]+)"/g)].map(([, outcome]) => outcome!);

  it("is a mark for every try that has a value, and none for one nobody knows", () => {
    const known = drives.flatMap(({ tries }) => tries).filter(({ value }) => value !== null);
    expect(marks(draw())).toHaveLength(known.length);
    expect(
      marks(draw({ data: [{ name: "Aushang", tries: [{ name: "Mai", value: null }] }] })),
    ).toEqual([]);
  });

  it("follows the side that is good news and the least number of tries", () => {
    const [more, less] = [marks(draw()), marks(draw({ better: "less" }))];
    const count = (list: string[], outcome: string) => list.filter((one) => one === outcome).length;
    expect(count(more, "worked")).toBe(count(less, "worse"));
    expect(count(more, "worse")).toBe(count(less, "worked"));
    expect(draw({ minTries: 1 })).not.toMatch(/1 von 1, Noch kein Urteil/);
  });

  it("paints what worked in one of two colours", () => {
    expect(draw()).toContain("--worked:var(--lf-success)");
    expect(draw({ colors: "accent" })).toContain("--worked:var(--lf-accent)");
    expect(draw({ colors: "accent" })).not.toContain("var(--lf-success)");
  });

  it("names the mark of what did the contrary only where there is one", () => {
    expect(draw()).toContain("Geschadet");
    const calm = { name: "Aushang", tries: [{ name: "Mai", value: 30 }] };
    expect(draw({ data: [calm] })).not.toContain("Geschadet");
  });

  it("gives a try the ground it was judged by where that is another one", () => {
    const of = (value: number, chance?: readonly [number, number]) => {
      const html = draw({ data: [{ name: "Aushang", tries: [{ name: "Mai", value, chance }] }] });
      return {
        gap: html.includes("Mit eigenem Rahmen") && html.includes("bg-(--surface-below)"),
        piece: html.includes("Mit eigenem Rahmen") && /size-3\.5 bg-chance/.test(html),
      };
    };
    expect(of(9)).toEqual({ gap: false, piece: false });
    expect(of(30)).toEqual({ gap: false, piece: false });
    expect(of(9, [-6, 6])).toEqual({ gap: true, piece: false });
    expect(of(-9, [-6, 6])).toEqual({ gap: true, piece: false });
    expect(of(30, [-40, 40])).toEqual({ gap: false, piece: true });
  });

  it("says the range a try was judged by where that is its own", () => {
    const of = (chance: readonly [number, number], props: Partial<TrackRecordProps> = {}) =>
      table(
        draw({ data: [{ name: "Aushang", tries: [{ name: "Mai", value: 9, chance }] }], ...props }),
      ).at(-1);
    expect(of([-6, 6])).toMatch(/gewirkt \(−6 bis \+6 wäre Zufall\)$/);
    // Given the other way round it is the same range.
    expect(of([6, -6])).toBe(of([-6, 6]));
    expect(of([-16, 16])).toMatch(/kann Zufall sein$/);
    expect(of([-6, 6], { masked: true })).toMatch(/gewirkt$/);
  });

  it("paints what worked green on either side", () => {
    for (const better of ["more", "less"] as const) {
      const html = draw({ better });
      expect(html).toContain("--worked:var(--lf-success);--worse:var(--lf-danger)");
      const found = [...html.matchAll(/data-outcome="(worked|worse)"[^>]*bg-\((--[a-z-]+)/g)];
      expect(found.length).toBeGreaterThan(5);
      // What did harm is a ring in its colour, filled or not.
      for (const [, outcome, ink] of found)
        expect(ink).toBe(outcome === "worked" ? "--worked" : "--track-core");
    }
  });

  it("writes a moment as the day it falls on in the zone it is given", () => {
    const at = (timeZone?: string) =>
      table(
        draw({
          timeZone,
          data: [
            { name: "Aushang", tries: [{ name: "Mai", value: 9, date: "2026-05-03T23:30:00Z" }] },
          ],
        }),
      ).at(-1);
    expect(at("America/New_York")).toContain("3. Mai 2026");
    // A server does not know the reader's: Berlin's.
    expect(at()).toContain("4. Mai 2026");
  });

  it("explains the keys only where there is something to walk", () => {
    expect(draw()).toContain("Aktionen nach Art. Mit den Pfeiltasten durch die Versuche gehen.");
    expect(draw({ onTryClick: () => undefined })).toContain("mit der Eingabetaste einen öffnen.");
    const none = draw({ data: [{ name: "Aushang", tries: [] }] });
    expect(none).not.toContain("Pfeiltasten");
    expect(none).not.toContain("tabindex");
  });

  it("is the caller's own words without a kind", () => {
    const html = draw({ data: [], empty: <p>Noch nichts versucht.</p> });
    expect(html).toContain("Noch nichts versucht.");
    expect(html).toContain('aria-label="Aktionen nach Art"');
    expect(html).not.toContain("<table>");
  });

  it("writes amounts by their format, on the scale with a sign", () => {
    const html = draw({
      data: offers,
      chance: [-110, 110],
      unit: undefined,
      format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 },
    });
    expect(html).toContain("+200\u00a0€");
    expect(html).toContain("−200\u00a0€");
    expect(html).toContain("+640\u00a0€</td>");
  });
});

describe("a track record whose amounts are hidden", () => {
  it("holds no amount anywhere, and still says what works", () => {
    const values = drives.flatMap(({ tries }) => tries.map(({ value }) => value));
    for (const html of [
      draw({ masked: true }),
      renderToString(
        <MaskProvider masked>
          <TrackRecord {...blood} />
        </MaskProvider>,
      ).replaceAll("<!-- -->", ""),
    ]) {
      for (const value of values)
        if (value) expect(html).not.toMatch(new RegExp(`[+−]${Math.abs(value)}\\b`));
      expect(html).toContain("Gewirkt 11 von 13");
      expect(html).toContain("Ausgeblendet</td><td>gewirkt");
      expect(html).toContain("Üblich");
      expect(html).not.toMatch(/[+−]20</);
    }
  });
});
