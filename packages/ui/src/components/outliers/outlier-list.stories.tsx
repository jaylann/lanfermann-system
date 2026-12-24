import type { Meta, StoryObj } from "@storybook/react-vite";

import { OutlierList, type OutlierListProps } from "./outlier-list";
import {
  alikeArgs,
  argTypes,
  branchArgs,
  courseArgs,
  kinds,
  longNames,
  machineArgs,
  manyArgs,
  onTheEdge,
  pair,
  single,
  tooEarly,
} from "./outlier-story-data";
import { StoryCard } from "./story-card";

type Args = Omit<OutlierListProps, "label"> & { title: string; period?: string };

const Shown = ({ title, period, ...props }: Args) => (
  <StoryCard title={title} period={period}>
    <OutlierList label={title} {...props} />
  </StoryCard>
);

const meta = {
  title: "Components/OutlierList",
  component: Shown,
  args: courseArgs,
  argTypes,
  parameters: { layout: "padded", visual: { viewport: { width: 900, height: 580 } } },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Seven of 54 courses really differ; the rest is folded away. */
export const Default: Story = {
  parameters: {
    visual: {
      target: '[data-slot="outlier-list"] li a',
      motion: [{ name: "unfold", click: "button[aria-expanded]" }],
    },
  },
};

/** Each kind of row: not final, within chance, a rate of nought, too few to judge, not known. */
export const Kinds: Story = {
  args: { data: kinds, defaultOpen: true },
  parameters: { visual: { viewport: { width: 900, height: 680 } } },
};

/** Parcels sent back: less is the good news, so the two colours change places. */
export const LessIsBetter: Story = {
  name: "Less is better",
  args: branchArgs,
  parameters: { visual: { viewport: { width: 900, height: 480 } } },
};

/** Indigo in the place of the green, for a page that keeps to one hue. */
export const Accent: Story = { args: { colors: "accent" } };

/** No share but stops per shift, worth hours: the rate and the amount in units of their own. */
export const OwnUnits: Story = {
  name: "Own units",
  args: machineArgs,
  parameters: { visual: { viewport: { width: 900, height: 420 } } },
};

/** Names that need two lines, and one course worth far more than the rest. */
export const LongNames: Story = {
  name: "Long names",
  args: { data: longNames },
  parameters: { visual: { viewport: { width: 900, height: 720 } } },
};

/** Nothing stands out: a sentence says so, and the first rows stand all the same. */
export const NothingDiffers: Story = {
  name: "Nothing differs",
  args: alikeArgs,
  parameters: { visual: { viewport: { width: 900, height: 480 } } },
};

/** The first days of a term: nobody can be judged, so nothing is drawn. */
/** Right on the edge a part is within its range, unless the page's own verdict says otherwise. */
export const OnTheEdge: Story = {
  name: "On the edge",
  args: { data: onTheEdge },
  parameters: { visual: { viewport: { width: 900, height: 460 } } },
};
export const TooEarly: Story = {
  name: "Too early",
  args: { data: tooEarly },
  parameters: { visual: { viewport: { width: 900, height: 320 } } },
};

/** Two parts, each held against the other. */
export const TwoParts: Story = {
  name: "Two parts",
  args: { data: pair },
  parameters: { visual: { viewport: { width: 900, height: 320 } } },
};

/** One part has nothing to be held against, and none at all is the caller's to word. */
export const OneAndNone: Story = {
  name: "One and none",
  render: (args) => (
    <div className="flex flex-col gap-6">
      <Shown {...args} data={single} />
      <Shown
        {...args}
        data={[]}
        empty={<p className="text-sm text-fg-muted">Noch keine Kurse.</p>}
      />
    </div>
  ),
  parameters: { visual: { viewport: { width: 900, height: 340 } } },
};

/** Two hundred parts at a rate of two in a hundred, one of them a giant. */
export const Many: Story = {
  args: manyArgs,
  parameters: { visual: { viewport: { width: 900, height: 1500 } } },
};

/** Hidden amounts: the rates stay, and so does who differs. */
export const Masked: Story = { args: { masked: true } };

/** With `maskScale` the rates go as well: beside the drawing they would still give a count away. */
export const MaskedScale: Story = {
  name: "Masked scale",
  args: { data: kinds, masked: true, maskScale: true, defaultOpen: true },
  parameters: { visual: { viewport: { width: 900, height: 680 } } },
};

/** On a phone the rate stands under the name, and the drawing has a strip of its own. */
export const Phone: Story = {
  args: { data: kinds },
  parameters: { visual: { viewport: { width: 390, height: 940 } } },
};
