import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BarChart } from "@/components/bar-chart/bar-chart";
import { Dumbbell } from "@/components/dumbbell/dumbbell";
import { Funnel } from "@/components/funnel/funnel";
import { HeatGrid } from "@/components/heat-grid/heat-grid";
import { HeatLegend } from "@/components/heatmap/heat-legend";
import { Heatmap } from "@/components/heatmap/heatmap";
import { Meter } from "@/components/meter/meter";
import { Sankey } from "@/components/sankey/sankey";
import { SegmentedBar } from "@/components/segmented-bar/segmented-bar";
import { Sparkline } from "@/components/sparkline/sparkline";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";
import { Tracker } from "@/components/tracker/tracker";
import { Waterfall } from "@/components/waterfall/waterfall";

import {
  forcedBand,
  forcedCurrent,
  forcedDotRing,
  forcedEmpty,
  forcedFill,
  type ForcedInk,
  forcedInk,
  forcedInkOf,
  forcedLineInk,
  forcedPointer,
  forcedRule,
  forcedStroke,
} from "./forced-colors";
import { ChartLegend } from "./legend";
import { Readout } from "./readout";

/*
 * In forced colours the browser paints every background in the system's Canvas: a mark that is
 * a filled box is gone unless it says what it becomes. No story can switch forced colours on,
 * so these tests hold every chart to the rule by its markup (DESIGN.md, „Charts“).
 */

type Tag = { name: string; attributes: string; classes: string[]; style: string };

/** The opening tags of a piece of markup, each with its classes and its inline style. */
function tags(html: string): Tag[] {
  return [...html.matchAll(/<([a-zA-Z]+)((?:\s[^<>]*)?)>/g)].map(([, name, attributes]) => ({
    name: name ?? "",
    attributes: attributes ?? "",
    classes: /\sclass="([^"]*)"/.exec(attributes ?? "")?.[1]?.split(" ") ?? [],
    style: /\sstyle="([^"]*)"/.exec(attributes ?? "")?.[1] ?? "",
  }));
}

/** The tags that carry `attribute`, as it stands in the markup (`data-shape="line"`). */
const withAttribute = (html: string, attribute: string) =>
  tags(html).filter((tag) => tag.attributes.includes(` ${attribute}`));

/**
 * The marks drawn as a box filled with a colour of their own. A Sankey's bars are told by
 * their slot and inked in `sankey.css`.
 */
const filled = (html: string) =>
  tags(html).filter(
    (tag) =>
      /background-color:(?!transparent)/.test(tag.style) &&
      !tag.attributes.includes('data-slot="sankey-bar"'),
  );

const classesOf = (recipe: string | undefined) => recipe?.split(" ") ?? [];

/** Whether a tag carries every class of a recipe. */
const wears = (tag: Tag, recipe: string | undefined) =>
  classesOf(recipe).every((name) => tag.classes.includes(name));

const SYSTEM = ["Canvas", "CanvasText", "GrayText", "Highlight"];

const months = [
  { month: "2026-10-01", revenue: 12, costs: 4, before: 9 },
  { month: "2026-11-01", revenue: 18, costs: 6, before: 11 },
  { month: "2026-12-01", revenue: 15, costs: 5, before: 14 },
];
const one = [{ key: "revenue", label: "Umsatz" }] as const;
const two = [...one, { key: "costs", label: "Kosten" }] as const;

describe("the recipes of forced colours", () => {
  const recipes = [
    ...Object.values(forcedInk),
    ...Object.values(forcedLineInk),
    ...Object.values(forcedStroke),
    ...Object.values(forcedFill),
    forcedRule,
    forcedBand,
    forcedPointer,
    forcedDotRing,
    forcedCurrent,
    forcedEmpty,
  ].flatMap(classesOf);

  it("change nothing where colours are not forced", () => {
    expect(recipes.length).toBeGreaterThan(0);
    for (const name of recipes) expect(name).toMatch(/^forced-colors:/);
  });

  it("name system colours only", () => {
    const colours = recipes.flatMap((name) => /-\[(\w+)\]/.exec(name)?.[1] ?? []);
    expect(colours.length).toBeGreaterThan(0);
    for (const colour of colours) expect(SYSTEM).toContain(colour);
  });

  it("win over a mark's inline colour where they change it", () => {
    for (const recipe of [forcedInk.text, forcedInk.quiet, forcedStroke.text, forcedFill.text]) {
      expect(recipe).toMatch(/!$/);
    }
  });

  it("keep a colour only with an edge that reads on any Canvas", () => {
    expect(classesOf(forcedInk.kept)).toEqual([
      "forced-colors:forced-color-adjust-none",
      "forced-colors:outline",
      "forced-colors:-outline-offset-1",
      "forced-colors:outline-[CanvasText]",
    ]);
  });

  it("ink one series as text and several as themselves", () => {
    expect(forcedInkOf(false)).toBe("text");
    expect(forcedInkOf(true)).toBe("kept");
  });
});

/** Each chart whose filled marks all take one ink, and that ink. */
const charts: [name: string, ink: ForcedInk, draw: ReactNode][] = [
  [
    "a BarChart of one series",
    "text",
    <BarChart key="bar" data={months} x="month" series={one} label="Umsatz" />,
  ],
  [
    "a BarChart of several, and its legend",
    "kept",
    <BarChart key="bars" data={months} x="month" series={two} label="Umsatz und Kosten" />,
  ],
  [
    "a stacked BarChart",
    "kept",
    <BarChart key="stack" data={months} x="month" series={two} layout="stacked" label="Summe" />,
  ],
  [
    "a Waterfall, gains, losses and totals alike",
    "text",
    <Waterfall
      key="waterfall"
      label="Ergebnis"
      data={[
        { name: "Einnahmen", value: 48 },
        { name: "Material", value: -14 },
        { name: "Ergebnis", value: 0, kind: "total" },
      ]}
    />,
  ],
  [
    "a SegmentedBar and its legend",
    "kept",
    <SegmentedBar
      key="segmented"
      label="Rechnungen nach Stand"
      size="tall"
      data={[
        { name: "Bezahlt", value: 72 },
        { name: "Offen", value: 23 },
        { name: "Überfällig", value: 5 },
      ]}
    />,
  ],
  [
    "a Heatmap and its scale",
    "kept",
    <Heatmap
      key="heatmap"
      label="Angebote pro Tag"
      data={[
        { date: "2026-11-16", value: 3 },
        { date: "2026-11-17", value: 0 },
        { date: "2026-11-18", value: 1 },
      ]}
    />,
  ],
  [
    "a HeatGrid, its readout and its scale",
    "kept",
    <HeatGrid
      key="grid"
      label="Wiederkehrende Besucher"
      columns={[
        { key: "d1", label: "1" },
        { key: "d7", label: "7" },
      ]}
      rows={[
        { key: "a", label: "2. Nov.", values: [0.4, 0] },
        { key: "b", label: "3. Nov.", values: [0.3, null] },
      ]}
    />,
  ],
  ["a HeatLegend beside a figure of one's own", "kept", <HeatLegend key="legend" />],
];

describe("the filled marks of a chart, in forced colours", () => {
  it.each(charts)("%s: each is inked as %s", (_name, ink, draw) => {
    const marks = filled(renderToStaticMarkup(draw));
    expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) expect(wears(mark, forcedInk[ink])).toBe(true);
  });

  it("never keep a colour and force one on the same mark", () => {
    for (const [, , draw] of charts) {
      for (const mark of filled(renderToStaticMarkup(draw))) {
        expect(wears(mark, forcedInk.kept) && wears(mark, forcedInk.text)).toBe(false);
      }
    }
  });
});

describe("a bar chart in forced colours", () => {
  it("draws the lines of its axis in the system's grey", () => {
    const html = renderToStaticMarkup(
      <BarChart data={months} x="month" series={one} label="Umsatz" />,
    );
    const lines = tags(html).filter((tag) => tag.classes.includes("h-px"));
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(wears(line, forcedRule)).toBe(true);
  });

  it("divides the parts of a stack by the system's ground", () => {
    const html = renderToStaticMarkup(
      <BarChart data={months} x="month" series={two} layout="stacked" label="Summe" />,
    );
    expect(html).toContain("forced-colors:[--chart-gap:Canvas]");
  });
});

describe("the lines of a time series in forced colours", () => {
  const lines = (draw: ReactNode) => withAttribute(renderToStaticMarkup(draw), 'data-shape="line"');

  it("are the system's text colour where there is one series", () => {
    const drawn = lines(<TimeSeriesChart data={months} x="month" series={one} label="Umsatz" />);
    expect(drawn.length).toBeGreaterThan(0);
    for (const line of drawn) expect(wears(line, forcedStroke.text)).toBe(true);
  });

  it("lead the wash under the one series to the same colour", () => {
    const html = renderToStaticMarkup(
      <TimeSeriesChart data={months} x="month" series={one} variant="area" label="Umsatz" />,
    );
    const [wash] = tags(html).filter((tag) => tag.name === "linearGradient");
    expect(wash?.classes).toContain("forced-colors:[--series:CanvasText]");
  });

  it("are the system's grey for a period to compare with, in the plot and the legend", () => {
    const html = renderToStaticMarkup(
      <TimeSeriesChart
        data={months}
        x="month"
        series={[...one, { key: "before", label: "Vorjahr", kind: "comparison" }]}
        label="Umsatz"
      />,
    );
    const [comparison] = withAttribute(html, 'data-series="before"');
    const [main] = withAttribute(html, 'data-series="revenue"');
    expect(comparison && wears(comparison, forcedStroke.quiet)).toBe(true);
    expect(main && wears(main, forcedStroke.text)).toBe(true);
    // The legend's two lines, in the order of the series.
    const [first, second] = filled(html);
    expect(first && wears(first, forcedLineInk.text)).toBe(true);
    expect(second && wears(second, forcedLineInk.quiet)).toBe(true);
  });

  it("keep their colours where several are told apart, in the plot and the legend", () => {
    const html = renderToStaticMarkup(
      <TimeSeriesChart data={months} x="month" series={two} label="Umsatz und Kosten" />,
    );
    for (const line of withAttribute(html, 'data-shape="line"')) {
      expect(line.classes.some((name) => name.startsWith("forced-colors:"))).toBe(false);
    }
    const marks = filled(html);
    expect(marks).toHaveLength(2);
    // A line 2px high has no room for an edge inside it.
    for (const mark of marks) {
      expect(wears(mark, forcedLineInk.kept)).toBe(true);
      expect(mark.classes).not.toContain("forced-colors:outline");
    }
  });

  it("ink a value no line reaches as its series", () => {
    const html = renderToStaticMarkup(
      <TimeSeriesChart
        data={[
          { month: "2026-10-01", revenue: 12 },
          { month: "2026-11-01", revenue: null },
          { month: "2026-12-01", revenue: 15 },
        ]}
        x="month"
        series={one}
        label="Umsatz"
      />,
    );
    const discs = filled(html);
    expect(discs.length).toBeGreaterThan(0);
    for (const disc of discs) expect(wears(disc, forcedInk.text)).toBe(true);
  });
});

describe("a sparkline in forced colours", () => {
  const drawn = (draw: ReactNode) => {
    const html = renderToStaticMarkup(draw);
    return { paths: tags(html).filter((tag) => tag.name === "path"), dots: filled(html) };
  };

  it.each([
    ["the text colour", <Sparkline key="neutral" data={[1, 3, 2]} variant="area" />],
    ["Indigo", <Sparkline key="accent" data={[1, 3, 2]} variant="area" tone="accent" />],
    ["a series colour", <Sparkline key="named" data={[1, 3, 2]} variant="area" color={3} />],
  ])("is the system's text colour where it wears %s", (_name, draw) => {
    const { paths, dots } = drawn(draw);
    const [area, line] = paths;
    const [dot] = dots;
    expect(area && wears(area, forcedFill.text)).toBe(true);
    expect(line && wears(line, forcedStroke.text)).toBe(true);
    expect(dots).toHaveLength(1);
    expect(dot && wears(dot, forcedInk.text)).toBe(true);
  });

  it.each([
    ["by its tone", <Sparkline key="tone" data={[1, 3, 2]} tone="muted" />],
    ["by its colour", <Sparkline key="colour" data={[1, 3, 2]} color="muted" />],
  ])("is the system's grey where it is context %s", (_name, draw) => {
    const { paths, dots } = drawn(draw);
    const [line] = paths;
    const [dot] = dots;
    expect(line && wears(line, forcedStroke.quiet)).toBe(true);
    expect(dot && wears(dot, forcedInk.quiet)).toBe(true);
  });
});

describe("cells in forced colours", () => {
  it("ring the day being read in the system's highlight", () => {
    const html = renderToStaticMarkup(
      <Heatmap label="Angebote pro Tag" data={[{ date: "2026-11-16", value: 3 }]} />,
    );
    const cells = withAttribute(html, "data-index=");
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) expect(wears(cell, forcedCurrent)).toBe(true);
  });

  it("leave a cell that cannot be counted its dashed edge, which the system colours", () => {
    const html = renderToStaticMarkup(
      <HeatGrid
        label="Wiederkehrende Besucher"
        columns={[
          { key: "d1", label: "1" },
          { key: "d7", label: "7" },
        ]}
        rows={[{ key: "a", label: "2. Nov.", values: [0.4, null] }]}
      />,
    );
    const [open] = withAttribute(html, 'data-empty=""');
    expect(open?.classes).toContain("border-dashed");
    expect(open?.classes).not.toContain("forced-colors:forced-color-adjust-none");
    expect(open && wears(open, forcedCurrent)).toBe(true);
    const [counted] = withAttribute(html, "data-step=");
    expect(counted && wears(counted, `${forcedInk.kept} ${forcedCurrent}`)).toBe(true);
  });

  it("keep a tracker's status colours between two rules of the text colour", () => {
    const html = renderToStaticMarkup(
      <Tracker
        label="Verfügbarkeit"
        data={[
          { date: "2026-11-16", status: "success" },
          { date: "2026-11-17", status: "danger" },
          { date: "2026-11-18", status: "none" },
        ]}
      />,
    );
    const cells = withAttribute(html, "data-status=");
    expect(cells).toHaveLength(3);
    const cell =
      "forced-colors:forced-color-adjust-none forced-colors:border-y forced-colors:border-[CanvasText] forced-colors:data-current:border-[Highlight]";
    for (const each of cells) expect(wears(each, cell)).toBe(true);
  });
});

describe("a dumbbell in forced colours", () => {
  const html = renderToStaticMarkup(
    <Dumbbell
      label="Preise"
      labels={["2025", "2026"]}
      data={[{ name: "Stundensatz", from: 80, to: 92 }]}
    />,
  );

  it("is the system's grey before and its text colour after, as its legend is", () => {
    const marks = filled(html);
    // The legend's two dots, then a row's line and its two dots.
    expect(marks).toHaveLength(5);
    for (const mark of marks) {
      const before = mark.style.includes("var(--lf-series-muted)");
      expect(wears(mark, before ? forcedInk.quiet : forcedInk.text)).toBe(true);
    }
    expect(marks.filter((mark) => wears(mark, forcedInk.quiet))).toHaveLength(3);
  });

  it("edges the row being read in the system's highlight", () => {
    expect(html).toContain("forced-colors:data-current:outline-[Highlight]");
  });
});

describe("a fill in a trough, in forced colours", () => {
  it("tells a funnel's step from the one before it", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        data={[
          { name: "Geschrieben", value: 40 },
          { name: "Gesendet", value: 30 },
        ]}
      />,
    );
    const bars = tags(html).filter((tag) => tag.style.includes("--fill"));
    const ghosts = bars.filter((bar) => bar.classes.includes("bg-fg/12"));
    const fills = bars.filter((bar) => bar.classes.includes("bg-fg"));
    expect(ghosts).toHaveLength(1);
    expect(fills).toHaveLength(2);
    // One colour for both would draw the step before, not this one.
    for (const ghost of ghosts) expect(wears(ghost, forcedInk.quiet)).toBe(true);
    for (const fill of fills) {
      expect(fill.classes).toContain("forced-colors:bg-[Highlight]");
      expect(wears(fill, forcedInk.quiet)).toBe(false);
    }
  });

  it.each(["neutral", "accent", "success", "warning", "danger"] as const)(
    "keeps the fill of a %s meter, whose tone is more specific than the fill's own class",
    (tone) => {
      const html = renderToStaticMarkup(<Meter value={24} tone={tone} aria-label="Speicher" />);
      const [fill] = withAttribute(html, 'data-slot="meter-indicator"');
      expect(fill?.classes).toContain("forced-colors:group-data-[tone]/meter:bg-[Highlight]");
      expect(html).toContain(`data-tone="${tone}"`);
    },
  );
});

describe("a sankey in forced colours", () => {
  const links = [
    { from: "Hub", to: "Claude", value: 3 },
    { from: "Hub", to: "Sonstige", value: 1 },
  ];
  const nodes = [{ name: "Hub" }, { name: "Claude", color: 3 as const }, { name: "Sonstige" }];
  /** For each part in `slot` of a chart, whether it is marked as naming a colour. */
  const named = (draw: ReactNode, slot: string) =>
    withAttribute(renderToStaticMarkup(draw), `data-slot="${slot}"`).map((tag) =>
      tag.attributes.includes(" data-named="),
    );

  it("marks the bars that name a colour, which keep it", () => {
    const bars = named(<Sankey label="Kosten" links={links} nodes={nodes} />, "sankey-bar");
    expect(bars).toHaveLength(3);
    expect(bars.filter(Boolean)).toHaveLength(1);
    const plain = named(<Sankey label="Kosten" links={links} />, "sankey-bar");
    expect(plain).toEqual([false, false, false]);
  });

  it("marks a flow by the end it takes its colour from", () => {
    const flows = (linkColor: "source" | "target" | "gradient") =>
      named(
        <Sankey label="Kosten" links={links} nodes={nodes} linkColor={linkColor} />,
        "sankey-ribbon",
      );
    // Both leave the hub, which names none; one arrives at a node that does.
    expect(flows("source")).toEqual([false, false]);
    expect(flows("target").filter(Boolean)).toHaveLength(1);
    expect(flows("gradient").filter(Boolean)).toHaveLength(1);
  });

  const css = readFileSync(join(import.meta.dirname, "../../styles/sankey.css"), "utf8");
  const forced = css.slice(css.indexOf("@media (forced-colors: active)"));

  /** The first rule of the block that opens with `selector`, up to where a brace closes. */
  const rule = (selector: string) => {
    const from = forced.indexOf(`${selector} {`);
    return from === -1 ? "" : forced.slice(from, forced.indexOf("}", from));
  };

  it("inks its bars and flows in its stylesheet", () => {
    // The colours are inline styles: only an important rule takes their place.
    const bar = rule('[data-slot="sankey-bar"]:not([data-named])');
    expect(bar).toContain("background-color: CanvasText !important;");
    const kept = rule('[data-slot="sankey-bar"][data-named]');
    expect(kept).toContain("forced-color-adjust: none;");
    expect(kept).toContain("outline: 1px solid CanvasText;");
    expect(kept).toContain("outline-offset: -1px;");
    const flow = rule('[data-slot="sankey-ribbon"]');
    expect(flow).toContain("stroke: CanvasText;");
    expect(flow).toContain("vector-effect: non-scaling-stroke;");
    expect(flow).toMatch(/&:not\(\[data-named\]\) \{\s*fill: CanvasText !important;/);
  });

  it("stands a label over the flows on the system's ground, not on a halo", () => {
    const label = rule('[data-slot="sankey-label"][data-middle]');
    expect(label).toContain("-webkit-text-stroke-width: 0;");
    expect(label).toContain("background-color: Canvas;");
  });

  it("names system colours only there, and changes nothing outside", () => {
    expect(css.match(/@media \(forced-colors: active\)/g)).toHaveLength(1);
    expect(forced).not.toMatch(/#[0-9a-f]{3,8}\b|var\(--lf-/i);
    // The block runs to the end of the file: no rule after it stands unguarded.
    let depth = 0;
    let end = -1;
    for (const [index, sign] of [...forced].entries()) {
      if (sign === "{") depth++;
      else if (sign === "}" && --depth === 0) {
        end = index;
        break;
      }
    }
    expect(end).toBeGreaterThan(0);
    expect(forced.slice(end + 1).trim()).toBe("");
  });
});

describe("the keys of a chart in forced colours", () => {
  /** The marks of a legend or a readout: the hidden spans before the names. */
  const marks = (html: string) =>
    withAttribute(html, "aria-hidden=").filter((tag) => tag.name === "span");

  it("ink a legend's marks as their series, and empty a hidden swatch", () => {
    const html = renderToStaticMarkup(
      <ChartLegend
        items={[
          { key: "a", label: "Umsatz", color: "var(--lf-series-1)", mark: "swatch" },
          { key: "b", label: "Kosten", color: "var(--lf-text)", mark: "swatch", forced: "text" },
          { key: "c", label: "Vorjahr", color: "grey", mark: "line", forced: "quiet" },
          { key: "d", label: "Plan", color: "var(--lf-series-2)", mark: "swatch", hidden: true },
          { key: "e", label: "Ziel", color: "var(--lf-series-3)", mark: "line", hidden: true },
        ]}
      />,
    );
    const [kept, text, quiet, hiddenSwatch, hiddenLine] = marks(html);
    expect(kept && wears(kept, forcedInk.kept)).toBe(true);
    expect(text && wears(text, forcedInk.text)).toBe(true);
    expect(quiet && wears(quiet, forcedLineInk.quiet)).toBe(true);
    // Hidden: an empty square, never the series' ink, which would fill it again.
    expect(hiddenSwatch && wears(hiddenSwatch, forcedEmpty)).toBe(true);
    expect(hiddenSwatch?.classes).not.toContain("forced-colors:forced-color-adjust-none");
    expect(hiddenLine?.classes.some((name) => name.startsWith("forced-colors:"))).toBe(false);
  });

  it("ink a readout's marks as their series, and leave a row that is none unseen", () => {
    const html = renderToStaticMarkup(
      <Readout
        title="November"
        rows={[
          { key: "a", color: "var(--lf-series-1)", mark: "swatch", value: "12", label: "Umsatz" },
          { key: "b", color: "black", mark: "swatch", value: "4", label: "Kosten", forced: "text" },
          { key: "c", color: "var(--lf-series-2)", mark: "line", value: "9", label: "Vorjahr" },
          { key: "d", color: "transparent", mark: "swatch", value: "16", label: "Summe" },
          { key: "e", color: "transparent", mark: "empty", value: "0", label: "Angebote" },
        ]}
      />,
    );
    const [kept, text, line, sum, empty] = marks(html);
    expect(kept && wears(kept, forcedInk.kept)).toBe(true);
    expect(text && wears(text, forcedInk.text)).toBe(true);
    expect(line?.classes).toContain("forced-colors:forced-color-adjust-none");
    expect(line?.classes).not.toContain("forced-colors:outline");
    expect(sum?.classes.some((name) => name.startsWith("forced-colors:"))).toBe(false);
    expect(empty && wears(empty, forcedEmpty)).toBe(true);
  });
});
