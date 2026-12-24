import { readFileSync } from "node:fs";
import { join } from "node:path";

import { compile } from "@tailwindcss/node";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";

import { BarChart } from "@/components/bar-chart/bar-chart";
import { BarList } from "@/components/bar-list/bar-list";
import { Dumbbell } from "@/components/dumbbell/dumbbell";
import { Funnel } from "@/components/funnel/funnel";
import { FunnelDoors } from "@/components/funnel/funnel-doors";
import { HeatGrid } from "@/components/heat-grid/heat-grid";
import { HeatLegend } from "@/components/heatmap/heat-legend";
import { Heatmap } from "@/components/heatmap/heatmap";
import { Meter } from "@/components/meter/meter";
import { OfHundred } from "@/components/of-hundred/of-hundred";
import { OutlierList } from "@/components/outliers/outlier-list";
import { OutlierPlot } from "@/components/outliers/outlier-plot";
import type { OutlierPart } from "@/components/outliers/outliers";
import { RateChart } from "@/components/rate-chart/rate-chart";
import { Sankey } from "@/components/sankey/sankey";
import { SegmentedBar } from "@/components/segmented-bar/segmented-bar";
import { Shortfall } from "@/components/shortfall/shortfall";
import { Sparkline } from "@/components/sparkline/sparkline";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";
import type { TrackRecordKind } from "@/components/track-record/judge";
import { TrackRecord } from "@/components/track-record/track-record";
import { Tracker } from "@/components/tracker/tracker";
import { Waterfall } from "@/components/waterfall/waterfall";
import { WithinLimits } from "@/components/within-limits/within-limits";
import { WorldMap } from "@/components/world-map/world-map";
import { ZoneGrid } from "@/components/zone-grid/zone-grid";

import {
  forcedBand,
  forcedBetween,
  forcedBox,
  forcedChance,
  forcedColumn,
  forcedCurrent,
  forcedCurrentRow,
  forcedDotRing,
  forcedEmpty,
  forcedFill,
  forcedHairline,
  forcedKeyLine,
  forcedMark,
  forcedPicked,
  forcedPointer,
  forcedPointerDot,
  forcedRule,
  forcedSpan,
  forcedStripCell,
  forcedStroke,
  forcedWash,
  type MarkInk,
  markInkOf,
} from "./forced-colors";
import { ChartLegend } from "./legend";
import { Readout } from "./readout";

/*
 * In forced colours the browser paints every background in the system's Canvas: a mark that is
 * a filled box is gone unless it says what it becomes. Chromium can draw a story that way (the
 * capture script's `--forced-colors`), but these tests run without a browser: they hold every
 * chart to the rule (DESIGN.md, „Charts“) by its markup, and by the CSS its classes make when
 * the installed Tailwind builds them.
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

/** A mark's own colour given by a class with no variant: the text colour, Indigo, a status. */
const MARK_FILL = /^bg-(?:fg|accent|(?:success|warning|danger|info)-solid)(?:\/\d+)?$/;

/**
 * The marks drawn as a box filled with a colour of their own, by an inline style or by a class
 * (`bg-fg`, `bg-success-solid/80`). A Sankey's bars are told by their slot and inked in
 * `sankey.css`.
 */
const filled = (html: string) =>
  tags(html).filter(
    (tag) =>
      (/background-color:(?!transparent)/.test(tag.style) ||
        tag.classes.some((name) => MARK_FILL.test(name))) &&
      !tag.attributes.includes('data-slot="sankey-bar"'),
  );

const classesOf = (recipe: string | undefined) => recipe?.split(" ") ?? [];

/** Whether a tag carries every class of a recipe. */
const wears = (tag: Tag, recipe: string | undefined) =>
  classesOf(recipe).every((name) => tag.classes.includes(name));

const SYSTEM = ["Canvas", "CanvasText", "GrayText", "Highlight"];
const INKS: readonly MarkInk[] = ["text", "quiet", "kept"];

/** Every class of the recipes. */
const recipeClasses = [
  ...Object.values(forcedBox),
  ...INKS.flatMap((ink) => [forcedColumn(ink, false), forcedColumn(ink, true)]),
  ...Object.values(forcedKeyLine),
  ...Object.values(forcedStroke),
  ...Object.values(forcedFill),
  ...Object.values(forcedPointerDot),
  ...Object.values(forcedMark),
  ...Object.values(forcedHairline),
  ...Object.values(forcedPicked),
  forcedChance,
  forcedSpan(),
  forcedRule,
  forcedBand,
  forcedPointer,
  forcedDotRing,
  forcedCurrent,
  forcedCurrentRow,
  forcedStripCell,
  forcedWash,
  forcedEmpty,
].flatMap(classesOf);

// --- the CSS the classes make -------------------------------------------------------------------

/** A rule of a stylesheet: the blocks around it (at-rules, a parent), its selector, its body. */
type Rule = { at: string[]; selector: string; body: string[] };

/** The rules of a stylesheet as Tailwind writes it, where no value holds a brace. */
function rulesOf(css: string): Rule[] {
  const rules: Rule[] = [];
  const open: { prelude: string; body: string[] }[] = [];
  let part = "";
  for (const sign of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
    if (sign === "{") {
      open.push({ prelude: part.trim(), body: [] });
      part = "";
    } else if (sign === ";" || sign === "}") {
      if (part.trim()) open.at(-1)?.body.push(part.trim());
      part = "";
      const block = sign === "}" ? open.pop() : undefined;
      if (block && !block.prelude.startsWith("@")) {
        rules.push({
          at: open.map((each) => each.prelude),
          selector: block.prelude,
          body: block.body,
        });
      }
    } else part += sign;
  }
  return rules;
}

/** The rules a class makes: those whose selector names it, escaped as Tailwind escapes it. */
function rulesFor(rules: readonly Rule[], name: string): Rule[] {
  // Every class here opens with a letter, so only the signs outside a name need a backslash.
  const selector = `.${name.replace(/[^\w-]/g, (sign) => `\\${sign}`)}`;
  return rules.filter((rule) => {
    const at = rule.selector.indexOf(selector);
    // Not the start of a longer class (`outline` in `outline-[Highlight]`).
    return at !== -1 && !/[\w\\-]/.test(rule.selector.charAt(at + selector.length));
  });
}

const OUTLINE = "outline-style: var(--tw-outline-style); outline-width: 1px";
const INSIDE = "outline-offset: calc(1px * -1)";
const CURRENT = "[data-current]";

/**
 * What each class of forced colours must make, as Tailwind writes it: its declarations, and
 * what its selector names besides the class (a state, a group). Every class the recipes hold
 * or a chart draws is here, and nothing else.
 */
const MAKES: Record<string, readonly [declarations: string, when?: string]> = {
  "forced-colors:bg-[CanvasText]!": ["background-color: CanvasText !important"],
  "forced-colors:bg-[GrayText]!": ["background-color: GrayText !important"],
  "forced-colors:bg-[Highlight]!": ["background-color: Highlight !important"],
  "forced-colors:bg-[GrayText]": ["background-color: GrayText"],
  "forced-colors:bg-[Highlight]": ["background-color: Highlight"],
  "forced-colors:bg-transparent": ["background-color: transparent"],
  // An icon among the marks (a funnel's marked step): it takes the text's forced colour.
  "forced-colors:text-inherit!": ["color: inherit !important"],
  "forced-colors:forced-color-adjust-none": ["forced-color-adjust: none"],
  "forced-colors:outline": [OUTLINE],
  "forced-colors:-outline-offset-1": [INSIDE],
  "forced-colors:outline-[CanvasText]": ["outline-color: CanvasText"],
  "forced-colors:outline-[Highlight]": ["outline-color: Highlight"],
  "forced-colors:border": ["border-style: var(--tw-border-style); border-width: 1px"],
  "forced-colors:border-t": ["border-top-style: var(--tw-border-style); border-top-width: 1px"],
  "forced-colors:border-b": [
    "border-bottom-style: var(--tw-border-style); border-bottom-width: 1px",
  ],
  "forced-colors:border-y": ["border-block-style: var(--tw-border-style); border-block-width: 1px"],
  "forced-colors:border-l": ["border-left-style: var(--tw-border-style); border-left-width: 1px"],
  "forced-colors:border-r": ["border-right-style: var(--tw-border-style); border-right-width: 1px"],
  // What chance allows, in a legend: as soft as its ground in the plot.
  "forced-colors:bg-[color-mix(in_srgb,GrayText_20%,Canvas)]": [
    "background-color: color-mix(in srgb,GrayText 20%,Canvas)",
  ],
  "forced-colors:border-dashed": ["--tw-border-style: dashed; border-style: dashed"],
  "forced-colors:opacity-100": ["opacity: 100%"],
  "forced-colors:border-[CanvasText]": ["border-color: CanvasText"],
  "forced-colors:border-[GrayText]": ["border-color: GrayText"],
  // A mark over a time chart: its chip's edge, what ties it to its day, the hollow of its disc on
  // the line, and what is light alone (washes, fades, a glow), which is gone.
  "forced-colors:data-quiet:outline": [OUTLINE, "[data-quiet]"],
  "forced-colors:data-quiet:-outline-offset-1": [INSIDE, "[data-quiet]"],
  "forced-colors:data-quiet:outline-[GrayText]": ["outline-color: GrayText", "[data-quiet]"],
  "forced-colors:data-lit:outline-2": [
    "outline-style: var(--tw-outline-style); outline-width: 2px",
    "[data-lit]",
  ],
  "forced-colors:data-lit:-outline-offset-1": [INSIDE, "[data-lit]"],
  "forced-colors:data-lit:outline-[Highlight]": ["outline-color: Highlight", "[data-lit]"],
  "forced-colors:bg-[CanvasText]": ["background-color: CanvasText"],
  "forced-colors:bg-none": ["background-image: none"],
  "forced-colors:data-quiet:bg-[GrayText]": ["background-color: GrayText", "[data-quiet]"],
  "forced-colors:bg-[Canvas]": ["background-color: Canvas"],
  "forced-colors:[mask-image:none]": ["mask-image: none"],
  "forced-colors:hidden": ["display: none"],
  // A shortfall: the edges of its open rest, its dashed bands, and the edge of a lit chip, which
  // leaves the focus ring its place.
  "forced-colors:block": ["display: block"],
  "forced-colors:text-[CanvasText]": ["color: CanvasText"],
  "forced-colors:text-[GrayText]": ["color: GrayText"],
  "forced-colors:outline-[GrayText]": ["outline-color: GrayText"],
  "forced-colors:outline-[Canvas]": ["outline-color: Canvas"],
  "forced-colors:data-lit:not-focus-visible:outline-2": [
    "outline-style: var(--tw-outline-style); outline-width: 2px",
    "[data-lit]",
  ],
  "forced-colors:data-lit:not-focus-visible:-outline-offset-1": [INSIDE, "[data-lit]"],
  "forced-colors:data-lit:not-focus-visible:outline-[Highlight]": [
    "outline-color: Highlight",
    "[data-lit]",
  ],
  "forced-colors:before:hidden": ["content: var(--tw-content); display: none", "::before"],
  "forced-colors:stroke-[CanvasText]!": ["stroke: CanvasText !important"],
  "forced-colors:stroke-[GrayText]!": ["stroke: GrayText !important"],
  "forced-colors:fill-[CanvasText]!": ["fill: CanvasText !important"],
  "forced-colors:fill-[GrayText]!": ["fill: GrayText !important"],
  // The picked step of a chart on its way to a target, and the disc of the day it is reached.
  "forced-colors:stroke-[Highlight]!": ["stroke: Highlight !important"],
  "forced-colors:fill-[Highlight]!": ["fill: Highlight !important"],
  "forced-colors:bg-[Canvas]!": ["background-color: Canvas !important"],
  "forced-colors:fill-[color-mix(in_srgb,CanvasText_20%,Canvas)]!": [
    "fill: color-mix(in srgb,CanvasText 20%,Canvas) !important",
  ],
  "forced-colors:fill-[color-mix(in_srgb,GrayText_20%,Canvas)]!": [
    "fill: color-mix(in srgb,GrayText 20%,Canvas) !important",
  ],
  // A map: countries without an amount, the edge of every one, and the line of the one it names.
  "forced-colors:fill-[Canvas]": ["fill: Canvas"],
  "forced-colors:[--map-edge:CanvasText]": ["--map-edge: CanvasText"],
  "forced-colors:stroke-[Highlight]": ["stroke: Highlight"],
  "forced-colors:ring-[Canvas]": ["--tw-ring-color: Canvas"],
  "forced-colors:data-current:outline": [OUTLINE, CURRENT],
  "forced-colors:data-current:-outline-offset-1": [INSIDE, CURRENT],
  "forced-colors:data-current:outline-offset-1": ["outline-offset: 1px", CURRENT],
  "forced-colors:data-current:outline-[Highlight]": ["outline-color: Highlight", CURRENT],
  "forced-colors:data-current:border-[Highlight]": ["border-color: Highlight", CURRENT],
  // A cell of a grid of zones, and its square in the legend: the better the zone, the heavier.
  "forced-colors:border-(length:--zone-edge)": [
    "border-style: var(--tw-border-style); border-width: var(--zone-edge)",
  ],
  // One that can be pressed makes room for the key's own edge around that of its zone.
  "forced-colors:m-0.5": ["margin: calc(var(--spacing) * 0.5)"],
  "forced-colors:h-7": ["height: calc(var(--spacing) * 7)"],
  // Written in the components: the gap in a stack, the wash under a line, a meter's fill.
  "forced-colors:[--chart-gap:Canvas]": ["--chart-gap: Canvas"],
  "forced-colors:[--series:CanvasText]": ["--series: CanvasText"],
  "forced-colors:group-data-[tone]/meter:bg-[Highlight]": [
    "background-color: Highlight",
    ":where(.group\\/meter)[data-tone]",
  ],
};

// --- what is drawn ------------------------------------------------------------------------------

const months = [
  { month: "2026-10-01", revenue: 12, costs: 4, before: 9 },
  { month: "2026-11-01", revenue: 18, costs: 6, before: 11 },
  { month: "2026-12-01", revenue: 15, costs: 5, before: 14 },
];
/** Measured on a level it will leave, then estimated past the target. */
const way = [
  { month: "2026-09-01", revenue: 12, without: 12 },
  { month: "2026-10-01", revenue: 18, without: 11 },
  { month: "2026-11-01", revenue: null, ahead: 24, low: 20, high: 29 },
  { month: "2026-12-01", revenue: null, ahead: 33, low: 25, high: 40 },
  { month: "2027-01-01", revenue: null, ahead: 34, low: 26, high: 41 },
];
const one = [{ key: "revenue", label: "Umsatz" }] as const;
const two = [...one, { key: "costs", label: "Kosten" }] as const;
/** Two series, one of them below zero in the first month. */
const signed = [
  { month: "2026-10-01", revenue: 12, costs: -4 },
  { month: "2026-11-01", revenue: 18, costs: 6 },
];
const days = [
  { date: "2026-11-16", status: "success" },
  { date: "2026-11-17", status: "danger" },
  { date: "2026-11-18", status: "none" },
] as const;
const steps = [
  { name: "Geschrieben", value: 40 },
  { name: "Gesendet", value: 30 },
];
const visits = [
  { name: "Direkt", value: 50 },
  { name: "Suche", value: 200 },
];
const tones = ["neutral", "accent", "success", "warning", "danger"] as const;
const variants = ["wash", "thin", "trough"] as const;
const links = [
  { from: "Hub", to: "Claude", value: 3 },
  { from: "Hub", to: "Sonstige", value: 1 },
];
const nodes = [{ name: "Hub" }, { name: "Claude", color: 3 as const }, { name: "Sonstige" }];

/** Shares of all sizes: as usual, clearly more, on too few, not known, still being counted. */
const rates = [
  { from: "2026-07-01", part: 80, whole: 1000 },
  { from: "2026-08-01", part: 160, whole: 1000 },
  { from: "2026-09-01", part: 1, whole: 9 },
  { from: "2026-10-01", part: null, whole: null },
  { from: "2026-11-01", part: 70, whole: 1000 },
];

/** Each chart whose filled marks all take one ink, and that ink. */
const charts: [name: string, ink: MarkInk, draw: ReactNode][] = [
  [
    "a BarChart of one series",
    "text",
    <BarChart key="bar" data={months} x="month" series={one} label="Umsatz" />,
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
    "an ordered SegmentedBar and its legend",
    "kept",
    <SegmentedBar
      key="ordered"
      label="Verträge nach Ende"
      size="tall"
      scale="ordered"
      data={[
        { name: "Diesen Monat", value: 21 },
        { name: "Dieses Jahr", value: 14 },
        { name: "Später", value: 9 },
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

/** Parts of each kind an outlier may be of: more, less, not final, within chance, not judged. */
const courses: OutlierPart[] = [
  { name: "Töpfern", of: 420, rate: 0.62, others: 0.46, chance: [0.41, 0.52] },
  { name: "Gitarre", of: 300, rate: 0.33, others: 0.47, chance: [0.41, 0.53], href: "#gitarre" },
  { name: "Yoga", of: 160, rate: 0.65, others: 0.46, chance: [0.38, 0.55], incomplete: true },
  { name: "Nähen", of: 210, rate: 0.48, others: 0.46, chance: [0.4, 0.53] },
  { name: "Imkern", of: 9, rate: 0.4, others: 0.46, chance: null },
  { name: "Schach", of: 0, rate: null, others: null, chance: null },
];

/** A try of each outcome, one far beyond the others among them. */
const letters: TrackRecordKind[] = [
  {
    name: "Brief",
    tries: [
      ...[31, 24, -27, 3, 260].map((value) => ({ name: "Mai", value })),
      { name: "Juni", value: 12, incomplete: true },
      { name: "Juli", value: 6, chance: null },
      { name: "August", value: 22, chance: [-30, 30] },
      { name: "September", value: null },
    ],
  },
];

/** Every chart as a page shows it before the pointer comes. */
const sources: [name: string, draw: ReactNode][] = [
  ...charts.map(([name, , draw]): [string, ReactNode] => [name, draw]),
  [
    "a BarChart of several, one below zero",
    <BarChart key="signed" data={signed} x="month" series={two} label="Ergebnis" />,
  ],
  [
    "a stacked BarChart",
    <BarChart key="stack" data={months} x="month" series={two} layout="stacked" label="Summe" />,
  ],
  [
    "a BarChart with a month nobody counted, and one in a part of it",
    <BarChart
      key="gaps"
      data={[
        { month: "2026-10-01", revenue: null, costs: null },
        { month: "2026-11-01", revenue: 18, costs: null },
      ]}
      x="month"
      series={two}
      layout="stacked"
      label="Summe"
    />,
  ],
  [
    "a TimeSeriesChart of one series, as an area",
    <TimeSeriesChart
      key="area"
      data={months}
      x="month"
      series={one}
      variant="area"
      label="Umsatz"
    />,
  ],
  [
    "a TimeSeriesChart with a period to compare with",
    <TimeSeriesChart
      key="comparison"
      data={months}
      x="month"
      series={[...one, { key: "before", label: "Vorjahr", kind: "comparison" }]}
      label="Umsatz"
    />,
  ],
  [
    "a TimeSeriesChart of several",
    <TimeSeriesChart key="lines" data={months} x="month" series={two} label="Umsatz" />,
  ],
  [
    "a TimeSeriesChart with markers, a span and a quiet one",
    <TimeSeriesChart
      key="markers"
      data={months}
      x="month"
      series={one}
      label="Umsatz"
      markers={[
        { at: "2026-10-01", label: "Version 2.3" },
        { at: "2026-10-05", label: "Pressebericht", tone: 2 },
        { at: "2026-11-01", label: "Sprung", quiet: true },
        { at: "2026-11-01", until: "2026-12-01", label: "Herbstaktion" },
        { at: "2026-12-01", label: "Preise angepasst", tone: 3 },
      ]}
    />,
  ],
  [
    "a TimeSeriesChart on its way to a target, with a step and a rise that will pass",
    <TimeSeriesChart
      key="way"
      data={way}
      x="month"
      series={one}
      label="Umsatz"
      target={{ value: 30, label: "Ziel" }}
      ahead={{ key: "ahead", low: "low", high: "high" }}
      lift={{ label: "mit dem Schritt", value: 14 }}
      passing={{ key: "without", label: "nach dem Beitrag" }}
      distance
    />,
  ],
  [
    "a ZoneGrid with a step, a cell that is a link, an unknown and a zone that is not reached",
    <ZoneGrid
      key="zones"
      label="Platz nach Land"
      zones={[
        { key: "top", label: "Vorn" },
        { key: "low", label: "Hinten" },
        { key: "none", label: "Nicht gelistet", none: true },
      ]}
      columns={[
        { key: "de", label: "DE" },
        { key: "at", label: "AT" },
      ]}
      rows={[
        {
          key: "a",
          label: "Tasche",
          cells: { de: { zone: "top", value: 1, href: "#seite" }, at: { zone: null } },
        },
        {
          key: "b",
          label: "Rucksack",
          cells: {
            de: { zone: "low", value: 14 },
            at: { zone: "none", step: { label: "Seite anlegen", href: "#seite" } },
          },
        },
      ]}
    />,
  ],
  [
    "a WithinLimits, good, not good and still counted",
    <WithinLimits
      key="limits"
      aria-label="Lieferdienst"
      sources={["Erwartet", "Erreicht"]}
      data={[
        { name: "Schäden", other: 2, value: 11, limits: { good: { to: 4 }, fair: { to: 8 } } },
        { name: "Verluste", other: 1, value: 0, counting: true, limits: { good: { to: 2 } } },
      ]}
    />,
  ],
  [
    "a RateChart with every kind of stretch",
    <RateChart key="rate" data={rates} of="Besuchen" label="Bestellquote" incomplete />,
  ],
  ["a Sparkline", <Sparkline key="sparkline" data={[1, 3, 2]} variant="area" />],
  [
    "a Sparkline against its usual",
    <Sparkline
      key="usual"
      data={[6, 6, 12, 9, null, 9, null, 7]}
      usual={6}
      stretch={[
        { from: 2, to: 3 },
        { from: 5, to: 5 },
      ]}
      incomplete
      end
    />,
  ],
  ["an OutlierPlot", <OutlierPlot key="outliers-plot" label="Belegte Plätze" data={courses} />],
  ["an OutlierList", <OutlierList key="outliers-list" label="Belegte Plätze" data={courses} />],
  [
    "a Dumbbell",
    <Dumbbell
      key="dumbbell"
      label="Preise"
      labels={["2025", "2026"]}
      data={[{ name: "Stundensatz", from: 80, to: 92 }]}
    />,
  ],
  ["a TrackRecord", <TrackRecord key="record" label="Briefe" data={letters} chance={[-10, 10]} />],
  ["a Tracker", <Tracker key="tracker" label="Verfügbarkeit" data={days} />],
  ["a Funnel", <Funnel key="funnel" aria-label="Angebote" data={steps} />],
  ["a Funnel in Indigo", <Funnel key="indigo" aria-label="Angebote" data={steps} tone="accent" />],
  [
    "a Funnel with a marked step",
    <Funnel
      key="marked"
      aria-label="Angebote"
      data={steps}
      mark={{ step: steps[1]?.name ?? "" }}
    />,
  ],
  [
    "FunnelDoors",
    <FunnelDoors
      key="doors"
      aria-label="Angebote"
      doors={[
        { name: "Website", data: steps },
        { name: "App Store", data: steps },
      ]}
      data={steps}
    />,
  ],
  ...tones.map((tone): [string, ReactNode] => [
    `a Meter in its ${tone} tone`,
    <Meter key={tone} value={24} tone={tone} aria-label="Speicher" />,
  ]),
  ...variants.map((variant): [string, ReactNode] => [
    `a BarList drawn as ${variant}`,
    <BarList key={variant} aria-label="Besuche" variant={variant} data={visits} />,
  ]),
  [
    "an OfHundred in two parts, with some undecided",
    <OfHundred
      key="of-hundred"
      value={41}
      of={90}
      noun="Gästen"
      says="kommen"
      parts={[
        { name: "allein", value: 12 },
        { name: "zu zweit", value: 29 },
      ]}
      open={{ name: "noch ohne Antwort", value: 17 }}
      rest="abgesagt"
    />,
  ],
  ["a Sankey", <Sankey key="sankey" label="Kosten" links={links} nodes={nodes} />],
  ...(["fan", "measure"] as const).flatMap((variant) =>
    (["horizontal", "vertical"] as const).map((orientation): [string, ReactNode] => [
      `a Shortfall as a ${variant}, ${orientation}`,
      <Shortfall
        key={variant + orientation}
        label="Bis zum Ziel"
        variant={variant}
        orientation={orientation}
        from={4_380}
        to={8_400}
        steps={[
          { name: "Warteliste anschreiben", value: 1_480 },
          { name: "Gutscheine setzen", value: 960 },
          { name: "Mittwochskurs anbieten", value: null },
        ]}
        defaultPicked={["Warteliste anschreiben"]}
      />,
    ]),
  ),
  [
    "a WorldMap, the country it names and one with a mark",
    <WorldMap
      key="map"
      label="Besucher nach Land"
      data={[
        { code: "DE", value: 412 },
        { code: "MT", value: 3 },
      ]}
    />,
  ],
];
const drawings = sources.map(([name, draw]): [name: string, html: string] => [
  name,
  renderToStaticMarkup(draw),
]);

/** Every class of forced colours the charts draw. */
const drawnClasses = [
  ...new Set(
    drawings.flatMap(([, html]) =>
      tags(html).flatMap((tag) => tag.classes.filter((name) => name.startsWith("forced-colors:"))),
    ),
  ),
];

/** The colours a meter's tones give its fill, which its fill in forced colours outweighs. */
const meterTones = [
  ...new Set(
    drawings.flatMap(([, html]) =>
      withAttribute(html, 'data-slot="meter-indicator"').flatMap((tag) =>
        tag.classes.filter((name) => name.startsWith("group-data-[tone=")),
      ),
    ),
  ),
];

/** Tailwind and the kit's stylesheet, as an app imports them. */
const STYLESHEET = '@import "tailwindcss" source(none);\n@import "./src/styles.css";';

// One build for the file, of every class the tests read.
let rules: Rule[] = [];
beforeAll(async () => {
  const compiler = await compile(STYLESHEET, {
    base: join(import.meta.dirname, "../../.."),
    onDependency: () => {},
  });
  rules = rulesOf(compiler.build([...recipeClasses, ...drawnClasses, ...meterTones]));
});

// --- the tests ----------------------------------------------------------------------------------

describe("the recipes of forced colours", () => {
  it("change nothing where colours are not forced", () => {
    expect(recipeClasses.length).toBeGreaterThan(0);
    for (const name of recipeClasses) expect(name).toMatch(/^forced-colors:/);
  });

  it("name system colours only", () => {
    const colours = recipeClasses.flatMap((name) => /-\[(\w+)\]/.exec(name)?.[1] ?? []);
    expect(colours.length).toBeGreaterThan(0);
    for (const colour of colours) expect(SYSTEM).toContain(colour);
  });

  it("keep a colour only with an edge that reads on any Canvas", () => {
    expect(classesOf(forcedBox.kept)).toEqual([
      "forced-colors:forced-color-adjust-none",
      "forced-colors:outline",
      "forced-colors:-outline-offset-1",
      "forced-colors:outline-[CanvasText]",
    ]);
  });

  it("edge a column that keeps its colour at its value's end only, and ink the others", () => {
    expect(classesOf(forcedColumn("kept", false))).toEqual([
      "forced-colors:forced-color-adjust-none",
      "forced-colors:border-t",
      "forced-colors:border-[CanvasText]",
    ]);
    expect(classesOf(forcedColumn("kept", true))).toEqual([
      "forced-colors:forced-color-adjust-none",
      "forced-colors:border-b",
      "forced-colors:border-[CanvasText]",
    ]);
    for (const below of [false, true]) {
      expect(forcedColumn("text", below)).toBe(forcedBox.text);
      expect(forcedColumn("quiet", below)).toBe(forcedBox.quiet);
    }
  });

  it("light the pointer's dot where its line's colour is forced, as its ring is gone", () => {
    expect(forcedPointerDot.text).toBe("forced-colors:bg-[Highlight]!");
    expect(forcedPointerDot.quiet).toBe("forced-colors:bg-[Highlight]!");
    expect(forcedPointerDot.kept).toBe(forcedBox.kept);
  });

  it("ink one series as text and several as themselves", () => {
    expect(markInkOf(false)).toBe("text");
    expect(markInkOf(true)).toBe("kept");
  });
});

describe("the classes of forced colours, built by Tailwind", () => {
  const all = [...new Set([...recipeClasses, ...drawnClasses])];

  it("are each held to what they make, and none is held for nothing", () => {
    expect(drawnClasses.length).toBeGreaterThan(0);
    expect(all.filter((name) => !(name in MAKES))).toEqual([]);
    expect(Object.keys(MAKES).filter((name) => !all.includes(name))).toEqual([]);
  });

  it.each(Object.entries(MAKES))(
    "%s makes what it must, only where colours are forced",
    (name, [declarations, when]) => {
      const made = rulesFor(rules, name);
      expect(made.length).toBeGreaterThan(0);
      for (const rule of made) {
        expect(rule.at).toContain("@media (forced-colors: active)");
        expect([...rule.body].sort()).toEqual(declarations.split("; ").sort());
        if (when) expect(rule.selector).toContain(when);
      }
    },
  );

  const SYSTEM_FILL = /^background-color: (?:Canvas|CanvasText|GrayText|Highlight|transparent)\b/;

  /**
   * Whether a class says, in forced colours, what a filled mark becomes: a fill of the system
   * (or none, for one that is only an edge), or its own colour kept. A colour given inline
   * outweighs any class, so there the fill has to be important.
   */
  const says = (name: string, inline: boolean) =>
    rulesFor(rules, name).some((rule) =>
      rule.body.some(
        (declaration) =>
          declaration === "forced-color-adjust: none" ||
          (SYSTEM_FILL.test(declaration) && (!inline || declaration.endsWith(" !important"))),
      ),
    );

  it.each(drawings)("%s: every filled mark says what it becomes", (_name, html) => {
    for (const mark of filled(html)) {
      const inline = mark.style.includes("background-color:");
      expect(
        mark.classes.some((name) => name.startsWith("forced-colors:") && says(name, inline)),
        `<${mark.name} class="${mark.classes.join(" ")}">`,
      ).toBe(true);
    }
  });
});

describe("the filled marks of a chart, in forced colours", () => {
  it.each(charts)("%s: each is inked as %s", (_name, ink, draw) => {
    const marks = filled(renderToStaticMarkup(draw));
    expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) expect(wears(mark, forcedBox[ink])).toBe(true);
  });

  it("never keep a colour and force one on the same mark", () => {
    for (const [, html] of drawings) {
      for (const mark of filled(html)) {
        expect(wears(mark, forcedBox.kept) && wears(mark, forcedBox.text)).toBe(false);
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

  it("edges a column of several at its value's end only, and its key all round", () => {
    const html = renderToStaticMarkup(
      <BarChart data={signed} x="month" series={two} label="Ergebnis" />,
    );
    const marks = filled(html);
    // A column is pushed out of its region by `translate`; a key is not.
    const columns = marks.filter((mark) => mark.style.includes("translate:"));
    const keys = marks.filter((mark) => !mark.style.includes("translate:"));
    expect(columns).toHaveLength(4);
    expect(keys).toHaveLength(2);
    // The one below zero is rounded at its foot, where its value ends.
    const below = columns.filter((column) => column.classes.includes("rounded-b-xs"));
    expect(below).toHaveLength(1);
    for (const column of columns) {
      expect(wears(column, forcedColumn("kept", below.includes(column)))).toBe(true);
      // No edge on its sides: three series over two years leave a column 2px on a phone.
      expect(column.classes).not.toContain("forced-colors:outline");
    }
    for (const key of keys) expect(wears(key, forcedBox.kept)).toBe(true);
  });

  it("edges each part of a stack at its top, and divides them by the system's ground", () => {
    const html = renderToStaticMarkup(
      <BarChart data={months} x="month" series={two} layout="stacked" label="Summe" />,
    );
    const parts = filled(html).filter((mark) => mark.style.includes("translate:"));
    expect(parts).toHaveLength(6);
    for (const part of parts) expect(wears(part, forcedColumn("kept", false))).toBe(true);
    expect(html).toContain("forced-colors:[--chart-gap:Canvas]");
  });

  it("breaks the line at the foot into dots of the system's grey where nobody counted", () => {
    const html = renderToStaticMarkup(
      <BarChart
        data={[...months, { month: "2027-02-01", revenue: null }]}
        x="month"
        series={one}
        label="Umsatz"
      />,
    );
    const dots = tags(html).filter((tag) => tag.classes.includes("mask-round"));
    expect(dots).toHaveLength(1);
    expect(wears(dots[0]!, forcedRule)).toBe(true);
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
    expect(first && wears(first, forcedKeyLine.text)).toBe(true);
    expect(second && wears(second, forcedKeyLine.quiet)).toBe(true);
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
      expect(wears(mark, forcedKeyLine.kept)).toBe(true);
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
    for (const disc of discs) expect(wears(disc, forcedBox.text)).toBe(true);
  });
});

describe("a rate with room for chance in forced colours", () => {
  const html = renderToStaticMarkup(
    <RateChart data={rates} of="Besuchen" label="Bestellquote" incomplete />,
  );
  const slot = (name: string) => withAttribute(html, `data-slot="rate-chart-${name}"`);

  it("keeps the ground soft in the system's grey, and draws the usual in it", () => {
    expect(slot("chance").length).toBeGreaterThan(0);
    for (const ground of slot("chance")) expect(wears(ground, forcedBetween.quiet)).toBe(true);
    for (const usual of slot("usual")) expect(wears(usual, forcedRule)).toBe(true);
  });

  it("inks the line and its marks as text, the clear part by its weight", () => {
    const [clear] = slot("clear");
    expect(clear && wears(clear, forcedStroke.text)).toBe(true);
    const discs = slot("mark").filter((mark) => mark.attributes.includes('data-kind="solid"'));
    expect(discs.length).toBeGreaterThan(0);
    for (const disc of discs) expect(wears(disc, forcedBox.text)).toBe(true);
  });
});

describe("the markers of a time series in forced colours", () => {
  const html = renderToStaticMarkup(
    <TimeSeriesChart
      data={months}
      x="month"
      series={one}
      label="Umsatz"
      markers={[
        { at: "2026-10-01", label: "Version 2.3" },
        { at: "2026-11-01", label: "Pressebericht", tone: 2 },
        { at: "2026-12-01", label: "Sprung", quiet: true },
        { at: "2026-10-01", until: "2026-11-01", label: "Herbstaktion" },
      ]}
    />,
  );
  const slot = (name: string) => withAttribute(html, `data-slot="time-series-chart-${name}"`);

  it("ties a mark to its day in the text colour, a quiet one in the grey", () => {
    const ties = slot("marker");
    expect(ties.length).toBeGreaterThan(0);
    for (const tie of ties) expect(wears(tie, forcedMark.tie)).toBe(true);
    expect(ties.some((tie) => tie.attributes.includes('data-quiet="true"'))).toBe(true);
  });

  it("keeps an edge on every mark, and the highlight on the one that is read", () => {
    const chips = slot("flag");
    for (const chip of chips) expect(wears(chip, forcedMark.chip)).toBe(true);
    // A raised one is edged by its depth recipe, a quiet one, which is flat, by its own.
    const [quiet, raised] = [true, false].map((is) =>
      chips.filter((chip) => chip.attributes.includes('data-quiet="true"') === is),
    );
    expect(raised?.every((chip) => chip.classes.includes("depth-raised"))).toBe(true);
    expect(quiet?.length).toBeGreaterThan(0);
    expect(quiet?.some((chip) => chip.classes.includes("depth-raised"))).toBe(false);
  });

  it("edges a span at both ends, as its wash is gone", () => {
    const [span] = slot("span");
    expect(span && wears(span, forcedSpan())).toBe(true);
  });

  it("draws no end where a span runs past the range", () => {
    const edges = (at: string, until: string) => {
      const [span] = withAttribute(
        renderToStaticMarkup(
          <TimeSeriesChart
            data={months}
            x="month"
            series={one}
            label="Umsatz"
            markers={[{ at, until, label: "Herbstaktion", flag: false }]}
          />,
        ),
        'data-slot="time-series-chart-span"',
      );
      return ["forced-colors:border-l", "forced-colors:border-r"].map((edge) =>
        span?.classes.includes(edge),
      );
    };
    // Over the whole range, and no day further: both ends are there.
    expect(edges("2026-10-01", "2026-12-31")).toEqual([true, true]);
    expect(edges("2026-09-30", "2026-11-01")).toEqual([false, true]);
    expect(edges("2026-11-01", "2027-01-01")).toEqual([true, false]);
    expect(edges("2025-01-01", "2028-01-01")).toEqual([false, false]);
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
    expect(dot && wears(dot, forcedBox.text)).toBe(true);
  });

  it.each([
    ["by its tone", <Sparkline key="tone" data={[1, 3, 2]} tone="muted" />],
    ["by its colour", <Sparkline key="colour" data={[1, 3, 2]} color="muted" />],
  ])("is the system's grey where it is context %s", (_name, draw) => {
    const { paths, dots } = drawn(draw);
    const [line] = paths;
    const [dot] = dots;
    expect(line && wears(line, forcedStroke.quiet)).toBe(true);
    expect(dot && wears(dot, forcedBox.quiet)).toBe(true);
  });
});

describe("a map in forced colours", () => {
  it("draws a country without an amount as the system's ground in its text colour's edge", () => {
    const html = renderToStaticMarkup(
      <WorldMap
        label="Besucher nach Land"
        data={[
          { code: "DE", value: 412 },
          { code: "FR", value: -3 },
        ]}
      />,
    );
    const [countries] = withAttribute(html, 'data-slot="world-map-countries"');
    expect(countries && wears(countries, "forced-colors:fill-[Canvas]")).toBe(true);
    // A fill of its own would stand over that: only one with an amount has it.
    const fills = (code: string) =>
      new RegExp(`<path d="[^"]+" data-code="${code}"[^>]* fill=`).test(html);
    expect(fills("DE")).toBe(true);
    expect(fills("PL")).toBe(false);
    expect(fills("FR")).toBe(false);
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
    expect(counted && wears(counted, `${forcedBox.kept} ${forcedCurrent}`)).toBe(true);
  });

  it("keep a tracker's status colours between two rules of the text colour", () => {
    const html = renderToStaticMarkup(<Tracker label="Verfügbarkeit" data={days} />);
    const cells = withAttribute(html, "data-status=");
    expect(cells).toHaveLength(3);
    // Coloured by a class each, so they are filled marks as well.
    expect(filled(html)).toEqual(cells);
    for (const cell of cells) {
      expect(wears(cell, forcedStripCell)).toBe(true);
      expect(cell.classes).not.toContain("forced-colors:outline");
    }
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
      expect(wears(mark, before ? forcedBox.quiet : forcedBox.text)).toBe(true);
    }
    expect(marks.filter((mark) => wears(mark, forcedBox.quiet))).toHaveLength(3);
  });

  it("edges the row being read in the system's highlight", () => {
    const rows = tags(html).filter((tag) => tag.style.includes("grid-row:"));
    // The axis' lines span every row; the rows stand one in each.
    const [row] = rows.filter((tag) => tag.classes.includes("col-span-3"));
    expect(row && wears(row, forcedCurrentRow)).toBe(true);
  });
});

describe("a fill in a trough, in forced colours", () => {
  it("tells a funnel's step from the one before it", () => {
    const html = renderToStaticMarkup(<Funnel aria-label="Angebote" data={steps} />);
    const bars = tags(html).filter((tag) => tag.style.includes("--fill"));
    const ghosts = bars.filter((bar) => bar.classes.includes("bg-fg/12"));
    const fills = bars.filter((bar) => bar.classes.includes("bg-fg"));
    expect(ghosts).toHaveLength(1);
    expect(fills).toHaveLength(2);
    // Coloured by classes, so they are filled marks.
    expect(filled(html)).toHaveLength(3);
    // One colour for both would draw the step before, not this one.
    for (const ghost of ghosts) expect(wears(ghost, forcedBox.quiet)).toBe(true);
    for (const fill of fills) {
      expect(fill.classes).toContain("forced-colors:bg-[Highlight]");
      expect(wears(fill, forcedBox.quiet)).toBe(false);
    }
  });

  it.each(tones)("keeps the fill of a %s meter the highlight, over its tone's colour", (tone) => {
    const html = renderToStaticMarkup(<Meter value={24} tone={tone} aria-label="Speicher" />);
    const [meter] = withAttribute(html, 'data-slot="meter"');
    const [fill] = withAttribute(html, 'data-slot="meter-indicator"');
    expect(fill && filled(html)).toEqual([fill]);
    const forced = "forced-colors:group-data-[tone]/meter:bg-[Highlight]";
    expect(fill?.classes).toContain(forced);
    // The fill reads the tone from a group, which the meter itself has to be.
    const [rule] = rulesFor(rules, forced);
    const group = /:where\(\.([^)]+)\)\[data-tone\]/.exec(rule?.selector ?? "")?.[1];
    expect(group?.replaceAll("\\", "")).toBe("group/meter");
    expect(meter?.classes).toContain("group/meter");
    expect(meter?.attributes).toContain(` data-tone="${tone}"`);
    // A tone's colour is as specific as the forced fill, which therefore has to come later.
    const own = fill?.classes.find((name) => name.startsWith(`group-data-[tone=${tone}]/meter:`));
    expect(own === undefined).toBe(tone === "neutral");
    const [colour] = own ? rulesFor(rules, own) : [];
    expect(colour === undefined).toBe(tone === "neutral");
    if (colour && rule) expect(rules.indexOf(colour)).toBeLessThan(rules.indexOf(rule));
  });

  it.each(["neutral", "accent"] as const)(
    "draws a %s bar list's wash as an edge under the name, and its bars as the highlight",
    (tone) => {
      for (const variant of variants) {
        const html = renderToStaticMarkup(
          <BarList aria-label="Besuche" variant={variant} tone={tone} data={visits} />,
        );
        const bars = filled(html);
        expect(bars).toHaveLength(2);
        for (const bar of bars) {
          if (variant === "wash") {
            // A fill under the name would take its contrast: only the edge, no fill.
            expect(wears(bar, forcedWash)).toBe(true);
            expect(bar.classes).not.toContain("forced-colors:bg-[Highlight]");
          } else {
            expect(bar.classes).toContain("forced-colors:bg-[Highlight]");
            expect(wears(bar, forcedWash)).toBe(false);
          }
        }
      }
    },
  );
});

describe("a sankey in forced colours", () => {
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

  it("rings the flow the keyboard is on apart from the edge it has as a lit flow", () => {
    // The ribbon's block nests a rule per state, so `rule` (up to the first brace) stops short.
    const ribbon = forced.slice(forced.indexOf('[data-slot="sankey-ribbon"] {'));
    const lit = /&\[data-state="lit"\] \{([^}]*)\}/.exec(ribbon);
    expect(lit?.[1]).toContain("stroke-width: 2px;");
    const ring = rule('[data-slot="sankey-ring"]');
    expect(ring).toContain("stroke: Highlight;");
    expect(ring).toContain("stroke-width: 4px;");
    expect(ring).toMatch(/stroke-dasharray: \S/);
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
    expect(kept && wears(kept, forcedBox.kept)).toBe(true);
    expect(text && wears(text, forcedBox.text)).toBe(true);
    expect(quiet && wears(quiet, forcedKeyLine.quiet)).toBe(true);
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
    expect(kept && wears(kept, forcedBox.kept)).toBe(true);
    expect(text && wears(text, forcedBox.text)).toBe(true);
    expect(line?.classes).toContain("forced-colors:forced-color-adjust-none");
    expect(line?.classes).not.toContain("forced-colors:outline");
    expect(sum?.classes.some((name) => name.startsWith("forced-colors:"))).toBe(false);
    expect(empty && wears(empty, forcedEmpty)).toBe(true);
  });
});
