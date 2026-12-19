import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Readout } from "@/internal/chart/readout";
import { LocaleProvider } from "@/locale/locale";

import {
  TimeSeriesChart,
  type TimeSeriesChartIncomplete,
  type TimeSeriesChartMarker,
} from "./time-series-chart";

/** Five days, 16 to 20 November 2026. */
const days = [16, 17, 18, 19, 20].map((date) => ({ tag: `2026-11-${date}`, umsatz: date * 100 }));

const draw = (markers?: readonly TimeSeriesChartMarker[], words?: { markers: string }) =>
  renderToStaticMarkup(
    <TimeSeriesChart
      label="Umsatz pro Tag"
      data={days}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      markers={markers}
      words={words}
    />,
  );

const count = (html: string, slot: string) => html.split(`data-slot="${slot}"`).length - 1;

/** The hidden table's cells of the markers' column, one per point. */
const markerCells = (html: string) =>
  [...html.matchAll(/<tr><th scope="row">[^<]*<\/th><td>[^<]*<\/td><td>(.*?)<\/td><\/tr>/g)].map(
    ([, cell]) => cell?.replace(/<[^>]+>/g, ""),
  );

describe("a TimeSeriesChart without markers", () => {
  it("draws no flags, leaves no room for them and has no column for them", () => {
    for (const html of [draw(), draw([])]) {
      expect(count(html, "time-series-chart-markers")).toBe(0);
      expect(html).not.toContain("pt-5");
      expect(html).not.toContain(">Ereignisse</th>");
    }
  });

  it("draws nothing for markers outside its range, and keeps no column for them", () => {
    const html = draw([
      { at: "2026-11-15", label: "Davor" },
      { at: "2026-11-21", label: "Danach" },
    ]);
    expect(count(html, "time-series-chart-flag")).toBe(0);
    expect(html).not.toContain(">Ereignisse</th>");
  });
});

describe("a TimeSeriesChart with markers", () => {
  const markers: TimeSeriesChartMarker[] = [
    { at: "2026-11-17T09:00", label: "Version 2.3" },
    { at: "2026-11-17T18:00", label: "Pressebericht", href: "https://example.org/bericht" },
    { at: "2026-11-19", label: "Preise angepasst", tone: 3 },
    { at: "2026-11-18", until: "2026-11-19", label: "Herbstaktion", quiet: true },
    { at: "2026-11-25", label: "Danach" },
  ];
  const html = draw(markers);

  it("flags each marked point once, with the count of a group", () => {
    expect(count(html, "time-series-chart-flag")).toBe(3);
    const flags = [...html.matchAll(/data-slot="time-series-chart-flag"[^>]*>([^<]*)</g)].map(
      ([, text]) => text,
    );
    expect(flags).toEqual(["2", "", ""]);
  });

  it("draws a hairline at each moment and a band over each span", () => {
    // The 17th and the 19th; the 18th has only the span's flag.
    expect(count(html, "time-series-chart-marker")).toBe(2);
    expect(count(html, "time-series-chart-span")).toBe(1);
    expect(html).toMatch(/data-slot="time-series-chart-span" data-quiet="true"/);
  });

  it("makes no flag of a group a link, even where one of them has one", () => {
    expect(html).not.toMatch(/<a[^>]*data-slot="time-series-chart-flag"/);
    const alone = draw([{ at: "2026-11-17", label: "Pressebericht", href: "https://example.org" }]);
    expect(alone).toMatch(
      /<a href="https:\/\/example.org" tabindex="-1" data-slot="time-series-chart-flag"/,
    );
  });

  it("leaves room above the plot for the flags", () => {
    expect(html).toContain("pt-5");
  });

  it("gives the hidden table a column with every point's markers, a span on each of its days", () => {
    expect(html).toContain('<th scope="col">Ereignisse</th>');
    expect(markerCells(html)).toEqual([
      "",
      "Version 2.3, Pressebericht",
      "Herbstaktion",
      "Preise angepasst, Herbstaktion",
      "",
    ]);
    expect(html).toContain('<a href="https://example.org/bericht" data-marker="1" tabindex="-1">');
  });

  it("names the column in the provider's language, or the caller's word", () => {
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <TimeSeriesChart
          label="Revenue"
          data={days}
          x="tag"
          series={[{ key: "umsatz", label: "Revenue" }]}
          markers={markers}
        />
      </LocaleProvider>,
    );
    expect(english).toContain('<th scope="col">Events</th>');
    expect(draw(markers, { markers: "Meilensteine" })).toContain(
      '<th scope="col">Meilensteine</th>',
    );
  });
});

describe("a readout with notes", () => {
  it("lists them under the values, a quiet one hollow", () => {
    const html = renderToStaticMarkup(
      <Readout
        title="Di., 17. Nov."
        rows={[
          {
            key: "umsatz",
            color: "var(--lf-text)",
            mark: "line",
            value: "1.700 €",
            label: "Umsatz",
          },
        ]}
        notes={[
          { key: "0", label: "Version 2.3", color: "var(--lf-text-muted)", forced: "text" },
          {
            key: "1",
            label: "Sprung, bisher ohne Erklärung",
            color: "var(--lf-series-2)",
            forced: "quiet",
          },
        ]}
      />,
    );
    const notes = html.slice(html.indexOf('data-slot="chart-readout-notes"'));
    expect(notes.indexOf("Version 2.3")).toBeLessThan(notes.indexOf("Sprung"));
    expect(notes).toContain('style="background-color:var(--lf-text-muted)"');
    expect(notes).toContain('style="border-color:var(--lf-series-2)"');
  });

  it("has no notes block without notes", () => {
    const html = renderToStaticMarkup(<Readout title="Di., 17. Nov." rows={[]} />);
    expect(html).not.toContain("chart-readout-notes");
  });
});

describe("a TimeSeriesChart with points still being counted", () => {
  const line = (incomplete?: TimeSeriesChartIncomplete, data = days) =>
    renderToStaticMarkup(
      <TimeSeriesChart
        label="Umsatz pro Tag"
        variant="area"
        data={data}
        x="tag"
        series={[{ key: "umsatz", label: "Umsatz" }]}
        incomplete={incomplete}
      />,
    );
  /** Where the dashed run starts, in the plot's 1000 units; null where nothing is dashed. */
  const dashFrom = (html: string) => {
    const open = /<clipPath id="[^"]+-open"><rect x="([^"]+)"/.exec(html);
    return open ? Number(open[1]) : null;
  };
  const dashed = (html: string) => html.split('stroke-dasharray="1 5"').length - 1;

  it("dashes only the last stretch with true, as before", () => {
    const html = line(true);
    expect(dashFrom(html)).toBe(750);
    expect(dashed(html)).toBe(1);
    expect(html).toContain('width="1750"');
    expect(line({ last: 1 })).toBe(html);
  });

  it("dashes nothing without it", () => {
    for (const html of [line(), line(false), line({ last: 0 })]) {
      expect(dashFrom(html)).toBeNull();
      expect(dashed(html)).toBe(0);
      expect(html).not.toContain("clipPath");
    }
  });

  it("dashes from the point before the one that holds a moment", () => {
    // From the 18th, noon: the 18th is still counted, so the line is dashed from the 17th.
    expect(dashFrom(line({ from: "2026-11-18T12:00" }))).toBe(250);
    expect(dashFrom(line({ from: "2026-11-18" }))).toBe(250);
    expect(dashFrom(line({ last: 3 }))).toBe(250);
  });

  it("dashes the whole line from a moment before the data, or a count larger than it", () => {
    for (const html of [line({ from: "2026-11-01" }), line({ last: 12 })]) {
      expect(dashFrom(html)).toBe(-1000);
      // The solid part is clipped to nothing.
      expect(html).toMatch(/<clipPath id="[^"]+-done"><rect x="-1000" y="-1000" width="0"/);
    }
  });

  it("dashes nothing from a moment after the data", () => {
    expect(dashFrom(line({ from: "2026-11-21" }))).toBeNull();
  });

  it("keeps the wash under the dashed run", () => {
    const html = line({ last: 3 });
    expect(html).toContain('data-shape="area"');
    expect(html).not.toMatch(/data-shape="area"[^>]*clip-path/);
  });

  it("dashes nothing on a single point, which is a disc", () => {
    expect(dashFrom(line({ from: "2026-11-01" }, days.slice(0, 1)))).toBeNull();
  });
});

describe("a TimeSeriesChart whose series choose their own run", () => {
  /** The same five days, with the month before to compare with. */
  const compared = days.map((day) => ({ ...day, vormonat: day.umsatz - 50 }));
  const chart = (
    incomplete: TimeSeriesChartIncomplete | undefined,
    own: { umsatz?: TimeSeriesChartIncomplete; vormonat?: TimeSeriesChartIncomplete },
  ) =>
    renderToStaticMarkup(
      <TimeSeriesChart
        label="Umsatz pro Tag, mit dem Vormonat"
        data={compared}
        x="tag"
        series={[
          { key: "umsatz", label: "November", incomplete: own.umsatz },
          { key: "vormonat", label: "Oktober", kind: "comparison", incomplete: own.vormonat },
        ]}
        incomplete={incomplete}
      />,
    );
  /** Where a series' dashed run starts, in the plot's 1000 units; null where its line is solid. */
  const dashFrom = (html: string, key: string) => {
    const path = new RegExp(
      `<path data-series="${key}" data-shape="line"[^>]*stroke-dasharray="1 5" clip-path="url\\(#([^)]+)\\)"`,
    ).exec(html);
    if (!path) return null;
    const open = new RegExp(`<clipPath id="${path[1]}"><rect x="([^"]+)"`).exec(html);
    return open ? Number(open[1]) : null;
  };

  it("takes the chart's run where a series says nothing", () => {
    const html = chart({ from: "2026-11-18" }, {});
    expect(dashFrom(html, "umsatz")).toBe(250);
    expect(dashFrom(html, "vormonat")).toBe(250);
    expect(html.split('stroke-dasharray="1 5"').length - 1).toBe(2);
  });

  it("keeps a series that says false solid, and dashes the others", () => {
    const html = chart({ from: "2026-11-18" }, { vormonat: false });
    expect(dashFrom(html, "umsatz")).toBe(250);
    expect(dashFrom(html, "vormonat")).toBeNull();
    expect(html.split('stroke-dasharray="1 5"').length - 1).toBe(1);
    // Its solid line is not clipped to the run's start either.
    expect(html).not.toMatch(/<path data-series="vormonat" data-shape="line"[^>]*clip-path/);
  });

  it("dashes a series' own run instead of the chart's", () => {
    const html = chart(
      { from: "2026-11-18" },
      { umsatz: { last: 1 }, vormonat: { from: "2026-11-01" } },
    );
    expect(dashFrom(html, "umsatz")).toBe(750);
    expect(dashFrom(html, "vormonat")).toBe(-1000);
  });

  it("dashes a series' own run where the chart has none", () => {
    const html = chart(undefined, { umsatz: { from: "2026-11-19" } });
    expect(dashFrom(html, "umsatz")).toBe(500);
    expect(dashFrom(html, "vormonat")).toBeNull();
  });

  it("gives each series' run clip paths of its own", () => {
    const html = chart({ from: "2026-11-18" }, { umsatz: true });
    const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(4);
    expect(dashFrom(html, "umsatz")).toBe(750);
    expect(dashFrom(html, "vormonat")).toBe(250);
  });
});
