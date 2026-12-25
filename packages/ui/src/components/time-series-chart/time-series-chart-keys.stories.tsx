import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";

import { TimeSeriesChart, type TimeSeriesChartProps } from "./time-series-chart";
import { TimeSeriesChartGroup } from "./time-series-chart-group";

const meta = {
  title: "Components/TimeSeriesChartKeys",
  component: TimeSeriesChart,
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 760, height: 420 },
      target: '[data-slot="time-series-chart-plot"]',
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type Day = {
  tag: string;
  suche: number | null;
  karte: number | null;
  vorher: number | null;
  zu?: boolean;
};

/** 28 October 2026 to 23 December: the search is known up to 18 November, the map a day less. */
const TODAY = 21;
const days: Day[] = Array.from({ length: TODAY + 36 }, (_, index) => ({
  tag: new Date(Date.UTC(2026, 9, 28 + index)).toISOString().slice(0, 10),
  // The source had nothing to say on 14 November.
  suche: index > TODAY || index === 17 ? null : 30 + index + ((index * 7) % 5),
  karte: index >= TODAY ? null : 12 + ((index * 5) % 7),
  vorher: 24 + ((index * 3) % 8),
}));

const search = { key: "suche", label: "Anfragen über die Suche" } as const;
const maps = { key: "karte", label: "Anfragen über die Karte" } as const;
const before = { key: "vorher", label: "Jahr davor", kind: "comparison" } as const;

function Requests({ label, ...props }: Partial<TimeSeriesChartProps<Day>> & { label: string }) {
  return (
    <Card>
      <CardBar>
        <Heading level={2} size="label">
          {label}
        </Heading>
      </CardBar>
      <CardContent className="px-5 py-4">
        <TimeSeriesChart
          label={label}
          data={days}
          x="tag"
          series={[search]}
          height={240}
          drawIn={false}
          {...props}
        />
      </CardContent>
    </Card>
  );
}

type Play = NonNullable<Story["play"]>;

const readoutOf = (root: Element) => root.querySelector('[data-slot="chart-readout"]');

/** Leaves the chart and comes back to it with each arrow: both stand on `day` first. */
const firstArrows =
  (day: string): Play =>
  async ({ canvasElement, userEvent, step }) => {
    // Past the keys of the legend, where there are some.
    const plot = canvasElement.querySelector('[data-slot="time-series-chart-plot"]');
    while (document.activeElement !== plot) await userEvent.tab();
    for (const key of ["ArrowRight", "ArrowLeft"])
      await step(`${key} first stands on ${day}`, async () => {
        await userEvent.keyboard(`{${key}}`);
        await waitFor(() => expect(readoutOf(canvasElement)).toHaveTextContent(day));
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(canvasElement.querySelector("[data-shown]")).toBeNull());
      });
  };

/**
 * A target five weeks ahead and no estimate: the first arrow stands on the last measured day, not on
 * the empty one of the target. From there the arrows walk on both ways; Home and End keep to the
 * picture's ends.
 */
export const TargetAhead: Story = {
  name: "Target ahead",
  render: () => (
    <Requests label="Anfragen pro Tag" target={{ value: 60, label: "Ziel" }} distance />
  ),
  play: async (context) => {
    const { canvasElement, userEvent, step } = context;
    const readout = () => readoutOf(canvasElement);
    const said = () => canvasElement.querySelector('[aria-live="polite"]');
    await firstArrows("18. Nov.")(context);
    await step("It is said with its value", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/18\. Nov\..*Suche 53/));
    });
    await step("The next one goes on into the days ahead, and back over a gap", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(readout()).toHaveTextContent("19. Nov."));
      await userEvent.keyboard("{ArrowLeft>5/}");
      await waitFor(() => expect(readout()).toHaveTextContent("14. Nov."));
    });
    await step("Home and End go to the ends of the picture", async () => {
      await userEvent.keyboard("{End}");
      await waitFor(() => expect(readout()).toHaveTextContent("23. Dez."));
      await userEvent.keyboard("{Home}");
      await waitFor(() => expect(readout()).toHaveTextContent("28. Okt."));
    });
  },
};

/** As a test: of several lines the last to end counts, and the year before, which runs on, does not. */
export const SeveralSeries: Story = {
  name: "Several series",
  render: () => <Requests label="Anfragen nach Quelle" series={[maps, search, before]} />,
  play: firstArrows("18. Nov."),
};

/** As a test: with nothing measured the first arrow stands on the last day, as it always did. */
export const NothingMeasured: Story = {
  name: "Nothing measured",
  render: () => (
    <Requests
      label="Anfragen im neuen Jahr"
      data={days.map((day) => ({ ...day, suche: null, karte: null }))}
      series={[search, maps]}
      target={{ value: 60, label: "Ziel" }}
      max={80}
    />
  ),
  play: firstArrows("23. Dez."),
};

/** As a test: days known to be closed, today's and some ahead, do not hold it. */
export const ClosedDays: Story = {
  name: "Closed days",
  render: () => (
    <Requests
      label="Anfragen an Öffnungstagen"
      data={days.map((day, index) => ({
        ...day,
        suche: index === TODAY ? null : day.suche,
        zu: index === TODAY || index === TODAY + 5 || index === TODAY + 6,
      }))}
      series={[{ ...search, quiet: "zu" }]}
      target={{ value: 60, label: "Ziel" }}
    />
  ),
  play: firstArrows("17. Nov."),
};

/** As a test: with its own line switched off in the legend, it is the last day of what is left. */
export const SwitchedOff: Story = {
  name: "Switched off",
  render: () => <Requests label="Anfragen im Vergleich" series={[search, before]} />,
  play: async (context) => {
    const { canvas, userEvent } = context;
    await userEvent.click(canvas.getByRole("button", { name: /über die Suche/ }));
    await firstArrows("23. Dez.")(context);
  },
};

/**
 * As a test: in a group it is the last day any of its charts has a figure of its own, also beside one
 * that has only a year to compare with.
 */
export const InAGroup: Story = {
  name: "In a group",
  render: () => (
    <Card className="p-5">
      <TimeSeriesChartGroup label="Anfragen">
        <TimeSeriesChart label="Suche" data={days} x="tag" series={[search]} />
        <TimeSeriesChart label="Karte" data={days} x="tag" series={[maps, before]} />
        <TimeSeriesChart label="Jahr davor" data={days} x="tag" series={[before]} />
      </TimeSeriesChartGroup>
    </Card>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const said = () => canvasElement.querySelector('[aria-live="polite"]');
    await userEvent.tab();
    for (const key of ["ArrowRight", "ArrowLeft"])
      await step(`${key} first stands on 18 November`, async () => {
        await userEvent.keyboard(`{${key}}`);
        await waitFor(() => expect(said()).toHaveTextContent(/18\. Nov\./));
        await userEvent.keyboard("{Escape}");
      });
    await step("End goes to the end of the picture", async () => {
      await userEvent.keyboard("{End}");
      await waitFor(() => expect(said()).toHaveTextContent(/23\. Dez\./));
    });
  },
};
