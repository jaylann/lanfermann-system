import {
  Archive02Icon,
  Bookmark02Icon,
  Copy01Icon,
  Delete02Icon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, waitFor, within } from "storybook/test";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import type { DatabaseTableNarrow } from "./database-view-list";
import { DatabaseViewSearch, DatabaseViewToolbar } from "./database-view-toolbar";
import {
  CHANNEL_ITEMS,
  channelView,
  FIGURES,
  POST_ITEMS,
  POST_PROPERTIES,
  POSTS_TABLE,
  RUN_FIGURES,
} from "./story-widths";
import type {
  DatabaseItem,
  DatabaseProperty,
  DatabaseRowAction,
  DatabaseViewConfig,
} from "./types";

// How narrow a column may get: a table that scrolls sideways, one whose columns leave, and a
// list of many figures.
const meta = {
  title: "Components/DatabaseViewWidths",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 420 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type DemoProps = {
  label: string;
  properties: DatabaseProperty[];
  items: DatabaseItem[];
  view: DatabaseViewConfig;
  narrow?: DatabaseTableNarrow;
  pin?: boolean;
  /** A search stands above the records. */
  search?: boolean;
  rowActions?: (item: DatabaseItem) => DatabaseRowAction[];
};

/** Someone else at work: a record changes with no hand on this page. */
const elsewhere = new EventTarget();
const changeElsewhere = (id: string, values: DatabaseItem["values"]) =>
  elsewhere.dispatchEvent(new CustomEvent("change", { detail: { id, values } }));

/** The records in a box the tests give a width of its own. */
function Demo({ items: initial, view, narrow, pin, search, ...props }: DemoProps) {
  const [items, setItems] = useState(initial);
  const [views, setViews] = useState([view]);
  useEffect(() => {
    const onChange = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const { id, values } = event.detail as Pick<DatabaseItem, "id" | "values">;
      setItems((old) =>
        old.map((item) =>
          item.id === id ? { ...item, values: { ...item.values, ...values } } : item,
        ),
      );
    };
    elsewhere.addEventListener("change", onChange);
    return () => elsewhere.removeEventListener("change", onChange);
  }, []);
  return (
    <div data-testid="box">
      <DatabaseView
        aria-label={props.label}
        items={items}
        onItemsChange={(next) => setItems(next)}
        views={views}
        onViewsChange={setViews}
        can={{ create: false }}
        onOpen={() => undefined}
        {...props}
      >
        {search && (
          <DatabaseViewToolbar>
            <DatabaseViewSearch />
          </DatabaseViewToolbar>
        )}
        <DatabaseViewContent tableNarrow={narrow} tablePinTitle={pin} />
      </DatabaseView>
    </div>
  );
}

const posts = { label: "Beiträge", properties: POST_PROPERTIES, items: POST_ITEMS };
const channels = { label: "Kanäle", properties: FIGURES, items: CHANNEL_ITEMS };

/** Every type of column in a table that scrolls sideways: options whole, texts cut at 10rem. */
export const Sideways: Story = {
  render: () => <Demo {...posts} view={POSTS_TABLE} narrow="scroll" />,
};

/** The same table where its columns leave instead: the last ones, before the chips get cut. */
export const Hiding: Story = {
  render: () => <Demo {...posts} view={POSTS_TABLE} />,
};

const channelTable: DatabaseViewConfig = {
  id: "tabelle",
  label: "Kanäle",
  type: "table",
  shown: ["traeger", "aufrufe", "reichweite", "follower", "likes", "antworten"],
};

/** A table of an option and figures, whose columns leave: the chip stays a word at any width. */
export const HidingFigures: Story = {
  parameters: { visual: { viewport: { width: 928, height: 420 } } },
  render: () => <Demo {...channels} properties={RUN_FIGURES} view={channelTable} />,
};

/** The posts with a note that asks for more than a text keeps by itself. */
const ASKING = POST_PROPERTIES.map((property) =>
  property.id === "notiz" ? { ...property, minWidth: 300 } : property,
);

/** A column that asks for a width of its own (`minWidth`): „Noch offen“ is read whole. */
export const AskedWidth: Story = {
  render: () => <Demo {...posts} properties={ASKING} view={POSTS_TABLE} narrow="scroll" />,
};

/** A list of six figures, each with its change: a name keeps its room, the last figures go. */
export const SixFigures: Story = {
  parameters: { visual: { viewport: { width: 1100, height: 420 } } },
  render: () => <Demo {...channels} view={channelView(6)} />,
};

/** Twelve of them. */
export const TwelveFigures: Story = {
  render: () => <Demo {...channels} view={channelView(12)} />,
};

/** The same list on a phone: a name and its first figure, whole with its change. */
export const TwelveFiguresPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
  render: () => <Demo {...channels} view={channelView(12)} />,
};

/** Columns set narrower than a number and its change: the number stays, the change goes. */
export const NarrowFigures: Story = {
  render: () => (
    <Demo
      {...channels}
      view={{
        ...channelTable,
        shown: ["aufrufe", "reichweite", "follower", "rate", "kosten"],
        widths: { aufrufe: 80, reichweite: 112, follower: 144, rate: 96, kosten: 80 },
      }}
    />
  ),
};

const REM = 16;
const widthOf = (element: Element) => element.getBoundingClientRect().width;

const partOf = (root: Element, selector: string): HTMLElement => {
  const part = root.querySelector<HTMLElement>(selector);
  if (!part) throw new Error(`No ${selector}`);
  return part;
};
const viewOf = (root: Element) =>
  partOf(root, '[data-slot="database-view-table"], [data-slot="database-view-list"]');
const rowsOf = (root: Element) => [
  ...root.querySelectorAll<HTMLElement>('[data-slot="database-view-row"]'),
];
const titleOf = (row: Element) => partOf(row, '[role="gridcell"]');
/** A row's values, by the place of their property; those that left are not drawn. */
const cellsOf = (row: Element) => [
  ...row.querySelectorAll<HTMLElement>('[data-slot="database-view-cell"]'),
];
const isDrawn = (cell: HTMLElement) => cell.offsetParent !== null;
const drawnIn = (row: Element) => cellsOf(row).filter(isDrawn);
/**
 * Whether a cell cuts what it holds: a line that ends in „…“, chips past its end, or a change
 * that has no room beside its number.
 */
const isCut = (cell: HTMLElement) =>
  [...cell.querySelectorAll<HTMLElement>('.truncate, [data-slot="database-view-value"]')].some(
    (part) =>
      part.scrollWidth > part.clientWidth + 1 || part.scrollHeight > 1.5 * part.clientHeight,
  );

/** Every width of a box in turn, once the view has taken it. */
async function atWidths(
  root: HTMLElement,
  rems: readonly number[],
  check: (rem: number, view: HTMLElement) => Promise<void>,
) {
  const box = within(root).getByTestId("box");
  for (const rem of rems) {
    box.style.width = `${rem}rem`;
    const view = viewOf(root);
    await waitFor(() => expect(widthOf(view)).toBe(rem * REM));
    await check(rem, view);
  }
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

const YIELDING = new Set(["status", "select", "multiSelect", "text", "url"]);
const TEXTS = new Set(["text", "url"]);

/**
 * The least of each column in a table that scrolls sideways, as a test: at every width an option
 * stands whole or 14rem wide, a text whole or at least 10rem, and nothing else is ever cut; the
 * title keeps 15rem, 45% of a narrow table.
 */
export const SidewaysLeast: Story = {
  render: () => <Demo {...posts} view={POSTS_TABLE} narrow="scroll" />,
  play: async ({ canvasElement }) => {
    await atWidths(canvasElement, [20, 30, 41, 43, 56, 68, 80, 110], async (rem, table) => {
      await expect(table.scrollWidth, `at ${rem}rem`).toBeGreaterThan(table.clientWidth);
      for (const row of rowsOf(table)) {
        await expect(widthOf(titleOf(row))).toBeGreaterThanOrEqual(
          Math.min(15 * REM, 0.45 * rem * REM) - 0.5,
        );
        for (const [index, cell] of cellsOf(row).entries()) {
          const { id, type } = POST_PROPERTIES[index] ?? { id: "", type: "text" };
          const said = `${id} at ${rem}rem`;
          await expect(isDrawn(cell), said).toBe(true);
          if (!isCut(cell)) continue;
          await expect(YIELDING, said).toContain(type);
          await expect(widthOf(cell), said).toBeGreaterThanOrEqual(
            (TEXTS.has(type) ? 10 : 14) * REM - 0.5,
          );
        }
      }
    });
  },
};

/** The page's actions on a row, as its quick keys: the first `count` of them. */
const quickKeys = (count: number) => (): DatabaseRowAction[] =>
  [
    { id: "merken", label: "Merken", icon: Bookmark02Icon, onAction: () => undefined },
    { id: "archiv", label: "Archivieren", icon: Archive02Icon, onAction: () => undefined },
    { id: "kopie", label: "Kopieren", icon: Copy01Icon, onAction: () => undefined },
    { id: "loeschen", label: "Löschen", icon: Delete02Icon, onAction: () => undefined },
  ].slice(0, count);

/**
 * Widths someone has set in a table that scrolls sideways, as a test: each column is as wide as
 * it is set, also wider than an automatic one gets and also where the table is wider than its
 * box; a widened title keeps to 45% of a phone's width. A last column set narrower than the quick
 * keys over it keeps their room, its header with it. Fitted by the keyboard, a column holds its
 * widest value whole.
 */
export const SidewaysSet: Story = {
  render: () => (
    <Demo
      {...posts}
      view={{
        ...POSTS_TABLE,
        widths: { title: 420, stand: 112, kanal: 330, notiz: 120, aufrufe: 300, geprueft: 64 },
      }}
      narrow="scroll"
      rowActions={quickKeys(2)}
    />
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    await step("as wide as set at every width", async () => {
      await atWidths(canvasElement, [20, 43, 60, 80], async (rem, table) => {
        const heads = [...table.querySelectorAll('[role="columnheader"]')].map(widthOf);
        for (const row of rowsOf(table)) {
          const cells = cellsOf(row).map(widthOf);
          const [stand, kanal, , notiz, , , aufrufe] = cells;
          await expect(widthOf(titleOf(row)), `title at ${rem}rem`).toBeCloseTo(
            rem < 42 ? 0.45 * rem * REM : 420,
            0,
          );
          await expect([stand, kanal, notiz, aufrufe], `at ${rem}rem`).toEqual([
            112, 330, 120, 300,
          ]);
          await expect(heads.slice(1, -1), `the header at ${rem}rem`).toEqual(cells);
        }
      });
    });
    await step("fitted, „Themen“ shows its widest value whole", async () => {
      const table = viewOf(canvasElement);
      const cells = () => rowsOf(table).flatMap((row) => cellsOf(row)[2] ?? []);
      await expect(cells().some(isCut)).toBe(true);
      within(table).getByRole("separator", { name: "Breite der Spalte „Themen“" }).focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(cells().some(isCut)).toBe(false));
      for (const cell of cells()) await expect(widthOf(cell)).toBeGreaterThan(14 * REM);
    });
  },
};

/**
 * A title someone widened, as a test. Pinned, it leaves the other columns more than half of the
 * table at any width. In a table whose columns leave it gives way where room runs out, though
 * never below what a title nobody touched keeps.
 */
export const WidenedTitle: Story = {
  render: () => {
    const view = { ...POSTS_TABLE, widths: { title: 700 } };
    return (
      <div className="grid gap-8">
        <Demo {...posts} view={view} narrow="scroll" pin />
        <Demo {...posts} label="Beiträge, Spalten gehen" view={view} />
      </div>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const boxes = canvas.getAllByTestId("box");
    for (const rem of [22, 41, 46, 58, 72, 80, 110]) {
      for (const box of boxes) box.style.width = `${rem}rem`;
      await waitFor(() => expect(widthOf(viewOf(canvasElement))).toBe(rem * REM));
      const [pinned = 0, giving = 0] = boxes.map((box) =>
        Math.max(...rowsOf(box).map((row) => widthOf(titleOf(row)))),
      );
      await expect(pinned, `pinned at ${rem}rem`).toBeLessThanOrEqual(0.45 * rem * REM + 0.5);
      await expect(giving, `at ${rem}rem`).toBeGreaterThanOrEqual(
        Math.min(15 * REM, 0.45 * rem * REM) - 0.5,
      );
    }
  },
};

/**
 * A property that asks for a width, as a test: its column is no narrower in a table that scrolls
 * sideways, nor in one whose columns leave, where it goes sooner instead.
 */
export const AskedWidthKept: Story = {
  render: () => (
    <div className="grid gap-8">
      <Demo {...posts} properties={ASKING} view={POSTS_TABLE} narrow="scroll" />
      <Demo {...posts} label="Beiträge, Spalten gehen" properties={ASKING} view={POSTS_TABLE} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const boxes = canvas.getAllByTestId("box");
    for (const rem of [20, 44, 58, 64, 73, 84]) {
      for (const box of boxes) box.style.width = `${rem}rem`;
      await waitFor(() => expect(widthOf(viewOf(canvasElement))).toBe(rem * REM));
      for (const row of rowsOf(canvasElement)) {
        const cell = cellsOf(row)[3];
        if (!cell || !isDrawn(cell)) continue;
        await expect(widthOf(cell), `at ${rem}rem`).toBeGreaterThanOrEqual(299.5);
      }
      const hiding = boxes[1] ? viewOf(boxes[1]) : null;
      await expect(hiding?.scrollWidth, `at ${rem}rem`).toBeLessThanOrEqual(rem * REM);
    }
  },
};

/**
 * A table whose columns leave, as a test: from 72rem on an option or a text is read whole or at
 * least 8rem wide, the title keeps 15rem, and the table never grows wider than its box.
 */
export const HidingLeast: Story = {
  render: () => <Demo {...posts} view={POSTS_TABLE} />,
  play: async ({ canvasElement }) => {
    await atWidths(canvasElement, range(72, 108), async (rem, table) => {
      await expect(table.scrollWidth, `at ${rem}rem`).toBeLessThanOrEqual(table.clientWidth);
      for (const row of rowsOf(table)) {
        await expect(widthOf(titleOf(row)), `at ${rem}rem`).toBeGreaterThanOrEqual(15 * REM - 0.5);
        for (const cell of drawnIn(row)) {
          if (!isCut(cell)) continue;
          await expect(widthOf(cell), `at ${rem}rem`).toBeGreaterThanOrEqual(8 * REM - 0.5);
        }
      }
    });
    await waitFor(() => {
      const [row] = rowsOf(canvasElement);
      return expect(row && drawnIn(row)).toHaveLength(POST_PROPERTIES.length);
    });
  },
};

/**
 * The same with figures among its first columns, as a test: from a phone's width up a chip is
 * whole or at least 6rem wide, every figure stands whole with its change, and the table never
 * grows wider than its box.
 */
export const HidingFiguresLeast: Story = {
  render: () => <Demo {...channels} properties={RUN_FIGURES} view={channelTable} />,
  play: async ({ canvasElement }) => {
    await atWidths(canvasElement, range(20, 90), async (rem, table) => {
      await expect(table.scrollWidth, `at ${rem}rem`).toBeLessThanOrEqual(table.clientWidth);
      for (const row of rowsOf(table)) {
        const [chip, ...figures] = drawnIn(row);
        if (!chip) throw new Error("The first column has left");
        if (isCut(chip)) {
          await expect(widthOf(chip), `at ${rem}rem`).toBeGreaterThanOrEqual(6 * REM - 0.5);
        }
        await expect(figures.some(isCut), `at ${rem}rem`).toBe(false);
      }
    });
  },
};

/**
 * A list of twelve figures, as a test: at every width a name keeps 12rem (40% of a narrow list),
 * no figure is cut or loses its change, every row shows the same ones, and none leaves while the
 * name would keep its 12rem and a step of 1rem more. In a list too narrow for the 40% and one
 * figure, the figure stands whole and the name gives way.
 */
export const ListKeepsNames: Story = {
  render: () => <Demo {...channels} view={channelView(12)} />,
  play: async ({ canvasElement }) => {
    let before = 0;
    await atWidths(canvasElement, range(18, 128), async (rem, list) => {
      const rows = rowsOf(list);
      const [count = 0, ...others] = rows.map((row) => drawnIn(row).length);
      await expect(others.every((other) => other === count)).toBe(true);
      await expect(list.scrollWidth, `at ${rem}rem`).toBeLessThanOrEqual(list.clientWidth);
      for (const row of rows) {
        const name = widthOf(titleOf(row));
        const [first] = drawnIn(row);
        if (!first) throw new Error("The first figure has left");
        // The row's own 8px at its start are the name's column's as well; after the figure stand
        // the ⋯ key and the row's end.
        const beside = rem * REM - widthOf(first) - 44 - 2;
        await expect(name, `at ${rem}rem`).toBeGreaterThanOrEqual(
          Math.min(12 * REM, 0.4 * rem * REM, beside) - 8.5,
        );
        // One came back: a rem earlier the name would not have had its room. The estimate of
        // the letters is good to 2px a column.
        if (before > 0 && count > before) {
          await expect(name, `at ${rem}rem`).toBeLessThan(13 * REM + 2 * count);
        }
        for (const cell of drawnIn(row)) await expect(isCut(cell), `at ${rem}rem`).toBe(false);
      }
      before = count;
    });
    await expect(before).toBe(12);
  },
};

/** Figures without their changes: narrower than the quick keys that lie over the last one. */
const SHORT = FIGURES.map((property): DatabaseProperty => ({
  id: property.id,
  label: property.label,
  type: "number",
  readOnly: true,
}));
/**
 * The quick keys' room, as a test: at every width they and their fade lie over the last value
 * shown, whichever that is, in a list and in a table whose columns leave.
 */
export const KeysOverTheLast: Story = {
  render: () => (
    <div className="grid gap-8">
      {(["list", "table"] as const).map((type) => (
        <Demo
          key={type}
          label={type === "list" ? "Kanäle, Liste" : "Kanäle, Tabelle"}
          properties={SHORT}
          items={CHANNEL_ITEMS}
          view={{ ...channelView(12), type }}
          rowActions={quickKeys(2)}
        />
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const boxes = canvas.getAllByTestId("box");
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    for (const width of [20, 27, 28, 34, 41, 42, 50, 56, 63, 71, 72, 80, 89, 101, 118]) {
      for (const box of boxes) box.style.width = `${width}rem`;
      await waitFor(() => expect(widthOf(viewOf(canvasElement))).toBe(width * rem));
      for (const row of rowsOf(canvasElement)) {
        const last = drawnIn(row).at(-1);
        if (!last) throw new Error("No value is shown");
        const fade = parseFloat(getComputedStyle(row).getPropertyValue("--row-keys-fade")) * rem;
        const keys = partOf(row, '[data-slot="database-view-row-actions"]');
        await expect(
          keys.getBoundingClientRect().left - fade,
          `at ${width}rem`,
        ).toBeGreaterThanOrEqual(last.getBoundingClientRect().left - 0.5);
      }
    }
  },
};

/**
 * The narrowest lists, as a test: with four quick keys, whose room the first value may not have,
 * and at the comfortable density, whose rows end 2px later, the list is no wider than its box.
 */
export const NarrowestLists: Story = {
  render: () => (
    <div className="grid gap-8">
      <Demo {...channels} view={channelView(3)} rowActions={quickKeys(4)} />
      <div data-density="comfortable">
        <Demo {...posts} view={{ ...POSTS_TABLE, type: "list" }} />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const boxes = canvas.getAllByTestId("box");
    for (const rem of range(18, 30)) {
      for (const [index, box] of boxes.entries()) {
        box.style.width = `${rem}rem`;
        const list = viewOf(box);
        await waitFor(() => expect(widthOf(list)).toBe(rem * REM));
        await expect(list.scrollWidth, `list ${index} at ${rem}rem`).toBeLessThanOrEqual(
          list.clientWidth,
        );
      }
    }
  },
};

/**
 * The search, as a test: what is typed takes rows away and never a column, though the rows left
 * would leave room for more, and none of the columns moves, in a list and in a table that
 * scrolls sideways.
 */
export const SearchKeepsColumns: Story = {
  render: () => (
    <div className="grid gap-8">
      <Demo {...channels} view={channelView(12)} search />
      <Demo {...posts} view={POSTS_TABLE} narrow="scroll" search />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    for (const [index, box] of canvas.getAllByTestId("box").entries()) {
      const search = within(box).getByRole("searchbox");
      const widths = () => rowsOf(box).map((row) => drawnIn(row).map((cell) => widthOf(cell)));
      for (const rem of [24, 46, 60, 72, 88]) {
        box.style.width = `${rem}rem`;
        await waitFor(() => expect(widthOf(viewOf(box))).toBe(rem * REM));
        const all = rowsOf(box).length;
        const [before] = widths();
        await userEvent.type(search, index === 0 ? "schreinerei" : "sauerteig");
        await waitFor(() => expect(rowsOf(box)).toHaveLength(1));
        await expect(widths(), `view ${index} at ${rem}rem`).toEqual([before]);
        await userEvent.clear(search);
        await waitFor(() => expect(rowsOf(box)).toHaveLength(all));
      }
    }
  },
};

/** Posts of one theme each, with a short note: a second theme makes the column wider. */
const ONE_THEME = POST_ITEMS.map((item) => ({
  ...item,
  values: { ...item.values, themen: ["rezepte"], notiz: "Bild fehlt", stand: "idee" },
}));
const OPEN_FIGURES = SHORT.map((property) => ({ ...property, readOnly: false }));

/** Gives the box the least width a row's cell is still shown at, so any wider value is too wide. */
async function atItsLast(root: HTMLElement, index: number): Promise<HTMLElement> {
  const cell = () => {
    const [row] = rowsOf(root);
    const found = row && cellsOf(row)[index];
    if (!found) throw new Error(`No cell ${index}`);
    return found;
  };
  await waitFor(() => expect(cell()).toHaveAttribute("data-leaves-below"));
  const rem = Number(cell().dataset.leavesBelow);
  await atWidths(root, [rem], async () => {
    await expect(isDrawn(cell())).toBe(true);
  });
  return cell();
}

/** The focus goes somewhere else on the page: now the column that no longer fits may leave. */
async function leavesAfter(root: HTMLElement, cell: HTMLElement) {
  within(root).getByRole("button", { name: "Woanders" }).focus();
  await waitFor(() => expect(isDrawn(cell)).toBe(false));
}

const Elsewhere = () => <button type="button">Woanders</button>;

/**
 * A second option ticked in the last column shown, as a test: the column stays under the reader's
 * hand though it no longer fits, its menu stays at the value, and the focus goes back to it. It
 * leaves once the focus has.
 */
export const EditedOptionStays: Story = {
  render: () => (
    <div className="grid gap-4">
      <Elsewhere />
      <Demo
        {...posts}
        items={ONE_THEME}
        view={{ ...POSTS_TABLE, type: "list", shown: ["kanal", "erscheint", "themen"] }}
      />
    </div>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const body = within(document.body);
    const cell = await atItsLast(canvasElement, 2);
    const key = within(cell).getByRole("button");
    await step("a second theme", async () => {
      await userEvent.click(key);
      const option = await body.findByRole("menuitemcheckbox", { name: "Nachhaltigkeit" });
      const popup = () => option.getBoundingClientRect();
      const before = popup().left;
      await userEvent.click(option);
      await waitFor(() => expect(cell).toHaveTextContent("Nachhaltigkeit"));
      // Longer than any wait for the focus to come back.
      await new Promise((done) => setTimeout(done, 400));
      await expect(isDrawn(cell)).toBe(true);
      await expect(Math.abs(popup().left - before)).toBeLessThan(200);
    });
    await step("Escape goes back to the value", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(within(cell).getByRole("button")).toHaveFocus());
      await new Promise((done) => setTimeout(done, 400));
      await expect(isDrawn(cell)).toBe(true);
    });
    await step("the column leaves with the focus", () => leavesAfter(canvasElement, cell));
  },
};

/** The same with a figure typed longer, in a table's last column. */
export const EditedFigureStays: Story = {
  render: () => (
    <div className="grid gap-4">
      <Elsewhere />
      <Demo {...channels} properties={OPEN_FIGURES} view={{ ...channelView(9), type: "table" }} />
    </div>
  ),
  play: async ({ canvasElement, userEvent }) => {
    const cell = await atItsLast(canvasElement, 8);
    await userEvent.click(within(cell).getByRole("button"));
    const field = await waitFor(() => {
      const { activeElement } = document;
      if (!(activeElement instanceof HTMLInputElement)) throw new Error("No field has the focus");
      return activeElement;
    });
    await userEvent.clear(field);
    await userEvent.type(field, "123456789012{Enter}");
    await waitFor(() => expect(cell).toHaveTextContent("123.456.789.012"));
    await new Promise((done) => setTimeout(done, 400));
    await expect(isDrawn(cell)).toBe(true);
    await expect(within(cell).getByRole("button")).toHaveFocus();
    await leavesAfter(canvasElement, cell);
  },
};

/** Someone else widens another record while a menu stands open: the menu keeps its place. */
export const ChangedElsewhereStays: Story = {
  render: () => (
    <div className="grid gap-4">
      <Elsewhere />
      <Demo
        {...posts}
        items={ONE_THEME}
        view={{ ...POSTS_TABLE, type: "list", shown: ["kanal", "erscheint", "themen"] }}
      />
    </div>
  ),
  play: async ({ canvasElement, userEvent }) => {
    const body = within(document.body);
    const cell = await atItsLast(canvasElement, 2);
    await userEvent.click(within(cell).getByRole("button"));
    const option = await body.findByRole("menuitemcheckbox", { name: "Nachhaltigkeit" });
    const { left } = option.getBoundingClientRect();
    changeElsewhere("beitrag-3", { themen: ["kulissen", "termine"] });
    await waitFor(() => expect(canvasElement).toHaveTextContent("Veranstaltungen"));
    await new Promise((done) => setTimeout(done, 400));
    await expect(isDrawn(cell)).toBe(true);
    await expect(Math.abs(option.getBoundingClientRect().left - left)).toBeLessThan(200);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(within(cell).getByRole("button")).toHaveFocus());
    await leavesAfter(canvasElement, cell);
  },
};

/**
 * A hint over a column's name is nobody's hand in the table, as a test: a figure that gets wider
 * while it stands there takes the last column away at once. The open menu does hold them.
 */
export const HintHoldsNoColumn: Story = {
  render: () => <Demo {...channels} view={{ ...channelView(9), type: "table" }} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const cell = await atItsLast(canvasElement, 8);
    const key = canvas.getByRole("button", { name: "Aufrufe" });
    const hint = () => document.querySelector('[data-slot="tooltip-content"]:not([data-closed])');
    await userEvent.hover(key);
    await waitFor(() => expect(hint()).toHaveTextContent("Gegenüber den 30 Tagen davor"), {
      timeout: 3000,
    });
    changeElsewhere("kanal-1", { aufrufe: 123_456_789_012 });
    await waitFor(() => expect(canvasElement).toHaveTextContent("123.456.789.012"));
    await waitFor(() => expect(isDrawn(cell)).toBe(false));
    await waitFor(() => expect(hint()).toBeVisible());
    await expect(key).not.toHaveAttribute("data-popup-open");
    await userEvent.click(key);
    await expect(key).toHaveAttribute("data-popup-open");
  },
};

/**
 * A column narrowed by the keyboard down to its least, as a test: at every width each number stands
 * at its column's start, and its change is there whole or not at all.
 */
export const NumberOverChange: Story = {
  render: () => <Demo {...channels} view={{ ...channelTable, shown: ["aufrufe", "rate"] }} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    /** How many changes show in a column, once every number in it has been looked at. */
    const changesIn = async (column: number, said: string) => {
      let shown = 0;
      for (const row of rowsOf(canvasElement)) {
        const value = partOf(cellsOf(row)[column]!, '[data-slot="database-view-value"]');
        const place = value.getBoundingClientRect();
        const number = partOf(value, '[data-slot="database-view-number"]');
        const word = partOf(number, ".truncate");
        const at = number.getBoundingClientRect();
        await expect(Math.abs(at.left - place.left), said).toBeLessThan(0.5);
        await expect(Math.abs(at.top - place.top), said).toBeLessThan(0.5);
        // Cut only where the column is narrower than the number alone.
        if (word.scrollWidth > word.clientWidth)
          await expect(place.width - at.width, said).toBeLessThan(0.5);
        const change = value.querySelector('[data-slot="stat-change"]')?.getBoundingClientRect();
        if (!change || change.top >= place.bottom - 0.5) continue;
        shown += 1;
        await expect(change.right, said).toBeLessThanOrEqual(place.right + 0.5);
        await expect(change.left, said).toBeGreaterThanOrEqual(at.right);
      }
      return shown;
    };
    for (const [column, name] of ["Aufrufe", "Interaktionsrate"].entries()) {
      await step(name, async () => {
        const edge = canvas.getByRole("separator", { name: `Breite der Spalte „${name}“` });
        const width = () => Number(edge.getAttribute("aria-valuenow"));
        edge.focus();
        await waitFor(() => expect(width()).toBeGreaterThan(100));
        await expect(await changesIn(column, `${name}, as wide as it asks for`)).toBe(5);
        const least = Number(edge.getAttribute("aria-valuemin"));
        while (width() > least) {
          const before = width();
          await userEvent.keyboard("{ArrowLeft}");
          await waitFor(() => expect(width()).toBeLessThan(before));
          await changesIn(column, `${name} at ${width()}px`);
        }
        await expect(await changesIn(column, `${name} at its least`)).toBeLessThan(5);
      });
    }
  },
};
