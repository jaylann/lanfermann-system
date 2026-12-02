import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { Pager, PagerLink } from "./pager";

const meta = {
  title: "Components/Pager",
  component: Pager,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 720, height: 160 }, target: '[data-slot="pager-link"]' },
  },
} satisfies Meta<typeof Pager>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The way on at the end of a page: the page before on the left, the page after on the right. */
export const Default: Story = {
  render: () => (
    <Pager>
      <PagerLink direction="previous" href="#" title="Schnellstart" />
      <PagerLink direction="next" href="#" title="Berechtigungen" />
    </Pager>
  ),
};

/** The first page of the sequence: the next one keeps its side. */
export const First: Story = {
  render: () => (
    <Pager>
      <PagerLink direction="next" href="#" title="Schnellstart" />
    </Pager>
  ),
};

/** On a phone the two stay side by side, the arrow of the next one after its word. */
export const Phone: Story = {
  ...Default,
  parameters: { visual: { viewport: { width: 390, height: 200 } } },
};

/** Two long titles in a narrow column, as at the foot of a side panel: each wraps in its half. */
function NarrowColumn() {
  return (
    <div className="w-80">
      <Pager>
        <PagerLink direction="previous" href="#" title="Bäckerei Kornprobst" label="Vorheriges" />
        <PagerLink direction="next" href="#" title="Friseursalon Haarscharf" label="Nächstes" />
      </Pager>
    </div>
  );
}

export const Narrow: Story = {
  render: () => <NarrowColumn />,
  parameters: { visual: { viewport: { width: 400, height: 200 } } },
};

/** Measured in a narrow column: the next one stands right of the previous, its arrow last. */
export const NarrowLayout: Story = {
  render: () => <NarrowColumn />,
  // On a phone's window (414 × 896), which the test runner sets: the old layout broke there.
  globals: { viewport: { value: "mobile2", isRotated: false } },
  play: async ({ canvasElement }) => {
    const [previous, next] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="pager-link"]'),
    ];
    const before = previous!.getBoundingClientRect();
    const after = next!.getBoundingClientRect();
    await expect(after.left).toBeGreaterThanOrEqual(before.right);
    await expect(Math.abs(after.top - before.top)).toBeLessThan(1);
    await expect(getComputedStyle(next!).textAlign).toBe("right");

    const label = next!.querySelector<HTMLElement>('[data-slot="pager-label"]')!;
    const arrow = label.querySelector("svg")!.getBoundingClientRect();
    const word = document.createRange();
    word.selectNodeContents(label.lastChild!);
    await expect(arrow.left).toBeGreaterThanOrEqual(word.getBoundingClientRect().right);
  },
};
