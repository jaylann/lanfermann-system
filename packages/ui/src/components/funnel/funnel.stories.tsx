import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { StatChange } from "@/components/stat/stat";

import { Funnel, type FunnelStep } from "./funnel";
import { type FunnelDoor, FunnelDoors, type FunnelDoorsProps } from "./funnel-doors";

const meta = {
  title: "Components/Funnel",
  component: Funnel,
  parameters: { layout: "padded", visual: { viewport: { width: 560, height: 320 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const quotes: FunnelStep[] = [
  { name: "Angebot erstellt", value: 124 },
  { name: "Angebot gesendet", value: 108 },
  { name: "Angebot angesehen", value: 71 },
  { name: "Angebot angenommen", value: 38 },
];

/** Quotes on their way: each step's share of the one before, the loss as the gap. */
export const Default: Story = {
  render: () => (
    <Funnel className="w-[30rem] max-w-full" aria-label="Angebote im November" data={quotes} />
  ),
};

/** Measured against the first step: how many of all quotes get this far. */
export const FromTheFirst: Story = {
  name: "From the first",
  render: () => (
    <Funnel
      className="w-[30rem] max-w-full"
      aria-label="Angebote im November"
      data={quotes}
      rate="first"
      tone="accent"
    />
  ),
};

const months: FunnelStep[][] = [
  quotes,
  [
    { name: "Angebot erstellt", value: 131 },
    { name: "Angebot gesendet", value: 122 },
    { name: "Angebot angesehen", value: 98 },
    { name: "Angebot angenommen", value: 61 },
  ],
];

/** On a card; another month moves the bars to their new lengths. */
export const InACard: Story = {
  name: "In a card",
  parameters: {
    visual: {
      viewport: { width: 560, height: 400 },
      motion: [{ name: "month", click: '[data-step="month"]' }],
    },
  },
  render: function Render() {
    const [month, setMonth] = useState(0);
    return (
      <Card className="w-[30rem] max-w-full">
        <CardBar>
          <Heading level={2} size="label">
            Vom Angebot zum Auftrag
          </Heading>
          <Button
            variant="secondary"
            size="sm"
            resize
            data-step="month"
            onClick={() => setMonth(1 - month)}
          >
            {month === 0 ? "Dezember zeigen" : "November zeigen"}
          </Button>
        </CardBar>
        <div className="px-5 py-4">
          <Funnel aria-label="Vom Angebot zum Auftrag" data={months[month]!} />
        </div>
      </Card>
    );
  },
};

const sentAll: FunnelStep[] = [
  { name: "Angebot erstellt", value: 42 },
  { name: "Angebot gesendet", value: 42 },
  { name: "Angebot angesehen", value: 35 },
  { name: "Angebot angenommen", value: 19 },
];

/**
 * A step that kept everyone: every quote written was sent. „100 %“ widens the column of rates
 * for all steps, so it still ends where the bars end, inside the card.
 */
export const KeptEveryone: Story = {
  name: "Kept everyone",
  parameters: { visual: { viewport: { width: 560, height: 400 } } },
  render: () => (
    <Card className="w-[30rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Vom Angebot zum Auftrag
        </Heading>
      </CardBar>
      <div className="px-5 py-4">
        <Funnel aria-label="Vom Angebot zum Auftrag" data={sentAll} />
      </div>
    </Card>
  ),
};

/** On a phone, the counts keep their room and the names give way. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 320 }, motion: [] } },
  render: () => <Funnel className="w-full" aria-label="Angebote im November" data={quotes} />,
};

/** A change against the period before, as the hub writes it: up is good news in a funnel. */
function change(percent: number): ReactNode {
  const trend = percent > 0 ? "up" : percent < 0 ? "down" : "flat";
  const sign = percent > 0 ? "+" : percent < 0 ? "\u2212" : "±";
  return (
    <StatChange
      render={<span />}
      trend={trend}
      tone={percent > 0 ? "positive" : percent < 0 ? "negative" : "neutral"}
    >
      {`${sign}${Math.abs(percent)}\u202f%`}
    </StatChange>
  );
}

const site: FunnelStep[] = [
  { key: "impressions", name: "Impressionen in der Suche", value: 48_200 },
  { key: "clicks", name: "Klicks aus der Suche", value: 1_870 },
  { key: "visits", name: "Besuche", value: 2_640, rate: false },
  { key: "store-clicks", name: "Klicks zum App Store", value: 690 },
];

/**
 * Visits come from every referrer, not only from the clicks before them: no rate into them (a
 * dash), and their bar starts afresh, the base of the steps after it.
 */
export const WithoutARate: Story = {
  name: "Without a rate",
  render: () => (
    <Funnel className="w-[30rem] max-w-full" aria-label="Website im November" data={site} />
  ),
};

/**
 * The step that now loses more than it used to: its rate in the warning colour, the share it
 * lost tinted, and under its bar the words, an icon and a note.
 */
export const Marked: Story = {
  parameters: { visual: { viewport: { width: 560, height: 340 } } },
  render: () => (
    <Funnel
      className="w-[30rem] max-w-full"
      aria-label="Angebote im November"
      data={quotes}
      mark={{ step: "Angebot angesehen", note: "21\u202f% unter dem Üblichen" }}
    />
  ),
};

const linked: FunnelStep[] = [
  { name: "Angebot erstellt", value: 124, href: "#erstellt" },
  { name: "Angebot gesendet", value: 108, href: "#gesendet" },
  { name: "Angebot angesehen", value: 71, href: "#angesehen" },
  { name: "Angebot angenommen", value: 38, href: "#angenommen" },
];

/** Each step leads to the page that shows it: its name is the link, in the style of a row's. */
export const Links: Story = {
  parameters: { visual: { target: '[data-slot="funnel-step-name"] a' } },
  render: () => (
    <Funnel className="w-[30rem] max-w-full" aria-label="Angebote im November" data={linked} />
  ),
};

/** The keyboard walks the steps' links in their order. */
export const Keyboard: Story = {
  render: () => (
    <Funnel className="w-[30rem] max-w-full" aria-label="Angebote im November" data={linked} />
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("list", { name: "Angebote im November" })).toBeVisible();
    for (const step of linked) {
      await userEvent.tab();
      const link = canvas.getByRole("link", { name: step.name });
      await expect(link).toHaveFocus();
      await expect(link).toHaveAttribute("href", step.href);
    }
  },
};

const store: FunnelStep[] = [
  {
    key: "impressions",
    name: "Impressionen im App Store",
    value: 61_400,
    detail: "je 0,01\u202f€",
    change: change(6),
  },
  {
    key: "page",
    name: "Aufrufe der Produktseite",
    value: 4_980,
    detail: "je 0,07\u202f€",
    change: change(-2),
  },
  {
    key: "downloads",
    name: "Downloads",
    value: 1_310,
    detail: "je 0,28\u202f€",
    change: change(-18),
  },
];

/**
 * Beside each count, what one of the step is worth and how it changed against the period before,
 * quietly, each in a column of its own.
 */
export const Details: Story = {
  parameters: { visual: { viewport: { width: 760, height: 300 } } },
  render: () => (
    <Funnel className="w-[44rem] max-w-full" aria-label="App Store im November" data={store} />
  ),
};

/** Narrower than 32rem (a phone, a narrow card), the details fold under the name. */
export const DetailsFolded: Story = {
  name: "Details, folded",
  parameters: { visual: { viewport: { width: 390, height: 360 }, motion: [] } },
  render: () => <Funnel className="w-full" aria-label="App Store im November" data={store} />,
};

// NeatPass over 28 days: its website and the App Store's own search are two doors that join at
// the downloads. Each door's steps are worth „bis zu“ where the hub cannot tell the web's
// downloads from others.
const web: FunnelStep[] = [
  {
    key: "impressions",
    name: "Impressionen in der Suche",
    value: 48_200,
    href: "#reichweite-impressionen",
    detail: "bis zu 0,002\u202f€ je",
    change: change(12),
  },
  {
    key: "clicks",
    name: "Klicks aus der Suche",
    value: 1_870,
    href: "#reichweite-klicks",
    detail: "bis zu 0,06\u202f€ je",
    change: change(4),
  },
  {
    key: "visits",
    name: "Besuche",
    value: 2_640,
    rate: false,
    href: "#reichweite-besuche",
    detail: "bis zu 0,04\u202f€ je",
    change: change(-3),
  },
  {
    key: "store-clicks",
    name: "Klicks zum App Store",
    value: 690,
    href: "#reichweite-store",
    detail: "bis zu 0,17\u202f€ je",
    change: change(8),
  },
  {
    key: "page",
    name: "Aufrufe der Produktseite",
    value: 1_460,
    rate: false,
    href: "#aufnahme-produktseite",
    detail: "bis zu 0,08\u202f€ je",
  },
  {
    key: "downloads",
    name: "Downloads",
    value: 410,
    href: "#aufnahme-downloads",
    detail: "bis zu 0,28\u202f€ je",
    change: change(15),
  },
];

const shop: FunnelStep[] = store.map((step) => ({ ...step, href: `#store-${step.key}` }));

const joined: FunnelStep[] = [
  {
    key: "downloads",
    name: "Downloads",
    value: 1_720,
    href: "#aufnahme-alle-downloads",
    detail: "je 0,28\u202f€",
    change: change(-9),
  },
  {
    key: "activations",
    name: "Aktivierungen",
    value: 1_180,
    href: "#aufnahme-aktivierungen",
    detail: "je 0,40\u202f€",
    change: change(-7),
  },
  {
    key: "purchases",
    name: "Käufe",
    value: 112,
    href: "#aufnahme-kaeufe",
    detail: "je 4,24\u202f€",
    change: change(3),
  },
];

const neatPass: readonly FunnelDoor[] = [
  { name: "Website", data: web },
  { name: "App Store", data: shop },
];

/** The 28 days before, step by step: what the period switch shows, so the bars move. */
const before = (steps: readonly FunnelStep[], values: readonly number[]): FunnelStep[] =>
  steps.map((step, index) => ({ ...step, value: values[index] ?? step.value }));

const neatPassBefore: readonly FunnelDoor[] = [
  { name: "Website", data: before(web, [43_000, 1_800, 2_720, 640, 1_380, 360]) },
  { name: "App Store", data: before(shop, [58_000, 5_080, 1_600]) },
];

const joinedBefore = before(joined, [1_960, 1_270, 109]);

const doorsMark = {
  door: "App Store",
  step: "downloads",
  note: "21\u202f% unter dem Üblichen",
} as const;

// The period before was weak at the same step, less so: the mark stays, so nothing below it
// moves when the period changes.
const doorsMarkBefore = { ...doorsMark, note: "9\u202f% unter dem Üblichen" } as const;

/** NeatPass's funnel on its project overview: a card with the period to switch. */
function NeatPassCard({
  layout,
  className,
}: {
  layout: FunnelDoorsProps["layout"];
  className?: string;
}) {
  const [period, setPeriod] = useState(0);
  const current = period === 0;
  return (
    <Card className={className}>
      <CardBar>
        <Heading level={2} size="label">
          Trichter
        </Heading>
        <Button
          variant="secondary"
          size="sm"
          resize
          data-step="period"
          onClick={() => setPeriod(1 - period)}
        >
          {current ? "28 Tage davor zeigen" : "Letzte 28 Tage zeigen"}
        </Button>
      </CardBar>
      <div className="px-5 py-5">
        <FunnelDoors
          aria-label="Trichter von NeatPass"
          layout={layout}
          doors={current ? neatPass : neatPassBefore}
          data={current ? joined : joinedBefore}
          mark={current ? doorsMark : doorsMarkBefore}
        />
      </div>
    </Card>
  );
}

const neatPassMotion = [{ name: "period", click: '[data-step="period"]' }];

/**
 * NeatPass's two doors, its website and the App Store's own search, join at the downloads. Each
 * door keeps its own rates; the downloads behind them count both, their bar cut into the two
 * parts. `split` is the layout by default; `columns` is the other (`layout`): switch it here,
 * or see both below.
 */
export const NeatPass: StoryObj<{ layout: "split" | "columns" }> = {
  name: "NeatPass",
  argTypes: {
    layout: {
      name: "Layout",
      options: ["split", "columns"],
      control: {
        type: "inline-radio",
        labels: { split: "Geteilter Kopf", columns: "Nebeneinander" },
      },
    },
  },
  args: { layout: "split" },
  parameters: {
    visual: { viewport: { width: 1290, height: 960 }, motion: neatPassMotion },
  },
  render: ({ layout }) => <NeatPassCard layout={layout} className="w-[60rem] max-w-full" />,
};

/** One funnel whose head splits: every count and rate in one column, a rail per door. */
export const NeatPassSplit: Story = {
  name: "NeatPass, split",
  parameters: {
    visual: { viewport: { width: 1290, height: 960 }, motion: neatPassMotion },
  },
  render: () => <NeatPassCard layout="split" className="w-[60rem] max-w-full" />,
};

/** Each door a funnel of its own side by side, the flow they join under both. */
export const NeatPassColumns: Story = {
  name: "NeatPass, columns",
  parameters: {
    visual: { viewport: { width: 1290, height: 860 }, motion: neatPassMotion },
  },
  render: () => <NeatPassCard layout="columns" className="w-[60rem] max-w-full" />,
};

/** Both layouts in a narrow card, side by side, as on an overview of several blocks. */
export const NeatPassNarrow: Story = {
  name: "NeatPass, narrow",
  parameters: { visual: { viewport: { width: 1000, height: 1280 }, motion: [] } },
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      <NeatPassCard layout="split" className="w-[26rem] max-w-full" />
      <NeatPassCard layout="columns" className="w-[26rem] max-w-full" />
    </div>
  ),
};

/** On a phone, split: the details fold under the names. */
export const NeatPassPhoneSplit: Story = {
  name: "NeatPass, phone, split",
  parameters: { visual: { viewport: { width: 390, height: 1180 }, motion: [] } },
  render: () => <NeatPassCard layout="split" className="w-full" />,
};

/** On a phone, columns: the doors stand one under the other. */
export const NeatPassPhoneColumns: Story = {
  name: "NeatPass, phone, columns",
  parameters: { visual: { viewport: { width: 390, height: 1180 }, motion: [] } },
  render: () => <NeatPassCard layout="columns" className="w-full" />,
};

/**
 * What assistive tech reads: a group of the doors and the flow they join, each a list named by
 * its door, and the steps' links in their order.
 */
export const DoorsKeyboard: Story = {
  name: "Doors, keyboard",
  render: () => (
    <FunnelDoors
      className="w-[44rem] max-w-full"
      aria-label="Trichter von NeatPass"
      doors={neatPass}
      data={joined}
      mark={doorsMark}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("group", { name: "Trichter von NeatPass" })).toBeVisible();
    await expect(canvas.getByRole("list", { name: "Eingang: Website" })).toBeVisible();
    await expect(canvas.getByRole("list", { name: "Eingang: App Store" })).toBeVisible();
    await expect(canvas.getByRole("list", { name: "Gemeinsam" })).toBeVisible();
    for (const step of [...web, ...shop, ...joined]) {
      await userEvent.tab();
      const link = canvas
        .getAllByRole("link", { name: step.name })
        .find((each) => each.getAttribute("href") === step.href);
      await expect(link).toHaveFocus();
    }
  },
};
