import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";

import type { FunnelDoor } from "./funnel-doors";
import { FunnelRiver, type FunnelRiverProps } from "./funnel-river";
import type { FunnelStep } from "./funnel-steps";
import {
  ads,
  alone,
  change,
  InCard,
  joined,
  joinedBefore,
  linked,
  mail,
  overview,
  overviewBefore,
  packing,
  packingJoined,
  path,
  pathBefore,
  weakest,
} from "./river-story-data";

const meta = {
  title: "Components/FunnelRiver",
  component: FunnelRiver,
  parameters: { layout: "padded", visual: { viewport: { width: 480, height: 600 } } },
} satisfies Meta<typeof FunnelRiver>;

export default meta;
type Story = StoryObj;

/** A river with the 28 days before behind a button, so its water moves. */
function Periods({
  title,
  className,
  now,
  before,
  ...props
}: {
  title: string;
  className?: string;
  now: readonly FunnelDoor[];
  before: readonly FunnelDoor[];
} & Omit<FunnelRiverProps, "data" | "doors">) {
  const [earlier, setEarlier] = useState(false);
  return (
    <InCard
      title={title}
      className={className}
      action={
        <Button
          variant="secondary"
          size="sm"
          resize
          data-step="period"
          onClick={() => setEarlier(!earlier)}
        >
          {earlier ? "Letzte 28 Tage" : "28 Tage davor"}
        </Button>
      }
    >
      <FunnelRiver
        aria-label={title}
        doors={earlier ? before : now}
        data={earlier ? joinedBefore : joined}
        mark={weakest}
        {...props}
      />
    </InCard>
  );
}

const periodMotion = [{ name: "period", click: 'button[data-step="period"]' }];

/**
 * Two doors on either side of the river, on one scale: far more comes through the App Store. They
 * join at the downloads. The weakest step has its share in the warning colour and a note.
 */
export const Default: Story = {
  parameters: {
    visual: { viewport: { width: 480, height: 600 }, motion: periodMotion },
  },
  render: () => <Periods title="Von der Produktseite zum Kauf" now={path} before={pathBefore} />,
};

/**
 * From the first impression on. Impressions are too many for the scale: they are as wide as there
 * is room, with two waves across them. The website's visits come from elsewhere too, so no share
 * leads into them.
 */
export const OffTheScale: Story = {
  name: "Off the scale",
  parameters: {
    visual: { viewport: { width: 720, height: 900 }, motion: periodMotion },
  },
  render: () => (
    <Periods
      title="Trichter"
      className="w-[41.5rem] max-w-full"
      now={overview}
      before={overviewBefore}
      // Its strip shows the change of period alone; in `Default` the river still pours in then.
      drawIn={false}
    />
  ),
};

/** Every step counts devices, so how few of them all are left is what the river says. */
const stock: FunnelStep[] = [
  { key: "stock", name: "Im Lager", value: 1_284 },
  { key: "checked", name: "Geprüft", value: 171, change: change(18) },
  { key: "repaired", name: "Repariert", value: 96, change: change(7) },
  { key: "sold", name: "Verkauft", value: 22, change: change(-12) },
];
const places: FunnelDoor[] = [
  { key: "north", name: "Halle Nord", data: stock.slice(0, 3) },
  {
    key: "south",
    name: "Halle Süd",
    data: [
      { key: "stock", name: "Im Lager", value: 318 },
      { key: "checked", name: "Geprüft", value: 204, change: change(-3) },
      { key: "repaired", name: "Repariert", value: 131, change: change(24) },
    ],
  },
];

/**
 * A first step far larger than the rest that stays on the scale (`oneScale`): all of them count
 * devices, so nothing is off it and no waves cross the water. The fewest are a thread.
 */
export const OneScale: Story = {
  name: "One scale",
  parameters: { visual: { viewport: { width: 890, height: 490 } } },
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <InCard title="Aus dem Lager" className="w-[24rem] max-w-full">
        <FunnelRiver aria-label="Aus dem Lager" data={stock} oneScale />
      </InCard>
      <InCard title="Aus zwei Hallen" className="w-[28rem] max-w-full">
        <FunnelRiver
          aria-label="Aus zwei Hallen"
          doors={places}
          data={[
            { key: "all", name: "Alle Reparierten", value: 227 },
            { key: "sold", name: "Verkauft", value: 41, change: change(9) },
          ]}
          oneScale
        />
      </InCard>
    </div>
  ),
};

/** On a phone each change stands under its count. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1200 }, motion: [] } },
  render: () => (
    <Periods title="Trichter" className="w-full" now={overview} before={overviewBefore} />
  ),
};

/** Without doors it is one flow beside its figures. */
export const OneFlow: Story = {
  name: "One flow",
  parameters: { visual: { viewport: { width: 480, height: 420 } } },
  render: () => (
    <InCard title="Von der Website zum Download">
      <FunnelRiver aria-label="Von der Website zum Download" data={alone} />
    </InCard>
  ),
};

/** Three doors stand one after the other, each stream in a lane of its own until they join. */
export const ThreeDoors: Story = {
  name: "Three doors",
  parameters: { visual: { viewport: { width: 480, height: 1080 } } },
  render: () => (
    <InCard title="Trichter">
      <FunnelRiver
        aria-label="Trichter"
        doors={[...path, ads]}
        data={joined.map((step, at) => (at === 0 ? { ...step, value: 3_470 } : step))}
        mark={weakest}
        words={{ joined: "Nach der Produktseite" }}
      />
    </InCard>
  ),
};

/** A door that leads elsewhere: its stream ends with its last step. */
export const DoorApart: Story = {
  name: "Door apart",
  parameters: { visual: { viewport: { width: 480, height: 1080 } } },
  render: () => (
    <InCard title="Trichter">
      <FunnelRiver aria-label="Trichter" doors={[...path, mail]} data={joined} />
    </InCard>
  ),
};

const packed = (className: string) => (
  <InCard title="Trichter" className={className}>
    <FunnelRiver
      aria-label="Trichter der Packliste"
      level={3}
      doors={packing}
      data={packingJoined}
      mark={{ door: "store", step: "downloads", note: "21\u202f% unter dem Üblichen" }}
      words={{ rest: "Sonstige" }}
    />
  </InCard>
);

/**
 * All a step can carry: what one is worth, its change and its rate's, remarks, a rate that is not
 * known. The downloads count more than the two doors do: the river widens to
 * them, and the words say how many came through neither.
 */
export const Remarks: Story = {
  name: "Remarks and rates",
  parameters: { visual: { viewport: { width: 720, height: 820 } } },
  render: () => packed("w-[41.5rem] max-w-full"),
};

/** In a narrow card what is said about a step stands under the river, by the step's name. */
export const RemarksNarrow: Story = {
  name: "Remarks and rates, narrow",
  parameters: { visual: { viewport: { width: 390, height: 1100 }, motion: [] } },
  render: () => packed("w-full"),
};

/** On the narrowest phone names break at their syllables and the river is thinner. */
export const Narrowest: Story = {
  parameters: { visual: { viewport: { width: 320, height: 1300 }, motion: [] } },
  render: () => (
    <div lang="de" className="hyphens-auto">
      {packed("w-full")}
    </div>
  ),
};

const dry: FunnelStep[] = [
  { key: "visits", name: "Besuche", value: 640 },
  { key: "tries", name: "Probezeiten", value: 24 },
  { key: "purchases", name: "Käufe", value: 0 },
];
const wider: FunnelStep[] = [
  { key: "clicks", name: "Klicks aus der Suche", value: 180 },
  { key: "visits", name: "Besuche", value: 540, rate: false },
  { key: "inquiries", name: "Anfragen", value: 3 },
];

/** A river that runs dry, one that widens, and one with nothing in it yet. */
export const OddCounts: Story = {
  name: "Odd counts",
  parameters: { visual: { viewport: { width: 1180, height: 420 } } },
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <InCard title="Noch kein Kauf" className="w-88 max-w-full">
        <FunnelRiver aria-label="Noch kein Kauf" data={dry} />
      </InCard>
      <InCard title="Mehr Besuche als Klicks" className="w-88 max-w-full">
        <FunnelRiver aria-label="Mehr Besuche als Klicks" data={wider} />
      </InCard>
      <InCard title="Noch nichts gezählt" className="w-88 max-w-full">
        <FunnelRiver
          aria-label="Noch nichts gezählt"
          data={dry.map((step) => ({ ...step, value: 0 }))}
        />
      </InCard>
    </div>
  ),
};

/** In the text colour, for a flow that stands among others. */
export const Neutral: Story = {
  render: () => (
    <InCard title="Von der Produktseite zum Kauf">
      <FunnelRiver
        aria-label="Von der Produktseite zum Kauf"
        tone="neutral"
        doors={path}
        data={joined}
      />
    </InCard>
  ),
};

/**
 * What assistive tech reads: a list per door, named by it, then the joined flow's. The keyboard
 * walks the steps' links in that order, and the step it is on is lit in the water.
 */
export const Keyboard: Story = {
  render: () => (
    <InCard title="Von der Produktseite zum Kauf">
      <FunnelRiver
        aria-label="Von der Produktseite zum Kauf"
        doors={linked(path)}
        data={linked([{ key: "joined", name: "", data: joined }])[0]!.data}
        mark={weakest}
      />
    </InCard>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(
      canvas.getByRole("group", { name: "Von der Produktseite zum Kauf" }),
    ).toBeVisible();
    for (const name of ["Eingang: Website", "Eingang: App Store", "Gemeinsam"]) {
      await expect(canvas.getByRole("list", { name })).toBeInTheDocument();
    }
    const hrefs = [
      "#web-page",
      "#web-downloads",
      "#store-page",
      "#store-downloads",
      "#joined-downloads",
    ];
    for (const href of hrefs) {
      await userEvent.tab();
      await expect(document.activeElement).toHaveAttribute("href", href);
    }
    // The last one is the joined river's first step: it is lit, every other section steps back.
    await waitFor(() =>
      expect(
        canvasElement.querySelectorAll('[data-slot="funnel-river-section"][data-lit]'),
      ).toHaveLength(1),
    );
    await expect(
      canvasElement.querySelectorAll('[data-slot="funnel-river-section"][data-quiet]').length,
    ).toBeGreaterThan(4);
  },
};
