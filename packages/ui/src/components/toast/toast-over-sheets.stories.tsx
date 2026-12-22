import { SentIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useState } from "react";
import { expect, fn, screen, spyOn, waitFor, within } from "storybook/test";

import { ActionBar, ActionBarButton } from "@/components/action-bar/action-bar";
import { Button } from "@/components/button/button";
import { ConsentProvider, useConsent } from "@/components/consent/consent";
import { encodeConsent } from "@/components/consent/consent-record";
import { sampleConsentConfig } from "@/components/consent/consent-sample";
import { createMemoryJar } from "@/components/consent/consent-store";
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
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  type DrawerSide,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/drawer/drawer";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/menu/menu";
import { SaveBar } from "@/components/save-bar/save-bar";

import { toast, Toaster } from "./toast";

const PHONE = { viewport: { value: "mobile2", isRotated: false } };
/** A window of a size of its own. */
const sized = (width: number, height: number) => ({
  globals: { viewport: { value: "sized", isRotated: false } },
  parameters: {
    viewport: {
      options: {
        sized: { name: "Sized", styles: { width: `${width}px`, height: `${height}px` } },
      },
    },
  },
});

const meta = {
  title: "Components/Toast over sheets",
  component: Toaster,
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 390, height: 844 }, clip: "viewport" },
  },
  // The stack is one store for the whole page: leave nothing behind for the next story.
  beforeEach: () => () => toast.dismiss(),
} satisfies Meta<typeof Toaster>;

export default meta;
type Story = StoryObj<typeof meta>;

/** What the toasts of the tests below were asked to do again. */
const retried = fn();

function refuse() {
  toast({
    id: "reopen",
    title: "Das Angebot konnte nicht wieder geöffnet werden.",
    description: "Der Server antwortet nicht.",
    tone: "danger",
    timeout: 0,
    action: { label: "Erneut", onClick: retried },
  });
}

const FACTS = [
  ["Kunde", "Schreinerei Mustermann"],
  ["Betrag", "2.780,00 €"],
  ["Gültig bis", "30. November 2026"],
  ["Ansprechpartner", "Max Mustermann"],
  ["Erstellt", "4. November 2026"],
  ["Gesendet", "5. November 2026"],
  ["Geöffnet", "Heute, 09:12"],
  ["Abgelehnt", "Heute, 10:40"],
  ["Zahlungsziel", "14 Tage"],
  ["Laufzeit", "12 Monate"],
  ["Hosting", "Inklusive"],
  ["Wartung", "Monatlich"],
  ["Vorlage", "Website und Profil"],
  ["Ordner", "Kunden / Mustermann"],
  ["Sprache", "Deutsch"],
] as const;

function Facts({ count }: { count: number }) {
  return (
    <dl className="flex flex-col text-control">
      {FACTS.slice(0, count).map(([name, value]) => (
        <div key={name} className="flex justify-between gap-6 border-b border-hairline py-2.5">
          <dt className="text-fg-muted">{name}</dt>
          <dd className="text-right text-fg">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type Seed = boolean | "stack";

function Page({ seeded, children }: { seeded?: Seed; children: ReactNode }) {
  useEffect(() => {
    if (seeded === "stack") {
      toast({ id: "copied", title: "Nummer kopiert.", timeout: 0 });
      toast({ id: "saved", title: "Notiz gespeichert.", tone: "success", timeout: 0 });
    }
    if (seeded) refuse();
  }, [seeded]);
  return (
    <div className="min-h-[560px]">
      {children}
      <Toaster />
    </div>
  );
}

type SheetProps = {
  /** Sheet and toast stand from the start, for the pictures. */
  seeded?: Seed;
  /** How many facts it lists: its height. */
  facts: number;
  /** Its keys stand at the end of what scrolls, not in a footer of their own. */
  keysInBody?: boolean;
};

function OfferDrawer({
  side = "bottom",
  seeded,
  facts,
  keysInBody,
}: SheetProps & { side?: DrawerSide }) {
  return (
    <Page seeded={seeded}>
      <Drawer side={side} defaultOpen={Boolean(seeded)}>
        <DrawerTrigger render={<Button className="m-6" />}>Angebot öffnen</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Angebot 2026-0421.</DrawerTitle>
            <DrawerDescription>Heute abgelehnt.</DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            <Facts count={facts} />
            {keysInBody && (
              <Button className="mt-4" onClick={refuse}>
                Wieder öffnen
              </Button>
            )}
          </DrawerBody>
          {!keysInBody && (
            <DrawerFooter className="mt-auto">
              <DrawerClose render={<Button variant="quiet" />}>Fertig</DrawerClose>
              <Button variant="primary" onClick={refuse}>
                Wieder öffnen
              </Button>
            </DrawerFooter>
          )}
        </DrawerContent>
      </Drawer>
    </Page>
  );
}

function OfferDialog({ seeded, facts }: SheetProps) {
  return (
    <Page seeded={seeded}>
      <Dialog defaultOpen={Boolean(seeded)}>
        <DialogTrigger render={<Button className="m-6" />}>Angebot öffnen</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Angebot 2026-0421.</DialogTitle>
            <DialogDescription>Heute abgelehnt.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Facts count={facts} />
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="quiet" />}>Fertig</DialogClose>
            <Button variant="primary" onClick={refuse}>
              Wieder öffnen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  );
}

/** A form in a dialog as tall as the window: its `SaveBar` stands over the dialog's own keys. */
function CustomerDialog() {
  return (
    <Page seeded>
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schreinerei Mustermann.</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Facts count={15} />
            <SaveBar dirty onDiscard={() => undefined} onSave={() => undefined} />
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="quiet" />}>Fertig</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  );
}

/** The same form in a drawer from the side, which has no keys but the `SaveBar`'s. */
function CustomerDrawer() {
  return (
    <Page seeded>
      <Drawer side="right" defaultOpen>
        <DrawerContent>
          <DrawerTitle>Schreinerei Mustermann.</DrawerTitle>
          <DrawerBody>
            <Facts count={15} />
            <SaveBar dirty onDiscard={() => undefined} onSave={() => undefined} />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </Page>
  );
}

/** On a phone, over a sheet from the bottom: the toast stands above the sheet, as over a dock. */
export const OverSheet: Story = { render: () => <OfferDrawer seeded facts={5} /> };

/** The tallest sheet, with its key at the end of what scrolls: there is room above it still. */
export const OverTallSheet: Story = {
  render: () => <OfferDrawer seeded facts={15} keysInBody />,
};

/** Three at once: spread (F6, or under a pointer), they come down until all are in the window. */
export const StackOverTallSheet: Story = {
  render: () => <OfferDrawer seeded="stack" facts={15} keysInBody />,
};

/** A dialog as tall as the window leaves no room above it: the toast stands above its keys. */
export const OverTallDialog: Story = { render: () => <OfferDialog seeded facts={15} /> };

/** Under a dialog in the middle of the window there is room: the toast stays in its corner. */
export const OverDialog: Story = { render: () => <OfferDialog seeded facts={4} /> };

/** A drawer from the side, on a wide window: above its keys. */
export const OverSideDrawer: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 800 } } },
  render: () => <OfferDrawer side="right" seeded facts={8} />,
};

/** Sheet and toast both travel first, on a machine that may be busy. */
const SETTLED = { timeout: 4000 };

function overlap(a: DOMRect, b: DOMRect): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** Whether a press in the middle of the element reaches it, and nothing that lies over it. */
function pressable(element: Element): boolean {
  const box = element.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  return hit !== null && element.contains(hit);
}

const shown = () => document.querySelector<HTMLElement>('[data-slot="toast"]');

/** Waits until the toast is there and stands: neither it nor its stack still travels. */
async function standing(): Promise<HTMLElement> {
  return waitFor(async () => {
    const item = shown();
    if (!item) throw new Error("no toast");
    await expect(item.getAnimations({ subtree: true })).toHaveLength(0);
    await expect(item.parentElement?.getAnimations()).toHaveLength(0);
    return item;
  }, SETTLED);
}

/** None of these keys lies under the toast, and each takes a press in its middle. */
async function clearOf(keys: HTMLElement[]) {
  await expect(keys.length).toBeGreaterThan(0);
  await waitFor(async () => {
    const box = shown()?.getBoundingClientRect() ?? new DOMRect();
    for (const key of keys) {
      await expect(overlap(key.getBoundingClientRect(), box)).toBe(false);
      await expect(pressable(key)).toBe(true);
    }
  }, SETTLED);
}

/** How far the toast is moved, in px, from the press that closes it until it is gone. */
async function travelWhileClosing(close: () => Promise<void>): Promise<number> {
  const tops = [shown()?.getBoundingClientRect().top ?? 0];
  let frame = 0;
  const read = () => {
    const item = shown();
    if (item) tops.push(item.getBoundingClientRect().top);
    frame = requestAnimationFrame(read);
  };
  read();
  await close();
  await waitFor(() => expect(shown()).toBeNull());
  cancelAnimationFrame(frame);
  return Math.max(...tops) - Math.min(...tops);
}

/**
 * The answer to a key of an open sheet, as a test of what stands over what: the toast lies over
 * the sheet and none of the sheet's keys, is told to assistive tech while the rest of the page
 * is hidden, and is answered without the sheet closing.
 */
const answersOverSheet: Story["play"] = async ({ canvas, userEvent, step }) => {
  retried.mockClear();
  await userEvent.click(canvas.getByRole("button", { name: "Angebot öffnen" }));
  const sheet = await screen.findByRole("dialog", { name: "Angebot 2026-0421." });
  const key = within(sheet).getByRole("button", { name: "Wieder öffnen" });
  await waitFor(() => expect(sheet.getAnimations()).toHaveLength(0), SETTLED);
  // At the end of what scrolls, a key stands right above the window's foot.
  key.scrollIntoView({ block: "nearest" });

  await step("the toast lies over the sheet, whole and inside the window", async () => {
    await userEvent.click(key);
    const item = await standing();
    const box = item.getBoundingClientRect();
    await expect(box.top).toBeGreaterThanOrEqual(0);
    await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
    await expect(pressable(within(item).getByText("Erneut"))).toBe(true);
  });

  await step("while both stand, nothing is measured", async () => {
    const frames = spyOn(window, "requestAnimationFrame");
    await new Promise((done) => setTimeout(done, 300));
    const asked = frames.mock.calls.length;
    frames.mockRestore();
    await expect(asked).toBe(0);
  });

  await step("none of the sheet's keys lies under it", async () => {
    await clearOf(within(sheet).getAllByRole("button"));
  });

  await step("assistive tech hears it and finds it while the page is hidden", async () => {
    // By role: what is hidden from assistive tech is not found.
    await expect(screen.queryByRole("button", { name: "Angebot öffnen" })).toBeNull();
    await expect(screen.getByRole("alert")).toHaveTextContent("Das Angebot konnte nicht");
    toast({
      id: "filed",
      title: "Angebot abgelegt.",
      timeout: 0,
      action: { label: "Rückgängig", onClick: () => undefined },
    });
    const stack = screen.getByRole("region", { name: "Benachrichtigungen" });
    const second = await within(stack).findByRole("dialog", { name: "Angebot abgelegt." });
    await expect(within(second).getByRole("button", { name: "Rückgängig" })).toBeInTheDocument();
    toast.dismiss("filed");
    await waitFor(() => expect(screen.queryByText("Angebot abgelegt.")).toBeNull());
  });

  await step("its key answers it, it fades where it stands, and the sheet stays", async () => {
    await standing();
    const travel = await travelWhileClosing(() =>
      userEvent.click(screen.getByRole("button", { name: "Erneut", hidden: true })),
    );
    await expect(travel).toBeLessThanOrEqual(1);
    await expect(retried).toHaveBeenCalledTimes(1);
    await expect(sheet).toBeVisible();
  });

  await step("F6 reaches it, Escape closes it and only it", async () => {
    await userEvent.click(key);
    await waitFor(() => expect(shown()).not.toBeNull());
    await userEvent.keyboard("{F6}");
    await userEvent.tab();
    await expect(shown()).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(shown()).toBeNull());
    await expect(sheet).toBeVisible();
    await expect(key).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
};

export const SheetAnswers: Story = {
  globals: PHONE,
  render: () => <OfferDrawer facts={5} />,
  play: answersOverSheet,
};

export const TallSheetAnswers: Story = {
  globals: PHONE,
  render: () => <OfferDrawer facts={15} keysInBody />,
  play: answersOverSheet,
};

export const DialogAnswers: Story = {
  globals: PHONE,
  render: () => <OfferDialog facts={15} />,
  play: answersOverSheet,
};

export const SideDrawerAnswers: Story = {
  globals: PHONE,
  render: () => <OfferDrawer side="right" facts={5} />,
  play: answersOverSheet,
};

/**
 * A failure that stood there before the sheet opened, as a test: it rises over the sheet and
 * its words are still there for assistive tech. A sheet that leaves the page alone, which a
 * press beside it closes, is not closed by a press in the toast either.
 */
export const StandsAsSheetOpens: Story = {
  globals: PHONE,
  render: () => (
    <Page>
      <Button className="m-6" onClick={refuse}>
        Wieder öffnen
      </Button>
      <Drawer modal={false}>
        <DrawerTrigger render={<Button />}>Angebot öffnen</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Angebot 2026-0421.</DrawerTitle>
          <DrawerBody>
            <Facts count={5} />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
      <Dialog>
        <DialogTrigger render={<Button />}>Kunde öffnen</DialogTrigger>
        <DialogContent>
          <DialogTitle>Schreinerei Mustermann.</DialogTitle>
        </DialogContent>
      </Dialog>
    </Page>
  ),
  play: async ({ canvas, userEvent, step }) => {
    retried.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Wieder öffnen" }));
    await screen.findByRole("alert");

    await step("its words are heard over a modal dialog that came later", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Kunde öffnen" }));
      await screen.findByRole("dialog", { name: "Schreinerei Mustermann." });
      await waitFor(() =>
        expect(screen.queryByRole("button", { name: "Angebot öffnen" })).toBeNull(),
      );
      await expect(await screen.findByRole("alert")).toHaveTextContent("Das Angebot konnte nicht");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    await step("its key leaves a sheet open that a press beside it would close", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Angebot öffnen" }));
      const sheet = await screen.findByRole("dialog", { name: "Angebot 2026-0421." });
      await userEvent.click(screen.getByRole("button", { name: "Erneut", hidden: true }));
      await expect(retried).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(document.querySelector('[data-slot="toast"]')).toBeNull());
      await expect(sheet).toHaveAttribute("data-open");
    });
  },
};

/** Opens the consent card on its settings, as a link in the page's footer would. */
function OpenConsentSettings() {
  const { openSettings } = useConsent();
  useEffect(openSettings, [openSettings]);
  return null;
}

/**
 * As a test: on a small phone the consent card has no room above it, and its keys stay free. Opened
 * again after an answer, a press beside it closes it, but not one in the toast.
 */
export const OverConsentCard: Story = {
  ...sized(390, 667),
  render: function Render() {
    const [jar] = useState(() =>
      createMemoryJar({
        "lf-consent": encodeConsent(
          { revision: sampleConsentConfig.revision, decidedAt: Date.now(), granted: [] },
          sampleConsentConfig,
        ),
      }),
    );
    return (
      <ConsentProvider
        config={sampleConsentConfig}
        jar={jar}
        privacyHref="#datenschutz"
        imprintHref="#impressum"
      >
        <Page seeded>
          <OpenConsentSettings />
        </Page>
      </ConsentProvider>
    );
  },
  play: async ({ userEvent }) => {
    retried.mockClear();
    const card = await screen.findByRole("dialog", { name: /Einstellungen|Cookies/ });
    await waitFor(() => expect(card.getAnimations({ subtree: true })).toHaveLength(0), SETTLED);
    await standing();
    const footer = card.querySelector<HTMLElement>('[data-slot="consent-footer"]')!;
    await clearOf(within(footer).getAllByRole("button"));
    await userEvent.click(within(shown()!).getByText("Der Server antwortet nicht."));
    await userEvent.click(screen.getByRole("button", { name: "Erneut", hidden: true }));
    await expect(retried).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(shown()).toBeNull());
    await expect(card).toHaveAttribute("data-open");
  },
};

/**
 * As a test: a bar of actions stands at the window's foot behind the dialog and lifts the toast
 * out of its corner, which would do without the bar. The dialog's keys stay free all the same.
 */
export const OverDialogAndBar: Story = {
  ...sized(390, 600),
  render: () => (
    <>
      <OfferDialog seeded facts={4} />
      <ActionBar open count={2} onClear={() => undefined}>
        <ActionBarButton icon={SentIcon} label="Senden" />
      </ActionBar>
    </>
  ),
  play: async () => {
    const sheet = await screen.findByRole("dialog", { name: "Angebot 2026-0421." });
    await standing();
    const bar = document.querySelector('[data-slot="action-bar"]')!.getBoundingClientRect();
    await expect(bar.bottom).toBeGreaterThan(window.innerHeight - 64);
    await clearOf(within(sheet).getAllByRole("button"));
  },
};

const saveBarStaysFree: Story["play"] = async ({ userEvent, step }) => {
  const sheet = await screen.findByRole("dialog", { name: "Schreinerei Mustermann." });
  const save = await within(sheet).findByRole("button", { name: "Speichern" });
  await waitFor(
    () => expect(save.closest('[data-slot="save-bar"]')!.getAnimations()).toHaveLength(0),
    SETTLED,
  );
  await standing();
  await clearOf(within(sheet).getAllByRole("button"));

  const body = sheet.querySelector<HTMLElement>('[data-slot$="-body"]')!;
  const end = body.scrollHeight - body.clientHeight;
  await expect(end).toBeGreaterThan(60);
  for (const scrolled of [60, end]) {
    await step(`the form scrolled by ${scrolled}px`, async () => {
      body.scrollTop = scrolled;
      // Two frames: one hears of the scroll, the next has placed the toast.
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      await standing();
      await clearOf(within(sheet).getAllByRole("button"));
    });
  }
  await userEvent.click(save);
};

/** As a test: a `SaveBar` in a sheet counts as its keys, also over the footer's. */
export const OverSaveBar: Story = {
  ...sized(390, 600),
  render: () => <CustomerDialog />,
  play: saveBarStaysFree,
};

export const OverSaveBarInDrawer: Story = {
  ...sized(390, 600),
  render: () => <CustomerDrawer />,
  play: saveBarStaysFree,
};

/** As a test: with no sheet open, a menu opened after the toast lies over it. */
export const UnderMenu: Story = {
  ...sized(390, 480),
  render: () => (
    <Page seeded>
      <div className="flex justify-end p-6 pt-64">
        <Menu>
          <MenuTrigger render={<Button />}>Aktionen</MenuTrigger>
          <MenuContent align="end">
            {["Öffnen", "Umbenennen", "Verschieben", "Kopieren", "Löschen"].map((name) => (
              <MenuItem key={name}>{name}</MenuItem>
            ))}
          </MenuContent>
        </Menu>
      </div>
    </Page>
  ),
  play: async ({ canvas, userEvent }) => {
    const item = await standing();
    await userEvent.click(canvas.getByRole("button", { name: "Aktionen" }));
    const menu = await screen.findByRole("menu");
    await waitFor(() => expect(menu.getAnimations()).toHaveLength(0), SETTLED);
    await expect(overlap(menu.getBoundingClientRect(), item.getBoundingClientRect())).toBe(true);
    for (const entry of within(menu).getAllByRole("menuitem")) {
      await expect(pressable(entry)).toBe(true);
    }
  },
};
