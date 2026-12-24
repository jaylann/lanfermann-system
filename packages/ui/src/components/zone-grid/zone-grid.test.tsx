import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import {
  approvals,
  atTheBottom,
  countries,
  deliveries,
  eightPlants,
  partlyKnown,
  searchZones,
  spread,
  twentyCountries,
} from "./story-data";
import { ZoneGrid, type ZoneGridProps, type ZoneGridZone } from "./zone-grid";
import { longestReadings, type Standing, standingAt, tallyZones, zoneLooks } from "./zones";

const looks = zoneLooks(searchZones);

describe("the zones of a grid", () => {
  const shareOf = (key: string) => / (\d+)%, /.exec(looks.get(key)!.fill)?.[1];

  it("run from the best to the last at even steps, and `none` is no step at all", () => {
    expect(["top", "first", "below"].map(shareOf)).toEqual(["100", "50", "0"]);
    expect([...looks.values()].map(({ edge }) => edge)).toEqual([3, 2, 1, 0]);
    expect(looks.get("none")?.fill).toBe("var(--lf-zone-none)");
  });

  it("keep their order wherever a `none` stands, and one alone is the best", () => {
    const none: ZoneGridZone = { key: "none", label: "Keiner", none: true };
    const only = zoneLooks([none, { key: "only", label: "Dabei" }]).get("only");
    expect(only?.fill).toBe(looks.get("top")?.fill);
    expect(only?.edge).toBe(1);
  });
});

describe("what stands where a row and a column cross", () => {
  const [bag] = partlyKnown;
  const column = (key: string) => countries.find((one) => one.key === key);

  it("tells an entry in a zone, one nobody knows and no entry apart", () => {
    expect(standingAt(bag, column("DE"), looks)).toMatchObject({ kind: "placed" });
    expect(standingAt(bag, column("AT"), looks)).toMatchObject({ kind: "unknown" });
    expect(standingAt(bag, column("IT"), looks)).toEqual({ kind: "absent" });
  });

  it("takes an empty text for no place", () => {
    const row = { key: "a", label: "a", cells: { DE: { zone: "top", value: "" } } };
    expect(standingAt(row, column("DE"), looks)).toMatchObject({
      kind: "placed",
      value: undefined,
    });
    expect(tallyZones([row], countries, looks).figures).toBe(false);
  });

  it("does not know a zone the grid does not have", () => {
    const row = { key: "a", label: "a", cells: { DE: { zone: "elsewhere" } } };
    expect(standingAt(row, column("DE"), looks)).toMatchObject({ kind: "unknown" });
  });

  it("counts what is drawn, and what nobody knows apart", () => {
    expect(tallyZones(partlyKnown, countries, looks)).toMatchObject({
      all: 8,
      reached: 4,
      unknown: 3,
      steps: 1,
      figures: true,
    });
    // Only the columns the grid has: an entry under any other key is not drawn.
    expect(tallyZones(spread, countries.slice(0, 1), looks)).toMatchObject({ all: 5, reached: 5 });
    expect(tallyZones(atTheBottom, countries, looks)).toMatchObject({ reached: 0, figures: false });
  });

  it("names only the zones that are drawn", () => {
    const drawn = (rows: typeof spread) =>
      tallyZones(rows, countries, looks).drawn.map(({ zone }) => zone.key);
    expect(drawn(spread)).toEqual(["top", "first", "below", "none"]);
    expect(drawn(atTheBottom)).toEqual(["none"]);
  });
});

describe("the longest there is to read", () => {
  it("is told by row, column and what stands there together, the longest first", () => {
    const rows = [
      { key: "a", label: "Lenkertasche", cells: { DE: { zone: "none" } } },
      { key: "b", label: "Rucksack", cells: { DE: { zone: "top" }, AT: { zone: "none" } } },
    ];
    const said = (standing: Standing) =>
      standing.kind === "placed" ? standing.look.zone.label : "–";
    const longest = longestReadings(rows, countries.slice(0, 3), looks, said);
    expect(longest.map(({ row, column, said: place }) => row + column + place)).toEqual([
      "Lenkertasche,\u00a0Deutschland · Nicht gelistet",
      "Rucksack,\u00a0Deutschland · Platz 1 bis 3",
      "Rucksack,\u00a0Österreich · Nicht gelistet",
      "Lenkertasche,\u00a0Österreich · –",
      "Lenkertasche,\u00a0Schweiz · –",
      "Rucksack,\u00a0Schweiz · –",
    ]);
    // A handful of a large grid, whichever way they are counted.
    expect(
      longestReadings(deliveries, eightPlants, zoneLooks(approvals), said).length,
    ).toBeLessThanOrEqual(16);
  });
});

// React marks where one piece of text ends and the next begins.
const html = (props: Partial<ZoneGridProps> = {}) =>
  renderToString(
    <ZoneGrid
      label="Platz in der Suche"
      zones={searchZones}
      columns={countries}
      rows={spread}
      rowsLabel="Suche"
      detailLabel="Beliebtheit"
      valueLabel="Platz"
      {...props}
    />,
  ).replaceAll("<!-- -->", "");
const count = (text: string, part: string | RegExp) => text.split(part).length - 1;

describe("a zone grid as a table", () => {
  it("has a head, a row for each row and a cell for each column in every one", () => {
    const text = html();
    expect(count(text, 'role="row"')).toBe(1 + spread.length);
    expect(count(text, 'role="rowheader"')).toBe(spread.length);
    // The rows, their detail, the columns and the steps.
    expect(count(text, 'role="columnheader"')).toBe(1 + 1 + countries.length + 1);
    expect(count(text, 'role="gridcell"')).toBe(spread.length * (1 + countries.length + 1));
  });

  it("says a place and its zone, a zone nobody knows and a place without an entry", () => {
    const text = html({ rows: partlyKnown });
    expect(text).toContain('<span class="sr-only">Platz 4, 4 bis 10</span>');
    expect(text).toContain('<span class="sr-only">Nicht gelistet</span>');
    expect(text).toContain('<span class="sr-only">nicht bekannt</span>');
    expect(text).toContain('<span class="sr-only">Nicht dabei</span>');
    expect(text).toContain('<span class="sr-only">Deutschland</span>');
  });

  it("has one stop for all its cells", () => {
    expect(count(html(), 'data-stop="" tabindex="0"')).toBe(1);
    expect(count(html(), 'data-stop="" tabindex="-1"')).toBe(spread.length * countries.length - 1);
  });

  it("says a step on its key and nowhere else", () => {
    const text = html({
      rows: [
        {
          key: "a",
          label: "fahrradtasche",
          cells: { DE: { zone: "none", href: "#de", step: { label: "Übersetzen", href: "#los" } } },
        },
      ],
    });
    expect(count(text, "Übersetzen")).toBe(1);
    expect(count(text, 'href="#los"')).toBe(1);
    expect(count(text, 'href="#de"')).toBe(1);
  });
});

describe("what a zone grid draws", () => {
  it("is raised only where something can be pressed", () => {
    const rows = [
      {
        key: "a",
        label: "a",
        cells: {
          DE: { zone: "top", value: 1 },
          AT: { zone: "top", value: 2, href: "" },
          CH: { zone: "top", value: 3, step: { label: "Prüfen" } },
        },
      },
    ];
    expect(html({ rows })).not.toContain("depth-raised");
    expect(html({ rows: [{ ...rows[0]!, cells: { DE: { zone: "top", href: "#a" } } }] })).toContain(
      "depth-raised",
    );
  });

  it("writes numbers in its language and texts as they are", () => {
    const rows = [
      {
        key: "a",
        label: "a",
        detail: 12_400,
        cells: { DE: { zone: "top", value: 1.4 }, AT: { zone: "top", value: "1a" } },
      },
    ];
    expect(html({ rows })).toMatch(/>12\.400<.*>1,4<.*>1a</);
    expect(
      renderToString(
        <LocaleProvider locale="en">
          <ZoneGrid label="Grades" zones={searchZones} columns={countries} rows={rows} />
        </LocaleProvider>,
      ),
    ).toMatch(/>1\.4</);
  });

  it("says that a detail is not known", () => {
    expect(count(html({ rows: partlyKnown }), '<span class="italic">nicht bekannt</span>')).toBe(2);
  });

  it("writes the zones where there are no figures, and only the dash is left to explain", () => {
    const text = html({
      rows: [{ key: "a", label: "a", cells: { DE: { zone: "first" }, AT: { zone: "none" } } }],
    });
    expect(count(text, /<span class="[^"]*truncate[^"]*">4 bis 10</)).toBe(1);
    const legend = text.split('data-slot="zone-grid-legend"')[1]!.split("</p>")[0]!;
    expect(legend).toContain("Nicht gelistet");
    expect(legend).not.toContain("4 bis 10");
  });

  it("puts the steps under their row past nine columns", () => {
    const under = "@2xl:col-span-full";
    expect(html()).not.toContain(under);
    expect(html({ columns: twentyCountries })).toContain(under);
  });

  it("counts, or says the summary, or nothing where every zone is a good one", () => {
    expect(html()).toContain("</span> von 19 erreicht");
    expect(html({ rows: partlyKnown })).toMatch(/<\/span> von 8 erreicht, .*>3 nicht bekannt</);
    expect(html({ summary: "Zwei neue Plätze." })).not.toContain("von 19");
    expect(html({ zones: searchZones.slice(0, 3) })).not.toContain("erreicht");
  });

  it("keeps room for the longest there is to read, unseen, in a server's html", () => {
    const text = html({ columns: eightPlants, zones: approvals, rows: deliveries });
    expect(text).toContain('data-text="Reißverschlüsse Kern,\u00a0"');
    expect(text).toContain('data-text="Kaiserslautern · Nicht zugelassen"');
    // Written by CSS: no text a reader or a test could find.
    expect(text).not.toContain(">Kaiserslautern · ");
    expect(text).not.toContain('data-slot="zone-grid-readout"');
  });

  it("says that it is empty, and draws no head", () => {
    expect(html({ rows: [], empty: "Noch nichts." })).toContain("Noch nichts.");
    expect(html({ rows: [] })).not.toContain('role="grid"');
  });
});

describe("a masked zone grid", () => {
  it("holds no figure of a cell or a row anywhere, and keeps the zones", () => {
    for (const text of [
      html({ masked: true }),
      renderToString(
        <MaskProvider masked>
          <ZoneGrid
            label="Platz"
            zones={searchZones}
            columns={countries}
            rows={spread}
            detailLabel="Beliebtheit"
            valueLabel="Platz"
          />
        </MaskProvider>,
      ),
    ]) {
      // 17 is the count above as well, which stays.
      expect(text).not.toMatch(/>(?:92|77|74|53|39|22|29|33|16|13|10)</);
      expect(text).not.toMatch(/Platz \d+,/);
      expect(text).toContain('<span class="sr-only">Ausgeblendet</span>');
      expect(text).toContain('<span class="sr-only">Platz 1 bis 3</span>');
    }
  });
});
