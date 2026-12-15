import {
  Archive02Icon,
  Call02Icon,
  InstagramIcon,
  Link01Icon,
  LinkSquare02Icon,
  Mail01Icon,
  MailOpen01Icon,
  NoteIcon,
  WhatsappIcon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useState } from "react";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import { DockStack } from "@/components/dock-stack/dock-stack";
import { MenuItem } from "@/components/menu/menu";
import { LocaleProvider } from "@/locale/locale";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewSearchDock } from "./database-view-search-dock";
import { DatabaseViewSelectionBar } from "./database-view-selection-bar";
import { DatabaseViewSwitch } from "./database-view-switch";
import {
  DatabaseViewSearch,
  DatabaseViewSearchKey,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "./database-view-toolbar";
import type {
  DatabaseItem,
  DatabaseProperty,
  DatabaseRowAction,
  DatabaseViewConfig,
} from "./types";

// An inbox as a DatabaseView: what reaches a joinery by mail, form, phone and messenger, unread
// and read, with the page's own actions on each message (DESIGN.md, DatabaseView).
const meta = {
  title: "Components/DatabaseViewInbox",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 620 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const SOURCE: DatabaseProperty = {
  id: "quelle",
  label: "Quelle",
  type: "select",
  options: [
    { id: "mail", label: "E-Mail", color: "blue", icon: Mail01Icon },
    { id: "formular", label: "Kontaktformular", color: "purple", icon: NoteIcon },
    { id: "telefon", label: "Telefon", color: "orange", icon: Call02Icon },
    { id: "whatsapp", label: "WhatsApp", color: "green", icon: WhatsappIcon },
    { id: "instagram", label: "Instagram", color: "pink", icon: InstagramIcon },
  ],
};

const PROPERTIES: DatabaseProperty[] = [
  SOURCE,
  { id: "betreff", label: "Betreff", type: "text", readOnly: true },
  { id: "eingang", label: "Eingang", type: "date", readOnly: true },
  { id: "fotos", label: "Fotos", type: "number", readOnly: true },
];

const VIEWS: DatabaseViewConfig[] = [
  {
    id: "eingang",
    label: "Eingang",
    type: "list",
    shown: ["quelle", "betreff", "eingang"],
    sort: { property: "eingang", direction: "desc" },
  },
  {
    id: "tabelle",
    label: "Tabelle",
    type: "table",
    shown: ["quelle", "betreff", "eingang"],
    sort: { property: "eingang", direction: "desc" },
  },
  {
    id: "quellen",
    label: "Nach Quelle",
    type: "board",
    groupBy: "quelle",
    shown: ["betreff", "eingang"],
    sort: { property: "eingang", direction: "desc" },
  },
];

/** How many photos came with a message: a figure, the narrowest column. */
const PHOTOS: Record<string, number> = { m2: 2, m3: 6, m6: 1, m7: 3 };

const message = (
  id: string,
  title: string,
  source: string,
  subject: string,
  date: string,
  unread: boolean,
): DatabaseItem => ({
  id,
  title,
  unread,
  values: { quelle: source, betreff: subject, eingang: date, fotos: PHOTOS[id] ?? null },
});

const MESSAGES: DatabaseItem[] = [
  message("m1", "Maria Huber", "mail", "Angebot für den Esstisch aus Eiche", "2026-12-14", true),
  message("m2", "Jonas Weber", "formular", "Rückruf wegen der Treppe", "2026-12-14", true),
  message("m3", "Familie Özdemir", "whatsapp", "Fotos vom Wasserschaden", "2026-12-13", false),
  message("m4", "Lena Schuster", "telefon", "Termin für das Aufmaß", "2026-12-12", true),
  message("m5", "Café Lindenblüte", "mail", "Tresen nachbestellen", "2026-12-11", false),
  message("m6", "Paul Brandt", "instagram", "Frage zum Regal im Beitrag", "2026-12-10", false),
  message("m7", "Hausverwaltung Kern", "mail", "Haustür in der Gartenstraße", "2026-12-09", false),
];

/** Kept for good (the property manager's thread): it can be marked, but not archived. */
const KEPT = new Set(["m7"]);

/** What the page was asked to do, by action and records, for the tests. */
const acted = fn<(action: string, ids: string[]) => void>();

type InboxProps = {
  view?: string;
  defaultSelected?: string[];
  /** Opens the ⋯ menu of this record's row once it is drawn, for the stills. */
  menuOn?: string;
  /** Searches in a dock at the foot (F and `/`), not in the toolbar's field. */
  docked?: boolean;
  /** Other messages than the joinery's. */
  records?: DatabaseItem[];
  /** Other views than the inbox's three. */
  views?: DatabaseViewConfig[];
};

/** The page: it keeps the messages, marks them read or unread and archives them. */
function Inbox({
  view = "eingang",
  defaultSelected,
  menuOn,
  docked = false,
  records = MESSAGES,
  views = VIEWS,
}: InboxProps) {
  const [items, setItems] = useState(records);
  const mark = (ids: string[], unread: boolean) =>
    setItems((old) => old.map((item) => (ids.includes(item.id) ? { ...item, unread } : item)));
  const rowActions = (item: DatabaseItem): DatabaseRowAction[] => [
    item.unread
      ? {
          id: "read",
          label: "Als gelesen markieren",
          icon: MailOpen01Icon,
          shortcut: "u",
          onAction: (ids) => {
            acted("read", ids);
            mark(ids, false);
          },
        }
      : {
          id: "unread",
          label: "Als ungelesen markieren",
          icon: Mail01Icon,
          shortcut: "u",
          onAction: (ids) => {
            acted("unread", ids);
            mark(ids, true);
          },
        },
    ...(KEPT.has(item.id)
      ? []
      : [
          {
            id: "archive",
            label: "Archivieren",
            icon: Archive02Icon,
            shortcut: "e",
            onAction: (ids: string[]) => {
              acted("archive", ids);
              // Every chosen id comes, a kept one among them too: it stays.
              const gone = ids.filter((id) => !KEPT.has(id));
              setItems((old) => old.filter((entry) => !gone.includes(entry.id)));
            },
          },
        ]),
  ];

  useEffect(() => {
    if (menuOn === undefined) return;
    const row = document.querySelector(`[data-selection-item="${menuOn}"]`);
    row?.querySelector<HTMLElement>('[aria-label="Weitere Aktionen"]')?.click();
  }, [menuOn]);

  return (
    <DatabaseView
      aria-label="Eingang"
      properties={PROPERTIES}
      items={items}
      onItemsChange={(next) => setItems(next)}
      views={views}
      defaultView={view}
      defaultSelected={defaultSelected}
      can={{ create: false, rename: false, duplicate: false, reorder: false }}
      onOpen={() => {}}
      rowActions={rowActions}
      itemMenu={(ids) => (
        <>
          {ids.length === 1 && (
            <MenuItem icon={LinkSquare02Icon} onClick={() => acted("source", ids)}>
              Quelle öffnen
            </MenuItem>
          )}
          <MenuItem icon={Link01Icon} onClick={() => acted("link", ids)}>
            {ids.length === 1 ? "Link kopieren" : "Links kopieren"}
          </MenuItem>
        </>
      )}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        {docked ? <DatabaseViewSearchKey /> : <DatabaseViewSearch />}
      </DatabaseViewToolbar>
      <DatabaseViewContent />
      {docked ? (
        <DockStack position="sticky">
          <DatabaseViewSearchDock />
          <DatabaseViewSelectionBar />
        </DockStack>
      ) : (
        <DatabaseViewSelectionBar />
      )}
    </DatabaseView>
  );
}

const ROW = '[data-selection-item="m2"]';

/**
 * Unread messages: the title in medium weight after a dot in the accent; read ones in regular
 * weight, the dot's place kept. Under the pointer or the keyboard's focus a row's quick keys
 * come before ⋯, over its date, which fades out under them; the last row, which is kept, has
 * one key only, and its ⋯ stands where every other row's does.
 */
export const List: Story = {
  parameters: {
    visual: {
      target: ROW,
      // The keys and the date's fade come as one, on `snap`.
      motion: [{ name: "keys", hover: ROW, frames: 8 }],
    },
  },
  render: () => <Inbox />,
};

/**
 * Two unread messages chosen: the dot stays beside the checkbox that took the symbol's place. A
 * chosen row's keys lie over its date on the tint as on the page.
 */
export const Choosing: Story = {
  parameters: { visual: { target: '[data-selection-item="m1"]' } },
  render: () => <Inbox defaultSelected={["m1", "m4"]} />,
};

/**
 * In a narrow window the date's column leaves first: the keys lie over the subject's end, which
 * fades under them as the date did.
 */
export const ListNarrow: Story = {
  parameters: { visual: { viewport: { width: 640, height: 620 }, target: ROW } },
  render: () => <Inbox />,
};

/** A row's menu: the page's actions with their letters, its own entries, then the view's. */
export const RowMenuOpen: Story = {
  render: () => <Inbox menuOn="m3" />,
};

/**
 * The same messages as a table: the dot before the title in its own place (the header's title
 * keeps it free), the quick keys before ⋯ over the date's column, whose rule stays, the menus as
 * in the list.
 */
export const Table: Story = {
  parameters: { visual: { target: ROW } },
  render: () => <Inbox view="tabelle" />,
};

/** The table with two unread messages chosen: the dot beside the checkbox. */
export const TableChoosing: Story = {
  render: () => <Inbox view="tabelle" defaultSelected={["m1", "m4"]} />,
};

/** The same messages on a board by source: the dot before an unread card's title. */
export const Board: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 760 } } },
  render: () => <Inbox view="quellen" />,
};

/** One view, laid out as a list or a table, that shows these properties. */
const only = (type: "list" | "table", shown: string[]): DatabaseViewConfig[] => [
  {
    id: "eingang",
    label: "Eingang",
    type,
    shown,
    sort: { property: "eingang", direction: "desc" },
  },
];

/**
 * The photos' figure, the narrowest column, last: it keeps the keys' room (and their fade's), so
 * they lie over it alone and „Öffnen“ at the title's end stays clear of them.
 */
export const NarrowLastColumn: Story = {
  parameters: { visual: { target: ROW } },
  render: () => <Inbox views={only("list", ["quelle", "fotos"])} />,
};

/** The same in a table: the subject's rule stays whole under the pointer. */
export const TableNarrowLastColumn: Story = {
  parameters: { visual: { target: ROW } },
  render: () => <Inbox views={only("table", ["quelle", "betreff", "fotos"])} />,
};

/** No property shown: the keys lie over the title's cell, and „Öffnen“ stands clear of them. */
export const TitleOnly: Story = {
  parameters: { visual: { target: ROW } },
  render: () => <Inbox views={only("list", [])} />,
};

const rowOf = (root: HTMLElement, id: string) => {
  const row = root.querySelector<HTMLElement>(`[data-selection-item="${id}"]`);
  if (!row) throw new Error(`No row for ${id}`);
  return row;
};

const partOf = (row: HTMLElement, selector: string) => {
  const part = row.querySelector<HTMLElement>(selector);
  if (!part) throw new Error(`No ${selector} in the row`);
  return part;
};
/** The box of a row's title and values, which its quick keys lie over. */
const bodyOf = (row: HTMLElement) => partOf(row, '[data-slot="database-view-row-body"]');
const keysOf = (row: HTMLElement) => partOf(row, '[data-slot="database-view-row-actions"]');
/** The row's last value: the date, at a desktop's width. */
const lastCell = (row: HTMLElement) => partOf(row, '[data-slot="database-view-cell"]:last-child');
const keysOut = (row: HTMLElement) =>
  waitFor(async () => {
    await expect(getComputedStyle(bodyOf(row)).getPropertyValue("--row-keys").trim()).toBe("1");
    await expect(getComputedStyle(keysOf(row)).pointerEvents).toBe("auto");
  });

/**
 * Takes Playwright's pointer off the rows, onto the search: it stays where the step or the story
 * before left it, and its `:hover` would bring a row's keys that a test means the keyboard to.
 */
const pointerAway = async (root: HTMLElement) => {
  if (!("__vitest_browser__" in globalThis)) return;
  const { userEvent: mouse } = await import("vitest/browser");
  await mouse.hover(within(root).getByRole("searchbox"));
};

/** Two senders whose names take two lines on a card: one unread, one read. */
const LONG_NAMES = MESSAGES.map((item) =>
  item.id === "m7"
    ? { ...item, title: "Hausverwaltung Kern, Objekt Gartenstraße 12", unread: true }
    : item.id === "m5"
      ? { ...item, title: "Café Lindenblüte am Marktplatz in Prien" }
      : item,
);

/**
 * Unread and read cards side by side, a name on two lines in each kind: the dot stands in the
 * title's line, on its first line's middle, so an unread title starts after it and a read one
 * at the card's edge.
 */
export const BoardTwoLines: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 760 } } },
  render: () => <Inbox view="quellen" records={LONG_NAMES} />,
};

/**
 * As a test: an unread card's dot is on its title's first line's middle and 6px before the
 * title, its name says „Ungelesen“ once, and a read card's title starts where the dot does.
 */
export const BoardUnreadPlace: Story = {
  render: () => <Inbox view="quellen" records={LONG_NAMES} />,
  play: async ({ canvas, canvasElement }) => {
    const card = (id: string) => rowOf(canvasElement, id);
    const box = (element: Element | null | undefined) => {
      if (!element) throw new Error("missing part");
      return element.getBoundingClientRect();
    };
    const unread = card("m7");
    const read = card("m5");
    const dot = box(unread.querySelector('[data-slot="database-view-unread"] > span'));
    const title = unread.querySelector<HTMLElement>('[data-slot="database-view-title"]')!;
    // A flex item is one box: its lines are counted by its line height.
    const line = Number.parseFloat(getComputedStyle(title).lineHeight);
    await expect(Math.round(box(title).height / line)).toBe(2);
    const firstMiddle = box(title).top + line / 2;
    await expect(Math.abs(dot.top + dot.height / 2 - firstMiddle)).toBeLessThan(1);
    await expect(Math.abs(box(title).left - dot.right - 6)).toBeLessThanOrEqual(0.5);
    // A read card has no dot, and its title starts at the card's edge, where the dot does.
    await expect(read.querySelector('[data-slot="database-view-unread"]')).toBeNull();
    const readTitle = box(read.querySelector('[data-slot="database-view-title"]'));
    await expect(Math.abs(readTitle.left - dot.left)).toBeLessThanOrEqual(0.5);
    // „Ungelesen“ is said once, in the card's name.
    await expect(
      canvas.getByRole("row", {
        name: "Ungelesen, Hausverwaltung Kern, Objekt Gartenstraße 12",
      }),
    ).toBeVisible();
    await expect(unread.textContent?.match(/Ungelesen/g) ?? []).toHaveLength(1);
  },
};

/**
 * The letters on a focused row and on what is chosen, never in a field; the menu of several
 * chosen messages acts on all of them; a quick key acts on its own row.
 */
export const Keyboard: Story = {
  render: () => <Inbox />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    acted.mockClear();
    const body = within(document.body);
    await step("a row at rest hides its keys, and its date is whole", async () => {
      await pointerAway(canvasElement);
      const row = rowOf(canvasElement, "m4");
      await expect(
        getComputedStyle(within(row).getByRole("button", { name: "Archivieren" })).opacity,
      ).toBe("0");
      // Hidden, they take no press: what they cover stays pressable.
      await expect(getComputedStyle(keysOf(row)).pointerEvents).toBe("none");
      // The mask stays, opaque all over: `--row-keys` 0 leaves nothing under the keys.
      await expect(getComputedStyle(bodyOf(row)).getPropertyValue("--row-keys").trim()).toBe("0");
    });
    await step("a point at a row's edge is that row's, not the next one's", async () => {
      const m1 = rowOf(canvasElement, "m1");
      const m2 = rowOf(canvasElement, "m2");
      const above = m1.getBoundingClientRect();
      const below = m2.getBoundingClientRect();
      // The next row's body reaches over this row's last few px (`--row-bleed`).
      await expect(bodyOf(m2).getBoundingClientRect().top).toBeLessThan(above.bottom - 4);
      const rowAt = (x: number, y: number) =>
        document.elementFromPoint(x, y)?.closest("[data-selection-item]");
      for (const x of [above.left + 12, above.left + above.width / 2, above.right - 12]) {
        await expect(rowAt(x, above.bottom - 2)).toBe(m1);
        await expect(rowAt(x, above.bottom - 4)).toBe(m1);
        await expect(rowAt(x, below.top + 2)).toBe(m2);
      }
      // And the box still holds what a cell draws past its edge: the mark's rim and shadow.
      const mark = partOf(m2, '[data-slot="database-view-mark-toggle"]').getBoundingClientRect();
      const box = bodyOf(m2).getBoundingClientRect();
      await expect(box.left).toBeLessThanOrEqual(mark.left - 4);
      await expect(box.top).toBeLessThanOrEqual(mark.top - 4);
      await expect(box.bottom).toBeGreaterThanOrEqual(mark.bottom + 4);
    });
    await step("an unread row says so before its name", async () => {
      await expect(canvas.getByRole("row", { name: "Ungelesen, Maria Huber" })).toBeVisible();
      await expect(canvas.getByRole("row", { name: "Paul Brandt" })).toBeVisible();
    });
    await step("⋯ stands at one x in a row with two keys and in one with one", async () => {
      const more = (id: string) =>
        within(rowOf(canvasElement, id))
          .getByRole("button", { name: "Weitere Aktionen" })
          .getBoundingClientRect().left;
      await expect(
        within(rowOf(canvasElement, "m7")).queryByRole("button", { name: "Archivieren" }),
      ).toBeNull();
      await expect(Math.abs(more("m1") - more("m7"))).toBeLessThanOrEqual(0.5);
    });
    await step("u on a focused read row marks it unread, and again read", async () => {
      rowOf(canvasElement, "m6").focus();
      await userEvent.keyboard("u");
      await expect(acted).toHaveBeenLastCalledWith("unread", ["m6"]);
      await waitFor(() =>
        expect(canvas.getByRole("row", { name: "Ungelesen, Paul Brandt" })).toBeVisible(),
      );
      await waitFor(() => expect(rowOf(canvasElement, "m6")).toHaveAttribute("data-unread"));
      rowOf(canvasElement, "m6").focus();
      await userEvent.keyboard("u");
      await expect(acted).toHaveBeenLastCalledWith("read", ["m6"]);
      await waitFor(() => expect(rowOf(canvasElement, "m6")).not.toHaveAttribute("data-unread"));
    });
    await step("a letter typed into the search is the search's", async () => {
      acted.mockClear();
      await userEvent.click(canvas.getByRole("searchbox"));
      await userEvent.keyboard("e");
      await expect(acted).not.toHaveBeenCalled();
      await userEvent.clear(canvas.getByRole("searchbox"));
    });
    await step("the menu of one of two chosen rows hands the page both", async () => {
      await userEvent.click(rowOf(canvasElement, "m3"));
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(rowOf(canvasElement, "m5"));
      await userEvent.keyboard("{/Meta}");
      await fireEvent.contextMenu(rowOf(canvasElement, "m5"));
      const menu = await body.findByRole("menu");
      const items = within(menu).getAllByRole("menuitem");
      // The page's first, then a line, then the view's own.
      await expect(items[0]).toHaveTextContent("Als ungelesen markieren");
      await expect(items[1]).toHaveTextContent("Archivieren");
      await expect(within(menu).queryByRole("menuitem", { name: "Quelle öffnen" })).toBeNull();
      await userEvent.click(within(menu).getByRole("menuitem", { name: "Links kopieren" }));
      await expect(acted).toHaveBeenLastCalledWith("link", ["m3", "m5"]);
      await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    });
    await step("e on one of the chosen archives them all", async () => {
      rowOf(canvasElement, "m5").focus();
      await userEvent.keyboard("e");
      await expect(acted).toHaveBeenLastCalledWith("archive", ["m3", "m5"]);
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-selection-item="m3"]')).toBeNull(),
      );
      await expect(canvasElement.querySelector('[data-selection-item="m4"]')).not.toBeNull();
      // The focus goes on to the row after the one that left.
      await waitFor(() => expect(rowOf(canvasElement, "m6")).toHaveFocus());
      // What the page took away is no longer chosen.
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-slot="database-view-list"]')).not.toHaveAttribute(
          "data-choosing",
        ),
      );
    });
    await step("a quick key acts on its own row", async () => {
      const row = rowOf(canvasElement, "m2");
      if ("__vitest_browser__" in globalThis) {
        // Only Playwright's pointer brings `:hover`, which shows the keys.
        const { userEvent: mouse } = await import("vitest/browser");
        await mouse.hover(row);
        const key = within(row).getByRole("button", { name: "Archivieren" });
        await waitFor(() => expect(getComputedStyle(key).opacity).toBe("1"));
      } else {
        row.focus();
      }
      await keysOut(row);
      await userEvent.click(within(row).getByRole("button", { name: "Als gelesen markieren" }));
      await expect(acted).toHaveBeenLastCalledWith("read", ["m2"]);
      await waitFor(() => expect(rowOf(canvasElement, "m2")).not.toHaveAttribute("data-unread"));
    });
    await step("the keyboard's focus on a row lays its keys over the date", async () => {
      await pointerAway(canvasElement);
      const row = rowOf(canvasElement, "m1");
      row.focus();
      const next = rowOf(canvasElement, "m2");
      const date = lastCell(next);
      const before = date.getBoundingClientRect().left;
      await userEvent.keyboard("{ArrowDown}");
      await expect(next).toHaveFocus();
      const key = within(next).getByRole("button", { name: "Archivieren" });
      await waitFor(() => expect(getComputedStyle(key).opacity).toBe("1"));
      await waitFor(() =>
        expect(
          getComputedStyle(within(next).getByRole("button", { name: "Weitere Aktionen" })).opacity,
        ).toBe("1"),
      );
      // Over the date, which stays where it stood, and fades out under them.
      await expect(keysOf(next).getBoundingClientRect().left).toBeLessThan(
        date.getBoundingClientRect().right,
      );
      await expect(date.getBoundingClientRect().left).toBe(before);
      await waitFor(() => expect(getComputedStyle(bodyOf(next)).maskImage).toMatch(/gradient/));
      await keysOut(next);
    });
    await step("Tab goes past the keys", async () => {
      const key = within(rowOf(canvasElement, "m2")).getByRole("button", { name: "Archivieren" });
      await expect(key).toHaveAttribute("tabindex", "-1");
      await userEvent.tab();
      await expect(document.activeElement).not.toBe(key);
      await expect(
        document.activeElement?.closest('[data-slot="database-view-row-actions"]'),
      ).toBeNull();
    });
    await step("the row's ⋯ menu holds its keys out while it is open", async () => {
      const row = rowOf(canvasElement, "m6");
      await userEvent.click(within(row).getByRole("button", { name: "Weitere Aktionen" }));
      await body.findByRole("menu");
      await waitFor(() =>
        expect(getComputedStyle(bodyOf(row)).getPropertyValue("--row-keys").trim()).toBe("1"),
      );
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    });
    await step("a letter leaves out chosen records the search hides", async () => {
      acted.mockClear();
      await userEvent.click(rowOf(canvasElement, "m1"));
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(rowOf(canvasElement, "m4"));
      await userEvent.keyboard("{/Meta}");
      await userEvent.type(canvas.getByRole("searchbox"), "Maria");
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-selection-item="m4"]')).toBeNull(),
      );
      rowOf(canvasElement, "m1").focus();
      await userEvent.keyboard("u");
      await expect(acted).toHaveBeenLastCalledWith("read", ["m1"]);
    });
  },
};

/**
 * As a test: one narrow column (the photos' figure) at a desktop's width. The keys and their fade
 * lie over its cell alone, never over the title's, where „Öffnen“ stands.
 */
export const KeysRoom: Story = {
  render: () => <Inbox views={only("list", ["fotos"])} />,
  play: async ({ canvasElement, step }) => {
    await step("the keys and their fade stay on the figure's cell", async () => {
      await pointerAway(canvasElement);
      const row = rowOf(canvasElement, "m2");
      row.focus();
      await keysOut(row);
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const fade = parseFloat(getComputedStyle(row).getPropertyValue("--row-keys-fade")) * rem;
      const reach = keysOf(row).getBoundingClientRect().left - fade;
      await expect(reach).toBeGreaterThanOrEqual(lastCell(row).getBoundingClientRect().left - 0.5);
      const open = partOf(row, '[data-slot="database-view-open"]').getBoundingClientRect();
      await expect(open.width).toBeGreaterThan(0);
      await expect(open.right).toBeLessThanOrEqual(reach + 0.5);
    });
  },
};

/**
 * The search dock's F and `/` beside the rows' letters: on a focused row a letter the page binds
 * is the row's; F and `/`, which it leaves to the search, raise the dock from the row as well.
 */
export const KeyboardDock: Story = {
  render: () => <Inbox docked />,
  play: async ({ canvasElement, userEvent, step }) => {
    acted.mockClear();
    const input = () =>
      canvasElement.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]');
    for (const key of ["/", "f"]) {
      await step(
        `${key} on a focused row raises the dock, Escape goes back to the row`,
        async () => {
          rowOf(canvasElement, "m6").focus();
          await userEvent.keyboard(key);
          await waitFor(() => expect(input()).toHaveFocus());
          await expect(input()).toHaveValue("");
          await userEvent.keyboard("{Escape}");
          await waitFor(() => expect(rowOf(canvasElement, "m6")).toHaveFocus());
        },
      );
    }
    await expect(acted).not.toHaveBeenCalled();
    await step("u on the row is still the row's", async () => {
      await userEvent.keyboard("u");
      await expect(acted).toHaveBeenLastCalledWith("unread", ["m6"]);
    });
    await step("a letter typed into the dock is the dock's", async () => {
      acted.mockClear();
      rowOf(canvasElement, "m6").focus();
      await userEvent.keyboard("/");
      await waitFor(() => expect(input()).toHaveFocus());
      await userEvent.keyboard("e");
      await expect(input()).toHaveValue("e");
      await expect(acted).not.toHaveBeenCalled();
    });
  },
};

/** In a table the letters, the quick keys and the menu of several chosen rows work as in a list. */
export const TableKeyboard: Story = {
  render: () => <Inbox view="tabelle" />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    acted.mockClear();
    const body = within(document.body);
    await step("an unread row says so, and the header keeps the dot's place", async () => {
      await expect(canvas.getByRole("row", { name: "Ungelesen, Maria Huber" })).toBeVisible();
      const header = canvasElement.querySelector('[data-slot="database-view-header"]');
      await expect(header?.querySelector('[data-slot="database-view-unread"]')).not.toBeNull();
    });
    await step("the dot, the title and the header's name line up", async () => {
      const title = (id: string) =>
        rowOf(canvasElement, id)
          .querySelector('[data-slot="database-view-title"]')
          ?.getBoundingClientRect().left ?? 0;
      const name = canvasElement
        .querySelector('[data-slot="database-view-header-key"] .truncate')
        ?.getBoundingClientRect().left;
      await expect(Math.abs(title("m1") - title("m3"))).toBeLessThanOrEqual(0.5);
      await expect(Math.abs((name ?? 0) - title("m1"))).toBeLessThanOrEqual(0.5);
    });
    await step("⋯ stands at one x in a row with two keys and in one with one", async () => {
      const more = (id: string) =>
        within(rowOf(canvasElement, id))
          .getByRole("button", { name: "Weitere Aktionen" })
          .getBoundingClientRect().left;
      await expect(Math.abs(more("m1") - more("m7"))).toBeLessThanOrEqual(0.5);
    });
    await step("the keyboard's focus lays the keys over the date's column", async () => {
      await pointerAway(canvasElement);
      const row = rowOf(canvasElement, "m1");
      // Tab first, so the focus put on the row is the keyboard's.
      await userEvent.tab();
      row.focus();
      await keysOut(row);
      await expect(keysOf(row).getBoundingClientRect().left).toBeLessThan(
        lastCell(row).getBoundingClientRect().right,
      );
      await expect(getComputedStyle(bodyOf(row)).maskImage).toMatch(/gradient/);
    });
    await step("u on a focused row marks it, a quick key acts on its row", async () => {
      rowOf(canvasElement, "m6").focus();
      await userEvent.keyboard("u");
      await expect(acted).toHaveBeenLastCalledWith("unread", ["m6"]);
      rowOf(canvasElement, "m2").focus();
      await keysOut(rowOf(canvasElement, "m2"));
      await userEvent.click(
        within(rowOf(canvasElement, "m2")).getByRole("button", { name: "Als gelesen markieren" }),
      );
      await expect(acted).toHaveBeenLastCalledWith("read", ["m2"]);
    });
    await step("the menu of one of two chosen rows hands the page both", async () => {
      await userEvent.click(rowOf(canvasElement, "m3"));
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(rowOf(canvasElement, "m5"));
      await userEvent.keyboard("{/Meta}");
      await fireEvent.contextMenu(rowOf(canvasElement, "m5"));
      const menu = await body.findByRole("menu");
      await userEvent.click(within(menu).getByRole("menuitem", { name: "Links kopieren" }));
      await expect(acted).toHaveBeenLastCalledWith("link", ["m3", "m5"]);
    });
  },
};

/** The messages of an English page that kept its German ones (hub#1338): `titleLang: "de"`. */
const IN_GERMAN = MESSAGES.map((item) => ({ ...item, titleLang: "de" }));

/**
 * What names an unread record: „Unread“ in the page's language, then its title in its own. The
 * word stands beside the title's element, never inside its `lang`.
 */
const expectNamedInTwoLanguages = async (record: HTMLElement) => {
  const [word, title, ...more] = (record.getAttribute("aria-labelledby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id));
  await expect(more).toHaveLength(0);
  await expect(word).toHaveTextContent("Unread,");
  await expect(record.contains(word?.closest("[lang]") ?? null)).toBe(false);
  await expect(title).toHaveAttribute("lang", "de");
};

const inEnglish = (story: () => ReactNode) => (
  <LocaleProvider locale="en">{story()}</LocaleProvider>
);

/** As a test: an unread row is named by „Unread“ and its title, each in its own language. */
export const TitleLanguage: Story = {
  decorators: [inEnglish],
  render: () => <Inbox records={IN_GERMAN} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("row", { name: "Unread, Maria Huber" })).toBeVisible();
    await expectNamedInTwoLanguages(rowOf(canvasElement, "m1"));
    // A read row is named by its title alone.
    const read = rowOf(canvasElement, "m3");
    const title = document.getElementById(read.getAttribute("aria-labelledby") ?? "");
    await expect(title).toHaveAttribute("lang", "de");
  },
};

/** The same on a board's card. */
export const TitleLanguageBoard: Story = {
  decorators: [inEnglish],
  render: () => <Inbox view="quellen" records={IN_GERMAN} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("row", { name: "Unread, Maria Huber" })).toBeVisible();
    await expectNamedInTwoLanguages(rowOf(canvasElement, "m1"));
  },
};
