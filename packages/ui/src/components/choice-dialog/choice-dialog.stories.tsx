import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Text } from "@/components/text/text";

import { ChoiceDialog, type ChoiceDialogAnswer } from "./choice-dialog";

const meta = {
  title: "Components/ChoiceDialog",
  component: ChoiceDialog,
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 640, height: 480 }, clip: "viewport" },
  },
} satisfies Meta<typeof ChoiceDialog>;

export default meta;
// The dialog is driven by the page each story keeps: no shared `args`.
type Story = StoryObj;

const words = {
  answered: {
    primary: "Entfernt, die Links sind archiviert.",
    secondary: "Entfernt, die Links bleiben.",
  },
} as const;

/** A page that asks before an image with short links goes, and says what it heard. */
function ImageGoes({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [heard, setHeard] = useState<ChoiceDialogAnswer | undefined>(undefined);
  return (
    <div className="flex min-h-[480px] flex-col items-center justify-center gap-3">
      <Button variant="danger" onClick={() => setOpen(true)}>
        Bild entfernen
      </Button>
      <Text size="sm" tone="muted" role="status">
        {heard === undefined ? "" : heard === null ? "Nichts geändert." : words.answered[heard]}
      </Text>
      <ChoiceDialog
        open={open}
        title="Bild vom CDN nehmen?"
        description="Zwei Kurzlinks führen zu diesem Bild. Archivierte Links leiten nicht mehr weiter; behaltene führen ins Leere, bis das Bild zurückkommt."
        primary="Links archivieren und entfernen"
        secondary="Entfernen, Links behalten"
        onAnswer={(answer) => {
          setHeard(answer);
          setOpen(false);
        }}
      />
    </div>
  );
}

/** The question, the usual answer first, the way back last. */
export const Open: Story = { render: () => <ImageGoes defaultOpen /> };

/**
 * The keyboard path, as a test: it opens on the way back, Tab walks the three answers and wraps,
 * a click beside it leaves it open, each answer is heard, and Escape is the cancel.
 */
export const Keyboard: Story = {
  render: () => <ImageGoes />,
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Bild entfernen" });
    const answer = (name: string) =>
      within(screen.getByRole("alertdialog")).getByRole("button", { name });
    const open = async () => {
      await userEvent.click(trigger);
      await screen.findByRole("alertdialog", { name: "Bild vom CDN nehmen?" });
    };

    await step("It opens with the focus on the way back", async () => {
      await open();
      await waitFor(() => expect(answer("Abbrechen")).toHaveFocus());
    });

    await step("Tab walks the three answers and wraps", async () => {
      await userEvent.tab();
      await waitFor(() => expect(answer("Links archivieren und entfernen")).toHaveFocus());
      await userEvent.tab();
      await waitFor(() => expect(answer("Entfernen, Links behalten")).toHaveFocus());
      await userEvent.tab();
      await waitFor(() => expect(answer("Abbrechen")).toHaveFocus());
    });

    await step("A click beside it leaves it open", async () => {
      await userEvent.click(document.body);
      await expect(screen.getByRole("alertdialog")).toBeVisible();
    });

    await step("Escape is the cancel", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      await expect(canvas.getByRole("status")).toHaveTextContent("Nichts geändert.");
    });

    await step("The usual answer is heard", async () => {
      await open();
      await userEvent.click(answer("Links archivieren und entfernen"));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      await expect(canvas.getByRole("status")).toHaveTextContent(words.answered.primary);
    });

    await step("The other answer is heard", async () => {
      await open();
      await userEvent.click(answer("Entfernen, Links behalten"));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      await expect(canvas.getByRole("status")).toHaveTextContent(words.answered.secondary);
    });
  },
};
