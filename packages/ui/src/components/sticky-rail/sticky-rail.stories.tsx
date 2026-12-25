import { FolderLibraryIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import {
  AppShell,
  AppShellBar,
  AppShellMain,
  AppShellPage,
} from "@/components/app-shell/app-shell";
import {
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  Breadcrumbs,
} from "@/components/breadcrumbs/breadcrumbs";
import { Button } from "@/components/button/button";
import { Card } from "@/components/card/card";
import { Icon } from "@/components/icon/icon";
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderTitle,
} from "@/components/page-header/page-header";
import { SideNav, SideNavGroup, SideNavLink } from "@/components/side-nav/side-nav";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import { passesTheWheelOn } from "@/internal/story-wheel";

import { StickyRail } from "./sticky-rail";

const meta = {
  title: "Components/StickyRail",
  component: StickyRail,
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 1200, height: 700 }, clip: "viewport" },
  },
} satisfies Meta<typeof StickyRail>;

export default meta;
type Story = StoryObj;

type Folder = { id: string; name: string };

const FOLDERS: Folder[] = [
  { id: "angebote", name: "Angebote" },
  { id: "rechnungen", name: "Rechnungen" },
  { id: "plaene", name: "Pläne" },
  { id: "vertraege", name: "Verträge" },
  { id: "fotos", name: "Fotos" },
];

const CUSTOMERS = [
  ["Bäckerei Kornprobst", "Bad Aibling"],
  ["Friseursalon Haarscharf", "München"],
  ["Brauerei Auenhof Nord", "München"],
  ["Metzgerei Obermaier", "Wasserburg"],
  ["Blumen Seidl", "Prien"],
  ["Café Morgenlicht am Hang", "München"],
  ["Zimmerei Lechner", "Traunstein"],
  ["Optik Sonnleitner", "Rosenheim"],
  ["Elektro Wagner", "Kolbermoor"],
  ["Gärtnerei Weiß", "Bruckmühl"],
  ["Malerbetrieb Stadler", "Rosenheim"],
  ["Familie Berger", "Stephanskirchen"],
  ["Hotel Alpenblick", "Oberaudorf"],
  ["Apotheke am Markt", "Bad Endorf"],
  ["Kanzlei Hartl", "Rosenheim"],
  ["Weinhandlung Mayr", "Wasserburg"],
  ["Familie Brandl", "Raubling"],
  ["Physiotherapie Kern", "Kolbermoor"],
  ["Gasthof Post", "Aschau"],
  ["Kindergarten Sonnenschein", "Prien"],
  ["Familie Wimmer", "Riedering"],
  ["Autohaus Fuchs", "Rosenheim"],
  ["Buchhandlung Seitz", "Traunstein"],
  ["Familie Huber-Lang", "Neubeuern"],
] as const;

/** The folder of each document in turn: more offers and invoices than anything else. */
const ORDER = [0, 1, 0, 1, 2, 1, 0, 3, 1, 4, 0, 1, 2, 4, 1];

type Entry = { id: string; name: string; folder: Folder; customer: string; changed: string };

/** Thirty documents of a joinery, newest first: enough rows for the page to scroll. */
const DOCUMENTS: Entry[] = Array.from({ length: 30 }, (_, index) => {
  const folder = FOLDERS[ORDER[index % ORDER.length]!]!;
  const [customer, place] = CUSTOMERS[index % CUSTOMERS.length]!;
  const names: Record<string, string> = {
    angebote: `Angebot A-2026-${String(418 - index).padStart(4, "0")}`,
    rechnungen: `Rechnung RE-2026-${118 - index}`,
    plaene: `Aufmaß ${place}`,
    vertraege: `Wartungsvertrag ${customer}`,
    fotos: `Baustelle ${place}`,
  };
  return {
    id: `dokument-${index}`,
    name: names[folder.id]!,
    folder,
    customer,
    changed: `${28 - (index % 27)}. November 2026`,
  };
});

const countOf = (folder: Folder) => DOCUMENTS.filter((each) => each.folder === folder).length;

/** A count at the end of a folder's row. */
function Count({ children }: { children: number }) {
  return <span className="ml-auto pl-3 text-sm text-fg-muted tabular-nums">{children}</span>;
}

/** The folders, and with `customers` the customers too: then the rail is taller than the window. */
function Folders({ customers = false }: { customers?: boolean }) {
  return (
    <SideNav aria-label="Ordner">
      <SideNavGroup title="Ordner">
        <SideNavLink href="#alle" current>
          Alle Dokumente
          <Count>{DOCUMENTS.length}</Count>
        </SideNavLink>
        {FOLDERS.map((folder) => (
          <SideNavLink key={folder.id} href={`#${folder.id}`}>
            {folder.name}
            <Count>{countOf(folder)}</Count>
          </SideNavLink>
        ))}
      </SideNavGroup>
      {customers && (
        <SideNavGroup title="Kunden">
          {CUSTOMERS.map(([customer], index) => (
            <SideNavLink key={customer} href={`#kunde-${index + 1}`}>
              <span className="truncate">{customer}</span>
            </SideNavLink>
          ))}
        </SideNavGroup>
      )}
    </SideNav>
  );
}

/**
 * The documents of a joinery inside an app's shell: the folders in a rail beside the list. With
 * `folding`, a key in the page's header shows and hides the rail.
 */
function Documents({
  folding = false,
  initial = true,
  customers = false,
}: {
  folding?: boolean;
  initial?: boolean;
  customers?: boolean;
}) {
  const [shown, setShown] = useState(initial);
  return (
    <AppShell>
      <AppShellPage>
        <AppShellBar>
          <Breadcrumbs>
            <BreadcrumbItem>
              <BreadcrumbLink href="#uebersicht">Schreinerei Huber</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbItem>
              <BreadcrumbPage>Dokumente</BreadcrumbPage>
            </BreadcrumbItem>
          </Breadcrumbs>
        </AppShellBar>
        <AppShellMain className="flex flex-col gap-6">
          <PageHeader>
            <PageHeaderTitle>Dokumente.</PageHeaderTitle>
            {folding && (
              <PageHeaderActions>
                <Button
                  data-rail-key=""
                  size="sm"
                  aria-expanded={shown}
                  aria-controls="ordner"
                  onClick={() => setShown(!shown)}
                >
                  <Icon icon={FolderLibraryIcon} size={16} />
                  {shown ? "Ordner ausblenden" : "Ordner einblenden"}
                </Button>
              </PageHeaderActions>
            )}
          </PageHeader>
          <div className="flex">
            <StickyRail id="ordner" shown={folding ? shown : undefined}>
              <Folders customers={customers} />
            </StickyRail>
            <Card data-list="" className="min-w-0 flex-1">
              <Table aria-label="Dokumente">
                <TableHeader>
                  <TableRow>
                    <TableHead>Dokument</TableHead>
                    <TableHead>Ordner</TableHead>
                    <TableHead>Kunde</TableHead>
                    <TableHead>Geändert</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {DOCUMENTS.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="font-medium text-fg">{entry.name}</TableCell>
                      <TableCell>{entry.folder.name}</TableCell>
                      <TableCell>{entry.customer}</TableCell>
                      <TableCell>{entry.changed}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        </AppShellMain>
      </AppShellPage>
    </AppShell>
  );
}

/** Scrolls the page once it is laid out, so a still shows the rail as it stands while stuck. */
function PageScrolled({ by, children }: { by: number; children: ReactNode }) {
  useEffect(() => {
    // The place must not depend on when the web font arrives: without anchoring, a late font
    // cannot move the page by a pixel after it was scrolled.
    document.documentElement.style.overflowAnchor = "none";
    const observer = new ResizeObserver(() => window.scrollTo({ top: by }));
    observer.observe(document.body);
    return () => {
      observer.disconnect();
      document.documentElement.style.overflowAnchor = "";
      window.scrollTo({ top: 0 });
    };
  }, [by]);
  return children;
}

/** The folders of a list of documents in a rail beside it, on the line of the list's top. */
export const Default: Story = { render: () => <Documents /> };

/** The page has scrolled on: the rail stays under the bar, as far from it as from the list. */
export const Scrolled: Story = {
  render: () => (
    <PageScrolled by={480}>
      <Documents />
    </PageScrolled>
  ),
};

/**
 * More in the rail than the window is tall: stuck, it ends above the window's foot, what it
 * holds scrolls inside it, and the edge where more waits fades.
 */
export const Tall: Story = {
  parameters: { visual: { viewport: { width: 1200, height: 560 } } },
  render: () => (
    <PageScrolled by={260}>
      <Documents customers />
    </PageScrolled>
  ),
};

/**
 * A rail that opens and shuts, open: the key in the header hides it, and the list widens into
 * its place as the rail narrows and fades.
 */
export const Shown: Story = {
  parameters: {
    visual: {
      target: "[data-rail-key]",
      motion: [{ name: "shut", click: "[data-rail-key]", frames: 10 }],
    },
  },
  render: () => <Documents folding />,
};

/**
 * The same rail shut: the list has the whole width, and the rail is out of reach. The key
 * shows it again, pushing the list narrower as it widens.
 */
export const Shut: Story = {
  parameters: {
    visual: {
      target: "[data-rail-key]",
      motion: [{ name: "open", click: "[data-rail-key]", frames: 10 }],
    },
  },
  render: () => <Documents folding initial={false} />,
};

/**
 * As a test: scrolled, the rail stands 24px under the bar and ends above the window's foot,
 * and it scrolls inside itself.
 */
export const Stays: Story = {
  render: () => <Documents customers />,
  play: async ({ canvasElement, step }) => {
    const find = (slot: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
    const rail = find("sticky-rail");
    const scroller = find("sticky-rail-scroll");

    await step("scrolled, the rail stands 24px under the bar", async () => {
      window.scrollTo({ top: 480 });
      await waitFor(async () => {
        const bar = find("app-shell-bar").getBoundingClientRect();
        await expect(Math.round(rail.getBoundingClientRect().top - bar.bottom)).toBe(24);
      });
    });

    await step("it ends above the window's foot and scrolls inside itself", async () => {
      await expect(rail.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        window.innerHeight - 24,
      );
      scroller.scrollTo({ top: 80 });
      await waitFor(() => expect(scroller.scrollTop).toBe(80));
      window.scrollTo({ top: 0 });
    });
  },
};

/**
 * On a touch screen (forced here with `data-pointer="coarse"`), as a test: the rail ends on a
 * small key whose 44px target reaches past it. A rail that fits still does not scroll.
 */
export const TouchFits: Story = {
  parameters: { layout: "fullscreen" },
  render: () => (
    <div data-pointer="coarse" className="flex p-6">
      <StickyRail>
        <Folders />
        <Button size="sm" variant="quiet" className="self-start">
          Neuer Ordner
        </Button>
      </StickyRail>
      <Card className="h-96 flex-1" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const scroller = canvasElement.querySelector<HTMLElement>('[data-slot="sticky-rail-scroll"]')!;
    const key = canvas.getByRole("button", { name: "Neuer Ordner" }).getBoundingClientRect();
    const reach = key.top + key.height / 2 + 22 - scroller.getBoundingClientRect().bottom;
    await expect(reach).toBeGreaterThan(1);
    await expect(scroller.scrollHeight).toBe(scroller.clientHeight);
    await expect(scroller).not.toHaveAttribute("data-overflow");
  },
};

const overTheRail: Story["play"] = async ({ canvasElement }) => {
  const find = (slot: string) => canvasElement.querySelector(`[data-slot="${slot}"]`)!;
  await passesTheWheelOn(find("sticky-rail"), find("sticky-rail-scroll"));
};

/** As a test: over a rail that fits, the wheel moves the page as it does over the list. */
export const WheelOverRail: Story = {
  name: "Wheel over rail",
  render: () => <Documents />,
  play: overTheRail,
};

/** As a test: a rail longer than the window scrolls first, and from its end on the page does. */
export const WheelOverTallRail: Story = {
  name: "Wheel over tall rail",
  render: () => <Documents customers />,
  play: overTheRail,
};

/**
 * As a test: the key shuts the rail, which is then out of reach and gives the list its room;
 * pressed again, the rail is back and the list stands a rail and its gutter further in.
 */
export const Folding: Story = {
  render: () => <Documents folding />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const rail = canvasElement.querySelector<HTMLElement>('[data-slot="sticky-rail"]')!;
    const list = canvasElement.querySelector<HTMLElement>("[data-list]")!;
    const key = canvasElement.querySelector<HTMLElement>("[data-rail-key]")!;
    const link = canvas.getByRole("link", { name: /^Rechnungen/ });
    const gap = () =>
      Math.round(list.getBoundingClientRect().left - rail.getBoundingClientRect().left);

    await step("open, the list stands beside the rail and its gutter", async () => {
      await expect(rail).not.toHaveAttribute("inert");
      // 13.5rem of rail and 1.5rem of gutter.
      await expect(gap()).toBe(240);
    });

    await step("shut, the rail is out of reach and the list has its room", async () => {
      await userEvent.click(key);
      await expect(key).toHaveAttribute("aria-expanded", "false");
      await expect(rail).toHaveAttribute("inert");
      link.focus();
      await expect(link).not.toHaveFocus();
      await waitFor(() => expect(gap()).toBe(0), { timeout: 2000 });
    });

    await step("shown again, the rail is back in reach", async () => {
      await userEvent.click(key);
      await expect(rail).not.toHaveAttribute("inert");
      await waitFor(() => expect(gap()).toBe(240), { timeout: 2000 });
      link.focus();
      await expect(link).toHaveFocus();
    });
  },
};

/**
 * A page whose list scrolls in a box of its own, 500px high: the bar is not over that box, so the
 * rail stands 24px under the box's top and ends 24px above its foot. `most` gives the box that
 * height only as its greatest: a short list then leaves it as tall as the rail needs.
 */
function InBox({ rows, most = false }: { rows: number; most?: boolean }) {
  return (
    <AppShell>
      <AppShellPage>
        <AppShellBar>
          <Breadcrumbs>
            <BreadcrumbItem>
              <BreadcrumbPage>Dokumente</BreadcrumbPage>
            </BreadcrumbItem>
          </Breadcrumbs>
        </AppShellBar>
        <AppShellMain>
          <div
            data-testid="box"
            className={
              most
                ? "flex max-h-[500px] overflow-y-auto rounded-xl border border-line px-6"
                : "flex h-[500px] overflow-y-auto rounded-xl border border-line p-6"
            }
          >
            <StickyRail>
              <Folders customers />
            </StickyRail>
            <ul aria-label="Dokumente" className="min-w-0 flex-1 self-start">
              {DOCUMENTS.slice(0, rows).map((entry) => (
                <li key={entry.id} className="border-b border-hairline py-2.5 text-fg">
                  {entry.name}
                </li>
              ))}
            </ul>
          </div>
        </AppShellMain>
      </AppShellPage>
    </AppShell>
  );
}

/** The rail and the box it stands in, from the box's top edge down. */
function standing(canvasElement: HTMLElement) {
  const box = canvasElement.querySelector<HTMLElement>('[data-testid="box"]')!;
  const rail = box.querySelector<HTMLElement>('[data-slot="sticky-rail"]')!;
  const from = box.getBoundingClientRect().top + box.clientTop;
  const { top, bottom } = rail.getBoundingClientRect();
  return { box, top: Math.round(top - from), foot: Math.round(from + box.clientHeight - bottom) };
}

/**
 * In a box of the page's that scrolls by itself: the rail keeps to the box, 24px off its top and
 * no taller than it has room, wherever the box is scrolled to.
 */
export const OwnScroller: Story = {
  render: () => <InBox rows={30} />,
  play: async ({ canvasElement, step }) => {
    const { box } = standing(canvasElement);
    for (const scrolled of [0, 320, box.scrollHeight - box.clientHeight]) {
      await step(`scrolled by ${scrolled}px`, async () => {
        box.scrollTop = scrolled;
        await waitFor(async () => {
          const { top, foot } = standing(canvasElement);
          await expect({ top, foot }).toEqual({ top: 24, foot: 24 });
        });
      });
    }

    await step("the box grows and shrinks, and the rail with it", async () => {
      for (const height of [420, 540]) {
        box.style.height = `${height}px`;
        await waitFor(async () => {
          const { top, foot } = standing(canvasElement);
          await expect({ top, foot }).toEqual({ top: 24, foot: 24 });
        });
      }
    });

    await step("the box's padding changes at the same height", async () => {
      box.style.padding = "12px";
      box.scrollTop = 320;
      await waitFor(async () => {
        const { top, foot } = standing(canvasElement);
        await expect({ top, foot }).toEqual({ top: 24, foot: 24 });
      });
    });

    await step("a box that only hides has no height of its own to keep to", async () => {
      box.style.overflow = "hidden";
      box.style.height = "300px";
      const rail = box.querySelector<HTMLElement>('[data-slot="sticky-rail"]')!;
      await new Promise((done) => setTimeout(done, 100));
      await expect(rail.offsetHeight).toBeGreaterThan(300);
    });
  },
};

/**
 * As a test: a box that is only as tall as what it holds, up to 500px. The rail takes the room
 * the box can have, and does not shrink with the box that shrinks with it.
 */
export const OwnScrollerFits: Story = {
  render: () => <InBox rows={3} most />,
  play: async ({ canvasElement, step }) => {
    const rail = canvasElement.querySelector<HTMLElement>('[data-slot="sticky-rail"]')!;
    // 500px less the 2px of the box's border and 24px at either end.
    await waitFor(() => expect(rail.offsetHeight).toBe(450));
    await new Promise((done) => setTimeout(done, 200));
    await expect(rail.offsetHeight).toBe(450);

    await step("hidden while the box is measured, it comes back as tall", async () => {
      const errors = fn();
      window.addEventListener("error", errors);
      for (const list of ["", "120px"]) {
        rail.style.display = "none";
        rail.nextElementSibling?.setAttribute("style", `height: ${list}`);
        window.dispatchEvent(new Event("resize"));
        await new Promise((done) => setTimeout(done, 100));
        rail.style.display = "";
        await waitFor(() => expect(rail.offsetHeight).toBe(450));
      }
      window.removeEventListener("error", errors);
      await expect(errors).not.toHaveBeenCalled();
    });
  },
};
