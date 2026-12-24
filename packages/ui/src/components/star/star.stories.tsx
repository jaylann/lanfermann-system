import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Card, CardContent } from "@/components/card/card";
import { Ground } from "@/components/ground/ground";

import { Star } from "./star";
import { type StarTone, starTones } from "./star-drawing";

const meta = {
  title: "Components/Star",
  component: Star,
  args: { size: 32 },
  argTypes: { fill: { control: { type: "range", min: 0, max: 1, step: 0.05 } } },
  parameters: { visual: { viewport: { width: 240, height: 120 } } },
} satisfies Meta<typeof Star>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const FILLS = [1, 0.95, 0.75, 0.5, 0.25, 0.05, 0];

/** Given, begun and not given. The edges and the light are pixels at every size. */
export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 520, height: 320 } } },
  render: () => (
    <div className="grid w-max grid-cols-[repeat(7,max-content)] items-center gap-x-6 gap-y-5">
      {[14, 20, 32, 48].map((size) => (
        <div key={size} className="contents">
          {FILLS.map((fill) => (
            <Star key={fill} size={size} fill={fill} />
          ))}
        </div>
      ))}
    </div>
  ),
};

const TONES = Object.keys(starTones) as StarTone[];

/** The tones. On Indigo every tone but the muted one is white, as its texts are. */
export const Tones: Story = {
  parameters: { visual: { viewport: { width: 360, height: 180 } } },
  render: () => (
    <div className="grid w-max grid-cols-[repeat(6,max-content)] items-center gap-x-6 gap-y-5">
      {[14, 32].map((size) => (
        <div key={size} className="contents">
          {TONES.map((tone) => (
            <Star key={tone} size={size} tone={tone} />
          ))}
        </div>
      ))}
      {TONES.map((tone) => (
        <Star key={tone} size={32} tone={tone} fill={0.5} />
      ))}
    </div>
  ),
};

const three = (
  <div className="flex gap-2">
    <Star size={32} />
    <Star size={32} fill={0.5} />
    <Star size={32} fill={0} />
  </div>
);

/** The hollow of a star that is not given is let into whatever lies under it. */
export const OnSurfaces: Story = {
  parameters: { visual: { viewport: { width: 560, height: 160 } } },
  render: () => (
    <div className="flex items-center gap-6">
      {three}
      <Card>
        <CardContent>{three}</CardContent>
      </Card>
      <div className="rounded-lg bg-well p-6">{three}</div>
    </div>
  ),
};

/** The four grounds side by side. */
export const Grounds: Story = {
  parameters: { visual: { viewport: { width: 760, height: 120 } } },
  render: () => (
    <div className="grid grid-cols-4">
      {(["paper", "tint", "ink", "indigo"] as const).map((ground) => (
        <Ground key={ground} ground={ground} className="p-6">
          {three}
        </Ground>
      ))}
    </div>
  ),
};

/** With a name of its own it is a picture, beside words that say the same it is decoration. */
export const Read: Story = {
  render: () => (
    <div className="flex flex-col gap-3 text-sm text-fg-body">
      <Star label="Gemerkt" />
      <p className="flex items-center gap-1.5">
        <Star /> Lieblingsrezept
      </p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("img")).toHaveLength(1);
    await expect(canvas.getByRole("img", { name: "Gemerkt" })).toBeVisible();
  },
};
