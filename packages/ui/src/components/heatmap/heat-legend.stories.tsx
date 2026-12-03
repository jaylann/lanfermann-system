import type { Meta, StoryObj } from "@storybook/react-vite";

import { HeatLegend } from "./heat-legend";

const meta = {
  title: "Components/HeatLegend",
  component: HeatLegend,
  parameters: { layout: "padded", visual: { viewport: { width: 360, height: 120 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** The scale alone, as `Heatmap` and `HeatGrid` draw it under their cells. */
export const Default: Story = {
  render: () => <HeatLegend />,
};

/** Both tones, with the ends worded for what a figure counts. */
export const Tones: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-3">
      <HeatLegend labels={["Ruhig", "Viel los"]} />
      <HeatLegend labels={["Ruhig", "Viel los"]} tone="neutral" />
    </div>
  ),
};
