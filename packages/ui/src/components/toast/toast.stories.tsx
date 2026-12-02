import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";

import { toast, Toaster, type ToasterProps } from "./toast";

const meta = {
  title: "Components/Toast",
  component: Toaster,
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 560, height: 420 }, clip: "viewport" },
  },
} satisfies Meta<typeof Toaster>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Press a few: they stack, newest in front. Hover the stack to spread it; swipe one away. */
export const Default: Story = {
  parameters: {
    visual: { motion: [{ name: "enter", click: '[data-slot="button"]', frames: 8 }] },
  },
  render: () => (
    <div className="flex min-h-[420px] flex-wrap content-start items-start gap-3 p-8">
      <Button onClick={() => toast("Entwurf gespeichert.")}>Speichern</Button>
      <Button
        onClick={() =>
          toast({
            title: "Angebot gesendet.",
            description: "An max@schreinerei-mustermann.de",
            tone: "success",
            action: { label: "Rückgängig", onClick: () => toast("Senden zurückgenommen.") },
          })
        }
      >
        Senden
      </Button>
      <Button
        onClick={() =>
          toast({
            title: "Das Angebot konnte nicht gesendet werden.",
            description: "Prüfen Sie die E-Mail-Adresse und senden Sie es erneut.",
            tone: "danger",
            timeout: 0,
          })
        }
      >
        Fehler
      </Button>
      <Button
        onClick={() =>
          void toast.promise(new Promise((resolve) => setTimeout(resolve, 2000)), {
            loading: { title: "PDF wird erstellt …" },
            success: { title: "PDF erstellt." },
            error: { title: "Das PDF konnte nicht erstellt werden." },
          })
        }
      >
        PDF erstellen
      </Button>
      <Toaster />
    </div>
  ),
};

function Seed({ expanded, ...placement }: { expanded?: boolean } & ToasterProps) {
  useEffect(() => {
    toast({ id: "seed-1", title: "Entwurf gespeichert.", timeout: 0 });
    toast({
      id: "seed-2",
      title: "Ihr Tarif endet am 30. November.",
      description: "Verlängern Sie bis dahin, damit Ihre Website online bleibt.",
      tone: "warning",
      timeout: 0,
    });
    toast({
      id: "seed-3",
      title: "Angebot gesendet.",
      description: "An max@schreinerei-mustermann.de",
      tone: "success",
      timeout: 0,
      action: { label: "Rückgängig", onClick: () => undefined },
    });
    if (expanded) {
      // Focus spreads the stack, as hovering does.
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('[data-slot="toast-viewport"]')?.focus();
      });
    }
    return () => toast.dismiss();
  }, [expanded]);
  return (
    <div className="min-h-[420px]">
      <Toaster {...placement} />
    </div>
  );
}

/** Three toasts, collapsed: the older ones peek out behind the newest. */
export const Stack: Story = { render: () => <Seed /> };

/** The same stack with the focus in it: spread into a list. */
export const Expanded: Story = { render: () => <Seed expanded /> };

/** At the head of the window (`placement="top"`): the stack hangs down, older toasts below. */
export const Top: Story = { render: () => <Seed placement="top" /> };

/** The top stack spread into a list, running down. */
export const TopExpanded: Story = { render: () => <Seed placement="top" expanded /> };

/**
 * On a phone at the head (`phonePlacement="top"`), off the buttons of the form at the foot of
 * the screen; a wide window keeps the bottom right corner.
 */
export const TopOnPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 640 }, clip: "viewport" } },
  render: () => <Seed phonePlacement="top" />,
};

/** One toast, for the two tests below. */
function SeedOne(props: ToasterProps) {
  useEffect(() => {
    toast({ id: "one", title: "Profil gespeichert.", timeout: 0 });
    return () => toast.dismiss();
  }, []);
  return <Toaster {...props} />;
}

/** As a test: on a phone's window `phonePlacement="top"` puts the toast at the head. */
export const PhonePlacement: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  render: () => <SeedOne phonePlacement="top" offset="3rem" />,
  play: async () => {
    const shown = await screen.findByRole("dialog");
    const stack = document.querySelector<HTMLElement>('[data-slot="toast-viewport"]')!;
    await expect(stack).toHaveAttribute("data-placement", "top");
    // 1rem from the head, plus the 3rem offset; its foot far from the window's.
    await waitFor(() => expect(shown.getBoundingClientRect().top).toBeCloseTo(64, 0));
    await expect(shown.getBoundingClientRect().bottom).toBeLessThan(window.innerHeight / 2);
  },
};

/** As a test: the same toaster on a wide window keeps the foot. */
export const WidePlacement: Story = {
  render: () => <SeedOne phonePlacement="top" />,
  play: async () => {
    const shown = await screen.findByRole("dialog");
    const stack = document.querySelector<HTMLElement>('[data-slot="toast-viewport"]')!;
    await expect(stack).toHaveAttribute("data-placement", "bottom");
    await waitFor(() =>
      expect(window.innerHeight - shown.getBoundingClientRect().bottom).toBeCloseTo(24, 0),
    );
  },
};

function SeedUndo() {
  useEffect(() => {
    toast({
      id: "undo",
      title: "In den Papierkorb gelegt.",
      timeout: 0,
      action: { label: "Rückgängig", onClick: () => undefined },
    });
    return () => toast.dismiss();
  }, []);
  return (
    <div className="min-h-[420px]">
      <Toaster />
    </div>
  );
}

/** One line with its way back: the key and the cross stand in the middle of its height. */
export const WithUndo: Story = { render: () => <SeedUndo /> };

/**
 * The keyboard path, as a test: a toast does not take the focus, F6 jumps to the stack, Tab
 * reaches the toast and its close button, and dismissing it puts the focus back where it was.
 */
export const Keyboard: Story = {
  // The stack is one store for the whole page: leave nothing behind for the next story.
  beforeEach: () => () => toast.dismiss(),
  render: () => (
    <div className="min-h-[420px] p-8">
      <Button onClick={() => toast({ title: "Entwurf gespeichert.", timeout: 0 })}>
        Speichern
      </Button>
      <Toaster />
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const button = canvas.getByRole("button", { name: "Speichern" });

    await step("A toast appears and leaves the focus where it was", async () => {
      await userEvent.tab();
      await userEvent.keyboard("{Enter}");
      await expect(await screen.findByText("Entwurf gespeichert.")).toBeInTheDocument();
      await expect(button).toHaveFocus();
    });

    await step("F6 jumps to the stack, Tab reaches the toast and its close button", async () => {
      await userEvent.keyboard("{F6}");
      const stack = screen.getByRole("region", { name: "Benachrichtigungen" });
      await expect(stack).toHaveFocus();
      await userEvent.tab();
      await expect(within(stack).getByRole("dialog")).toHaveFocus();
      await userEvent.tab();
      await expect(within(stack).getByRole("button", { name: "Schließen" })).toHaveFocus();
    });

    await step("Enter dismisses the toast and the focus goes back", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() =>
        expect(screen.queryByText("Entwurf gespeichert.")).not.toBeInTheDocument(),
      );
      await expect(button).toHaveFocus();
    });
  },
};

/** What the toast of the test below was asked to take back. */
const undone = fn();

/**
 * Its key, as a test: „Rückgängig“ does what it says once and takes the toast with it, so the
 * toast does not go on saying what is no longer so, with the same key to press again.
 */
export const Action: Story = {
  beforeEach: () => () => toast.dismiss(),
  render: () => (
    <div className="min-h-[420px] p-8">
      <Button
        onClick={() =>
          toast({
            title: "In den Papierkorb gelegt.",
            timeout: 0,
            action: { label: "Rückgängig", onClick: undone },
          })
        }
      >
        Löschen
      </Button>
      <Toaster />
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    undone.mockClear();

    await step("the toast offers the way back", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Löschen" }));
      await expect(await screen.findByText("In den Papierkorb gelegt.")).toBeInTheDocument();
    });

    await step("taking it closes the toast", async () => {
      await userEvent.click(screen.getByRole("button", { name: "Rückgängig" }));
      await expect(undone).toHaveBeenCalledTimes(1);
      await waitFor(() =>
        expect(screen.queryByText("In den Papierkorb gelegt.")).not.toBeInTheDocument(),
      );
    });
  },
};
