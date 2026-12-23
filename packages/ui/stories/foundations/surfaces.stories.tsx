import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { expect, screen, waitFor, within } from "storybook/test";

import { BarChart } from "@/components/bar-chart/bar-chart";
import { Button } from "@/components/button/button";
import { Card, CardContent, CardFooter } from "@/components/card/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/dialog/dialog";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/drawer/drawer";
import { Dumbbell } from "@/components/dumbbell/dumbbell";
import { Ground } from "@/components/ground/ground";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/popover/popover";
import { Sankey } from "@/components/sankey/sankey";
import { Sparkline } from "@/components/sparkline/sparkline";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";
import { WorldMap } from "@/components/world-map/world-map";
import { paintedUnder } from "@/internal/painted-under";

// What a part stands on (`--surface-below`, `styles/surfaces.css`): the charts that part their marks
// with that colour, on every surface they may be put on. All figures are made up.

const meta = {
  title: "Foundations/Surfaces",
  parameters: { layout: "padded", visual: { viewport: { width: 1000, height: 1000 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

const days = [310, 420, 390, 520, null, 610, null, 480, 560, 640, 590, 720].map((umsatz, at) => ({
  tag: `2026-11-${String(at + 2).padStart(2, "0")}`,
  umsatz,
}));
const quarters = [
  { quartal: "Q1", umsetzung: 24_000, beratung: 9_000, wartung: 5_000 },
  { quartal: "Q2", umsetzung: 28_000, beratung: 12_000, wartung: 6_000 },
  { quartal: "Q3", umsetzung: 21_000, beratung: 14_000, wartung: 7_000 },
];

/**
 * The six charts that need to know it: a ring round a dot and its open middle, the gap in a stack,
 * the line between two countries, the halo of a label over the flows.
 */
const charts = (on: string) => (
  <div
    data-on={on}
    className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] items-start gap-6"
  >
    <TimeSeriesChart
      label={`Umsatz pro Tag, ${on}`}
      height={130}
      data={days}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      markers={[
        { at: "2026-11-03", label: "Preise angepasst", tone: 2 },
        { at: "2026-11-10", label: "Rundbrief verschickt", quiet: true },
      ]}
    />
    <BarChart
      label={`Umsatz nach Leistung, ${on}`}
      height={130}
      layout="stacked"
      data={quarters}
      x="quartal"
      series={[
        { key: "umsetzung", label: "Umsetzung" },
        { key: "beratung", label: "Beratung" },
        { key: "wartung", label: "Wartung" },
      ]}
      format={euro}
    />
    <Dumbbell
      label={`Stundensätze, ${on}`}
      labels={["2025", "2026"]}
      data={[
        { name: "Beratung", from: 95, to: 105 },
        { name: "Umsetzung", from: 85, to: 92 },
      ]}
      format={euro}
    />
    <Sparkline
      label={`Besuche, steigend, ${on}`}
      height={48}
      data={[210, 260, 240, 310, 290, 350, 420]}
    />
    <Sankey
      label={`Umsatz und Kosten, ${on}`}
      height={130}
      links={[
        { from: "Beratung", to: "Umsatz", value: 35_000 },
        { from: "Umsetzung", to: "Umsatz", value: 73_000 },
        { from: "Umsatz", to: "Personal", value: 62_000 },
        { from: "Umsatz", to: "Gewinn", value: 46_000 },
      ]}
      values="none"
    />
    <WorldMap
      label={`Besucher nach Land, ${on}`}
      unit={{ one: "Besucher", other: "Besucher" }}
      data={[
        { code: "DE", value: 1_840 },
        { code: "AT", value: 420 },
        { code: "CH", value: 380 },
        { code: "FR", value: 210 },
        { code: "PL", value: 120 },
      ]}
    />
  </div>
);

const Place = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-2">
    <p className="text-sm font-medium text-fg">{name}</p>
    {children}
  </div>
);

/** On the page and in a card, where the ring, the gap and the halo cannot be told from what is there. */
export const PageAndCard: Story = {
  name: "Page and card",
  render: () => (
    <div className="flex flex-col gap-8">
      <Place name="Seite">{charts("Seite")}</Place>
      <Place name="Karte">
        <Card>
          <CardContent>{charts("Karte")}</CardContent>
        </Card>
      </Place>
    </div>
  ),
};

/** Set into the page, and at the foot of a card: neither the page's colour nor the card's. */
export const WellAndFooter: Story = {
  name: "Well and a card's footer",
  parameters: { visual: { viewport: { width: 1000, height: 1120 } } },
  render: () => (
    <div className="flex flex-col gap-8">
      <Place name="Mulde">
        <div className="rounded-xl bg-well p-5">{charts("Mulde")}</div>
      </Place>
      <Place name="Fuß einer Karte">
        <Card>
          <CardContent>Umsatz und Besuche im November</CardContent>
          <CardFooter>
            <div className="w-full">{charts("Fuß einer Karte")}</div>
          </CardFooter>
        </Card>
      </Place>
    </div>
  ),
};

const InADrawer = (props: { defaultOpen?: boolean; modal?: boolean }) => (
  <Drawer {...props}>
    <DrawerTrigger render={<Button />}>Schublade</DrawerTrigger>
    <DrawerContent>
      <DrawerTitle>Zahlen in der Schublade.</DrawerTitle>
      <DrawerBody>{charts("Schublade")}</DrawerBody>
    </DrawerContent>
  </Drawer>
);
const InADialog = (props: { defaultOpen?: boolean; modal?: boolean }) => (
  <Dialog {...props}>
    <DialogTrigger render={<Button />}>Dialog</DialogTrigger>
    <DialogContent className="max-w-[44rem]">
      <DialogTitle>Zahlen im Dialog.</DialogTitle>
      <DialogBody>{charts("Dialog")}</DialogBody>
    </DialogContent>
  </Dialog>
);

/** On the sheet of a drawer, where the detail of a row opens. */
export const DrawerSheet: Story = {
  name: "Drawer",
  parameters: { visual: { viewport: { width: 760, height: 1440 } } },
  render: () => <InADrawer defaultOpen modal={false} />,
};

/** On the sheet of a dialog. */
export const DialogSheet: Story = {
  name: "Dialog",
  parameters: { visual: { viewport: { width: 860, height: 820 } } },
  render: () => <InADialog defaultOpen modal={false} />,
};

/** The colour of the one shadow with these lengths: a ring of 2px, or the gap in a stack. */
function shadow(element: Element, lengths: string): string {
  const layers = getComputedStyle(element).boxShadow.split(/,(?![^(]*\))/);
  return (
    layers
      .find((layer) => layer.trim().endsWith(lengths))
      ?.replace(lengths, "")
      .trim() ?? ""
  );
}

/** What each chart parts its marks with, as it is drawn. */
const parts: [name: string, selector: string, colour: (element: Element) => string][] = [
  ["dumbbell", '[data-slot="dumbbell"] .ring-2', (dot) => shadow(dot, "0px 0px 0px 2px")],
  ["sparkline", '[data-slot="sparkline"] .ring-2', (dot) => shadow(dot, "0px 0px 0px 2px")],
  [
    "time chart",
    '[data-slot="time-series-chart"] .ring-2',
    (dot) => shadow(dot, "0px 0px 0px 2px"),
  ],
  [
    "dot under a mark",
    '[data-slot="time-series-chart"] [data-marked] > :last-child',
    (middle) => getComputedStyle(middle).backgroundColor,
  ],
  ["bar chart", '[data-slot="bar-chart"] *', (bar) => shadow(bar, "0px -2px 0px 0px")],
  [
    "world map",
    '[data-slot="world-map-countries"] path',
    (country) => getComputedStyle(country).stroke,
  ],
  [
    "sankey",
    '[data-slot="sankey-label"][data-middle]',
    (label) => getComputedStyle(label).webkitTextStrokeColor,
  ],
];

/** Every chart of a place against the surface it lies on; how many places there were. */
async function compare(within: ParentNode, key: (keys: string) => Promise<void>): Promise<number> {
  const places = [...within.querySelectorAll<HTMLElement>("[data-on]")];
  for (const place of places) {
    const under = paintedUnder(place);
    // The pointer's dot has a ring of its own: the time chart shows it while it is read.
    const plot = place.querySelector<HTMLElement>('[data-slot="time-series-chart-plot"]')!;
    plot.focus();
    await key("{ArrowLeft}");
    await waitFor(() =>
      expect(place.querySelector('[data-slot="time-series-chart-dot"]')).toBeInTheDocument(),
    );
    for (const [name, selector, colour] of parts) {
      const drawn = [...place.querySelectorAll(selector)].map(colour).filter(Boolean);
      const where = `${name}, ${place.dataset.on}`;
      await expect(`${where}: ${[...new Set(drawn)].join(" and ")}`).toBe(`${where}: ${under}`);
    }
  }
  return places.length;
}

/**
 * The ring, the gap, the line and the halo have the colour of the surface under them: the page, a
 * card and its footer, a well, a ground of its own, and the sheets that open over the page.
 */
export const EverySurface: Story = {
  name: "Every surface",
  render: () => (
    <div className="flex flex-col gap-6">
      <div className="flex gap-3">
        <InADrawer />
        <InADialog />
        <Popover>
          <PopoverTrigger render={<Button />}>Fenster</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>Zahlen im Fenster.</PopoverTitle>
            {charts("Fenster")}
          </PopoverContent>
        </Popover>
      </div>
      {charts("Seite")}
      <Card>
        <CardContent>{charts("Karte")}</CardContent>
        <CardFooter>
          <div className="w-full">{charts("Fuß der Karte")}</div>
        </CardFooter>
      </Card>
      <div className="flex flex-col gap-4 rounded-xl bg-well p-4">
        {charts("Mulde")}
        <Card>
          <CardContent>{charts("Karte in der Mulde")}</CardContent>
        </Card>
      </div>
      <Ground ground="ink" className="rounded-xl p-4">
        {charts("Ink")}
      </Ground>
      {/* The class that aliases Ink, on a box an app paints with its own CSS. */}
      <div className="dark rounded-xl p-4" style={{ background: "var(--lf-ground)" }}>
        {charts("Klasse dark")}
      </div>
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(await compare(canvasElement, userEvent.keyboard)).toBe(7);
    for (const [name, title] of [
      ["Schublade", "Zahlen in der Schublade."],
      ["Dialog", "Zahlen im Dialog."],
      ["Fenster", "Zahlen im Fenster."],
    ] as const) {
      await userEvent.click(canvas.getByRole("button", { name }));
      const sheet = await screen.findByRole("dialog", { name: title });
      await within(sheet).findByText(title);
      await expect(await compare(sheet, userEvent.keyboard)).toBe(1);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(sheet).not.toBeInTheDocument());
    }
  },
};
