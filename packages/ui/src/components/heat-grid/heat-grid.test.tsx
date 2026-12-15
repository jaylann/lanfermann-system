import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HeatGrid, type HeatGridColumn, type HeatGridRow } from "./heat-grid";

const columns: HeatGridColumn[] = [
  { key: "d1", label: "1", name: "Tag 1" },
  { key: "d7", label: "7", name: "Tag 7" },
  { key: "d14", label: "14", name: "Tag 14" },
];

const rows: HeatGridRow[] = [
  { key: "a", label: "2. Nov.", detail: "184", name: "2. November", values: [0.4, 0, 0.1] },
  { key: "b", label: "3. Nov.", detail: "160", name: "3. November", values: [0.3, Number.NaN] },
];

// React marks where one piece of text ends and the next begins; the no-break space before a
// percent sign is read as a plain one.
const text = (html: string) => html.replaceAll("<!-- -->", "").replace(/[\u00a0\u202f]/g, " ");

describe("a heat grid's cells", () => {
  it("tells a cell not counted yet from nought, in the picture and the table", () => {
    const html = text(
      renderToString(
        <HeatGrid
          label="Wiederkehrende Besucher"
          rows={rows}
          columns={columns}
          format={{ style: "percent", maximumFractionDigits: 0 }}
        />,
      ),
    );
    // Two cells are not yet: the NaN one and the one left out.
    expect(html.match(/data-empty=""/g)).toHaveLength(2);
    expect(html.match(/data-step="0"/g)).toHaveLength(1);
    expect(html).not.toContain("NaN");
    expect(html).toContain('<th scope="row">3. November</th><td>30 %</td><td>Noch offen</td>');
    expect(html).toContain("<td>0 %</td>");
  });

  it("heads the table with the full names of rows and columns", () => {
    const html = text(
      renderToString(
        <HeatGrid label="Rückkehr" rows={rows} columns={columns} rowsLabel="Erster Besuch" />,
      ),
    );
    expect(html).toContain('<th scope="col">Erster Besuch</th><th scope="col">Tag 1</th>');
    expect(html).toContain('<th scope="row">2. November</th>');
  });

  it("names the cell with the most on the line above while nothing is read", () => {
    const html = text(
      renderToString(
        <HeatGrid
          label="Besucher"
          rows={rows}
          columns={columns}
          unit={{ one: "Besucher", other: "Besucher" }}
        />,
      ),
    );
    expect(html).toContain("Am meisten: 2. November, Tag 1");
    expect(html).toContain("· 0,4 Besucher");
  });

  it("says the summary instead, where it is given", () => {
    const html = text(
      renderToString(
        <HeatGrid
          label="Besucher"
          rows={rows}
          columns={columns}
          summary="Im Schnitt ein Drittel."
        />,
      ),
    );
    expect(html).toContain("Im Schnitt ein Drittel.");
    expect(html).not.toContain("Am meisten");
  });

  it("writes values only in cells with room for the longest, and none for nought", () => {
    const html = text(
      renderToString(
        <HeatGrid
          label="Besucher"
          rows={rows}
          columns={columns}
          format={{ style: "percent", maximumFractionDigits: 0 }}
        />,
      ),
    );
    // „40 %“ is four characters: written from 5.5ch.
    expect(html).toContain("@min-[5.5ch]:visible");
    expect(html).toContain(">40 %</span>");
    expect(html).not.toContain(">0 %</span>");
    const quiet = text(
      renderToString(
        <HeatGrid label="Besucher" rows={rows} columns={columns} cellValues={false} />,
      ),
    );
    expect(quiet).not.toContain(":visible");
  });

  it("writes no values when the longest is too long for any cell", () => {
    const money = [{ key: "a", label: "Nov.", values: [12345.67, 8] }];
    const html = text(
      renderToString(
        <HeatGrid
          label="Umsatz"
          rows={money}
          columns={columns}
          format={{ style: "currency", currency: "EUR" }}
        />,
      ),
    );
    // „12.345,67 €“ is eleven characters, past the widest room: cut at both ends, so none.
    expect(html).not.toContain(":visible");
    expect(html).not.toContain(">8,00 €</span>");
    expect(html).toContain("<td>12.345,67 €</td>");
  });

  it("writes on each step in the ground's text colour for that step", () => {
    const html = renderToString(
      <HeatGrid label="Besucher" rows={rows} columns={columns} tone="neutral" />,
    );
    // The largest of three values is the third step: each quarter boundary is one of them.
    expect(html).toContain("color:var(--lf-on-heat-neutral-3)");
    expect(html).not.toContain("--lf-on-series-1");
  });

  it("is an empty grid without rows, and no tab stop", () => {
    const html = renderToString(<HeatGrid label="Besucher" rows={[]} columns={columns} />);
    expect(html).not.toContain("data-row");
    expect(html).not.toContain("tabindex");
  });

  it("lays out only the rows' names without columns", () => {
    const html = renderToString(<HeatGrid label="Besucher" rows={rows} columns={[]} />);
    expect(html).toContain("grid-template-columns:auto");
    expect(html).not.toContain("repeat(0");
    expect(html).not.toContain("tabindex");
  });
});

describe("a heat grid's scale", () => {
  const html = renderToString(
    <HeatGrid label="Besucher" rows={rows} columns={columns} scaleLabels={["Ruhig", "Viel los"]} />,
  );

  it("stands at the end of the readout's line, above the grid", () => {
    const head = html.indexOf('data-slot="heat-grid-head"');
    const readout = html.indexOf('data-slot="heat-grid-readout"');
    const legend = html.indexOf('data-slot="heat-legend"');
    const grid = html.indexOf('data-slot="heat-grid-grid"');
    expect(head).toBeGreaterThan(-1);
    expect(head).toBeLessThan(readout);
    expect(readout).toBeLessThan(legend);
    expect(legend).toBeLessThan(grid);
    expect(html).toContain("Viel los");
  });

  it("leaves nothing seen under the grid, so the figure ends with its last row", () => {
    expect(html.match(/data-slot="heat-legend"/g)).toHaveLength(1);
    // After the grid only the hidden table and the hidden live line follow.
    const after = html.slice(html.lastIndexOf("</table>"));
    expect(after).not.toContain("data-slot=");
  });

  it("goes under the readout by the head's width alone, never by what it reads", () => {
    const row = /<div class="([^"]*@lg:flex-row[^"]*)"/.exec(html)?.[1] ?? "";
    expect(row).toContain("flex-col");
    expect(row).toContain("@lg:justify-between");
  });
});
