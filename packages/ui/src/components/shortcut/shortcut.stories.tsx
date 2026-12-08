import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/alert-dialog/alert-dialog";
import { Button } from "@/components/button/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/dialog/dialog";
import { Input } from "@/components/input/input";
import type { Platform } from "@/lib/shortcut";
import type { Locale } from "@/locale/messages";

import { Shortcut, ShortcutProvider, useShortcut, useShortcuts } from "./shortcut";

const meta = {
  title: "Components/Shortcut",
  component: Shortcut,
  args: { keys: "mod+k" },
  parameters: { visual: { viewport: { width: 520, height: 230 } } },
} satisfies Meta<typeof Shortcut>;

export default meta;
type Story = StoryObj<typeof meta>;

const rows = [
  { label: "Suchen", keys: "mod+k" },
  { label: "Seitenleiste einklappen", keys: "mod+b" },
  { label: "Angebot senden", keys: "mod+enter" },
  { label: "Befehle anzeigen", keys: "mod+shift+p" },
  { label: "Schließen", keys: "esc" },
];

function Rows({ platform }: { platform: "apple" | "other" }) {
  return (
    <dl className="flex w-56 flex-col gap-2.5 text-control text-fg-body">
      {rows.map((row) => (
        <div key={row.keys} className="flex items-center justify-between gap-4">
          <dt>{row.label}</dt>
          <dd>
            <Shortcut keys={row.keys} platform={platform} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The same shortcuts on the two kinds of keyboard: an Apple one, and every other. */
export const Platforms: Story = {
  render: () => (
    <div className="flex items-start gap-10">
      <Rows platform="apple" />
      <Rows platform="other" />
    </div>
  ),
};

/** Keys whose words differ by language, with the words of a German and an English page. */
const worded = [
  { de: "Suchen", en: "Search", keys: "mod+k" },
  { de: "Löschen", en: "Delete", keys: "delete" },
  { de: "Wiedergabe anhalten", en: "Pause playback", keys: "space" },
  { de: "Nächste Seite", en: "Next page", keys: "alt+right" },
  { de: "Schließen", en: "Close", keys: "esc" },
];

function WordedRows({ platform, locale }: { platform: Platform; locale: Locale }) {
  return (
    <dl lang={locale} className="flex w-56 flex-col gap-2.5 text-control text-fg-body">
      {worded.map((row) => (
        <div key={row.keys} className="flex items-center justify-between gap-4">
          <dt>{row[locale]}</dt>
          <dd>
            <Shortcut keys={row.keys} platform={platform} locale={locale} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The words of a keyboard that is not Apple's follow the page's language (`LocaleProvider`, or
 * `locale`): Strg and Entf on a German page, Ctrl and Del on an English one. An Apple
 * keyboard's symbols stay; only its space bar is a word. German above, English below.
 */
export const Languages: Story = {
  parameters: { visual: { viewport: { width: 560, height: 420 } } },
  render: () => (
    <div className="grid grid-cols-2 gap-x-10 gap-y-8">
      <WordedRows platform="apple" locale="de" />
      <WordedRows platform="other" locale="de" />
      <WordedRows platform="apple" locale="en" />
      <WordedRows platform="other" locale="en" />
    </div>
  ),
};

/**
 * As the reader's own keyboard has it. The picture depends on the machine that draws it, so it
 * is not captured.
 */
export const Detected: Story = {
  tags: ["visual-skip"],
  render: (args) => (
    <span className="flex items-center gap-3 text-control text-fg-body">
      Suchen <Shortcut {...args} />
    </span>
  ),
};

function Listener() {
  const [searches, setSearches] = useState(0);
  const [slashes, setSlashes] = useState(0);
  useShortcut("mod+k", () => setSearches((count) => count + 1));
  useShortcut("/", () => setSlashes((count) => count + 1));
  return (
    <div className="flex w-64 flex-col gap-3 text-control text-fg-body">
      <Input aria-label="Notiz" placeholder="z. B. Rückruf am Freitag" />
      <p className="flex items-center justify-between">
        Suche geöffnet <Shortcut keys="mod+k" />
        <output aria-label="Suche geöffnet" className="tabular-nums">
          {searches}
        </output>
      </p>
      <p className="flex items-center justify-between">
        Filter geöffnet <Shortcut keys="/" />
        <output aria-label="Filter geöffnet" className="tabular-nums">
          {slashes}
        </output>
      </p>
    </div>
  );
}

/** `useShortcut` listens in the whole window. A plain key waits while a field is typed into. */
export const Keyboard: Story = {
  render: () => (
    <ShortcutProvider platform="other">
      <Listener />
    </ShortcutProvider>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const searches = canvas.getByRole("status", { name: "Suche geöffnet" });
    const slashes = canvas.getByRole("status", { name: "Filter geöffnet" });
    const field = canvas.getByRole("textbox", { name: "Notiz" });

    await step("Strg and K is the shortcut on this keyboard; K alone is not", async () => {
      await userEvent.keyboard("k");
      await expect(searches).toHaveTextContent("0");
      await userEvent.keyboard("{Control>}k{/Control}");
      await expect(searches).toHaveTextContent("1");
    });

    await step("a plain key answers on the page", async () => {
      await userEvent.keyboard("/");
      await expect(slashes).toHaveTextContent("1");
    });

    await step("typed into a field, the plain key is a character", async () => {
      await userEvent.click(field);
      await userEvent.keyboard("3/4");
      await expect(field).toHaveValue("3/4");
      await expect(slashes).toHaveTextContent("1");
    });

    await step("a command still answers from inside the field", async () => {
      await userEvent.keyboard("{Control>}k{/Control}");
      await expect(searches).toHaveTextContent("2");
    });
  },
};

/**
 * A picture in a viewer that stands in a dialog: its key is its own there (`owner`). A letter,
 * not the arrow: Base UI keeps the arrow keys inside a dialog, so no shortcut hears them there.
 */
function Viewer({ onNext }: { onNext: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  useShortcut("n", onNext, { owner: stage });
  return (
    <div
      ref={stage}
      className="flex h-32 items-center justify-center rounded-lg bg-well text-sm text-fg-muted"
    >
      Werkstatt, Bild 3 von 12
    </div>
  );
}

function Gallery() {
  const [folders, setFolders] = useState(0);
  const [pictures, setPictures] = useState(0);
  useShortcut("shift+n", () => setFolders((count) => count + 1));
  return (
    <div className="flex w-64 flex-col gap-3 text-control text-fg-body">
      <p className="flex items-center justify-between">
        Neue Ordner <Shortcut keys="shift+n" />
        <output aria-label="Neue Ordner" className="tabular-nums">
          {folders}
        </output>
      </p>
      <p className="flex items-center justify-between">
        Bilder weiter <Shortcut keys="n" />
        <output aria-label="Bilder weiter" className="tabular-nums">
          {pictures}
        </output>
      </p>
      <Dialog>
        <DialogTrigger render={<Button />}>Bild ansehen</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Werkstatt.</DialogTitle>
            <DialogDescription>Die Taste N zeigt das nächste Bild.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Viewer onNext={() => setPictures((count) => count + 1)} />
          </DialogBody>
          <DialogFooter>
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="quiet" />}>
                Bild löschen
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Bild wirklich löschen?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Das Bild verschwindet aus dem Ordner Werkstatt.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogClose render={<Button />}>Behalten</AlertDialogClose>
                  <AlertDialogClose render={<Button variant="danger" />}>
                    Bild löschen
                  </AlertDialogClose>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <DialogClose render={<Button variant="primary" />}>Fertig</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * As a test: a page's key rests while a dialog over the page holds the focus, a part that
 * stands in the dialog itself (`owner`) keeps its key there, and a question opened over that
 * part holds its key back as well.
 */
export const Overlays: Story = {
  render: () => (
    <ShortcutProvider platform="other">
      <Gallery />
    </ShortcutProvider>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const folders = canvas.getByRole("status", { name: "Neue Ordner" });
    const pictures = canvas.getByRole("status", { name: "Bilder weiter" });
    const holdsFocus = (element: HTMLElement) =>
      waitFor(() => expect(element.contains(document.activeElement)).toBe(true));

    await step("on the page the key answers", async () => {
      await userEvent.keyboard("{Shift>}N{/Shift}");
      await expect(folders).toHaveTextContent("1");
    });

    await step("behind the open dialog the page's key rests", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Bild ansehen" }));
      await holdsFocus(await screen.findByRole("dialog", { name: "Werkstatt." }));
      await userEvent.keyboard("{Shift>}N{/Shift}");
      await expect(folders).toHaveTextContent("1");
    });

    await step("the viewer in the dialog keeps its own key", async () => {
      await userEvent.keyboard("n");
      await expect(pictures).toHaveTextContent("1");
    });

    await step("a question over the viewer holds its key back", async () => {
      const dialog = screen.getByRole("dialog", { name: "Werkstatt." });
      await userEvent.click(within(dialog).getByRole("button", { name: "Bild löschen" }));
      const question = await screen.findByRole("alertdialog", { name: "Bild wirklich löschen?" });
      await holdsFocus(question);
      await userEvent.keyboard("n");
      await expect(pictures).toHaveTextContent("1");
      await userEvent.click(within(question).getByRole("button", { name: "Behalten" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    });

    await step("closed, the page has its key back", async () => {
      await userEvent.click(screen.getByRole("button", { name: "Fertig" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await userEvent.keyboard("{Shift>}N{/Shift}");
      await expect(folders).toHaveTextContent("2");
    });
  },
};

function Reader() {
  const [lines, setLines] = useState(0);
  const [pages, setPages] = useState(0);
  useShortcut("down", () => setLines((count) => count + 1));
  useShortcuts([{ keys: "space", onPress: () => setPages((count) => count + 1) }]);
  return (
    <div className="flex w-64 flex-col gap-3 text-control text-fg-body">
      <p className="flex items-center justify-between">
        Zeile weiter <Shortcut keys="down" />
        <output aria-label="Zeile weiter" className="tabular-nums">
          {lines}
        </output>
      </p>
      <p className="flex items-center justify-between">
        Seite weiter <Shortcut keys="space" />
        <output aria-label="Seite weiter" className="tabular-nums">
          {pages}
        </output>
      </p>
    </div>
  );
}

/**
 * As a test: a key that is held down answers once, and its repeats keep the browser's own
 * action stopped (the arrow and the space bar would scroll the page), for `useShortcut` and
 * `useShortcuts` alike.
 */
export const HeldKey: Story = {
  render: () => (
    <ShortcutProvider platform="other">
      <Reader />
    </ShortcutProvider>
  ),
  play: async ({ canvas, step }) => {
    // `dispatchEvent` answers false when a listener stopped the browser's action.
    const press = (key: string, repeat: boolean) =>
      document.body.dispatchEvent(
        new KeyboardEvent("keydown", { key, repeat, bubbles: true, cancelable: true }),
      );
    const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

    for (const { key, name } of [
      { key: "ArrowDown", name: "Zeile weiter" },
      { key: " ", name: "Seite weiter" },
    ]) {
      await step(`${name}: held down, it answers once and stops every repeat`, async () => {
        const count = canvas.getByRole("status", { name });
        await expect(press(key, false)).toBe(false);
        await waitFor(() => expect(count).toHaveTextContent("1"));
        await expect([press(key, true), press(key, true), press(key, true)]).toEqual([
          false,
          false,
          false,
        ]);
        await frame();
        await expect(count).toHaveTextContent("1");
      });
    }
  },
};
