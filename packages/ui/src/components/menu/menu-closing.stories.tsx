import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useRef, useState } from "react";
import { expect, fireEvent, fn, screen, waitFor, within } from "storybook/test";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/alert-dialog/alert-dialog";
import { Button } from "@/components/button/button";
import { Command, CommandContent, CommandTrigger } from "@/components/command/command";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/context-menu/context-menu";
import { DateField } from "@/components/date-field/date-field";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/dialog/dialog";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/drawer/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover/popover";
import { Select, SelectContent, SelectTrigger } from "@/components/select/select";

import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuLinkItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "./menu";

/** What a sheet's rows and keys report: nothing may reach it once the sheet is closing. */
const did = fn<(what?: unknown) => void>();

// What every sheet of the kit does while it fades out, as tests: the focus is back where it was as
// soon as it closes, and nothing in it takes a key any more.
const meta = {
  title: "Components/Menu/Closing",
  component: Menu,
  parameters: { layout: "padded", visual: { viewport: { width: 380, height: 200 } } },
  beforeEach: () => {
    did.mockClear();
  },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const focusIn = (role: string) =>
  waitFor(() => expect(screen.getByRole(role).contains(document.activeElement)).toBe(true));
const gone = (role: string) => waitFor(() => expect(screen.queryByRole(role)).toBeNull());

function Offer() {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Menu>
        <MenuTrigger render={<Button>Angebot</Button>} />
        <MenuContent>
          <MenuItem onClick={() => did("Duplizieren")}>Duplizieren</MenuItem>
          <MenuLinkItem
            href="#angebot"
            closeOnClick
            onClick={(event) => {
              event.preventDefault();
              did("Vorschau");
            }}
          >
            Vorschau
          </MenuLinkItem>
          <MenuCheckboxItem onCheckedChange={() => did("Beträge")}>Beträge zeigen</MenuCheckboxItem>
          <MenuSub>
            <MenuSubTrigger>Verschieben</MenuSubTrigger>
            <MenuSubContent>
              <MenuItem onClick={() => did("Archiv")}>Archiv</MenuItem>
              <MenuItem onClick={() => did("Entwürfe")}>Entwürfe</MenuItem>
            </MenuSubContent>
          </MenuSub>
          <MenuItem onClick={() => setAsking(true)}>Umbenennen …</MenuItem>
        </MenuContent>
      </Menu>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent>
          <DialogTitle>Angebot umbenennen.</DialogTitle>
          <input aria-label="Name" defaultValue="Bäckerei Kornprobst" className="text-fg" />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Space or Enter right after Escape presses the trigger, not the entry just turned down. */
export const AfterEscape: Story = {
  render: () => <Offer />,
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Angebot" });
    for (const [key, ms] of [
      ["{ }", 100],
      ["{Enter}", 100],
      ["{ }", 300],
      ["{Enter}", 600],
    ] as const) {
      await step(`${key} after ${ms} ms`, async () => {
        trigger.focus();
        await userEvent.keyboard("{Enter}");
        await focusIn("menu");
        await userEvent.keyboard("{Escape}");
        await expect(trigger).toHaveFocus();
        await pause(ms);
        await userEvent.keyboard(key);
        await expect(did).not.toHaveBeenCalled();
        // The key does what it says on the trigger: the menu is open again, also from its fade.
        await expect(trigger).toHaveAttribute("aria-expanded", "true");
        await focusIn("menu");
        await userEvent.keyboard("{Escape}");
        await gone("menu");
        await expect(trigger).toHaveFocus();
      });
    }
  },
};

/** The key that chooses an entry does not go on to the trigger, which has the focus by then. */
export const AfterAChoice: Story = {
  render: () => <Offer />,
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Angebot" });
    const open = async () => {
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await focusIn("menu");
    };
    for (const key of ["{Enter}", "{ }"]) {
      await step(`${key} on an entry`, async () => {
        await open();
        await userEvent.keyboard(key);
        await expect(did).toHaveBeenLastCalledWith("Duplizieren");
        await expect(trigger).toHaveFocus();
        await expect(trigger).toHaveAttribute("aria-expanded", "false");
        await gone("menu");
      });
    }
    await step("a link", async () => {
      await open();
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await expect(did).toHaveBeenLastCalledWith("Vorschau");
      await expect(trigger).toHaveFocus();
      await gone("menu");
    });
    await step("a checkbox keeps the menu, and the focus in it", async () => {
      await open();
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{ }");
      await expect(did).toHaveBeenLastCalledWith("Beträge");
      await expect(screen.getByRole("menuitemcheckbox")).toHaveFocus();
      await userEvent.keyboard("{Escape}");
      await gone("menu");
    });
  },
};

/** A submenu gives the focus back to its own row, a choice in it to the menu's trigger. */
export const Submenu: Story = {
  render: () => <Offer />,
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Angebot" });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await focusIn("menu");
    const row = screen.getByRole("menuitem", { name: "Verschieben" });
    const intoSub = async () => {
      row.focus();
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(screen.getByRole("menuitem", { name: "Archiv" })).toHaveFocus());
    };
    await step("ArrowLeft closes one level", async () => {
      await intoSub();
      await userEvent.keyboard("{ArrowLeft}");
      await expect(row).toHaveFocus();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await waitFor(() => expect(screen.getAllByRole("menu")).toHaveLength(1));
    });
    await step("a choice closes both", async () => {
      await intoSub();
      await userEvent.keyboard("{Enter}");
      await expect(did).toHaveBeenLastCalledWith("Archiv");
      await expect(trigger).toHaveFocus();
      await userEvent.keyboard("{ }");
      await expect(did).toHaveBeenCalledTimes(1);
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await focusIn("menu");
      await userEvent.keyboard("{Escape}");
      await gone("menu");
    });
  },
};

/** The dialog an entry opens has the focus, and gives it back to the menu's trigger. */
export const OpensADialog: Story = {
  render: () => <Offer />,
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Angebot" });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await focusIn("menu");
    screen.getByRole("menuitem", { name: "Umbenennen …" }).focus();
    await userEvent.keyboard("{Enter}");
    const name = await screen.findByRole("textbox", { name: "Name" });
    await waitFor(() => expect(name).toHaveFocus());
    // Still so once the menu has gone.
    await gone("menu");
    await pause(100);
    await expect(name).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

/** A press on an entry of a menu that is fading out does not reach it. */
export const LatePress: Story = {
  render: () => <Offer />,
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Angebot" });
    await userEvent.click(trigger);
    await focusIn("menu");
    const [first, link] = screen.getAllByRole("menuitem");
    await userEvent.click(first!);
    await expect(did).toHaveBeenCalledTimes(1);
    await expect(trigger).toHaveFocus();
    for (const entry of [first!, link!]) {
      await expect(entry).toBeInTheDocument();
      const { left, top } = entry.getBoundingClientRect();
      const pressed = document.elementFromPoint(left + 8, top + 8);
      await expect(entry.contains(pressed)).toBe(false);
    }
    await gone("menu");
    await expect(trigger).toHaveFocus();
  },
};

/**
 * Opened by the right button, the focus goes back to what had it. Where nothing had, there is
 * nothing to give it back to, and the menu itself takes no key.
 */
export const RightButton: Story = {
  render: () => (
    <ContextMenu>
      <ContextMenuTrigger className="flex items-center gap-4 rounded-xl bg-surface p-6 text-fg-body">
        <span>Angebot 2026-0418</span>
        <Button onClick={() => did("Öffnen")}>Öffnen</Button>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <MenuItem onClick={() => did("Löschen")}>Löschen</MenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const button = canvas.getByRole("button", { name: "Öffnen" });
    const openAndLeave = async () => {
      await fireEvent.contextMenu(canvas.getByText("Angebot 2026-0418"), {
        clientX: 60,
        clientY: 60,
      });
      await focusIn("menu");
      await userEvent.keyboard("{ArrowDown}");
      const entry = screen.getByRole("menuitem", { name: "Löschen" });
      await waitFor(() => expect(entry).toHaveFocus());
      await userEvent.keyboard("{Escape}");
    };
    for (const key of ["{ }", "{Enter}"]) {
      await step(`${key}, from a button`, async () => {
        did.mockClear();
        button.focus();
        await openAndLeave();
        await expect(button).toHaveFocus();
        await userEvent.keyboard(key);
        await expect(did.mock.calls).toEqual([["Öffnen"]]);
        await gone("menu");
        await expect(button).toHaveFocus();
      });
      await step(`${key}, from nowhere`, async () => {
        did.mockClear();
        button.blur();
        await openAndLeave();
        await userEvent.keyboard(key);
        // Not the entry. Base UI may have found the button by then: it had the focus last.
        await expect(did).not.toHaveBeenCalledWith("Löschen");
        await gone("menu");
      });
    }
  },
};

const wards = [
  { value: "kornprobst", label: "Bäckerei Kornprobst" },
  { value: "wachter", label: "Schreinerei Wachter" },
];

/** One of the kit's other sheets, and the role it has. */
const sheets: { role: string; name: string; sheet: ReactElement }[] = [
  {
    role: "listbox",
    name: "Auswahl",
    sheet: (
      <Select items={wards} defaultValue="kornprobst" onValueChange={did}>
        <SelectTrigger aria-label="Auswahl" />
        <SelectContent />
      </Select>
    ),
  },
  {
    role: "listbox",
    name: "Auswahl mit Suche",
    sheet: (
      <Select items={wards} defaultValue="kornprobst" search onValueChange={did}>
        <SelectTrigger aria-label="Auswahl mit Suche" />
        <SelectContent />
      </Select>
    ),
  },
  {
    role: "dialog",
    name: "Filter",
    sheet: (
      <Popover>
        <PopoverTrigger render={<Button>Filter</Button>} />
        <PopoverContent aria-label="Filter">
          <Button onClick={did}>Anwenden</Button>
        </PopoverContent>
      </Popover>
    ),
  },
  {
    role: "dialog",
    name: "Senden",
    sheet: (
      <Dialog>
        <DialogTrigger render={<Button>Senden</Button>} />
        <DialogContent>
          <DialogTitle>Angebot senden.</DialogTitle>
          <DialogClose render={<Button onClick={did}>Jetzt senden</Button>} />
        </DialogContent>
      </Dialog>
    ),
  },
  {
    role: "alertdialog",
    name: "Löschen",
    sheet: (
      <AlertDialog>
        <AlertDialogTrigger render={<Button>Löschen</Button>} />
        <AlertDialogContent>
          <AlertDialogTitle>Angebot löschen?</AlertDialogTitle>
          <AlertDialogClose render={<Button onClick={did}>Endgültig löschen</Button>} />
        </AlertDialogContent>
      </AlertDialog>
    ),
  },
  {
    role: "dialog",
    name: "Angaben",
    sheet: (
      <Drawer>
        <DrawerTrigger render={<Button>Angaben</Button>} />
        <DrawerContent>
          <DrawerTitle>Angaben.</DrawerTitle>
          <Button onClick={did}>Übernehmen</Button>
        </DrawerContent>
      </Drawer>
    ),
  },
  {
    role: "dialog",
    name: "Suchen",
    sheet: (
      <Command items={[{ value: "neu", label: "Neues Angebot", onSelect: did }]}>
        <CommandTrigger render={<Button>Suchen</Button>} />
        <CommandContent />
      </Command>
    ),
  },
];

/** The same for every other sheet of the kit that takes the focus. */
export const EverySheet: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {sheets.map(({ name, sheet }) => (
        <div key={name}>{sheet}</div>
      ))}
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    for (const { role, name } of sheets) {
      await step(name, async () => {
        const trigger = canvas.getByRole(/^Auswahl/.test(name) ? "combobox" : "button", { name });
        for (const key of ["{ }", "{Enter}"]) {
          trigger.focus();
          await userEvent.keyboard("{Enter}");
          await waitFor(() => expect(trigger).not.toHaveFocus());
          const sheet = await screen.findByRole(role);
          const button = within(sheet).queryAllByRole("button")[0];
          button?.focus();
          await userEvent.keyboard("{Escape}");
          await expect(trigger).toHaveFocus();
          await pause(100);
          await userEvent.keyboard(key);
          await expect(did).not.toHaveBeenCalled();
          await waitFor(() => expect(trigger).not.toHaveFocus());
          await userEvent.keyboard("{Escape}");
          await gone(role);
        }
      });
    }
  },
};

const saved = fn<() => void>();
const asked = fn(() => true);

/** A sheet that gives the focus to a button of the page's, which opens a dialog. */
function Named() {
  const send = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Popover>
        <PopoverTrigger render={<Button>Empfänger</Button>} />
        <PopoverContent aria-label="Empfänger" finalFocus={send}>
          <Button onClick={did}>Übernehmen</Button>
        </PopoverContent>
      </Popover>
      <Dialog>
        <DialogTrigger render={<Button ref={send}>Senden</Button>} />
        <DialogContent>
          <DialogTitle>Angebot senden.</DialogTitle>
          <input aria-label="Betreff" className="text-fg" />
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * A sheet that says itself where the focus goes is asked once it has gone, as ever, and takes no key
 * until then. A field in it that saves on blur saves nothing that Escape has given up.
 */
export const OwnReturn: Story = {
  beforeEach: () => {
    saved.mockClear();
    asked.mockClear();
  },
  render: () => (
    <div className="flex gap-3">
      <Popover>
        <PopoverTrigger render={<Button>Notiz</Button>} />
        <PopoverContent aria-label="Notiz" finalFocus={asked}>
          <Button onClick={did}>Anpinnen</Button>
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger render={<Button>Name</Button>} />
        <PopoverContent aria-label="Name">
          <input aria-label="Neuer Name" className="text-fg" onBlur={saved} />
        </PopoverContent>
      </Popover>
      <Named />
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    await step("asked once, after the fade", async () => {
      const trigger = canvas.getByRole("button", { name: "Notiz" });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await focusIn("dialog");
      await userEvent.keyboard("{Escape}");
      await pause(50);
      await userEvent.keyboard("{ }{Enter}");
      await expect(asked).not.toHaveBeenCalled();
      await waitFor(() => expect(trigger).toHaveFocus());
      await expect(asked).toHaveBeenCalledTimes(1);
      await expect(did).not.toHaveBeenCalled();
    });
    await step("a named element gets it after the fade, and keeps no dialog from it", async () => {
      const send = canvas.getByRole("button", { name: "Senden" });
      canvas.getByRole("button", { name: "Empfänger" }).focus();
      await userEvent.keyboard("{Enter}");
      await focusIn("dialog");
      await userEvent.keyboard("{Escape}");
      await pause(60);
      await userEvent.keyboard("{Enter}");
      await expect(did).not.toHaveBeenCalled();
      await pause(600);
      // Whatever the key did, the focus is not on a button behind an open dialog.
      await expect(send.closest("[aria-hidden=true]")).toBeNull();
      await expect(send).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      const subject = await screen.findByRole("textbox", { name: "Betreff" });
      await waitFor(() => expect(subject).toHaveFocus());
      await userEvent.keyboard("{Escape}");
      await expect(send).toHaveFocus();
      await gone("dialog");
    });
    await step("nothing is saved", async () => {
      const trigger = canvas.getByRole("button", { name: "Name" });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await focusIn("dialog");
      await userEvent.keyboard("Kornprobst{Escape}");
      await expect(trigger).toHaveFocus();
      await gone("dialog");
      await expect(saved).not.toHaveBeenCalled();
    });
  },
};

const chosen = fn<(date: string) => void>();
const left = fn<() => void>();

/**
 * Open again before it has faded, a sheet still holds the field that was typed into. That hears now
 * that the focus has left it: what was typed is read, and not lost.
 */
export const Reopened: Story = {
  beforeEach: () => {
    chosen.mockClear();
    left.mockClear();
  },
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button>Frist</Button>} />
      <PopoverContent aria-label="Frist">
        {/* First, so it gets the focus as the sheet opens again, and the date does not. */}
        <input aria-label="Notiz" className="text-fg" />
        <DateField aria-label="Datum" onValueChange={chosen} onBlur={left} />
      </PopoverContent>
    </Popover>
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Frist" });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    const date = await screen.findByRole("textbox", { name: "Datum" });
    await focusIn("dialog");
    date.focus();
    await userEvent.keyboard("24.12.2026{Escape}");
    await expect(trigger).toHaveFocus();
    await expect(left).not.toHaveBeenCalled();
    await pause(50);
    await userEvent.click(trigger);
    await expect(date).toBeInTheDocument();
    await userEvent.click(screen.getByRole("textbox", { name: "Notiz" }));
    await waitFor(() => expect(chosen).toHaveBeenLastCalledWith("2026-12-24"));
    await expect(date).toHaveValue("24.12.2026");
  },
};

/** A sheet that Ctrl and Enter close, and whose element can be exchanged while it is open. */
function Exchanged() {
  const [open, setOpen] = useState(false);
  const [other, setOther] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button>Entwurf</Button>} />
      <PopoverContent
        aria-label="Entwurf"
        render={other ? <section /> : <div />}
        onKeyDown={(event) => {
          if (event.ctrlKey && event.key === "Enter") setOpen(false);
        }}
      >
        <Button onClick={() => setOther(true)}>Umstellen</Button>
      </PopoverContent>
    </Popover>
  );
}

/** Only the key that closed the sheet is kept from the page, and nothing listens on once it is gone. */
export const LeavesNothingBehind: Story = {
  render: () => <Exchanged />,
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Entwurf" });
    const open = async () => {
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await focusIn("dialog");
    };
    await step("the key held with it is heard as it is let go", async () => {
      const heard: string[] = [];
      const listen = (event: KeyboardEvent) => heard.push(event.key);
      window.addEventListener("keyup", listen);
      try {
        await open();
        heard.length = 0;
        await userEvent.keyboard("{Control>}{Enter>}");
        await expect(trigger).toHaveFocus();
        await userEvent.keyboard("{/Control}{/Enter}");
      } finally {
        window.removeEventListener("keyup", listen);
      }
      await expect(heard).toEqual(["Control"]);
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await gone("dialog");
    });
    await step("the listeners of an element that was exchanged go too", async () => {
      const listening = new Set<unknown>();
      const add = window.addEventListener.bind(window);
      const remove = window.removeEventListener.bind(window);
      window.addEventListener = (...[type, listener, options]: Parameters<typeof add>) => {
        if (type === "keypress") listening.add(listener);
        add(type, listener, options);
      };
      window.removeEventListener = (...[type, listener, options]: Parameters<typeof remove>) => {
        if (type === "keypress") listening.delete(listener);
        remove(type, listener, options);
      };
      try {
        await open();
        await expect(listening.size).toBe(1);
        await userEvent.click(screen.getByRole("button", { name: "Umstellen" }));
        await waitFor(() => expect(screen.getByRole("dialog").tagName).toBe("SECTION"));
        await expect(listening.size).toBe(1);
        await userEvent.keyboard("{Escape}");
        await gone("dialog");
        await waitFor(() => expect(listening.size).toBe(0));
      } finally {
        window.addEventListener = add;
        window.removeEventListener = remove;
      }
    });
  },
};
