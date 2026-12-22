import { Coins01Icon, PackageIcon, UserMultiple02Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, waitFor, within } from "storybook/test";

import { DetailPaneLayout, StickyDetailPane } from "@/components/detail-pane/detail-pane";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewDetails } from "./database-view-details";
import type { DatabaseTableNarrow } from "./database-view-list";
import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig, DatabaseViewType } from "./types";

// A value that can say more than its cell holds: what a sum is made of, by the pointer and by the
// keyboard's focus.
const meta = {
  title: "Components/DatabaseViewValueDetails",
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 1290, height: 520 },
      target: '[data-selection-item="markt"] [data-value-details="umsatz"]',
      motion: [
        {
          name: "open",
          hover: '[data-selection-item="markt"] [data-value-details="umsatz"]',
          frames: 8,
        },
      ],
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** What a figure is made of, by record and property: a name and its share. */
const SPLITS: Record<string, Record<string, [name: string, value: string][]>> = {
  markt: {
    umsatz: [
      ["Theke", "1.284,50 €"],
      ["Café", "642,00 €"],
      ["Vorbestellt", "318,20 €"],
    ],
    kunden: [
      ["Vormittags", "268"],
      ["Nachmittags", "144"],
    ],
    retouren: [
      ["Brezen", "12"],
      ["Sauerteigbrot", "3"],
    ],
  },
  bahnhof: {
    umsatz: [
      ["Theke", "2.107,80 €"],
      ["Vorbestellt", "96,40 €"],
    ],
    kunden: [
      ["Vormittags", "611"],
      ["Nachmittags", "203"],
    ],
  },
  // The worst case: long names, many lines.
  klinikum: {
    umsatz: [
      ["Kiosk im Eingang der Frauenklinik", "804,10 €"],
      ["Personalrestaurant, Haus 4", "612,00 €"],
      ["Theke", "588,70 €"],
      ["Stationsbestellungen", "241,90 €"],
      ["Automaten im Parkhaus", "137,50 €"],
      ["Vorbestellt", "64,00 €"],
      ["Trinkgeldkasse", "18,30 €"],
    ],
    kunden: [["Ganztags", "497"]],
    retouren: [["Rosinenschnecken", "21"]],
  },
  waldsee: {
    umsatz: [["Theke", "318,40 €"]],
  },
};

const Split = ({ of }: { of: [name: string, value: string][] }) => (
  <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-fg-body">
    {of.map(([name, value]) => (
      <div key={name} className="col-span-2 grid grid-cols-subgrid">
        <dt className="order-2 min-w-0">{name}</dt>
        <dd className="order-1 text-right tabular-nums">{value}</dd>
      </div>
    ))}
  </dl>
);

const split = (property: string) => (item: DatabaseItem) => {
  const parts = SPLITS[item.id]?.[property];
  return parts ? <Split of={parts} /> : null;
};

/** Where a date comes from, in a few words. */
const NOTES: Record<string, string> = {
  bahnhof: "Vor 5 Uhr, Zufahrt über Gleis 11",
  markt: "Mit dem zweiten Wagen",
};

const PROPERTIES: DatabaseProperty[] = [
  {
    id: "stand",
    label: "Stand",
    type: "status",
    options: [
      { id: "offen", label: "Geöffnet", color: "green", phase: "doing" },
      { id: "zu", label: "Geschlossen", color: "gray", phase: "done" },
    ],
  },
  {
    id: "umsatz",
    label: "Umsatz heute",
    type: "number",
    format: "money",
    icon: Coins01Icon,
    readOnly: true,
    details: split("umsatz"),
  },
  {
    id: "kunden",
    label: "Kunden",
    type: "number",
    icon: UserMultiple02Icon,
    readOnly: true,
    change: { from: "kundenDavor", context: "Gegenüber dem Dienstag davor" },
    details: split("kunden"),
  },
  {
    id: "retouren",
    label: "Retouren",
    type: "number",
    icon: PackageIcon,
    details: split("retouren"),
  },
  {
    id: "liefert",
    label: "Nächste Lieferung",
    type: "date",
    details: ({ id }) => NOTES[id],
  },
];

const ITEMS: DatabaseItem[] = [
  {
    id: "bahnhof",
    title: "Bahnhof, Gleis 1",
    values: {
      stand: "offen",
      umsatz: 2204.2,
      kunden: 814,
      kundenDavor: 902,
      retouren: 0,
      liefert: "2026-12-23",
    },
  },
  {
    id: "wochenmarkt",
    title: "Wochenmarkt Pasing",
    values: { stand: "zu", umsatz: 0, kunden: 0, retouren: 4, liefert: "2026-12-24" },
  },
  {
    id: "markt",
    title: "Filiale am Marktplatz",
    values: {
      stand: "offen",
      umsatz: 2244.7,
      kunden: 412,
      kundenDavor: 371,
      retouren: 15,
      liefert: "2026-12-23",
    },
  },
  {
    id: "klinikum",
    title: "Klinikum Großhadern, Eingangshalle",
    values: {
      stand: "offen",
      umsatz: 2466.5,
      kunden: 497,
      kundenDavor: 497,
      retouren: 21,
      liefert: "2026-12-22",
    },
  },
  {
    id: "waldsee",
    title: "Kiosk am Waldsee",
    values: {
      stand: "zu",
      umsatz: 318.4,
      kunden: 61,
      kundenDavor: 54,
      retouren: null,
      liefert: null,
    },
  },
];

// The figures first, which is what a phone keeps.
const SHOWN = ["umsatz", "kunden", "retouren", "stand", "liefert"];
const VIEWS: Record<Exclude<DatabaseViewType, "calendar">, DatabaseViewConfig> = {
  table: { id: "tabelle", label: "Filialen", type: "table", shown: SHOWN },
  list: { id: "liste", label: "Filialen", type: "list", shown: SHOWN },
  board: { id: "tafel", label: "Filialen", type: "board", groupBy: "stand", shown: SHOWN },
};

type DemoProps = {
  view?: keyof typeof VIEWS;
  properties?: DatabaseProperty[];
  narrow?: DatabaseTableNarrow;
  /** The record whose pane stands open. */
  pane?: string;
};

/** Someone else at work: a record changes with no hand on this page. */
const elsewhere = new EventTarget();
const changeElsewhere = (id: string, values: DatabaseItem["values"]) =>
  elsewhere.dispatchEvent(new CustomEvent("change", { detail: { id, values } }));

function Demo({ view = "table", properties = PROPERTIES, narrow, pane: initialPane }: DemoProps) {
  const [items, setItems] = useState(ITEMS);
  const [pane, setPane] = useState<string | null>(initialPane ?? null);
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
        aria-label="Filialen"
        properties={properties}
        items={items}
        onItemsChange={(next) => setItems(next)}
        views={[VIEWS[view]]}
        can={{ create: false }}
        onOpen={setPane}
      >
        <DetailPaneLayout
          open={pane !== null}
          onOpenChange={(open) => {
            if (!open) setPane(null);
          }}
        >
          <DatabaseViewContent tableNarrow={narrow} />
          <StickyDetailPane label="Filiale" padded>
            {pane !== null && <DatabaseViewDetails id={pane} />}
          </StickyDetailPane>
        </DetailPaneLayout>
      </DatabaseView>
    </div>
  );
}

/**
 * A bakery's branches and what they took today. A dotted line says that a value can say more: a
 * pointer that rests on it opens what the sum is made of, in a sheet under it.
 */
export const Default: Story = {
  render: () => <Demo />,
};

/** The same in a list. */
export const List: Story = {
  render: () => <Demo view="list" />,
};

/** On cards. */
export const Board: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 640 } } },
  render: () => <Demo view="board" />,
};

/** In a record's details it stands under the value, below what the value counts. */
export const InDetails: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 640 } } },
  render: () => <Demo pane="markt" />,
};

/** A phone has no pointer to rest: the line stays, and a tap opens the record with its details. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 520 } } },
  render: () => <Demo />,
};

const TURNOVER = "Theke, 1.284,50 €, Café, 642,00 €, Vorbestellt, 318,20 €";

const sheet = () =>
  document.querySelector<HTMLElement>('[data-slot="hover-card-content"]:not([data-closed])');
const openSheet = () =>
  waitFor(
    () => {
      const open = sheet();
      if (!open) throw new Error("No sheet is open");
      return open;
    },
    { timeout: 3000 },
  );
const recordIn = (root: HTMLElement, id: string) => {
  const record = root.querySelector<HTMLElement>(`[data-selection-item="${id}"]`);
  if (!record) throw new Error(`No record ${id}`);
  return record;
};
const valueIn = (root: HTMLElement, id: string, property: string) => {
  const value = recordIn(root, id).querySelector<HTMLElement>(`[data-value-details="${property}"]`);
  if (!value) throw new Error(`No details of ${property} at ${id}`);
  return value;
};
const said = (root: HTMLElement) =>
  root.querySelector('[data-slot="database-view-announcer"]')?.textContent;
/** Longer than a pointer or the focus has to rest. */
const rested = () => new Promise((done) => setTimeout(done, 900));

/**
 * By the pointer, as a test: a value that rests under it opens its own details and no other's,
 * the pointer goes through the sheet to the next record's value, and the sheet holds no column.
 */
export const Pointer: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await step("only values with details have the line", async () => {
      const lines = [
        ...recordIn(canvasElement, "waldsee").querySelectorAll("[data-value-details]"),
      ];
      await expect(lines).toEqual([valueIn(canvasElement, "waldsee", "umsatz")]);
    });
    await step("a resting pointer opens them, without the value's name", async () => {
      await userEvent.hover(valueIn(canvasElement, "markt", "umsatz"));
      const open = await openSheet();
      await expect(open).toHaveTextContent("Theke1.284,50 €");
      await expect(open).not.toHaveTextContent("Umsatz heute");
      await expect(open).not.toHaveTextContent("Vormittags");
    });
    await step("the pointer goes through the sheet to the value below", async () => {
      await waitFor(() => expect(sheet()).toBeVisible());
      const below = valueIn(canvasElement, "klinikum", "umsatz").getBoundingClientRect();
      const over = sheet()!.getBoundingClientRect();
      const at = { x: over.left + 16, y: below.top + below.height / 2 };
      await expect(over.bottom).toBeGreaterThan(at.y);
      const met = document.elementFromPoint(at.x, at.y);
      await expect(valueIn(canvasElement, "klinikum", "umsatz")).toContainElement(
        met as HTMLElement,
      );
    });
    await step("it goes with the pointer", async () => {
      await userEvent.unhover(valueIn(canvasElement, "markt", "umsatz"));
      await userEvent.hover(canvas.getByRole("columnheader", { name: "Titel" }));
      await waitFor(() => expect(sheet()).toBeNull());
    });
    await step("it also goes where the pointer moves on to a value without details", async () => {
      await userEvent.hover(valueIn(canvasElement, "markt", "retouren"));
      await openSheet();
      await userEvent.hover(
        within(recordIn(canvasElement, "wochenmarkt")).getByRole("button", { name: "Retouren: 4" }),
      );
      await waitFor(() => expect(sheet()).toBeNull());
    });
    await step("a click still chooses the record", async () => {
      await userEvent.click(valueIn(canvasElement, "markt", "kunden"));
      await expect(recordIn(canvasElement, "markt")).toHaveAttribute("aria-selected", "true");
    });
  },
};

/** The sheet is a look, not work in the table: a value that gets wider still takes a column. */
export const PointerHoldsNoColumn: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const cells = () => [
      ...recordIn(canvasElement, "bahnhof").querySelectorAll<HTMLElement>(
        '[data-slot="database-view-cell"]',
      ),
    ];
    const last = () => cells().at(-1)!;
    await waitFor(() => expect(last()).toHaveAttribute("data-leaves-below"));
    canvas.getByTestId("box").style.width = `${last().dataset.leavesBelow}rem`;
    await waitFor(() => expect(last().offsetParent).not.toBeNull());
    await userEvent.hover(valueIn(canvasElement, "markt", "umsatz"));
    await openSheet();
    changeElsewhere("waldsee", { umsatz: 123_456_789_012 });
    await waitFor(() => expect(canvasElement).toHaveTextContent("123.456.789.012,00 €"));
    await waitFor(() => expect(last().offsetParent).toBeNull());
    await expect(sheet()).toHaveTextContent("Theke1.284,50 €");
  },
};

/**
 * By the keys, as a test: the focus that rests on a record opens the details of all its values,
 * each under its name, and they are read out. The next record's take their place, Escape takes
 * the sheet alone.
 */
export const Keyboard: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement, userEvent, step }) => {
    const markt = recordIn(canvasElement, "markt");
    await step("one sheet, a part for each value", async () => {
      recordIn(canvasElement, "bahnhof").focus();
      await userEvent.keyboard("{ArrowDown}{ArrowDown}");
      await expect(markt).toHaveFocus();
      const open = await openSheet();
      await expect(
        [...open.querySelectorAll("[data-of]")].map((part) => part.previousSibling?.textContent),
      ).toEqual(["Umsatz heute", "Kunden", "Retouren", "Nächste Lieferung"]);
      await waitFor(() =>
        expect(said(canvasElement)).toBe(
          `Umsatz heute: ${TURNOVER}. Kunden: Vormittags, 268, Nachmittags, 144. Retouren: Brezen, 12, Sauerteigbrot, 3. Nächste Lieferung: Mit dem zweiten Wagen`,
        ),
      );
    });
    await step("the way on closes it, and the next record opens its own", async () => {
      await userEvent.keyboard("{ArrowDown}{ArrowDown}");
      await waitFor(() => expect(sheet()).toBeNull());
      const open = await openSheet();
      await expect(open).toHaveTextContent("Theke318,40 €");
      // The one value it has details for: nothing to tell apart, so no name.
      await expect(open).not.toHaveTextContent("Umsatz heute");
      await waitFor(() => expect(said(canvasElement)).toBe("Umsatz heute: Theke, 318,40 €"));
    });
    await step("Escape takes the sheet and nothing else", async () => {
      const record = recordIn(canvasElement, "waldsee");
      await expect(record).toHaveAttribute("aria-selected", "true");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(sheet()).toBeNull());
      await expect(record).toHaveAttribute("aria-selected", "true");
    });
    await step("a record without details opens nothing", async () => {
      recordIn(canvasElement, "bahnhof").focus();
      await userEvent.keyboard("{ArrowDown}");
      await expect(recordIn(canvasElement, "wochenmarkt")).toHaveFocus();
      await rested();
      await expect(sheet()).toBeNull();
    });
  },
};

/** A value that is scrolled away takes its sheet along, and brings it back, as a test. */
export const ScrolledAway: Story = {
  render: () => (
    <div data-testid="scroller" className="h-40 overflow-auto">
      <Demo view="list" />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    recordIn(canvasElement, "wochenmarkt").focus();
    await userEvent.keyboard("{ArrowUp}");
    const open = await openSheet();
    await waitFor(() => expect(open).toBeVisible());
    canvas.getByTestId("scroller").scrollTop = 80;
    await waitFor(() => expect(open).not.toBeVisible());
    canvas.getByTestId("scroller").scrollTop = 0;
    await waitFor(() => expect(open).toBeVisible());
  },
};

/** Enter opens the record, whose details say the same: no sheet comes over the row as well. */
export const EnterOpensNoSheet: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    recordIn(canvasElement, "bahnhof").focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await waitFor(() =>
      expect(canvas.getByRole("heading", { name: "Filiale am Marktplatz" })).toBeVisible(),
    );
    await rested();
    await expect(sheet()).toBeNull();
  },
};

/** The deliveries with their hour, and a note on each that has a day. */
const TIMED = PROPERTIES.map((property): DatabaseProperty =>
  property.id === "liefert" && property.type === "date"
    ? { ...property, time: true, details: () => "Mit dem ersten Wagen" }
    : property,
);

/**
 * A value that loses its details while it is changed, and gets them back, as a test: its editor
 * is the same all along. The focus stays on the value's key, and a day picked leaves the sheet of
 * a date with a time open.
 */
export const EditorStays: Story = {
  render: () => <Demo properties={TIMED} />,
  play: async ({ canvasElement, userEvent, step }) => {
    const page = within(document.body);
    const cellOf = (id: string, name: RegExp) =>
      within(recordIn(canvasElement, id)).getByRole("button", { name });
    await step("cleared and filled again by keys", async () => {
      const key = cellOf("markt", /^Retouren: 15/);
      key.focus();
      await userEvent.keyboard("{Enter}");
      const field = await page.findByRole("textbox", { name: "Retouren" });
      await userEvent.clear(field);
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(key).toHaveAccessibleName(/Retouren hinzufügen/));
      await waitFor(() => expect(key).toHaveFocus());
      await expect(recordIn(canvasElement, "markt")).toContainElement(key);
      await userEvent.keyboard("{Enter}");
      await userEvent.type(await page.findByRole("textbox", { name: "Retouren" }), "7{Enter}");
      await waitFor(() => expect(key).toHaveAccessibleName("Retouren: 7"));
      await waitFor(() => expect(key).toHaveFocus());
    });
    await step("a day picked for a date with a time", async () => {
      await userEvent.click(cellOf("waldsee", /Nächste Lieferung hinzufügen/));
      const dialog = await page.findByRole("dialog");
      await userEvent.click(within(dialog).getByRole("button", { name: "Morgen" }));
      await waitFor(() => expect(cellOf("waldsee", /^Nächste Lieferung: /)).toBeInTheDocument());
      await new Promise((done) => setTimeout(done, 400));
      await expect(dialog).toBeVisible();
      await expect(within(dialog).getByRole("button", { name: "Fertig" })).toBeVisible();
      await userEvent.keyboard("{Escape}");
    });
  },
};

/** The changes of a column end on one line, with details beside them and without, as a test. */
export const ChangesLineUp: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement }) => {
    const ends = [...canvasElement.querySelectorAll('[data-slot="stat-change"]')].map((change) =>
      Math.round(change.getBoundingClientRect().right),
    );
    await expect(ends).toHaveLength(4);
    await expect(new Set(ends).size).toBe(1);
  },
};

/** On a board the keys' sheet stands beside the card, so its other figures stay in sight. */
export const KeyboardOnCards: Story = {
  render: () => <Demo view="board" />,
  play: async ({ canvasElement, userEvent }) => {
    const card = recordIn(canvasElement, "markt");
    recordIn(canvasElement, "bahnhof").focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(card).toHaveFocus();
    const open = await openSheet();
    await expect(within(open).getByText("Nächste Lieferung")).toBeInTheDocument();
    await waitFor(async () => {
      const box = open.getBoundingClientRect();
      const { right, top } = card.getBoundingClientRect();
      await expect(Math.abs(box.left - right - 8)).toBeLessThan(1);
      await expect(Math.abs(box.top - top)).toBeLessThan(1);
    });
  },
};

/** A value the table has scrolled away has no part in the keys' sheet: it would point at nothing. */
export const KeyboardScrolled: Story = {
  render: () => <Demo narrow="scroll" />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    canvas.getByTestId("box").style.width = "26rem";
    const table = canvas.getByRole("grid");
    await waitFor(() => expect(table.scrollWidth).toBeGreaterThan(table.clientWidth));
    recordIn(canvasElement, "wochenmarkt").focus();
    await userEvent.keyboard("{ArrowDown}");
    const open = await openSheet();
    await expect(open).toHaveTextContent("Theke1.284,50 €");
    await expect(open).not.toHaveTextContent("Mit dem zweiten Wagen");
  },
};

/** In the details, as a test: the parts come last, below what the value's change is held against. */
export const DetailsOrder: Story = {
  render: () => <Demo pane="markt" />,
  play: async ({ canvasElement }) => {
    const pane = canvasElement.querySelector('[data-slot="database-view-details"]');
    await expect(pane?.querySelector("[data-value-details]")).toBeNull();
    const words = pane?.textContent ?? "";
    const places = ["412", "Gegenüber dem Dienstag davor", "Vormittags"].map((part) =>
      words.indexOf(part),
    );
    await expect(places).not.toContain(-1);
    await expect(places).toEqual(places.toSorted((a, b) => a - b));
  },
};

/** Shorter than the pointer has to rest. */
const passed = () => new Promise((done) => setTimeout(done, 300));

/**
 * How long the pointer takes, as a test: one that passes over a value opens nothing, one that rests
 * does, and down the column the next value's sheet comes without another rest.
 */
export const PointerRests: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const away = () => userEvent.hover(canvas.getByRole("columnheader", { name: "Titel" }));
    await step("passing over a value opens nothing", async () => {
      await userEvent.hover(valueIn(canvasElement, "markt", "umsatz"));
      await passed();
      await expect(sheet()).toBeNull();
      await away();
      await rested();
      await expect(sheet()).toBeNull();
    });
    await step("down the column, without another rest", async () => {
      await userEvent.hover(valueIn(canvasElement, "markt", "umsatz"));
      await openSheet();
      await userEvent.hover(valueIn(canvasElement, "klinikum", "umsatz"));
      await passed();
      await expect(sheet()).toHaveTextContent("Kiosk im Eingang der Frauenklinik");
      await expect(sheet()).not.toHaveTextContent("Vorbestellt318,20 €");
    });
    await step("Escape takes it, and it stays away until the pointer comes again", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(sheet()).toBeNull());
      await rested();
      await expect(sheet()).toBeNull();
      await away();
      await userEvent.hover(valueIn(canvasElement, "klinikum", "umsatz"));
      await openSheet();
      await away();
      await waitFor(() => expect(sheet()).toBeNull());
    });
  },
};

/** The pointer's sheet goes out of sight with its value too, as a test. */
export const PointerScrolledAway: Story = {
  render: ScrolledAway.render,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.hover(valueIn(canvasElement, "bahnhof", "umsatz"));
    const open = await openSheet();
    await waitFor(() => expect(open).toBeVisible());
    canvas.getByTestId("scroller").scrollTop = 80;
    await waitFor(() => expect(open).not.toBeVisible());
  },
};

/** On a card a pointer opens the one value's sheet, under the value and not beside the card. */
export const PointerOnCards: Story = {
  render: () => <Demo view="board" />,
  play: async ({ canvasElement, userEvent }) => {
    const value = valueIn(canvasElement, "markt", "umsatz");
    await userEvent.hover(value);
    const open = await openSheet();
    await expect(open).toHaveTextContent("Theke1.284,50 €");
    await expect(open).not.toHaveTextContent("Vormittags");
    await waitFor(() =>
      expect(
        Math.abs(open.getBoundingClientRect().top - value.getBoundingClientRect().bottom - 4),
      ).toBeLessThan(2),
    );
  },
};

/**
 * A value that is a key, as a test: the focus on it opens its own details, and they give way to the
 * field that a press opens.
 */
export const OnAKey: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement, userEvent, step }) => {
    const key = within(recordIn(canvasElement, "markt")).getByRole("button", { name: /^Retouren/ });
    await step("the focus on the key opens its details alone", async () => {
      recordIn(canvasElement, "markt").focus();
      await userEvent.tab();
      for (let stop = 0; stop < 8 && document.activeElement !== key; stop++) await userEvent.tab();
      await expect(key).toHaveFocus();
      const open = await openSheet();
      await expect(open).toHaveTextContent("Brezen12");
      await expect(open).not.toHaveTextContent("Vormittags");
    });
    await step("its field takes their place, also under the pointer", async () => {
      await userEvent.keyboard("{Enter}");
      await within(document.body).findByRole("textbox", { name: "Retouren" });
      await waitFor(() => expect(sheet()).toBeNull());
      await userEvent.hover(key);
      await rested();
      await expect(sheet()).toBeNull();
      await userEvent.keyboard("{Escape}");
    });
  },
};
