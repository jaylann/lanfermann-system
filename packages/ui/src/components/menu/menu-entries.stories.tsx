import {
  Archive02Icon,
  CheckmarkSquare02Icon,
  CloudOffIcon,
  Folder01Icon,
  Link01Icon,
  PencilEdit02Icon,
  PresentationBarChart01Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { ShortcutProvider } from "@/components/shortcut/shortcut";
import { ChevronDownGlyph } from "@/internal/glyphs";

import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "./menu";
import { MenuEntries, type MenuEntriesProps, type MenuEntry, menuSheetProps } from "./menu-entries";

const meta = {
  title: "Components/MenuEntries",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 440, height: 500 }, clip: "viewport" },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type DeckAction =
  | "auswaehlen"
  | "oeffnen"
  | "praesentieren"
  | "link"
  | "umbenennen"
  | "projekt"
  | "archivieren"
  | "zuruecknehmen"
  | "loeschen";

const PROJECTS = [
  { slug: "", name: "Kein Projekt" },
  { slug: "vertrieb", name: "Vertrieb" },
  { slug: "stadtwerke", name: "Stadtwerke Lüneburg" },
];

const REFUSAL = "Nimm zuerst die Veröffentlichung zurück.";

/** What the menus below report. */
const chosen = fn();

/**
 * A deck's menu as a page builds it: one list of entries, the project's submenu holding its
 * answer in the page's state, and deleting refused while a version is online.
 */
function DeckMenu({
  open = false,
  reasons,
}: {
  open?: boolean;
  reasons?: MenuEntriesProps["reasons"];
}) {
  const [project, setProject] = useState("vertrieb");
  const entries: MenuEntry<DeckAction>[] = [
    {
      id: "auswaehlen",
      group: "oeffnen",
      label: "Auswählen",
      icon: CheckmarkSquare02Icon,
      touchOnly: true,
    },
    { id: "oeffnen", group: "oeffnen", label: "Öffnen", icon: ViewIcon },
    {
      id: "praesentieren",
      group: "oeffnen",
      label: "Präsentieren",
      icon: PresentationBarChart01Icon,
    },
    { id: "link", group: "oeffnen", label: "Link kopieren", icon: Link01Icon, shortcut: "mod+c" },
    { id: "umbenennen", group: "ordnen", label: "Umbenennen", icon: PencilEdit02Icon },
    {
      id: "projekt",
      kind: "submenu",
      group: "ordnen",
      label: "Projekt",
      icon: Folder01Icon,
      value: PROJECTS.find((choice) => choice.slug === project)?.name,
      render: () => (
        <MenuRadioGroup
          value={project}
          onValueChange={(next: unknown) => {
            if (typeof next === "string") setProject(next);
          }}
        >
          {PROJECTS.map((choice) => (
            <MenuRadioItem key={choice.slug} value={choice.slug}>
              {choice.name}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      ),
    },
    { id: "archivieren", group: "ordnen", label: "Archivieren", icon: Archive02Icon },
    {
      id: "zuruecknehmen",
      group: "online",
      label: "Veröffentlichung zurücknehmen …",
      icon: CloudOffIcon,
      tone: "danger",
    },
    {
      id: "loeschen",
      group: "online",
      label: "Löschen",
      remove: true,
      shortcut: "mod+backspace",
      refused: REFUSAL,
    },
  ];
  return (
    <ShortcutProvider platform="apple">
      <Menu defaultOpen={open} modal={!open}>
        <MenuTrigger
          render={
            <Button>
              Angebot Stadtwerke
              <ChevronDownGlyph className="text-fg-muted" />
            </Button>
          }
        />
        <MenuContent>
          <MenuEntries entries={entries} onSelect={chosen} reasons={reasons} />
        </MenuContent>
      </Menu>
    </ShortcutProvider>
  );
}

/**
 * A deck's menu from its list of entries: groups under rules, the keys at a row's end, the
 * project's submenu with its answer on its row, the destructive rows last, and deleting refused
 * with its reason under its words. "Auswählen" is there on a touch screen only.
 */
export const Open: Story = {
  parameters: { visual: { target: '[data-slot="menu-item"]' } },
  render: () => <DeckMenu open />,
};

/**
 * The keyboard path, as a test: the arrows pass the touch-only row a pointer does not see and
 * reach every other one, the refused row too, which is disabled, says why and chooses nothing;
 * ArrowRight opens the project's submenu, and Enter on a row reports its id.
 */
export const Keyboard: Story = {
  render: () => <DeckMenu />,
  play: async ({ canvas, userEvent, step }) => {
    chosen.mockClear();
    const trigger = canvas.getByRole("button", { name: "Angebot Stadtwerke" });
    const item = (name: string | RegExp) => screen.getByRole("menuitem", { name });
    // A test browser points with a mouse, so the touch-only row is hidden; on a touch screen
    // the arrows reach it first.
    const pointer = window.matchMedia("(pointer: fine)").matches;

    await step("Enter opens the menu on its first row this screen shows", async () => {
      await userEvent.tab();
      await expect(trigger).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      if (pointer) {
        await waitFor(() => expect(item("Öffnen")).toHaveFocus());
        // Hidden, so not a row a screen reader is offered either.
        await expect(screen.getByText("Auswählen")).not.toBeVisible();
      } else {
        await waitFor(() => expect(item("Auswählen")).toHaveFocus());
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(item("Öffnen")).toHaveFocus());
      }
    });

    await step("ArrowUp wraps to the refused row: reached, disabled, with its reason", async () => {
      if (!pointer) await userEvent.keyboard("{ArrowUp}");
      await userEvent.keyboard("{ArrowUp}");
      const refused = item(/^Löschen/);
      await waitFor(() => expect(refused).toHaveFocus());
      await expect(refused).toHaveAttribute("aria-disabled", "true");
      // Heard as it is seen: its words, then why.
      await expect(refused).toHaveAccessibleName(/^Löschen\s*Nimm zuerst/);
    });

    await step("Enter on the refused row chooses nothing and leaves the menu open", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(chosen).not.toHaveBeenCalled();
      await expect(screen.getAllByRole("menu")).toHaveLength(1);
      await expect(item(/^Löschen/)).toHaveFocus();
    });

    await step("ArrowDown wraps back and walks every row to the submenu", async () => {
      await userEvent.keyboard("{ArrowDown}");
      if (!pointer) {
        await waitFor(() => expect(item("Auswählen")).toHaveFocus());
        await userEvent.keyboard("{ArrowDown}");
      }
      await waitFor(() => expect(item("Öffnen")).toHaveFocus());
      for (const name of ["Präsentieren", /^Link kopieren/, "Umbenennen"]) {
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(item(name)).toHaveFocus());
      }
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(item(/^Projekt/)).toHaveFocus());
      await expect(item(/^Projekt/)).toHaveTextContent("Vertrieb");
    });

    await step("ArrowRight opens the submenu, ArrowLeft leaves it", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(screen.getAllByRole("menu")).toHaveLength(2));
      await waitFor(() =>
        expect(screen.getByRole("menuitemradio", { name: "Kein Projekt" })).toHaveFocus(),
      );
      await expect(screen.getByRole("menuitemradio", { name: "Vertrieb" })).toBeChecked();
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(screen.getAllByRole("menu")).toHaveLength(1));
      await expect(item(/^Projekt/)).toHaveFocus();
      await expect(chosen).not.toHaveBeenCalled();
    });

    await step("Enter on a row reports its id and closes the menu", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(item("Archivieren")).toHaveFocus());
      await userEvent.keyboard("{Enter}");
      await expect(chosen).toHaveBeenCalledOnce();
      await expect(chosen).toHaveBeenCalledWith("archivieren");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
      await expect(trigger).toHaveFocus();
    });
  },
};

/**
 * The same menu with `reasons="tooltip"`: the refused row keeps the height of the others, and
 * says why in a tooltip beside it while the pointer or the keyboard is on it. A touch screen
 * never shows a tooltip, so a menu used on phones keeps the reason under the words.
 */
export const RefusedTooltip: Story = {
  name: "Refused tooltip",
  parameters: {
    visual: {
      viewport: { width: 640, height: 500 },
      target: '[data-slot="menu-item"][data-disabled]',
    },
  },
  render: () => <DeckMenu open reasons="tooltip" />,
};

/**
 * As a test: with the reason in a tooltip, the refused row is still reached by the arrows, read
 * as before (its words, then why), and reached, it shows the reason beside it.
 */
export const RefusedTooltipKeyboard: Story = {
  name: "Refused tooltip keyboard",
  render: () => <DeckMenu reasons="tooltip" />,
  play: async ({ canvas, userEvent }) => {
    chosen.mockClear();
    const trigger = canvas.getByRole("button", { name: "Angebot Stadtwerke" });
    await userEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    // From the menu itself, the first ArrowUp wraps to the last row.
    await userEvent.keyboard("{ArrowDown}{ArrowUp}");
    const refused = screen.getByRole("menuitem", { name: /^Löschen/ });
    await waitFor(() => expect(refused).toHaveFocus());
    await expect(refused).toHaveAttribute("aria-disabled", "true");
    await expect(refused).toHaveAccessibleName(/^Löschen\s*Nimm zuerst/);
    // Still drawn as a row of the menu, not as the tooltip's trigger.
    await expect(refused).toHaveAttribute("data-slot", "menu-item");
    const tip = await screen.findByText(REFUSAL, {
      selector: '[data-slot="menu-entries-reason-tip"]',
    });
    await waitFor(() => expect(tip).toBeVisible());
    // The open tooltip does not mark the row as if a popup of its own were open.
    await expect(refused).not.toHaveAttribute("data-popup-open");
    await userEvent.keyboard("{Enter}");
    await expect(chosen).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  },
};

/** What the row around the menu below hears. */
const rowOpened = fn();
const rowKeyed = fn();

const ROW_ENTRIES: MenuEntry<"link" | "archivieren">[] = [
  { id: "link", label: "Link kopieren", icon: Link01Icon },
  { id: "archivieren", label: "Archivieren", icon: Archive02Icon },
];

/**
 * As a test: a menu inside a row that opens on a click keeps its clicks to itself with
 * `menuSheetProps`, so choosing one of its rows does not open the row behind it.
 */
export const InsideARow: Story = {
  render: () => (
    <div
      onClick={() => {
        rowOpened();
      }}
      onKeyDown={() => {
        rowKeyed();
      }}
      className="flex items-center justify-between gap-4 rounded-lg border border-line p-3"
    >
      <span>Angebot Stadtwerke</span>
      <Menu>
        <MenuTrigger render={<Button size="sm">Weitere Aktionen</Button>} />
        <MenuContent align="end" {...menuSheetProps}>
          <MenuEntries entries={ROW_ENTRIES} onSelect={chosen} />
        </MenuContent>
      </Menu>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Weitere Aktionen" }));
    const row = await screen.findByRole("menuitem", { name: "Archivieren" });
    // The press on the trigger itself reaches the row; what happens in the sheet must not.
    rowOpened.mockClear();
    chosen.mockClear();
    await userEvent.click(row);
    await expect(chosen).toHaveBeenCalledOnce();
    await expect(chosen).toHaveBeenCalledWith("archivieren");
    await expect(rowOpened).not.toHaveBeenCalled();

    // Keys in the sheet stay there too: Enter on a row does not reach the row behind it.
    await userEvent.click(canvas.getByRole("button", { name: "Weitere Aktionen" }));
    await screen.findByRole("menuitem", { name: "Archivieren" });
    rowKeyed.mockClear();
    chosen.mockClear();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(chosen).toHaveBeenCalledOnce();
    await expect(rowKeyed).not.toHaveBeenCalled();
  },
};
