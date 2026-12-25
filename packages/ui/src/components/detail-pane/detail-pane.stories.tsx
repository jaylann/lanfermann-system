import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment, type ReactNode, useEffect, useState } from "react";
import { expect, waitFor, within } from "storybook/test";

import {
  AppShell,
  AppShellBar,
  AppShellMain,
  AppShellPage,
} from "@/components/app-shell/app-shell";
import { Badge } from "@/components/badge/badge";
import {
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  Breadcrumbs,
} from "@/components/breadcrumbs/breadcrumbs";
import { Card, CardContent } from "@/components/card/card";
import {
  DescriptionDetails,
  DescriptionList,
  DescriptionTerm,
} from "@/components/description-list/description-list";
import { FileGrid, FileGridSection } from "@/components/file-grid/file-grid";
import { FileTile } from "@/components/file-tile/file-tile";
import { ARRIVING, FILES, FOLDERS, SEE_THROUGH } from "@/components/file-tile/story-files";
import { Heading } from "@/components/heading/heading";
import { Link } from "@/components/link/link";
import { PageHeader, PageHeaderTitle } from "@/components/page-header/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import { Text } from "@/components/text/text";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";
import { Timeline, TimelineItem } from "@/components/timeline/timeline";
import { passesTheWheelOn } from "@/internal/story-wheel";

import { DetailPane, DetailPaneLayout, StickyDetailPane } from "./detail-pane";
import type { DetailPaneResize } from "./pane-resize";

const meta = {
  title: "Components/DetailPane",
  component: DetailPaneLayout,
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 1100, height: 520 },
      motion: [{ name: "open", click: '[data-slot="file-tile"]', frames: 10 }],
    },
  },
} satisfies Meta<typeof DetailPaneLayout>;

export default meta;
type Story = StoryObj;

/** Every file of the whole folder, after its subfolders: three or four rows of tiles. */
const ALL_FILES = [...FILES, ...SEE_THROUGH];

/**
 * A folder of files: a press on a tile chooses it and opens the pane, a second press closes it.
 * `whole` shows the whole folder, its subfolders and every file, in two sections; with
 * `arriving` a file joins it at the front just after the pane opens, and leaves again just after
 * it closes: a change of the list in the middle of either movement.
 */
function Folder({
  initial,
  whole = false,
  arriving = false,
}: {
  initial?: string;
  whole?: boolean;
  arriving?: boolean;
}) {
  const [chosen, setChosen] = useState<string | undefined>(initial);
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    if (!arriving) return;
    const timer = window.setTimeout(() => setArrived(chosen !== undefined), 80);
    return () => window.clearTimeout(timer);
  }, [arriving, chosen]);
  const files = arrived ? [ARRIVING, ...ALL_FILES] : ALL_FILES;
  const file = [...FOLDERS, ...files].find((entry) => entry.id === chosen);
  const choose = (id: string) => () => setChosen(chosen === id ? undefined : id);
  return (
    <DetailPaneLayout open={file !== undefined}>
      <Card>
        <CardContent>
          <FileGrid aria-label="Dateien in kunden/huber">
            {whole ? (
              [
                <FileGridSection key="ordner" label="Ordner">
                  {FOLDERS.map(({ id, ...folder }) => (
                    <FileTile
                      key={id}
                      variant="folder"
                      {...folder}
                      selected={chosen === id}
                      onClick={choose(id)}
                    />
                  ))}
                </FileGridSection>,
                <FileGridSection key="dateien" label="Dateien">
                  {files.map(({ id, ...entry }) => (
                    <FileTile key={id} {...entry} selected={chosen === id} onClick={choose(id)} />
                  ))}
                </FileGridSection>,
              ]
            ) : (
              <FileGridSection>
                {FILES.slice(0, 6).map(({ id, ...entry }) => (
                  <FileTile key={id} {...entry} selected={chosen === id} onClick={choose(id)} />
                ))}
              </FileGridSection>
            )}
          </FileGrid>
        </CardContent>
      </Card>
      <DetailPane aria-label="Details">
        <Card>
          <CardContent className="flex flex-col gap-2">
            <Heading level={2} size="sub" className="break-words">
              {file?.name}
            </Heading>
            <Text size="sm">{whole ? file?.meta : "Geändert am 31. März, 2 KB."}</Text>
          </CardContent>
        </Card>
      </DetailPane>
    </DetailPaneLayout>
  );
}

/** Nothing chosen: the folder has the whole width. Press a tile to open the pane. */
export const Closed: Story = { render: () => <Folder /> };

/** One file chosen: the pane stands beside the folder, which is narrower by it. */
export const Open: Story = { render: () => <Folder initial={FILES[1]!.id} /> };

/** The third file of the folder's first row, as the motion presses it: it keeps its place. */
const MIDDLE_FILE = '[data-slot="file-tile"]:has-text("badge_neu.webp")';

const manyParameters = {
  visual: {
    viewport: { width: 1100, height: 980 },
    motion: [
      { name: "open", click: MIDDLE_FILE, frames: 10 },
      {
        name: "open, then back",
        click: MIDDLE_FILE,
        frames: 12,
        then: { click: MIDDLE_FILE, at: 100 },
      },
    ],
  },
};

/**
 * The whole folder, three rows of tiles under its subfolders. Opening the pane, the folder loses
 * two columns and the tiles move to their new rows in one movement with the pane's edge.
 */
export const ManyFiles: Story = { parameters: manyParameters, render: () => <Folder whole /> };

/**
 * The whole folder with a file chosen: four columns, three rows of files under the subfolders.
 * Closing, they spread out again over six.
 */
export const ManyFilesOpen: Story = {
  parameters: {
    visual: {
      // The strip is cropped where the motion ends, and closing, the folder gets shorter: the
      // whole window keeps the rows it starts with in every frame.
      viewport: { width: 1100, height: 800 },
      clip: "viewport",
      motion: [{ name: "close", click: MIDDLE_FILE, frames: 10 }],
    },
  },
  render: () => <Folder whole initial="badge" />,
};

/**
 * As a test: a file joins while the pane opens (and leaves while it closes), and the pane is
 * turned round part way. The tiles end where the grid lays them out itself, with nothing of the
 * move left on them.
 */
export const MovingTiles: Story = {
  render: () => <Folder whole arriving />,
  play: async ({ canvasElement, userEvent, step }) => {
    const grid = canvasElement.querySelector<HTMLElement>('[data-slot="file-grid"]');
    const tile = [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="file-tile"]')].find(
      (each) => each.textContent?.includes("badge_neu.webp"),
    );
    if (!grid || !tile) throw new Error("the story has no grid or no tile");
    const settled = async (columns: string) => {
      await waitFor(
        async () => {
          await expect(grid.style.length).toBe(0);
          for (const place of grid.querySelectorAll<HTMLElement>("[data-glide]")) {
            await expect(getComputedStyle(place).translate).toBe("none");
          }
          await expect(grid).toHaveAttribute("data-columns", columns);
        },
        { timeout: 3000 },
      );
    };

    await step("a file joins while the pane opens", async () => {
      await userEvent.click(tile);
      // The tracks stand at their final count from the first frame and move from there.
      await expect(grid.style.gridTemplateColumns.split(" ")).toHaveLength(4);
      await waitFor(() => expect(grid).toHaveTextContent(ARRIVING.name));
      await settled("4");
    });

    await step("closed and opened again part way", async () => {
      await userEvent.click(tile);
      await new Promise((done) => setTimeout(done, 60));
      await userEvent.click(tile);
      await settled("4");
    });

    await step("closed and opened again before the pane has moved", async () => {
      const layout = canvasElement.querySelector<HTMLElement>('[data-slot="detail-pane-layout"]');
      tile.click();
      // React writes a click's change in a microtask: the pane is closing, not a frame later.
      await Promise.resolve();
      await expect(layout).not.toHaveAttribute("data-open");
      tile.click();
      await waitFor(() => expect(layout).toHaveAttribute("data-open"));
      await settled("4");
    });
  },
};

/** The pane opens with a choice and closes with the last one taken back, out of reach then. */
export const Choosing: Story = {
  render: () => <Folder />,
  play: async ({ canvasElement, userEvent }) => {
    const pane = canvasElement.querySelector<HTMLElement>('[data-slot="detail-pane"]');
    const tile = canvasElement.querySelector<HTMLElement>('[data-slot="file-tile"]');
    if (!pane || !tile) throw new Error("the story has no pane or no tile");
    await expect(pane).toHaveAttribute("inert");
    await userEvent.click(tile);
    await waitFor(() => expect(pane).not.toHaveAttribute("inert"));
    await expect(pane).toHaveTextContent(FILES[0]!.name);
    await userEvent.click(tile);
    await waitFor(() => expect(pane).toHaveAttribute("inert"));
    // While it leaves it still shows what it showed.
    await expect(pane).toHaveTextContent(FILES[0]!.name);
  },
};

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

type Invoice = {
  id: string;
  customer: string;
  place: string;
  amount: number;
  due: string;
  state: "Offen" | "Bezahlt" | "Überfällig";
};

const CUSTOMERS = [
  ["Schreinerei Huber", "Rosenheim"],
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
] as const;
const AMOUNTS = [2380, 4165, 892.5, 6902, 1547, 714, 3094, 5236, 1309, 3120, 860, 2779];
const STATES: Invoice["state"][] = [
  "Offen",
  "Bezahlt",
  "Bezahlt",
  "Überfällig",
  "Offen",
  "Bezahlt",
];

/** Two dozen invoices, newest first: enough rows for the page to scroll under the pane. */
const INVOICES: Invoice[] = Array.from({ length: 24 }, (_, index) => {
  const [customer, place] = CUSTOMERS[index % CUSTOMERS.length]!;
  return {
    id: `RE-2026-${118 - index}`,
    customer,
    place,
    amount: AMOUNTS[(index * 5) % AMOUNTS.length]!,
    due: `${28 - index} . November 2026`.replace(" .", "."),
    state: STATES[index % STATES.length]!,
  };
});

const toneOf = { Offen: "info", Bezahlt: "success", Überfällig: "danger" } as const;

/** Scrolls the page once it is laid out, so a still shows the pane as it stands while stuck. */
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

/**
 * The invoices of a workshop inside an app's shell: a press on a row opens its details in the
 * pane, which stays under the bar while the list scrolls on.
 */
function Invoices({
  initial,
  history = false,
  resize,
}: {
  initial?: string;
  history?: boolean;
  /** The reader may resize the pane: its bounds, the content's room and where it starts. */
  resize?: DetailPaneResize;
}) {
  const [chosen, setChosen] = useState<string | undefined>(initial);
  const invoice = INVOICES.find((entry) => entry.id === chosen);
  return (
    <AppShell>
      <AppShellPage>
        <AppShellBar>
          <Breadcrumbs>
            <BreadcrumbItem>
              <BreadcrumbLink href="#uebersicht">Schreinerei Huber</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbItem>
              <BreadcrumbPage>Rechnungen</BreadcrumbPage>
            </BreadcrumbItem>
          </Breadcrumbs>
        </AppShellBar>
        <AppShellMain className="flex flex-col gap-6">
          <PageHeader>
            <PageHeaderTitle>Rechnungen.</PageHeaderTitle>
          </PageHeader>
          <DetailPaneLayout
            open={invoice !== undefined}
            resize={resize}
            // The page takes the choice back: on a phone the pane is a sheet, which asks for it.
            onOpenChange={(open) => {
              if (!open) setChosen(undefined);
            }}
          >
            <Card>
              <Table aria-label="Rechnungen">
                <TableHeader>
                  <TableRow>
                    <TableHead>Kunde</TableHead>
                    <TableHead>Nummer</TableHead>
                    <TableHead>Stand</TableHead>
                    <TableHead numeric>Betrag</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {INVOICES.map((entry) => (
                    <TableRow key={entry.id} selected={entry.id === chosen}>
                      <TableCell>
                        <Link
                          href={`#${entry.id}`}
                          variant="quiet"
                          className="font-medium text-fg"
                          onClick={(event) => {
                            event.preventDefault();
                            setChosen(entry.id === chosen ? undefined : entry.id);
                          }}
                        >
                          {entry.customer}
                        </Link>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{entry.id}</TableCell>
                      <TableCell>
                        <Badge tone={toneOf[entry.state]}>{entry.state}</Badge>
                      </TableCell>
                      <TableCell numeric>{euro.format(entry.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
            <StickyDetailPane label="Rechnung" scrollKey={invoice?.id}>
              {invoice && (
                <CardContent className="flex flex-col gap-5">
                  <div className="flex flex-col gap-1">
                    <Text size="sm" tone="muted" mono>
                      {invoice.id}
                    </Text>
                    <Heading level={2} size="sub">
                      {invoice.customer}
                    </Heading>
                  </div>
                  <DescriptionList>
                    <DescriptionTerm>Betrag</DescriptionTerm>
                    <DescriptionDetails>{euro.format(invoice.amount)}</DescriptionDetails>
                    <DescriptionTerm>Fällig am</DescriptionTerm>
                    <DescriptionDetails>{invoice.due}</DescriptionDetails>
                    <DescriptionTerm>Stand</DescriptionTerm>
                    <DescriptionDetails>
                      <Badge tone={toneOf[invoice.state]}>{invoice.state}</Badge>
                    </DescriptionDetails>
                    <DescriptionTerm>Ort</DescriptionTerm>
                    <DescriptionDetails>{invoice.place}</DescriptionDetails>
                  </DescriptionList>
                  {history && (
                    <div className="flex flex-col gap-3">
                      <Heading level={3} size="label">
                        Verlauf
                      </Heading>
                      <Timeline>
                        <TimelineItem time="Heute, 9:12">
                          Zweite Mahnung per E-Mail versendet.
                        </TimelineItem>
                        <TimelineItem time="21. Nov.">
                          <strong>Maria Huber</strong> hat die Zahlungsfrist um sieben Tage
                          verlängert.
                        </TimelineItem>
                        <TimelineItem time="14. Nov.">
                          Erste Mahnung per E-Mail versendet.
                        </TimelineItem>
                        <TimelineItem time="7. Nov.">Zahlungsfrist abgelaufen.</TimelineItem>
                        <TimelineItem time="24. Okt.">Rechnung vom Kunden geöffnet.</TimelineItem>
                        <TimelineItem time="24. Okt.">
                          <strong>Maria Huber</strong> hat die Rechnung versendet.
                        </TimelineItem>
                        <TimelineItem time="23. Okt.">
                          Rechnung aus dem Angebot A-2026-0397 erstellt.
                        </TimelineItem>
                      </Timeline>
                    </div>
                  )}
                </CardContent>
              )}
            </StickyDetailPane>
          </DetailPaneLayout>
        </AppShellMain>
      </AppShellPage>
    </AppShell>
  );
}

const stickyParameters = {
  layout: "fullscreen",
  visual: { viewport: { width: 1200, height: 700 }, clip: "viewport", motion: [] },
} as const;

/**
 * `StickyDetailPane` in an app's shell: the list is longer than the window, and the pane's card
 * stands beside its first rows.
 */
export const Sticky: Story = {
  parameters: stickyParameters,
  render: () => <Invoices initial="RE-2026-116" />,
};

/** The page has scrolled on: the card stays under the bar, as far from it as from the list. */
export const StickyScrolled: Story = {
  parameters: stickyParameters,
  render: () => (
    <PageScrolled by={520}>
      <Invoices initial="RE-2026-105" />
    </PageScrolled>
  ),
};

/**
 * More in the pane than the window is tall: stuck, the card ends above the window's foot, what
 * it holds scrolls inside it, and the edge where more waits fades.
 */
export const StickyTall: Story = {
  parameters: {
    ...stickyParameters,
    visual: { ...stickyParameters.visual, viewport: { width: 1200, height: 560 } },
  },
  render: () => (
    <PageScrolled by={260}>
      <Invoices initial="RE-2026-109" history />
    </PageScrolled>
  ),
};

/**
 * As a test: scrolled, the card stands under the bar and ends above the window's foot; it
 * scrolls inside itself, and with another row chosen it starts at its top again.
 */
export const StickyStays: Story = {
  parameters: { layout: "fullscreen" },
  render: () => <Invoices initial="RE-2026-115" history />,
  play: async ({ canvasElement, userEvent, step }) => {
    const find = (slot: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
    const card = () => find("detail-pane").querySelector<HTMLElement>('[data-slot="card"]')!;
    const scroller = find("detail-pane-scroll");

    await step("scrolled, the card stands 24px under the bar", async () => {
      window.scrollTo({ top: 480 });
      await waitFor(async () => {
        const bar = find("app-shell-bar").getBoundingClientRect();
        await expect(Math.round(card().getBoundingClientRect().top - bar.bottom)).toBe(24);
      });
    });

    await step("it ends above the window's foot and scrolls inside itself", async () => {
      await expect(card().getBoundingClientRect().bottom).toBeLessThanOrEqual(
        window.innerHeight - 24,
      );
      scroller.scrollTo({ top: 80 });
      await waitFor(() => expect(scroller.scrollTop).toBe(80));
    });

    await step("another row starts the pane at its top again", async () => {
      const other = canvasElement.querySelector<HTMLElement>('a[href="#RE-2026-110"]')!;
      await userEvent.click(other);
      await waitFor(() => expect(scroller.scrollTop).toBe(0));
      window.scrollTo({ top: 0 });
    });
  },
};

const overThePane: Story["play"] = async ({ canvasElement }) => {
  const find = (slot: string) => canvasElement.querySelector(`[data-slot="${slot}"]`)!;
  await passesTheWheelOn(find("detail-pane-scroll"), find("detail-pane-scroll"));
};

/** As a test: over a pane that fits, the wheel moves the page as it does over the list. */
export const WheelOverPane: Story = {
  name: "Wheel over pane",
  parameters: { layout: "fullscreen" },
  render: () => <Invoices initial="RE-2026-115" />,
  play: overThePane,
};

/** As a test: a pane longer than the window scrolls first, and from its end on the page does. */
export const WheelOverTallPane: Story = {
  name: "Wheel over tall pane",
  parameters: { layout: "fullscreen" },
  render: () => <Invoices initial="RE-2026-115" history />,
  play: overThePane,
};

/**
 * In a box of the page's that scrolls by itself, as a test: the bar is not over that box, so the
 * card stands 24px under the box's top, and it is no taller than the box has room.
 */
export const StickyOwnScroller: Story = {
  parameters: stickyParameters,
  render: () => (
    <AppShell>
      <AppShellPage>
        <AppShellBar />
        <AppShellMain>
          <div
            data-testid="box"
            className="h-[500px] overflow-y-auto rounded-xl border border-line p-6"
          >
            <DetailPaneLayout open>
              <DescriptionList className="min-h-[1100px]">
                <DescriptionTerm>Ort</DescriptionTerm>
                <DescriptionDetails>Augsburg</DescriptionDetails>
              </DescriptionList>
              <StickyDetailPane label="Verlauf" padded>
                {Array.from({ length: 24 }, (_, index) => (
                  <p key={index} className="py-1.5 text-fg-body">
                    {24 - index}. November: Rechnung geöffnet.
                  </p>
                ))}
              </StickyDetailPane>
            </DetailPaneLayout>
          </div>
        </AppShellMain>
      </AppShellPage>
    </AppShell>
  ),
  play: async ({ canvas, canvasElement }) => {
    const box = canvas.getByTestId("box");
    const card = canvasElement.querySelector<HTMLElement>(
      '[data-slot="detail-pane"] [data-slot="card"]',
    )!;
    for (const scrolled of [0, 320, 560]) {
      box.scrollTop = scrolled;
      await waitFor(async () => {
        const from = box.getBoundingClientRect().top + box.clientTop;
        const { top, bottom } = card.getBoundingClientRect();
        await expect(Math.round(top - from)).toBe(24);
        await expect(Math.round(from + box.clientHeight - bottom)).toBe(24);
      });
    }
  },
};

/**
 * As a test: a chart far down in the pane brings a table for assistive tech, which is placed out
 * of the flow. It scrolls with the pane and leaves the page as tall as it was.
 */
export const StickyHolds: Story = {
  parameters: { layout: "fullscreen" },
  render: () => (
    <DetailPaneLayout open className="p-6">
      <Text>Schreinerei Huber</Text>
      <StickyDetailPane label="Kunde" padded>
        <div className="flex flex-col gap-5">
          <DescriptionList className="min-h-svh">
            {INVOICES.map((invoice) => (
              <Fragment key={invoice.id}>
                <DescriptionTerm>{invoice.id}</DescriptionTerm>
                <DescriptionDetails>{euro.format(invoice.amount)}</DescriptionDetails>
              </Fragment>
            ))}
          </DescriptionList>
          <TimeSeriesChart
            label="Umsatz mit der Schreinerei Huber"
            data={INVOICES.map((invoice, day) => ({
              date: new Date(Date.UTC(2026, 10, day + 1)).toISOString().slice(0, 10),
              umsatz: invoice.amount,
            }))}
            x="date"
            series={[{ key: "umsatz", label: "Umsatz" }]}
          />
        </div>
      </StickyDetailPane>
    </DetailPaneLayout>
  ),
  play: async ({ canvas, canvasElement }) => {
    const scroller = canvasElement.querySelector<HTMLElement>('[data-slot="detail-pane-scroll"]')!;
    await expect(canvas.getByRole("table", { hidden: true })).toBeInTheDocument();
    await expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    await expect(document.documentElement.scrollHeight).toBe(window.innerHeight);
  },
};

/**
 * On a phone there is no room beside the list: a layout the page can close (`onOpenChange`)
 * draws its pane as a sheet from the bottom. It opens on what the pane holds; the pane's name
 * is the sheet's for assistive tech only. The list keeps its width.
 */
export const Phone: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 390, height: 844 }, clip: "viewport", motion: [] },
  },
  render: () => <Invoices initial="RE-2026-116" />,
};

/**
 * The sheet on a phone, as a test (it runs at a phone's width): the pane's content stands in a
 * sheet with the pane's name (not drawn), 24px from its sides and under the close key; the
 * layout opens no column; Escape closes the sheet through the page, and a press on a row opens
 * it again with that row.
 */
export const PhoneSheet: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  parameters: { layout: "fullscreen" },
  render: () => <Invoices initial="RE-2026-116" />,
  play: async ({ canvasElement, userEvent, step }) => {
    const body = within(document.body);
    const layout = canvasElement.querySelector<HTMLElement>('[data-slot="detail-pane-layout"]');
    if (!layout) throw new Error("the story has no layout");

    await step("the pane's content stands in a sheet with the pane's name", async () => {
      const sheet = await body.findByRole("dialog", { name: "Rechnung" });
      await expect(sheet).toHaveAttribute("data-detail-pane");
      await expect(sheet).toHaveTextContent("RE-2026-116");
      // Its own `CardContent` keeps it 24px from the sheet's sides, not 48px.
      const content = sheet.querySelector<HTMLElement>('[data-slot="card-content"]');
      if (!content) throw new Error("the sheet holds no content");
      const number = content.firstElementChild?.getBoundingClientRect();
      const outer = sheet.getBoundingClientRect();
      await expect(Math.abs((number?.left ?? 0) - outer.left - 24)).toBeLessThanOrEqual(1.5);
      // The pane's name is not drawn (a pixel for assistive tech): the sheet opens on what
      // the pane holds, which starts under the close key in the corner.
      const name = sheet.querySelector('[data-slot="drawer-title"]')?.getBoundingClientRect();
      await expect(Math.max(name?.width ?? 0, name?.height ?? 0)).toBeLessThanOrEqual(1);
      const key = within(sheet).getByRole("button", { name: "Schließen" }).getBoundingClientRect();
      await expect(number?.top ?? 0).toBeGreaterThanOrEqual(key.bottom);
    });

    await step("the layout opens no column and draws no pane", async () => {
      await expect(layout).toHaveAttribute("data-drawer");
      await expect(layout).not.toHaveAttribute("data-open");
      await expect(canvasElement.querySelector('[data-slot="detail-pane"]')).toBeNull();
      const card = layout.querySelector<HTMLElement>('[data-slot="card"]');
      await expect(
        Math.abs((card?.getBoundingClientRect().width ?? 0) - layout.getBoundingClientRect().width),
      ).toBeLessThanOrEqual(0.5);
    });

    await step("Escape closes the sheet: the page takes the choice back", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
      await expect(layout).not.toHaveAttribute("data-open");
    });

    await step("a press on a row opens the sheet with that row", async () => {
      const other = canvasElement.querySelector<HTMLElement>('a[href="#RE-2026-110"]');
      if (!other) throw new Error("the story has no such row");
      await userEvent.click(other);
      const sheet = await body.findByRole("dialog", { name: "Rechnung" });
      await expect(sheet).toHaveTextContent("RE-2026-110");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    });
  },
};

/**
 * The keyboard path, as a test: a pane whose content fits is no stop and is named once, as the
 * pane; one whose content scrolls is the next stop after the list, so the arrow keys can scroll
 * it. Fitting again, it leaves the order once the focus has moved on.
 */
export const StickyKeyboard: Story = {
  parameters: { layout: "fullscreen" },
  render: () => <Invoices initial="RE-2026-116" />,
  play: async ({ canvasElement, userEvent, step }) => {
    const pane = canvasElement.querySelector<HTMLElement>('[data-slot="detail-pane"]');
    const scroller = canvasElement.querySelector<HTMLElement>('[data-slot="detail-pane-scroll"]');
    const last = canvasElement.querySelector<HTMLElement>(`a[href="#${INVOICES.at(-1)?.id}"]`);
    if (!pane || !scroller || !last) throw new Error("the story has no pane or no last row");

    await step("content that fits: no stop, and the pane's name once", async () => {
      await expect(pane).toHaveAccessibleName("Rechnung");
      await expect(scroller).not.toHaveAttribute("tabindex");
      await expect(scroller).not.toHaveAttribute("role");
      await expect(scroller).not.toHaveAttribute("aria-label");
      last.focus();
      await userEvent.tab();
      await expect(scroller).not.toHaveFocus();
    });

    await step("content that scrolls: the next stop after the list", async () => {
      scroller.style.maxHeight = "6rem";
      await waitFor(() => expect(scroller).toHaveAttribute("tabindex", "0"));
      last.focus();
      await userEvent.tab();
      await expect(scroller).toHaveFocus();
    });

    await step("fitting again, it leaves the order once the focus has moved on", async () => {
      scroller.style.maxHeight = "";
      await userEvent.tab({ shift: true });
      await expect(last).toHaveFocus();
      await waitFor(() => expect(scroller).not.toHaveAttribute("tabindex"));
    });
  },
};

const grip = '[data-slot="detail-pane-grip"]';
const RESIZE = { min: 18, max: 36, room: 28 } satisfies DetailPaneResize;

/**
 * A pane the reader resizes (`resize`): a grip stands in the gutter in front of the pane. Drag
 * it, or move it with the arrow keys; a double press or Enter gives the pane its own width back.
 */
export const Resizable: Story = {
  parameters: { ...stickyParameters, visual: { ...stickyParameters.visual, target: grip } },
  render: () => <Invoices initial="RE-2026-116" resize={RESIZE} />,
};

/** Left wider by its reader (`defaultWidth`, as an app reads it from where it keeps it). */
export const ResizableWide: Story = {
  parameters: stickyParameters,
  render: () => <Invoices initial="RE-2026-116" resize={{ ...RESIZE, defaultWidth: 30 }} />,
};

/**
 * A narrower window: the list keeps its room (28rem), so the pane the reader left at 30rem is
 * narrower here, and takes its width back when the window widens.
 */
export const ResizableNarrow: Story = {
  parameters: {
    ...stickyParameters,
    visual: { ...stickyParameters.visual, viewport: { width: 860, height: 700 } },
  },
  render: () => <Invoices initial="RE-2026-116" resize={{ ...RESIZE, defaultWidth: 30 }} />,
};

/**
 * The grip, as a test: a separator with the pane's width in rem; the arrows move it by a rem
 * (four with Shift), Home and End go to its bounds, Enter and a double press give the pane its
 * own width back; a drag follows the pointer and Escape takes it back.
 */
export const ResizableKeyboard: Story = {
  parameters: { layout: "fullscreen" },
  render: () => <Invoices initial="RE-2026-116" resize={RESIZE} />,
  play: async ({ canvasElement, userEvent, step }) => {
    const layout = canvasElement.querySelector<HTMLElement>('[data-slot="detail-pane-layout"]');
    const handle = canvasElement.querySelector<HTMLElement>(grip);
    const content = canvasElement.querySelector<HTMLElement>('[data-slot="detail-pane-content"]');
    if (!layout || !handle || !content) throw new Error("the story has no layout or no grip");
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    // The pane's width as drawn: its box without the gutter in front.
    const drawn = () => (content.offsetWidth - handle.offsetWidth) / rem;
    const value = () => handle.getAttribute("aria-valuenow");

    await step("a separator that says the pane's width", async () => {
      await expect(handle).toHaveAttribute("role", "separator");
      await expect(handle).toHaveAccessibleName("Breite der Seitenleiste");
      await waitFor(() => expect(value()).toBe("20"));
      await expect(handle).toHaveAttribute("aria-valuemin", "18");
      await expect(handle.offsetWidth / rem).toBeCloseTo(1.5, 2);
    });

    await step("the arrows, Home and End", async () => {
      handle.focus();
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(value()).toBe("21"));
      await expect(drawn()).toBeCloseTo(21, 1);
      await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
      await waitFor(() => expect(value()).toBe("25"));
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(value()).toBe("24"));
      await userEvent.keyboard("{Home}");
      await waitFor(() => expect(value()).toBe("18"));
      await expect(drawn()).toBeCloseTo(18, 1);
      await userEvent.keyboard("{End}");
      await waitFor(() => expect(Number(value())).toBeGreaterThan(24));
      // Never past its bounds, nor into the list's room.
      await expect(Number(value())).toBeLessThanOrEqual(36);
    });

    await step("Enter gives the pane its own width back", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(value()).toBe("20"));
      await expect(layout.style.getPropertyValue("--detail-pane-width")).toBe("");
    });

    const at = (x: number) => ({
      clientX: x,
      clientY: 300,
      pointerId: 7,
      button: 0,
      bubbles: true,
    });
    await step("a drag follows the pointer, without the column's glide", async () => {
      const x = handle.getBoundingClientRect().left + 4;
      handle.dispatchEvent(new PointerEvent("pointerdown", at(x)));
      await waitFor(() => expect(layout).toHaveAttribute("data-resizing"));
      handle.dispatchEvent(new PointerEvent("pointermove", at(x - 4 * rem)));
      await expect(drawn()).toBeCloseTo(24, 1);
      handle.dispatchEvent(new PointerEvent("pointerup", at(x - 4 * rem)));
      await waitFor(() => expect(value()).toBe("24"));
      await waitFor(() => expect(layout).not.toHaveAttribute("data-resizing"));
      await expect(drawn()).toBeCloseTo(24, 1);
    });

    await step("Escape takes a drag back", async () => {
      const x = handle.getBoundingClientRect().left + 4;
      handle.dispatchEvent(new PointerEvent("pointerdown", at(x)));
      handle.dispatchEvent(new PointerEvent("pointermove", at(x + 3 * rem)));
      await expect(drawn()).toBeCloseTo(21, 1);
      handle.focus();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(drawn()).toBeCloseTo(24, 1));
      await expect(value()).toBe("24");
    });

    await step("a double press resets it", async () => {
      await userEvent.dblClick(handle);
      await waitFor(() => expect(value()).toBe("20"));
    });
  },
};
