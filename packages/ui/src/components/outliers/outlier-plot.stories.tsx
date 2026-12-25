import type { Meta, StoryObj } from "@storybook/react-vite";

import { OutlierPlot, type OutlierPlotProps } from "./outlier-plot";
import {
  alikeArgs,
  argTypes,
  atLeastAQuarter,
  branchArgs,
  courseArgs,
  feeArgs,
  kinds,
  landingArgs,
  longNames,
  machineArgs,
  many,
  manyArgs,
  pair,
  seedArgs,
  single,
  tooEarly,
} from "./outlier-story-data";
import { StoryCard } from "./story-card";

type Args = Omit<OutlierPlotProps, "label"> & { title: string; period?: string };

const Shown = ({ title, period, ...props }: Args) => (
  <StoryCard title={title} period={period}>
    <OutlierPlot label={title} {...props} />
  </StoryCard>
);

const meta = {
  title: "Components/OutlierPlot",
  component: Shown,
  args: courseArgs,
  argTypes,
  parameters: { layout: "padded", visual: { viewport: { width: 900, height: 740 } } },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Seven of 54 courses stand outside of what chance allows; the others are dots on it. */
export const Default: Story = {
  parameters: {
    visual: {
      target: '[data-slot="outlier-plot-names"] a:visible',
      motion: [
        { name: "read", hover: '[data-slot="outlier-plot-names"] li:nth-child(5) a:visible' },
        { name: "unfold", click: "button[aria-expanded]" },
      ],
    },
  },
};

/** A few of each kind, the rest unfolded: not final, nought, too few to judge, not known. */
export const Kinds: Story = {
  args: { data: kinds, defaultOpen: true },
  parameters: { visual: { viewport: { width: 900, height: 940 } } },
};

/** Parcels sent back: less is the good news, so the two colours change places. */
export const LessIsBetter: Story = {
  name: "Less is better",
  args: branchArgs,
};

/** Indigo in the place of the green, for a page that keeps to one hue. */
export const Accent: Story = { args: { colors: "accent" } };

/** No share but stops per shift, worth hours, and nowhere to go. */
export const OwnUnits: Story = {
  name: "Own units",
  args: machineArgs,
};

/** Long names, a course worth far more than the rest, and two on nearly the same spot. */
export const LongNames: Story = {
  name: "Long names",
  args: { data: longNames },
  parameters: { visual: { viewport: { width: 900, height: 1080 } } },
};

/**
 * Discs beside each other at one height: the outermost has its name beside it, the others' names stand
 * over or under theirs, on a thread.
 */
export const NamesOnThreads: Story = { name: "Names on threads", args: seedArgs };

/** Nothing stands out: a sentence says so, over a smaller plot. */
export const NothingDiffers: Story = {
  name: "Nothing differs",
  args: alikeArgs,
  parameters: { visual: { viewport: { width: 900, height: 620 } } },
};

/** The first days of a term: nobody can be judged, so there is no plot. */
export const TooEarly: Story = {
  name: "Too early",
  args: { data: tooEarly },
  parameters: { visual: { viewport: { width: 900, height: 320 } } },
};

/** Two parts, each held against the other. */
export const TwoParts: Story = { name: "Two parts", args: { data: pair } };

/**
 * Two parts of nearly one size whose ranges are of different widths: the ground goes on from them as
 * chance does, and the scale ends where what is counted does.
 */
export const NearlyOneSize: Story = { name: "Nearly one size", args: landingArgs };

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

/** Two hundred parts at a rate of two in a hundred, one of them a giant; not every name has room. */
export const Many: Story = {
  args: manyArgs,
  parameters: { visual: { viewport: { width: 900, height: 1600 } } },
};

/**
 * Chance is not all that is asked for: a part has to be off by a quarter of the others' rate as well.
 * So the ground goes straight up where chance alone would be narrower than that.
 */
export const LeastDistance: Story = {
  name: "Least distance",
  args: { ...manyArgs, data: many.map(atLeastAQuarter) },
  parameters: { visual: { viewport: { width: 900, height: 1500 } } },
};

/** Hidden amounts: the rates stay, and so does who differs. */
export const Masked: Story = { args: { masked: true } };

/**
 * Only what the parts are worth is private here, as it is money. With `maskCount={false}` how many seats
 * there were is read as ever.
 */
export const MaskedWorth: Story = {
  name: "Masked worth",
  args: { ...feeArgs, masked: true, maskCount: false },
};

/**
 * With `maskScale` nothing is left that the drawing could be measured by: no scale and no rate, which
 * give a hidden count away to whoever works it out. Who differs and to which side stays.
 */
export const MaskedScale: Story = {
  name: "Masked scale",
  args: { masked: true, maskScale: true },
};

/**
 * Of something rare. The ground would stop at a rate of nought, and that place alone is a scale: with
 * `maskScale` it goes on there as on the other side. The parts without any case still stand there, one
 * under the other, so of rare things the counts are not safe.
 */
export const MaskedScaleRare: Story = {
  name: "Masked scale, rare",
  args: { ...manyArgs, masked: true, maskScale: true },
  parameters: { visual: { viewport: { width: 900, height: 1560 } } },
};

/** The same on a phone, with some of each kind unfolded. */
export const MaskedScalePhone: Story = {
  name: "Masked scale, phone",
  args: { data: kinds, masked: true, maskScale: true, defaultOpen: true },
  parameters: { visual: { viewport: { width: 390, height: 1220 } } },
};

/** On a phone the names are small, and the list under the plot has all of it. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1200 } } },
};

/** The same phone where the page asks for the plot only from 28rem on: the figure is its list. */
export const PhoneList: Story = {
  name: "Phone list",
  args: { plotFrom: "@md" },
  parameters: { visual: { viewport: { width: 390, height: 960 } } },
};

/**
 * In the column beside a list, 310px wide, there is still room for the plot (`plotFrom="@2xs"`); a pane
 * that leaves it less makes it the list.
 */
export const Narrow: Story = {
  args: { plotFrom: "@2xs" },
  render: ({ title, period: _period, ...args }) => (
    <div className="flex items-start gap-10">
      {[310, 280].map((width) => (
        <div key={width} style={{ width }}>
          <OutlierPlot label={title} {...args} />
        </div>
      ))}
    </div>
  ),
  parameters: { visual: { viewport: { width: 700, height: 1080 } } },
};
