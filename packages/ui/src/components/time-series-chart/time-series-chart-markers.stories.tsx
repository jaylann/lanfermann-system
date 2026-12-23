import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Card, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { StatTab, StatTabsList } from "@/components/stat/stat-tabs";
import { Tabs } from "@/components/tabs/tabs";
import { pointLabel, toTime } from "@/internal/chart/time";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

import {
  everyDeploy,
  milestones,
  shownOf,
  type VisitorDay,
  visitorDays,
} from "./marker-story-data";
import { TimeSeriesChart, type TimeSeriesChartProps } from "./time-series-chart";

const MARK = '[data-slot="time-series-chart-flag"]';

const meta = {
  title: "Components/TimeSeriesChartMarkers",
  component: TimeSeriesChart,
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 1000, height: 460 },
      target: `${MARK}[data-mark="67"]:visible`,
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const quarter = visitorDays(90);

/**
 * The figures of a range over its chart, as a dashboard has them: they roll to the day that is
 * read, so the chart has no readout of its own, and its marks say what happened.
 */
function Visitors({
  data = quarter,
  className,
  ...chart
}: Partial<TimeSeriesChartProps<VisitorDay>>) {
  const [active, setActive] = useState<VisitorDay | null>(null);
  const total = data.reduce((sum, { besucher }) => sum + besucher, 0);
  const before = data.reduce((sum, { davor }) => sum + davor, 0);
  return (
    <Card className={cn("max-w-[60rem]", className)}>
      <CardContent className="@container flex flex-col gap-5">
        <Tabs defaultValue="besucher">
          <StatTabsList layout="container" aria-label="Kennzahlen">
            <StatTab
              value="besucher"
              label="Besucher"
              change={<span>Davor {formatNumber(active?.davor ?? before)}</span>}
            >
              <RollingNumber value={active?.besucher ?? total} />
            </StatTab>
          </StatTabsList>
        </Tabs>
        <div className="flex flex-col gap-3">
          <Heading level={2} size="label">
            {active ? pointLabel(toTime(active.tag), "day") : "Besucher pro Tag"}
          </Heading>
          <TimeSeriesChart
            label="Besucher pro Tag"
            data={data}
            x="tag"
            series={[{ key: "besucher", label: "Besucher" }]}
            variant="area"
            tone="accent"
            height={200}
            readout={false}
            markers={milestones}
            onActiveChange={(point) => setActive(point?.row ?? null)}
            {...chart}
          />
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Three months of an app's website: a mark says at rest what kind of thing happened, and days whose
 * marks would touch share one. Pointing at one lights its days and names what happened.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "reach", hover: `${MARK}[data-mark="67"]:visible` },
        { name: "several", hover: `${MARK}[data-mark="73 75"]:visible` },
        { name: "press", press: `${MARK}[data-mark="67"]:visible` },
      ],
    },
  },
  render: () => <Visitors />,
};

/** The crowded case: with a mark for every deploy, the caller's first ones lend theirs a symbol. */
export const EveryDeploy: Story = {
  name: "Every deploy",
  render: () => <Visitors markers={everyDeploy} />,
};

/** Four weeks: the days stand further apart, and fewer share a mark. */
export const FourWeeks: Story = {
  name: "Four weeks",
  render: () => <Visitors data={visitorDays(28)} />,
};

/** With the chart's own readout and in the text colour, whose light is a shade of grey. */
export const WithValues: Story = {
  name: "With values",
  parameters: {
    visual: { motion: [{ name: "reach", hover: `${MARK}[data-mark="67"]:visible` }] },
  },
  render: () => (
    <TimeSeriesChart
      className="max-w-[60rem]"
      label="Besucher pro Tag"
      data={quarter}
      x="tag"
      series={[
        { key: "besucher", label: "Besucher" },
        { key: "davor", label: "Davor", kind: "comparison" },
      ]}
      markers={milestones}
    />
  ),
};

/** On a phone what a mark says stands over the chart, so its day stays in sight. */
export const OnAPhone: Story = {
  name: "On a phone",
  parameters: { visual: { viewport: { width: 390, height: 460 } } },
  render: () => <Visitors />,
};

/** What each way of reaching a mark lights and says. */
export const Read: Story = {
  name: "Read, by pointer, finger and keys",
  render: () => <Visitors />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Besucher pro Tag/ });
    const sheet = () =>
      canvasElement.querySelector('[data-shown] [data-slot="chart-readout"]')?.textContent ?? "";
    const marks = () => shownOf(canvasElement, "time-series-chart-flag");
    const markOf = (day: number) =>
      marks().find((mark) => mark.dataset.mark!.split(" ").includes(String(day)))!;
    const litDays = () => [...plot.querySelectorAll('[data-marked][data-active="true"]')].length;
    const place = (day: number) => {
      const box = plot.getBoundingClientRect();
      return { clientX: box.left + (day / 89) * box.width, clientY: box.top + 100 };
    };

    await step("Every marked day stands on one mark, and none on two", async () => {
      const days = marks().flatMap((mark) => mark.dataset.mark!.split(" "));
      await expect(new Set(days).size).toBe(days.length);
      await expect(days.length).toBe(plot.querySelectorAll("[data-marked]").length);
    });

    await step("A mark of one day lights it and names what happened", async () => {
      await userEvent.hover(markOf(67));
      await waitFor(() => expect(sheet()).toContain("Mo., 30. Nov."));
      await expect(sheet()).toContain("Fast alles in die Wallet legen · Presse");
      await expect(markOf(67)).toHaveAttribute("data-lit");
      await waitFor(() => expect(litDays()).toBe(1));
    });

    await step("A mark of several names each of them with its own", async () => {
      const mark = markOf(75);
      const days = mark.dataset.mark!.split(" ").length;
      await expect(days).toBeGreaterThan(1);
      await userEvent.hover(mark);
      await waitFor(() => expect(sheet()).toContain("So., 6. Dez."));
      await expect(sheet()).toContain("Di., 8. Dez.");
      await waitFor(() => expect(litDays()).toBe(days));
    });

    await step("In the plot the pointer reads the one day under it", async () => {
      await userEvent.pointer({ target: plot, coords: place(75) });
      await waitFor(() => expect(sheet()).toContain("Di., 8. Dez."));
      await expect(sheet()).not.toContain("So., 6. Dez.");
      await expect(markOf(75)).toHaveAttribute("data-lit");
      await waitFor(() => expect(litDays()).toBe(1));
    });

    await step("A day nothing happened on says nothing here", async () => {
      await userEvent.pointer({ target: plot, coords: place(55) });
      await waitFor(() => expect(sheet()).toBe(""));
      await expect(marks().some((mark) => mark.dataset.lit !== undefined)).toBe(false);
      await userEvent.unhover(plot);
    });

    const touch = (type: string, target: Element) =>
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          pointerId: 5,
          pointerType: "touch",
          clientX: target.getBoundingClientRect().left + 4,
          clientY: target.getBoundingClientRect().top + 4,
        }),
      );

    // Down and up are two events of their own, however short the tap.
    const tap = async (target: Element) => {
      touch("pointerdown", target);
      await new Promise(requestAnimationFrame);
      touch("pointerup", target);
      await new Promise(requestAnimationFrame);
    };

    await step(
      "A tapped mark stays read as the finger lifts, and goes at the next touch",
      async () => {
        await tap(markOf(67));
        await waitFor(() => expect(sheet()).toContain("Mo., 30. Nov."));
        touch("pointerdown", canvasElement);
        await waitFor(() => expect(sheet()).toBe(""));
      },
    );

    await step("A second tap on it lets it go as well", async () => {
      await tap(markOf(67));
      await waitFor(() => expect(sheet()).toContain("Mo., 30. Nov."));
      await tap(markOf(67));
      await waitFor(() => expect(sheet()).toBe(""));
    });

    await step("The keys light a mark on its day and say it, its kind first", async () => {
      plot.focus();
      await userEvent.keyboard("{End}{ArrowLeft>3/}");
      await waitFor(() => expect(sheet()).toContain("Sa., 19. Dez."));
      await expect(markOf(86)).toHaveAttribute("data-lit");
      await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
        /Ereignisse: Start: Neue Startseite mit Beispielpässen online, /,
      );
    });
  },
};
