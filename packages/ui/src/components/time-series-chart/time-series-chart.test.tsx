import { Flag02Icon } from "@hugeicons/core-free-icons";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { Readout } from "@/internal/chart/readout";
import { LocaleProvider } from "@/locale/locale";

import {
  TimeSeriesChart,
  type TimeSeriesChartIncomplete,
  type TimeSeriesChartMarker,
} from "./time-series-chart";

/** Five days, 16 to 20 November 2026. */
const days = [16, 17, 18, 19, 20].map((date) => ({ tag: `2026-11-${date}`, umsatz: date * 100 }));

const draw = (
  markers?: readonly TimeSeriesChartMarker[],
  words?: { markers: string },
  data: readonly (typeof days)[number][] = days,
) =>
  renderToStaticMarkup(
    <TimeSeriesChart
      label="Umsatz pro Tag"
      data={data}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      markers={markers}
      words={words}
    />,
  );

const count = (html: string, slot: string) => html.split(`data-slot="${slot}"`).length - 1;

/** How many lines are dashed. */
const dashed = (html: string) => html.split('stroke-dasharray="1 5"').length - 1;

/** The marks laid out for one width of the plot, by its place in `MARK_TIERS`. */
const layoutOf = (html: string, tier: number) =>
  html
    .split("data-tiers=")
    .slice(1)
    .find((layout) => layout.slice(1, layout.indexOf('"', 1)).split(" ").includes(String(tier))) ??
  "";

/** The days of each mark in a layout. */
const marksOf = (layout: string) =>
  [...layout.matchAll(/data-mark="([^"]*)"/g)].map(([, days]) => days);

/** The hidden table's cells of the markers' column, one per point. */
const markerCells = (html: string) =>
  [...html.matchAll(/<tr><th scope="row">[^<]*<\/th><td>[^<]*<\/td><td>(.*?)<\/td><\/tr>/g)].map(
    ([, cell]) => cell?.replace(/<[^>]+>/g, ""),
  );

describe("a TimeSeriesChart without markers", () => {
  it("draws no flags, leaves no room for them and has no column for them", () => {
    for (const html of [draw(), draw([])]) {
      expect(count(html, "time-series-chart-markers")).toBe(0);
      expect(html).not.toContain("pt-9");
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

  it("gives each marked point one mark, and those that would touch one together", () => {
    // Five days are far apart in any plot but the narrowest.
    const [narrow, wide] = [layoutOf(html, 0), layoutOf(html, 10)];
    expect(marksOf(wide)).toEqual(["1", "2", "3"]);
    expect(marksOf(narrow)).toEqual(["1", "2", "3"]);
    const twoMonths = Array.from({ length: 60 }, (_, index) => ({
      tag: new Date(Date.UTC(2026, 10, 16 + index)).toISOString().slice(0, 10),
      umsatz: 1700,
    }));
    const close = draw(markers.slice(0, 4), undefined, twoMonths);
    expect(marksOf(layoutOf(close, 0))).toEqual(["1 2 3"]);
    expect(marksOf(layoutOf(close, 10))).toEqual(["1 2 3"]);
  });

  it("shows a mark's symbol, and of several alike how many", () => {
    // Without symbols of their own the two of the 17th are two flags.
    expect(layoutOf(html, 10)).toMatch(/>2<\/span><\/span>/);
  });

  it("ties each marked day to its mark and lays a ground under each span", () => {
    expect(count(layoutOf(html, 10), "time-series-chart-marker")).toBe(3);
    expect(count(html, "time-series-chart-span")).toBe(1);
    expect(html).toMatch(/data-slot="time-series-chart-span" data-quiet="true"/);
  });

  it("puts a hollow disc on the one line of a chart at each marked day, on none of several", () => {
    expect(html.split('data-marked="true"').length - 1).toBe(3);
    const two = renderToStaticMarkup(
      <TimeSeriesChart
        label="Umsatz"
        data={days.map((day) => ({ ...day, kosten: 1 }))}
        x="tag"
        series={[
          { key: "umsatz", label: "Umsatz" },
          { key: "kosten", label: "Kosten" },
        ]}
        markers={markers}
      />,
    );
    expect(two).not.toContain("data-marked");
  });

  it("makes no flag of a group a link, even where one of them has one", () => {
    expect(html).not.toMatch(/<a[^>]*data-slot="time-series-chart-flag"/);
    const alone = draw([{ at: "2026-11-17", label: "Pressebericht", href: "https://example.org" }]);
    expect(alone).toMatch(
      /<a href="https:\/\/example.org" tabindex="-1" data-slot="time-series-chart-flag"/,
    );
  });

  it("leaves room above the plot for the marks", () => {
    expect(html).toContain("pt-9");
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

  it("draws a span without a flag as its ground alone, and keeps it in the table", () => {
    const period: TimeSeriesChartMarker = {
      at: "2026-11-17",
      until: "2026-11-19",
      label: "Zeitraum des Berichts",
      flag: false,
    };
    const alone = draw([period]);
    expect(count(alone, "time-series-chart-span")).toBe(1);
    expect(count(alone, "time-series-chart-flag")).toBe(0);
    // Without any flag there is no strip for them.
    expect(alone).not.toContain("pt-9");
    // It is no event, so no column of events is there for it, but one of what else there is to say.
    const label = "Zeitraum des Berichts";
    expect(alone).not.toContain('<th scope="col">Ereignisse</th>');
    expect(alone).toContain('<th scope="col">Weitere Angaben</th>');
    expect(markerCells(alone)).toEqual(["", label, label, label, ""]);

    const among = draw([period, { at: "2026-11-17", label: "Version 2.3" }]);
    // One symbol, not a count of two: the mark is the release's.
    expect(count(layoutOf(among, 10), "time-series-chart-flag")).toBe(1);
    expect(layoutOf(among, 10)).not.toMatch(/>\d+<\/span><\/span>/);
    expect(among).toContain("pt-9");
    // What happened that day stands in its own column, and the stretch it lies in is said once.
    expect(among).toMatch(/<th scope="col">Weitere Angaben<\/th><th scope="col">Ereignisse<\/th>/);
    const cells = (html: string) =>
      [...html.matchAll(/<tr><th scope="row">.*?<\/th>(.*?)<\/tr>/g)].map(([, row]) =>
        [...row!.matchAll(/<td>(.*?)<\/td>/g)]
          .slice(1)
          .map(([, cell]) => cell!.replace(/<[^>]+>/g, "")),
      );
    expect(cells(among)).toEqual([
      ["", ""],
      [label, "Version 2.3"],
      [label, ""],
      [label, ""],
      ["", ""],
    ]);
  });

  it("keeps the flag of a moment, which has nothing else", () => {
    expect(draw([{ at: "2026-11-17", label: "Version 2.3", flag: false }])).toBe(
      draw([{ at: "2026-11-17", label: "Version 2.3" }]),
    );
  });

  it("says a marker's kind before its label in the table", () => {
    const [, seventeenth] = markerCells(
      draw([{ at: "2026-11-17", label: "Version 2.3", kind: "Release" }]),
    );
    expect(seventeenth).toBe("Release: Version 2.3");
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
  const note = {
    key: "0",
    label: "Version 2.3",
    icon: Flag02Icon,
    color: "var(--lf-text-muted)",
  };
  const notesWith = (
    more: string | undefined,
    ...notes: Parameters<typeof Readout>[0]["notes"] & object
  ) => renderToStaticMarkup(<Readout notes={notes} more={more} />);
  const notesOf = (...notes: Parameters<typeof Readout>[0]["notes"] & object) =>
    notesWith(undefined, ...notes);

  it("lists them under the values, each with its symbol and its kind after it", () => {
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
          { ...note, kind: "Release" },
          { ...note, key: "1", label: "Pressebericht", color: "var(--lf-series-2)" },
        ]}
      />,
    );
    const notes = html.slice(html.indexOf('data-slot="chart-readout-notes"'));
    expect(notes.indexOf("Version 2.3")).toBeLessThan(notes.indexOf("Pressebericht"));
    expect(notes.match(/data-slot="icon"/g)).toHaveLength(2);
    expect(notes).toContain('style="color:var(--lf-series-2)"');
    expect(notes).toMatch(/Version 2\.3<span[^>]*>\u00a0·<\/span> <span[^>]*>Release<\/span>/);
  });

  it("keys a ground without a mark by a slice of it, fainter where it is quiet", () => {
    expect(notesOf({ ...note, ground: true })).toContain("bg-current/35");
    expect(notesOf({ ...note, ground: true, quiet: true })).toContain("bg-current/20");
    expect(notesOf({ ...note, ground: true })).not.toContain('data-slot="icon"');
  });

  it("writes a day once over all that happened on it, and how many it leaves out", () => {
    const html = renderToStaticMarkup(
      <Readout
        notes={[
          { ...note, heading: "Di., 17. Nov." },
          { ...note, key: "1", heading: "Di., 17. Nov." },
          { ...note, key: "2", heading: "Do., 19. Nov." },
        ]}
        more="3 weitere"
      />,
    );
    expect(html.match(/Di\., 17\. Nov\./g)).toHaveLength(1);
    expect(html.match(/Do\., 19\. Nov\./g)).toHaveLength(1);
    expect(html).toContain("3 weitere");
  });

  it("keys a period after the count of what happened: it is none of what is left out", () => {
    const html = notesWith("2 weitere", note, { ...note, key: "1", label: "Mai", ground: true });
    expect(html.indexOf("Version 2.3")).toBeLessThan(html.indexOf("2 weitere"));
    expect(html.indexOf("2 weitere")).toBeLessThan(html.indexOf("Mai"));
    // Of a day with nothing but periods the count is of those, and so under them.
    const periods = notesWith("2 weitere", { ...note, label: "Mai", ground: true });
    expect(periods.indexOf("Mai")).toBeLessThan(periods.indexOf("2 weitere"));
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
  const dashOf = (html: string, key: string) => {
    const path = new RegExp(
      `<path data-series="${key}" data-shape="line"[^>]*stroke-dasharray="1 5" clip-path="url\\(#([^)]+)\\)"`,
    ).exec(html);
    if (!path) return null;
    const open = new RegExp(`<clipPath id="${path[1]}"><rect x="([^"]+)"`).exec(html);
    return open ? Number(open[1]) : null;
  };

  it("takes the chart's run where a series says nothing", () => {
    const html = chart({ from: "2026-11-18" }, {});
    expect(dashOf(html, "umsatz")).toBe(250);
    expect(dashOf(html, "vormonat")).toBe(250);
    expect(dashed(html)).toBe(2);
  });

  it("keeps a series that says false solid, and dashes the others", () => {
    const html = chart({ from: "2026-11-18" }, { vormonat: false });
    expect(dashOf(html, "umsatz")).toBe(250);
    expect(dashOf(html, "vormonat")).toBeNull();
    expect(dashed(html)).toBe(1);
    // Its solid line is not clipped to the run's start either.
    expect(html).not.toMatch(/<path data-series="vormonat" data-shape="line"[^>]*clip-path/);
  });

  it("dashes a series' own run instead of the chart's", () => {
    const html = chart(
      { from: "2026-11-18" },
      { umsatz: { last: 1 }, vormonat: { from: "2026-11-01" } },
    );
    expect(dashOf(html, "umsatz")).toBe(750);
    expect(dashOf(html, "vormonat")).toBe(-1000);
  });

  it("dashes a series' own run where the chart has none", () => {
    const html = chart(undefined, { umsatz: { from: "2026-11-19" } });
    expect(dashOf(html, "umsatz")).toBe(500);
    expect(dashOf(html, "vormonat")).toBeNull();
  });

  it("gives each series' run clip paths of its own", () => {
    const html = chart({ from: "2026-11-18" }, { umsatz: true });
    const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(4);
    expect(dashOf(html, "umsatz")).toBe(750);
    expect(dashOf(html, "vormonat")).toBe(250);
  });
});

describe("a TimeSeriesChart with moments known without a value", () => {
  /** 16 to 22 November: the 18th is quiet, the 20th is not held. */
  const rates = [
    { tag: "2026-11-16", rate: 0.04, ruhig: false },
    { tag: "2026-11-17", rate: 0.05, ruhig: false },
    { tag: "2026-11-18", rate: null, ruhig: true },
    { tag: "2026-11-19", rate: 0.03, ruhig: false },
    { tag: "2026-11-20", rate: null, ruhig: false },
    { tag: "2026-11-21", rate: 0.06, ruhig: false },
    { tag: "2026-11-22", rate: 0.05, ruhig: false },
  ];
  const drawRates = (
    props: Partial<Parameters<typeof TimeSeriesChart<(typeof rates)[number]>>[0]> = {},
  ) =>
    renderToStaticMarkup(
      <TimeSeriesChart
        label="Klickrate pro Tag"
        data={rates}
        x="tag"
        curve="linear"
        series={[{ key: "rate", label: "Klickrate", quiet: "ruhig" }]}
        format={{ style: "percent", maximumFractionDigits: 0 }}
        {...props}
      />,
    );
  const lineOf = (html: string) => /data-shape="line"[^>]*\bd="([^"]*)"/.exec(html)?.[1] ?? "";
  const cells = (html: string) =>
    [...html.matchAll(/<tr><th scope="row">[^<]*<\/th><td>(.*?)<\/td>/g)].map(([, cell]) =>
      // `Intl` sets a no-break space before the percent sign.
      cell?.replace(/\u00a0/g, " "),
    );

  it("runs the line over a quiet day and breaks it at a day not held", () => {
    const line = lineOf(drawRates());
    // Two runs: 16th to 19th across the quiet 18th, then the 21st and 22nd.
    expect(line.split("M")).toHaveLength(3);
    // No point at the quiet day's place (a third of the width), and none dropped beside it.
    const xs = [...line.matchAll(/[ML](-?[\d.]+),/g)].map(([, x]) => Math.round(Number(x)));
    expect(xs).toEqual([0, 167, 500, 833, 1000]);
  });

  it("breaks the line at the same day without `quiet`", () => {
    const html = drawRates({ series: [{ key: "rate", label: "Klickrate" }] });
    expect(lineOf(html).split("M")).toHaveLength(4);
  });

  it("says the day in the table with the chart's words, and a day not held with a dash", () => {
    expect(cells(drawRates())).toEqual(["4 %", "5 %", "Kein Wert", "3 %", "–", "6 %", "5 %"]);
    expect(cells(drawRates({ words: { quiet: "Nichts zu messen" } }))[2]).toBe("Nichts zu messen");
  });

  it("says it in English under an English provider", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <TimeSeriesChart
          label="Click rate"
          data={rates}
          x="tag"
          series={[{ key: "rate", label: "Click rate", quiet: "ruhig" }]}
        />
      </LocaleProvider>,
    );
    expect(html).toContain("<td>No value</td>");
  });

  it("stands a marker on the quiet day itself", () => {
    const html = drawRates({ markers: [{ at: "2026-11-18T10:00", label: "Neue Betreffzeile" }] });
    expect(marksOf(layoutOf(html, 10))).toEqual(["2"]);
    expect(markerCells(html)).toEqual(["", "", "Neue Betreffzeile", "", "", "", ""]);
  });

  it("draws no disc for a value whose only neighbour on one side is quiet", () => {
    // The 19th has the quiet 18th before it and a gap after it: the line still reaches it.
    expect(drawRates()).not.toContain('data-shape="dot"');
  });

  it("places the disc of a value no line reaches at its own day, past a quiet one", () => {
    // Without the 17th the 16th stands alone, and so does the 19th: before it only the quiet
    // 18th and then a gap. Its disc is the fourth row's, at half the width, though it is the
    // third point of the line.
    const html = drawRates({
      data: rates.map((day, index) => (index === 1 ? { ...day, rate: null } : day)),
    });
    expect(html.split('data-shape="dot"')).toHaveLength(3);
    expect(html).toContain("translate:-50% 0%");
  });

  it("draws the bridged stretch faint only where asked", () => {
    expect(drawRates()).not.toContain("data-bridge");
    const faint = drawRates({ bridge: "faint" });
    expect(faint.split('data-bridge=""')).toHaveLength(2);
    // From the 17th to the 19th: a sixth to a half of the width.
    expect(faint).toMatch(/-bridged"><rect x="166\.6[\d]*" y="-1000" width="333\.3[\d]*"/);
  });
});

describe("a TimeSeriesChart of days with two moments in the hour that comes twice", () => {
  it("lists and draws them in the order they happened", () => {
    // 02:45 before the clocks go back in Berlin, 02:15 after it.
    const html = renderToStaticMarkup(
      <TimeSeriesChart
        label="Messung pro Tag"
        data={[
          { at: "2026-10-23T10:00:00Z", wert: 1 },
          { at: "2026-10-24T10:00:00Z", wert: 2 },
          { at: "2026-10-25T00:45:00Z", wert: 3 },
          { at: "2026-10-25T01:15:00Z", wert: 4 },
          { at: "2026-10-26T10:00:00Z", wert: 5 },
        ]}
        x="at"
        series={[{ key: "wert", label: "Messung" }]}
        curve="linear"
        timeZone="Europe/Berlin"
      />,
    );
    expect([...html.matchAll(/<td>(\d)<\/td>/g)].map(([, wert]) => wert)).toEqual([..."12345"]);
    const line = /data-shape="line"[^>]* d="([^"]+)"/.exec(html)?.[1] ?? "";
    const across = [...line.matchAll(/[ML](-?[\d.]+),/g)].map(([, x]) => Number(x));
    expect(across).toHaveLength(5);
    expect(across).toEqual([...across].sort((a, b) => a - b));
  });
});

describe("a TimeSeriesChart of ranks, drawn from 1 downwards", () => {
  const ranks = [
    { tag: "2026-11-16", platz: 15, vormonat: 10, ruhig: false },
    { tag: "2026-11-17", platz: null, vormonat: 10, ruhig: true },
    { tag: "2026-11-18", platz: 10, vormonat: 5, ruhig: false },
    { tag: "2026-11-19", platz: null, vormonat: 5, ruhig: false },
    { tag: "2026-11-20", platz: 1, vormonat: 5, ruhig: false },
  ];
  type Props = Parameters<typeof TimeSeriesChart<(typeof ranks)[number]>>[0];
  const drawRanks = (props: Partial<Props> = {}) =>
    renderToStaticMarkup(
      <TimeSeriesChart
        label="Platz pro Tag"
        data={ranks}
        x="tag"
        curve="linear"
        series={[{ key: "platz", label: "Platz", quiet: "ruhig" }]}
        reversed
        {...props}
      />,
    );
  /** The heights of a line's points from the top, in the plot's 1000 units. */
  const heights = (html: string, key = "platz") => {
    const d = new RegExp(`data-series="${key}" data-shape="line"[^>]*\\bd="([^"]*)"`).exec(
      html,
    )![1]!;
    return [...d.matchAll(/[ML]-?[\d.]+,(-?[\d.]+)/g)].map(([, y]) => Math.round(Number(y)));
  };
  const table = (html: string) => /<table>.*<\/table>/.exec(html)![0];
  // The unseen column that is as wide as the widest label.
  const labels = (html: string) =>
    [...html.matchAll(/<span class="col-start-1 row-start-1">([^<]*)<\/span>/g)].map(
      ([, text]) => text,
    );

  it("draws the first place on top and marks 1 in the place of 0", () => {
    const html = drawRanks();
    expect(labels(html)).toEqual(["1", "5", "10", "15"]);
    // The line runs over the quiet 17th; the 20th, behind a gap, is a disc on the top line.
    expect(heights(html)).toEqual([1000, 643, 0, 0]);
    expect(html).toMatch(/data-shape="dot"/);
  });

  it("marks whole places for an average with a decimal", () => {
    const format = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    expect(labels(drawRanks({ format, height: 80 }))).toEqual(["1", "5", "10", "15"]);
  });

  it("writes the values as they are, in the table as without it", () => {
    expect(table(drawRanks())).toBe(table(drawRanks({ reversed: false })));
  });

  it("has no wash, whatever its variant", () => {
    const html = drawRanks({ variant: "area" });
    expect(html).not.toContain('data-shape="area"');
    expect(html).not.toContain("linearGradient");
    expect(labels(html)).toEqual(["1", "5", "10", "15"]);
  });

  it("puts a level to reach and a second series on the same turned axis", () => {
    const html = drawRanks({
      series: [
        { key: "platz", label: "November" },
        { key: "vormonat", label: "Oktober", kind: "comparison" },
      ],
      target: { value: 8, label: "Ziel: Platz 8" },
    });
    expect(heights(html, "vormonat")).toEqual([643, 643, 286, 286, 286]);
    // The target stands half way: 8 is as far from 1 as from 15.
    expect(html).toMatch(/style="translate:0% -50%"><div[^>]*><\/div><span[^>]*>Ziel: Platz 8/);
  });

  it("is, switched off, the chart without it", () => {
    const html = drawRanks({ reversed: undefined });
    expect(drawRanks({ reversed: false })).toBe(html);
    expect(labels(html)[0]).toBe("0");
  });
});

describe("a TimeSeriesChart whose marks stand in a strip", () => {
  const plain: TimeSeriesChartMarker[] = [
    { at: "2026-11-17", label: "Neue Startseite online", icon: Flag02Icon },
    { at: "2026-11-19", label: "Hilfe überarbeitet" },
  ];
  const told: TimeSeriesChartMarker[] = [
    { ...plain[0]!, short: "Neue Startseite", value: "+4.711\u202f€", valueTone: "success" },
    { ...plain[1]!, minor: true },
  ];
  const strip = (props: Partial<Parameters<typeof TimeSeriesChart<(typeof days)[number]>>[0]>) =>
    renderToStaticMarkup(
      <TimeSeriesChart
        label="Umsatz pro Tag"
        data={days}
        x="tag"
        series={[{ key: "umsatz", label: "Umsatz" }]}
        {...props}
      />,
    );

  it("is the chart it was where nobody asks for one", () => {
    const html = strip({ markers: plain });
    expect(html).toBe(strip({ markers: plain, marks: undefined, marksAt: undefined }));
    expect(html).not.toContain("chart-strip");
    expect(html).not.toContain("Bild auf");
    expect(count(html, "time-series-chart-flag")).toBeGreaterThan(0);
  });

  it("has a notch for each day, and a name only for what counts", () => {
    const html = strip({ markers: told });
    expect(html).toBe(strip({ markers: told, marks: "names", marksAt: "over" }));
    expect(count(html, "chart-strip-notch")).toBe(1);
    expect(count(html, "chart-strip-rule")).toBe(1);
    expect(html).toMatch(/data-slot="chart-strip-name"[^>]*><span[^>]*>Neue Startseite</);
    // Its list says it whole, for the widths at which the name has no place.
    expect(html).toMatch(/data-slot="chart-strip-names".*Neue Startseite online/);
    expect(html).toContain("mit der Leertaste alle eines Tages öffnen");
  });

  it("writes no name and no list where it wants the chips alone", () => {
    const html = strip({ markers: told, marks: "chips" });
    expect(count(html, "chart-strip-name")).toBe(0);
    expect(count(html, "chart-strip-names")).toBe(0);
    expect(count(html, "time-series-chart-flag")).toBeGreaterThan(0);
  });

  it("stands on either side of the plot, and draws no line through it from below", () => {
    for (const marks of [undefined, "chips"] as const) {
      const html = strip({ markers: told, marks, marksAt: "under" });
      expect(count(html, "chart-strip-room")).toBe(1);
      expect(count(html, "chart-strip-rule")).toBe(0);
      expect(count(html, "chart-strip-names")).toBe(marks ? 0 : 1);
    }
  });

  it("is not there without anything that happened, however it is asked for", () => {
    for (const markers of [undefined, [], [{ at: "2026-12-24", label: "Danach", minor: true }]])
      expect(strip({ markers, marks: "names", marksAt: "under" })).not.toContain("chart-strip");
  });

  it("says what each marker did, for eyes and in the table", () => {
    const html = strip({ markers: told });
    expect(markerCells(html)[1]).toBe("Neue Startseite online (+4.711\u202f€)");
    expect(html).toMatch(/text-success[^>]*>\+4\.711/);
  });

  it("writes no value while masked, nor whether it was good", () => {
    const html = renderToStaticMarkup(
      <MaskProvider masked>
        <TimeSeriesChart
          label="Umsatz pro Tag"
          data={days}
          x="tag"
          series={[{ key: "umsatz", label: "Umsatz" }]}
          markers={told}
        />
      </MaskProvider>,
    );
    expect(html).not.toContain("4.711");
    expect(html).not.toContain("text-success");
    expect(html).toContain("Neue Startseite");
  });
});
