import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Card, CardContent } from "@/components/card/card";
import { Ground } from "@/components/ground/ground";

import { StarRow } from "./star-row";

const meta = {
  title: "Components/StarRow",
  component: StarRow,
  args: { value: 3, size: 20 },
  parameters: { visual: { viewport: { width: 420, height: 120 } } },
} satisfies Meta<typeof StarRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The gap follows the size: 2, 3, 4 and 7 px. */
export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 640, height: 320 } } },
  render: () => (
    <div className="grid w-max grid-cols-[max-content_max-content] items-center gap-x-8 gap-y-5">
      {[14, 20, 32, 48].map((size) => (
        <div key={size} className="contents">
          <StarRow size={size} value={3.9} />
          <StarRow size={size} value={2.4} />
        </div>
      ))}
    </div>
  ),
};

/** What is counted in stars: a card of ten evenings, what a child saves up, how hard, a year. */
export const Uses: Story = {
  parameters: { visual: { viewport: { width: 940, height: 300 } } },
  render: () => (
    <div className="flex flex-wrap items-start gap-4">
      <Card className="w-72">
        <CardContent className="grid gap-4">
          <div>
            <p className="font-medium text-fg">Zehnerkarte Drehscheibe</p>
            <p className="text-sm text-fg-muted">6 von 10 Abenden genutzt</p>
          </div>
          <StarRow size={32} value={6} count={10} columns={5} gap={12} />
        </CardContent>
      </Card>
      <Card className="w-72">
        <CardContent className="grid gap-4">
          <div>
            <p className="font-medium text-fg">Emil sammelt für den Zirkus</p>
            <p className="text-sm text-fg-muted">17 von 28 Sternen</p>
          </div>
          <StarRow size={20} value={17} count={28} columns={7} gap={8} />
        </CardContent>
      </Card>
      <div className="grid w-72 gap-4">
        <Card>
          <CardContent className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-fg">Krug mit Henkel</p>
              <p className="text-sm text-fg-muted">Schwierigkeit 2 von 3</p>
            </div>
            <StarRow size={20} value={2} count={3} rows={3} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-fg">Lea im ersten Lehrjahr</p>
              <p className="text-sm text-fg-muted">7 von 12 Monaten, je Spalte ein Quartal</p>
            </div>
            <StarRow value={7} count={12} rows={3} gap={4} />
          </CardContent>
        </Card>
      </div>
    </div>
  ),
};

/** `columns` counts along the lines, `rows` down the columns; the last run may be short. */
export const Lines: Story = {
  parameters: { visual: { viewport: { width: 480, height: 180 } } },
  render: () => (
    <div className="flex items-start gap-10">
      <StarRow size={20} value={5.5} count={11} columns={4} />
      <StarRow size={20} value={5.5} count={11} rows={4} />
      <StarRow size={20} value={2} count={4} rows={4} />
      <StarRow size={20} value={2} count={4} columns={1} />
    </div>
  ),
};

/** All, none, hardly begun and nearly given. */
export const Ends: Story = {
  parameters: { visual: { viewport: { width: 420, height: 220 } } },
  render: () => (
    <div className="grid w-max grid-cols-[max-content_max-content] gap-x-8 gap-y-3">
      {[5, 4.95, 4.05, 0.5, 0.05, 0].map((value) => (
        <div key={value} className="contents">
          <StarRow value={value} />
          <StarRow size={20} value={value} />
        </div>
      ))}
    </div>
  ),
};

/** The four grounds side by side. */
export const Grounds: Story = {
  parameters: { visual: { viewport: { width: 760, height: 160 } } },
  render: () => (
    <div className="grid grid-cols-4">
      {(["paper", "tint", "ink", "indigo"] as const).map((ground) => (
        <Ground key={ground} ground={ground} className="flex flex-col gap-4 p-6">
          <StarRow value={3.6} />
          <StarRow size={20} value={2} />
        </Ground>
      ))}
    </div>
  ),
};

/** On a page read from the right the stars fill from the right, and so do the columns. */
export const RightToLeft: Story = {
  parameters: { visual: { viewport: { width: 420, height: 160 } } },
  render: () => (
    <div dir="rtl" className="flex items-start gap-8">
      <StarRow size={20} value={3.6} />
      <StarRow size={20} value={3.5} count={7} rows={3} />
    </div>
  ),
};

/** Decoration beside its words; alone it needs a name. */
export const Read: Story = {
  render: () => (
    <div className="flex flex-col gap-3 text-sm text-fg-body">
      <StarRow value={6} count={10} columns={5} label="6 von 10 Abenden" />
      <p className="flex items-center gap-2">
        Schwierigkeit 2 von 3 <StarRow value={2} count={3} />
      </p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("img")).toHaveLength(1);
    await expect(canvas.getByRole("img", { name: "6 von 10 Abenden" })).toBeVisible();
  },
};
