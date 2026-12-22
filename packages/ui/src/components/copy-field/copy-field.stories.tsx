import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, spyOn, waitFor } from "storybook/test";

import { CopyField } from "./copy-field";

const ADDRESS = "https://cdn.lanfermann.de/kunden/schreinerei-huber/angebot-kueche.pdf";

const meta = {
  title: "Components/CopyField",
  component: CopyField,
  parameters: {
    visual: {
      viewport: { width: 420, height: 150 },
      target: '[data-slot="copy-field"]',
      motion: [{ name: "copy", click: '[data-slot="copy-field"]', frames: 8 }],
    },
  },
} satisfies Meta<typeof CopyField>;

export default meta;
type Story = StoryObj;

/** An address too long for its place: cut in the middle, the file's name stays. */
export const Default: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-3">
      <CopyField value={ADDRESS} label="Adresse kopieren" />
      <CopyField
        value="![angebot-kueche.pdf](https://cdn.lanfermann.de/kunden/angebot-kueche.pdf)"
        label="Als Markdown kopieren"
      />
    </div>
  ),
};

/** `sm` in a dense panel, `md` (the default) beside other `md` controls. */
export const Sizes: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-3">
      <CopyField size="sm" value={ADDRESS} label="Adresse kopieren" />
      <CopyField size="md" value={ADDRESS} label="Adresse kopieren" />
    </div>
  ),
};

const copied = fn();

/** The keyboard path, as a test: the field is one key, Enter copies and confirms it. */
export const Keyboard: Story = {
  render: () => (
    <div className="w-80">
      <CopyField value={ADDRESS} label="Adresse kopieren" onCopied={copied} />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    copied.mockClear();
    // The clipboard writes nowhere; the spy says what would have been copied.
    const write = spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    try {
      await userEvent.tab();
      const key = canvas.getByRole("button", { name: /^Adresse kopieren/ });
      await expect(key).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(key).toHaveAttribute("data-state", "copied"));
      await expect(write).toHaveBeenCalledWith(ADDRESS);
      await expect(copied).toHaveBeenCalledTimes(1);
      await expect(canvas.getByRole("status")).toHaveTextContent("In die Zwischenablage kopiert.");
    } finally {
      write.mockRestore();
    }
  },
};

/**
 * A refused clipboard, as a test: the value is selected instead, and ⌘C then takes the whole
 * text, not the cut the field shows.
 */
export const Refused: Story = {
  tags: ["visual-skip"],
  render: () => (
    <div className="w-80">
      <CopyField value={ADDRESS} label="Adresse kopieren" />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const write = spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    try {
      await userEvent.click(canvas.getByRole("button", { name: /^Adresse kopieren/ }));
      await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("Nicht kopiert."));
      const value = canvasElement.querySelector<HTMLElement>('[data-slot="copy-field-value"]')!;
      const selection = window.getSelection();
      await expect(value.contains(selection?.anchorNode ?? null)).toBe(true);
      // What ⌘C does next: a copy event where the selection starts.
      const copy = new ClipboardEvent("copy", {
        bubbles: true,
        cancelable: true,
        clipboardData: new DataTransfer(),
      });
      value.firstElementChild?.dispatchEvent(copy);
      await expect(copy.clipboardData?.getData("text/plain")).toBe(ADDRESS);
      await expect(copy.defaultPrevented).toBe(true);
    } finally {
      write.mockRestore();
      window.getSelection()?.removeAllRanges();
    }
  },
};

/** A value longer than any page: a feed's address with everything it was filtered by. */
const FEED = `https://cdn.lanfermann.de/kunden/feed.xml?${"kategorie=einbauschrank&".repeat(12)}seite=2`;

function NarrowPage() {
  return (
    <div className="flex flex-col gap-3">
      <CopyField value={FEED} label="Adresse des Feeds kopieren" />
      <CopyField size="sm" value={ADDRESS} label="Adresse kopieren" />
    </div>
  );
}

/** On a phone, with nothing around it that clips: the field ends where its place does. */
export const OnNarrowPage: Story = {
  render: () => <NarrowPage />,
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 150 } } },
};

/**
 * A long value leaves nothing to scroll to at the side (#533), in any width: what a cut is
 * measured with is as wide as the last one tried, so one width alone proves little.
 */
export const WidensNothing: Story = {
  render: () => (
    <div data-testid="box" className="overflow-auto">
      <NarrowPage />
    </div>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByTestId("box");
    const seen = box.querySelector('[data-slot="middle-truncate"]')!.firstElementChild!;
    for (let width = 280; width <= 400; width += 12) {
      const before = seen.textContent;
      box.style.width = `${width}px`;
      await waitFor(() => expect(seen.textContent).not.toBe(before));
      await expect(seen).toHaveTextContent(/^https.*….*seite=2$/);
      await expect(box.scrollWidth).toBe(box.clientWidth);
    }
    // Written the other way than the page, and up to its edge.
    const page = document.documentElement;
    box.style.width = "";
    box.dir = "rtl";
    box.className = "absolute inset-x-0";
    await expect(page.scrollWidth).toBe(page.clientWidth);
  },
};
