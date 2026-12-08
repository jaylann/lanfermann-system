import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/dialog/dialog";
import { LocaleProvider } from "@/locale/locale";

import { ShortcutProvider, useShortcuts } from "./shortcut";
import { ShortcutList, type ShortcutListGroup } from "./shortcut-list";

/** The keys of a file browser, by what they act on. */
const german: readonly ShortcutListGroup[] = [
  {
    title: "Ordner",
    items: [
      { label: "Neuer Ordner", keys: "shift+n" },
      { label: "Dateien hochladen", keys: "mod+u" },
      { label: "Ordner darüber", keys: "mod+up" },
      { label: "Suchen", keys: "/" },
    ],
  },
  {
    title: "Auswahl",
    items: [
      { label: "Alles auswählen", keys: "mod+a" },
      { label: "Auswahl aufheben", keys: "esc" },
      { label: "Adresse kopieren", keys: "mod+c" },
      { label: "Verschieben nach …", keys: "shift+m" },
      { label: "In den Papierkorb", keys: ["mod+backspace", "delete"] },
    ],
  },
  { title: "Hilfe", items: [{ label: "Tastenkürzel anzeigen", keys: "?" }] },
];

const english: readonly ShortcutListGroup[] = [
  {
    title: "Folder",
    items: [
      { label: "New folder", keys: "shift+n" },
      { label: "Upload files", keys: "mod+u" },
      { label: "Folder above", keys: "mod+up" },
      { label: "Search", keys: "/" },
    ],
  },
  {
    title: "Selection",
    items: [
      { label: "Select all", keys: "mod+a" },
      { label: "Clear selection", keys: "esc" },
      { label: "Copy address", keys: "mod+c" },
      { label: "Move to …", keys: "shift+m" },
      { label: "Move to trash", keys: ["mod+backspace", "delete"] },
    ],
  },
  { title: "Help", items: [{ label: "Show shortcuts", keys: "?" }] },
];

const meta = {
  title: "Components/ShortcutList",
  component: ShortcutList,
  args: { groups: german },
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 720, height: 760 }, clip: "viewport" },
  },
} satisfies Meta<typeof ShortcutList>;

export default meta;
type Story = StoryObj<typeof meta>;

function Sheet({
  groups,
  trigger,
  title,
  description,
}: {
  groups: readonly ShortcutListGroup[];
  trigger: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[760px] items-center justify-center">
      <Dialog defaultOpen modal={false}>
        <DialogTrigger render={<Button />}>{trigger}</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <ShortcutList groups={groups} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * The sheet a `?` opens: the page's keys by what they act on, in a `Dialog` of the page's own.
 * Each row says what its keys do; keys that do the same stand side by side with „oder“.
 */
export const Default: Story = {
  render: () => (
    <ShortcutProvider platform="apple">
      <Sheet
        groups={german}
        trigger="Tastenkürzel"
        title="Tastenkürzel."
        description="Diese Tasten wirken überall in der Dateiablage."
      />
    </ShortcutProvider>
  ),
};

/** On an English page, on a keyboard that is not Apple's: Ctrl, Del, Space and "or". */
export const English: Story = {
  render: () => (
    <LocaleProvider locale="en">
      <ShortcutProvider platform="other">
        <Sheet
          groups={english}
          trigger="Shortcuts"
          title="Keyboard shortcuts."
          description="These keys work anywhere in the file browser."
        />
      </ShortcutProvider>
    </LocaleProvider>
  ),
};

/** A file browser that binds its keymap with `useShortcuts` and shows the same table on `?`. */
function FileBrowser() {
  const [help, setHelp] = useState(false);
  const [folders, setFolders] = useState(0);
  const [climbs, setClimbs] = useState(0);
  const [cleared, setCleared] = useState(0);
  // One table for both: what the page binds is what the sheet lists.
  const folder = [
    { label: "Neuer Ordner", keys: "shift+n", onPress: () => setFolders((count) => count + 1) },
    { label: "Ordner darüber", keys: "mod+up", onPress: () => setClimbs((count) => count + 1) },
  ];
  const selection = [
    { label: "Auswahl aufheben", keys: "esc", onPress: () => setCleared((count) => count + 1) },
  ];
  const page = [{ label: "Tastenkürzel anzeigen", keys: "?", onPress: () => setHelp(true) }];
  useShortcuts([...folder, ...selection, ...page]);

  const counts = [
    { label: "Neue Ordner", value: folders },
    { label: "Ordner höher", value: climbs },
    { label: "Auswahl aufgehoben", value: cleared },
  ];
  return (
    <div className="flex w-64 flex-col gap-3 p-8 text-control text-fg-body">
      {counts.map((count) => (
        <p key={count.label} className="flex items-center justify-between">
          {count.label}
          <output aria-label={count.label} className="tabular-nums">
            {count.value}
          </output>
        </p>
      ))}
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tastenkürzel.</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <ShortcutList
              groups={[
                { title: "Ordner", items: folder },
                { title: "Auswahl", items: selection },
                { title: "Hilfe", items: page },
              ]}
            />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * As a test: the keymap answers on the page, `?` opens the sheet, and while the sheet holds the
 * focus every key of the page rests, commands too. Escape closes the sheet without letting go of
 * the choice behind it; on the page it does.
 */
export const Keyboard: Story = {
  render: () => (
    <ShortcutProvider platform="other">
      <FileBrowser />
    </ShortcutProvider>
  ),
  play: async ({ canvas, userEvent, step }) => {
    // The counters are the test's readout, found while the page is open to assistive tech. The
    // modal sheet hides the page from it, rightly: behind the sheet nothing happens to announce.
    const folders = canvas.getByRole("status", { name: "Neue Ordner" });
    const climbs = canvas.getByRole("status", { name: "Ordner höher" });
    const cleared = canvas.getByRole("status", { name: "Auswahl aufgehoben" });

    await step("the keys answer on the page", async () => {
      await userEvent.keyboard("{Shift>}N{/Shift}");
      await expect(folders).toHaveTextContent("1");
      await userEvent.keyboard("{Control>}{ArrowUp}{/Control}");
      await expect(climbs).toHaveTextContent("1");
    });

    await step("? opens the sheet, which lists the same keys", async () => {
      await userEvent.keyboard("?");
      const sheet = await screen.findByRole("dialog", { name: "Tastenkürzel." });
      await waitFor(() => expect(sheet.contains(document.activeElement)).toBe(true));
      await expect(within(sheet).getByText("Neuer Ordner")).toBeInTheDocument();
      await expect(within(sheet).getByText("Auswahl aufheben")).toBeInTheDocument();
    });

    await step("behind the sheet the page's keys rest, commands too", async () => {
      await userEvent.keyboard("{Shift>}N{/Shift}");
      // Ctrl+ArrowUp would stay in the sheet anyway: Base UI keeps arrow keys inside a
      // dialog. That a command rests in a dialog is checked in `shortcut.test.ts`.
      await userEvent.keyboard("{Control>}{ArrowUp}{/Control}");
      await expect(folders).toHaveTextContent("1");
      await expect(climbs).toHaveTextContent("1");
    });

    await step("Escape closes the sheet and leaves the choice alone", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await expect(cleared).toHaveTextContent("0");
    });

    await step("on the page Escape lets go of the choice", async () => {
      await userEvent.keyboard("{Escape}");
      await expect(cleared).toHaveTextContent("1");
    });
  },
};
