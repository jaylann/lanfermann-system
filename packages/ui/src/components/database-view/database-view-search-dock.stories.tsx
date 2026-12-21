import {
  Calendar03Icon,
  Home01Icon,
  NoteEditIcon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import { kindOf } from "@/components/attachment/kinds";
import { Button } from "@/components/button/button";
import { DetailPaneLayout, StickyDetailPane } from "@/components/detail-pane/detail-pane";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/dialog/dialog";
import { DockStack } from "@/components/dock-stack/dock-stack";
import { HERO } from "@/components/file-tile/story-files";
import type { SearchDockThumb } from "@/components/search-dock/search-dock";
import { Sidebar, SidebarContent, SidebarGroup, SidebarItem } from "@/components/sidebar/sidebar";
import { LocaleProvider } from "@/locale/locale";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewDetails } from "./database-view-details";
import { DatabaseViewSearchDock } from "./database-view-search-dock";
import { DatabaseViewSelectionBar } from "./database-view-selection-bar";
import { DatabaseViewSwitch } from "./database-view-switch";
import {
  DatabaseViewFilter,
  DatabaseViewNew,
  DatabaseViewOptions,
  DatabaseViewSearch,
  DatabaseViewSearchKey,
  DatabaseViewSort,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "./database-view-toolbar";
import { ITEMS, PROPERTIES } from "./story-data";
import type { DatabaseItem, DatabaseValue, DatabaseViewConfig } from "./types";

// `//` above the meta: a doc comment there becomes a second `parameters` key in Storybook.
// The search of a DatabaseView in a dock at the foot: F or `/` raises it, the records filter
// as it is typed into, and the first matches open with the arrows and Enter.
const meta = {
  title: "Components/DatabaseViewSearchDock",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 860 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** More jobs of the joinery, so the list is longer than a window. */
const MORE: [string, string, string, string, string, number][] = [
  ["b1", "Bettgestell aus Buche", "arbeit", "Familie Weber", "moebel", 2100],
  ["b2", "Couchtisch aus Nussbaum", "angebot", "Familie Kaya", "moebel", 1450],
  ["b3", "Dachfenster abdichten", "anfrage", "Familie Roth", "reparatur", 380],
  ["b4", "Einbauschrank unter der Schräge", "angebot", "Familie Lindner", "moebel", 3900],
  ["b5", "Werktisch für die Lehrwerkstatt", "arbeit", "Berufsschule Rosenheim", "moebel", 1800],
  ["b6", "Kellertreppe erneuern", "anfrage", "Familie Öztürk", "treppe", 4600],
  ["b7", "Nachttische in Kirsche", "abnahme", "Familie Brandl", "moebel", 960],
  ["b8", "Gartentor aus Douglasie", "fertig", "Familie Seidl", "aussen", 1250],
  ["b9", "Sitzbank für den Wartebereich", "arbeit", "Praxis Dr. Sommer", "moebel", 1100],
  ["b10", "Zimmertüren lackieren", "angebot", "Gasthof zur Post", "tueren", 2700],
  ["b11", "Stehtisch für die Bar", "anfrage", "Café Kornblume", "moebel", 640],
  ["b12", "Hochbeet aus Lärche", "fertig", "Kindergarten Sonnenschein", "aussen", 520],
  ["b13", "Wandvertäfelung im Gastraum", "arbeit", "Gasthof zur Post", "moebel", 6800],
  ["b14", "Kratzer im Eichenparkett", "anfrage", "Familie Huber", "reparatur", 290],
  ["b15", "Vitrine für Fundstücke", "angebot", "Heimatmuseum Prien", "moebel", 2300],
  ["b16", "Handlauf an der Außentreppe", "abnahme", "Familie Kaya", "treppe", 780],
  ["b17", "Küchenzeile im Ferienhaus", "arbeit", "Familie Weber", "kueche", 8900],
  ["b18", "Fensterbänke aus Eiche", "fertig", "Praxis Dr. Sommer", "tueren", 610],
];

const PEOPLE = ["maria", "jonas", "lena", "tobias"];

const LONG: DatabaseItem[] = [
  ...ITEMS,
  ...MORE.map(([id, title, status, customer, kind, amount], index): DatabaseItem => {
    const values: Record<string, DatabaseValue> = {
      status,
      kunde: customer,
      wer: [PEOPLE[index % PEOPLE.length] ?? "maria"],
      termin: `2026-12-${String(10 + (index % 18)).padStart(2, "0")}`,
      art: kind,
      hinweise: [],
      betrag: amount,
      bezahlt: status === "fertig",
    };
    return { id, title, values };
  }),
];

/** The view of these stories, its own, so another story's views do not change its pictures. */
const LIST: DatabaseViewConfig[] = [
  {
    id: "liste",
    label: "Liste",
    type: "list",
    groupBy: "status",
    shown: ["art", "wer", "termin", "betrag"],
  },
];

const opened = fn();

type DemoProps = {
  query?: string;
  open?: boolean;
  selected?: string[];
  /** The toolbar's search field instead of the dock, with these keys. */
  field?: string | readonly string[];
  /** The pictures of the matches (`DatabaseViewSearchDock`'s `thumb`). */
  thumb?: (item: DatabaseItem) => SearchDockThumb | undefined;
  /** Other records than the long list of jobs. */
  records?: DatabaseItem[];
  /** Where a kept search is said (`DatabaseViewSearchDock`'s `keptSearch`). */
  keptSearch?: "pill" | "chip";
  /** What opening a record does: the test's spy unless given. */
  onOpen?: (id: string) => void;
  /** The toolbar's key without the letter of its shortcut. */
  bare?: boolean;
  /** Other views than the plain list (one with a filter). */
  views?: DatabaseViewConfig[];
  /** The record whose details stand in a pane beside the list; a click on a row opens one. */
  details?: string | null;
};

/**
 * A list of jobs that searches in a dock, as a page would compose it. The view has no height of
 * its own: the docks stand at the window's foot however few records it shows.
 */
function Demo({
  query = "",
  open = false,
  selected,
  field,
  thumb,
  records = LONG,
  keptSearch,
  onOpen = opened,
  bare = false,
  views = LIST,
  details: initialDetails,
}: DemoProps) {
  const [items, setItems] = useState(records);
  const [details, setDetails] = useState(initialDetails ?? null);
  const paned = initialDetails !== undefined;
  return (
    <DatabaseView
      aria-label="Aufträge"
      properties={PROPERTIES}
      items={items}
      onItemsChange={(next) => setItems(next)}
      views={views}
      defaultQuery={query}
      defaultSelected={selected}
      onOpen={paned ? setDetails : onOpen}
      openOn={paned ? "click" : undefined}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewFilter />
        <DatabaseViewSort />
        <DatabaseViewOptions />
        {field === undefined ? (
          <DatabaseViewSearchKey shortcut={!bare} />
        ) : (
          <DatabaseViewSearch shortcut={field} />
        )}
        <DatabaseViewNew />
      </DatabaseViewToolbar>
      {paned ? (
        <DetailPaneLayout
          open={details !== null}
          onOpenChange={(next) => {
            if (!next) setDetails(null);
          }}
        >
          <DatabaseViewContent />
          <StickyDetailPane label="Auftrag" padded>
            {details !== null && <DatabaseViewDetails id={details} />}
          </StickyDetailPane>
        </DetailPaneLayout>
      ) : (
        <DatabaseViewContent />
      )}
      {field === undefined && (
        <DockStack>
          <DatabaseViewSearchDock defaultOpen={open} thumb={thumb} keptSearch={keptSearch} />
          <DatabaseViewSelectionBar />
        </DockStack>
      )}
    </DatabaseView>
  );
}

const dock = '[data-slot="search-dock"]';
const searchKey = '[data-slot="database-view-search-key"]';
const pillFace = '[data-slot="search-dock-pill-open"]';
const pillShown = '[data-slot="search-dock-pill"][data-open]';

/**
 * The dock open over a long list with „tisch“: the list shows the seven jobs that hold it, the
 * dock counts them and offers the first five as the list shows them, each with its state.
 */
export const Dock: Story = {
  parameters: {
    visual: {
      // A match taken: the dock closes with the search kept and becomes its pill, as one shape.
      motion: [{ name: "close", click: '[data-slot="search-dock-item"]', frames: 8 }],
    },
  },
  render: () => <Demo query="tisch" open />,
};

/**
 * Closed with the search kept: the dock's pill at the foot says it once, in sight wherever the
 * list is scrolled; its face raises the dock again and its cross clears the search. The toolbar
 * shows no chip.
 */
export const Closed: Story = {
  parameters: {
    visual: {
      target: pillFace,
      motion: [{ name: "raise", click: pillFace, frames: 8 }],
    },
  },
  render: () => <Demo query="tisch" />,
};

/**
 * The option for a view whose toolbar stays in sight (`keptSearch="chip"`): the kept search is
 * said in a chip under the toolbar („Suche: tisch“), whose face raises the dock again, and the
 * dock leaves no pill.
 */
export const ClosedChip: Story = {
  parameters: {
    visual: {
      target: '[data-slot="database-view-search-chip-open"]',
      motion: [{ name: "raise", click: '[data-slot="database-view-search-chip"]', frames: 8 }],
    },
  },
  render: () => <Demo query="tisch" keptSearch="chip" />,
};

/** Nothing holds the words: the list says so, and the dock counts none. */
export const NothingFound: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 560 } } },
  render: () => <Demo query="Wintergarten" open />,
};

/** Nothing searched: the toolbar's quiet key with the F that raises the dock from anywhere. */
export const Resting: Story = {
  parameters: {
    visual: {
      target: searchKey,
      motion: [{ name: "raise", click: searchKey, frames: 8 }],
    },
  },
  render: () => <Demo />,
};

/** The toolbar's key as the magnifier alone (`shortcut={false}`): F raises the dock all the same. */
export const RestingBare: Story = {
  parameters: { visual: { target: searchKey } },
  render: () => <Demo bare />,
};

/** As a test: the bare key shows no letter, and both a press and F still raise the dock. */
export const BareKey: Story = {
  render: () => <Demo bare />,
  play: async ({ canvasElement, userEvent }) => {
    const key = canvasElement.querySelector<HTMLElement>(searchKey)!;
    const isOpen = () => canvasElement.querySelector(dock)?.hasAttribute("data-open");
    await expect(key.querySelector('[data-slot="shortcut"]')).toBeNull();
    await expect(key.querySelectorAll("svg")).toHaveLength(1);
    await userEvent.click(key);
    await waitFor(() => expect(isOpen()).toBe(true));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(isOpen()).toBe(false));
    canvasElement.querySelector<HTMLElement>('[data-key="a1"]')!.focus();
    await userEvent.keyboard("f");
    await waitFor(() => expect(isOpen()).toBe(true));
  },
};

/** What some jobs carry: a photo of the site, or the quote as a document. */
const ATTACHED: Record<string, { name: string; type: string; src?: string }> = {
  b11: { name: "Bar_Abendlicht.webp", type: "image/webp", src: HERO },
  a1: { name: "Angebot_Esstisch_Eiche.pdf", type: "application/pdf" },
};

const pictureOf = (item: DatabaseItem): SearchDockThumb | undefined => {
  const file = ATTACHED[item.id];
  return file && { kind: kindOf(file), ...file };
};

/**
 * Matches with pictures (`thumb`): the bar's job shows its photo, the dining table its quote's
 * symbol, and the rest keep the empty place, so every label starts at the same line.
 */
export const Pictures: Story = {
  render: () => <Demo query="tisch" open thumb={pictureOf} />,
};

/** As a test: a picture is 24px, and its row keeps the height and the label line of the rest. */
export const PictureRows: Story = {
  render: () => <Demo query="tisch" open thumb={pictureOf} />,
  play: async ({ canvasElement }) => {
    const rows = () =>
      Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-slot="search-dock-item"]'));
    await waitFor(() => expect(rows()).toHaveLength(5));
    const pictured = rows().filter((row) => row.querySelector('[data-slot="file-thumb"]'));
    const plain = rows().find((row) => !row.querySelector('[data-slot="file-thumb"]'));
    await expect(pictured).toHaveLength(2);
    if (!plain) throw new Error("every match has a picture");
    const labelStart = (row: HTMLElement) => row.children[1]!.getBoundingClientRect().left;
    for (const row of pictured) {
      const picture = row.querySelector<HTMLElement>('[data-slot="file-thumb"]')!;
      // The dock may still be settling from its rise: compare to a hundredth of a pixel.
      await expect(picture.getBoundingClientRect().height).toBeCloseTo(24, 2);
      await expect(row.getBoundingClientRect().height).toBeCloseTo(
        plain.getBoundingClientRect().height,
        2,
      );
      await expect(Math.abs(labelStart(row) - labelStart(plain))).toBeLessThanOrEqual(0.5);
    }
  },
};

/** Two jobs chosen while the dock is open: the dock stands above the bar, both in one stack. */
export const WithSelection: Story = {
  render: () => <Demo query="tisch" open selected={["a1", "b2"]} />,
};

/** On a phone, the dock open with a search: it rises above the keyboard when typed into. */
export const Narrow: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Demo query="tisch" open />,
};

/**
 * On a phone, searched down to nothing: „Nichts gefunden“ at the top of the list, the dock at
 * the window's foot above the home indicator, where it opened.
 */
export const NarrowNothingFound: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Demo query="Wintergarten" open />,
};

/**
 * A long list with the dock open, typed into until nothing matches (the strip): the rows go and
 * „Nichts gefunden“ takes the top of the list, while the dock stays at the window's foot.
 */
export const SearchedToNothing: Story = {
  parameters: {
    visual: {
      motion: [
        {
          name: "type",
          click: '[data-slot="search-dock-input"]',
          type: "Wintergarten",
          frames: 8,
        },
      ],
    },
  },
  render: () => <Demo open />,
};

/** Three jobs only, so the list ends high in the window. */
const SHORT = LONG.filter((item) => ["a1", "b2", "b11"].includes(item.id));

/**
 * A short list before any search: nothing floats under it on a desktop, where the toolbar's key
 * raises the dock (a phone shows the round key at the window's foot).
 */
export const ShortList: Story = {
  render: () => <Demo records={SHORT} />,
};

/**
 * The short list with the dock raised: it opens at the window's foot, where it opens over a long
 * list too, and stays there however few rows the search leaves.
 */
export const ShortListOpen: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "type", click: '[data-slot="search-dock-input"]', type: "tisch", frames: 8 },
      ],
    },
  },
  render: () => <Demo records={SHORT} open />,
};

/** The list filtered to the finished jobs. */
const FINISHED: DatabaseViewConfig[] = LIST.map((view) => ({
  ...view,
  filters: [{ property: "status", values: ["fertig"] }],
}));

/**
 * Two enquiries chosen, then the view filtered to the finished jobs, which hides both: the bar
 * still counts them where it rose, under the search's place in the stack.
 */
export const FilterHidesChosen: Story = {
  render: () => <Demo views={FINISHED} selected={["b3", "b6"]} />,
};

/**
 * The docks beside an open record: the search's pill and the bar of what is chosen stand in the
 * middle of the list's column, clear of the pane, at the window's foot.
 */
export const BesidePane: Story = {
  render: () => <Demo query="tisch" selected={["a1", "b2"]} details="a1" />,
};

/**
 * A press on a row opens it in the pane (the strip): the list's column narrows, and the docks
 * travel with its edge to stay in its middle.
 */
export const PaneOpening: Story = {
  parameters: {
    visual: {
      motion: [{ name: "open", click: '[data-key="b2"]', frames: 8 }],
    },
  },
  render: () => <Demo query="tisch" selected={["a1"]} details={null} />,
};

/** Where `element`'s top stands once it has come to rest (its rise, the stack's glide). */
async function settledTop(element: Element): Promise<number> {
  let last = Number.NaN;
  let since = 0;
  await waitFor(
    async () => {
      const top = element.getBoundingClientRect().top;
      const now = performance.now();
      if (top !== last) {
        last = top;
        since = now;
      }
      await expect(now - since).toBeGreaterThan(250);
    },
    { timeout: 4000, interval: 50 },
  );
  return last;
}

const row = '[data-slot="database-view-row"]';
const bar = '[data-slot="action-bar"]';

/** The middle of a box, from the left of the window. */
const middle = (box: DOMRect) => box.left + box.width / 2;

/**
 * As a test of #430: halfway down a long list, the dock raised with F is typed into until
 * nothing matches, and cleared again. The page grows short under the reader and long again, but
 * the dock does not move by a pixel, and „Nichts gefunden“ stands at the top of the list. The
 * page has a gutter after the view, as an app's has: a dock at the view's end would ride up by
 * it.
 */
export const TypingKeepsPlace: Story = {
  render: () => (
    <div className="pb-6">
      <Demo />
    </div>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]')!;
    const face = canvasElement.querySelector(dock)!;
    const rows = () => canvasElement.querySelectorAll(row);
    const all = rows().length;
    window.scrollTo(0, (document.documentElement.scrollHeight - window.innerHeight) / 2);
    await userEvent.keyboard("f");
    await waitFor(() => expect(input).toHaveFocus());
    const before = await settledTop(face);

    await step("typed until nothing matches, the dock stays where it opened", async () => {
      await userEvent.type(input, "Wintergarten");
      await waitFor(() => expect(rows()).toHaveLength(0));
      await expect(Math.abs((await settledTop(face)) - before)).toBeLessThanOrEqual(1);
      // The page has grown short and the list's top is in sight, the empty state with it.
      const nothing = canvasElement.querySelector('[data-slot="database-view-nothing"]')!;
      await expect(nothing.getBoundingClientRect().bottom).toBeLessThan(before);
      await expect(nothing.getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
    });

    await step("cleared, the list comes back and the dock stays", async () => {
      await userEvent.clear(input);
      await waitFor(() => expect(rows()).toHaveLength(all));
      await expect(Math.abs((await settledTop(face)) - before)).toBeLessThanOrEqual(1);
    });
  },
};

/**
 * As a test of #430: two enquiries chosen, the bar risen; a filter to the finished jobs hides
 * both, and the bar keeps its place and its count; the filter taken off, it stays again.
 */
export const FilterKeepsBar: Story = {
  render: () => <Demo selected={["b3", "b6"]} />,
  play: async ({ canvasElement, userEvent, step }) => {
    const body = within(document.body);
    const face = canvasElement.querySelector(bar)!;
    const chosen = () => canvasElement.querySelectorAll('[data-key="b3"], [data-key="b6"]');
    const before = await settledTop(face);
    // The menu stays open between the two: a checkbox row keeps it open. Pressed as a click
    // only: the pointer's way into a submenu is the menu's own test, not this one's.
    const finished = async () => {
      const item = await body.findByRole("menuitemcheckbox", { name: /Abgeschlossen/ });
      item.click();
    };

    await step("a filter that hides the chosen leaves the bar where it stands", async () => {
      await userEvent.click(within(canvasElement).getByRole("button", { name: /Filter/ }));
      await userEvent.click(await body.findByRole("menuitem", { name: /Status/ }));
      await finished();
      await waitFor(() => expect(chosen()).toHaveLength(0));
      await expect(face).toHaveAttribute("data-open");
      await expect(face).toHaveTextContent(/2/);
      await expect(Math.abs((await settledTop(face)) - before)).toBeLessThanOrEqual(1);
    });

    await step("taken off, the chosen come back and the bar stays", async () => {
      await finished();
      await waitFor(() => expect(chosen()).toHaveLength(2));
      await expect(Math.abs((await settledTop(face)) - before)).toBeLessThanOrEqual(1);
    });
  },
};

/**
 * As a test: scrolled to the end of the list with the bar risen, the last row stands clear of it
 * (the docks keep their room at the view's end), and the bar stands at the window's foot.
 */
export const RoomAtTheEnd: Story = {
  render: () => <Demo selected={["a1"]} />,
  play: async ({ canvasElement }) => {
    const face = canvasElement.querySelector(bar)!;
    window.scrollTo(0, document.documentElement.scrollHeight);
    const top = await settledTop(face);
    const last = [...canvasElement.querySelectorAll(row)].at(-1)!;
    await expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(top);
    await expect(face.getBoundingClientRect().bottom).toBeGreaterThan(window.innerHeight - 64);
  },
};

/**
 * As a test: beside an open record the docks stand in the middle of the list's column, clear of
 * the pane.
 */
export const BesidePaneCentred: Story = {
  render: () => <Demo query="tisch" selected={["a1", "b2"]} details="a1" />,
  play: async ({ canvasElement }) => {
    const face = canvasElement.querySelector(bar)!;
    await settledTop(face);
    const layout = canvasElement.querySelector('[data-slot="detail-pane-layout"]')!;
    const column = layout.firstElementChild!.getBoundingClientRect();
    const pane = canvasElement.querySelector('[data-slot="detail-pane"]')!.getBoundingClientRect();
    const placed = face.getBoundingClientRect();
    await expect(Math.abs(middle(placed) - middle(column))).toBeLessThanOrEqual(1);
    await expect(placed.right).toBeLessThanOrEqual(pane.left);
    const pill = canvasElement.querySelector(pillShown)!.getBoundingClientRect();
    await expect(Math.abs(middle(pill) - middle(column))).toBeLessThanOrEqual(1);
  },
};

/** A page that goes on after the view: its notes, longer than the window. */
function LongerPage() {
  return (
    <>
      <Demo selected={["a1"]} />
      <section aria-label="Notizen" className="mt-12 flex min-h-[150vh] flex-col gap-2">
        <h2 className="text-lg font-medium text-fg">Notizen der Werkstatt</h2>
        <p className="text-fg-body">Die Hobelbank bekommt im Januar neue Messer.</p>
      </section>
    </>
  );
}

/**
 * As a test: on a page that goes on after the view, the docks leave when the view is scrolled out
 * of the window and come back with it; F raises the dock all the same.
 */
export const ScrolledAway: Story = {
  render: () => <LongerPage />,
  play: async ({ canvasElement, userEvent, step }) => {
    const face = canvasElement.querySelector<HTMLElement>(bar)!;
    const input = canvasElement.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]')!;
    const seen = () => getComputedStyle(face).visibility === "visible";
    await settledTop(face);
    await expect(seen()).toBe(true);

    await step("the view scrolled out of the window, the bar leaves", async () => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      await waitFor(() => expect(seen()).toBe(false));
    });

    await step("F raises the dock all the same, and it takes the focus", async () => {
      await userEvent.keyboard("f");
      await waitFor(() => expect(input).toHaveFocus());
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(input).not.toHaveFocus());
    });

    await step("scrolled back, the bar comes back", async () => {
      window.scrollTo(0, 0);
      await waitFor(() => expect(seen()).toBe(true));
    });
  },
};

/**
 * A page of the joinery's app: its sidebar beside the jobs, which stand in a column no wider
 * than 48rem in the middle of what the sidebar leaves.
 */
function BesideSidebarPage() {
  const [folded, setFolded] = useState(false);
  return (
    <div className="flex items-start">
      <Sidebar inline collapsed={folded} aria-label="Werkstatt">
        <SidebarContent>
          <SidebarGroup>
            <SidebarItem icon={Home01Icon} href="#uebersicht">
              Übersicht
            </SidebarItem>
            <SidebarItem icon={NoteEditIcon} href="#auftraege" current>
              Aufträge
            </SidebarItem>
            <SidebarItem icon={UserMultipleIcon} href="#kunden">
              Kunden
            </SidebarItem>
            <SidebarItem icon={Calendar03Icon} href="#termine">
              Termine
            </SidebarItem>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <main className="min-w-0 flex-1 px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          <Button
            data-testid="seitenleiste"
            variant="quiet"
            size="sm"
            className="self-start"
            aria-expanded={!folded}
            onClick={() => setFolded(!folded)}
          >
            {folded ? "Seitenleiste ausklappen" : "Seitenleiste einklappen"}
          </Button>
          <Demo query="tisch" selected={["a1", "b2"]} />
        </div>
      </main>
    </div>
  );
}

/**
 * The jobs in a column of their own beside the app's sidebar: the search's pill and the bar of
 * what is chosen stand in the middle of that column, not of the window. Folded (the strip), the
 * sidebar glides to its rail, the column moves left with it, and the docks travel along in the
 * same frames.
 */
export const BesideSidebar: Story = {
  parameters: {
    visual: {
      motion: [{ name: "fold", click: '[data-testid="seitenleiste"]', frames: 8 }],
    },
  },
  render: () => <BesideSidebarPage />,
};

/**
 * As a test: the sidebar folded, the view's column moves left while keeping its width, and in
 * every frame of the glide and after it the bar stands in the middle of the view.
 */
export const SidebarFoldKeepsCentre: Story = {
  render: () => <BesideSidebarPage />,
  play: async ({ canvasElement, userEvent }) => {
    const face = canvasElement.querySelector(bar)!;
    const view = canvasElement.querySelector('[data-slot="database-view"]')!;
    const off = () =>
      Math.abs(middle(face.getBoundingClientRect()) - middle(view.getBoundingClientRect()));
    await settledTop(face);
    await expect(off()).toBeLessThanOrEqual(1);
    const from = view.getBoundingClientRect();

    // Each frame of the glide, read after the frame's layout: the bar is never a frame behind.
    let worst = 0;
    let sampling = true;
    const sample = () => {
      worst = Math.max(worst, off());
      if (sampling) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    await userEvent.click(
      canvasElement.querySelector<HTMLElement>('[data-testid="seitenleiste"]')!,
    );
    await waitFor(async () => {
      await expect(from.left - view.getBoundingClientRect().left).toBeGreaterThan(40);
    });
    await settledTop(face);
    await new Promise((done) => setTimeout(done, 700));
    sampling = false;

    await expect(view.getBoundingClientRect().width).toBeCloseTo(from.width, 0);
    await expect(worst).toBeLessThanOrEqual(1);
    await expect(off()).toBeLessThanOrEqual(1);
  },
};

/**
 * A record picker: a dialog that lists the jobs to link an invoice to, searched in its dock. The
 * dock stands at the foot of the dialog's body, in the middle of the list, not of the window.
 */
function RecordPicker({
  query = "",
  unmoved = false,
}: {
  query?: string;
  /** The sheet with no transform, as under reduced motion: it then holds no fixed boxes. */
  unmoved?: boolean;
}) {
  return (
    <Dialog defaultOpen>
      <DialogContent
        className="max-w-3xl"
        style={unmoved ? { translate: "none", scale: "none" } : undefined}
        // A picker opens on its search: the caret stands in the dock, ready for a name.
        initialFocus={() =>
          document.querySelector<HTMLElement>(
            '[data-slot="dialog-content"] [data-slot="search-dock-input"]',
          )
        }
      >
        <DialogHeader>
          <DialogTitle>Auftrag verknüpfen</DialogTitle>
          <DialogDescription>
            Wähle den Auftrag, zu dem die Rechnung RE-2026-118 gehört.
          </DialogDescription>
        </DialogHeader>
        {/* A body of its own height, as a picker has: the dialog does not shrink as the list
            does. */}
        <DialogBody className="h-[28rem]">
          <Demo query={query} open />
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="quiet" />}>Abbrechen</DialogClose>
          <Button variant="primary">Verknüpfen</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The record picker open on „tisch“: its dock at the foot of the dialog's body with the first
 * matches above it, in the middle of the list.
 */
export const InDialog: Story = {
  render: () => <RecordPicker query="tisch" />,
};

/**
 * As a test: in a dialog's sheet (which holds fixed boxes, being placed by `translate`) the dock
 * stands in the middle of the list and at the foot of the dialog's body, and typing until
 * nothing matches leaves it there.
 */
export const InDialogKeepsPlace: Story = {
  render: () => <RecordPicker />,
  play: async (context) => keepsPlaceInDialog(context),
};

/**
 * As a test: the same in a sheet with no transform, as under reduced motion, where the sheet
 * holds no fixed boxes and the window's foot lies outside the dialog.
 */
export const InUnmovedDialogKeepsPlace: Story = {
  render: () => <RecordPicker unmoved />,
  play: async (context) => keepsPlaceInDialog(context),
};

/** Where the record picker's dock stands, and that typing down to nothing leaves it there. */
async function keepsPlaceInDialog({
  userEvent,
}: {
  userEvent: { type: (element: Element, text: string) => Promise<void> };
}) {
  const dialog = await within(document.body).findByRole("dialog");
  const face = dialog.querySelector(dock)!;
  const input = dialog.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]')!;
  const view = dialog.querySelector('[data-slot="database-view"]')!;
  const body = dialog.querySelector('[data-slot="dialog-body"]')!;
  const rows = () => dialog.querySelectorAll(row);
  // Open, seen and typed into from the start.
  await waitFor(() => expect(input).toHaveFocus());
  await expect(face).toHaveAttribute("data-open");
  await expect(getComputedStyle(face).visibility).toBe("visible");
  const before = await settledTop(face);
  const placed = face.getBoundingClientRect();
  const scroller = body.getBoundingClientRect();
  await expect(Math.abs(middle(placed) - middle(view.getBoundingClientRect()))).toBeLessThanOrEqual(
    1,
  );
  await expect(placed.left).toBeGreaterThanOrEqual(scroller.left);
  await expect(placed.right).toBeLessThanOrEqual(scroller.right);
  // At the body's foot, 16px above its edge, and not under the dialog's keys.
  await expect(Math.abs(scroller.bottom - 16 - placed.bottom)).toBeLessThanOrEqual(2);

  await userEvent.type(input, "Wintergarten");
  await waitFor(() => expect(rows()).toHaveLength(0));
  await expect(Math.abs((await settledTop(face)) - before)).toBeLessThanOrEqual(1);
}

/**
 * The keyboard's way, as a test: F raises the dock, typing filters the list and the count
 * follows, the arrows and Enter open a match, the search stays in the dock's pill, which raises
 * it again and takes the search back, one Escape clears and closes, `/` raises it too, and the
 * pill's cross clears a search that was kept.
 */
export const Keyboard: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement, userEvent, step }) => {
    opened.mockClear();
    const canvas = within(canvasElement);
    const input = canvasElement.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]')!;
    const rows = () => [...canvasElement.querySelectorAll('[data-slot="database-view-row"]')];
    const isOpen = () => canvasElement.querySelector(dock)?.hasAttribute("data-open");
    const pill = () => canvasElement.querySelector(pillShown);
    const face = () => canvasElement.querySelector<HTMLElement>(pillFace)!;
    const chip = () => canvasElement.querySelector('[data-slot="database-view-search-chip"]');
    const all = rows().length;
    // A row that holds the words, so it stays while the list is filtered.
    const row = canvasElement.querySelector<HTMLElement>('[data-key="a1"]')!;
    row.focus();

    await step("F raises the dock with the focus in its field, the F not typed", async () => {
      await userEvent.keyboard("f");
      await waitFor(() => expect(input).toHaveFocus());
      await expect(input).toHaveValue("");
      await expect(isOpen()).toBe(true);
    });

    await step("typing filters the list, and the count says how many", async () => {
      await userEvent.type(input, "tisch");
      await waitFor(() => expect(rows().length).toBe(7));
      for (const each of rows()) await expect(each.textContent?.toLowerCase()).toContain("tisch");
      const count = canvasElement.querySelector('[data-slot="search-dock-count"]');
      await waitFor(() => expect(count).toHaveTextContent(/7.*Treffer/));
      // At most five matches, the count telling the rest.
      await expect(canvas.getAllByRole("option")).toHaveLength(5);
    });

    await step("the arrows and Enter open a match; the search stays in the pill", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{Enter}");
      // The first match as the list shows it: „Stehtisch für die Bar“, under „Anfrage“.
      await expect(opened).toHaveBeenCalledWith("b11");
      await waitFor(() => expect(isOpen()).toBe(false));
      await waitFor(() => expect(row).toHaveFocus());
      await expect(pill()).not.toBeNull();
      await expect(face()).toHaveAccessibleName(/tisch.*7 Treffer/);
      await expect(rows().length).toBe(7);
      // Said once: the toolbar shows no chip.
      await expect(chip()).toBeNull();
    });

    await step("the pill raises the dock again, with the search in its field", async () => {
      await userEvent.click(face());
      await waitFor(() => expect(input).toHaveFocus());
      await expect(input).toHaveValue("tisch");
      await waitFor(() => expect(pill()).toBeNull());
    });

    await step("Enter on the words searches; the pill it came from takes the focus", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(isOpen()).toBe(false));
      await expect(pill()).not.toBeNull();
      await waitFor(() => expect(face()).toHaveFocus());
      await expect(chip()).toBeNull();
    });

    await step("Enter on the pill raises it; one Escape clears and closes", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(input).toHaveFocus());
      await expect(input).toHaveValue("tisch");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(isOpen()).toBe(false));
      await waitFor(() => expect(rows().length).toBe(all));
      await expect(pill()).toBeNull();
      // The pill it was raised from is gone: the toolbar's key takes the focus.
      await expect(canvasElement.querySelector(searchKey)).toHaveFocus();
    });

    await step("`/` raises it as well; a press elsewhere keeps the search", async () => {
      row.focus();
      await userEvent.keyboard("/");
      await waitFor(() => expect(input).toHaveFocus());
      await userEvent.type(input, "tisch");
      // The focus goes to a row, as a press on one takes it.
      row.focus();
      await waitFor(() => expect(isOpen()).toBe(false));
      await expect(pill()).not.toBeNull();
      await expect(chip()).toBeNull();
    });

    await step("the pill's cross clears it; the toolbar's key takes the focus", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Suche aufheben" }));
      await waitFor(() => expect(rows().length).toBe(all));
      await expect(pill()).toBeNull();
      await expect(canvasElement.querySelector(searchKey)).toHaveFocus();
    });

    await step("opened by F and closed by Escape, the focus is back on the row", async () => {
      row.focus();
      await userEvent.keyboard("f");
      await waitFor(() => expect(input).toHaveFocus());
      await userEvent.type(input, "tisch");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(isOpen()).toBe(false));
      await expect(row).toHaveFocus();
    });

    await step("then raised by the toolbar's key, a pick gives the focus to the key", async () => {
      // The dock's own memory still points at the row: the view's way wins.
      const key = canvasElement.querySelector<HTMLElement>(searchKey)!;
      await userEvent.click(key);
      await waitFor(() => expect(input).toHaveFocus());
      await userEvent.type(input, "esstisch");
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{Enter}");
      await expect(opened).toHaveBeenLastCalledWith("a1");
      await waitFor(() => expect(isOpen()).toBe(false));
      await expect(key).toHaveFocus();
    });

    await step("and an Escape on empty words gives it to the key as well", async () => {
      const key = canvasElement.querySelector<HTMLElement>(searchKey)!;
      await userEvent.click(canvas.getByRole("button", { name: "Suche aufheben" }));
      await userEvent.click(key);
      await waitFor(() => expect(input).toHaveFocus());
      await expect(input).toHaveValue("");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(isOpen()).toBe(false));
      await expect(key).toHaveFocus();
    });
  },
};

/**
 * Far down the list, as a test: with the toolbar's key out of sight, a search cleared from the
 * pill (Escape after raising the dock from it, or the pill's cross) gives the focus to a record
 * in sight, not to the key at the top, and the page does not scroll.
 */
export const KeyboardFarDown: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement, userEvent, step }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]')!;
    const isOpen = () => canvasElement.querySelector(dock)?.hasAttribute("data-open");
    const key = canvasElement.querySelector<HTMLElement>(searchKey)!;
    const inSight = (element: Element) => {
      const box = element.getBoundingClientRect();
      return box.bottom > 0 && box.top < window.innerHeight;
    };
    const rowInSight = () =>
      [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="database-view-row"]')]
        .filter(inSight)
        .at(-1)!;
    const expectRecordInSight = async () => {
      const active = document.activeElement as HTMLElement | null;
      await expect(active?.dataset.slot).toBe("database-view-row");
      await expect(inSight(active!)).toBe(true);
      // Seen, not only within the window: nothing (the dock, its pill) lies over its middle.
      const box = active!.getBoundingClientRect();
      const top = Math.max(box.top, 0);
      const bottom = Math.min(box.bottom, window.innerHeight);
      const hit = document.elementFromPoint(box.left + box.width / 2, (top + bottom) / 2);
      await expect(hit !== null && active!.contains(hit)).toBe(true);
    };
    // A search for „e“ keeps most of the list, so the page stays long while it is kept.
    const keepSearch = async () => {
      rowInSight().focus({ preventScroll: true });
      await userEvent.keyboard("f");
      await waitFor(() => expect(input).toHaveFocus());
      await userEvent.type(input, "e");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(isOpen()).toBe(false));
      await waitFor(() => expect(canvasElement.querySelector(pillShown)).not.toBeNull());
    };

    window.scrollTo(0, document.documentElement.scrollHeight);
    await waitFor(() => expect(inSight(key)).toBe(false));

    await step(
      "raised from the pill, Escape clears it; a record in sight takes the focus",
      async () => {
        await keepSearch();
        const scrolled = window.scrollY;
        await userEvent.click(canvasElement.querySelector<HTMLElement>(pillFace)!);
        await waitFor(() => expect(input).toHaveFocus());
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(isOpen()).toBe(false));
        await expect(key).not.toHaveFocus();
        await expectRecordInSight();
        await expect(Math.abs(window.scrollY - scrolled)).toBeLessThanOrEqual(1);
      },
    );

    await step("the pill's cross clears it; a record in sight takes the focus", async () => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      await keepSearch();
      const scrolled = window.scrollY;
      await userEvent.click(
        canvasElement.querySelector<HTMLElement>('[data-slot="search-dock-pill-clear"]')!,
      );
      await waitFor(() => expect(canvasElement.querySelector(pillShown)).toBeNull());
      await expect(key).not.toHaveFocus();
      await expectRecordInSight();
      await expect(Math.abs(window.scrollY - scrolled)).toBeLessThanOrEqual(1);
    });
  },
};

/**
 * A page's pane for an opened record, laid out before the view, that takes the focus as soon as
 * it is drawn (in the same commit, before the dock's own effects run).
 */
function RecordPane({ record, onClose }: { record: DatabaseItem; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => close.current?.focus());
  return (
    <section aria-label={record.title} data-testid="record-pane" className="mb-4 flex gap-2">
      <span className="text-control">{record.title}</span>
      <button ref={close} type="button" onClick={onClose}>
        Schließen
      </button>
    </section>
  );
}

/** A page that opens a record in a pane of its own. */
function OpenInPane() {
  const [record, setRecord] = useState<DatabaseItem | null>(null);
  return (
    <>
      {record && <RecordPane record={record} onClose={() => setRecord(null)} />}
      <Demo onOpen={(id) => setRecord(LONG.find((item) => item.id === id) ?? null)} />
    </>
  );
}

/**
 * As a test: a match opened from a dock raised from its pill opens the record in the page's
 * pane, which takes the focus in the same commit; the dock does not take it back to its pill.
 */
export const OpenFromPill: Story = {
  render: () => <OpenInPane />,
  play: async ({ canvasElement, userEvent, step }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]')!;
    const isOpen = () => canvasElement.querySelector(dock)?.hasAttribute("data-open");
    const row = canvasElement.querySelector<HTMLElement>('[data-key="a1"]')!;
    const pane = () => canvasElement.querySelector('[data-testid="record-pane"]');

    await step("a search kept in the pill", async () => {
      row.focus();
      await userEvent.keyboard("f");
      await waitFor(() => expect(input).toHaveFocus());
      await userEvent.type(input, "tisch");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(canvasElement.querySelector(pillShown)).not.toBeNull());
    });

    await step(
      "raised from the pill, a match opens in the pane, which keeps the focus",
      async () => {
        await userEvent.click(canvasElement.querySelector<HTMLElement>(pillFace)!);
        await waitFor(() => expect(input).toHaveFocus());
        await userEvent.keyboard("{ArrowDown}");
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(isOpen()).toBe(false));
        await waitFor(() => expect(pane()).not.toBeNull());
        await expect(pane()?.contains(document.activeElement)).toBe(true);
      },
    );
  },
};

/**
 * The chip's way (`keptSearch="chip"`), as a test: a search kept while the dock is closed is said
 * in the chip under the toolbar and nowhere else, the chip raises the dock again, one Escape
 * clears and closes with the focus on the toolbar's key, and the chip's cross clears the search.
 */
export const KeyboardChip: Story = {
  render: () => <Demo keptSearch="chip" />,
  play: async ({ canvasElement, userEvent, step }) => {
    const canvas = within(canvasElement);
    const input = canvasElement.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]')!;
    const rows = () => [...canvasElement.querySelectorAll('[data-slot="database-view-row"]')];
    const isOpen = () => canvasElement.querySelector(dock)?.hasAttribute("data-open");
    const chip = () => canvas.queryByRole("button", { name: "Suche: tisch" });
    const key = canvasElement.querySelector<HTMLElement>(searchKey)!;
    const all = rows().length;
    const row = canvasElement.querySelector<HTMLElement>('[data-key="a1"]')!;
    row.focus();

    await step(
      "a search closed with Enter stays in the chip; the dock leaves no pill",
      async () => {
        await userEvent.keyboard("f");
        await waitFor(() => expect(input).toHaveFocus());
        await userEvent.type(input, "tisch");
        await waitFor(() => expect(rows().length).toBe(7));
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(isOpen()).toBe(false));
        await waitFor(() => expect(row).toHaveFocus());
        await expect(chip()).not.toBeNull();
        await expect(canvasElement.querySelector(pillShown)).toBeNull();
      },
    );

    await step("the chip raises the dock again, with the search in its field", async () => {
      await userEvent.click(chip()!);
      await waitFor(() => expect(input).toHaveFocus());
      await expect(input).toHaveValue("tisch");
      await expect(chip()).toBeNull();
    });

    await step(
      "Enter closes it into the chip again; the toolbar's key takes the focus",
      async () => {
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(isOpen()).toBe(false));
        // The chip it was raised from left as the dock opened: the key stands in.
        await expect(key).toHaveFocus();
        await expect(chip()).not.toBeNull();
        await expect(canvasElement.querySelector(pillShown)).toBeNull();
      },
    );

    await step("one Escape clears the search and closes the dock", async () => {
      await userEvent.click(chip()!);
      await waitFor(() => expect(input).toHaveFocus());
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(isOpen()).toBe(false));
      await waitFor(() => expect(rows().length).toBe(all));
      await expect(chip()).toBeNull();
      await expect(key).toHaveFocus();
    });

    await step(
      "the chip's cross clears a kept search; the toolbar's key takes the focus",
      async () => {
        row.focus();
        await userEvent.keyboard("/");
        await waitFor(() => expect(input).toHaveFocus());
        await userEvent.type(input, "tisch");
        row.focus();
        await waitFor(() => expect(isOpen()).toBe(false));
        await expect(chip()).not.toBeNull();
        await userEvent.click(canvas.getByRole("button", { name: "Suche aufheben" }));
        await waitFor(() => expect(rows().length).toBe(all));
        await expect(chip()).toBeNull();
        await expect(key).toHaveFocus();
      },
    );
  },
};

/**
 * The toolbar's field with two keys, as a test: each brings the focus to it, and the field
 * shows the first.
 */
export const FieldKeys: Story = {
  render: () => <Demo field={["/", "mod+k"]} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const field = canvas.getByRole("searchbox", { name: "Einträge durchsuchen" });
    const row = canvasElement.querySelector<HTMLElement>('[data-slot="database-view-row"]')!;

    await step("the field shows its first key", async () => {
      const shown = canvasElement.querySelector('[data-slot="search-field-shortcut"]');
      await expect(shown).toHaveTextContent("/");
      await expect(shown).not.toHaveTextContent(/K/);
    });

    await step("`/` brings the focus to it", async () => {
      row.focus();
      await userEvent.keyboard("/");
      await expect(field).toHaveFocus();
    });

    await step("so does the second key", async () => {
      row.focus();
      await userEvent.keyboard("{Control>}k{/Control}");
      await expect(field).toHaveFocus();
    });
  },
};

/**
 * An English page that kept its German records (hub#1338): they carry `titleLang: "de"`, except
 * „Stehtisch für die Bar“, which the page did not tag.
 */
const TAGGED: DatabaseItem[] = LONG.map((item) =>
  item.id === "b11" ? item : { ...item, titleLang: "de" },
);

/**
 * As a test: a match's title carries its language on the label alone, not on the row (its state
 * and its action are the page's words), and a record without one gets none.
 */
export const TitleLanguage: Story = {
  decorators: [(story: () => ReactNode) => <LocaleProvider locale="en">{story()}</LocaleProvider>],
  render: () => <Demo query="tisch" open records={TAGGED} />,
  play: async ({ canvasElement }) => {
    const rows = () =>
      Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-slot="search-dock-item"]'));
    await waitFor(() => expect(rows()).toHaveLength(5));
    const untagged = rows().find((row) => row.textContent?.includes("Stehtisch für die Bar"));
    if (!untagged) throw new Error("„Stehtisch für die Bar“ is not among the matches");
    await expect(untagged.querySelector("[lang]")).toBeNull();
    for (const row of rows().filter((each) => each !== untagged)) {
      await expect(row).not.toHaveAttribute("lang");
      const labels = row.querySelectorAll("[lang]");
      await expect(labels).toHaveLength(1);
      await expect(labels[0]).toHaveAttribute("lang", "de");
      await expect(labels[0]?.textContent).toMatch(/tisch/i);
    }
  },
};
