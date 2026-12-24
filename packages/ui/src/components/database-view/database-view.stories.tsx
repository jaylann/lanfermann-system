import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import { Card } from "@/components/card/card";
import { DetailPaneLayout, StickyDetailPane } from "@/components/detail-pane/detail-pane";
import { Ground } from "@/components/ground/ground";
import { SegmentedControl } from "@/components/segmented-control/segmented-control";
import { LocaleProvider } from "@/locale/locale";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { type DatabaseViewLook, placeKey } from "./database-view-context";
import { DatabaseViewDetails } from "./database-view-details";
import { type DatabaseTableNarrow, DatabaseViewTable } from "./database-view-list";
import { DatabaseViewSelectionBar } from "./database-view-selection-bar";
import { DatabaseViewSwitch } from "./database-view-switch";
import {
  DatabaseViewFilter,
  DatabaseViewNew,
  DatabaseViewOptions,
  DatabaseViewSearch,
  DatabaseViewSort,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "./database-view-toolbar";
import { sortItems } from "./model";
import { ITEMS, PROPERTIES, VIEWS } from "./story-data";
import type {
  DatabaseChange,
  DatabaseItem,
  DatabaseProperty,
  DatabaseViewAbilities,
  DatabaseViewConfig,
} from "./types";

const meta = {
  title: "Components/DatabaseView",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 860 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type DemoProps = {
  label?: string;
  view?: string;
  views?: DatabaseViewConfig[];
  items?: DatabaseItem[];
  loading?: boolean;
  details?: string | null;
  /** The records chosen at first. */
  selected?: readonly string[];
  look?: Partial<DatabaseViewLook>;
  onChange?: (change: DatabaseChange) => void;
  onOpen?: (id: string) => void;
  /** What a plain click does, as a tap does on every touch screen: a record opens. */
  openOn?: "click";
  boardClassName?: string;
  /** The page's server refuses every change, after a moment. */
  refuse?: boolean;
  properties?: DatabaseProperty[];
  can?: DatabaseViewAbilities;
  /** A menu of the toolbar that stands open, for the stills. */
  menu?: "filter" | "sort" | "options";
  /** The column of a table whose header menu stands open, for the stills. */
  headerMenu?: string;
  /** What a table does in a box narrower than its columns. */
  tableNarrow?: DatabaseTableNarrow;
  /** Whether a table that scrolls sideways keeps its title at the start. */
  tablePinTitle?: boolean;
};

/** The records kept by the page, as an app keeps them: it sets what the view hands it. */
function Demo({
  label = "Aufträge",
  view = "board",
  views = VIEWS,
  items: initial = ITEMS,
  loading,
  details: initialDetails = null,
  selected,
  look,
  onChange,
  onOpen,
  openOn,
  boardClassName,
  refuse = false,
  properties = PROPERTIES,
  can,
  menu,
  headerMenu,
  tableNarrow,
  tablePinTitle,
}: DemoProps) {
  const [items, setItems] = useState(initial);
  const [details, setDetails] = useState<string | null>(initialDetails);
  const content =
    headerMenu === undefined ? (
      <DatabaseViewContent
        boardClassName={boardClassName}
        tableNarrow={tableNarrow}
        tablePinTitle={tablePinTitle}
      />
    ) : (
      <DatabaseViewTable defaultOpenHeader={headerMenu} />
    );
  return (
    <DatabaseView
      aria-label={label}
      properties={properties}
      items={items}
      onItemsChange={(next, change) => {
        onChange?.(change);
        if (refuse) {
          return new Promise((_, reject) => setTimeout(() => reject(new Error("offline")), 150));
        }
        setItems(next);
      }}
      views={views}
      defaultView={view}
      defaultSelected={selected}
      loading={loading}
      look={look}
      can={can}
      onOpen={(id) => {
        setDetails(id);
        onOpen?.(id);
      }}
      openOn={openOn}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewFilter defaultOpen={menu === "filter"} />
        <DatabaseViewSort defaultOpen={menu === "sort"} />
        <DatabaseViewOptions defaultOpen={menu === "options"} />
        <DatabaseViewSearch />
        <DatabaseViewNew />
      </DatabaseViewToolbar>
      {initialDetails !== null ? (
        // Closed by the page: on a phone the layout draws the pane as a sheet, which asks for it.
        <DetailPaneLayout
          open={details !== null}
          onOpenChange={(open) => {
            if (!open) setDetails(null);
          }}
        >
          {content}
          {/* The details bring no spacing of their own: the pane gives them the card's. */}
          <StickyDetailPane label="Auftrag" padded>
            {details !== null && <DatabaseViewDetails id={details} />}
          </StickyDetailPane>
        </DetailPaneLayout>
      ) : (
        content
      )}
      <DatabaseViewSelectionBar />
    </DatabaseView>
  );
}

/** The card or the row of a record, and what the toolbar holds, for the motion strips. */
const card = '[data-board-place="a3"]';
const row = '[data-slot="database-view-row"]';
const toolbar = '[data-slot="database-view-toolbar"]';

/**
 * The jobs of a joinery as a board: a column for each state, from the first enquiry to the
 * finished job. Drag a card to another column or place; a click chooses it, Cmd and Shift add.
 */
export const Board: Story = {
  parameters: {
    visual: {
      // The drag follows the pointer and has no strip: it is looked at in the running story.
      motion: [
        { name: "point", hover: card, frames: 6 },
        // Chosen by its mark: the card's chosen edge, the tick, and the bar rising at the foot.
        { name: "choose", click: `${card} [data-slot="database-view-mark-toggle"]`, frames: 8 },
        { name: "menu", click: `${card} [aria-label="Weitere Aktionen"]`, frames: 8 },
        // „Neu“ writes a card at the head of the first column; Enter makes it, and it joins.
        {
          name: "join",
          click: `${toolbar} [data-slot="button"][data-variant="primary"]`,
          type: "Hobelbank reparieren\n",
          frames: 8,
        },
        { name: "switch", click: `${toolbar} [data-slot="segment"]:nth-of-type(2)`, frames: 8 },
      ],
    },
  },
  render: () => <Demo />,
};

/** The same records as a list, grouped by their state, the properties lined up at the end. */
export const List: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "point", hover: row, frames: 6 },
        { name: "choose", click: `${row} [data-slot="database-view-mark-toggle"]`, frames: 8 },
        {
          name: "fold",
          click: '[data-slot="database-view-group"] button[aria-expanded]',
          frames: 8,
        },
        // „Neu“ at the foot of „Anfrage“: Enter makes the row, and the groups below make room.
        {
          name: "join",
          click: '[data-slot="database-view-add"]',
          type: "Hobelbank reparieren\n",
          frames: 8,
        },
      ],
    },
  },
  render: () => <Demo view="liste" />,
};

/** A list that is not grouped: one run of rows in the records' own order. */
export const Ungrouped: Story = {
  render: () => (
    <Demo
      view="alle"
      views={[
        { id: "alle", label: "Alle", type: "list", shown: ["status", "wer", "termin", "betrag"] },
      ]}
    />
  ),
};

/** Short titles and long ones, one after the other, for „Öffnen“ at the title cell's end. */
const SHORT = "Regal";
const LONG =
  "Esstisch aus Eiche, 2,40 m, mit zwei Auszügen und Bank, geölt, Lieferung und Aufbau in der Wohnung der Familie";
const TITLES: { id: string; title: string; long: boolean }[] = [
  { id: "a5", title: SHORT, long: false },
  { id: "a1", title: LONG, long: true },
  { id: "a4", title: "Haustür", long: false },
  {
    id: "a3",
    title:
      "Treppe ölen und zwei Stufen tauschen, dazu das Geländer im Obergeschoss neu befestigen und die Wangen ausbessern",
    long: true,
  },
];
const TITLED_ITEMS = TITLES.flatMap(({ id, title }) =>
  ITEMS.filter((item) => item.id === id).map((item) => ({ ...item, title })),
);

/**
 * „Öffnen“ under the pointer stands at the end of the title cell, at the same place in every row,
 * however long the title: a long one ends in an ellipsis before it, and has the whole cell again
 * once the pointer has left. Hovered with a real pointer, since only that brings `:hover`.
 */
export const OpenKeyLine: Story = {
  render: () => (
    <Demo
      view="alle"
      views={[
        { id: "alle", label: "Alle", type: "list", shown: ["status", "wer", "termin", "betrag"] },
      ]}
      items={TITLED_ITEMS}
    />
  ),
  play: async ({ canvas, step }) => {
    // Storybook's own `userEvent` sends events, which no stylesheet's `:hover` reads; the
    // pointer of Vitest's browser mode moves Playwright's mouse. Outside a test run (Storybook's
    // own page) there is no such pointer, and nothing to measure.
    if (!("__vitest_browser__" in globalThis)) return;
    const { userEvent: mouse } = await import("vitest/browser");
    const rows = TITLES.map(({ title, long }) => {
      const row = canvas.getByRole("row", { name: title });
      return { row, long, text: partOf(row, '[data-slot="database-view-title"]') };
    });
    const openKey = (row: HTMLElement) => within(row).getByRole("button", { name: "Öffnen" });
    const lefts: number[] = [];
    let longUnder = 0;
    for (const { row, long, text } of rows) {
      await step(`„Öffnen“ under the pointer on „${text.textContent?.slice(0, 20)}…“`, async () => {
        await mouse.hover(row);
        await waitFor(() => expect(openKey(row)).toBeVisible());
        const left = openKey(row).getBoundingClientRect().left;
        lefts.push(left);
        // The title stops before the key, with an ellipsis where it is too long.
        await expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(left);
        if (long) await expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
        if (row === rows[1]?.row) longUnder = text.clientWidth;
      });
    }
    await step("the key stands at the same x in every row", async () => {
      await expect(lefts).toHaveLength(rows.length);
      await expect(Math.max(...lefts) - Math.min(...lefts)).toBeLessThanOrEqual(0.5);
    });
    const [short, long] = rows;
    if (!short || !long) throw new Error("OpenKeyLine needs a short and a long title");
    await step("a long title has the whole cell again once the pointer has left", async () => {
      await mouse.unhover(rows.at(-1)?.row ?? long.row);
      await waitFor(() => expect(long.text.clientWidth).toBeGreaterThan(longUnder));
      await expect(within(long.row).queryByRole("button", { name: "Öffnen" })).toBeNull();
    });
    await step("the keyboard sees the key on its row, and Tab goes past it", async () => {
      short.row.focus();
      await mouse.keyboard("{ArrowDown}");
      await expect(long.row).toHaveFocus();
      await waitFor(() => expect(openKey(long.row)).toBeVisible());
      await mouse.keyboard("{Tab}");
      await expect(within(long.row).getByRole("button", { name: /^Status/ })).toHaveFocus();
      await mouse.keyboard("{Shift>}{Tab}{/Shift}");
      await expect(long.row).toHaveFocus();
    });
  },
};

/** A record opened beside the view: every property, the empty ones too, changed in place. */
export const Details: Story = {
  parameters: {
    visual: {
      // The state of the opened record, changed in the pane: its menu grows out of the value.
      motion: [
        {
          name: "edit",
          click: '[data-slot="database-view-details"] [data-slot="database-view-property"]',
          frames: 8,
        },
      ],
    },
  },
  render: () => <Demo view="liste" details="a3" />,
};

/**
 * The details of a record with a drawing's address: the key changes the address, the one beside
 * it opens it in a new tab.
 */
export const DetailsLink: Story = {
  render: () => <Demo view="liste" details="a1" />,
};

/**
 * The details' spacing, as a test: the pane gives them the card's inner spacing (`padded`), so
 * the title and every property's symbol stand 24px from the card's sides and 20px from its top.
 */
export const DetailsPadded: Story = {
  render: () => <Demo view="liste" details="a3" />,
  play: async ({ canvasElement }) => {
    const pane = partOf(canvasElement, '[data-slot="detail-pane"]');
    const body = partOf(pane, '[data-slot="detail-pane-body"]').getBoundingClientRect();
    const scroller = partOf(pane, '[data-slot="detail-pane-scroll"]').getBoundingClientRect();
    const details = partOf(pane, '[data-slot="database-view-details"]').getBoundingClientRect();
    // The spacing reaches from edge to edge of the card's scrolling box.
    await expect(Math.abs(body.left - scroller.left)).toBeLessThanOrEqual(0.5);
    await expect(Math.abs(body.right - scroller.right)).toBeLessThanOrEqual(0.5);
    await expect(Math.abs(details.left - body.left - 24)).toBeLessThanOrEqual(0.5);
    await expect(Math.abs(body.right - details.right - 24)).toBeLessThanOrEqual(0.5);
    await expect(Math.abs(details.top - body.top - 20)).toBeLessThanOrEqual(0.5);
    await expect(Math.abs(body.bottom - details.bottom - 20)).toBeLessThanOrEqual(0.5);
    for (const symbol of pane.querySelectorAll("dt svg")) {
      await expect(
        Math.abs(symbol.getBoundingClientRect().left - body.left - 24),
      ).toBeLessThanOrEqual(0.5);
    }
  },
};

/**
 * On a phone the details are a sheet from the bottom, not a pane over the list: the list keeps
 * the window's width behind it. The sheet opens on the record's own title; the pane's name
 * („Auftrag“) is its name for assistive tech only.
 */
export const DetailsPhone: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <DetailsOnAPhone />,
};

/**
 * A record opened in the list, inside a page's 16px margin, as an app carries the view on a
 * phone (see `PhoneToolbar`).
 */
function DetailsOnAPhone() {
  return (
    <div className="px-4">
      <Demo view="liste" details="a3" />
    </div>
  );
}

/**
 * The details on a phone, as a test (it runs at a phone's width): they stand in a sheet named
 * as the pane is, with the sheet's spacing at their sides; that name is not drawn, and the
 * record's title starts under the close key; no pane stands beside the list; the sheet's key
 * closes it and Enter on a row opens it again; Escape gives the focus back to the row.
 */
export const DetailsPhoneSheet: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  render: () => <DetailsOnAPhone />,
  play: async ({ canvasElement, userEvent, step }) => {
    const body = within(document.body);
    const layout = partOf(canvasElement, '[data-slot="detail-pane-layout"]');

    await step("the details stand in a sheet named as the pane is", async () => {
      const sheet = await body.findByRole("dialog", { name: "Auftrag" });
      await expect(sheet).toHaveAttribute("data-detail-pane");
      await expect(sheet).toHaveTextContent("Treppe ölen und zwei Stufen tauschen");
      // 24px from the sheet's sides, as from a card's (the sheet's edge may take a pixel).
      const details = partOf(sheet, '[data-slot="database-view-details"]');
      const [inner, outer] = [details.getBoundingClientRect(), sheet.getBoundingClientRect()];
      await expect(Math.abs(inner.left - outer.left - 24)).toBeLessThanOrEqual(1.5);
      await expect(Math.abs(outer.right - inner.right - 24)).toBeLessThanOrEqual(1.5);
    });

    await step("the pane's name is not drawn: the sheet opens on the record's title", async () => {
      const sheet = body.getByRole("dialog", { name: "Auftrag" });
      const outer = sheet.getBoundingClientRect();
      // The name is there for assistive tech, a pixel large.
      const name = partOf(sheet, '[data-slot="drawer-title"]').getBoundingClientRect();
      await expect(Math.max(name.width, name.height)).toBeLessThanOrEqual(1);
      // The close key in the corner, the handle in the middle of the top, as with a title.
      const key = within(sheet).getByRole("button", { name: "Schließen" }).getBoundingClientRect();
      await expect(Math.abs(key.top - outer.top - 12)).toBeLessThanOrEqual(1.5);
      await expect(Math.abs(outer.right - key.right - 12)).toBeLessThanOrEqual(1.5);
      const handle = partOf(sheet, '[data-slot="drawer-grabber"]').getBoundingClientRect();
      await expect(Math.abs(handle.top - outer.top - 12)).toBeLessThanOrEqual(1.5);
      await expect(
        Math.abs(handle.left + handle.width / 2 - (outer.left + outer.width / 2)),
      ).toBeLessThanOrEqual(1);
      // The record's title starts under the key, so a long one does not run under it.
      const title = partOf(sheet, '[data-slot="database-view-details"] h2');
      await expect(title.getBoundingClientRect().top).toBeGreaterThanOrEqual(key.bottom);
    });

    await step("no pane stands beside the list, which keeps the window's width", async () => {
      await expect(layout).toHaveAttribute("data-drawer");
      await expect(layout).not.toHaveAttribute("data-open");
      await expect(canvasElement.querySelector('[data-slot="detail-pane"]')).toBeNull();
      const list = partOf(canvasElement, '[data-slot="database-view-list"]');
      await expect(
        Math.abs(list.getBoundingClientRect().width - layout.getBoundingClientRect().width),
      ).toBeLessThanOrEqual(0.5);
      await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    });

    await step("the sheet's key closes it", async () => {
      const sheet = body.getByRole("dialog", { name: "Auftrag" });
      await userEvent.click(within(sheet).getByRole("button", { name: "Schließen" }));
      await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    });

    // Looked for once the sheet has gone: under it the page is out of reach.
    const record = await within(canvasElement).findByRole("row", { name: "Haustür einpassen" });
    await step("Enter on a row opens its details in the sheet", async () => {
      record.focus();
      await userEvent.keyboard("{Enter}");
      const sheet = await body.findByRole("dialog", { name: "Auftrag" });
      await expect(sheet).toHaveTextContent("Haustür einpassen");
    });

    await step("Escape closes it, and the focus is on the row again", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
      await waitFor(() => expect(record).toHaveFocus());
    });
  },
};

/** Filtered to two states and sorted by the date: both stand as chips under the toolbar. */
export const Filtered: Story = {
  render: () => (
    <Demo
      view="liste"
      views={[
        {
          ...VIEWS[1]!,
          filters: [{ property: "status", values: ["arbeit", "abnahme"] }],
          sort: { property: "termin", direction: "asc" },
        },
      ]}
    />
  ),
};

/** „Sortieren“ open: the records' own order, the title and each property, each with its symbol. */
export const SortOpen: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 560 } } },
  render: () => <Demo view="liste" menu="sort" />,
};

/** „Filter“ open: the properties a record can be filtered by, each with its symbol. */
export const FilterOpen: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 560 } } },
  render: () => <Demo view="liste" menu="filter" />,
};

/** „Ansicht“ open: what the records are grouped by and the properties shown, with their symbols. */
export const OptionsOpen: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 640 } } },
  render: () => <Demo view="liste" menu="options" />,
};

/**
 * Each property stands with its symbol, as a test: in „Sortieren“ (the own order and the title
 * too), in the labels of the details, and an option that has one carries it in its chip.
 */
export const Symbols: Story = {
  render: () => <Demo view="liste" details="a5" />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await step("every row of the sort menu has a symbol", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Sortieren" }));
      const menu = await within(document.body).findByRole("menu");
      const rows = within(menu).getAllByRole("menuitemradio");
      // The own order, the title, each property, and the two directions with their arrows.
      await expect(rows).toHaveLength(PROPERTIES.length + 4);
      for (const row of rows) {
        await expect(row.querySelector('[data-slot="icon"]')).not.toBeNull();
      }
      await userEvent.keyboard("{Escape}");
    });
    await step("every label of the details stands after its symbol", async () => {
      const details = partOf(canvasElement, '[data-slot="database-view-details"]');
      const labels = [...details.querySelectorAll("dt")];
      await expect(labels).toHaveLength(PROPERTIES.length);
      for (const label of labels) {
        await expect(label.firstElementChild?.getAttribute("data-slot")).toBe("icon");
      }
    });
    await step("an option with a symbol draws it in its chip", async () => {
      const chip = within(partOf(canvasElement, '[data-slot="database-view-details"]'))
        .getByText("Möbel")
        .closest('[data-slot="database-view-option"]');
      await expect(chip?.querySelector('[data-slot="database-view-option-icon"]')).not.toBeNull();
    });
  },
};

/** A table's header, a column's key in it, and the views of the stories that are tables. */
const header = '[data-slot="database-view-header"]';
const headerKey = '[data-slot="database-view-header-key"]';
const BY_DUE_FALLING = { property: "termin", direction: "desc" } as const;

/** Every type of property in a column of its own, for `TableEveryType` and `TableWidths`. */
const EVERY_TYPE: DatabaseViewConfig = {
  id: "alle",
  label: "Alle Eigenschaften",
  type: "table",
  shown: PROPERTIES.map((property) => property.id),
};

/**
 * The same records as a table, Notion's: a grid of hairlines, each column named in the header
 * with its symbol, every value starting at the left as its name does. A press on a name sorts by
 * it or hides it.
 */
export const Table: Story = {
  parameters: {
    visual: {
      target: row,
      motion: [
        { name: "point", hover: row, frames: 6 },
        // „Termin“'s menu, the fifth column's.
        { name: "header", click: `${header} > :nth-child(5) ${headerKey}`, frames: 8 },
      ],
    },
  },
  render: () => <Demo view="tabelle" />,
};

/**
 * Every type of property in a column of its own, each named with its type's symbol. Dates,
 * figures, faces and ticks keep their width, texts and options take up to 14rem; what is left
 * stays empty after the last column.
 */
export const TableEveryType: Story = {
  parameters: { visual: { viewport: { width: 1600, height: 860 } } },
  render: () => <Demo view="alle" views={[EVERY_TYPE]} />,
};

/** On a phone: the title and one column, its name over it; the others leave with their names. */
export const TableNarrow: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Demo view="tabelle" />,
};

const phone = { visual: { viewport: { width: 390, height: 844 } } };

/** The grouped table of every column, long enough for the page to scroll under its headers. */
const WIDE_GROUPS: DatabaseViewConfig[] = [
  {
    id: "gruppen",
    label: "Nach Status",
    type: "table",
    groupBy: "status",
    shown: ["art", "wer", "termin", "betrag", "bezahlt"],
  },
];

/**
 * On a phone, scrolling sideways (`narrow="scroll"`): every column stays and the table scrolls
 * inside its box, the edges where more wait fading. The header leaves with the page.
 */
export const TableNarrowScroll: Story = {
  parameters: phone,
  render: () => <Demo view="tabelle" tableNarrow="scroll" />,
};

/** The same with the header kept under the page's bar by script (`narrow="scroll-stuck"`). */
export const TableNarrowScrollStuck: Story = {
  parameters: phone,
  render: () => <Demo view="tabelle" tableNarrow="scroll-stuck" />,
};

/** Scrolling sideways with the title's column kept at the start (`pinTitle`). */
export const TableNarrowScrollPinned: Story = {
  parameters: phone,
  render: () => <Demo view="tabelle" tableNarrow="scroll" tablePinTitle />,
};

/** Grouped and scrolling sideways: each group's heading stays at the start of the box. */
export const TableNarrowScrollGrouped: Story = {
  parameters: phone,
  render: () => <Demo view="gruppen" views={WIDE_GROUPS} tableNarrow="scroll" />,
};

/** The three ways and the title's two on one page: switches above the table. */
function NarrowSwitch({ grouped = false }: { grouped?: boolean }) {
  const [narrow, setNarrow] = useState<DatabaseTableNarrow>("scroll");
  const [title, setTitle] = useState<"fest" | "scrollt">("scrollt");
  const pin = title === "fest";
  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        aria-label="Titelspalte"
        value={title}
        onValueChange={setTitle}
        items={[
          { value: "fest", label: "Titel fest" },
          { value: "scrollt", label: "Titel scrollt" },
        ]}
      />
      <SegmentedControl
        aria-label="Schmale Tabelle"
        value={narrow}
        onValueChange={setNarrow}
        items={[
          { value: "hide", label: "Spalten weg" },
          { value: "scroll", label: "Scrollt" },
          { value: "scroll-stuck", label: "Kopf bleibt" },
        ]}
      />
      {grouped ? (
        <Demo
          key={`${narrow} ${title}`}
          view="gruppen"
          views={WIDE_GROUPS}
          items={LONG_ITEMS}
          tableNarrow={narrow}
          tablePinTitle={pin}
        />
      ) : (
        <Demo
          key={`${narrow} ${title}`}
          view="tabelle"
          tableNarrow={narrow}
          tablePinTitle={pin}
          items={LONG_ITEMS}
        />
      )}
    </div>
  );
}

/** Enough records for the page to scroll well past the table's header. */
const LONG_ITEMS: DatabaseItem[] = [0, 1, 2].flatMap((round) =>
  ITEMS.map((item) => ({ ...item, id: `${item.id}-${round}` })),
);

/**
 * To try on a phone: a narrow table that hides columns (the default), scrolls sideways with its
 * header leaving, or scrolls sideways with its header kept, each with the title pinned or not.
 * Scroll the page and the table in each.
 */
export const TableNarrowSwitch: Story = {
  tags: ["visual-skip"],
  parameters: phone,
  render: () => <NarrowSwitch />,
};

/** The same on a grouped table: each group has its own header. */
export const TableNarrowSwitchGrouped: Story = {
  tags: ["visual-skip"],
  parameters: phone,
  render: () => <NarrowSwitch grouped />,
};

/**
 * As a test: a table that scrolls sideways keeps every column and, asked to, pins its title, one that fits
 * its box does not scroll and keeps the sticky header, and a kept header follows the page.
 */
export const TableNarrowScrolls: Story = {
  parameters: phone,
  // In a box of a phone's width: the test's window is as wide as it likes.
  render: () => (
    <div className="w-[358px]">
      <Demo view="tabelle" tableNarrow="scroll-stuck" tablePinTitle items={LONG_ITEMS} />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const table = canvasElement.querySelector<HTMLElement>('[data-slot="database-view-table"]')!;
    const header = table.querySelector<HTMLElement>('[data-slot="database-view-header"]')!;
    const row = table.querySelector<HTMLElement>('[data-slot="database-view-row"]')!;
    const title = row.querySelector<HTMLElement>('[role="gridcell"]')!;

    await step("every column stays and the box scrolls", async () => {
      await waitFor(() => expect(table).toHaveAttribute("data-overflow", "end"));
      await expect(getComputedStyle(table).overflowX).toBe("auto");
      const cells = [...row.querySelectorAll<HTMLElement>('[data-slot="database-view-cell"]')];
      await expect(cells).toHaveLength(6);
      for (const cell of cells) await expect(getComputedStyle(cell).display).not.toBe("none");
      // The page itself never scrolls sideways.
      await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    });

    await step("the title stays at the start while the columns pass under it", async () => {
      const before = title.getBoundingClientRect().left;
      table.scrollLeft = 200;
      await waitFor(() => expect(table.dataset.overflow).toContain("start"));
      await expect(title.getBoundingClientRect().left).toBeCloseTo(before, 0);
      table.scrollLeft = 0;
    });

    await step("the header follows the page", async () => {
      const scroller = document.scrollingElement!;
      scroller.scrollTop = 400;
      await waitFor(() => expect(header.getBoundingClientRect().top).toBeCloseTo(0, 0));
      scroller.scrollTop = 0;
      await waitFor(() => expect(header.style.getPropertyValue("--database-view-head-y")).toBe(""));
    });
  },
};

/** Grouped by the state: each group a small table under its heading, with a header of its own. */
export const TableGrouped: Story = {
  render: () => (
    <Demo
      view="gruppen"
      views={[
        {
          id: "gruppen",
          label: "Nach Status",
          type: "table",
          groupBy: "status",
          shown: ["art", "wer", "termin", "betrag"],
        },
      ]}
    />
  ),
};

/** A column's menu open, on a table sorted by that column: the arrow after its name. */
export const TableHeaderOpen: Story = {
  parameters: {
    visual: {
      viewport: { width: 1290, height: 560 },
      // „Aufsteigend sortieren“: the arrow after „Termin“ turns over.
      motion: [
        {
          name: "flip",
          click: '[data-slot="menu-content"] [data-slot="menu-radio-item"][data-unchecked]',
          frames: 8,
        },
      ],
    },
  },
  render: () => (
    <Demo
      view="tabelle"
      views={VIEWS.map((entry) =>
        entry.type === "table" ? { ...entry, sort: BY_DUE_FALLING } : entry,
      )}
      headerMenu="termin"
    />
  ),
};

/** Walks the open menu to an entry with the arrows, and chooses it with Enter. */
async function enterByKeys(keyboard: (text: string) => Promise<void>, entry: HTMLElement) {
  // A menu takes the focus a moment after it is there. An arrow pressed before that is lost, or
  // moves in the menu it was opened from.
  const menu = entry.closest<HTMLElement>('[role="menu"]')!;
  await waitFor(() => expect(menu).toContainElement(document.activeElement as HTMLElement));
  for (let tries = 0; tries < 4 && document.activeElement !== entry; tries += 1) {
    await keyboard("{ArrowDown}");
  }
  await expect(entry).toHaveFocus();
  await keyboard("{Enter}");
}

/** Chooses an entry of the open menu by its name, with the keys, and waits until it has closed. */
async function chooseByKeys(keyboard: (text: string) => Promise<void>, name: string) {
  const menu = await within(document.body).findByRole("menu");
  const entry = [
    ...within(menu).queryAllByRole("menuitem", { name }),
    ...within(menu).queryAllByRole("menuitemradio", { name }),
  ][0];
  if (!entry) throw new Error(`No entry „${name}“ in the menu`);
  await enterByKeys(keyboard, entry);
  await noMenuOpen();
}

/**
 * A table's header with the keyboard, as a test: a column's key opens its menu, sorting by it
 * orders the rows and marks the column, hiding it takes its name and its cells away, and the
 * title's column can be sorted but not hidden.
 */
export const TableHeaderKeys: Story = {
  render: () => <Demo view="tabelle" />,
  play: async ({ canvasElement, userEvent, step }) => {
    const head = partOf(canvasElement, header);
    const keyOf = (name: string) => within(head).getByRole("button", { name });
    const titles = () =>
      [...canvasElement.querySelectorAll<HTMLElement>(row)].map(
        (each) => titleOf(each).textContent,
      );

    await step("the header names the title's column and each shown property's", async () => {
      const names = within(head)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent);
      await expect(names).toEqual([
        "Titel",
        "Status",
        "Art",
        "Zuständig",
        "Termin",
        "Betrag",
        "Bezahlt",
        "Aktionen",
      ]);
    });

    await step("„Termin“, „Absteigend sortieren“: the rows by their date, falling", async () => {
      keyOf("Termin").focus();
      await userEvent.keyboard("{Enter}");
      await chooseByKeys(userEvent.keyboard, "Absteigend sortieren");
      const falling = sortItems(ITEMS, PROPERTIES, BY_DUE_FALLING).map((item) => item.title);
      await waitFor(() => expect(titles()).toEqual(falling));
      const column = within(head).getByRole("columnheader", { name: "Termin" });
      await expect(column).toHaveAttribute("aria-sort", "descending");
      await expect(head.querySelectorAll("[aria-sort]")).toHaveLength(1);
    });

    await step("„Art“, „Eigenschaft ausblenden“: its name and its cells are gone", async () => {
      const before = canvasElement.querySelectorAll('[data-slot="database-view-cell"]').length;
      keyOf("Art").focus();
      await userEvent.keyboard("{Enter}");
      await chooseByKeys(userEvent.keyboard, "Eigenschaft ausblenden");
      await waitFor(() =>
        expect(within(head).queryByRole("columnheader", { name: "Art" })).toBeNull(),
      );
      const after = canvasElement.querySelectorAll('[data-slot="database-view-cell"]').length;
      await expect(after).toBe(before - titles().length);
      // The focus stays in the header, on the key that took the hidden one's place.
      await waitFor(() => expect(keyOf("Zuständig")).toHaveFocus());
    });

    await step("the title's column sorts, but cannot be hidden", async () => {
      keyOf("Titel").focus();
      await userEvent.keyboard("{Enter}");
      const menu = await within(document.body).findByRole("menu");
      await expect(within(menu).getAllByRole("menuitemradio")).toHaveLength(2);
      await expect(
        within(menu).queryByRole("menuitem", { name: "Eigenschaft ausblenden" }),
      ).toBeNull();
      await escapeTo(keyOf("Titel"), userEvent);
    });
  },
};

/**
 * „Darstellung“ in „Ansicht“, as a test: it names the layout the view has, lays the view out as
 * a table, and as a board grouped by the first property that can make its columns.
 */
export const Layouts: Story = {
  render: () => (
    <Demo
      view="alle"
      views={[{ id: "alle", label: "Alle", type: "list", shown: ["status", "wer", "termin"] }]}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    // With the keys: the pointer's way into a submenu waits on its hover intent.
    const choose = async (layout: string) => {
      canvas.getByRole("button", { name: "Ansicht" }).focus();
      await userEvent.keyboard("{Enter}");
      const menu = await within(document.body).findByRole("menu");
      const trigger = within(menu).getByRole("menuitem", { name: /^Darstellung/ });
      await waitFor(() => expect(trigger).toHaveFocus());
      await userEvent.keyboard("{ArrowRight}");
      const entry = await within(document.body).findByRole("menuitemradio", { name: layout });
      await enterByKeys(userEvent.keyboard, entry);
      // A choice in the toolbar's menus leaves them open: Escape closes the submenu, then „Ansicht“.
      await userEvent.keyboard("{Escape}");
      await userEvent.keyboard("{Escape}");
      await noMenuOpen();
    };

    await step("it names the layout the view has", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Ansicht" }));
      const menu = await within(document.body).findByRole("menu");
      await expect(within(menu).getByRole("menuitem", { name: /^Darstellung/ })).toHaveTextContent(
        "Liste",
      );
      await userEvent.keyboard("{Escape}");
      await noMenuOpen();
    });

    await step("„Tabelle“: the rows under a header", async () => {
      await choose("Tabelle");
      const head = await waitFor(() => partOf(canvasElement, header));
      await expect(within(head).getAllByRole("columnheader")[0]).toHaveTextContent("Titel");
    });

    await step("„Board“: columns by the first property that can make them", async () => {
      await choose("Board");
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-board-column="anfrage"]')).not.toBeNull(),
      );
      await expect(canvasElement.querySelector(header)).toBeNull();
    });
  },
};

/**
 * A table of every type of property in boxes from a phone's width to a wide window, as a test:
 * columns leave before the table grows wider than its box, so nothing scrolls sideways.
 */
export const TableWidths: Story = {
  render: () => (
    <div data-testid="box">
      <Demo view="alle" views={[EVERY_TYPE]} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const box = canvas.getByTestId("box");
    for (const rem of [20, 30, 40, 44, 50, 56, 60, 66, 72, 78]) {
      box.style.width = `${rem}rem`;
      const table = partOf(canvasElement, '[data-slot="database-view-table"]');
      await waitFor(() =>
        expect(table.scrollWidth, `at ${rem}rem`).toBeLessThanOrEqual(box.clientWidth + 0.5),
      );
    }
  },
};

/** A column's edge in a table's header, and the property of the table its width is written to. */
const columnEdge = '[data-slot="database-view-column-resize"]';
const columnWidthOf = (index: number) => `--database-view-column-width-${index}`;

/** The table with widths someone has set: a wide title, a narrow „Art“, room for the date. */
const RESIZED: DatabaseViewConfig = {
  id: "tabelle",
  label: "Tabelle",
  type: "table",
  shown: ["status", "art", "wer", "termin", "betrag", "bezahlt"],
  widths: { title: 416, art: 112, termin: 176 },
};

/**
 * Columns set to widths of their own, kept with the view: the title has room for its longest
 * name, „Art“ is cut to make it, „Termin“ is wider than its dates. Each column's edge in the
 * header is pulled to change it; under the pointer, with the focus and while held it shows in
 * the accent. A double click fits a column to its widest value.
 */
export const TableResized: Story = {
  parameters: {
    visual: {
      // The edge after „Art“, the third column's.
      target: `${header} > :nth-child(3) ${columnEdge}`,
      motion: [{ name: "edge", hover: `${header} > :nth-child(3) ${columnEdge}`, frames: 6 }],
    },
  },
  render: () => <Demo view="tabelle" views={[RESIZED]} />,
};

/**
 * A column's edge with the keyboard, as a test: it says the column's width, Left and Right move
 * it by 16px and with Shift by 64px, never under the column's least, Home takes the column to
 * its least, Enter fits it to its widest value, and Enter on a fitted column gives it back to
 * its automatic width.
 */
export const TableResizeKeys: Story = {
  // Three properties, so the table has room to spare and every column is as wide as it is set.
  render: () => (
    <Demo
      view="tabelle"
      views={[
        { id: "tabelle", label: "Tabelle", type: "table", shown: ["status", "art", "termin"] },
      ]}
    />
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const table = partOf(canvasElement, '[data-slot="database-view-table"]');
    const head = partOf(canvasElement, header);
    const edge = (name: string) =>
      within(head).getByRole("separator", { name: `Breite der Spalte „${name}“` });
    const drawn = (name: string) =>
      within(head).getByRole("columnheader", { name }).getBoundingClientRect().width;
    const said = (name: string) => Number(edge(name).getAttribute("aria-valuenow"));
    /** The column is said and drawn at a width. */
    const stands = (name: string, px: number) =>
      waitFor(async () => {
        await expect(said(name)).toBe(px);
        await expect(edge(name)).toHaveAttribute("aria-valuetext", `${px} Pixel`);
        await expect(Math.abs(drawn(name) - px)).toBeLessThanOrEqual(1);
      });

    await step("every column has an edge, which says its width is automatic", async () => {
      await expect(within(head).getAllByRole("separator")).toHaveLength(4);
      await expect(edge("Art")).toHaveAttribute("aria-orientation", "vertical");
      await expect(edge("Art")).toHaveAttribute("aria-valuetext", "Automatisch");
      await expect(edge("Art")).toHaveAttribute("aria-valuemin", "96");
      await expect(edge("Titel")).toHaveAttribute("aria-valuemin", "160");
    });

    // „Art“ is the third column: the title's is 0.
    const automatic = Math.round(drawn("Art"));
    await step("with the focus it says the width the column has", async () => {
      edge("Art").focus();
      await waitFor(() => expect(said("Art")).toBe(automatic));
      // Wide enough for the steps below to stay above the least.
      await expect(automatic).toBeGreaterThanOrEqual(128);
    });

    await step("Left takes 16px, and the width is kept with the view", async () => {
      await userEvent.keyboard("{ArrowLeft}");
      await stands("Art", automatic - 16);
      await expect(table.style.getPropertyValue(columnWidthOf(2))).toBe(`${automatic - 16}px`);
      await expect(edge("Art")).toHaveFocus();
    });

    await step("Shift and Left take 64px, but never under the least", async () => {
      await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
      await stands("Art", Math.max(96, automatic - 80));
      await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
      await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
      await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
      await stands("Art", 96);
    });

    await step("Right gives 16px back; Home goes to the least", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await stands("Art", 112);
      await userEvent.keyboard("{Home}");
      await stands("Art", 96);
    });

    await step("Enter fits the column to its widest value", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(said("Art")).toBeGreaterThan(96));
      const fitted = said("Art");
      await stands("Art", fitted);
      // No value of the column is cut at that width.
      for (const value of canvasElement.querySelectorAll<HTMLElement>(
        `${row} > [data-slot="database-view-row-body"] > :nth-child(3) .truncate`,
      )) {
        await expect(value.scrollWidth).toBeLessThanOrEqual(value.clientWidth + 1);
      }
    });

    await step("Enter on a fitted column gives it back to its automatic width", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(edge("Art")).toHaveAttribute("aria-valuetext", "Automatisch"));
      await expect(table.style.getPropertyValue(columnWidthOf(2))).toBe("");
      await waitFor(() => expect(Math.abs(drawn("Art") - automatic)).toBeLessThanOrEqual(1));
    });

    await step("the title's column has a least of its own", async () => {
      edge("Titel").focus();
      await userEvent.keyboard("{Home}");
      await stands("Titel", 160);
    });
  },
};

/**
 * A table whose every column has a width set, in boxes from a phone's width to a wide window, as
 * a test: a set width is the most a column takes, so the columns narrow and leave before the
 * table grows wider than its box, and a column that has left takes no room.
 */
export const TableResizedWidths: Story = {
  render: () => (
    <div data-testid="box">
      <Demo
        view="alle"
        views={[
          {
            ...EVERY_TYPE,
            widths: {
              title: 480,
              ...Object.fromEntries(PROPERTIES.map((property) => [property.id, 240])),
            },
          },
        ]}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const box = canvas.getByTestId("box");
    for (const rem of [20, 30, 40, 44, 50, 56, 60, 66, 72, 78, 180]) {
      box.style.width = `${rem}rem`;
      const table = partOf(canvasElement, '[data-slot="database-view-table"]');
      await waitFor(() =>
        expect(table.scrollWidth, `at ${rem}rem`).toBeLessThanOrEqual(box.clientWidth + 0.5),
      );
      // What is shown ends inside the table: no column stands past its end.
      const shown = [...canvasElement.querySelectorAll<HTMLElement>(`${header} > *`)].filter(
        (cell) => cell.offsetParent !== null,
      );
      const end = Math.max(...shown.map((cell) => cell.getBoundingClientRect().right));
      await expect(end, `at ${rem}rem`).toBeLessThanOrEqual(
        table.getBoundingClientRect().right + 0.5,
      );
    }
    // With room for all of them, every column is as wide as it is set.
    const head = partOf(canvasElement, header);
    await expect(
      Math.abs(
        within(head).getByRole("columnheader", { name: "Titel" }).getBoundingClientRect().width -
          480,
      ),
    ).toBeLessThanOrEqual(1);
    await expect(
      Math.abs(
        within(head).getByRole("columnheader", { name: "Kunde" }).getBoundingClientRect().width -
          240,
      ),
    ).toBeLessThanOrEqual(1);
  },
};

/**
 * A table in a box of its own height, as a test: scrolled, its header stays at the box's top
 * while the rows pass under it.
 */
export const TableSticky: Story = {
  render: () => (
    <div data-testid="scroller" className="h-96 overflow-auto">
      <Demo view="tabelle" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const scroller = canvas.getByTestId("scroller");
    const head = partOf(canvasElement, header);
    scroller.scrollTop = 240;
    await waitFor(() =>
      expect(
        Math.abs(head.getBoundingClientRect().top - scroller.getBoundingClientRect().top),
      ).toBeLessThan(1),
    );
    const first = partOf(canvasElement, row);
    await expect(first.getBoundingClientRect().top).toBeLessThan(head.getBoundingClientRect().top);
  },
};

/**
 * A table in a dark region of a light page (`<Ground mode="dark">`): the header takes the dark
 * ground, as the rows do, with no light band across the top.
 */
export const TableInADarkScope: Story = {
  render: () => (
    <Ground ground="paper" mode="dark" className="rounded-xl bg-ground p-6 text-fg">
      <Demo view="tabelle" />
    </Ground>
  ),
};

/** No records yet: what will stand here, and the first step. */
export const Empty: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 560 } } },
  render: () => <Demo view="liste" items={[]} />,
};

/** The records on their way: the board's shapes breathe. */
export const Loading: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 560 } } },
  render: () => <Demo loading />,
};

/** On a phone: one column at a time, snapping; a long press lifts a card. */
export const Narrow: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Demo />,
};

/** A board with a height of its own: it scrolls inside, and the columns' heads stay in sight. */
export const Tall: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 640 } } },
  render: () => <Demo boardClassName="h-[30rem]" />,
};

type HeldArgs = Pick<DemoProps, "selected" | "look">;

/** A finger or a hand on a card, as the stills show it: lifted over the second column. */
export const Held: StoryObj<HeldArgs> = {
  render: function Render({ selected, look }) {
    const box = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
      const root = box.current;
      if (!root) return;
      const card = root.querySelector<HTMLElement>('[data-board-place="a3"]');
      const column = root.querySelector<HTMLElement>(
        '[data-board-column="angebot"] [data-board-list]',
      );
      if (!card || !column) return;
      const from = card.getBoundingClientRect();
      const to = column.getBoundingClientRect();
      const start = { clientX: from.left + 40, clientY: from.top + 20 };
      const options = {
        pointerId: 7,
        pointerType: "mouse",
        button: 0,
        buttons: 1,
        isPrimary: true,
        bubbles: true,
      };
      card.dispatchEvent(new PointerEvent("pointerdown", { ...options, ...start }));
      for (let step = 1; step <= 6; step += 1) {
        window.dispatchEvent(
          new PointerEvent("pointermove", {
            ...options,
            clientX: start.clientX + ((to.left + 60 - start.clientX) * step) / 6,
            clientY: start.clientY + ((to.top + 90 - start.clientY) * step) / 6,
          }),
        );
      }
    }, []);
    return (
      <div ref={box}>
        <Demo selected={selected} look={look} />
      </div>
    );
  },
};

/**
 * The same with the card chosen: the copy the hand carries wears the chosen edge as the card
 * does, so nothing changes where it hands over to the card.
 */
export const HeldChosen: StoryObj<HeldArgs> = {
  ...Held,
  args: { selected: ["a3"] },
};

/** A chosen card carried on a board of flat cards: the copy keeps the 2px ring inside it. */
export const HeldChosenFlat: StoryObj<HeldArgs> = {
  ...Held,
  args: { selected: ["a3"], look: { cards: "flat" } },
};

const pointer = { pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, isPrimary: true };

const changes = fn();
const opened = fn();

/**
 * The keyboard's way through the board: one stop for Tab, the arrows across the cards and the
 * columns, Shift for a run, F2 to rename, Enter to open, Alt and the arrows to move a card.
 */
export const Keyboard: Story = {
  render: () => <Demo onChange={changes} onOpen={opened} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    changes.mockClear();
    opened.mockClear();
    const card = (id: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-board-place="${id}"]`)!;
    await step("the board is one stop for Tab, on its first card", async () => {
      const first = canvasElement.querySelector<HTMLElement>("[data-board-place]")!;
      first.focus();
      await expect(first).toHaveFocus();
      await expect(canvas.getByRole("grid", { name: "Aufträge" })).toHaveAttribute(
        "aria-multiselectable",
        "true",
      );
    });
    await step("the arrows go down a column and across to the next", async () => {
      card("a3").focus();
      await userEvent.keyboard("{ArrowDown}");
      await expect(card("a8")).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-board-column="angebot"] :focus')).not.toBeNull(),
      );
    });
    await step("Enter opens the card", async () => {
      card("a2").focus();
      await userEvent.keyboard("{Enter}");
      await expect(opened).toHaveBeenCalledWith("a2");
    });
    await step("Alt and the right arrow move the card into the next column", async () => {
      card("a2").focus();
      await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}");
      await waitFor(() => expect(changes).toHaveBeenCalled());
      const change = changes.mock.calls.at(-1)?.[0] as DatabaseChange;
      await expect(change.type).toBe("move");
      if (change.type === "move") {
        await expect(change.ids).toEqual(["a2"]);
        await expect(change.group?.value).toBe("arbeit");
        await expect(change.via).toBe("keyboard");
      }
      await waitFor(() =>
        expect(
          canvasElement.querySelector('[data-board-column="arbeit"] [data-board-place="a2"]'),
        ).not.toBeNull(),
      );
      await waitFor(() => expect(card("a2")).toHaveFocus());
      await waitFor(() =>
        expect(
          canvasElement.querySelector('[data-slot="database-view-announcer"]'),
        ).toHaveTextContent("In Arbeit"),
      );
    });
    await step("F2 renames in place", async () => {
      card("a2").focus();
      await userEvent.keyboard("{F2}");
      const field = await within(card("a2")).findByRole("textbox");
      // A title that wraps is typed into as the browser inserts text (`userEvent` cannot).
      document.execCommand("insertText", false, "Tresen für das Café");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(field).not.toBeInTheDocument());
      await expect(card("a2")).toHaveTextContent("Tresen für das Café");
    });
  },
};

/** A card dragged by the mouse into another column, between two cards there. */
export const Dragged: Story = {
  render: () => <Demo onChange={changes} />,
  play: async ({ canvasElement, step }) => {
    changes.mockClear();
    const card = () => canvasElement.querySelector<HTMLElement>('[data-board-place="a3"]')!;
    const from = card().getBoundingClientRect();
    const start = { ...pointer, clientX: from.left + 30, clientY: from.top + 16 };
    await step("a press that does not travel is a click, and lifts nothing", async () => {
      await fireEvent.pointerDown(card(), start);
      await fireEvent.pointerMove(card(), { ...start, clientX: start.clientX + 2 });
      await expect(canvasElement.querySelector("[data-carried]")).toBeNull();
      await fireEvent.pointerUp(card(), start);
    });
    await step("past a few pixels the card lifts into a copy over the page", async () => {
      await fireEvent.pointerDown(card(), start);
      await fireEvent.pointerMove(card(), { ...start, clientX: start.clientX + 12 });
      await waitFor(() =>
        expect(document.querySelector('[data-slot="database-view-carry"]')).not.toBeNull(),
      );
      await expect(card()).toHaveAttribute("data-carried");
    });
    await step("over the next column the cards there make room", async () => {
      const target = canvasElement
        .querySelector<HTMLElement>('[data-board-place="a7"]')!
        .getBoundingClientRect();
      for (let move = 1; move <= 6; move += 1) {
        await fireEvent.pointerMove(card(), {
          ...pointer,
          clientX: start.clientX + ((target.left + 30 - start.clientX) * move) / 6,
          clientY: start.clientY + ((target.top + 8 - start.clientY) * move) / 6,
        });
      }
      const below = canvasElement.querySelector<HTMLElement>('[data-board-place="a7"]')!;
      await waitFor(() =>
        expect(Number(below.style.getPropertyValue("--room"))).toBeGreaterThan(0),
      );
    });
    await step("let go, the card is put there as one change", async () => {
      const target = canvasElement
        .querySelector<HTMLElement>('[data-board-place="a7"]')!
        .getBoundingClientRect();
      await fireEvent.pointerUp(card(), {
        ...pointer,
        clientX: target.left + 30,
        clientY: target.top + 8,
        buttons: 0,
      });
      await waitFor(() => expect(changes).toHaveBeenCalledTimes(1));
      const change = changes.mock.calls[0]?.[0] as DatabaseChange;
      await expect(change.type).toBe("move");
      if (change.type === "move") {
        await expect(change.ids).toEqual(["a3"]);
        await expect(change.group?.value).toBe("angebot");
        await expect(change.place.before).toBe("a7");
        await expect(change.via).toBe("pointer");
      }
      await waitFor(
        () => expect(document.querySelector('[data-slot="database-view-carry"]')).toBeNull(),
        {
          timeout: 2500,
        },
      );
      await expect(
        canvasElement.querySelector('[data-board-column="angebot"] [data-board-place="a3"]'),
      ).not.toBeNull();
    });
  },
};

/** Escape while a card is carried sends it home and changes nothing. */
export const Cancelled: Story = {
  render: () => <Demo onChange={changes} />,
  play: async ({ canvasElement, userEvent }) => {
    changes.mockClear();
    const card = canvasElement.querySelector<HTMLElement>('[data-board-place="a1"]')!;
    const from = card.getBoundingClientRect();
    const start = { ...pointer, clientX: from.left + 30, clientY: from.top + 16 };
    await fireEvent.pointerDown(card, start);
    await fireEvent.pointerMove(card, { ...start, clientX: start.clientX + 200 });
    await waitFor(() => expect(card).toHaveAttribute("data-carried"));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(card).not.toHaveAttribute("data-carried"), { timeout: 2500 });
    await fireEvent.pointerUp(card, { ...start, buttons: 0 });
    await expect(changes).not.toHaveBeenCalled();
  },
};

const carryLayer = '[data-slot="database-view-carry"]';

/** One animation frame around a landing: the carried copy, and the places watched. */
type LandingFrame = {
  time: number;
  /** Where the copy stands (its `--carry-x/y`) while it is over the page, else `null`. */
  copy: { x: number; y: number; landing: boolean } | null;
  /** Each watched place as painted: its opacity, its corner, and whether it is on its way out. */
  places: Record<string, { opacity: number; x: number; y: number; leaving: boolean }>;
};

/**
 * Samples, on every animation frame until it is stopped, the copy and the computed opacity and
 * corner of the places `keys`: what a card does around its landing, frame by frame. Each frame is
 * read once its animation frame callbacks have run (in a task after them), so what is read is
 * what the frame painted, whichever callback ran first.
 */
function watchLanding(root: HTMLElement, keys: readonly string[]) {
  const frames: LandingFrame[] = [];
  let watching = true;
  const sample = () => {
    if (!watching) return;
    const layer = document.querySelector<HTMLElement>(carryLayer);
    const places: LandingFrame["places"] = {};
    for (const key of keys) {
      const place = root.querySelector(`[data-board-place="${CSS.escape(key)}"]`);
      const box = place?.getBoundingClientRect();
      places[key] = {
        opacity: place ? Number(getComputedStyle(place).opacity) : Number.NaN,
        x: box?.left ?? Number.NaN,
        y: box?.top ?? Number.NaN,
        leaving: place?.hasAttribute("data-leaving") ?? false,
      };
    }
    frames.push({
      time: performance.now(),
      copy: layer && {
        x: Number(layer.style.getPropertyValue("--carry-x")),
        y: Number(layer.style.getPropertyValue("--carry-y")),
        landing: layer.hasAttribute("data-landing"),
      },
      places,
    });
    requestAnimationFrame(next);
  };
  const next = () => setTimeout(sample, 0);
  requestAnimationFrame(next);
  return {
    /** Waits for the copy to go, and 800 ms more (a fade on `settle` takes about 480 ms). */
    async landed(): Promise<LandingFrame[]> {
      await waitFor(() => expect(document.querySelector(carryLayer)).toBeNull(), {
        timeout: 2500,
      });
      await new Promise((resolve) => setTimeout(resolve, 800));
      watching = false;
      return frames;
    },
  };
}

/**
 * What a landing must look like: the copy flew onto the place of the grabbed card (`key`), and
 * from the frame it is gone, every watched place stands at full opacity on every frame, with no
 * fade in from nothing: the copy and the card never both missing. `fromRelease` lists the places
 * that stand at full opacity from the release on wherever they are there and not on their way
 * out (a stack's cards under the grabbed one).
 */
async function expectLanded(
  frames: LandingFrame[],
  key: string,
  fromRelease: readonly string[] = [],
) {
  const carried = frames.findIndex((frame) => frame.copy !== null);
  const gone = frames.findIndex((frame, index) => index > carried && frame.copy === null);
  await expect(carried).toBeGreaterThanOrEqual(0);
  await expect(gone).toBeGreaterThan(carried);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // The copy flew (under reduced motion it goes at once), and onto the grabbed card's place.
    const last = frames[gone - 1];
    await expect(frames.slice(carried, gone).some((frame) => frame.copy?.landing)).toBe(true);
    await expect(Math.abs((last?.copy?.x ?? 0) - (last?.places[key]?.x ?? 0))).toBeLessThan(2);
    await expect(Math.abs((last?.copy?.y ?? 0) - (last?.places[key]?.y ?? 0))).toBeLessThan(2);
  }
  const after = frames.slice(gone);
  await expect((after.at(-1)?.time ?? 0) - (after[0]?.time ?? 0)).toBeGreaterThan(700);
  const keys = Object.keys(frames[0]?.places ?? {});
  const dips = after.flatMap((frame, index) =>
    keys
      .filter((each) => frame.places[each]?.opacity !== 1)
      .map((each) => `${each} at ${frame.places[each]?.opacity} in frame ${index} after the copy`),
  );
  const released = frames.findIndex(
    (frame, index) => index > carried && (frame.copy === null || frame.copy.landing),
  );
  const holes = frames.slice(released).flatMap((frame, index) =>
    fromRelease
      .filter((each) => {
        const place = frame.places[each];
        return place && !place.leaving && !Number.isNaN(place.opacity) && place.opacity !== 1;
      })
      .map(
        (each) => `${each} at ${frame.places[each]?.opacity} in frame ${index} after the release`,
      ),
  );
  await expect(holes).toEqual([]);
  await expect(dips).toEqual([]);
}

/**
 * A carried card hands over to its place without a blink, wherever it lands: let go in another
 * column, let go where it stood, carried as a stack. The copy flies onto the grabbed card, and
 * the card stands there at full opacity from the frame the copy is gone; the cards under it in
 * a stack stand in their places from the release.
 */
export const Landed: Story = {
  render: () => <Demo onChange={changes} />,
  play: async ({ canvasElement, userEvent, step }) => {
    changes.mockClear();
    await step("let go in another column, it stands there at once", async () => {
      const watch = watchLanding(canvasElement, ["a3"]);
      await dragCard(canvasElement, "a3", "a7");
      await expectLanded(await watch.landed(), "a3");
      await expect(changes).toHaveBeenCalledTimes(1);
    });
    await step("let go where it stood, it goes home and stands there at once", async () => {
      const card = partOf(canvasElement, '[data-board-place="a1"]');
      const from = card.getBoundingClientRect();
      const start = { ...pointer, clientX: from.left + 30, clientY: from.top + 16 };
      const watch = watchLanding(canvasElement, ["a1"]);
      await fireEvent.pointerDown(card, start);
      await fireEvent.pointerMove(card, { ...start, clientX: start.clientX + 60 });
      await waitFor(() => expect(card).toHaveAttribute("data-carried"));
      await fireEvent.pointerMove(card, { ...start, clientX: start.clientX + 2 });
      await fireEvent.pointerUp(card, { ...start, clientX: start.clientX + 2, buttons: 0 });
      await expectLanded(await watch.landed(), "a1");
      await expect(changes).toHaveBeenCalledTimes(1);
    });
    await step("a stack lands on the grabbed card, the one under it stands there", async () => {
      const under = partOf(canvasElement, '[data-board-place="a8"]');
      await userEvent.click(partOf(canvasElement, '[data-board-place="a11"]'));
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(under);
      await userEvent.keyboard("{/Meta}");
      await waitFor(() => expect(under).toHaveAttribute("data-selected"));
      const watch = watchLanding(canvasElement, ["a11", "a8"]);
      await dragCard(canvasElement, "a11", "a13");
      await waitFor(() => expect(changes).toHaveBeenCalledTimes(2));
      const change = changes.mock.calls[1]?.[0] as DatabaseChange;
      await expect(change.type === "move" && change.ids).toEqual(["a8", "a11"]);
      await expectLanded(await watch.landed(), "a11", ["a8"]);
    });
  },
};

/** The jobs by who does them: a record stands in a column for each of its people. */
const BY_PERSON: DatabaseViewConfig[] = [
  { id: "leute", label: "Nach Person", type: "board", groupBy: "wer", shown: ["kunde", "termin"] },
];

/** The key of the place of record `id` in the column of `person`, on a board by person. */
const personPlace = (person: string, id: string) => placeKey(person, id, true);

/**
 * On a board by person a card carried to another person's column is a new place there. Carried
 * as a stack, it lands as anywhere: the copy onto the grabbed card, which stands there at once
 * when the copy goes, and the card under it in its new place from the release.
 */
export const LandedByPerson: Story = {
  render: () => <Demo views={BY_PERSON} view="leute" onChange={changes} />,
  play: async ({ canvasElement, userEvent }) => {
    changes.mockClear();
    const place = (person: string, id: string) =>
      partOf(canvasElement, `[data-board-place="${CSS.escape(personPlace(person, id))}"]`);
    await userEvent.click(place("lena", "a7"));
    await userEvent.keyboard("{Meta>}");
    await userEvent.click(place("lena", "a2"));
    await userEvent.keyboard("{/Meta}");
    await waitFor(() => expect(place("lena", "a2")).toHaveAttribute("data-selected"));
    const grabbed = personPlace("jonas", "a7");
    const under = personPlace("jonas", "a2");
    const watch = watchLanding(canvasElement, [grabbed, under]);
    await dragCard(canvasElement, personPlace("lena", "a7"), personPlace("jonas", "a12"));
    await waitFor(() => expect(changes).toHaveBeenCalledTimes(1));
    const change = changes.mock.calls[0]?.[0] as DatabaseChange;
    await expect(change.type === "move" && change.ids).toEqual(["a2", "a7"]);
    await expect(change.type === "move" && change.group?.value).toBe("jonas");
    await expectLanded(await watch.landed(), grabbed, [under]);
  },
};

/**
 * A stack's save refused on a board by person: the cards' new places go, their places in the old
 * column come back, the card under the grabbed one stands there again at once, and the copy turns
 * round and lands on the grabbed card, which has the focus back there.
 */
export const RefusedByPerson: Story = {
  render: () => <Demo views={BY_PERSON} view="leute" refuse onChange={changes} />,
  play: async ({ canvasElement, userEvent }) => {
    changes.mockClear();
    const home = personPlace("lena", "a7");
    const under = personPlace("lena", "a2");
    const place = (key: string) => partOf(canvasElement, `[data-board-place="${CSS.escape(key)}"]`);
    // Chosen from the card under it to the grabbed one, which keeps the focus as it is carried.
    await userEvent.click(place(under));
    await userEvent.keyboard("{Meta>}");
    await userEvent.click(place(home));
    await userEvent.keyboard("{/Meta}");
    await waitFor(() => expect(place(home)).toHaveAttribute("data-selected"));
    await expect(place(under)).toHaveAttribute("data-selected");
    await expect(place(home)).toHaveFocus();
    const watch = watchLanding(canvasElement, [home, under]);
    await dragCard(canvasElement, home, personPlace("jonas", "a12"));
    await waitFor(() => expect(changes).toHaveBeenCalledTimes(1));
    const change = changes.mock.calls[0]?.[0] as DatabaseChange;
    await expect(change.type === "move" && change.ids).toEqual(["a2", "a7"]);
    await expectLanded(await watch.landed(), home, [under]);
    await expect(place(home)).toHaveFocus();
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-slot="database-view-announcer"]'),
      ).toHaveTextContent("nicht gespeichert"),
    );
  },
};

const finger = { pointerId: 2, pointerType: "touch", button: 0, isPrimary: true };

/**
 * Sends the touch event a browser sends beside a finger's pointer event. React reads the touch
 * lists off the event, whatever its class; not every engine can build a `Touch` on a desktop, so
 * the lists are set on a plain event.
 */
function touch(
  type: "touchstart" | "touchend",
  target: Element,
  at: { clientX: number; clientY: number },
) {
  const point = { identifier: finger.pointerId, target, ...at };
  const down = type === "touchstart" ? [point] : [];
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperties(event, {
    touches: { value: down },
    targetTouches: { value: down },
    changedTouches: { value: [point] },
  });
  target.dispatchEvent(event);
}

/**
 * A finger held on a card: the board lifts it, and no menu opens while it is held. Let go
 * without moving, the card's menu opens, and not the card itself. On the card's mark, which lifts
 * nothing, the menu's own long press stays.
 */
export const LongPress: Story = {
  render: () => <Demo onOpen={opened} openOn="click" />,
  play: async ({ canvasElement, userEvent, step }) => {
    opened.mockClear();
    const card = canvasElement.querySelector<HTMLElement>('[data-board-place="a3"]');
    const mark = card?.querySelector<HTMLElement>("[data-selection-toggle]");
    if (!card || !mark) throw new Error("The board has no card a3 with its mark.");
    const menu = () => document.querySelector('[data-slot="context-menu-content"]');
    // Past the board's long press (300 ms) and the menu's own (500 ms). This wait is what catches
    // a menu opened beside the lifted card: held for less than 500 ms, the test would not see it.
    const hold = () => new Promise((resolve) => setTimeout(resolve, 600));
    const box = card.getBoundingClientRect();
    const at = { clientX: box.left + 30, clientY: box.top + 16 };
    await step("held without moving, the card is lifted and no menu opens", async () => {
      await fireEvent.pointerDown(card, { ...finger, ...at, buttons: 1 });
      touch("touchstart", card, at);
      await hold();
      await expect(card).toHaveAttribute("data-carried");
      await expect(menu()).toBeNull();
    });
    await step("let go without moving, the card's menu opens", async () => {
      await fireEvent.pointerUp(card, { ...finger, ...at, buttons: 0 });
      touch("touchend", card, at);
      // What a browser sends after a touch that did not wander: no tap, so nothing opens.
      await fireEvent.click(card, at);
      await waitFor(() => expect(menu()).not.toBeNull(), { timeout: 2000 });
      await expect(opened).not.toHaveBeenCalled();
      await expect(card).toHaveAttribute("data-popup-open");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(menu()).toBeNull());
      await waitFor(() => expect(card).not.toHaveAttribute("data-carried"), { timeout: 2500 });
    });
    await step("held on the mark, the menu opens by its own long press", async () => {
      const dot = mark.getBoundingClientRect();
      const on = { clientX: dot.left + dot.width / 2, clientY: dot.top + dot.height / 2 };
      await fireEvent.pointerDown(mark, { ...finger, ...on, buttons: 1 });
      touch("touchstart", mark, on);
      // Base UI's long press, on a 500 ms timer.
      await waitFor(() => expect(menu()).not.toBeNull(), { timeout: 2000 });
      await expect(card).not.toHaveAttribute("data-carried");
      await fireEvent.pointerUp(mark, { ...finger, ...on, buttons: 0 });
      touch("touchend", mark, on);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(menu()).toBeNull());
    });
    await step("given up with Escape, the release opens nothing either", async () => {
      const mouse = { ...pointer, ...at };
      await fireEvent.pointerDown(card, mouse);
      await fireEvent.pointerMove(card, { ...mouse, clientX: at.clientX + 12 });
      await expect(card).toHaveAttribute("data-carried");
      await fireEvent.keyDown(card, { key: "Escape" });
      await waitFor(() => expect(card).not.toHaveAttribute("data-carried"), { timeout: 2500 });
      await fireEvent.pointerUp(card, { ...mouse, buttons: 0 });
      await fireEvent.click(card, at);
      await expect(opened).not.toHaveBeenCalled();
    });
  },
};

/** The board of `AfterLoading`: drawn while its records load, which arrive a moment later. */
function Arriving() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const arrived = setTimeout(() => setLoading(false), 200);
    return () => clearTimeout(arrived);
  }, []);
  return <Demo loading={loading} />;
}

/**
 * A board drawn while its records load, as one that fetches them is. Once they are there, a
 * finger held on a card lifts it, and let go without moving, opens its menu.
 */
export const AfterLoading: Story = {
  render: () => <Arriving />,
  play: async ({ canvasElement, userEvent, step }) => {
    const menu = () => document.querySelector('[data-slot="context-menu-content"]');
    const card = await waitFor(
      () => {
        const found = canvasElement.querySelector<HTMLElement>('[data-board-place="a3"]');
        if (!found) throw new Error("The records have not arrived.");
        return found;
      },
      { timeout: 2000 },
    );
    // React sets the board up in an effect, in a task after the one that draws the cards.
    await new Promise((resolve) => setTimeout(resolve, 100));
    const box = card.getBoundingClientRect();
    const at = { clientX: box.left + 30, clientY: box.top + 16 };
    await step("a finger held on a card lifts it, and no menu opens", async () => {
      // The touch before its pointer, as `LongPress` sends them the other way round: engines
      // differ, and the menu's long press has to stand aside in either order.
      touch("touchstart", card, at);
      await fireEvent.pointerDown(card, { ...finger, ...at, buttons: 1 });
      await expect(card).toHaveAttribute("data-pressing");
      // Past the board's long press (300 ms) and the menu's own (500 ms), as in `LongPress`.
      await new Promise((resolve) => setTimeout(resolve, 600));
      await expect(card).toHaveAttribute("data-carried");
      await expect(menu()).toBeNull();
    });
    await step("let go without moving, the card's menu opens", async () => {
      await fireEvent.pointerUp(card, { ...finger, ...at, buttons: 0 });
      touch("touchend", card, at);
      await waitFor(() => expect(menu()).not.toBeNull(), { timeout: 2000 });
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(menu()).toBeNull());
      await waitFor(() => expect(card).not.toHaveAttribute("data-carried"), { timeout: 2500 });
    });
  },
};

/** „Neu“ under a column writes a card in place; Enter makes it and opens the next one. */
export const QuickAdd: Story = {
  render: () => <Demo view="liste" onChange={changes} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    changes.mockClear();
    const group = canvas.getByRole("rowgroup", { name: "Anfrage" });
    await userEvent.click(within(group).getByRole("button", { name: "Neu" }));
    await userEvent.keyboard("Regal für die Werkstatt{Enter}");
    await userEvent.keyboard("Hobelbank reparieren{Enter}");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(changes).toHaveBeenCalledTimes(2));
    const titles = changes.mock.calls.map(([change]) =>
      (change as DatabaseChange).type === "create"
        ? (change as Extract<DatabaseChange, { type: "create" }>).item.title
        : "",
    );
    await expect(titles).toEqual(["Regal für die Werkstatt", "Hobelbank reparieren"]);
    const made = changes.mock.calls[0]?.[0] as Extract<DatabaseChange, { type: "create" }>;
    await expect(made.item.values.status).toBe("anfrage");
    await waitFor(() => expect(within(group).getByText("Hobelbank reparieren")).toBeVisible());
    await expect(canvasElement.querySelector('[data-slot="database-view-draft"]')).toBeNull();
  },
};

/** A value changed where it stands: the state of a row from its chip. */
export const Editing: Story = {
  render: () => <Demo view="liste" onChange={changes} />,
  play: async ({ canvas, userEvent }) => {
    changes.mockClear();
    const row = canvas.getByRole("row", { name: "Haustür einpassen" });
    await userEvent.hover(row);
    await userEvent.click(within(row).getByRole("button", { name: "Termin: 5. Dez. 2026" }));
    const today = await within(document.body).findByRole("button", { name: "In einer Woche" });
    await userEvent.click(today);
    await waitFor(() => expect(changes).toHaveBeenCalledTimes(1));
    const change = changes.mock.calls[0]?.[0] as DatabaseChange;
    await expect(change.type).toBe("update");
  },
};

/** The story's `userEvent`, as far as these helpers use it. */
type Synthetic = {
  click: (element: Element) => Promise<void>;
  keyboard: (text: string) => Promise<void>;
};

/**
 * Presses the middle of `element` through the browser's own input, so the press lands on
 * whatever stands there (a modal menu's backdrop too; `userEvent` would dispatch on the element
 * itself). Storybook's own page has no such input; there `synthetic` presses what stands at that
 * point, which comes close.
 */
async function pressByHand(element: Element, synthetic: Synthetic) {
  element.scrollIntoView({ block: "nearest", inline: "nearest" });
  const box = element.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  if (!("__vitest_browser__" in globalThis)) {
    await synthetic.click(document.elementFromPoint(x, y) ?? element);
    return;
  }
  const { userEvent: hand } = await import("vitest/browser");
  const page = document.documentElement;
  const origin = page.getBoundingClientRect();
  // Aimed at the page, at once (`force`), so nothing but the point decides what it reaches.
  await hand.click(page, { force: true, position: { x: x - origin.left, y: y - origin.top } });
}

/**
 * One press by hand on `from`, then one on `to`: `to`'s menu is open and holds the focus (so the
 * arrows go through it), and `from`'s is closed.
 */
async function pressFromTo(from: HTMLElement, to: HTMLElement, synthetic: Synthetic) {
  await pressByHand(from, synthetic);
  await waitFor(() => expect(from).toHaveAttribute("aria-expanded", "true"));
  await pressByHand(to, synthetic);
  await waitFor(() => expect(to).toHaveAttribute("aria-expanded", "true"));
  await waitFor(() => expect(from).toHaveAttribute("aria-expanded", "false"));
  const menu = document.getElementById(to.getAttribute("aria-controls") ?? "");
  await waitFor(() => expect(menu?.contains(document.activeElement)).toBe(true));
}

/** Waits until no menu is open. */
const noMenuOpen = () =>
  waitFor(() =>
    expect(document.querySelector('[aria-haspopup="menu"][aria-expanded="true"]')).toBeNull(),
  );

/** Escape closes the open menu, and the focus goes back to its key. */
async function escapeTo(key: HTMLElement, synthetic: Synthetic) {
  await synthetic.keyboard("{Escape}");
  await noMenuOpen();
  await waitFor(() => expect(key).toHaveFocus());
}

/**
 * With one menu open, one press on another menu's key closes the first and opens the second: in
 * the details, in a row and in the toolbar. A press on empty space only closes.
 */
export const MenuToMenu: Story = {
  render: () => <Demo view="liste" details="a3" />,
  play: async ({ canvasElement, userEvent, step }) => {
    const body = within(document.body);
    // A menu opens under its key, over the values below it: the press goes to a value above.
    await step("details: Art open, a press on Status opens Status; Escape goes back", async () => {
      const details = within(partOf(canvasElement, '[data-slot="database-view-details"]'));
      const status = details.getByRole("button", { name: "Status: Anfrage" });
      await pressFromTo(details.getByRole("button", { name: "Art: Treppe" }), status, userEvent);
      const option = await body.findByRole("menuitemradio", { name: "Abnahme" });
      await waitFor(() => expect(option).toBeVisible());
      await escapeTo(status, userEvent);
    });
    await step("rows: one row's Art open, a press on another's opens that", async () => {
      const kind = (row: string, name: string) =>
        within(body.getByRole("row", { name: row })).getByRole("button", { name });
      await pressFromTo(
        kind("Haustür einpassen", "Art: Fenster und Türen"),
        kind("Treppe ölen und zwei Stufen tauschen", "Art: Treppe"),
        userEvent,
      );
    });
    await step("a press on empty space only closes", async () => {
      await pressByHand(
        partOf(canvasElement, '[data-slot="database-view-toolbar-spacer"]'),
        userEvent,
      );
      await noMenuOpen();
    });
    await step("toolbar: Sort open, a press on Filter opens Filter; Escape goes back", async () => {
      const tools = within(partOf(canvasElement, toolbar));
      const filter = tools.getByRole("button", { name: "Filter" });
      await pressFromTo(tools.getByRole("button", { name: "Sortieren" }), filter, userEvent);
      await escapeTo(filter, userEvent);
    });
  },
};

/** The same on the board: one card's menu open, one press on another card's value opens that. */
export const MenuToMenuCards: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement, userEvent }) => {
    const value = (id: string, name: string) =>
      within(partOf(canvasElement, `[data-board-place="${id}"]`)).getByRole("button", { name });
    const door = value("a4", "Hinweise: Montage geplant");
    await pressFromTo(value("a3", "Hinweise: Aufmaß fehlt"), door, userEvent);
    await escapeTo(door, userEvent);
  },
};

/** Drags the card of the place `id` by the mouse to just above the card `over`, and lets go. */
async function dragCard(root: HTMLElement, id: string, over: string) {
  const card = root.querySelector<HTMLElement>(`[data-board-place="${CSS.escape(id)}"]`)!;
  const from = card.getBoundingClientRect();
  const start = { ...pointer, clientX: from.left + 30, clientY: from.top + 16 };
  await fireEvent.pointerDown(card, start);
  const target = root
    .querySelector<HTMLElement>(`[data-board-place="${CSS.escape(over)}"]`)!
    .getBoundingClientRect();
  const end = { ...pointer, clientX: target.left + 30, clientY: target.top + 8 };
  for (let move = 1; move <= 6; move += 1) {
    await fireEvent.pointerMove(card, {
      ...pointer,
      clientX: start.clientX + ((end.clientX - start.clientX) * move) / 6,
      clientY: start.clientY + ((end.clientY - start.clientY) * move) / 6,
    });
  }
  await fireEvent.pointerUp(card, { ...end, buttons: 0 });
}

/** A save the page's server refuses: the card goes back to its column, and that is said. */
export const Refused: Story = {
  render: () => <Demo refuse onChange={changes} />,
  play: async ({ canvasElement }) => {
    changes.mockClear();
    const watch = watchLanding(canvasElement, ["a3"]);
    await dragCard(canvasElement, "a3", "a7");
    await waitFor(() => expect(changes).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-board-column="angebot"] [data-board-place="a3"]'),
      ).not.toBeNull(),
    );
    await waitFor(
      () =>
        expect(
          canvasElement.querySelector('[data-board-column="anfrage"] [data-board-place="a3"]'),
        ).not.toBeNull(),
      { timeout: 2500 },
    );
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-slot="database-view-announcer"]'),
      ).toHaveTextContent("nicht gespeichert"),
    );
    // Drawn anew in its old column while its copy flew, the card is where the copy lands.
    await expectLanded(await watch.landed(), "a3");
  },
};

/** The menu's way to another column, for a hand that does not drag: the card goes to its top. */
export const MenuMove: Story = {
  render: () => <Demo onChange={changes} />,
  play: async ({ canvasElement, userEvent }) => {
    changes.mockClear();
    const card = canvasElement.querySelector<HTMLElement>('[data-board-place="a6"]')!;
    // The keys' way: the card's ⋯ key, then „Verschieben nach“ and its column.
    within(card).getByRole("button", { name: "Weitere Aktionen" }).focus();
    await userEvent.keyboard("{Enter}");
    const body = within(document.body);
    const move = await body.findByRole("menuitem", { name: "Verschieben nach" });
    await waitFor(() => expect(move).toBeVisible());
    move.focus();
    await userEvent.keyboard("{ArrowRight}");
    const done = await body.findByRole("menuitemradio", { name: "Abgeschlossen" });
    done.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(changes).toHaveBeenCalledTimes(1));
    const change = changes.mock.calls[0]?.[0] as DatabaseChange;
    await expect(change.type === "move" && change.via).toBe("menu");
    await waitFor(() =>
      expect(
        canvasElement
          .querySelector('[data-board-column="fertig"] [data-board-place]')
          ?.getAttribute("data-board-place"),
      ).toBe("a6"),
    );
  },
};

/** Two chosen cards are carried together and put down in the order they stood. */
export const Stack: Story = {
  render: () => <Demo onChange={changes} />,
  play: async ({ canvasElement, userEvent }) => {
    changes.mockClear();
    const card = (id: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-board-place="${id}"]`)!;
    await userEvent.click(card("a11"));
    await userEvent.keyboard("{Meta>}");
    await userEvent.click(card("a8"));
    await userEvent.keyboard("{/Meta}");
    await waitFor(() => expect(card("a8")).toHaveAttribute("data-selected"));
    await dragCard(canvasElement, "a11", "a13");
    await waitFor(() => expect(changes).toHaveBeenCalledTimes(1));
    const change = changes.mock.calls[0]?.[0] as DatabaseChange;
    await expect(change.type === "move" && change.ids).toEqual(["a8", "a11"]);
    await expect(change.type === "move" && change.group?.value).toBe("abnahme");
  },
};

/**
 * The copy of a chosen card wears the chosen edge, as the card does: the accent is there while
 * it is carried, not only from the hand-over on. The copy of a card that is not chosen has none.
 */
export const CarriedChosen: Story = {
  render: () => <Demo selected={["a3"]} onChange={changes} />,
  play: async ({ canvasElement, userEvent, step }) => {
    changes.mockClear();
    const face = '[data-slot="database-view-carry"] [data-slot="database-view-carry-face"]';
    /** Lifts the card of `id`, hands its copy's face to `check`, and sends the card home. */
    const carry = async (id: string, check: (copy: HTMLElement) => Promise<void>) => {
      const card = partOf(canvasElement, `[data-board-place="${id}"]`);
      const from = card.getBoundingClientRect();
      const start = { ...pointer, clientX: from.left + 30, clientY: from.top + 16 };
      await fireEvent.pointerDown(card, start);
      await fireEvent.pointerMove(card, { ...start, clientX: start.clientX + 12 });
      await waitFor(() => expect(document.querySelector(face)).not.toBeNull());
      await check(partOf(document.body, face));
      await userEvent.keyboard("{Escape}");
      await fireEvent.pointerUp(card, { ...start, buttons: 0 });
      await waitFor(
        () => expect(document.querySelector('[data-slot="database-view-carry"]')).toBeNull(),
        { timeout: 2500 },
      );
    };
    const chosen = partOf(canvasElement, '[data-board-place="a3"]');
    const plain = partOf(canvasElement, '[data-board-place="a1"]');
    await expect(chosen).toHaveAttribute("data-selected");
    await expect(plain).not.toHaveAttribute("data-selected");

    await step("the copy of a chosen card has the chosen edge", async () => {
      await carry("a3", async (copy) => {
        await expect(copy).toHaveAttribute("data-selected");
        await expect(copy).toHaveClass("data-selected:depth-bevel-chosen");
        // Drawn, not only named: its shadows are not those of a card that is not chosen.
        await expect(getComputedStyle(copy).boxShadow).not.toBe(getComputedStyle(plain).boxShadow);
      });
    });

    await step("the copy of a card that is not chosen has none", async () => {
      await carry("a1", async (copy) => {
        await expect(copy).not.toHaveAttribute("data-selected");
        await expect(getComputedStyle(copy).boxShadow).toBe(getComputedStyle(plain).boxShadow);
      });
    });
    await expect(changes).not.toHaveBeenCalled();
  },
};

/** How far `part` reaches past the right edge of `box`, in px (0 or less: it stands inside). */
const pastRight = (part: Element, box: Element) =>
  part.getBoundingClientRect().right - box.getBoundingClientRect().right;

/** The first part in `root` that matches, or the test ends there, saying what is missing. */
function partOf(root: Element, selector: string): HTMLElement {
  const part = root.querySelector<HTMLElement>(selector);
  if (!part) throw new Error(`Nothing matches ${selector}`);
  return part;
}

/**
 * The toolbar on a phone, as a test (it runs at a phone's width, with a finger's targets on):
 * the search goes to a row that has room for it, its parts stand inside it, and nothing makes
 * the page scroll sideways. The view stands inside a page's 16px margin, as an app carries it:
 * the test runner draws a story without Storybook's padding, and a finger's target reaches 4px
 * past a key that stands at the window's very edge.
 */
export const PhoneToolbar: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  render: () => (
    // Turns the targets on without a touch device (touch.css): they reach past their keys.
    <div data-pointer="coarse" className="px-4">
      <Demo view="liste" />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const field = partOf(canvasElement, '[data-slot="search-field"]');

    await step("the search is as wide as in a wide window, or wider", async () => {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      await expect(field.getBoundingClientRect().width).toBeGreaterThanOrEqual(11 * rem - 0.5);
    });

    await step("its symbol, its text and its clearing key stand inside it", async () => {
      for (const part of field.children) {
        await expect(pastRight(part, field)).toBeLessThanOrEqual(0.5);
      }
    });

    await step("„Neu“ stands on the search's row, at its end", async () => {
      const toolbar = partOf(canvasElement, '[data-slot="database-view-toolbar"]');
      const add = within(toolbar).getByRole("button", { name: "Neu" });
      const [box, row] = [add.getBoundingClientRect(), field.getBoundingClientRect()];
      await expect(Math.abs(box.top + box.height / 2 - (row.top + row.height / 2))).toBeLessThan(1);
      await expect(box.left).toBeGreaterThan(row.right - 0.5);
    });

    await step("the page does not scroll sideways", async () => {
      await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    });
  },
};

/**
 * A list in a column narrower than a group's header, as a test: the group's name gives way and
 * is cut, and the keys after it stay inside the list.
 */
export const NarrowGroupHeader: Story = {
  render: () => (
    <div className="w-48">
      <Demo view="liste" />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const list = partOf(canvasElement, '[data-slot="database-view-list"]');
    const headers = [
      ...list.querySelectorAll<HTMLElement>('[data-slot="database-view-group"] > [role="row"]'),
    ];
    await expect(headers.length).toBeGreaterThan(0);

    await step("the keys of every group stand inside the list", async () => {
      for (const header of headers) {
        for (const key of header.querySelectorAll("button")) {
          await expect(pastRight(key, list)).toBeLessThanOrEqual(0.5);
        }
      }
    });

    await step("a long name is cut with an ellipsis", async () => {
      const name = headers
        .map((header) => within(header).queryByText("Abgeschlossen"))
        .find((part) => part !== null);
      if (!name) throw new Error("No group is called „Abgeschlossen“");
      await expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
    });
  },
};

/** Two forms of one look, one above the other, each named by its letter and its word. */
function Pair({
  a,
  b,
  view,
  views = VIEWS,
}: {
  a: [string, Partial<DatabaseViewLook>];
  b: [string, Partial<DatabaseViewLook>];
  view: string;
  views?: DatabaseViewConfig[];
}) {
  return (
    <div className="flex flex-col gap-8">
      {[a, b].map(([name, look], index) => (
        <section key={name} className="flex flex-col gap-3">
          <p className="text-sm font-medium text-fg-muted">
            {index === 0 ? "A" : "B"} · {name}
          </p>
          <Demo
            label={`Aufträge ${index === 0 ? "A" : "B"}`}
            view={view}
            views={views}
            look={look}
          />
        </section>
      ))}
    </div>
  );
}

/** Three columns of the board, so two boards fit one above the other. */
const threeColumns: DatabaseViewConfig[] = [
  { ...VIEWS[0]!, hiddenGroups: ["abnahme", "fertig"] },
  VIEWS[1]!,
];

/**
 * How an option's chip is drawn. A: filled, the default (Justin, #253): the hue's wash, the word
 * in its ink. B: the dot, for a page that wants its options quiet (`look={{ chips: "dot" }}`).
 */
export const LookChips: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 1240 } } },
  render: () => (
    <Pair view="liste" a={["Gefüllt", { chips: "filled" }]} b={["Punkt", { chips: "dot" }]} />
  ),
};

/** A pick: a board's columns. A: a quiet well. B: a well tinted by its option's hue, as Notion. */
export const LookColumns: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 1240 } } },
  render: () => (
    <Pair
      view="board"
      views={threeColumns}
      a={["Ruhig", { columns: "plain" }]}
      b={["Getönt", { columns: "tinted" }]}
    />
  ),
};

/**
 * A board in a card, both looks of its columns: each column keeps its well, quiet or tinted, in
 * front of the card's own surface.
 */
export const BoardInACard: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 1640 } } },
  render: () => (
    <div className="flex flex-col gap-8">
      {(
        [
          ["Ruhig", "plain"],
          ["Getönt", "tinted"],
        ] as const
      ).map(([name, columns]) => (
        <Card key={columns} className="gap-3 p-6">
          <p className="text-sm font-medium text-fg-muted">{name}</p>
          <Demo label={`Aufträge, ${name.toLowerCase()}`} views={threeColumns} look={{ columns }} />
        </Card>
      ))}
    </div>
  ),
};

/** A pick: a card. A: bevelled, a part that is handled (Fase). B: a flat panel with a hairline. */
export const LookCards: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 1240 } } },
  render: () => (
    <Pair
      view="board"
      views={threeColumns}
      a={["Fase", { cards: "bevel" }]}
      b={["Flach", { cards: "flat" }]}
    />
  ),
};

/** A pick: a list's rows. A: on their own, as Notion. B: divided by hairlines, as a `Table`. */
export const LookRows: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 1240 } } },
  render: () => (
    <Pair view="liste" a={["Frei", { rows: "plain" }]} b={["Linien", { rows: "lines" }]} />
  ),
};

type FeelArgs = Pick<DatabaseViewLook, "tilt" | "slot" | "landing">;

/**
 * The picks that are felt, not seen: drag a card and switch them in the controls. Whether a
 * carried card leans with its speed (`tilt`), what marks where it will land (`slot`: a sunken
 * socket, only the gap, a line), and how it seats when let go (`landing`: a little bounce, or
 * none). Judged on the phone as well.
 */
export const Feel: StoryObj<FeelArgs> = {
  tags: ["visual-skip"],
  args: { tilt: true, slot: "socket", landing: "seat" },
  argTypes: {
    tilt: { control: "boolean" },
    slot: { control: "inline-radio", options: ["socket", "gap", "line"] },
    landing: { control: "inline-radio", options: ["seat", "settle"] },
  },
  render: (args) => <Demo look={args} />,
};

/**
 * Records that come from elsewhere: the shop takes the orders, names them and erases them, and
 * the customer and the date are its own. Their state, people and tags still change here; there
 * is no „Neu“, no renaming, no duplicate and no delete, and the shop's values are only read.
 */
const FROM_ELSEWHERE = {
  properties: PROPERTIES.map((property) =>
    property.id === "kunde" || property.id === "termin" || property.id === "plan"
      ? { ...property, readOnly: true }
      : property,
  ),
  can: { create: false, rename: false, duplicate: false, delete: false, reorder: false },
} satisfies Pick<DemoProps, "properties" | "can">;

/** A board of records made elsewhere, one of them open beside it. */
export const ReadOnly: Story = {
  render: () => <Demo {...FROM_ELSEWHERE} details="a3" />,
};

/** What a record made elsewhere offers: its menu, F2, a read-only value, a key move in its group. */
export const ReadOnlyKeys: Story = {
  render: () => <Demo view="liste" {...FROM_ELSEWHERE} onChange={changes} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    changes.mockClear();
    await step("no „Neu“ anywhere", async () => {
      await expect(canvas.queryByRole("button", { name: "Neu" })).toBeNull();
      await expect(canvasElement.querySelector('[data-slot="database-view-add"]')).toBeNull();
    });
    const row = canvas.getByRole("row", { name: "Haustür einpassen" });
    await step("its menu opens it and moves it, nothing else", async () => {
      await userEvent.hover(row);
      await userEvent.click(within(row).getByRole("button", { name: "Weitere Aktionen" }));
      const menu = await within(document.body).findByRole("menu");
      await expect(within(menu).queryByRole("menuitem", { name: "Umbenennen" })).toBeNull();
      await expect(within(menu).queryByRole("menuitem", { name: "Duplizieren" })).toBeNull();
      await expect(within(menu).queryByRole("menuitem", { name: "Löschen" })).toBeNull();
      await userEvent.keyboard("{Escape}");
    });
    await step("F2 renames nothing", async () => {
      row.focus();
      await userEvent.keyboard("{F2}");
      await expect(within(row).queryByRole("textbox")).toBeNull();
    });
    await step("a read-only value is read, not pressed", async () => {
      await expect(within(row).queryByRole("button", { name: /^Termin/ })).toBeNull();
    });
    await step("Alt and End within its group leave it", async () => {
      row.focus();
      await userEvent.keyboard("{Alt>}{End}{/Alt}");
      await expect(changes).not.toHaveBeenCalled();
    });
  },
};

/**
 * An English page that kept its older German records (hub#1338): those carry `titleLang: "de"`,
 * the one written since does not. The German titles are spoken in German; nothing looks
 * different. That one English title is the point of the story, the exception to German sample
 * copy.
 */
const MIXED_LANGUAGES: DatabaseItem[] = ITEMS.map((item) =>
  item.id === "a1" ? { ...item, title: "Oak dining table, 2.40 m" } : { ...item, titleLang: "de" },
);

const inEnglish = (story: () => ReactNode) => (
  <LocaleProvider locale="en">{story()}</LocaleProvider>
);

/** The element a record's row or card is named by. */
const titleOf = (place: HTMLElement) => {
  const id = place.getAttribute("aria-labelledby");
  const title = id ? document.getElementById(id) : null;
  if (!title) throw new Error("the record is not named by its title");
  return title;
};

/**
 * Titles in their own language, in a list with the details open: the row is named by its title
 * element, which carries `lang`, and so do the details' heading and the field that renames it.
 */
export const TitleLanguage: Story = {
  decorators: [inEnglish],
  render: () => <Demo view="liste" details="a3" items={MIXED_LANGUAGES} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const rowOf = (name: string | RegExp) => canvas.getByRole("row", { name });
    await step("a German row is named by its title, which is German", async () => {
      const german = rowOf("Treppe ölen und zwei Stufen tauschen");
      await expect(titleOf(german)).toHaveAttribute("lang", "de");
      await expect(titleOf(german)).toHaveAttribute("data-slot", "database-view-title");
      await expect(german).not.toHaveAttribute("aria-label");
    });
    await step("a title without a language of its own has no lang", async () => {
      await expect(titleOf(rowOf("Oak dining table, 2.40 m"))).not.toHaveAttribute("lang");
    });
    await step("the details' heading carries it", async () => {
      const details = canvasElement.querySelector('[data-slot="database-view-details"]');
      const heading = details?.querySelector("h2 button");
      await expect(heading).toHaveAttribute("lang", "de");
      await expect(heading).toHaveTextContent("Treppe ölen und zwei Stufen tauschen");
    });
    await step("renamed, the field carries it, and the row is named by the words", async () => {
      const german = rowOf("Treppe ölen und zwei Stufen tauschen");
      german.focus();
      await userEvent.keyboard("{F2}");
      const field = await within(german).findByRole("textbox");
      await expect(field).toHaveAttribute("lang", "de");
      await expect(german).toHaveAttribute("aria-label", "Treppe ölen und zwei Stufen tauschen");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(titleOf(german)).toHaveAttribute("lang", "de"));
    });
  },
};

/** The same on a board: the card's title, the field that renames it, and the carried copy. */
export const TitleLanguageBoard: Story = {
  decorators: [inEnglish],
  render: () => <Demo items={MIXED_LANGUAGES} onChange={changes} />,
  play: async ({ canvasElement, userEvent, step }) => {
    changes.mockClear();
    const card = () => canvasElement.querySelector<HTMLElement>('[data-board-place="a3"]')!;
    await step("a card is named by its title, which carries the language", async () => {
      await expect(titleOf(card())).toHaveAttribute("lang", "de");
      const english = canvasElement.querySelector<HTMLElement>('[data-board-place="a1"]')!;
      await expect(titleOf(english)).not.toHaveAttribute("lang");
    });
    await step("renamed, the field carries it", async () => {
      card().focus();
      await userEvent.keyboard("{F2}");
      const field = await within(card()).findByRole("textbox");
      await expect(field).toHaveAttribute("lang", "de");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(card()).toHaveAttribute("aria-labelledby"));
    });
    await step("the copy the hand carries keeps it", async () => {
      const from = card().getBoundingClientRect();
      const start = { ...pointer, clientX: from.left + 30, clientY: from.top + 16 };
      await fireEvent.pointerDown(card(), start);
      await fireEvent.pointerMove(card(), { ...start, clientX: start.clientX + 12 });
      const copy = await waitFor(() => {
        const found = document.querySelector('[data-slot="database-view-carry"] [lang]');
        if (!found) throw new Error("no carried title");
        return found;
      });
      await expect(copy).toHaveAttribute("lang", "de");
      await userEvent.keyboard("{Escape}");
      await fireEvent.pointerUp(card(), { ...start, buttons: 0 });
      await waitFor(
        () => expect(document.querySelector('[data-slot="database-view-carry"]')).toBeNull(),
        { timeout: 2500 },
      );
    });
    await step("a duplicate keeps the title's language", async () => {
      await userEvent.click(within(card()).getByRole("button", { name: "More actions" }));
      // The menu stands in a portal on the page's body, outside the story's canvas.
      await userEvent.click(
        await within(document.body).findByRole("menuitem", { name: "Duplicate" }),
      );
      await waitFor(() => expect(changes).toHaveBeenCalledTimes(1));
      const change = changes.mock.calls[0]?.[0] as DatabaseChange;
      await expect(change.type).toBe("create");
      if (change.type === "create") await expect(change.item.titleLang).toBe("de");
    });
  },
};

/** The same in a table: the title cell carries it, and the row is named by it. */
export const TitleLanguageTable: Story = {
  decorators: [inEnglish],
  render: () => <Demo view="tabelle" items={MIXED_LANGUAGES} />,
  play: async ({ canvas, userEvent, step }) => {
    const rowOf = (name: string) => canvas.getByRole("row", { name });
    await step("a German row is named by its title cell's text, which is German", async () => {
      const german = rowOf("Treppe ölen und zwei Stufen tauschen");
      await expect(titleOf(german)).toHaveAttribute("lang", "de");
      await expect(titleOf(german).closest('[role="gridcell"]')).not.toHaveAttribute("lang");
      await expect(german).not.toHaveAttribute("aria-label");
    });
    await step("a title without a language of its own has no lang", async () => {
      await expect(titleOf(rowOf("Oak dining table, 2.40 m"))).not.toHaveAttribute("lang");
    });
    await step("renamed, the field carries it", async () => {
      const german = rowOf("Treppe ölen und zwei Stufen tauschen");
      german.focus();
      await userEvent.keyboard("{F2}");
      await expect(await within(german).findByRole("textbox")).toHaveAttribute("lang", "de");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(titleOf(german)).toHaveAttribute("lang", "de"));
    });
  },
};

const CLEARED_VIEW: DatabaseViewConfig[] = [
  {
    id: "board",
    label: "Nach Status",
    type: "board",
    groupBy: "status",
    shown: ["status", "kunde", "termin", "art", "betrag", "bewertung"],
  },
];

const RATED: DatabaseProperty = { id: "bewertung", label: "Bewertung", type: "rating" };
const RATED_ITEMS = ITEMS.map((item) => ({ ...item, values: { ...item.values, bewertung: 4 } }));

/**
 * A value taken away on one card after one was looked at on another, as a test: its key goes with
 * it, and the focus stays on its own card. It never goes to the card used before.
 */
export const ClearedOnACard: Story = {
  render: () => (
    <Demo views={CLEARED_VIEW} properties={[...PROPERTIES, RATED]} items={RATED_ITEMS} />
  ),
  play: async ({ canvasElement, step, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    const cardOf = (id: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-board-place="${id}"]`)!;
    const keyOn = (id: string, label: string) =>
      within(cardOf(id)).queryByRole("button", { name: new RegExp(`^${label}: `) });
    const popup = () => page.queryByRole("dialog") ?? page.queryByRole("menu");
    const closed = () => waitFor(() => expect(popup()).toBeNull());
    /** Opens a value on a card and leaves it as it is. */
    const lookAt = async (id: string, label: string) => {
      await userEvent.click(keyOn(id, label)!);
      await waitFor(() => expect(popup()).not.toBeNull());
      await userEvent.keyboard("{Escape}");
      await closed();
      await waitFor(() => expect(keyOn(id, label)).toHaveFocus());
    };
    const cases = [
      {
        label: "Termin",
        clear: () => userEvent.click(page.getByRole("button", { name: "Entfernen" })),
      },
      {
        label: "Art",
        clear: () => userEvent.click(page.getByRole("menuitemradio", { name: "Ohne Angabe" })),
      },
      { label: "Bewertung", clear: () => userEvent.keyboard("{Backspace}") },
      {
        label: "Betrag",
        clear: async () => {
          await userEvent.clear(page.getByRole("textbox", { name: "Betrag" }));
          await userEvent.keyboard("{Enter}");
        },
      },
      {
        label: "Kunde",
        clear: async () => {
          await userEvent.clear(page.getByRole("textbox", { name: "Kunde" }));
          await userEvent.keyboard("{Enter}");
        },
      },
    ];
    for (const { label, clear } of cases) {
      await step(`${label}: looked at on one card, taken away on another`, async () => {
        await lookAt("a1", label);
        keyOn("a7", label)!.focus();
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(popup()).not.toBeNull());
        await clear();
        await waitFor(() => expect(keyOn("a7", label)).toBeNull());
        await closed();
        await waitFor(() => expect(cardOf("a7")).toHaveFocus());
        await new Promise((done) => setTimeout(done, 300));
        await expect(cardOf("a7")).toHaveFocus();
      });
    }
    await step("a value that takes its card to another column: the focus goes along", async () => {
      await lookAt("a1", "Status");
      keyOn("a7", "Status")!.focus();
      await userEvent.keyboard("{Enter}");
      await userEvent.click(await page.findByRole("menuitemradio", { name: "Abnahme" }));
      const moved = () =>
        within(
          canvasElement.querySelector<HTMLElement>(
            '[data-board-column="abnahme"] [data-board-place="a7"]',
          )!,
        ).getByRole("button", { name: "Status: Abnahme" });
      await closed();
      await waitFor(() => expect(moved()).toHaveFocus());
      await new Promise((done) => setTimeout(done, 300));
      await expect(moved()).toHaveFocus();
    });
  },
};

/**
 * Escape gives a change up for good, as a test: what holds the value still fades then and has the
 * focus, and a key pressed meanwhile changes nothing.
 */
export const EscapeIsTheLastWord: Story = {
  render: () => (
    <Demo views={CLEARED_VIEW} properties={[...PROPERTIES, RATED]} items={RATED_ITEMS} />
  ),
  play: async ({ canvasElement, step, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    const keyOf = (label: string) =>
      within(canvasElement.querySelector<HTMLElement>('[data-board-place="a7"]')!).queryByRole(
        "button",
        { name: new RegExp(`^${label}: `) },
      );
    const popup = () => page.queryByRole("dialog") ?? page.queryByRole("menu");
    const cases = [
      { label: "Kunde", change: "{Control>}a{/Control}{Backspace}", then: "{Enter}" },
      { label: "Betrag", change: "{Control>}a{/Control}5", then: "{Enter}" },
      { label: "Bewertung", change: "{ArrowLeft}", then: "{Enter}" },
      { label: "Bewertung", change: "{ArrowLeft}", then: "1" },
      // Space is taken as it is let go.
      { label: "Bewertung", change: "{ArrowLeft}", then: " " },
      { label: "Termin", change: "{ArrowRight}", then: "{Enter}" },
      { label: "Art", change: "{ArrowDown}", then: "{Enter}" },
    ];
    for (const { label, change, then } of cases) {
      await step(`${label}: changed, Escape, and „${then}“ at once`, async () => {
        const said = keyOf(label)!.textContent;
        keyOf(label)!.focus();
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(popup()?.contains(document.activeElement)).toBe(true));
        await userEvent.keyboard(change);
        await userEvent.keyboard("{Escape}");
        await expect(popup()?.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard(then);
        await waitFor(() => expect(popup()).toBeNull());
        await waitFor(() => expect(keyOf(label)).toHaveFocus());
        await expect(keyOf(label)!.textContent).toBe(said);
      });
    }
  },
};
