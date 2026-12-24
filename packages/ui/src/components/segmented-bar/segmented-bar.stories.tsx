import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { SeriesSwatch } from "@/components/series-swatch/series-swatch";
import { seriesColorAt } from "@/internal/chart/series-color";

import { SegmentedBar, type SegmentedBarItem } from "./segmented-bar";

const meta = {
  title: "Components/SegmentedBar",
  component: SegmentedBar,
  parameters: { layout: "padded", visual: { viewport: { width: 620, height: 200 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

const invoices: SegmentedBarItem[] = [
  { name: "Bezahlt", value: 41_280 },
  { name: "Offen", value: 12_940 },
  { name: "Überfällig", value: 3_120 },
];

const services: SegmentedBarItem[] = [
  { name: "Umsetzung", value: 180_000 },
  { name: "Beratung", value: 52_000 },
  { name: "Wartung", value: 27_600 },
  { name: "Schulung", value: 9_400 },
];

/** One whole, thin, with its parts named under it. */
export const Thin: Story = {
  render: () => (
    <SegmentedBar
      className="w-[34rem] max-w-full"
      label="Rechnungen nach Stand"
      data={invoices}
      format={euro}
    />
  ),
};

/** Standing alone, tall: each part's share printed in it, where it fits. */
export const Tall: Story = {
  render: () => (
    <SegmentedBar
      className="w-[34rem] max-w-full"
      label="Umsatz nach Leistung"
      size="tall"
      data={services}
      format={euro}
    />
  ),
};

/** A part too narrow for its share prints none; the legend and the name still carry it. */
export const NarrowParts: Story = {
  name: "Narrow parts",
  render: () => (
    <SegmentedBar
      className="w-80"
      label="Speicher nach Art"
      size="tall"
      data={[
        { name: "Angebote", value: 2_140 },
        { name: "Rechnungen", value: 860 },
        { name: "Fotos", value: 140 },
        { name: "Sonstiges", value: 40 },
      ]}
    />
  ),
};

/** Above a list that names the parts and their amounts: thin, without a legend. */
export const InAList: Story = {
  name: "In a list",
  parameters: { visual: { viewport: { width: 520, height: 320 } } },
  render: () => (
    <Card className="w-[28rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Rechnungen im November
        </Heading>
      </CardBar>
      <div className="flex flex-col gap-4 px-5 py-4">
        <SegmentedBar label="Rechnungen nach Stand" data={invoices} format={euro} legend={false} />
        <ul className="flex flex-col divide-y divide-hairline text-control">
          {invoices.map((item, index) => (
            <li key={item.name} className="flex items-center gap-2 py-2">
              <SeriesSwatch color={seriesColorAt(index)} />
              <span className="text-fg-body">{item.name}</span>
              <span className="ml-auto text-fg tabular-nums">
                {item.value.toLocaleString("de-DE")} €
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  ),
};

const dollar = { style: "currency", currency: "USD" } as const;
const costs: SegmentedBarItem[] = [
  { name: "Claude", value: 148.2, color: 3 },
  { name: "Supabase", value: 37.9, color: 5 },
  { name: "CloudFront", value: 31.4, color: 1 },
  { name: "Sonstige", value: 24.6, color: "muted" },
];

/**
 * Parts with an identity of their own name their colour: a service wears the series colour
 * nearest its brand wherever it stands, and the remainder is the grey, last. Tall, each share
 * is printed in the text that reads on its fill.
 */
export const NamedColours: Story = {
  name: "Named colours",
  parameters: { visual: { viewport: { width: 620, height: 260 } } },
  render: () => (
    <div className="flex w-[34rem] max-w-full flex-col gap-8">
      <SegmentedBar label="Kosten nach Dienst" size="tall" data={costs} format={dollar} />
      <SegmentedBar label="Kosten nach Dienst" data={costs} format={dollar} legend={false} />
    </div>
  ),
};

const months: SegmentedBarItem[][] = [
  invoices,
  [
    { name: "Bezahlt", value: 52_800 },
    { name: "Offen", value: 6_100 },
    { name: "Überfällig", value: 900 },
  ],
];

/** When the parts change, the cuts between them glide to their new places. */
export const Change: Story = {
  parameters: {
    visual: {
      viewport: { width: 620, height: 240 },
      motion: [{ name: "month", click: '[data-step="month"]' }],
    },
  },
  render: function Render() {
    const [month, setMonth] = useState(0);
    return (
      <div className="flex w-[34rem] max-w-full flex-col gap-5">
        <SegmentedBar
          label="Rechnungen nach Stand"
          size="tall"
          data={months[month]!}
          format={euro}
        />
        <Button
          variant="secondary"
          size="sm"
          resize
          className="self-start"
          data-step="month"
          onClick={() => setMonth(1 - month)}
        >
          {month === 0 ? "Dezember zeigen" : "November zeigen"}
        </Button>
      </div>
    );
  },
};

/**
 * As a test: pointing at a part quiets the others, and leaving the bar brings them back, also
 * where the caller listens for the pointer leaving.
 */
export const Pointing: Story = {
  render: () => (
    <SegmentedBar
      className="w-[34rem] max-w-full"
      label="Rechnungen nach Stand"
      data={invoices}
      format={euro}
      onPointerLeave={(event) => {
        event.currentTarget.dataset.left = "";
      }}
    />
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const bar = canvasElement.querySelector<HTMLElement>('[data-slot="segmented-bar"]')!;
    const parts = () => [...bar.querySelectorAll<HTMLElement>('[role="img"] > div > div')];
    const quiet = () => bar.querySelectorAll("[data-quiet]");

    await step("Pointing at a part quiets the other two", async () => {
      await expect(parts()).toHaveLength(3);
      await userEvent.hover(parts()[0]!);
      await waitFor(() => expect(quiet()).toHaveLength(2));
      await expect(parts()[0]).not.toHaveAttribute("data-quiet");
    });

    await step("Leaving the bar brings them back, and the caller hears it", async () => {
      await userEvent.unhover(parts()[0]!);
      await waitFor(() => expect(quiet()).toHaveLength(0));
      await expect(bar).toHaveAttribute("data-left");
    });
  },
};
