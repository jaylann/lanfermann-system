import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { Stat, StatLabel, StatValue } from "@/components/stat/stat";

import { Sankey, type SankeyActive, type SankeyLink, type SankeyNode } from "./sankey";

const meta = {
  title: "Components/Sankey",
  component: Sankey,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 860, height: 460 }, target: '[data-slot="sankey-plot"]' },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

/** A studio's year: what each service brought in, what it paid for and what was left. */
const year: SankeyLink[] = [
  { from: "Umsetzung", to: "Umsatz", value: 182_400 },
  { from: "Beratung", to: "Umsatz", value: 64_800 },
  { from: "Wartung", to: "Umsatz", value: 28_300 },
  { from: "Schulungen", to: "Umsatz", value: 12_500 },
  { from: "Umsatz", to: "Personal", value: 170_400 },
  { from: "Umsatz", to: "Sachkosten", value: 35_800 },
  { from: "Umsatz", to: "Gewinn", value: 81_800 },
  { from: "Personal", to: "Gehälter", value: 132_000 },
  { from: "Personal", to: "Freie Mitarbeit", value: 38_400 },
  { from: "Sachkosten", to: "Software", value: 14_200 },
  { from: "Sachkosten", to: "Büro und Reisen", value: 21_600 },
  { from: "Gewinn", to: "Steuern", value: 24_500 },
  { from: "Gewinn", to: "Rücklage", value: 57_300 },
];

/** The year before: less consulting, more freelancers, a thinner profit. */
const yearBefore: SankeyLink[] = [
  { from: "Umsetzung", to: "Umsatz", value: 151_200 },
  { from: "Beratung", to: "Umsatz", value: 38_900 },
  { from: "Wartung", to: "Umsatz", value: 24_100 },
  { from: "Schulungen", to: "Umsatz", value: 18_600 },
  { from: "Umsatz", to: "Personal", value: 158_300 },
  { from: "Umsatz", to: "Sachkosten", value: 31_900 },
  { from: "Umsatz", to: "Gewinn", value: 42_600 },
  { from: "Personal", to: "Gehälter", value: 104_000 },
  { from: "Personal", to: "Freie Mitarbeit", value: 54_300 },
  { from: "Sachkosten", to: "Software", value: 11_800 },
  { from: "Sachkosten", to: "Büro und Reisen", value: 20_100 },
  { from: "Gewinn", to: "Steuern", value: 12_800 },
  { from: "Gewinn", to: "Rücklage", value: 29_800 },
];

/** Where visitors of a website came from, which pages they read, and how they left. */
const visits: SankeyLink[] = [
  { from: "Suche", to: "Startseite", value: 4_210 },
  { from: "Suche", to: "Leistungen", value: 3_080 },
  { from: "Direkt", to: "Startseite", value: 2_640 },
  { from: "Empfehlung", to: "Leistungen", value: 1_420 },
  { from: "Empfehlung", to: "Referenzen", value: 860 },
  { from: "LinkedIn", to: "Startseite", value: 720 },
  { from: "LinkedIn", to: "Referenzen", value: 310 },
  { from: "Startseite", to: "Leistungen", value: 3_820 },
  { from: "Startseite", to: "Referenzen", value: 1_160 },
  { from: "Startseite", to: "Absprung", value: 2_590 },
  { from: "Leistungen", to: "Anfrage", value: 1_240 },
  { from: "Leistungen", to: "Absprung", value: 7_080 },
  { from: "Referenzen", to: "Anfrage", value: 640 },
  { from: "Referenzen", to: "Absprung", value: 1_690 },
];

/** What each project spends on which service; the services wear their colours. */
const costs: SankeyLink[] = [
  { from: "Hub", to: "Claude", value: 96.4 },
  { from: "Hub", to: "Supabase", value: 22.1 },
  { from: "Hub", to: "CloudFront", value: 8.7 },
  { from: "NeatPass", to: "Claude", value: 51.8 },
  { from: "NeatPass", to: "Supabase", value: 15.8 },
  { from: "NeatPass", to: "Sonstige", value: 9.3 },
  { from: "Website", to: "CloudFront", value: 22.7 },
  { from: "Website", to: "Sonstige", value: 15.3 },
];
const services: SankeyNode[] = [
  { name: "Hub" },
  { name: "NeatPass" },
  { name: "Website" },
  { name: "Claude", color: 3 },
  { name: "Supabase", color: 5 },
  { name: "CloudFront", color: 1 },
  { name: "Sonstige", color: "muted" },
];
const dollar = { style: "currency", currency: "USD" } as const;

/** A year in one picture: revenue by service, what it paid for and what was left. */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "node", hover: '[data-label-lane="Personal"] [data-node]' },
        { name: "flow", hover: `[data-link='["Gewinn","Rücklage"]']` },
        {
          name: "travel",
          hover: '[data-label-lane="Personal"] [data-node]',
          then: { click: `[data-link='["Umsatz","Gewinn"]']`, at: 300 },
        },
      ],
    },
  },
  render: () => (
    <Sankey
      className="w-[50rem] max-w-full"
      label="Umsatz 2026 nach Verwendung"
      links={year}
      format={euro}
      height={340}
    />
  ),
};

/**
 * Nodes with an identity name their colour, and the flows that reach them wear it
 * (`linkColor="target"`); the remainder is the grey.
 */
export const NamedColours: Story = {
  name: "Named colours",
  render: () => (
    <Sankey
      className="w-[44rem] max-w-full"
      label="Kosten im November nach Projekt und Dienst"
      nodes={services}
      links={costs}
      linkColor="target"
      format={dollar}
      height={280}
    />
  ),
};

/** Sources, pages and how a visit ended; the order of a column is chosen so few flows cross. */
export const Journey: Story = {
  render: () => (
    <Sankey
      className="w-[50rem] max-w-full"
      label="Besuche im November"
      links={visits}
      height={360}
    />
  ),
};

/** Each flow takes its colour from both ends and blends from one into the other. */
export const Gradient: Story = {
  render: () => (
    <Sankey
      className="w-[44rem] max-w-full"
      label="Kosten im November nach Projekt und Dienst"
      nodes={[
        { name: "Hub", color: 2 },
        { name: "NeatPass", color: 4 },
        { name: "Website", color: 6 },
        ...services.slice(3),
      ]}
      links={costs}
      linkColor="gradient"
      format={dollar}
      height={280}
    />
  ),
};

/** For the one flow a view is about: the nodes in Indigo, the flows a wash of it. */
export const Accent: Story = {
  render: () => (
    <Sankey
      className="w-[50rem] max-w-full"
      label="Umsatz 2026 nach Verwendung"
      links={year}
      format={euro}
      tone="accent"
      values="share"
      height={340}
    />
  ),
};

/** Where a node with flows on one side stands: `justify` (the default) beside `left`. */
export const Align: Story = {
  parameters: { visual: { viewport: { width: 860, height: 720 } } },
  render: () => (
    <div className="flex w-[50rem] max-w-full flex-col gap-10">
      <Sankey label="Umsatz 2026, ausgerichtet" links={year} format={euro} height={260} />
      <Sankey label="Umsatz 2026, links" links={year} format={euro} height={260} align="left" />
    </div>
  ),
};

/** On an app's page: on a card under its bar, with the figure it explains above it. */
export const InACard: Story = {
  name: "In a card",
  parameters: { visual: { viewport: { width: 860, height: 560 } } },
  render: function Render() {
    const [shown, setShown] = useState<"year" | "before">("year");
    const data = shown === "year" ? year : yearBefore;
    const profit = data.find((link) => link.to === "Rücklage")!.value;
    return (
      <Card className="w-[50rem] max-w-full">
        <CardBar>
          <Heading level={2} size="label">
            Wohin der Umsatz geht
          </Heading>
          <Button
            variant="secondary"
            size="sm"
            resize
            className="ml-auto"
            data-step="year"
            onClick={() => setShown(shown === "year" ? "before" : "year")}
          >
            {shown === "year" ? "2025 zeigen" : "2026 zeigen"}
          </Button>
        </CardBar>
        <div className="flex flex-col gap-6 px-5 pt-4 pb-5">
          <Stat>
            <StatLabel>Rücklage {shown === "year" ? "2026" : "2025"}</StatLabel>
            <StatValue>
              <RollingNumber value={profit} format={euro} />
            </StatValue>
          </Stat>
          <Sankey label="Umsatz nach Verwendung" links={data} format={euro} height={300} />
        </div>
      </Card>
    );
  },
};

/** New figures: the nodes and flows re-form to them. */
export const Change: Story = {
  parameters: {
    visual: {
      viewport: { width: 860, height: 500 },
      motion: [{ name: "year", click: '[data-step="year"]', clock: 640, frames: 9 }],
    },
  },
  render: function Render() {
    const [shown, setShown] = useState<"year" | "before">("year");
    return (
      <div className="flex w-[50rem] max-w-full flex-col gap-5">
        <Sankey
          label="Umsatz nach Verwendung"
          links={shown === "year" ? year : yearBefore}
          format={euro}
          height={340}
        />
        <Button
          variant="secondary"
          size="sm"
          resize
          className="self-start"
          data-step="year"
          onClick={() => setShown(shown === "year" ? "before" : "year")}
        >
          {shown === "year" ? "2025 zeigen" : "2026 zeigen"}
        </Button>
      </div>
    );
  },
};

/** The year with licences instead of trainings, and the reserve split into two. */
const yearWithLicences: SankeyLink[] = [
  ...year.filter((link) => link.from !== "Schulungen" && link.from !== "Gewinn"),
  { from: "Lizenzen", to: "Umsatz", value: 33_900 },
  { from: "Gewinn", to: "Steuern", value: 24_500 },
  { from: "Gewinn", to: "Rücklage", value: 78_700 },
  { from: "Rücklage", to: "Investitionen", value: 40_000 },
  { from: "Rücklage", to: "Puffer", value: 38_700 },
].map((link) =>
  link.from === "Umsatz" && link.to === "Gewinn" ? { ...link, value: 103_200 } : link,
);

/**
 * What joins grows out of where it stands, what leaves shrinks into its nodes: a source goes,
 * another comes, and a new column pushes the others aside.
 */
export const Join: Story = {
  parameters: {
    visual: {
      viewport: { width: 860, height: 500 },
      motion: [{ name: "licences", click: '[data-step="licences"]', clock: 640, frames: 9 }],
    },
  },
  render: function Render() {
    const [licences, setLicences] = useState(false);
    return (
      <div className="flex w-[50rem] max-w-full flex-col gap-5">
        <Sankey
          label="Umsatz nach Verwendung"
          links={licences ? yearWithLicences : year}
          format={euro}
          height={340}
        />
        <Button
          variant="secondary"
          size="sm"
          resize
          className="self-start"
          data-step="licences"
          onClick={() => setLicences(!licences)}
        >
          {licences ? "Ohne Lizenzen" : "Mit Lizenzen"}
        </Button>
      </div>
    );
  },
};

/** A node pinned from the start: it stays lit with its readout until it is let go. */
export const Pinned: Story = {
  render: () => (
    <Sankey
      className="w-[50rem] max-w-full"
      label="Umsatz 2026 nach Verwendung"
      links={year}
      format={euro}
      height={340}
      defaultActive={{ kind: "node", key: "Personal" }}
    />
  ),
};

/** On a phone it keeps its columns apart and scrolls sideways, from the sources. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 520 }, motion: [] } },
  render: () => (
    <Sankey label="Umsatz 2026 nach Verwendung" links={year} format={euro} height={340} />
  ),
};

/** Without flows the plot says so. */
export const Empty: Story = {
  render: () => (
    <Sankey
      className="w-[50rem] max-w-full"
      label="Umsatz nach Verwendung"
      links={[]}
      height={240}
    />
  ),
};

/**
 * As a test: pointing at a node lights its flows and quiets the rest, pointing at a flow lights
 * its two ends, leaving brings everything back; a click pins and a second click lets go.
 */
/** What the chart reports when something is pinned or let go. */
const pinnedChanged = fn<(active: SankeyActive | null) => void>();

export const Pointing: Story = {
  render: () => (
    <Sankey
      className="w-[50rem] max-w-full"
      label="Umsatz 2026 nach Verwendung"
      links={year}
      format={euro}
      height={340}
      onActiveChange={pinnedChanged}
    />
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const plot = canvasElement.querySelector<HTMLElement>('[data-slot="sankey-plot"]')!;
    const ribbons = () => [...plot.querySelectorAll<SVGPathElement>('[data-slot="sankey-ribbon"]')];
    const state = (value: string) => ribbons().filter((path) => path.dataset.state === value);
    const node = (key: string) =>
      plot.querySelector<HTMLElement>(`[data-node-lane="${key}"] [data-node]`)!;

    await step("Pointing at a node lights its seven flows", async () => {
      await userEvent.hover(node("Umsatz"));
      await waitFor(() => expect(state("lit")).toHaveLength(7));
      await expect(state("quiet")).toHaveLength(ribbons().length - 7);
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-slot="chart-readout"]')).toHaveTextContent(
          "Umsatz",
        ),
      );
    });

    await step("Pointing at a flow lights it alone", async () => {
      const flow = ribbons().find(
        (path) => path.dataset.link === JSON.stringify(["Gewinn", "Steuern"]),
      )!;
      await userEvent.hover(flow);
      await waitFor(() => expect(state("lit")).toHaveLength(1));
    });

    await step("Leaving brings every flow back", async () => {
      await userEvent.unhover(plot);
      await waitFor(() => expect(state("quiet")).toHaveLength(0));
    });

    await step("A click pins a node, a second one lets it go", async () => {
      await userEvent.click(node("Personal"));
      await expect(pinnedChanged).toHaveBeenLastCalledWith({ kind: "node", key: "Personal" });
      await userEvent.unhover(plot);
      await waitFor(() => expect(state("lit")).toHaveLength(3));
      await userEvent.click(node("Personal"));
      await expect(pinnedChanged).toHaveBeenLastCalledWith(null);
    });
  },
};

/**
 * As a test: the arrows follow the flow from node to flow to node, each step is said, Enter
 * pins and Escape lets go.
 */
export const Keyboard: Story = {
  render: () => (
    <Sankey
      className="w-[50rem] max-w-full"
      label="Umsatz 2026 nach Verwendung"
      links={year}
      format={euro}
      height={340}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Umsatz 2026 nach Verwendung/ });
    const said = () => canvasElement.querySelector('[aria-live="polite"]')!;

    await step("The first arrow goes to the first node", async () => {
      await userEvent.tab();
      await expect(plot).toHaveFocus();
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Umsetzung, 182\.400/));
    });

    await step("Right follows the largest flow, and on to the node it reaches", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Umsetzung → Umsatz/));
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Umsatz, 288\.000/));
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Umsatz → Personal/));
    });

    await step("Down walks to the next flow of the same node", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Umsatz → (Sachkosten|Gewinn)/));
    });

    await step("Enter pins, Escape lets go", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(said()).toHaveTextContent(/Festgehalten$/));
      await userEvent.keyboard("{Escape}");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(said()).toHaveTextContent("Losgelassen"));
    });
  },
};

/**
 * As a test: in a place narrower than its columns the chart scrolls, and the readout of a
 * pinned node stays inside the chart, also where the node stands at its edge or is scrolled
 * out of sight. (Outside it, it would make a phone's page scroll sideways.)
 */
export const PinnedNarrow: Story = {
  render: () => (
    <Sankey
      className="w-80"
      label="Umsatz 2026 nach Verwendung"
      links={year}
      format={euro}
      height={340}
      defaultActive={{ kind: "node", key: "Personal" }}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const chart = canvasElement.querySelector<HTMLElement>('[data-slot="sankey"]');
    const plot = canvasElement.querySelector<HTMLElement>('[data-slot="sankey-plot"]');
    if (!chart || !plot) throw new Error("The chart is not drawn");
    // The box that scrolls the plot sideways: the first one around it that is too narrow.
    let around = plot.parentElement;
    while (around && around.scrollWidth <= around.clientWidth) around = around.parentElement;
    if (!around) throw new Error("The plot does not scroll");
    const scroller = around;
    const inside = async () => {
      const readout = canvasElement.querySelector('[data-slot="chart-readout"]');
      if (!readout) throw new Error("No readout is shown");
      const box = chart.getBoundingClientRect();
      const sheet = readout.getBoundingClientRect();
      await expect(sheet.width).toBeGreaterThan(0);
      await expect(sheet.left).toBeGreaterThanOrEqual(box.left - 0.5);
      await expect(sheet.right).toBeLessThanOrEqual(box.right + 0.5);
    };

    await step("from the sources the node stands past the edge: the readout stops there", () =>
      waitFor(inside),
    );

    await step("scrolled to the end, the readout stops at the other edge", async () => {
      scroller.scrollLeft = scroller.scrollWidth;
      // It travels there on a spring; where it rests is what counts.
      await new Promise((done) => setTimeout(done, 700));
      await waitFor(inside);
    });
  },
};
