import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BarChart } from "@/components/bar-chart/bar-chart";
import { BarList } from "@/components/bar-list/bar-list";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { Stat, StatLabel, StatValue } from "@/components/stat/stat";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";
import { LocaleProvider } from "@/locale/locale";

import { MaskProvider } from "./mask-context";
import { maskUnit } from "./mask-unit";
import { Masked } from "./masked";

const euro = { style: "currency", currency: "EUR" } as const;
const glyphs = (html: string) => html.split('data-slot="masked-glyph"').length - 1;
/** The markup without what numbers the glyphs by their place in the row: no value is in those. */
const written = (html: string) => html.replace(/--(slot|reel):\d|data-shape="\d"/g, "");

describe("a masked RollingNumber", () => {
  const figure = (value: number, masked = true) =>
    renderToString(<RollingNumber value={value} format={euro} masked={masked} />);

  it("writes nothing of its value: no digit, no label, no column", () => {
    const html = figure(12480.5);
    expect(written(html)).not.toMatch(/\d/);
    expect(html).not.toContain("--roll");
    expect(html).not.toMatch(/title=|aria-label=/);
  });

  it("is the same markup for every value, so as wide for seven as for seven million", () => {
    expect(figure(7)).toBe(figure(7_000_000));
    expect(figure(-0.05)).toBe(figure(7));
  });

  it("draws six glyphs and keeps the currency sign", () => {
    const html = figure(12480.5);
    expect(glyphs(html)).toBe(6);
    expect(html).toContain("€");
  });

  it("lets the unit go with the digits where asked, and takes another number of glyphs", () => {
    const html = renderToString(
      <RollingNumber value={12480.5} format={euro} masked maskUnit maskLength={3} />,
    );
    expect(glyphs(html)).toBe(3);
    expect(html).not.toContain("€");
  });

  it("tells assistive tech that it is hidden, in the page's language or the caller's words", () => {
    expect(figure(7)).toContain('<span class="sr-only">Ausgeblendet</span>');
    expect(
      renderToString(
        <LocaleProvider locale="en">
          <RollingNumber value={7} masked />
        </LocaleProvider>,
      ),
    ).toContain('<span class="sr-only">Hidden</span>');
    expect(
      renderToString(<RollingNumber value={7} masked maskedLabel="Betrag verborgen" />),
    ).toContain("Betrag verborgen");
  });

  it("writes the figure when it is not masked", () => {
    expect(figure(12480.5, false)).toContain("12.480,50");
  });

  it("follows a provider, and its own `masked` wins over it", () => {
    const under = (own?: boolean) =>
      renderToString(
        <MaskProvider masked>
          <RollingNumber value={12480.5} format={euro} masked={own} />
        </MaskProvider>,
      );
    expect(written(under())).not.toMatch(/\d/);
    expect(under(false)).toContain("12.480,50");
  });
});

describe("the unit beside the glyphs", () => {
  it("is what the format writes around its digits", () => {
    expect(maskUnit("de-DE", euro).after).toMatch(/^\s€$/);
    expect(maskUnit("en-US", { style: "currency", currency: "USD" })).toEqual({
      before: "$",
      after: "",
    });
    expect(maskUnit("de-DE", { style: "percent" }).after).toMatch(/^\s%$/);
  });

  it("never holds a compact suffix, which would say how large the value is", () => {
    const unit = maskUnit("de-DE", { ...euro, notation: "compact" });
    expect(unit.before + unit.after).not.toMatch(/Mio|Tsd|Mrd/);
  });
});

describe("Masked", () => {
  it("does not draw what it holds, and says that something is hidden", () => {
    const html = renderToStaticMarkup(<Masked masked>Bäckerei Kornprobst</Masked>);
    expect(html).not.toContain("Kornprobst");
    expect(html).toContain('<span class="sr-only">Ausgeblendet</span>');
    expect(glyphs(html)).toBe(6);
  });

  it("is as wide for a short name as for a long one", () => {
    expect(renderToStaticMarkup(<Masked masked>Ho</Masked>)).toBe(
      renderToStaticMarkup(<Masked masked>Schreinerei Mustermann und Söhne</Masked>),
    );
  });

  it("draws what it holds when it is not masked, also under a provider it opts out of", () => {
    expect(renderToStaticMarkup(<Masked>Elektro Wagner</Masked>)).toContain("Elektro Wagner");
    expect(
      renderToStaticMarkup(
        <MaskProvider masked>
          <Masked masked={false}>Elektro Wagner</Masked>
          <Masked>Bäckerei Kornprobst</Masked>
        </MaskProvider>,
      ),
    ).toMatch(/Elektro Wagner(?!.*Kornprobst)/);
  });
});

describe("a masked StatValue", () => {
  it("hides a figure written as text and keeps the unit it is given", () => {
    const html = renderToStaticMarkup(
      <Stat>
        <StatLabel>Umsatz im November</StatLabel>
        <StatValue masked maskedUnit=" €">
          12.480,00 €
        </StatValue>
      </Stat>,
    );
    expect(html).not.toContain("12.480");
    expect(html).toContain(" €");
    expect(html).toContain("Umsatz im November");
  });

  it("is plain markup without `masked`", () => {
    const html = renderToStaticMarkup(<StatValue>12.480,00 €</StatValue>);
    expect(html).not.toContain('data-slot="masked"');
  });
});

describe("masked charts", () => {
  const days = [16, 17, 18, 19, 20].map((date) => ({
    tag: `2026-11-${date}`,
    umsatz: date * 1234,
  }));
  /** Every figure the charts below would write, in any form a number format gives it. */
  const leaked = /19[.,]?744|24[.,]?680|20[.,]?978|4[.,]?280|1[.,]?950/;

  it("writes no value of a TimeSeriesChart: axis, sizer and table", () => {
    const html = renderToStaticMarkup(
      <TimeSeriesChart
        label="Umsatz pro Tag"
        data={days}
        x="tag"
        series={[{ key: "umsatz", label: "Umsatz" }]}
        format={euro}
        masked
      />,
    );
    expect(html).not.toMatch(leaked);
    expect(html).not.toContain("--roll");
    expect(html.split("<td>Ausgeblendet</td>")).toHaveLength(6);
    // The line is there: the shape stays.
    expect(html).toContain('data-shape="line"');
  });

  it("writes them without `masked`, so the check above means something", () => {
    const html = renderToStaticMarkup(
      <TimeSeriesChart
        label="Umsatz pro Tag"
        data={days}
        x="tag"
        series={[{ key: "umsatz", label: "Umsatz" }]}
        format={euro}
      />,
    );
    expect(html).toMatch(leaked);
  });

  it("writes no value of a BarChart", () => {
    const html = renderToStaticMarkup(
      <BarChart
        label="Umsatz pro Tag"
        data={days}
        x="tag"
        series={[{ key: "umsatz", label: "Umsatz" }]}
        format={euro}
        masked
      />,
    );
    expect(html).not.toMatch(leaked);
    expect(html).not.toContain("--roll");
    expect(html.split("<td>Ausgeblendet</td>")).toHaveLength(6);
  });

  it("writes no value and no share of a BarList, under a provider", () => {
    const html = renderToStaticMarkup(
      <MaskProvider masked>
        <BarList
          aria-label="Umsatz nach Kunde"
          share
          format={euro}
          data={[
            { name: "Bäckerei Kornprobst", value: 4280 },
            { name: "Friseursalon Haarscharf", value: 1950 },
          ]}
        />
      </MaskProvider>,
    );
    expect(html).not.toMatch(leaked);
    expect(html).not.toMatch(/\d+\s%/);
    expect(html).toContain("Bäckerei Kornprobst");
    expect(glyphs(html)).toBe(12);
  });
});
