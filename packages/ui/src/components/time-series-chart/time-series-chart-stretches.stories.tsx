import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";

import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { MaskProvider } from "@/components/masked/mask-context";

import { allOf, happened, manyWays, type OrderWay, quietWays, ways } from "./story-lanes";
import { TimeSeriesChart } from "./time-series-chart";
import { TimeSeriesChartGroup, type TimeSeriesChartGroupProps } from "./time-series-chart-group";

const GROUP = '[data-slot="time-series-chart-group-plot"]';
const CHIP = '[data-slot="time-series-chart-stretch"]';

const meta = {
  title: "Components/TimeSeriesChartStretches",
  component: TimeSeriesChartGroup,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1240, height: 972 }, target: `${CHIP}[data-stretch="2"]:visible` },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const orders = [
  { key: "bestellungen", label: "Bestellungen", usual: "ueblich", unusual: "auffaellig" },
] as const;

/** Lanes of orders, one a way, with all of them together over them where there are several. */
function Lanes({
  of = ways,
  ...props
}: Partial<TimeSeriesChartGroupProps> & { of?: readonly OrderWay[] }) {
  return (
    <TimeSeriesChartGroup label="Bestellungen nach Weg" stretches={happened} {...props}>
      {of.length > 1 && (
        <TimeSeriesChart total label="Alle Wege" data={allOf(of).weeks} x="woche" series={orders} />
      )}
      {of.map(({ name, weeks }) => (
        <TimeSeriesChart key={name} label={name} data={weeks} x="woche" series={orders} />
      ))}
    </TimeSeriesChartGroup>
  );
}

function Orders({
  title = "Bestellungen nach Weg",
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardBar>
        <Heading level={2} size="label">
          {title}
        </Heading>
        <span className="text-sm text-fg-muted">Pro Woche, 3. Nov. 2025 bis 27. Sept. 2026</span>
      </CardBar>
      <div className="px-5 py-5">{children}</div>
    </Card>
  );
}

/**
 * Which way in was unusual, when, and what happened then: each way is held against its usual level,
 * and in colour only where chance does not explain it. A chip over the first plot and a row under the
 * charts stand for each stretch. Two of them nobody noted anything for, and the list says so.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "press", click: `${CHIP}[data-stretch="2"]:visible` },
        { name: "point", hover: `${CHIP}[data-stretch="4"]:visible` },
        { name: "read", hover: GROUP },
      ],
    },
  },
  render: () => (
    <Orders>
      <Lanes />
    </Orders>
  ),
};

/** A stretch that is pressed stays: one outline through every lane, and beside each what it had. */
export const Pressed: Story = {
  render: () => (
    <Orders>
      <Lanes defaultStretch={2} />
    </Orders>
  ),
};

/** Indigo for more in place of the green, with a stretch pressed, whose outline is Indigo too. */
export const Accent: Story = {
  render: () => (
    <Orders>
      <Lanes colors="accent" defaultStretch={6} />
    </Orders>
  ),
};

/** Narrow, the list stands right under the first lane, whose chips it explains. */
export const OnAPhone: Story = {
  name: "On a phone",
  parameters: { visual: { viewport: { width: 390, height: 1560 } } },
  render: () => (
    <Orders>
      <Lanes />
    </Orders>
  ),
};

/** The same with a stretch pressed: its outline goes through every lane by itself. */
export const PressedOnAPhone: Story = {
  name: "Pressed on a phone",
  parameters: { visual: { viewport: { width: 390, height: 1560 } } },
  render: () => (
    <Orders>
      <Lanes defaultStretch={2} />
    </Orders>
  ),
};

/**
 * Nine ways with long names. One brought nothing, which is a line on nought; one was not counted for
 * six weeks, which is a gap. A row names three ways, and the others open from it.
 */
export const ManyWays: Story = {
  name: "Many ways",
  parameters: { visual: { viewport: { width: 1240, height: 1730 } } },
  render: () => (
    <Orders>
      <Lanes of={manyWays} />
    </Orders>
  ),
};

/** One way by itself needs no sum, and no name in the list. */
export const OneWay: Story = {
  name: "One way",
  parameters: { visual: { viewport: { width: 1240, height: 560 } } },
  render: () => (
    <Orders title="Bestellungen über die Suche">
      <Lanes of={ways.slice(0, 1)} label="Bestellungen über die Suche" />
    </Orders>
  ),
};

/** Nothing stood out: the same lanes, all in the grey of the usual, and nothing to press. */
export const QuietYear: Story = {
  name: "Quiet year",
  parameters: { visual: { viewport: { width: 1240, height: 720 } } },
  render: () => (
    <Orders>
      <Lanes of={quietWays} stretches={[]} />
    </Orders>
  ),
};

/** The figures are hidden: which way rose and which fell stays, how much does not. */
export const Hidden: Story = {
  name: "Masked",
  render: () => (
    <MaskProvider masked>
      <Orders>
        <Lanes defaultStretch={2} />
      </Orders>
    </MaskProvider>
  ),
};

/** Nothing was counted at all. */
export const WithoutData: Story = {
  name: "Without data",
  parameters: { visual: { viewport: { width: 1240, height: 440 } } },
  render: () => (
    <Orders>
      <Lanes of={ways.slice(0, 2).map(({ name }) => ({ name, weeks: [] }))} />
    </Orders>
  ),
};
