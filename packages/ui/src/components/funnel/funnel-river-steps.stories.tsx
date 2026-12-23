import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { formatDuration } from "@/lib/format";

import { FunnelRiver, type FunnelRiverDoor, type FunnelRiverStep } from "./funnel-river";
import { change, InCard } from "./river-story-data";

// The steps of a river whose width is no count: a share of the usual, a step that counts nobody, one
// that nobody knows. All figures are made up: a shop, its letter and its catalogue.

const meta = {
  title: "Components/FunnelRiverSteps",
  component: FunnelRiver,
  parameters: { layout: "padded", visual: { viewport: { width: 440, height: 700 } } },
} satisfies Meta<typeof FunnelRiver>;

export default meta;
type Story = StoryObj;

const away = "Der Zahlungsdienst antwortet nicht";

/** One letter's way: every width is a share of the usual, and one step counts nobody. */
const letter: FunnelRiverStep[] = [
  { key: "sent", name: "Zugestellt", value: 6_140, width: 1, change: change(12) },
  { key: "opened", name: "Geöffnet", value: 2_240, width: 0.8, change: change(-4) },
  { key: "read", name: "Gelesen", value: false, figure: formatDuration(48), remark: "Im Mittel" },
  { key: "clicked", name: "Angeklickt", value: 31, width: 0.23, rate: 0.014 },
  { key: "till", name: "Zur Kasse", value: 12, width: 1 },
  { key: "ordered", name: "Bestellt", value: 4, width: 0.6 },
];
const letterBefore: FunnelRiverStep[] = [
  { key: "sent", name: "Zugestellt", value: 5_480, width: 0.9, change: change(3) },
  { key: "opened", name: "Geöffnet", value: 2_330, width: 1, change: change(9) },
  { key: "read", name: "Gelesen", value: false, figure: formatDuration(51), remark: "Im Mittel" },
  { key: "clicked", name: "Angeklickt", value: 118, width: 0.9, rate: 0.051 },
  { key: "till", name: "Zur Kasse", value: 9, width: 0.75 },
  { key: "ordered", name: "Bestellt", value: null, remark: away },
];
/** All three in one river, among steps with a count alone. */
const mixed: FunnelRiverStep[] = [
  { key: "seen", name: "Angesehen", value: 940, change: change(6) },
  { key: "basket", name: "Ausgesucht", value: 410, width: 0.4 },
  { key: "till", name: "An der Kasse", value: false, figure: formatDuration(48) },
  { key: "paid", name: "Bezahlt", value: null, remark: away },
  { key: "sent", name: "Verschickt", value: 120 },
  { key: "kept", name: "Behalten", value: 38 },
];
const unknownFirst: FunnelRiverStep[] = [
  { key: "seen", name: "Angesehen", value: null, remark: "Der Zähler antwortet nicht" },
  { key: "basket", name: "Ausgesucht", value: 410 },
  { key: "ordered", name: "Bestellt", value: 290 },
];
const unknownLast: FunnelRiverStep[] = [
  { key: "basket", name: "Ausgesucht", value: 410 },
  { key: "ordered", name: "Bestellt", value: 290 },
  { key: "back", name: "Zurückgeschickt", value: null, figure: "zu wenige", remark: "Unter zehn" },
];
const unknownTwice: FunnelRiverStep[] = [
  { key: "seen", name: "Angesehen", value: 720 },
  { key: "basket", name: "Ausgesucht", value: null, remark: "Der Zähler antwortet nicht" },
  { key: "ordered", name: "Bestellt", value: null },
  { key: "sent", name: "Verschickt", value: 90 },
];
const unknownAll: FunnelRiverStep[] = [
  { key: "seen", name: "Angesehen", value: null, remark: "Der Zähler antwortet nicht" },
  { key: "basket", name: "Ausgesucht", value: null },
  { key: "ordered", name: "Bestellt", value: null },
];
const extremes: FunnelRiverStep[] = [
  { key: "sent", name: "Zugestellt", value: 4_300, width: 1 },
  { key: "clicked", name: "Angeklickt", value: 2, width: 0.02 },
  { key: "till", name: "Zur Kasse", value: 380, width: 1.4, rate: false },
  { key: "ordered", name: "Bestellt", value: 0, width: 0 },
];
const parted: FunnelRiverStep[] = [
  { key: "basket", name: "Ausgesucht", value: 840 },
  { key: "till", name: "An der Kasse", value: false, figure: formatDuration(48) },
  { key: "ordered", name: "Bestellt", value: 610, rate: 0.73 },
  { key: "kept", name: "Behalten", value: 52 },
];

/** As many as usual at every step. */
const usual: FunnelRiverStep[] = [
  { key: "sent", name: "Zugestellt", value: 5_900, width: 1 },
  { key: "clicked", name: "Angeklickt", value: 134, width: 1 },
  { key: "ordered", name: "Bestellt", value: 7, width: 1 },
];

const doors: FunnelRiverDoor[] = [
  {
    key: "web",
    name: "Website",
    data: [
      { key: "seen", name: "Angesehen", value: 2_310, width: 1 },
      { key: "basket", name: "Ausgesucht", value: 57, width: 0.35 },
      { key: "till", name: "An der Kasse", value: false, figure: formatDuration(48) },
      { key: "orders", name: "Bestellungen", value: 158, rate: false },
    ],
  },
  {
    key: "catalogue",
    name: "Katalog",
    data: [
      { key: "seen", name: "Angesehen", value: null, remark: "Der Zähler antwortet nicht" },
      { key: "basket", name: "Ausgesucht", value: 640 },
      { key: "orders", name: "Bestellungen", value: 311 },
    ],
  },
];
const mail: FunnelRiverDoor = {
  key: "letter",
  name: "Rundbrief",
  data: [
    { key: "basket", name: "Ausgesucht", value: 96, width: 0.8 },
    { key: "orders", name: "Bestellungen", value: null, remark: away },
  ],
};
/** A door whose rate comes after a step that counts nobody, and is of one with a long name. */
const timed = (name: string, seen: number, seconds: number, ordered: number): FunnelRiverDoor => ({
  key: name,
  name,
  data: [
    { key: "seen", name: "Aufrufe der Produktseite", value: seen },
    { key: "till", name: "An der Kasse", value: false, figure: formatDuration(seconds) },
    { key: "orders", name: "Bestellungen", value: ordered, rate: ordered / seen },
  ],
});
const joined: FunnelRiverStep[] = [
  { key: "orders", name: "Alle Bestellungen", value: 480 },
  { key: "sent", name: "Verschickt", value: null },
  { key: "kept", name: "Behalten", value: 402 },
];
/** Every width a share, down to where the doors join. */
const shares = (name: string, width: number, after: number): FunnelRiverDoor => ({
  key: name,
  name,
  data: [
    { key: "seen", name: "Angesehen", value: 6_140, width },
    { key: "orders", name: "Bestellungen", value: 310, width: after },
  ],
});
const wide = "w-[41.5rem] max-w-full";

/**
 * The steps have no unit in common, so each is as wide as it does well: full where as many come as
 * usual, a quarter where a quarter does. The bed behind the water is the usual, and one sentence
 * says so. The step that counts nobody parts the river, and the rate after it says what it is of.
 */
export const WidthApart: Story = {
  name: "Width apart",
  render: () => (
    <InCard title="Der Rundbrief im März">
      <FunnelRiver aria-label="Der Rundbrief im März" data={letter} />
    </InCard>
  ),
};

/** In the text colour the bed is told from the water by its depth and the water's edge. */
export const WidthApartNeutral: Story = {
  name: "Width apart, neutral",
  render: () => (
    <InCard title="Der Rundbrief im März">
      <FunnelRiver aria-label="Der Rundbrief im März" tone="neutral" data={letter} />
    </InCard>
  ),
};

/** A share of the usual, a step that counts nobody and one nobody knows, among counts. */
export const AllThree: Story = {
  name: "All three",
  render: () => (
    <InCard title="Vom Regal zum Paket">
      <FunnelRiver aria-label="Vom Regal zum Paket" data={mixed} />
    </InCard>
  ),
};

/**
 * A step nobody knows, first, last (with a word of its own), and twice in a row, which is one bed.
 * Where nothing is known at all there is no river, and the figures have the room.
 */
export const Unknown: Story = {
  parameters: { visual: { viewport: { width: 920, height: 900 } } },
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      {[
        { title: "Zuerst unbekannt", data: unknownFirst },
        { title: "Zuletzt unbekannt", data: unknownLast },
        { title: "Zweimal nacheinander", data: unknownTwice },
        { title: "Nichts bekannt", data: unknownAll },
      ].map(({ title, data }) => (
        <InCard key={title} title={title} className="w-[24rem] max-w-full">
          <FunnelRiver aria-label={title} data={data} />
        </InCard>
      ))}
    </div>
  ),
};

/**
 * Widths of 1, 0.02, 1.4 (drawn as 1) and 0, a step that counts nobody with a rate after it, and
 * widths that are all full, which each say so: no bed shows what they are held against.
 */
export const Extremes: Story = {
  parameters: { visual: { viewport: { width: 920, height: 960 } } },
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <InCard title="Von voll bis leer" className="w-[24rem] max-w-full">
        <FunnelRiver aria-label="Von voll bis leer" data={extremes} />
      </InCard>
      <InCard title="Trocken in der Mitte" className="w-[24rem] max-w-full">
        <FunnelRiver aria-label="Trocken in der Mitte" data={parted} />
      </InCard>
      <InCard title="Überall wie üblich" className="w-[24rem] max-w-full">
        <FunnelRiver aria-label="Überall wie üblich" data={usual} />
      </InCard>
    </div>
  ),
};

const Doors = () => (
  <InCard title="Zwei Eingänge" className={wide}>
    <FunnelRiver aria-label="Zwei Eingänge" doors={doors} data={joined} />
  </InCard>
);
const DoorEnds = () => (
  <InCard title="Ein Eingang endet unbekannt" className={wide}>
    <FunnelRiver
      aria-label="Ein Eingang endet unbekannt"
      doors={[doors[0]!, mail]}
      data={[{ key: "orders", name: "Alle Bestellungen", value: 158 }, joined[1]!]}
    />
  </InCard>
);

/**
 * In doors on either side a bed is as wide as a door has room, and nothing begins before its own
 * line. A door whose last step nobody knows brings nothing to where they join.
 */
export const InDoors: Story = {
  name: "In doors",
  parameters: { visual: { viewport: { width: 720, height: 1340 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      <Doors />
      <DoorEnds />
    </div>
  ),
};

/** Every width a share: a door's bed ends where its stream bends to the others. */
export const SharesInDoors: Story = {
  name: "Shares in doors",
  parameters: { visual: { viewport: { width: 440, height: 1480 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      <InCard title="Zwei Eingänge">
        <FunnelRiver
          aria-label="Zwei Eingänge"
          doors={[shares("Website", 1, 0.23), shares("Katalog", 0.7, 0.7)]}
          data={[{ key: "orders", name: "Alle Bestellungen", value: 620, width: 0.9 }]}
        />
      </InCard>
      <InCard title="Drei Eingänge">
        <FunnelRiver
          aria-label="Drei Eingänge"
          doors={[
            shares("Website", 1, 0.23),
            shares("Katalog", 0.7, 0.7),
            shares("Rundbrief", 0.5, 1),
          ]}
          data={[{ key: "orders", name: "Alle Bestellungen", value: 930, width: 0.9 }]}
        />
      </InCard>
    </div>
  ),
};

/**
 * A door that grows beside one that ends there leaves it its place: the counts are drawn as much
 * smaller as that takes, all of them by the same measure.
 */
export const Widening: Story = {
  parameters: { visual: { viewport: { width: 440, height: 940 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {[
        { title: "Neben einem unbekannten Schritt", seen: null },
        { title: "Neben einem, der endet", seen: 700 },
      ].map(({ title, seen }) => (
        <InCard key={title} title={title}>
          <FunnelRiver
            aria-label={title}
            doors={[
              {
                key: "web",
                name: "Website",
                data: [
                  { key: "seen", name: "Angesehen", value: 120 },
                  { key: "basket", name: "Ausgesucht", value: 640 },
                ],
              },
              {
                key: "catalogue",
                name: "Katalog",
                data: [
                  { key: "seen", name: "Angesehen", value: seen },
                  { key: "till", name: "An der Kasse", value: false, figure: formatDuration(48) },
                ],
              },
            ]}
            data={[{ key: "orders", name: "Alle Bestellungen", value: 60 }]}
          />
        </InCard>
      ))}
    </div>
  ),
};

/** Three doors, one after the other, with all of it. */
export const InThreeDoors: Story = {
  name: "In three doors",
  parameters: { visual: { viewport: { width: 440, height: 1400 } } },
  render: () => (
    <InCard title="Drei Eingänge">
      <FunnelRiver aria-label="Drei Eingänge" doors={[...doors, mail]} data={joined} />
    </InCard>
  ),
};

/** On a phone: the reason of an unknown step in a door stands under the river. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1800 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      <Doors />
      <DoorEnds />
    </div>
  ),
};

/** A rate that names its step takes two lines there, set towards the river on either side. */
export const RateInDoors: Story = {
  name: "Rate in doors",
  parameters: { visual: { viewport: { width: 390, height: 500 } } },
  render: () => (
    <InCard title="Zwei Eingänge">
      <FunnelRiver
        aria-label="Zwei Eingänge"
        doors={[timed("Website", 2_310, 48, 157), timed("Katalog", 640, 72, 224)]}
        data={[{ key: "orders", name: "Alle Bestellungen", value: 381 }]}
      />
    </InCard>
  ),
};

/** The narrowest a phone gets. */
export const Narrowest: Story = {
  parameters: { visual: { viewport: { width: 320, height: 2000 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      <InCard title="Vom Regal zum Paket">
        <FunnelRiver aria-label="Vom Regal zum Paket" data={mixed} />
      </InCard>
      <InCard title="Trocken in der Mitte">
        <FunnelRiver aria-label="Trocken in der Mitte" data={parted} />
      </InCard>
      <Doors />
    </div>
  ),
};

/** Another period: the water moves in its bed, and a step that is not known by then loses its water. */
export const Moving: Story = {
  parameters: {
    visual: { motion: [{ name: "period", click: 'button[data-step="period"]' }] },
  },
  render: function Render() {
    const [earlier, setEarlier] = useState(false);
    return (
      <InCard
        title="Der Rundbrief"
        action={
          <Button
            variant="secondary"
            size="sm"
            resize
            data-step="period"
            onClick={() => setEarlier(!earlier)}
          >
            {earlier ? "März" : "Februar"}
          </Button>
        }
      >
        <FunnelRiver
          aria-label="Der Rundbrief"
          data={earlier ? letterBefore : letter}
          drawIn={false}
        />
      </InCard>
    );
  },
};

/**
 * What is heard, and what the pointer does: a rate after a step without a count names the step it is
 * of, a bed lights its step as water does, and where nothing is known there is no river.
 */
export const Reads: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <InCard title="Vom Regal zum Paket">
        <FunnelRiver aria-label="Vom Regal zum Paket" drawIn={false} data={mixed} />
      </InCard>
      <InCard title="Trocken in der Mitte">
        <FunnelRiver aria-label="Trocken in der Mitte" drawIn={false} data={parted} />
      </InCard>
      <InCard title="Nichts bekannt">
        <FunnelRiver aria-label="Nichts bekannt" drawIn={false} data={unknownAll} />
      </InCard>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const river = (name: string) => canvas.getByRole("group", { name });
    const step = (name: string, at: number) =>
      within(river(name)).getAllByRole("listitem")[at + 1]!;
    const rate = step("Trocken in der Mitte", 2).querySelector(
      '[data-slot="funnel-river-step-rate-of"]',
    );
    await expect(rate).toBeVisible();
    await expect(rate).toHaveTextContent(/^(von „Ausgesucht“|of “Ausgesucht”)$/);

    // The bed of the unknown step is all it has in the river: pointing at it lights the step.
    const bed = river("Vom Regal zum Paket").querySelector('[data-is="unknown"]')!;
    await userEvent.hover(bed);
    await waitFor(() => expect(bed).toHaveAttribute("data-lit"));
    await expect(bed).toHaveAttribute("data-step", step("Vom Regal zum Paket", 3).dataset.step);
    await expect(river("Vom Regal zum Paket").querySelector('[data-is="share"]')).toHaveAttribute(
      "data-quiet",
    );

    const bare = river("Nichts bekannt");
    await expect(bare.querySelector('[data-slot="funnel-river-course"]')).toBeNull();
    const list = bare.querySelector('[data-slot="funnel-river-list"]')!;
    const figures = step("Nichts bekannt", 0);
    await expect(figures.getBoundingClientRect().left).toBeCloseTo(
      list.getBoundingClientRect().left,
      0,
    );
  },
};
