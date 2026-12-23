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

/** On a phone, the counts keep their room and a long name wraps. */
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
 * dash) and no bar, as nothing is measured there. They are the base of the steps after them,
 * whose bars start afresh.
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

/** A rate's change against the period before, in points, as a `DatabaseView` writes one. */
function points(amount: number): ReactNode {
  const written = Math.abs(amount).toLocaleString("de-DE");
  return (
    <StatChange
      render={<span />}
      trend={amount > 0 ? "up" : amount < 0 ? "down" : "flat"}
      tone={amount > 0 ? "positive" : amount < 0 ? "negative" : "neutral"}
    >
      {`${amount > 0 ? "+" : "\u2212"}${written}\u00a0Pkt.`}
    </StatChange>
  );
}

// A packing-list app over 28 days, all of it made up: two doors that join at the downloads, a
// newsletter that does not, steps without a rate for both reasons, a rate counted over fewer
// days than the two counts, and what a reader has to know under the steps.
const packWeb: FunnelStep[] = [
  {
    key: "impressions",
    name: "Impressionen in der Suche",
    value: 21_400,
    detail: "bis zu 0,004\u202f€ je",
    change: change(12),
  },
  {
    key: "clicks",
    name: "Klicks aus der Suche",
    value: 830,
    detail: "bis zu 0,11\u202f€ je",
    change: change(4),
    rateChange: points(-0.3),
  },
  {
    key: "visits",
    name: "Besuche",
    value: 2_310,
    rate: false,
    detail: "bis zu 0,04\u202f€ je",
    change: change(-3),
    remark: "Auch über Links und direkte Aufrufe",
  },
  {
    key: "store-clicks",
    name: "Klicks zum App Store",
    value: 274,
    detail: "bis zu 0,32\u202f€ je",
    change: change(8),
    rateChange: points(1.2),
  },
  {
    key: "page",
    name: "Aufrufe der Produktseite nach einem Klick auf der Website",
    value: 57,
    rate: null,
    remark: "Gezählt an elf von 28\u202fTagen",
  },
  {
    key: "downloads",
    name: "Downloads",
    value: 158,
    rate: 0.31,
    detail: "bis zu 0,55\u202f€ je",
    change: change(15),
    rateChange: points(3),
    remark: "Anteil nur aus den elf Tagen mit beiden Zahlen",
  },
];

const packStore: FunnelStep[] = [
  {
    key: "impressions",
    name: "Impressionen im App Store",
    value: 18_900,
    detail: "je 0,01\u202f€",
    change: change(6),
  },
  {
    key: "page",
    name: "Aufrufe der Produktseite",
    value: 2_140,
    detail: "je 0,06\u202f€",
    change: change(-2),
    rateChange: points(-0.9),
    remark: "Aufrufe zählen nur auf Plattformen, die sie melden",
  },
  {
    key: "downloads",
    name: "Downloads",
    value: 311,
    detail: "je 0,41\u202f€",
    change: change(-18),
    rateChange: points(-4),
    remark: "Ohne erneute Downloads",
  },
];

const packMail: FunnelStep[] = [
  { key: "sent", name: "Newsletter geöffnet", value: 1_120, change: change(2) },
  {
    key: "clicks",
    name: "Klicks auf die Reisetipps",
    value: 96,
    change: change(-5),
    rateChange: points(-0.6),
  },
];

const packJoined: FunnelStep[] = [
  {
    key: "downloads",
    name: "Downloads",
    value: 640,
    detail: "je 0,41\u202f€",
    change: change(-9),
  },
  {
    key: "activations",
    name: "Aktivierungen",
    value: 402,
    detail: "je 0,65\u202f€",
    change: change(-7),
    rateChange: points(2),
  },
  {
    key: "purchases",
    name: "Käufe",
    value: 37,
    detail: "je 7,08\u202f€",
    change: change(3),
    rateChange: points(0.8),
    remark: "Davon 14\u00a0Verlängerungen",
  },
];

const packDoors: readonly FunnelDoor[] = [
  { name: "Website", data: packWeb },
  { name: "App Store", data: packStore },
  { name: "Newsletter", data: packMail, joins: false },
];

const packMark = {
  door: "App Store",
  step: "downloads",
  note: "21\u202f% unter dem Üblichen",
} as const;

/** The packing list's funnel in a card, as wide as its place or as `width` says. */
function PackCard({
  doors = packDoors,
  layout,
  className,
}: {
  doors?: readonly FunnelDoor[];
  layout?: FunnelDoorsProps["layout"];
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardBar>
        <Heading level={2} size="label">
          Trichter
        </Heading>
      </CardBar>
      <div className="px-5 py-5">
        <FunnelDoors
          aria-label="Trichter der Packliste"
          layout={layout}
          level={3}
          doors={doors}
          data={packJoined}
          mark={packMark}
          words={{ rest: "Sonstige" }}
        />
      </div>
    </Card>
  );
}

/**
 * What a step can carry, all of it in one figure: counts and rates with their changes, steps
 * without a rate, a rate handed in, remarks, a mark, a door that does not join, and the part of
 * the downloads no door names.
 */
export const Remarks: Story = {
  name: "Remarks and rates",
  parameters: { visual: { viewport: { width: 1290, height: 1180 }, motion: [] } },
  render: () => <PackCard className="w-[60rem] max-w-full" />,
};

/** In a narrower card, as on a phone, each change stands under its own figure. */
export const RemarksNarrow: Story = {
  name: "Remarks and rates, narrow",
  parameters: { visual: { viewport: { width: 560, height: 1480 }, motion: [] } },
  render: () => <PackCard className="w-[32rem] max-w-full" />,
};

/** On the narrowest one a name takes a line of its own, over its figures. */
export const RemarksNarrowest: Story = {
  name: "Remarks and rates, narrowest",
  parameters: { visual: { viewport: { width: 320, height: 1880 }, motion: [] } },
  render: () => <PackCard className="w-full" />,
};

/** Side by side: a line leads from each door that joins, and none from the newsletter. */
export const RemarksColumns: Story = {
  name: "Remarks and rates, columns",
  parameters: { visual: { viewport: { width: 1290, height: 1060 }, motion: [] } },
  render: () => <PackCard layout="columns" className="w-[72rem] max-w-full" />,
};

const shortWeb: FunnelDoor = {
  name: "Website",
  data: [
    { name: "Besuche", value: 2_310, change: change(-3) },
    { name: "Downloads", value: 158, change: change(15), rateChange: points(1.1) },
  ],
};

const shortStore: FunnelDoor = {
  name: "App Store",
  data: [
    { name: "Aufrufe der Produktseite", value: 2_140, change: change(-2) },
    {
      name: "Downloads",
      value: 311,
      key: "downloads",
      change: change(-18),
      rateChange: points(-4),
    },
  ],
};

const shortMail: FunnelDoor = { name: "Newsletter", data: packMail, joins: false };

const apartFirst = [shortMail, shortWeb, shortStore];
const apartBetween = [shortWeb, shortMail, shortStore];

/**
 * A door that does not join, before the others and between them: its rail ends at its last step
 * and the others run past it.
 */
export const DoorApart: Story = {
  name: "Door apart",
  parameters: { visual: { viewport: { width: 1140, height: 900 }, motion: [] } },
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      <PackCard doors={apartFirst} className="w-[32rem] max-w-full" />
      <PackCard doors={apartBetween} className="w-[32rem] max-w-full" />
    </div>
  ),
};

/** The same two orders side by side: only the doors that join have a line down. */
export const DoorApartColumns: Story = {
  name: "Door apart, columns",
  parameters: { visual: { viewport: { width: 1140, height: 1160 }, motion: [] } },
  render: () => (
    <div className="flex flex-col items-start gap-8">
      <PackCard doors={apartFirst} layout="columns" className="w-[66rem] max-w-full" />
      <PackCard doors={apartBetween} layout="columns" className="w-[66rem] max-w-full" />
    </div>
  ),
};

const letters: FunnelStep[] = [
  { name: "Rundbrief versendet", value: 2_480 },
  { name: "Rundbrief geöffnet", value: 1_310 },
  {
    name: "Link angeklickt",
    value: 74,
    rate: null,
    remark: "Klicks gezählt an elf von 28\u202fTagen",
  },
  {
    name: "Termin gebucht",
    value: 52,
    rate: 0.24,
    remark: "Anteil nur aus den elf Tagen mit beiden Zahlen",
  },
];

/**
 * A rate nobody knows (`rate: null`): a dash and no bar, and the remark says why. The one after
 * it is counted over fewer days than the two counts, so it is handed in, and its bar is as long
 * as the rate says.
 */
export const UnknownRate: Story = {
  name: "Unknown rate",
  render: () => (
    <Funnel className="w-[30rem] max-w-full" aria-label="Rundbrief im November" data={letters} />
  ),
};

/** Every rate with one decimal (`rateDecimals`), „62,0 %“ too, so they line up as in a table. */
export const RatesInFull: Story = {
  name: "Rates in full",
  render: () => (
    <Funnel
      className="w-[30rem] max-w-full"
      aria-label="Angebote im Jahr"
      data={[
        { name: "Angebot erstellt", value: 1_284 },
        { name: "Angebot gesendet", value: 1_131, rateDecimals: 1 },
        { name: "Angebot angesehen", value: 701, rateDecimals: 1 },
        { name: "Angebot angenommen", value: 220, rateDecimals: 1 },
      ]}
    />
  ),
};

const quoteChanges: FunnelStep[] = [
  { name: "Angebot erstellt", value: 124, change: change(8) },
  { name: "Angebot gesendet", value: 108, change: change(6), rateChange: points(-2) },
  { name: "Angebot angesehen", value: 71, change: change(-12), rateChange: points(-11) },
  { name: "Angebot angenommen", value: 38, change: change(3), rateChange: points(7) },
];

/** With a rate's change every change stands right after what changed; narrow, under it. */
export const RateChanges: Story = {
  name: "Rate changes",
  parameters: { visual: { viewport: { width: 760, height: 560 }, motion: [] } },
  render: () => (
    <div className="flex flex-col gap-10">
      <Funnel
        className="w-[44rem] max-w-full"
        aria-label="Angebote im November"
        data={quoteChanges}
      />
      <Funnel
        className="w-[22rem] max-w-full"
        aria-label="Angebote im November, schmal"
        data={quoteChanges}
      />
    </div>
  ),
};

/**
 * A name too long for its place wraps, a link as well; the figures stand on its first line. On a
 * touch screen a linked step without a bar keeps the room a finger needs.
 */
export const LongNames: Story = {
  name: "Long names",
  parameters: { visual: { viewport: { width: 390, height: 360 }, motion: [] } },
  render: () => (
    <Funnel
      className="w-full"
      aria-label="Website im November"
      data={[
        { name: "Besuche der Startseite über die Suche und über Links", value: 4_310 },
        {
          name: "Aufrufe der Preisseite nach einem Klick auf der Startseite",
          value: 1_204,
          href: "#preise",
        },
        { name: "Anfragen", value: 86, rate: false, href: "#anfragen" },
        { name: "Angebote", value: 41, href: "#angebote" },
      ]}
    />
  ),
};

/** Where a part of a step stands, in the step of `root` named `name`. */
function boxesOf(root: Element, name: string) {
  const row = [...root.querySelectorAll('[data-slot="funnel-step"]')].find((step) =>
    step.querySelector('[data-slot="funnel-step-name"]')?.textContent.startsWith(name),
  );
  if (!row) throw new Error("No such step");
  const box = (part: string) => {
    const found = row.querySelector(`[data-slot="funnel-step-${part}"]`);
    if (!found) throw new Error("No such part");
    return found.getBoundingClientRect();
  };
  return { row, box };
}

// Names that wrap at every width but the widest: over a detail, and with none.
const wrapping: FunnelStep[] = [
  ...packStore,
  {
    name: "Aufrufe der Preisübersicht nach einem Klick auf der Produktseite",
    value: 120,
    detail: "je 1,06\u202f€",
    change: change(9),
    rateChange: points(1.4),
  },
  {
    name: "Bestellungen über die Preisübersicht oder über die Startseite",
    value: 31,
    change: change(-6),
    rateChange: points(-2),
  },
];

/** Each change stands by its own figure at every width, and no part runs into another. */
export const ChangesInPlace: Story = {
  name: "Changes in place",
  parameters: { visual: { viewport: { width: 1100, height: 900 }, motion: [] } },
  render: () => (
    <div className="flex flex-col gap-8">
      {[56, 30, 20, 15].map((width) => (
        <div key={width} data-width={width} style={{ width: `${width}rem` }}>
          <Funnel aria-label={`App Store, ${width}`} data={wrapping} drawIn={false} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const at = (width: number) => {
      const root = canvasElement.querySelector(`[data-width="${width}"]`);
      if (!root) throw new Error("No such width");
      return root;
    };
    await step("wide: after it, 8px away, on its line", async () => {
      for (const name of ["Aufrufe der Produktseite", "Downloads"]) {
        const { box } = boxesOf(at(56), name);
        await expect(box("change").left - box("count").right).toBeCloseTo(8, 0);
        await expect(box("rate-change").left - box("rate").right).toBeCloseTo(8, 0);
        // The rate stands further from the count's change than from its own.
        await expect(box("rate").left - box("change").right).toBeGreaterThan(24);
        await expect(box("change").top).toBeLessThan(box("count").bottom);
      }
    });
    await step("narrow: under it, ending where it ends", async () => {
      for (const width of [30, 20, 15]) {
        const { box } = boxesOf(at(width), "Downloads");
        await expect(box("change").right).toBeCloseTo(box("count").right, 0);
        await expect(box("rate-change").right).toBeCloseTo(box("rate").right, 0);
        await expect(box("change").top).toBeGreaterThanOrEqual(box("count").bottom);
        await expect(box("rate-change").left).toBeGreaterThan(box("change").right);
        await expect(box("detail").right).toBeLessThan(box("change").left);
      }
    });
    await step("narrow, the name on two lines: still right under it", async () => {
      for (const width of [30, 20, 15]) {
        for (const name of ["Aufrufe der Preisübersicht", "Bestellungen"]) {
          const { row, box } = boxesOf(at(width), name);
          await expect(box("name").height).toBeGreaterThan(30);
          for (const [figure, moved] of [
            ["count", "change"],
            ["rate", "rate-change"],
          ] as const) {
            await expect(box(moved).top - box(figure).bottom).toBeCloseTo(2, 0);
            await expect(box(moved).right).toBeCloseTo(box(figure).right, 0);
            await expect(box("bar").top).toBeGreaterThanOrEqual(box(moved).bottom);
          }
          await expect(box("bar").top).toBeGreaterThanOrEqual(box("name").bottom);
          if (row.querySelector('[data-slot="funnel-step-detail"]')) {
            await expect(box("detail").top).toBeGreaterThanOrEqual(box("name").bottom);
            await expect(box("detail").right).toBeLessThan(box("change").left);
            await expect(box("bar").top).toBeGreaterThanOrEqual(box("detail").bottom);
          }
        }
      }
    });
    await step("narrowest: the name on a line of its own", async () => {
      const { box, row } = boxesOf(at(15), "Aufrufe der Produktseite");
      await expect(box("name").bottom).toBeLessThanOrEqual(box("count").top + 1);
      await expect(box("name").right).toBeCloseTo(row.getBoundingClientRect().right, 0);
    });
    await step("nothing wider than its place", async () => {
      for (const width of [56, 30, 20, 15]) {
        const root = at(width);
        await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
      }
    });
  },
};

/** `count` doors of two steps, the second with its rate's change where the figure shows them. */
const doorsOf = (count: number, rates: boolean, joins = true): FunnelDoor[] =>
  ["Website", "App Store", "Newsletter", "Messe"].slice(0, count).map((name) => ({
    name,
    joins,
    data: [
      { name: "Aufrufe", value: 2_310, change: change(-3) },
      {
        name: "Downloads",
        value: 158,
        change: change(15),
        rateChange: rates ? points(1.1) : undefined,
      },
    ],
  }));

/** From which width (rem) so many doors stand side by side, tried just under and just over it. */
const besideFrom = [
  { count: 2, rates: true, from: 42 },
  { count: 3, rates: false, from: 42 },
  { count: 3, rates: true, from: 56 },
  { count: 4, rates: false, from: 56 },
  { count: 4, rates: true, from: 75 },
];

/**
 * Doors in columns stand side by side only where each has room for its figures, their lines with
 * them; the joined flow keeps clear of doors that all stand apart, and the words under a step
 * keep their places.
 */
export const DoorsInPlace: Story = {
  name: "Doors in place",
  render: () => (
    <div className="flex flex-col gap-8">
      {besideFrom.flatMap(({ count, rates, from }) =>
        [from - 1, from + 1].map((width) => {
          const id = `${count} ${rates ? "rates" : "plain"} ${width}`;
          return (
            <div key={id} data-case={id} style={{ width: `${width}rem` }}>
              <FunnelDoors
                aria-label={`Trichter, ${id}`}
                layout="columns"
                doors={doorsOf(count, rates)}
                data={[{ name: "Downloads", value: 640 }]}
                drawIn={false}
              />
            </div>
          );
        }),
      )}
      {[40, 44].map((width) => (
        <div key={width} data-case={`apart ${width}`} style={{ width: `${width}rem` }}>
          <FunnelDoors
            aria-label={`Trichter, ohne gemeinsame Eingänge, ${width}`}
            layout="columns"
            doors={doorsOf(2, false, false)}
            data={[{ name: "Downloads", value: 640 }]}
            drawIn={false}
          />
        </div>
      ))}
      <div data-case="words" style={{ width: "20rem" }}>
        <FunnelDoors
          aria-label="Trichter, markiert"
          doors={doorsOf(2, false)}
          data={[
            {
              name: "Downloads",
              value: 640,
              remark: "Quelle: downloadberichtnachlandplattformundappversionimvergleichzumvormonat",
            },
          ]}
          mark={{ step: "Downloads" }}
          drawIn={false}
        />
      </div>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const at = (id: string) => {
      const root = canvasElement.querySelector(`[data-case="${id}"]`);
      if (!root) throw new Error("No such case");
      return root;
    };
    const boxes = (root: Element, slot: string) =>
      [...root.querySelectorAll(`[data-slot="${slot}"]`)].map((part) =>
        part.getBoundingClientRect(),
      );
    for (const { count, rates, from } of besideFrom) {
      await step(
        `${count} doors${rates ? " with rates' changes" : ""}: from ${from}rem`,
        async () => {
          for (const width of [from - 1, from + 1]) {
            const beside = width > from;
            const root = at(`${count} ${rates ? "rates" : "plain"} ${width}`);
            const tops = new Set(boxes(root, "funnel-door").map((box) => Math.round(box.top)));
            await expect(tops.size).toBe(beside ? 1 : count);
            // Their lines, and the stop the lines end in, are there with the columns only.
            for (const line of ["funnel-door-tail", "funnel-doors-joint"]) {
              const drawn = boxes(root, line).filter((box) => box.height > 0);
              await expect(drawn.length > 0).toBe(beside);
            }
            await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
          }
        },
      );
    }
    await step("doors that all stand apart: the joined flow keeps clear of them", async () => {
      for (const width of [40, 44]) {
        const root = at(`apart ${width}`);
        const ends = boxes(root, "funnel-door").map((box) => box.bottom);
        const name = boxes(root, "funnel-doors-name").at(-1);
        await expect((name?.top ?? 0) - Math.max(...ends)).toBeCloseTo(32, 0);
      }
    });
    await step(
      "the words under a step: apart from its mark, broken where they must be",
      async () => {
        const root = at("words");
        const [mark] = boxes(root, "funnel-step-mark");
        const [origin] = boxes(root, "funnel-step-origin");
        await expect((origin?.top ?? 0) - (mark?.bottom ?? 0)).toBeCloseTo(6, 0);
        await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
      },
    );
  },
};

/**
 * What assistive tech reads: each door a heading, one that does not join said so, each step's
 * figures with their changes in pairs, and why a step has no rate.
 */
export const DoorsReading: Story = {
  name: "Doors, reading",
  render: () => <PackCard className="w-[60rem] max-w-full" />,
  play: async ({ canvas, canvasElement }) => {
    const names = [
      "Eingang: Website",
      "Eingang: App Store",
      "Eingang: Newsletter (nicht in Gemeinsam gezählt)",
      "Gemeinsam",
    ];
    for (const name of names) {
      await expect(canvas.getByRole("heading", { level: 3, name })).toBeVisible();
      await expect(canvas.getByRole("list", { name })).toBeVisible();
    }
    const read = (element: Element | undefined) =>
      element?.textContent.replace(/[\u00a0\u202f]/g, " ") ?? "";
    const [web, store, , joinedFlow] = canvasElement.querySelectorAll('[data-slot="funnel"]');
    const rows = (flow: Element | undefined) => [...(flow?.children ?? [])];
    // The count and its change, the rate and its change, then what one is worth.
    await expect(read(rows(store)[1])).toBe(
      "Aufrufe der Produktseite2.140Gesunken: \u22122 %11 % vom Schritt davor" +
        "Gesunken: \u22120,9 Pkt.je 0,06 €Aufrufe zählen nur auf Plattformen, die sie melden",
    );
    await expect(read(rows(web)[2])).toContain("–kein Anteil vom Schritt davor");
    await expect(read(rows(web)[4])).toContain("–Anteil nicht bekannt");
    await expect(read(rows(joinedFlow)[0])).toContain(
      "davon 158 Website, · 311 App Store, · 171 Sonstige",
    );
    // A step without a rate has no bar.
    await expect(rows(web)[2]?.querySelector('[data-slot="funnel-step-bar"]')).toBeNull();
    await expect(rows(web)[4]?.querySelector('[data-slot="funnel-step-bar"]')).toBeNull();
  },
};
