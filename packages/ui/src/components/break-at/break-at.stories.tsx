import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { expect } from "storybook/test";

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

/**
 * As a test: what is named by the text is named by the whole of it, and it is copied
 * whole. Chromium puts a space into the name for each `<wbr>` it does not find hidden. A name worked
 * out in the page (`getByRole`) knows nothing of that, so it is the hiding that is held here.
 */
export const Named: Story = {
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
  render: (args) => (
    <div className="flex w-44 flex-col items-start gap-4 text-fg">
      <a href="#adresse" className="text-accent underline">
        <BreakAt {...args} />
      </a>
      <h2 className="font-semibold">
        <BreakAt {...args} />
      </h2>
      <button type="button" className="w-full rounded-md border border-line p-2 text-left">
        <BreakAt {...args} />
      </button>
      <table className="w-full table-fixed">
        <thead>
          <tr>
            <th scope="col" className="text-left">
              Adresse
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <BreakAt {...args} />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  ),
  play: async ({ args, canvas, canvasElement, step }) => {
    const { text } = args;
    await step("no break is there for assistive tech", async () => {
      await expect(canvasElement.querySelectorAll("wbr").length).toBeGreaterThan(4);
      await expect(canvasElement.querySelector("wbr:not([aria-hidden=true])")).toBeNull();
    });
    await step("copied whole, and broken into lines", async () => {
      const link = canvas.getByRole("link", { name: text });
      await expect(link.firstElementChild!.getClientRects().length).toBeGreaterThan(1);
      const selection = window.getSelection()!;
      selection.selectAllChildren(link);
      await expect(selection.toString()).toBe(text);
      selection.removeAllRanges();
    });
  },
};
