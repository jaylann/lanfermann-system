import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { BarChart, type BarChartProps } from "@/components/bar-chart/bar-chart";
import { BarList } from "@/components/bar-list/bar-list";
import { MaskProvider } from "@/components/masked/mask-context";
import {
  TimeSeriesChart,
  type TimeSeriesChartProps,
} from "@/components/time-series-chart/time-series-chart";
import { TimeSeriesChartGroup } from "@/components/time-series-chart/time-series-chart-group";
import { formatDuration, formatNumber } from "@/lib/format";
import { LocaleProvider } from "@/locale/locale";

import type { ChartFormatFunction } from "./format";

/** Two decimals for a value, and as many as it is told for a line of the axis. */
const exact: ChartFormatFunction = (seconds, { locale, decimals = 2 }) =>
  formatDuration(seconds, { locale, decimals });

const draw = (node: ReactNode) => renderToStaticMarkup(node).replaceAll("\u00a0", " ");
const english = (node: ReactNode) => <LocaleProvider locale="en">{node}</LocaleProvider>;
const bare = (html: string) => html.replace(/<[^>]+>/g, "");
/** The labels of the value axis: as the column's unseen sizer has them, then as they are drawn. */
const sized = (html: string) =>
  [...html.matchAll(/<span class="col-start-1 row-start-1">([^<]*)<\/span>/g)].map(
    ([, text]) => text,
  );
const drawn = (html: string) =>
  [...html.matchAll(/data-slot="rolling-number".*?<span class="sr-only">([^<]*)</g)].map(
    ([, text]) => text,
  );
/** The hidden table, a row an array of its cells. */
const table = (html: string) =>
  [...html.matchAll(/<tr>(.*?)<\/tr>/g)].map(([, row]) =>
    [...row!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, cell]) => bare(cell!)),
  );
/** Every hidden figure as it is drawn, its glyphs as one stroke. */
const besideGlyphs = (html: string) => {
  let text = html;
  for (const part of [/ data-shape=/, /="masked-glyph-reel"/, /="masked-glyph"/])
    text = text.replace(new RegExp(`<span[^>]*${part.source}[^>]*></span>`, "g"), "");
  text = text.replace(/<span data-slot="masked-glyphs"[^>]*><\/span>/g, "|");
  return [...new Set([...text.matchAll(/>([^<>]*\|[^<>]*)</g)].map(([, figure]) => figure))];
};

type Day = { tag: string; laden: number | null; warten?: number };
const days: Day[] = [
  { tag: "2026-11-16", laden: 2.48, warten: 0.35 },
  { tag: "2026-11-17", laden: 2.1, warten: 0.6 },
  { tag: "2026-11-18", laden: null, warten: 0.4 },
  { tag: "2026-11-19", laden: 3.6, warten: 1.25 },
];

const line = (props: Partial<TimeSeriesChartProps<Day>> = {}) => (
  <TimeSeriesChart
    label="Ladezeit pro Tag"
    data={days}
    x="tag"
    series={[{ key: "laden", label: "Ladezeit" }]}
    format={exact}
    {...props}
  />
);
const bars = (props: Partial<BarChartProps<Day>> = {}) => (
  <BarChart
    label="Ladezeit pro Tag"
    data={days}
    x="tag"
    series={[
      { key: "laden", label: "Laden" },
      { key: "warten", label: "Warten" },
    ]}
    layout="stacked"
    format={exact}
    {...props}
  />
);

describe.each([
  ["a TimeSeriesChart", line],
  ["a BarChart", bars],
])("%s whose format is a function", (_name, chart) => {
  it("writes the lines of its axis round, and its values in the table in full", () => {
    const html = draw(chart());
    const lines = sized(html);
    expect(lines).toEqual(drawn(html));
    expect(lines.length).toBeGreaterThan(2);
    for (const text of lines) expect(text).toMatch(/^\d(,5)? s$/);
    expect(table(html)[1]).toContain("2,48 s");
    expect(html).not.toContain("2.48");
  });

  it("does so in English under an English provider", () => {
    const html = draw(english(chart({ data: [{ tag: "2026-11-16", laden: 0.98, warten: 0 }] })));
    expect(sized(html)).toEqual(["0 s", "0.25 s", "0.5 s", "0.75 s", "1 s"]);
    expect(table(html)[1]).toContain("0.98 s");
  });

  it("takes the kit's own as it stands, over a minute at the caller's steps", () => {
    const html = draw(
      chart({
        data: [40, 95, 160].map((laden, index) => ({ tag: `2026-11-${16 + index}`, laden })),
        format: formatDuration,
        step: 60,
      }),
    );
    expect(sized(html)).toEqual(["0 s", "1 min", "2 min", "3 min"]);
    expect(table(html).map((row) => row[1])).toEqual([
      expect.any(String),
      "40 s",
      "1 min 35 s",
      "2 min 40 s",
    ]);
  });

  it("keeps the unit beside the glyphs of a hidden figure, and no figure", () => {
    const html = draw(chart({ masked: true }));
    expect(besideGlyphs(html)).toEqual(["| s"]);
    expect(html).not.toMatch(/\d s</);
    expect(table(html)[1]).toContain("Ausgeblendet");
  });

  it("marks whole numbers where it writes no other", () => {
    const format: ChartFormatFunction = (count, { locale }) =>
      `${formatNumber(count, { locale, maximumFractionDigits: 0 })} Paar`;
    const data = [{ tag: "2026-11-16", laden: 1, warten: 0 }];
    expect(sized(draw(chart({ data, format })))).toEqual(["0 Paar", "1 Paar"]);
    expect(sized(draw(chart({ data, format, integer: false }))).length).toBeGreaterThan(2);
  });

  it("writes the numbers of the caller's own lines as well", () => {
    const html = draw(chart({ details: () => [{ label: "Langsamster Aufruf", value: 7.125 }] }));
    expect(table(html)[1]!.at(-1)).toBe("Langsamster Aufruf 7,13 s");
  });
});

describe("a chart in the reader's language", () => {
  const words: Record<string, string> = { "en-US": "pairs" };
  /** It has words for English alone. */
  const pairs: ChartFormatFunction = (amount, { locale }) =>
    `${Math.round(amount)} ${words[locale]!.toLowerCase()}`;
  const data = [{ tag: "2026-11-16", laden: 1, warten: 0 }];

  it.each([line, bars])("asks its function for no other", (chart) => {
    const props = { data, format: pairs, locale: "en-US" };
    expect(sized(draw(chart(props)))).toEqual(["0 pairs", "1 pairs"]);
  });
});

describe("a TimeSeriesChart whose axis gives way for a spike", () => {
  const spike = [3.1, 2.9, 3.2, 97.3476, 3, 3.3, 2.8, 3.1, 2.7, 3.2, 3, 2.9, 3.1, 3].map(
    (dauer, index) => ({
      tag: `2026-11-${10 + index}`,
      dauer,
      ueblich: 3,
      auffaellig: index === 3,
    }),
  );
  const chart = (format: ChartFormatFunction) =>
    draw(
      <TimeSeriesChart
        label="Antwortzeit pro Tag"
        data={spike}
        x="tag"
        series={[{ key: "dauer", label: "Zeit", usual: "ueblich", unusual: "auffaellig" }]}
        format={format}
      />,
    );

  it("writes the line at its top as the value it is, and not as a step", () => {
    const html = chart((amount, { decimals = 1 }) => `${amount.toFixed(decimals)} Sek`);
    expect(sized(html).at(-1)).toBe("97.3 Sek");
    expect(drawn(html)).toEqual(sized(html));
  });
});

describe("a BarList whose format is a function", () => {
  const list = (props: Partial<Parameters<typeof BarList>[0]> = {}) => (
    <BarList
      aria-label="Ladezeit nach Seite"
      data={[
        { name: "Startseite", value: 0.86 },
        { name: "Kurse", value: 74 },
        { name: "Kontakt", value: 2.48 },
      ]}
      format={formatDuration}
      {...props}
    />
  );
  /** The figure of each row. */
  const figures = (html: string) =>
    [...html.matchAll(/text-fg tabular-nums">(.*?)<\/span>/g)].map(([, text]) => bare(text!));

  it("writes it beside each bar", () => {
    expect(figures(draw(list()))).toEqual(["1 min 14 s", "2,5 s", "860 ms"]);
    expect(figures(draw(english(list({ format: exact }))))[1]).toBe("2.48 s");
  });

  it("writes an amount below nought as one, and none where there is no number", () => {
    const data = [
      { name: "Startseite", value: -1.4 },
      { name: "Kontakt", value: Number.NaN },
    ];
    expect(figures(draw(list({ data, tone: "success" })))).toEqual(["-1,4 s", "NaN"]);
  });

  it("keeps the unit beside the glyphs of a hidden figure", () => {
    const html = draw(list({ masked: true }));
    expect(besideGlyphs(html)).toEqual(["| s"]);
    // One that writes nought in words has none.
    expect(besideGlyphs(draw(list({ masked: true, format: () => "nichts" })))).toEqual(["|"]);
  });
});

describe("a TimeSeriesChart on its way, whose format is a function", () => {
  const way = (from: number, format: ChartFormatFunction = formatDuration) =>
    bare(
      draw(
        <TimeSeriesChart
          label="Bearbeitungszeit pro Tag"
          data={[
            { tag: "2026-11-16", zeit: from + 30 },
            { tag: "2026-11-17", zeit: from + 20 },
            { tag: "2026-11-18", weiter: from, tief: from - 10, hoch: from + 25 },
          ]}
          x="tag"
          series={[{ key: "zeit", label: "Zeit" }]}
          format={format}
          better="less"
          target={{ value: 20, label: "Ziel" }}
          ahead={{ key: "weiter", low: "tief", high: "hoch" }}
          lift={{ label: "mit zweiter Kasse", value: -12 }}
          distance
        />,
      ),
    );

  it("writes how far it is, and a step with its sign", () => {
    const text = way(45);
    expect(text).toContain("25 s");
    expect(text).toContain("−12 s");
  });

  it("says a unit once after both ends only where both are a number and that unit", () => {
    expect(way(45, exact)).toContain("35,00 s bis 1 min 10 s");
    expect(way(30, exact)).toContain("20,00 bis 55,00 s");
    expect(way(45)).toContain("35 s bis 1 min 10 s");
    expect(way(90)).toContain("1 min 20 s bis 1 min 55 s");
  });
});

describe("a TimeSeriesChartGroup of charts whose format is a function", () => {
  const weeks = [2, 9, 16, 23].map((date, index) => ({
    woche: `2026-11-${String(date).padStart(2, "0")}`,
    telefon: 1200 + index * 60,
    ueblich: 1200,
    auffaellig: index === 2,
  }));
  const series = [
    { key: "telefon", label: "Telefonzeit", usual: "ueblich", unusual: "auffaellig" },
  ] as const;
  const group = (stretch: number | null, masked = false) =>
    draw(
      <MaskProvider masked={masked}>
        <TimeSeriesChartGroup
          label="Telefonzeit nach Anliegen"
          stretches={[{ from: "2026-11-16", to: "2026-11-22", label: "Neue Öffnungszeiten" }]}
          stretch={stretch}
        >
          <TimeSeriesChart
            total
            label="Alle Anliegen"
            data={weeks}
            x="woche"
            series={series}
            format={formatDuration}
          />
          <TimeSeriesChart
            label="Kurse"
            data={weeks}
            x="woche"
            series={series}
            format={formatDuration}
            beyond={[-95]}
          />
          <TimeSeriesChart
            label="Fragen"
            data={weeks}
            x="woche"
            series={series}
            format={formatDuration}
          />
        </TimeSeriesChartGroup>
      </MaskProvider>,
    );
  /** What is seen beside each lane. */
  const lanes = (html: string) =>
    html
      .split('data-slot="time-series-chart-head"')
      .slice(1)
      .map((head) => /<span class="col-start-1 row-start-1 [^"]*">(.*?)<\/span>/.exec(head)![1]!)
      .map(bare);

  it("says the sums of its lanes and what a stretch had beyond the usual on a server", () => {
    expect(lanes(group(null))[0]).toMatch(/^1 h 26 min/);
    // Two minutes in one part, what the page says of the other, and both together.
    expect(lanes(group(0))).toEqual(["+25 s", "−1 min 35 s", "+2 min"]);
  });

  it("says the same in its list", () => {
    const html = group(0);
    const list = bare(html.slice(html.indexOf("<ol ")));
    expect(list).toContain("−1 min 35 s");
    expect(list).toContain("+2 min");
  });

  it("keeps the unit beside hidden figures", () => {
    const html = group(0, true);
    expect(html).not.toContain("1 min 35 s");
    expect(besideGlyphs(html).length).toBeGreaterThan(0);
    for (const figure of besideGlyphs(html)) expect(figure).toMatch(/^[+−]?\| s$/);
  });
});

describe("the function a chart is given", () => {
  it("is called with an amount and a language, and with decimals for a line of the axis alone", () => {
    const format = vi.fn<ChartFormatFunction>(exact);
    draw(line({ format }));
    const asked = format.mock.calls.map(([, options]) => options);
    expect(asked.every(({ locale }) => locale === "de-DE")).toBe(true);
    const values = format.mock.calls.filter(([, options]) => !("decimals" in options));
    expect(values.map(([amount]) => amount)).toEqual(expect.arrayContaining([2.48, 2.1, 3.6]));
  });
});
