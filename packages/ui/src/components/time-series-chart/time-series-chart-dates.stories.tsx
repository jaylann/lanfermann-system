import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { LocaleProvider } from "@/locale/locale";

import { TimeSeriesChart } from "./time-series-chart";
import { TimeSeriesChartGroup } from "./time-series-chart-group";

const meta = {
  title: "Components/TimeSeriesChartDates",
  component: TimeSeriesChart,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1140, height: 740 } },
  },
} satisfies Meta<typeof TimeSeriesChart>;

export default meta;
type Story = StoryObj;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Invented: the orders of a shop, so many moments `every` so often. */
const orders = (first: string, count: number, every: number) =>
  Array.from({ length: count }, (_, index) => ({
    am: new Date(new Date(first).getTime() + index * every),
    bestellungen: Math.round(42 + 14 * Math.sin(index / 2.6) + ((index * 7) % 9)),
  }));

const ranges = [
  // Its 1st and 15th are one mark, and its 5th, 10th, 15th … too many for a phone.
  { name: "Ein Monat", data: orders("2026-11-02T00:00", 29, DAY) },
  { name: "Fünf Wochen", data: orders("2026-08-29T00:00", 35, DAY) },
  { name: "Zwei Tage nach Stunden", data: orders("2026-11-13T07:00", 48, HOUR) },
  { name: "Zwölf Wochen über Neujahr", data: orders("2026-11-02T00:00", 12, 7 * DAY) },
];

const Chart = ({ name, data }: (typeof ranges)[number]) => (
  <TimeSeriesChart
    label={`Bestellungen, ${name}`}
    data={data}
    x="am"
    series={[{ key: "bestellungen", label: "Bestellungen" }]}
    height={96}
  />
);

/** The dates under a plot are as many as it has room for: two or more, and never one in another. */
export const Default: Story = {
  render: () => (
    <div className="grid w-max grid-cols-[18rem_24rem_24rem] gap-x-6 gap-y-8">
      {ranges.map((range) =>
        [288, 360, 384].map((width) => (
          <div key={`${range.name} ${width}`} style={{ width }} className="flex flex-col gap-3">
            <div className="text-xs text-fg-muted">{range.name}</div>
            <Chart {...range} />
          </div>
        )),
      )}
    </div>
  ),
};

const months = Array.from({ length: 16 }, (_, index) => ({
  am: new Date(2025, 7 + index, 1),
  bestellungen: 900 + ((index * 137) % 260),
}));

const Everything = () => (
  <>
    {ranges.map((range) => (
      <Chart key={range.name} {...range} />
    ))}
    <Chart name="16 Monate" data={months} />
    <TimeSeriesChartGroup label="Zwei Läden">
      <Chart name="Laden am Markt" data={ranges[1]!.data} />
      <Chart name="Laden am Bahnhof" data={ranges[1]!.data} />
    </TimeSeriesChartGroup>
  </>
);

/** As a test, in the typeface they are drawn in: from a phone's width to a page's, in both languages. */
export const EveryWidth: Story = {
  render: () => (
    <div data-testid="box" className="flex flex-col gap-8">
      <Everything />
      <LocaleProvider locale="en">
        <Everything />
      </LocaleProvider>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const box = canvas.getByTestId("box");
    const wrong: string[] = [];
    for (let width = 280; width <= 1300; width += 12) {
      box.style.width = `${width}px`;
      for (const axis of canvasElement.querySelectorAll(".chart-ticks")) {
        const labels = [...axis.querySelectorAll("span")].flatMap((label) => {
          const { left, right, width: wide } = label.getBoundingClientRect();
          return wide > 0 ? [{ text: label.textContent, left, right }] : [];
        });
        if (labels.length < 2) wrong.push(`${width}: only ${labels[0]?.text}`);
        labels.slice(1).forEach((label, index) => {
          const before = labels[index]!;
          if (label.left < before.right + 3) wrong.push(`${width}: ${before.text} | ${label.text}`);
        });
      }
    }
    await expect(wrong).toEqual([]);
  },
};
