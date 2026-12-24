import {
  Calendar03Icon,
  Clock01Icon,
  Copy01Icon,
  Csv01Icon,
  Delete02Icon,
  Download01Icon,
  EuroIcon,
  FolderAddIcon,
  FolderMoveToIcon,
  FolderUpIcon,
  MailOpen01Icon,
  Notification01Icon,
  PaintBoardIcon,
  Pdf01Icon,
  PencilEdit02Icon,
  SortingAZ01Icon,
  Upload04Icon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { ShortcutProvider } from "@/components/shortcut/shortcut";
import { ChevronDownGlyph } from "@/internal/glyphs";

import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuRow,
  MenuRowKey,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "./menu";
import { MenuEntries } from "./menu-entries";

const meta = {
  title: "Components/Menu",
  component: Menu,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 380, height: 330 }, clip: "viewport" },
  },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Actions behind one trigger. The sheet grows out of it; the destructive one stands apart. */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [{ name: "open", click: '[data-slot="menu-trigger"]', frames: 8 }],
    },
  },
  render: () => (
    <Menu>
      <MenuTrigger
        render={
          <Button>
            Angebot
            <ChevronDownGlyph className="text-fg-muted" />
          </Button>
        }
      />
      <MenuContent>
        <MenuGroup>
          <MenuGroupLabel>Angebot 2026-0418</MenuGroupLabel>
          <MenuItem icon={PencilEdit02Icon}>Bearbeiten</MenuItem>
          <MenuItem icon={Copy01Icon}>Duplizieren</MenuItem>
          <MenuItem icon={Download01Icon}>Als PDF herunterladen</MenuItem>
        </MenuGroup>
        <MenuSeparator />
        {/* What removes stands last, under a line: the trash symbol in the danger tone. */}
        <MenuItem remove>Löschen</MenuItem>
      </MenuContent>
    </Menu>
  ),
};

/** The same menu, held open for the screenshots. */
export const Open: Story = {
  ...Default,
  parameters: {},
  render: () => (
    <Menu defaultOpen modal={false}>
      <MenuTrigger
        render={
          <Button>
            Angebot
            <ChevronDownGlyph className="text-fg-muted" />
          </Button>
        }
      />
      <MenuContent>
        <MenuGroup>
          <MenuGroupLabel>Angebot 2026-0418</MenuGroupLabel>
          <MenuItem icon={PencilEdit02Icon}>Bearbeiten</MenuItem>
          <MenuItem icon={Copy01Icon}>Duplizieren</MenuItem>
          <MenuItem icon={Download01Icon} disabled>
            Als PDF herunterladen
          </MenuItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuItem remove>Löschen</MenuItem>
      </MenuContent>
    </Menu>
  ),
};

/**
 * Options inside a menu. Every row's words start at its left edge, the group labels' too; what
 * is on or chosen carries its mark at the right end.
 */
export const Options: Story = {
  parameters: { visual: { viewport: { width: 520, height: 360 }, clip: "viewport" } },
  render: () => (
    <Menu defaultOpen modal={false}>
      <MenuTrigger
        render={
          <Button>
            Ansicht
            <ChevronDownGlyph className="text-fg-muted" />
          </Button>
        }
      />
      <MenuContent>
        <MenuGroup>
          <MenuGroupLabel>Spalten</MenuGroupLabel>
          <MenuCheckboxItem defaultChecked>Kunde</MenuCheckboxItem>
          <MenuCheckboxItem defaultChecked>Betrag</MenuCheckboxItem>
          <MenuCheckboxItem>Zuletzt geändert</MenuCheckboxItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuRadioGroup defaultValue="datum">
          <MenuGroupLabel>Sortieren nach</MenuGroupLabel>
          <MenuRadioItem value="datum">Datum</MenuRadioItem>
          <MenuRadioItem value="betrag">Betrag</MenuRadioItem>
          <MenuRadioItem value="kunde">Kunde</MenuRadioItem>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuSub>
          <MenuSubTrigger>Exportieren</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem>Als PDF</MenuItem>
            <MenuItem>Als CSV</MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  ),
};

/** The same options, each with its symbol before its words. */
export const OptionsWithIcons: Story = {
  parameters: { visual: { viewport: { width: 520, height: 360 }, clip: "viewport" } },
  render: () => (
    <Menu defaultOpen modal={false}>
      <MenuTrigger
        render={
          <Button>
            Ansicht
            <ChevronDownGlyph className="text-fg-muted" />
          </Button>
        }
      />
      <MenuContent>
        <MenuGroup>
          <MenuGroupLabel>Spalten</MenuGroupLabel>
          <MenuCheckboxItem icon={UserIcon} defaultChecked>
            Kunde
          </MenuCheckboxItem>
          <MenuCheckboxItem icon={EuroIcon} defaultChecked>
            Betrag
          </MenuCheckboxItem>
          <MenuCheckboxItem icon={Clock01Icon}>Zuletzt geändert</MenuCheckboxItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuRadioGroup defaultValue="datum">
          <MenuGroupLabel>Sortieren nach</MenuGroupLabel>
          <MenuRadioItem icon={Calendar03Icon} value="datum">
            Datum
          </MenuRadioItem>
          <MenuRadioItem icon={EuroIcon} value="betrag">
            Betrag
          </MenuRadioItem>
          <MenuRadioItem icon={UserIcon} value="kunde">
            Kunde
          </MenuRadioItem>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuSub>
          <MenuSubTrigger icon={Download01Icon}>Exportieren</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem icon={Pdf01Icon}>Als PDF</MenuItem>
            <MenuItem icon={Csv01Icon}>Als CSV</MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  ),
};

/**
 * The keyboard path, as a test: Enter opens the menu on its first item, the arrows move,
 * ArrowRight and ArrowLeft enter and leave the submenu, and Escape closes the menu and hands the
 * focus back to the trigger.
 */
/**
 * A row that destroys: last, under a line, in the danger tone. Its highlight is the danger wash,
 * under the pointer and from the keyboard alike, so the row warns before it is pressed. Rows that
 * remove something are `remove` rows, which bring the trash symbol with the tone.
 */
export const Destructive: Story = {
  parameters: {
    visual: {
      viewport: { width: 380, height: 300 },
      clip: "viewport",
      target: '[data-tone="danger"]',
    },
  },
  render: () => (
    <Menu defaultOpen modal={false}>
      <MenuTrigger
        render={
          <Button>
            Datei
            <ChevronDownGlyph className="text-fg-muted" />
          </Button>
        }
      />
      <MenuContent>
        <MenuItem icon={PencilEdit02Icon}>Umbenennen</MenuItem>
        <MenuItem icon={Copy01Icon}>Adresse kopieren</MenuItem>
        <MenuItem icon={Download01Icon}>Herunterladen</MenuItem>
        <MenuSeparator />
        <MenuItem remove>In den Papierkorb</MenuItem>
        <MenuItem remove disabled>
          Endgültig löschen
        </MenuItem>
      </MenuContent>
    </Menu>
  ),
};

/** Points at the destructive row once the menu stands, so a still picture shows its highlight. */
function PointedAt() {
  useEffect(() => {
    let frame = requestAnimationFrame(function point() {
      const row = document.querySelector('[data-slot="menu-item"][data-tone="danger"]');
      if (!row) {
        frame = requestAnimationFrame(point);
        return;
      }
      for (const type of ["pointermove", "mousemove"])
        row.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 1, clientY: 1 }));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <ShortcutProvider platform="apple">
      <Menu defaultOpen modal={false}>
        <MenuTrigger
          render={
            <Button>
              Datei
              <ChevronDownGlyph className="text-fg-muted" />
            </Button>
          }
        />
        <MenuContent>
          <MenuItem icon={PencilEdit02Icon}>Umbenennen</MenuItem>
          <MenuItem icon={Download01Icon} shortcut="mod+s">
            Herunterladen
          </MenuItem>
          <MenuSeparator />
          <MenuItem remove shortcut="mod+backspace">
            In den Papierkorb
          </MenuItem>
        </MenuContent>
      </Menu>
    </ShortcutProvider>
  );
}

/**
 * The destructive row under the pointer: the danger wash in place of the grey highlight, and its
 * keys in the danger colour with its words and symbol.
 */
export const DestructiveHighlighted: Story = {
  parameters: { visual: { viewport: { width: 380, height: 250 }, clip: "viewport" } },
  render: () => <PointedAt />,
};

/**
 * A submenu that holds a choice names what is chosen: the `detail` stands muted before the
 * chevron, so the answer is read without opening the submenu.
 */
export const SubmenuDetail: Story = {
  parameters: { visual: { viewport: { width: 380, height: 250 }, clip: "viewport" } },
  render: () => (
    <Menu defaultOpen modal={false}>
      <MenuTrigger
        render={
          <Button>
            Konto
            <ChevronDownGlyph className="text-fg-muted" />
          </Button>
        }
      />
      <MenuContent className="min-w-60">
        <MenuItem icon={UserIcon}>Profil</MenuItem>
        <MenuSub>
          <MenuSubTrigger icon={PaintBoardIcon} detail="Hell">
            Erscheinungsbild
          </MenuSubTrigger>
          <MenuSubContent>
            <MenuRadioGroup defaultValue="hell">
              <MenuRadioItem value="system">System</MenuRadioItem>
              <MenuRadioItem value="hell">Hell</MenuRadioItem>
              <MenuRadioItem value="dunkel">Dunkel</MenuRadioItem>
            </MenuRadioGroup>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  ),
};

/**
 * As a test: the arrow keys reach the destructive row, which carries the tone and the highlight
 * together, and a disabled one is passed over in the danger colour's place.
 */
export const DestructiveKeyboard: Story = {
  render: () => (
    <Menu>
      <MenuTrigger render={<Button>Datei</Button>} />
      <MenuContent>
        <MenuItem>Umbenennen</MenuItem>
        <MenuSeparator />
        <MenuItem remove>In den Papierkorb</MenuItem>
      </MenuContent>
    </Menu>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Datei" }));
    const row = await screen.findByRole("menuitem", { name: "In den Papierkorb" });
    await expect(row).toHaveAttribute("data-tone", "danger");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await waitFor(() => expect(row).toHaveAttribute("data-highlighted"));
    const rest = getComputedStyle(screen.getByRole("menuitem", { name: "Umbenennen" }));
    const danger = getComputedStyle(row);
    await expect(danger.color).not.toBe(rest.color);
    await expect(danger.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    await userEvent.keyboard("{Escape}");
  },
};

const removed = fn();

/**
 * As a test: a remove row wears the trash symbol and the danger tone in either form, a
 * hand-written `MenuItem` and an entry of `MenuEntries`, over an `icon` and a `tone` of its own,
 * and draws the same symbol as a row given it by hand.
 */
export const Remove: Story = {
  render: () => (
    <Menu>
      <MenuTrigger render={<Button>Datei</Button>} />
      <MenuContent>
        <MenuItem icon={Copy01Icon}>Duplizieren</MenuItem>
        <MenuSeparator />
        {/* A list that gives every row a symbol may: `remove` outweighs it, and the tone. */}
        <MenuItem remove icon={Copy01Icon} tone="neutral">
          In den Papierkorb
        </MenuItem>
        <MenuEntries
          entries={[{ id: "leeren", label: "Papierkorb leeren", icon: Copy01Icon, remove: true }]}
          onSelect={removed}
        />
        <MenuItem tone="danger" icon={Delete02Icon}>
          Endgültig löschen
        </MenuItem>
      </MenuContent>
    </Menu>
  ),
  play: async ({ canvas, userEvent }) => {
    removed.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Datei" }));
    const row = (name: string) => screen.getByRole("menuitem", { name });
    const symbol = (name: string) => row(name).querySelector("svg")?.innerHTML;
    await waitFor(() => expect(row("Endgültig löschen")).toBeVisible());
    const trash = symbol("Endgültig löschen");
    await expect(trash).toBeTruthy();
    await expect(trash).not.toBe(symbol("Duplizieren"));
    for (const name of ["In den Papierkorb", "Papierkorb leeren"]) {
      await expect(row(name)).toHaveAttribute("data-tone", "danger");
      await expect(row(name).querySelectorAll("svg")).toHaveLength(1);
      await expect(symbol(name)).toBe(trash);
    }
    await expect(row("Duplizieren")).not.toHaveAttribute("data-tone");
    await userEvent.click(row("Papierkorb leeren"));
    await expect(removed).toHaveBeenCalledWith("leeren");
  },
};

export const Keyboard: Story = {
  render: () => (
    <Menu>
      <MenuTrigger
        render={
          <Button>
            Ansicht
            <ChevronDownGlyph className="text-fg-muted" />
          </Button>
        }
      />
      <MenuContent>
        <MenuItem>Bearbeiten</MenuItem>
        <MenuItem>Duplizieren</MenuItem>
        <MenuSeparator />
        <MenuSub>
          <MenuSubTrigger>Exportieren</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem>Als PDF</MenuItem>
            <MenuItem>Als CSV</MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Ansicht" });
    const item = (name: string) => screen.getByRole("menuitem", { name });

    await step("Enter opens the menu on its first item", async () => {
      await userEvent.tab();
      await expect(trigger).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(item("Bearbeiten")).toHaveFocus());
    });

    await step("ArrowDown walks to the submenu, ArrowRight enters it", async () => {
      await userEvent.keyboard("{ArrowDown}{ArrowDown}");
      await waitFor(() => expect(item("Exportieren")).toHaveFocus());
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(item("Als PDF")).toHaveFocus());
      await expect(screen.getAllByRole("menu")).toHaveLength(2);
    });

    await step("ArrowLeft leaves the submenu for the item that opened it", async () => {
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(screen.getAllByRole("menu")).toHaveLength(1));
      await expect(item("Exportieren")).toHaveFocus();
    });

    await step("Escape closes the menu and returns the focus", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
      await expect(trigger).toHaveFocus();
    });
  },
};

/**
 * Where a submenu opens, as a test: beside its row at the end of the line unless it is told a
 * side, and then on that side. Neither word reaches the sheet's element.
 */
export const SubmenuSide: Story = {
  render: () => (
    // In the middle of the window, so there is room for a sheet on either side.
    <div className="flex justify-center">
      <Menu>
        <MenuTrigger render={<Button>Ansicht</Button>} />
        <MenuContent>
          <MenuSub>
            <MenuSubTrigger>Exportieren</MenuSubTrigger>
            <MenuSubContent>
              <MenuItem>Als PDF</MenuItem>
            </MenuSubContent>
          </MenuSub>
          <MenuSub>
            <MenuSubTrigger>Teilen</MenuSubTrigger>
            <MenuSubContent side="left" align="end">
              <MenuItem>Per E-Mail</MenuItem>
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const item = (name: string) => screen.getByRole("menuitem", { name });
    /** The sheet a row stands in, and the part that places it. */
    const sheetOf = (name: string) => {
      const sheet = item(name).closest<HTMLElement>('[data-slot="menu-content"]');
      return { sheet, place: sheet?.closest<HTMLElement>('[data-slot="menu-positioner"]') };
    };

    await step("left alone, it opens at the end of its row, level with it", async () => {
      canvas.getByRole("button", { name: "Ansicht" }).focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(item("Exportieren")).toHaveFocus());
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(item("Als PDF")).toHaveFocus());
      await expect(sheetOf("Als PDF").place).toHaveAttribute("data-side", "inline-end");
      await expect(sheetOf("Als PDF").place).toHaveAttribute("data-align", "start");
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(item("Exportieren")).toHaveFocus());
    });

    await step("told a side and an alignment, it takes them", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(item("Teilen")).toHaveFocus());
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(item("Per E-Mail")).toHaveFocus());
      const { sheet, place } = sheetOf("Per E-Mail");
      await expect(place).toHaveAttribute("data-side", "left");
      await expect(place).toHaveAttribute("data-align", "end");
      await expect(sheet).not.toHaveAttribute("side");
      await expect(sheet).not.toHaveAttribute("align");
    });

    await step("ArrowLeft leaves it, and Escape closes the menu", async () => {
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(item("Teilen")).toHaveFocus());
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    });
  },
};

/**
 * A file menu whose rows show the keys that do the same on the page, at their ends: muted,
 * darker on the highlighted row, flat on a disabled one, in the danger colour on the destructive
 * one, and in the column of a submenu's chevron. The page binds the keys itself.
 */
export const Shortcuts: Story = {
  parameters: {
    visual: {
      viewport: { width: 420, height: 400 },
      clip: "viewport",
      target: '[data-slot="menu-item"]',
    },
  },
  render: () => (
    <ShortcutProvider platform="apple">
      <Menu defaultOpen modal={false}>
        <MenuTrigger
          render={
            <Button>
              Ordner
              <ChevronDownGlyph className="text-fg-muted" />
            </Button>
          }
        />
        <MenuContent>
          <MenuItem icon={FolderAddIcon} shortcut="shift+n">
            Neuer Ordner
          </MenuItem>
          <MenuItem icon={Upload04Icon} shortcut="mod+u">
            Dateien hochladen
          </MenuItem>
          <MenuItem icon={PencilEdit02Icon}>Umbenennen</MenuItem>
          <MenuItem icon={Copy01Icon} shortcut="mod+c">
            Adresse kopieren
          </MenuItem>
          <MenuItem icon={FolderMoveToIcon} shortcut="shift+m">
            Verschieben nach …
          </MenuItem>
          {/* In the top folder there is none above. */}
          <MenuItem icon={FolderUpIcon} shortcut="mod+up" disabled>
            Ordner darüber
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger icon={SortingAZ01Icon} detail="Name">
              Sortieren nach
            </MenuSubTrigger>
            <MenuSubContent>
              <MenuRadioGroup defaultValue="name">
                <MenuRadioItem value="name">Name</MenuRadioItem>
                <MenuRadioItem value="datum">Datum</MenuRadioItem>
                <MenuRadioItem value="groesse">Größe</MenuRadioItem>
              </MenuRadioGroup>
            </MenuSubContent>
          </MenuSub>
          <MenuSeparator />
          <MenuItem remove shortcut="mod+backspace">
            In den Papierkorb
          </MenuItem>
        </MenuContent>
      </Menu>
    </ShortcutProvider>
  ),
};

const reloaded = fn();

/** Rows that act, each with a fact at its end, alone and beside everything a row can be. */
function DetailedRows() {
  return (
    <ShortcutProvider platform="apple">
      <Menu defaultOpen modal={false}>
        <MenuTrigger
          render={
            <Button>
              Kundenliste
              <ChevronDownGlyph className="text-fg-muted" />
            </Button>
          }
        />
        <MenuContent className="w-80">
          <MenuItem icon={Clock01Icon} detail="Stand 14:20" onClick={reloaded}>
            Neu laden
          </MenuItem>
          <MenuItem icon={Download01Icon} detail="2,4 MB" shortcut="mod+s">
            Herunterladen
          </MenuItem>
          <MenuItem icon={Copy01Icon} shortcut="mod+c">
            Adresse kopieren
          </MenuItem>
          <MenuItem icon={Csv01Icon} detail="148 Zeilen">
            Mit allen Ansprechpartnern und Notizen als Tabelle ausgeben
          </MenuItem>
          <MenuItem icon={Upload04Icon} detail="kein Platz" shortcut="mod+u" disabled>
            Hochladen
          </MenuItem>
          <MenuSeparator />
          <MenuLinkItem href="#kunden" icon={UserIcon} detail="148" current>
            Alle Kunden
          </MenuLinkItem>
          <MenuLinkItem href="#termine" icon={Calendar03Icon} detail="12">
            Termine
          </MenuLinkItem>
          <MenuRow>
            <MenuLinkItem href="#mitteilungen" detail="vor 2 Tagen">
              Rechnung bezahlt
            </MenuLinkItem>
            <MenuRowKey icon={MailOpen01Icon} label="Als gelesen markieren" closeOnClick={false} />
          </MenuRow>
          <MenuSeparator />
          <MenuItem remove detail="3 Kunden" shortcut="mod+backspace">
            Löschen
          </MenuItem>
        </MenuContent>
      </Menu>
    </ShortcutProvider>
  );
}

/**
 * A fact at the end of a row that acts (`detail`), drawn as a checkbox row's and a submenu's: before
 * the keys where the row shows some, grey with a disabled row, and beside words that wrap.
 */
export const Details: Story = {
  parameters: {
    visual: {
      viewport: { width: 420, height: 440 },
      clip: "viewport",
      target: '[data-slot="menu-item"]',
    },
  },
  render: () => <DetailedRows />,
};

/** As a test: where the detail stands, what gives way to it, and that it is read with the words. */
export const DetailsKeyboard: Story = {
  beforeEach: () => {
    reloaded.mockClear();
  },
  render: () => <DetailedRows />,
  play: async ({ canvas, userEvent, step }) => {
    const menu = await screen.findByRole("menu");
    // The sheet grows as it opens: measured once it has its size.
    await waitFor(() => expect(menu).not.toHaveAttribute("data-starting-style"));
    await waitFor(() => expect(menu.getAnimations()).toHaveLength(0));
    const row = (name: RegExp) => within(menu).getByRole("menuitem", { name });
    const detailOf = (item: HTMLElement) =>
      item.querySelector<HTMLElement>('[data-slot="menu-item-detail"]')!;
    const right = (element: Element) => element.getBoundingClientRect().right;

    await step("it is read after the row's words", async () => {
      await expect(row(/^Neu laden Stand 14:20$/)).toBeInTheDocument();
      await expect(row(/^Alle Kunden 148$/)).toHaveAttribute("aria-current", "page");
    });
    await step("alone it ends the row, with keys it stands before them", async () => {
      const alone = row(/^Neu laden/);
      const end = right(alone) - parseFloat(getComputedStyle(alone).paddingRight);
      await expect(right(detailOf(alone))).toBeCloseTo(end, 0);
      const both = row(/^Herunterladen/);
      const keys = detailOf(both).nextElementSibling!;
      await expect(right(keys)).toBeCloseTo(end, 0);
      // Next to the keys, with no share of the free room between them.
      const gap = parseFloat(getComputedStyle(both).columnGap);
      await expect(keys.getBoundingClientRect().left - right(detailOf(both))).toBeCloseTo(gap, 0);
    });
    await step("long words wrap beside it", async () => {
      const long = row(/^Mit allen Ansprechpartnern/);
      await expect(long.offsetHeight).toBeGreaterThan(row(/^Neu laden/).offsetHeight);
      await expect(detailOf(long).offsetHeight).toBe(detailOf(row(/^Neu laden/)).offsetHeight);
      await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth);
    });
    await step("the row is still found by its words, and acts", async () => {
      menu.focus();
      await userEvent.keyboard("ne");
      await waitFor(() => expect(row(/^Neu laden/)).toHaveAttribute("data-highlighted"));
      await userEvent.keyboard("{Enter}");
      await expect(reloaded).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    });
    // Left open on that row, so its contrast is checked in its highlight too.
    await step("in a danger row it does not take the danger colour", async () => {
      canvas.getByRole("button", { name: "Kundenliste" }).focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() =>
        expect(screen.getByRole("menuitem", { name: /^Neu laden/ })).toHaveFocus(),
      );
      await userEvent.keyboard("{End}");
      const remove = screen.getByRole("menuitem", { name: /^Löschen 3 Kunden/ });
      await waitFor(() => expect(remove).toHaveAttribute("data-highlighted"));
      await expect(getComputedStyle(detailOf(remove)).color).not.toBe(
        getComputedStyle(remove).color,
      );
    });
  },
};

const MESSAGES = [
  { id: "rechnung", subject: "Rechnung 2026-0412", text: "Rechnung 2026-0412 wurde bezahlt" },
  {
    id: "angebot",
    subject: "Angebot 2026-0418",
    text: "Schreinerei Huber hat das Angebot 2026-0418 angenommen",
  },
  { id: "export", subject: "Export", text: "Der Export der Kundenliste ist fertig" },
] as const;

const markedRead = fn<(id: string) => void>();
const deleted = fn<(id: string) => void>();

/**
 * The messages behind a bell: each row opens its message, and carries the two things done to a
 * message without opening it.
 */
function Inbox({ open, links }: { open?: boolean; links?: boolean }) {
  return (
    <Menu defaultOpen={open} modal={open ? false : undefined}>
      <MenuTrigger
        render={
          <Button>
            <Icon icon={Notification01Icon} size={16} />
            Mitteilungen
          </Button>
        }
      />
      <MenuContent className="w-80">
        <MenuGroup>
          <MenuGroupLabel>Ungelesen</MenuGroupLabel>
          {MESSAGES.map((message) => (
            <MenuRow key={message.id}>
              {links ? (
                <MenuLinkItem href={`#mitteilung-${message.id}`}>{message.text}</MenuLinkItem>
              ) : (
                <MenuItem>{message.text}</MenuItem>
              )}
              <MenuRowKey
                icon={MailOpen01Icon}
                label={`${message.subject} als gelesen markieren`}
                // The row stays, so the next one can be marked without opening the menu again.
                closeOnClick={false}
                onClick={() => markedRead(message.id)}
              />
              <MenuRowKey
                remove
                label={`${message.subject} löschen`}
                onClick={() => deleted(message.id)}
              />
            </MenuRow>
          ))}
        </MenuGroup>
        <MenuSeparator />
        <MenuItem>Alle Mitteilungen anzeigen</MenuItem>
      </MenuContent>
    </Menu>
  );
}

/**
 * Rows with keys at their ends (`MenuRow`, `MenuRowKey`): the keys are quiet until their row is
 * reached, and a message of two lines keeps them in the middle of its height.
 */
export const Rows: Story = {
  parameters: {
    visual: {
      viewport: { width: 420, height: 300 },
      clip: "viewport",
      target: '[data-slot="menu-row"] [data-slot="menu-item"]',
    },
  },
  render: () => <Inbox open links />,
};

/** Points at the second row's last key once the menu stands, for a still picture. */
function InboxPointedAt() {
  useEffect(() => {
    let frame = requestAnimationFrame(function point() {
      const key = document.querySelectorAll('[data-slot="menu-row"]')[1]?.lastElementChild;
      if (!key) {
        frame = requestAnimationFrame(point);
        return;
      }
      for (const type of ["pointermove", "mousemove"])
        key.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 1, clientY: 1 }));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <Inbox open links />;
}

/**
 * A key under the pointer: its row wears one highlight for its whole width, its keys show, and
 * the key that removes takes the danger wash on its own face.
 */
export const RowsHighlighted: Story = {
  parameters: { visual: { viewport: { width: 420, height: 300 }, clip: "viewport" } },
  render: () => <InboxPointedAt />,
};

/**
 * The keyboard path of a row with keys, as a test: ArrowDown walks from a row's words to its
 * keys and on to the next row; the row is lit once for all three, and the reached key wears a
 * ring. A key that keeps the menu open leaves the focus where it is; one that closes it hands
 * the focus back to the trigger.
 */
export const RowsKeyboard: Story = {
  render: () => <Inbox />,
  play: async ({ canvas, userEvent, step }) => {
    markedRead.mockClear();
    deleted.mockClear();
    const trigger = canvas.getByRole("button", { name: "Mitteilungen" });
    const row = (index: number) => {
      const found = document.querySelectorAll<HTMLElement>('[data-slot="menu-row"]')[index];
      if (!found) throw new Error(`no row ${index}`);
      return found;
    };
    /** A row's items in the order the arrow keys walk them: its words, then its keys. */
    const items = (index: number) => within(row(index)).getAllByRole("menuitem");
    const item = (index: number, at: number) => {
      const found = items(index)[at];
      if (!found) throw new Error(`no item ${at} in row ${index}`);
      return found;
    };
    const lit = (element: Element) =>
      getComputedStyle(element).backgroundColor !== "rgba(0, 0, 0, 0)";
    const face = (key: Element) => {
      const found = key.querySelector('[data-slot="menu-row-key-face"]');
      if (!found) throw new Error("a key without a face");
      return found;
    };

    await step(
      "Enter opens the menu on the first row's words: the row is lit, not the item",
      async () => {
        await userEvent.tab();
        await expect(trigger).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(item(0, 0)).toHaveFocus());
        await expect(items(0)).toHaveLength(3);
        await expect(item(0, 0)).toHaveAccessibleName("Rechnung 2026-0412 wurde bezahlt");
        await expect(lit(row(0))).toBe(true);
        await expect(lit(item(0, 0))).toBe(false);
        await expect(getComputedStyle(item(0, 1)).opacity).toBe("1");
        await expect(lit(row(1))).toBe(false);
        await expect(getComputedStyle(item(1, 1)).opacity).toBe("0");
      },
    );

    await step(
      "ArrowDown reaches the row's keys, each with a ring on a row still lit",
      async () => {
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(item(0, 1)).toHaveFocus());
        await expect(item(0, 1)).toHaveAccessibleName("Rechnung 2026-0412 als gelesen markieren");
        await expect(lit(row(0))).toBe(true);
        await expect(lit(face(item(0, 1)))).toBe(true);
        await expect(getComputedStyle(face(item(0, 1))).outlineStyle).toBe("solid");
        await expect(getComputedStyle(face(item(0, 2))).outlineStyle).toBe("none");
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(item(0, 2)).toHaveFocus());
        await expect(item(0, 2)).toHaveAccessibleName("Rechnung 2026-0412 löschen");
        await expect(item(0, 2)).toHaveAttribute("data-tone", "danger");
        await expect(lit(row(0))).toBe(true);
      },
    );

    await step("then the next row, and the first goes quiet again", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(item(1, 0)).toHaveFocus());
      await expect(lit(row(1))).toBe(true);
      await expect(lit(row(0))).toBe(false);
      await expect(getComputedStyle(item(0, 1)).opacity).toBe("0");
    });

    await step("a key that keeps the menu open is pressed and keeps the focus", async () => {
      await userEvent.keyboard("{ArrowUp}{ArrowUp}");
      await waitFor(() => expect(item(0, 1)).toHaveFocus());
      await userEvent.keyboard("{Enter}");
      await expect(markedRead).toHaveBeenCalledTimes(1);
      await expect(markedRead).toHaveBeenCalledWith("rechnung");
      await expect(screen.getByRole("menu")).toBeVisible();
      await expect(item(0, 1)).toHaveFocus();
    });

    await step("the key that removes closes the menu and hands the focus back", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(item(0, 2)).toHaveFocus());
      await userEvent.keyboard("{Enter}");
      await expect(deleted).toHaveBeenCalledTimes(1);
      await expect(deleted).toHaveBeenCalledWith("rechnung");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
      await expect(trigger).toHaveFocus();
    });
  },
};

/** The saved views of a list, as a menu of places: the one that is open is marked. */
function Views({ open, keys }: { open?: boolean; keys?: boolean }) {
  const views = [
    { name: "Offene Angebote", icon: Clock01Icon },
    { name: "Diese Woche fällig", icon: Calendar03Icon },
    { name: "Große Aufträge", icon: EuroIcon, current: true },
  ];
  return (
    <Menu defaultOpen={open} modal={open ? false : undefined}>
      <MenuTrigger
        render={
          <Button>
            Ansichten
            <ChevronDownGlyph className="text-fg-muted" />
          </Button>
        }
      />
      <MenuContent className="min-w-60">
        {views.map(({ name, icon, current }) => {
          const link = (
            <MenuLinkItem key={name} href={`#${name}`} icon={icon} current={current}>
              {name}
            </MenuLinkItem>
          );
          return keys ? (
            <MenuRow key={name}>
              {link}
              <MenuRowKey remove label={`${name} löschen`} />
            </MenuRow>
          ) : (
            link
          );
        })}
        <MenuSeparator />
        {keys ? (
          <MenuItem icon={PencilEdit02Icon}>Ansicht speichern</MenuItem>
        ) : (
          <MenuItem remove>Ansicht löschen</MenuItem>
        )}
      </MenuContent>
    </Menu>
  );
}

/** Points at a part of the menu once it stands, for a still picture. */
function ViewsPointedAt({ at, keys }: { at: string; keys?: boolean }) {
  useEffect(() => {
    let frame = requestAnimationFrame(function point() {
      const part = document.querySelector(at);
      if (!part) {
        frame = requestAnimationFrame(point);
        return;
      }
      for (const type of ["pointermove", "mousemove"])
        part.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 1, clientY: 1 }));
    });
    return () => cancelAnimationFrame(frame);
  }, [at]);
  return <Views open keys={keys} />;
}

const views = { viewport: { width: 380, height: 240 }, clip: "viewport" } as const;

/**
 * A menu of places marks the one the reader is in (`current`): it stands on the tint, as the
 * current entry of a `Sidebar` does.
 */
export const Places: Story = {
  parameters: { visual: views },
  render: () => <Views open />,
};

/** The marked place under the pointer: its tint deepens, so it still says where one is. */
export const PlacesHighlighted: Story = {
  parameters: { visual: views },
  render: () => <ViewsPointedAt at='[data-slot="menu-item"][data-current]' />,
};

/** The row beside it under the pointer: the highlight is told from the tint next to it. */
export const PlacesNeighbour: Story = {
  parameters: { visual: views },
  render: () => <ViewsPointedAt at='[data-slot="menu-item"]:has(+ [data-current])' />,
};

/** In rows with keys the whole row wears the tint, as it wears the highlight. */
export const PlacesInRows: Story = {
  parameters: { visual: views },
  render: () => <Views open keys />,
};

/** Such a row reached on its key: one deeper tint under its words and its key. */
export const PlacesInRowsHighlighted: Story = {
  parameters: { visual: views },
  render: () => (
    <ViewsPointedAt
      keys
      at='[data-slot="menu-row"]:has([data-current]) [data-slot="menu-row-key"]'
    />
  ),
};

/**
 * A menu of places, as a test: the one being read says so, alone of all, and keeps a look of its
 * own while the arrow keys are on it, in a row with keys as well.
 */
export const PlacesKeyboard: Story = {
  render: () => (
    <div className="flex gap-4">
      <Views />
      <Views keys />
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const face = (element: Element) => getComputedStyle(element).backgroundColor;
    const none = "rgba(0, 0, 0, 0)";
    const [plain, keyed] = canvas.getAllByRole("button", { name: "Ansichten" });
    if (!plain || !keyed) throw new Error("The two menus are missing");
    const item = (name: string) => screen.getByRole("menuitem", { name });

    await step("the place one is in says so, and no other does", async () => {
      plain.focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(item("Offene Angebote")).toHaveFocus());
      await expect(screen.getAllByRole("menuitem", { current: "page" })).toEqual([
        item("Große Aufträge"),
      ]);
      await expect(item("Diese Woche fällig")).not.toHaveAttribute("aria-current");
    });

    await step("reached, it stands on a deeper tint, told from any other reached row", async () => {
      const rest = face(item("Große Aufträge"));
      await expect(rest).not.toBe(none);
      await userEvent.keyboard("{ArrowDown}");
      const neighbour = face(item("Diese Woche fällig"));
      await userEvent.keyboard("{ArrowDown}");
      await expect(item("Große Aufträge")).toHaveFocus();
      const reached = face(item("Große Aufträge"));
      await expect(new Set([none, rest, neighbour, reached]).size).toBe(4);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    });

    await step("in a row with keys the row wears it, on its words and on its keys", async () => {
      keyed.focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(item("Offene Angebote")).toHaveFocus());
      const row = item("Große Aufträge").closest('[data-slot="menu-row"]')!;
      const other = item("Offene Angebote").closest('[data-slot="menu-row"]')!;
      const [rest, hover] = [face(row), face(other)];
      await expect(rest).not.toBe(none);
      await expect(face(item("Große Aufträge"))).toBe(none);
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}");
      await expect(item("Große Aufträge")).toHaveFocus();
      const reached = face(row);
      await expect(new Set([none, rest, hover, reached]).size).toBe(4);
      await userEvent.keyboard("{ArrowDown}");
      await expect(item("Große Aufträge löschen")).toHaveFocus();
      await expect(face(row)).toBe(reached);
      await userEvent.keyboard("{Escape}");
    });
  },
};
