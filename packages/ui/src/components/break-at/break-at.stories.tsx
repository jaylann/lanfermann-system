import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";

import { Code } from "@/components/code/code";
import { Text } from "@/components/text/text";

import { BreakAt } from "./break-at";

const meta = {
  title: "Components/BreakAt",
  component: BreakAt,
  args: { text: "https://go.lanfermann.dev/kornprobst-herbst", at: "url" },
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 390, height: 200 } },
  },
} satisfies Meta<typeof BreakAt>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One of two narrow columns side by side, named by what its text does. */
function Column({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Text size="sm" tone="muted">
        {caption}
      </Text>
      {children}
    </div>
  );
}

/**
 * A short address on a phone, in two narrow columns. As plain text it breaks wherever the line
 * ends, in the middle of the domain; with `at="url"` it breaks only after its slashes.
 */
export const Default: Story = {
  render: (args) => (
    <div className="grid grid-cols-2 gap-6">
      <Column caption="Bricht mitten im Wort">
        <Text>
          Der Code führt zu <Code className="break-words">{args.text}</Code>
        </Text>
      </Column>
      <Column caption="Bricht nach den Schrägstrichen">
        <Text>
          Der Code führt zu{" "}
          <Code>
            <BreakAt {...args} />
          </Code>
        </Text>
      </Column>
    </div>
  ),
};

/**
 * A piece longer than the column, the token of a shared link: it breaks inside itself, because
 * the column's width is set from outside (a grid track; a flex item needs `min-w-0`). The
 * slashes still come first.
 */
export const LongPiece: Story = {
  args: { text: "https://go.lanfermann.dev/7Kq9ZxT2mWpL4vNc8YbHf3Ds" },
  parameters: { visual: { viewport: { width: 390, height: 260 } } },
  render: (args) => (
    <div className="grid grid-cols-2 gap-6">
      <Column caption="Bricht mitten im Wort">
        <Text>
          Der Link zur Freigabe: <Code className="break-words">{args.text}</Code>
        </Text>
      </Column>
      <Column caption="Bricht nach den Schrägstrichen, das lange Stück in sich">
        <Text>
          Der Link zur Freigabe:{" "}
          <Code>
            <BreakAt {...args} />
          </Code>
        </Text>
      </Column>
    </div>
  ),
};

/**
 * An address with a query, as a tagged link has one: each parameter starts a line of its own where
 * the last has no room left. One longer than the line would still break inside itself.
 */
export const Query: Story = {
  args: { text: "https://muster.example/brot?utm_source=brief&utm_medium=post&seite=2" },
  parameters: { visual: { viewport: { width: 390, height: 260 } } },
  render: (args) => (
    <div className="grid grid-cols-2 gap-6">
      <Column caption="Bricht mitten im Wort">
        <Text>
          Der Link im Brief: <Code className="break-words">{args.text}</Code>
        </Text>
      </Column>
      <Column caption="Bricht zwischen den Angaben">
        <Text>
          Der Link im Brief:{" "}
          <Code>
            <BreakAt {...args} />
          </Code>
        </Text>
      </Column>
    </div>
  ),
};

/**
 * The id of a queue in a narrow column: as plain text it breaks inside a word, with `at="id"`
 * after its dots and underscores.
 */
export const Id: Story = {
  args: { text: "angebote.erinnerung_woechentlich", at: "id" },
  render: (args) => (
    <div className="grid grid-cols-2 gap-6">
      <Column caption="Bricht mitten im Wort">
        <Text mono className="break-words">
          {args.text}
        </Text>
      </Column>
      <Column caption="Bricht nach Punkt und Unterstrich">
        <Text mono>
          <BreakAt {...args} />
        </Text>
      </Column>
    </div>
  ),
};
