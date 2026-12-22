import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Card, CardContent } from "@/components/card/card";
import { Ground } from "@/components/ground/ground";
import { Stat, StatLabel, StatValue } from "@/components/stat/stat";
import { formatNumber } from "@/lib/format";
import { LocaleProvider } from "@/locale/locale";

import { Rating } from "./rating";

const meta = {
  title: "Components/Rating",
  component: Rating,
  args: { value: 4.4 },
  parameters: { visual: { viewport: { width: 420, height: 120 } } },
} satisfies Meta<typeof Rating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Whole stars and averages: also 4,05 and 4,95 are neither the star before nor the one after. */
const VALUES = [0, 0.5, 1, 2, 3, 3.6, 4, 4.05, 4.4, 4.95, 5];

/** Every value at both sizes: `sm` in a table row or a line, `md` beside a large figure. */
export const Values: Story = {
  parameters: { visual: { viewport: { width: 420, height: 420 } } },
  render: () => (
    <div className="grid grid-cols-[3rem_6rem_8rem] items-center gap-x-6 gap-y-2 text-sm text-fg-body">
      {VALUES.map((value) => (
        <div key={value} className="contents">
          <span className="tabular-nums">{formatNumber(value)}</span>
          <Rating value={value} />
          <Rating value={value} size="md" />
        </div>
      ))}
      <span className="text-fg-muted">keine</span>
      <Rating value={null} />
      <Rating value={null} size="md" />
    </div>
  ),
};

/** Beside a figure that says the number already, the stars are for the eye alone. */
export const BesideAFigure: Story = {
  parameters: { visual: { viewport: { width: 480, height: 180 } } },
  render: () => (
    <Card>
      <CardContent>
        <Stat>
          <StatLabel>Holzofenbrot, 1.284 Bewertungen</StatLabel>
          <div className="flex items-center gap-3">
            <StatValue>4,4</StatValue>
            <Rating value={4.4} size="md" aria-hidden />
          </div>
        </Stat>
      </CardContent>
    </Card>
  ),
};

/** In a line of text, on the middle of its letters. */
export const InText: Story = {
  parameters: { visual: { viewport: { width: 480, height: 120 } } },
  render: () => (
    <p className="max-w-80 text-base text-fg-body">
      Klara Moser gibt dem Holzofenbrot <Rating value={5} /> und dem Obstkuchen <Rating value={3} />
      .
    </p>
  ),
};

/** Another number of stars. */
export const OtherMax: Story = {
  parameters: { visual: { viewport: { width: 420, height: 160 } } },
  render: () => (
    <div className="flex flex-col gap-3">
      <Rating value={1} max={1} />
      <Rating value={2.5} max={3} />
      <Rating value={7.3} max={10} />
    </div>
  ),
};

/** The four grounds side by side. */
export const Grounds: Story = {
  parameters: { visual: { viewport: { width: 760, height: 160 } } },
  render: () => (
    <div className="grid grid-cols-4">
      {(["paper", "tint", "ink", "indigo"] as const).map((ground) => (
        <Ground key={ground} ground={ground} className="flex flex-col gap-3 p-6">
          <Rating value={4.4} />
          <Rating value={2} />
          <Rating value={3.6} size="md" />
        </Ground>
      ))}
    </div>
  ),
};

/** On a page read from the right the stars fill from the right. */
export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" className="flex flex-col gap-3">
      <Rating value={3.6} />
      <Rating value={2.5} size="md" />
    </div>
  ),
};

/** One sentence each, never five symbols. */
export const Read: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Rating value={4.4} />
      <Rating value={null} />
      <LocaleProvider locale="en">
        <Rating value={4.4} />
        <Rating value={1} max={1} />
      </LocaleProvider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("4,4 von 5 Sternen")).toBeInTheDocument();
    await expect(canvas.getByText("Keine Bewertung")).toBeInTheDocument();
    await expect(canvas.getByText("4.4 out of 5 stars")).toBeInTheDocument();
    await expect(canvas.getByText("1 out of 1 star")).toBeInTheDocument();
    await expect(canvas.queryAllByRole("img")).toHaveLength(0);
  },
};
