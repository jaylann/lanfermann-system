import type { Meta, StoryObj } from "@storybook/react-vite";

import { cn } from "@/lib/cn";

import { Board, type BoardProps } from "./board";
import { REFINED, type RefinedName } from "./refined";

const names = Object.keys(REFINED) as RefinedName[];

const meta = {
  title: "Lab/Chart milestones",
  component: Board,
  tags: ["visual-skip"],
  args: { concept: "plakette", range: 90, density: "sparse", figures: true },
  argTypes: {
    concept: { control: "inline-radio", options: names },
    range: { control: "inline-radio", options: [28, 90] },
    density: { control: "inline-radio", options: ["sparse", "dense"] },
  },
  parameters: { visual: { viewport: { width: 960, height: 560 } } },
} satisfies Meta<typeof Board>;

export default meta;
type Story = StoryObj<typeof meta>;

const wide = "w-[min(64rem,calc(100vw-2rem))]";

const all = (props: Omit<BoardProps, "concept">, narrow = false) =>
  function All() {
    return (
      <div className={cn("flex flex-col gap-4", narrow ? "w-[22.375rem]" : "w-[56rem]")}>
        {names.map((concept) => (
          <Board key={concept} {...props} concept={concept} title={REFINED[concept].title} />
        ))}
      </div>
    );
  };

export const Auswahl: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "reach", hover: '[data-mark="67"]' },
        { name: "press", press: '[data-mark="67"]' },
      ],
    },
  },
  render: (args) => <Board {...args} className={wide} />,
};
/** The chips over the plot. */
export const Plakette: Story = { ...Auswahl, name: "A Plakette", args: { concept: "plakette" } };
/** The chips on a rail under it. */
export const Schiene: Story = { ...Auswahl, name: "C Schiene", args: { concept: "schiene" } };

const tall = { visual: { viewport: { width: 940, height: 720 } } };
export const Neunzig: Story = { parameters: tall, render: all({ range: 90 }) };
export const Beruehrt: Story = {
  name: "Berührt",
  parameters: tall,
  render: all({ range: 90, held: "2026-12-19", whole: true }),
};
export const Bericht: Story = { parameters: tall, render: all({ range: 90, held: "2026-11-30" }) };
export const Dicht: Story = { parameters: tall, render: all({ range: 90, density: "dense" }) };
export const Monat: Story = { parameters: tall, render: all({ range: 28 }) };
export const Telefon: Story = {
  parameters: { visual: { viewport: { width: 390, height: 720 } } },
  render: all({ range: 90 }, true),
};
export const TelefonBeruehrt: Story = {
  name: "Telefon, berührt",
  parameters: { visual: { viewport: { width: 390, height: 720 } } },
  render: all({ range: 90, held: "2026-11-30" }, true),
};
export const Aktion: Story = { parameters: tall, render: all({ range: 90, held: "2026-10-02" }) };
