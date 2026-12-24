import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { shownOf } from "@/components/time-series-chart/story-markers";
import { cn } from "@/lib/cn";

import {
  asEver,
  happened,
  inOneSpan,
  launch,
  passed,
  stillRising,
  type UsualDay,
  visits,
} from "./story-usual";
import { TimeSeriesChart, type TimeSeriesChartProps } from "./time-series-chart";

const PLOT = '[data-slot="time-series-chart-plot"]';

const meta = {
  title: "Components/TimeSeriesChartUsual",
  component: TimeSeriesChart,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1000, height: 440 }, target: PLOT },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** One figure's course against its usual level, as it stands in a pane beside a page. */
function Visits({ className, ...chart }: Partial<TimeSeriesChartProps<UsualDay>>) {
  return (
    <Card className={cn("max-w-[56rem]", className)}>
      <CardBar>
        <Heading level={2} size="label">
          Besuche pro Tag
        </Heading>
      </CardBar>
      <CardContent>
        <TimeSeriesChart
          label="Besuche pro Tag"
          data={visits}
          x="tag"
          series={[{ key: "besuche", label: "Besuche", usual: "ueblich", unusual: "auffaellig" }]}
          format={{ maximumFractionDigits: 0 }}
          markers={happened}
          height={200}
          {...chart}
        />
      </CardContent>
    </Card>
  );
}

/** A rise, two days nobody counted, and a fall, each with what happened then on its days. */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [{ name: "reach", hover: PLOT }],
    },
  },
  render: () => <Visits />,
};

/** The rise still runs, and today is still being counted: its line goes on to the end, dotted there. */
export const StillRising: Story = {
  name: "Still rising",
  render: () => <Visits data={stillRising} markers={undefined} incomplete />,
};

/** Nothing stood out: the key names the lines themselves. */
export const AsEver: Story = {
  name: "As ever",
  render: () => <Visits data={asEver} markers={undefined} />,
};

/** Its first day, ten times any other, stands whole at the head, and the weeks keep their shape. */
export const Launch: Story = {
  render: () => <Visits data={launch} markers={undefined} />,
};

/** With the lines of every chart's axis, for a pane that is read for its values. */
export const EveryLine: Story = {
  name: "Every line of the axis",
  render: () => <Visits step={200} />,
};

/** In the colours of a page that keeps to one hue. */
export const Accent: Story = {
  render: () => <Visits colors="accent" />,
};

/** In a narrow pane. */
export const Narrow: Story = {
  parameters: { visual: { viewport: { width: 368, height: 440 } } },
  render: () => <Visits className="w-84" />,
};

/** Its figures hidden: what lies beyond the usual keeps its sign. */
export const Hidden: Story = { render: () => <Visits masked /> };

/** What a day had, what is usual on it, and the difference of the two as they are written. */
export const Keyboard: Story = {
  render: () => <Visits />,
  play: async ({ canvasElement, userEvent, step }) => {
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    const said = canvasElement.querySelector('[aria-live="polite"]');
    await userEvent.tab();

    await step("An ordinary day has its usual beside it, and no difference", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(readout()).toHaveTextContent("15. Nov."));
      await expect(readout()).toHaveTextContent(/\d+\s*üblich/);
      await expect(readout()).not.toHaveTextContent("gegenüber üblich");
    });

    await step("A day of the rise says how far it lay beyond it", async () => {
      await userEvent.keyboard("{Home}");
      await waitFor(() => expect(readout()).toHaveTextContent("24. Aug."));
      await expect(readout()).not.toHaveTextContent("üblich");
      for (let day = 0; day < 31; day++) await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(readout()).toHaveTextContent("24. Sept."));
      await expect(readout()).toHaveTextContent(/521\s*Besuche/);
      await expect(readout()).toHaveTextContent(/132\s*üblich/);
      await expect(readout()).toHaveTextContent(/\+389\s*gegenüber üblich/);
      await expect(said).toHaveTextContent(
        "Besuche 521, üblich 132, gegenüber üblich +389. Ereignisse: Presse: Beitrag im Regionalradio",
      );
    });
  },
};

const chips = (canvasElement: HTMLElement) => shownOf(canvasElement, "time-series-chart-flag");

/** Five days under one span share a chip in a narrow chart: its list says the span once, at the top. */
export const OneSpanOverAll: Story = {
  name: "One span over all days",
  parameters: { visual: { viewport: { width: 472, height: 560 } } },
  render: () => <Visits className="w-110" markers={inOneSpan} />,
  play: async ({ canvasElement, userEvent }) => {
    const chip = chips(canvasElement).find(({ dataset }) => dataset.mark?.includes(" "))!;
    await userEvent.click(chip);
    const sheet = await waitFor(() => {
      const open = document.querySelector('[role="dialog"][aria-label="Ereignisse"]');
      if (!open) throw new Error("closed");
      return open;
    });
    await expect(sheet.textContent?.split("Herbstferien im ganzen Land")).toHaveLength(2);
    await expect(sheet.textContent?.trim()).toMatch(/^Herbstferien/);
  },
};

/** The last day of a course nobody estimates further may be weeks ago: it is named by its date. */
export const EndedWeeksAgo: Story = {
  name: "Ended weeks ago",
  render: () => (
    <Visits
      data={passed}
      markers={undefined}
      series={[{ key: "besuche", label: "Besuche" }]}
      passing={{ key: "ueblich", label: "nach dem Radiobeitrag" }}
    />
  ),
};
