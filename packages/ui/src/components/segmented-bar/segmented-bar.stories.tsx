import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Ground } from "@/components/ground/ground";
import { Heading } from "@/components/heading/heading";
import { SeriesSwatch } from "@/components/series-swatch/series-swatch";
import { seriesColorAt } from "@/internal/chart/series-color";
import { paintedUnder } from "@/internal/painted-under";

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

const renewals: SegmentedBarItem[] = [
  { name: "Diesen Monat", value: 21 },
  { name: "Dieses Jahr", value: 14 },
  { name: "Später", value: 9 },
];

/** Ordered parts in two to six steps: the whole way down, whatever their number. */
const inOrder: Record<number, SegmentedBarItem[]> = {
  2: [
    { name: "Bald", value: 26 },
    { name: "Später", value: 18 },
  ],
  3: renewals,
  4: [
    { name: "Diese Woche", value: 12 },
    { name: "Diesen Monat", value: 15 },
    { name: "Dieses Jahr", value: 11 },
    { name: "Später", value: 9 },
  ],
  5: [
    { name: "Heute", value: 8 },
    { name: "Diese Woche", value: 11 },
    { name: "Diesen Monat", value: 12 },
    { name: "Dieses Jahr", value: 10 },
    { name: "Später", value: 9 },
  ],
  6: [
    { name: "Heute", value: 8 },
    { name: "Diese Woche", value: 11 },
    { name: "Diesen Monat", value: 12 },
    { name: "Dieses Quartal", value: 9 },
    { name: "Dieses Jahr", value: 10 },
    { name: "Später", value: 8 },
  ],
};

/**
 * Parts that follow one another, in one colour of falling strength: contracts by when they end.
 * Tall, each share is printed in the text that reads on its step.
 */
export const Ordered: Story = {
  parameters: {
    visual: {
      viewport: { width: 620, height: 260 },
      // The name of the last part: what stays when the palest one is pointed at.
      target: '[data-slot="segmented-bar"] li:last-child',
      motion: [{ name: "pointing", hover: '[data-slot="segmented-bar"] li:last-child' }],
    },
  },
  render: () => (
    <div className="flex w-[34rem] max-w-full flex-col gap-8">
      <SegmentedBar
        label="Verträge nach Ende"
        size="tall"
        scale="ordered"
        data={renewals}
        // So that the strip shows the parts step back, and not the bar being drawn.
        drawIn={false}
      />
      <SegmentedBar label="Verträge nach Ende" scale="ordered" data={renewals} drawIn={false} />
    </div>
  ),
};

/** Two to six of them. The first is always the full accent, the last still stands off the page. */
export const OrderedCounts: Story = {
  name: "Ordered, two to six",
  parameters: { visual: { viewport: { width: 700, height: 640 } } },
  render: () => (
    <div className="flex w-[40rem] max-w-full flex-col gap-8">
      {[2, 3, 4, 5, 6].map((count) => (
        <div key={count} className="flex flex-col gap-3">
          <SegmentedBar
            label={`Verträge nach Ende, ${count} Teile`}
            scale="ordered"
            legend={false}
            data={inOrder[count]!}
          />
          <SegmentedBar
            label={`Verträge nach Ende, ${count} Teile`}
            size="tall"
            scale="ordered"
            data={inOrder[count]!}
          />
        </div>
      ))}
    </div>
  ),
};

/**
 * Above a list the page writes itself: how many instead of which share. Each row says its place
 * among the parts, and its square wears the step that part has in the bar. A part of nought is in
 * the list, and the others keep their steps.
 */
export const OrderedInAList: Story = {
  name: "Ordered, in a list",
  parameters: { visual: { viewport: { width: 520, height: 360 } } },
  render: () => {
    const contracts = [...renewals.slice(0, 2), { name: "In zwei Jahren", value: 0 }, renewals[2]!];
    return (
      <Card className="w-[28rem] max-w-full">
        <CardBar>
          <Heading level={2} size="label">
            Verträge nach Ende
          </Heading>
        </CardBar>
        <div className="flex flex-col gap-4 px-5 py-4">
          <SegmentedBar
            label="Verträge nach Ende"
            scale="ordered"
            data={contracts}
            legend={false}
          />
          <ul className="flex flex-col divide-y divide-hairline text-control">
            {contracts.map((item, index) => (
              <li key={item.name} className="flex items-center gap-2 py-2">
                <SeriesSwatch step={index + 1} of={contracts.length} />
                <span className="text-fg-body">{item.name}</span>
                <span className="ml-auto text-fg tabular-nums">{item.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>
    );
  },
};

const sixOn = (place: string) => (
  <SegmentedBar label={`Verträge, ${place}`} size="tall" scale="ordered" data={inOrder[6]!} />
);

/** The steps go towards what the bar stands on: the page, a card, a ground of its own. */
const Places = () => (
  <div className="flex w-[40rem] max-w-full flex-col gap-4">
    {sixOn("Seite")}
    <Card>
      <CardContent>{sixOn("Karte")}</CardContent>
    </Card>
    {(["light", "dark"] as const).map((mode) =>
      (["paper", "tint", "ink", "indigo"] as const).map((ground) => (
        <Ground key={`${ground} ${mode}`} ground={ground} mode={mode} className="rounded-lg p-4">
          {sixOn(`${ground} ${mode}`)}
        </Ground>
      )),
    )}
  </div>
);

export const OrderedSurfaces: Story = {
  name: "Ordered, on every ground",
  parameters: { visual: { viewport: { width: 700, height: 1420 } } },
  render: () => <Places />,
};

/** Pointing at the name of a part of nought leaves the bar as it is, as a test. */
export const OrderedNought: Story = {
  name: "Ordered, pointing at nought",
  render: () => (
    <SegmentedBar
      label="Verträge nach Ende"
      scale="ordered"
      data={[renewals[0]!, { name: "In zwei Jahren", value: 0 }, renewals[2]!]}
    />
  ),
  play: async ({ canvasElement, userEvent }) => {
    const names = [...canvasElement.querySelectorAll("li")];
    const quiet = () => canvasElement.querySelectorAll("[data-quiet]");
    await userEvent.hover(names[2]!);
    await waitFor(() => expect(quiet()).toHaveLength(1));
    await userEvent.hover(names[1]!);
    await waitFor(() => expect(quiet()).toHaveLength(0));
    // Names that step back are pale by design, which the check for contrast would report.
    await userEvent.unhover(canvasElement.querySelector('[data-slot="segmented-bar"]')!);
    await waitFor(() => expect(names[0]).not.toHaveClass("opacity-50"));
  },
};

/** A colour as the browser paints it: red, green and blue from 0 to 255. */
function painted(colour: string): [number, number, number] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 1, 1);
  const [red, green, blue] = pen.getImageData(0, 0, 1, 1).data;
  return [red!, green!, blue!];
}

function contrast(one: string, other: string): number {
  const [light, dark] = [one, other]
    .map((colour) => {
      const [red, green, blue] = painted(colour).map((channel) => {
        const part = channel / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
    })
    .sort((a, b) => b - a);
  return (light! + 0.05) / (dark! + 0.05);
}

/** The parts of a bar that are drawn. */
const partsOf = (bar: Element) => [
  ...bar.querySelectorAll<HTMLElement>('[role="img"] > div > div'),
];

/**
 * As a test, on every ground in both modes: each share reads on its step, the steps fall towards
 * the surface that is painted under the bar. On the page, a part that steps back stays readable
 * while the palest one is pointed at (`tokens.test.ts` holds that for every ground).
 */
export const OrderedReads: Story = {
  name: "Ordered, as a test",
  render: () => <Places />,
  play: async ({ canvasElement, userEvent, step }) => {
    const bars = [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="segmented-bar"]')];
    const fill = (part: Element) => getComputedStyle(part).backgroundColor;
    const text = (part: Element) => getComputedStyle(part.firstElementChild!).color;
    await expect(bars).toHaveLength(10);

    for (const bar of bars) {
      const place = bar.querySelector('[role="img"]')!.getAttribute("aria-label")!.split(":")[0]!;
      await step(place, async () => {
        const parts = partsOf(bar);
        const below = paintedUnder(bar);
        await expect(parts).toHaveLength(6);
        for (const part of parts) {
          await expect(contrast(text(part), fill(part))).toBeGreaterThanOrEqual(4.5);
        }
        const away = parts.map((part) => contrast(fill(part), below));
        await expect(away).toEqual([...away].sort((a, b) => b - a));
        await expect(away.at(-1)).toBeGreaterThan(1.2);
      });
    }

    await step("Pointing at the palest part leaves it the strongest", async () => {
      const [bar] = bars;
      const parts = partsOf(bar!);
      const last = parts.at(-1)!;
      const own = fill(last);
      await userEvent.hover(last);
      await waitFor(() => expect(bar!.querySelectorAll("[data-quiet]")).toHaveLength(5));
      const below = paintedUnder(bar!);
      await waitFor(async () => {
        for (const part of parts.slice(0, -1)) {
          await expect(contrast(fill(part), below)).toBeLessThan(contrast(own, below));
          await expect(contrast(text(part), fill(part))).toBeGreaterThanOrEqual(4.5);
        }
      });
      await expect(fill(last)).toBe(own);
      await userEvent.unhover(last);
      await waitFor(() => expect(bar!.querySelectorAll("[data-quiet]")).toHaveLength(0));
    });
  },
};
