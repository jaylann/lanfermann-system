import type { Meta, StoryObj } from "@storybook/react-vite";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { expect, screen, waitFor } from "storybook/test";

import {
  AppShell,
  AppShellBar,
  AppShellMain,
  AppShellPage,
} from "@/components/app-shell/app-shell";
import { Button } from "@/components/button/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/dialog/dialog";
import { FileDropArea } from "@/components/file-drop-area/file-drop-area";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/menu/menu";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { type DatabaseTableNarrow, DatabaseViewTable } from "./database-view-list";
import { ITEMS, PROPERTIES } from "./story-data";
import type { DatabaseItem, DatabaseViewConfig } from "./types";

// What lies over what where a page's bar, a table's sticky header and its rows meet.
const meta = {
  title: "Components/DatabaseViewLayers",
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 1290, height: 700 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** Enough records for the page to scroll well past a table's header. */
const LONG_ITEMS: DatabaseItem[] = [0, 1, 2].flatMap((round) =>
  ITEMS.map((item) => ({ ...item, id: `${item.id}-${round}` })),
);

const shown = ["art", "wer", "termin", "betrag", "bezahlt"];
const VIEWS: DatabaseViewConfig[] = [
  { id: "tabelle", label: "Tabelle", type: "table", shown },
  { id: "gruppen", label: "Nach Status", type: "table", groupBy: "status", shown },
];

function Orders({
  view,
  narrow,
  label = "Aufträge",
  className,
  late = false,
}: {
  view: string;
  narrow?: DatabaseTableNarrow;
  label?: string;
  className?: string;
  /** Starts without a record; „Laden“ brings them. */
  late?: boolean;
}) {
  const [items, setItems] = useState(late ? [] : LONG_ITEMS);
  return (
    <DatabaseView
      aria-label={label}
      properties={PROPERTIES}
      items={items}
      onItemsChange={setItems}
      views={VIEWS}
      view={view}
      onOpen={() => undefined}
    >
      {late && (
        <Button size="sm" onClick={() => setItems(LONG_ITEMS)}>
          Laden
        </Button>
      )}
      {className ? (
        <DatabaseViewTable narrow={narrow} className={className} />
      ) : (
        <DatabaseViewContent tableNarrow={narrow} />
      )}
    </DatabaseView>
  );
}

/** An app's page: its bar at the top, the table under it. */
function Page({
  children,
  bar,
  style,
}: {
  children: ReactNode;
  bar?: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div style={style}>
      <AppShell>
        <AppShellPage>
          <AppShellBar>
            <span className="font-medium text-fg">Aufträge</span>
            {bar}
          </AppShellBar>
          <AppShellMain>{children}</AppShellMain>
        </AppShellPage>
      </AppShell>
    </div>
  );
}

const slot = (root: ParentNode, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];
const boxOf = (element: Element) => element.getBoundingClientRect();
const settled = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );

/** Scrolls the page, and gives a scroll-driven header the frames it needs. */
async function scrollPage(top: number) {
  document.scrollingElement!.scrollTop = top;
  await settled();
}

/** Which slot is seen at the middle of a table's title column, `y` px down the window. */
function seenAt(x: number, y: number) {
  const seen = document.elementFromPoint(x, y);
  return seen?.closest<HTMLElement>(
    '[data-slot="app-shell-bar"],[data-slot="database-view-header"],[data-slot="database-view-row"]',
  )?.dataset.slot;
}

/**
 * Walks the page past the end of the first group: the bar covers whatever passes under it on
 * every step, the header covers the rows, and no header stands lower than its own place at rest.
 */
async function walkGroupEnd(root: HTMLElement) {
  const bar = slot(root, "app-shell-bar")[0]!;
  const group = slot(root, "database-view-group")[0]!;
  const header = slot(group, "database-view-header")[0]!;
  const rows = slot(group, "database-view-row");
  await scrollPage(0);

  // At rest every header stands over its own rows, none of them covered.
  await expect(boxOf(header).bottom).toBeLessThanOrEqual(boxOf(rows[0]!).top + 0.5);

  // Midway through its rows it stands right under the bar, over the row that passes there.
  const line = boxOf(bar).bottom;
  await scrollPage(boxOf(rows[4]!).top - line);
  await waitFor(() => expect(Math.abs(boxOf(header).top - line)).toBeLessThanOrEqual(1));
  // Over the title, and over the edge that sets its width.
  const edge = boxOf(slot(header, "database-view-column-resize")[0]!);
  const at = [boxOf(header).left + 60, edge.left + edge.width / 2];
  for (const x of at) {
    await expect(seenAt(x, line + 10)).toBe("database-view-header");
    await expect(seenAt(x, line - 10)).toBe("app-shell-bar");
  }

  // As the group ends the header is pushed up, and goes under the bar.
  const end = document.scrollingElement!.scrollTop + boxOf(group).bottom;
  for (const over of [4, 8, 16, 24, 30]) {
    await scrollPage(end - line - over);
    await expect(boxOf(header).top, `pushed up with ${over}px left`).toBeLessThan(line);
    for (const x of at) {
      for (let y = 4; y < line; y += 8) {
        await expect(seenAt(x, y), `at ${y}px with ${over}px of the group left`).toBe(
          "app-shell-bar",
        );
      }
    }
  }
  await scrollPage(0);
}

/** Opens the page scrolled down by `by` px, for a still picture. */
function Scrolled({ by, children }: { by: number; children: ReactNode }) {
  useEffect(() => {
    document.scrollingElement!.scrollTop = by;
  }, [by]);
  return children;
}

/** Holds a file over what it stands in, scrolled to where the plate in its middle meets the bar. */
function FilesHeld({ children }: { children: ReactNode }) {
  const inside = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const files = new DataTransfer();
    files.items.add(new File(["Aufmaß"], "aufmass.pdf", { type: "application/pdf" }));
    inside.current?.dispatchEvent(
      new DragEvent("dragenter", { bubbles: true, dataTransfer: files }),
    );
    const page = document.scrollingElement!;
    page.scrollTop = page.scrollHeight / 2 - 40;
  }, []);
  return <div ref={inside}>{children}</div>;
}

/** Midway through a group: its header stands under the bar, over the rows that pass. */
export const HeaderStands: Story = {
  render: () => (
    <Scrolled by={260}>
      <Page>
        <Orders view="gruppen" />
      </Page>
    </Scrolled>
  ),
};

/** As a group ends, its header is pushed up and goes under the bar. */
export const HeaderLeaves: Story = {
  render: () => (
    <Scrolled by={394}>
      <Page>
        <Orders view="gruppen" />
      </Page>
    </Scrolled>
  ),
};

/** On a phone, scrolling sideways with the header kept: at rest it covers no row. */
export const Sideways: Story = {
  parameters: { visual: { viewport: { width: 390, height: 700 } } },
  render: () => (
    <Page>
      <Orders view="gruppen" narrow="scroll-stuck" />
    </Page>
  ),
};

/** As a test: a grouped table under an app's bar, which nobody told the view about. */
export const HeaderUnderBar: Story = {
  render: () => (
    <Page>
      <Orders view="gruppen" />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    await walkGroupEnd(canvasElement);
  },
};

/** The same in a table that scrolls sideways and keeps its header (`scroll-stuck`). */
export const HeaderUnderBarSideways: Story = {
  render: () => (
    <Page>
      <div className="w-[358px]">
        <Orders view="gruppen" narrow="scroll-stuck" />
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const table = slot(canvasElement, "database-view-table")[0]!;
    await waitFor(() => expect(table).toHaveAttribute("data-overflow"));
    await walkGroupEnd(canvasElement);
  },
};

/** The same in a card that hides what leaves it: the page still scrolls, so the bar counts. */
export const HeaderUnderBarInCard: Story = {
  render: () => (
    <Page>
      <div className="w-[358px] overflow-hidden rounded-xl">
        <Orders view="gruppen" narrow="scroll-stuck" />
      </div>
    </Page>
  ),
  play: HeaderUnderBarSideways.play,
};

/** A table that scrolls sideways and lets its header go (`scroll`): it never covers a row. */
export const HeaderLeavesSideways: Story = {
  render: () => (
    <Page style={{ "--database-view-stuck": "3rem" } as CSSProperties}>
      <div className="w-[358px]">
        <Orders view="gruppen" narrow="scroll" />
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const table = slot(canvasElement, "database-view-table")[0]!;
    await waitFor(() => expect(table).toHaveAttribute("data-overflow"));
    for (const top of [0, 60, 240]) {
      await scrollPage(top);
      for (const group of slot(canvasElement, "database-view-group")) {
        const head = boxOf(slot(group, "database-view-header")[0]!);
        const first = boxOf(slot(group, "database-view-row")[0]!);
        await expect(Math.abs(head.bottom - first.top)).toBeLessThanOrEqual(1);
      }
    }
    await scrollPage(0);
  },
};

/** What opens over the page lies over the bar and the header: a menu from the bar, a dialog. */
export const OverTheBar: Story = {
  render: () => (
    <Page
      bar={
        <>
          <Menu>
            <MenuTrigger render={<Button variant="quiet" size="sm" />}>Ablage</MenuTrigger>
            <MenuContent>
              <MenuItem>Als PDF sichern</MenuItem>
              <MenuItem>Drucken</MenuItem>
            </MenuContent>
          </Menu>
          <Dialog>
            <DialogTrigger render={<Button variant="quiet" size="sm" />}>Hilfe</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Hilfe zu den Aufträgen</DialogTitle>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        </>
      }
    >
      <Orders view="tabelle" />
    </Page>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await scrollPage(400);
    const line = boxOf(slot(canvasElement, "app-shell-bar")[0]!).bottom;
    await userEvent.click(canvas.getByRole("button", { name: "Ablage" }));
    const menu = await screen.findByRole("menu");
    await waitFor(() => expect(boxOf(menu).height).toBeGreaterThan(40));
    const at = boxOf(menu);
    const over = document.elementFromPoint(at.left + 20, Math.max(line, at.top) + 12);
    await expect(menu).toContainElement(over as HTMLElement);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

    await userEvent.click(canvas.getByRole("button", { name: "Hilfe" }));
    await screen.findByRole("dialog");
    await expect(seenAt(400, line - 10)).toBeUndefined();
    await expect(seenAt(400, line + 10)).toBeUndefined();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await scrollPage(0);
  },
};

/** A page whose bar is higher than the shell's says so itself, on a box around the page. */
export const OwnPlace: Story = {
  render: () => (
    <Page style={{ "--database-view-stuck": "5rem" } as CSSProperties}>
      <Orders view="tabelle" />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    await scrollPage(400);
    const head = slot(canvasElement, "database-view-header")[0]!;
    await expect(boxOf(head).top).toBeCloseTo(80, 0);
    await scrollPage(0);
  },
};

/**
 * A table in a box of the page's that scrolls by itself: the bar is not over that box, so the
 * header stands at the box's top, and at rest it covers no row.
 */
export const OwnScroller: Story = {
  render: () => (
    <Page>
      <div data-testid="scroller" className="h-96 overflow-auto">
        <Orders view="tabelle" />
      </div>
      <div data-testid="scroller" className="h-96 w-[358px] overflow-auto">
        <Orders view="tabelle" narrow="scroll-stuck" label="Aufträge, schmal" />
      </div>
    </Page>
  ),
  play: async ({ canvas, canvasElement }) => {
    const sideways = slot(canvasElement, "database-view-table")[1]!;
    await waitFor(() => expect(sideways).toHaveAttribute("data-overflow"));
    for (const scroller of canvas.getAllByTestId("scroller")) {
      const head = slot(scroller, "database-view-header")[0]!;
      const first = slot(scroller, "database-view-row")[0]!;
      await expect(boxOf(head).bottom).toBeLessThanOrEqual(boxOf(first).top + 0.5);
      scroller.scrollTop = 240;
      await waitFor(() =>
        expect(Math.abs(boxOf(head).top - boxOf(scroller).top)).toBeLessThanOrEqual(1),
      );
    }
  },
};

/** At rest a table's header stands over its first row, and as its box scrolls at the box's top. */
async function standsInBox(scroller: HTMLElement) {
  const head = slot(scroller, "database-view-header")[0]!;
  const first = slot(scroller, "database-view-row")[0]!;
  await waitFor(() => expect(boxOf(head).bottom).toBeLessThanOrEqual(boxOf(first).top + 0.5));
  scroller.scrollTop = 240;
  await settled();
  await waitFor(() =>
    expect(Math.abs(boxOf(head).top - boxOf(scroller).top)).toBeLessThanOrEqual(2),
  );
}

/** As a test: records that arrive after the empty state, in a box that scrolls and on the page. */
export const RecordsArrive: Story = {
  render: () => (
    <Page>
      <div data-testid="scroller" className="h-96 overflow-auto">
        <Orders view="tabelle" late />
      </div>
      <div data-testid="sideways" className="w-[358px]">
        <Orders view="tabelle" narrow="scroll-stuck" label="Aufträge, schmal" late />
      </div>
    </Page>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    for (const key of canvas.getAllByRole("button", { name: "Laden" })) await userEvent.click(key);
    const scroller = canvas.getByTestId("scroller");
    const head = slot(scroller, "database-view-header")[0]!;
    const first = slot(scroller, "database-view-row")[0]!;
    await settled();
    await expect(boxOf(head).bottom).toBeLessThanOrEqual(boxOf(first).top + 0.5);

    const narrow = canvas.getByTestId("sideways");
    const kept = slot(narrow, "database-view-header")[0]!;
    const line = boxOf(slot(canvasElement, "app-shell-bar")[0]!).bottom;
    await scrollPage(boxOf(slot(narrow, "database-view-row")[4]!).top - line);
    await waitFor(() => expect(Math.abs(boxOf(kept).top - line)).toBeLessThanOrEqual(1));
    await scrollPage(0);
  },
};

/** As a test: a table that is itself the box that scrolls. */
export const TableScrolls: Story = {
  render: () => (
    <Page>
      <Orders view="tabelle" className="max-h-96 overflow-y-auto" />
      <div className="w-[358px]">
        <Orders
          view="tabelle"
          narrow="scroll-stuck"
          label="Aufträge, schmal"
          className="max-h-96 overflow-y-auto"
        />
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const [wide, narrow] = slot(canvasElement, "database-view-table");
    await waitFor(() => expect(narrow).toHaveAttribute("data-overflow"));
    await standsInBox(wide!);
    await standsInBox(narrow!);
  },
};

/** As a test: a table that scrolled sideways in a clipping card, once the card is wide enough. */
export const CardWidens: Story = {
  render: () => (
    <Page>
      <div data-testid="card" className="overflow-hidden rounded-xl" style={{ width: 358 }}>
        <Orders view="tabelle" narrow="scroll" />
      </div>
    </Page>
  ),
  play: async ({ canvas, canvasElement }) => {
    const table = slot(canvasElement, "database-view-table")[0]!;
    await waitFor(() => expect(table).toHaveAttribute("data-overflow"));
    canvas.getByTestId("card").style.width = "1100px";
    // A phone turned round: the window says so before the table has been measured again.
    window.dispatchEvent(new Event("resize"));
    await waitFor(() => expect(table).not.toHaveAttribute("data-overflow"));
    await settled();
    const head = slot(table, "database-view-header")[0]!;
    await expect(boxOf(head).bottom).toBeLessThanOrEqual(
      boxOf(slot(table, "database-view-row")[0]!).top + 0.5,
    );
  },
};

/** As a test: `--database-view-stuck: auto` lets every header leave with its rows. */
export const NotStuck: Story = {
  render: () => (
    <Page style={{ "--database-view-stuck": "auto" } as CSSProperties}>
      <Orders view="tabelle" />
      <div className="w-[358px]">
        <Orders view="tabelle" narrow="scroll-stuck" label="Aufträge, schmal" />
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const tables = slot(canvasElement, "database-view-table");
    await waitFor(() => expect(tables[1]).toHaveAttribute("data-overflow"));
    for (const table of tables) {
      const [head, row] = ["database-view-header", "database-view-row"].map(
        (name) => slot(table, name)[0]!,
      );
      await scrollPage(document.scrollingElement!.scrollTop + boxOf(table).top + 100);
      await expect(Math.abs(boxOf(head!).bottom - boxOf(row!).top)).toBeLessThanOrEqual(1);
    }
    await scrollPage(0);
  },
};

/** Files held over an app that takes them anywhere: the halo and the plate lie over its bar. */
export const FilesOverTheApp: Story = {
  render: () => (
    <FileDropArea
      label="In den Aufträgen ablegen"
      onFiles={() => undefined}
      className="rounded-none"
    >
      <FilesHeld>
        <Page>
          <Orders view="gruppen" />
        </Page>
      </FilesHeld>
    </FileDropArea>
  ),
};

/** As a test: the same, asked of the layers. */
export const FilesOverTheAppLayers: Story = {
  render: () => FilesOverTheApp.render!({}, {} as never),
  play: async ({ canvasElement }) => {
    const area = slot(canvasElement, "file-drop-area")[0]!;
    await waitFor(() => expect(area).toHaveAttribute("data-dragging"));
    const layer = (element: Element, pseudo?: string) =>
      Number(getComputedStyle(element, pseudo).zIndex);
    const bar = layer(slot(area, "app-shell-bar")[0]!);
    await expect(layer(slot(area, "file-drop-area-plate")[0]!)).toBeGreaterThan(bar);
    await expect(layer(area, "::after")).toBeGreaterThan(bar);
  },
};
