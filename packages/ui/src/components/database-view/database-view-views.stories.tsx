import { AlertDiamondIcon, Bug01Icon, SmartPhone01Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import { Card, CardBar } from "@/components/card/card";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewSwitch, type DatabaseViewSwitchProps } from "./database-view-switch";
import {
  DatabaseViewFilter,
  DatabaseViewNew,
  DatabaseViewOptions,
  DatabaseViewSearch,
  DatabaseViewSort,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "./database-view-toolbar";
import type {
  DatabaseItem,
  DatabaseProperty,
  DatabaseViewAbilities,
  DatabaseViewConfig,
} from "./types";

// Views made and edited in the browser: the bug reports an app sends (NeatPass), kept by the page
// with their views. „+“ makes a view, each view has a menu, and in a card's bar the views stand
// as a `SectionSelect` in its corner.
const meta = {
  title: "Components/DatabaseViewViews",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 620 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const STATUS: DatabaseProperty = {
  id: "status",
  label: "Status",
  type: "status",
  options: [
    { id: "neu", label: "Neu", color: "gray", phase: "todo" },
    { id: "pruefung", label: "In Prüfung", color: "orange", phase: "doing" },
    { id: "behoben", label: "Behoben", color: "green", phase: "done" },
  ],
};

const SEVERITY: DatabaseProperty = {
  id: "schwere",
  label: "Schwere",
  type: "select",
  icon: AlertDiamondIcon,
  options: [
    { id: "kritisch", label: "Kritisch", color: "red" },
    { id: "hoch", label: "Hoch", color: "orange" },
    { id: "mittel", label: "Mittel", color: "yellow" },
    { id: "niedrig", label: "Niedrig", color: "gray" },
  ],
};

const KIND: DatabaseProperty = {
  id: "art",
  label: "Art",
  type: "select",
  icon: Bug01Icon,
  options: [
    { id: "absturz", label: "Absturz", color: "red" },
    { id: "anzeige", label: "Anzeige", color: "blue" },
    { id: "leistung", label: "Leistung", color: "purple" },
  ],
};

const DEVICE: DatabaseProperty = {
  id: "geraet",
  label: "Gerät",
  type: "text",
  icon: SmartPhone01Icon,
  readOnly: true,
};

const SENT: DatabaseProperty = { id: "gemeldet", label: "Gemeldet", type: "date", readOnly: true };

const PROPERTIES = [STATUS, SEVERITY, KIND, DEVICE, SENT];

const report = (
  id: string,
  title: string,
  status: string,
  schwere: string,
  art: string,
  geraet: string,
  gemeldet: string,
): DatabaseItem => ({ id, title, values: { status, schwere, art, geraet, gemeldet } });

const ITEMS: DatabaseItem[] = [
  report(
    "r1",
    "Pass lässt sich nicht in Wallet laden",
    "neu",
    "kritisch",
    "absturz",
    "iPhone 15",
    "2026-12-12",
  ),
  report(
    "r2",
    "Barcode nach dem Drehen abgeschnitten",
    "pruefung",
    "hoch",
    "anzeige",
    "Pixel 8",
    "2026-12-11",
  ),
  report(
    "r3",
    "Liste lädt beim ersten Start langsam",
    "neu",
    "mittel",
    "leistung",
    "iPhone 12",
    "2026-12-10",
  ),
  report(
    "r4",
    "Dunkles Logo auf dunklem Pass",
    "behoben",
    "niedrig",
    "anzeige",
    "iPad Air",
    "2026-12-08",
  ),
  report(
    "r5",
    "Absturz beim Teilen eines Passes",
    "pruefung",
    "kritisch",
    "absturz",
    "Galaxy S23",
    "2026-12-07",
  ),
  report(
    "r6",
    "Ablaufdatum in falscher Zeitzone",
    "neu",
    "hoch",
    "anzeige",
    "iPhone 15",
    "2026-12-06",
  ),
];

const VIEWS: DatabaseViewConfig[] = [
  {
    id: "alle",
    label: "Alle Berichte",
    type: "list",
    shown: ["status", "schwere", "art", "gemeldet"],
    sort: { property: "gemeldet", direction: "desc" },
  },
  {
    id: "status",
    label: "Nach Status",
    type: "board",
    groupBy: "status",
    shown: ["schwere", "art", "geraet"],
  },
];

const viewsChanged = fn();

type DemoProps = {
  views?: DatabaseViewConfig[];
  can?: DatabaseViewAbilities;
  open?: DatabaseViewSwitchProps["defaultOpen"];
  options?: boolean;
};

/** The reports and their views, both kept by the page, as the hub keeps them. */
function Demo({ views: initial = VIEWS, can, open, options }: DemoProps) {
  const [views, setViews] = useState(initial);
  const [items, setItems] = useState(ITEMS);
  return (
    <DatabaseView
      aria-label="Fehlerberichte"
      properties={PROPERTIES}
      items={items}
      onItemsChange={setItems}
      views={views}
      onViewsChange={(next) => {
        viewsChanged(next);
        setViews(next);
      }}
      can={{ create: false, rename: false, delete: false, ...can }}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch defaultOpen={open} />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewFilter />
        <DatabaseViewSort />
        <DatabaseViewOptions defaultOpen={options} />
        <DatabaseViewSearch />
      </DatabaseViewToolbar>
      <DatabaseViewContent />
    </DatabaseView>
  );
}

/** The views kept by the page: „+“ at the end of the switch makes one, each has its menu. */
export const Default: Story = {
  render: () => <Demo />,
};

/** „+“ open: the new view's name, ready to be typed over, its layout, and „Anlegen“. */
export const NewViewOpen: Story = {
  render: () => <Demo open="new" />,
};

/** A board asked for in the form: what its columns are made of, the view's own grouping first. */
export const NewBoardOpen: Story = {
  render: () => <Demo open="new" views={[VIEWS[1]!, VIEWS[0]!]} />,
};

/** The menu of a view: rename, duplicate, its layout, and delete. */
export const ViewMenuOpen: Story = {
  render: () => <Demo open="menu" />,
};

/** „Ansicht“ open with the view at its foot: rename, duplicate, delete. */
export const OptionsOpen: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 720 } } },
  render: () => <Demo options />,
};

/** A page that keeps views but lets nobody make or edit them: no „+“, no menus. */
export const Fixed: Story = {
  render: () => <Demo can={{ views: false }} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await step("no „+“ and no ⋯", async () => {
      await expect(canvas.queryByRole("button", { name: "Neue Ansicht" })).toBeNull();
      await userEvent.hover(canvas.getByRole("button", { name: "Alle Berichte" }));
      await expect(
        canvasElement.querySelector('[data-slot="database-view-switch-menu-key"]'),
      ).toBeNull();
    });
    await step("F2 renames nothing", async () => {
      canvas.getByRole("button", { name: "Alle Berichte" }).focus();
      await userEvent.keyboard("{F2}");
      await expect(within(document.body).queryByRole("dialog")).toBeNull();
    });
  },
};

const body = () => within(document.body);

/** „+“, a name, a board grouped by „Schwere“, Enter: a new view, shown at once. */
export const AddView: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    viewsChanged.mockClear();
    await step("„+“ opens the form, the name selected", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Neue Ansicht" }));
      const form = await body().findByRole("dialog", { name: "Neue Ansicht" });
      const name = within(form).getByRole("textbox", { name: "Name" });
      await waitFor(() => expect(name).toHaveFocus());
      await expect(name).toHaveValue("Neue Ansicht");
    });
    const form = body().getByRole("dialog", { name: "Neue Ansicht" });
    await step("typing replaces the name", async () => {
      await userEvent.keyboard("Kritische Berichte");
      await expect(within(form).getByRole("textbox", { name: "Name" })).toHaveValue(
        "Kritische Berichte",
      );
    });
    await step("a board asks what its columns are made of", async () => {
      await expect(within(form).queryByRole("combobox", { name: "Gruppieren nach" })).toBeNull();
      await userEvent.click(within(form).getByRole("combobox", { name: "Darstellung" }));
      await userEvent.click(await body().findByRole("option", { name: "Board" }));
      const group = await within(form).findByRole("combobox", { name: "Gruppieren nach" });
      await userEvent.click(group);
      await userEvent.click(await body().findByRole("option", { name: "Schwere" }));
      await waitFor(() => expect(group).toHaveTextContent("Schwere"));
    });
    await step("„Anlegen“ makes it, and it is shown", async () => {
      await userEvent.click(within(form).getByRole("button", { name: "Anlegen" }));
      await waitFor(() => expect(body().queryByRole("dialog")).toBeNull());
      const segment = canvas.getByRole("button", { name: "Kritische Berichte" });
      await expect(segment).toHaveAttribute("aria-pressed", "true");
      await expect(canvasElement.querySelector('[data-slot="database-view"]')).toHaveAttribute(
        "data-view",
        "board",
      );
      await expect(canvasElement.querySelector('[data-board-column="kritisch"]')).not.toBeNull();
    });
    await step(
      "the page is handed the new view, with the filters and sort it started from",
      async () => {
        const views = viewsChanged.mock.lastCall?.[0] as DatabaseViewConfig[];
        await expect(views.map((view) => view.label)).toEqual([
          "Alle Berichte",
          "Nach Status",
          "Kritische Berichte",
        ]);
        await expect(views[2]).toMatchObject({
          type: "board",
          groupBy: "schwere",
          sort: { property: "gemeldet", direction: "desc" },
        });
      },
    );
  },
};

/** „+“, a name, „Tabelle“, Enter: the reports as a table, the new view shown. */
export const AddTable: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await step("the form offers the layouts in a select", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Neue Ansicht" }));
      const form = await body().findByRole("dialog", { name: "Neue Ansicht" });
      await waitFor(() =>
        expect(within(form).getByRole("textbox", { name: "Name" })).toHaveFocus(),
      );
      await userEvent.keyboard("Tabelle der Berichte");
      await userEvent.click(within(form).getByRole("combobox", { name: "Darstellung" }));
      for (const name of ["Liste", "Board", "Tabelle", "Kalender"]) {
        // In the list as it opens; it fades in, so it is not asked whether it shows yet.
        await expect(await body().findByRole("option", { name })).toBeInTheDocument();
      }
      await userEvent.click(body().getByRole("option", { name: "Tabelle" }));
      await expect(within(form).queryByRole("combobox", { name: "Gruppieren nach" })).toBeNull();
    });
    await step("„Anlegen“ makes it, and the table is shown", async () => {
      const form = body().getByRole("dialog", { name: "Neue Ansicht" });
      await userEvent.click(within(form).getByRole("button", { name: "Anlegen" }));
      await waitFor(() => expect(body().queryByRole("dialog")).toBeNull());
      await expect(canvas.getByRole("button", { name: "Tabelle der Berichte" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(canvasElement.querySelector('[data-slot="database-view"]')).toHaveAttribute(
        "data-view",
        "table",
      );
    });
  },
};

/** The reports as a table, the view the page keeps a column's width with. */
const TABLE: DatabaseViewConfig = {
  id: "tabelle",
  label: "Tabelle",
  type: "table",
  shown: ["status", "schwere", "geraet", "gemeldet"],
};

/**
 * As a test: two properties the page does not hand in right now („sprache“, „region“) keep their
 * places in the view through every change to what it shows, and so do a filter and a width by one.
 */
export const AbsentColumns: Story = {
  render: () => (
    <Demo
      views={[
        {
          id: "tabelle",
          label: "Tabelle",
          type: "table",
          shown: ["sprache", "status", "region", "art", "gemeldet"],
          filters: [{ property: "region", values: ["sued"] }],
          widths: { region: 180 },
        },
      ]}
    />
  ),
  play: async ({ canvas, userEvent, step }) => {
    const kept = () => viewsChanged.mock.lastCall?.[0] as DatabaseViewConfig[];
    const openOptions = async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Ansicht" }));
      return body().findByRole("menu");
    };
    const toggle = async (name: string) => {
      const menu = await openOptions();
      await userEvent.click(within(menu).getByRole("menuitemcheckbox", { name }));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body().queryByRole("menu")).toBeNull());
    };

    await step("hidden from the column's own menu", async () => {
      await userEvent.click(
        within(canvas.getByRole("columnheader", { name: "Status" })).getByRole("button"),
      );
      const menu = await body().findByRole("menu");
      await userEvent.click(within(menu).getByRole("menuitem", { name: "Eigenschaft ausblenden" }));
      await expect(kept()[0]?.shown).toEqual(["sprache", "region", "art", "gemeldet"]);
      await waitFor(() => expect(body().queryByRole("menu")).toBeNull());
    });

    await step("hidden and shown from the view's options", async () => {
      await toggle("Art");
      await expect(kept()[0]?.shown).toEqual(["sprache", "region", "gemeldet"]);
      await toggle("Schwere");
      await toggle("Gerät");
      await expect(kept()[0]?.shown).toEqual([
        "schwere",
        "geraet",
        "sprache",
        "region",
        "gemeldet",
      ]);
    });

    await step("in a copy of the view, with its filter and its width", async () => {
      const menu = await openOptions();
      await userEvent.click(within(menu).getByRole("menuitem", { name: "Duplizieren" }));
      const copy = kept()[1];
      await expect(copy?.shown).toEqual(kept()[0]?.shown);
      await expect(copy?.filters).toEqual([{ property: "region", values: ["sued"] }]);
      await expect(copy?.widths).toEqual({ region: 180 });
    });
  },
};

const mouse = { pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, isPrimary: true };

/**
 * A column's edge pulled with the mouse, as a test: the column follows on every move while the
 * page hears nothing, and gets the view with its `widths` once, when the edge is let go. Escape
 * puts a pulled column back. A double click fits the column, a second one gives it back.
 */
export const ResizeColumn: Story = {
  render: () => <Demo views={[TABLE, ...VIEWS]} />,
  play: async ({ canvasElement, userEvent, step }) => {
    viewsChanged.mockClear();
    const table = canvasElement.querySelector<HTMLElement>('[data-slot="database-view-table"]');
    if (!table) throw new Error("the story shows no table");
    const edge = within(table).getByRole("separator", { name: "Breite der Spalte „Titel“" });
    const drawn = () =>
      within(table).getByRole("columnheader", { name: "Titel" }).getBoundingClientRect().width;
    const kept = () => (viewsChanged.mock.lastCall?.[0] as DatabaseViewConfig[])[0]?.widths;
    const start = drawn();
    const at = edge.getBoundingClientRect();
    const press = { ...mouse, clientX: at.left + at.width / 2, clientY: at.top + at.height / 2 };
    const pulledBy = (dx: number) =>
      fireEvent.pointerMove(edge, { ...press, clientX: press.clientX + dx });

    await step("a press that does not travel changes nothing", async () => {
      await fireEvent.pointerDown(edge, press);
      await pulledBy(-2);
      await fireEvent.pointerUp(edge, { ...press, buttons: 0 });
      await expect(edge).not.toHaveAttribute("data-dragging");
      await expect(drawn()).toBe(start);
      await expect(viewsChanged).not.toHaveBeenCalled();
    });

    await step(
      "pulled, the column follows every move, and the page hears nothing yet",
      async () => {
        await fireEvent.pointerDown(edge, press);
        for (const dx of [-20, -40, -60]) {
          await pulledBy(dx);
          await expect(Math.abs(drawn() - (start + dx))).toBeLessThanOrEqual(1);
        }
        await expect(edge).toHaveAttribute("data-dragging");
        await expect(viewsChanged).not.toHaveBeenCalled();
      },
    );

    await step("it stops at the column's least", async () => {
      await pulledBy(-2000);
      await expect(Math.abs(drawn() - 160)).toBeLessThanOrEqual(1);
      await expect(viewsChanged).not.toHaveBeenCalled();
    });

    await step("let go, the view is handed over once, with the width", async () => {
      await fireEvent.pointerUp(edge, { ...press, clientX: press.clientX - 2000, buttons: 0 });
      await waitFor(() => expect(viewsChanged).toHaveBeenCalledTimes(1));
      await expect(kept()).toEqual({ title: 160 });
      await expect(edge).not.toHaveAttribute("data-dragging");
      await expect(edge).toHaveAttribute("aria-valuenow", "160");
      await expect(Math.abs(drawn() - 160)).toBeLessThanOrEqual(1);
      // The other views keep none.
      const views = viewsChanged.mock.lastCall?.[0] as DatabaseViewConfig[];
      await expect(views.slice(1).every((view) => view.widths === undefined)).toBe(true);
    });

    await step("Escape puts a pulled column back, and the page hears nothing", async () => {
      const from = edge.getBoundingClientRect();
      const again = { ...press, clientX: from.left + from.width / 2 };
      await fireEvent.pointerDown(edge, again);
      await fireEvent.pointerMove(edge, { ...again, clientX: again.clientX + 80 });
      await expect(Math.abs(drawn() - 240)).toBeLessThanOrEqual(1);
      edge.focus();
      await userEvent.keyboard("{Escape}");
      await expect(edge).not.toHaveAttribute("data-dragging");
      await expect(Math.abs(drawn() - 160)).toBeLessThanOrEqual(1);
      await fireEvent.pointerUp(edge, { ...again, buttons: 0 });
      await expect(viewsChanged).toHaveBeenCalledTimes(1);
    });

    await step("a double click fits the column to its longest title", async () => {
      await userEvent.dblClick(edge);
      await waitFor(() => expect(viewsChanged).toHaveBeenCalledTimes(2));
      const fitted = kept()?.title ?? 0;
      await expect(fitted).toBeGreaterThanOrEqual(160);
      await waitFor(() => expect(Math.abs(drawn() - fitted)).toBeLessThanOrEqual(1));
      for (const title of table.querySelectorAll<HTMLElement>(
        '[data-slot="database-view-title"]',
      )) {
        await expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth + 1);
      }
    });

    await step("a second double click gives the column back to its automatic width", async () => {
      await userEvent.dblClick(edge);
      await waitFor(() => expect(viewsChanged).toHaveBeenCalledTimes(3));
      await expect(kept()).toEqual({});
      await expect(edge).toHaveAttribute("aria-valuetext", "Automatisch");
      await waitFor(() => expect(Math.abs(drawn() - start)).toBeLessThanOrEqual(1));
    });
  },
};

/** F2 on a view renames it in a popover; its menu duplicates it. */
export const RenameAndDuplicate: Story = {
  render: () => <Demo />,
  play: async ({ canvas, userEvent, step }) => {
    await step("F2 opens the name, Enter keeps the new one", async () => {
      canvas.getByRole("button", { name: "Nach Status" }).focus();
      await userEvent.keyboard("{F2}");
      const form = await body().findByRole("dialog", { name: "Ansicht umbenennen" });
      const name = within(form).getByRole("textbox", { name: "Name" });
      await waitFor(() => expect(name).toHaveFocus());
      await userEvent.keyboard("Tafel{Enter}");
      await waitFor(() => expect(body().queryByRole("dialog")).toBeNull());
      await expect(canvas.getByRole("button", { name: "Tafel" })).toHaveFocus();
    });
    await step("Escape keeps the old name", async () => {
      await userEvent.keyboard("{F2}");
      await body().findByRole("dialog", { name: "Ansicht umbenennen" });
      await userEvent.keyboard("Weg{Escape}");
      await waitFor(() => expect(body().queryByRole("dialog")).toBeNull());
      await expect(canvas.getByRole("button", { name: "Tafel" })).toBeVisible();
    });
    await step("the context menu duplicates it, and the copy is shown", async () => {
      await userEvent.pointer({
        keys: "[MouseRight]",
        target: canvas.getByRole("button", { name: "Tafel" }),
      });
      const menu = await body().findByRole("menu", { name: "Ansicht „Tafel“" });
      await userEvent.click(within(menu).getByRole("menuitem", { name: "Duplizieren" }));
      const copy = await canvas.findByRole("button", { name: "Tafel (Kopie)" });
      await expect(copy).toHaveAttribute("aria-pressed", "true");
    });
  },
};

/** Deleting views down to the last: the view shown goes to its neighbour; the last one stays. */
export const DeleteToLast: Story = {
  render: () => (
    <Demo
      views={[
        ...VIEWS,
        {
          id: "kritisch",
          label: "Kritisch",
          type: "list",
          filters: [{ property: "schwere", values: ["kritisch"] }],
        },
      ]}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const menuKey = () =>
      canvasElement.querySelector<HTMLElement>('[data-slot="database-view-switch-menu-key"]');
    /** A press on a view's ⋯, as a browser sends it: to the segment, where the ⋯ is drawn. */
    const pressMenuKey = async (name: string) => {
      const segment = canvas.getByRole("button", { name });
      await userEvent.hover(segment);
      await waitFor(() => expect(menuKey()).not.toBeNull());
      const box = menuKey()!.getBoundingClientRect();
      await userEvent.pointer({
        keys: "[MouseLeft]",
        target: segment,
        coords: { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 },
      });
      return body().findByRole("menu", { name: `Ansicht „${name}“` });
    };
    const remove = async (name: string) => {
      const menu = await pressMenuKey(name);
      await userEvent.click(within(menu).getByRole("menuitem", { name: "Löschen" }));
      await waitFor(() => expect(canvas.queryByRole("button", { name })).toBeNull());
    };
    await step("the view shown, deleted, gives way to its neighbour after it", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Nach Status" }));
      await remove("Nach Status");
      await expect(canvas.getByRole("button", { name: "Kritisch" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
    await step("another view, deleted, leaves the one shown", async () => {
      await remove("Alle Berichte");
      await expect(canvas.getByRole("button", { name: "Kritisch" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      // Its segment is gone: the focus goes to the view shown, not to the page.
      await waitFor(() => expect(canvas.getByRole("button", { name: "Kritisch" })).toHaveFocus());
    });
    await step("the last view refuses „Löschen“ and says why", async () => {
      const menu = await pressMenuKey("Kritisch");
      const item = within(menu).getByRole("menuitem", { name: /Löschen/ });
      await expect(item).toHaveAttribute("aria-disabled", "true");
      await expect(item).toHaveTextContent("Eine Ansicht bleibt immer.");
      await userEvent.keyboard("{Escape}");
    });
  },
};

/** The views in the corner of a card's bar, as the hub's inbox shows them. */
function CornerDemo({ open }: { open?: DatabaseViewSwitchProps["defaultOpen"] }) {
  const [views, setViews] = useState(VIEWS);
  return (
    <DatabaseView
      aria-label="Fehlerberichte"
      properties={PROPERTIES}
      defaultItems={ITEMS}
      views={views}
      onViewsChange={setViews}
      can={{ create: false, rename: false, delete: false }}
    >
      <Card className="overflow-hidden">
        <CardBar>
          <DatabaseViewSwitch variant="corner" defaultOpen={open} />
          <div className="flex items-center gap-1">
            <DatabaseViewFilter />
            <DatabaseViewSort />
            <DatabaseViewOptions />
          </div>
        </CardBar>
        <div className="p-3">
          <DatabaseViewContent />
        </div>
      </Card>
    </DatabaseView>
  );
}

/** The view shown, as a quiet label in the corner of the card's bar. */
export const Corner: Story = {
  render: () => <CornerDemo />,
};

/** The corner's list: every view, „Neue Ansicht“ at its foot. */
export const CornerOpen: Story = {
  render: () => <CornerDemo open="menu" />,
};

/** From the corner's list: „Neue Ansicht“ opens the same form, and the view made is shown. */
export const CornerNewView: Story = {
  render: () => <CornerDemo />,
  play: async ({ canvas, userEvent, step }) => {
    await step("the list holds the views and „Neue Ansicht“", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /^Ansichten:/ }));
      const list = await body().findByRole("menu", { name: "Ansichten" });
      await expect(within(list).getAllByRole("menuitemradio")).toHaveLength(2);
      await userEvent.click(within(list).getByRole("menuitem", { name: "Neue Ansicht" }));
    });
    await step("the form takes the focus; Enter makes a list", async () => {
      const form = await body().findByRole("dialog", { name: "Neue Ansicht" });
      const name = within(form).getByRole("textbox", { name: "Name" });
      await waitFor(() => expect(name).toHaveFocus());
      await userEvent.keyboard("Neueste{Enter}");
      await waitFor(() => expect(body().queryByRole("dialog")).toBeNull());
      await expect(canvas.getByRole("button", { name: /^Ansichten:/ })).toHaveTextContent(
        "Neueste",
      );
    });
  },
};

/** A page that shows views but keeps none: the switch as it always was, no „+“. */
export const NotKept: Story = {
  render: () => (
    <DatabaseView
      aria-label="Fehlerberichte"
      properties={PROPERTIES}
      defaultItems={ITEMS}
      views={VIEWS}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewNew />
      </DatabaseViewToolbar>
      <DatabaseViewContent />
    </DatabaseView>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Neue Ansicht" })).toBeNull();
  },
};

/** Six views of the reports: more than a phone is wide. */
const SIX_VIEWS: DatabaseViewConfig[] = [
  ...VIEWS,
  { id: "schwere", label: "Nach Schwere", type: "board", groupBy: "schwere", shown: ["status"] },
  { id: "offen", label: "Offene", type: "list", shown: ["schwere", "gemeldet"] },
  { id: "abstuerze", label: "Abstürze", type: "table", shown: ["status", "geraet"] },
  {
    id: "gemeldet",
    label: "Nach Datum",
    type: "calendar",
    calendar: { date: "gemeldet" },
    shown: ["schwere"],
  },
];

/** The day the six views are looked at, so that their calendar draws the same every day. */
const TODAY = "2026-12-14";
const NOW = "2026-12-14T10:40";

/** The same reports with the view shown, the views kept by the page or not. */
function ManyViews({
  view,
  kept = true,
  label = "Fehlerberichte",
}: {
  view: string;
  kept?: boolean;
  label?: string;
}) {
  const [views, setViews] = useState(SIX_VIEWS);
  return (
    <DatabaseView
      aria-label={label}
      properties={PROPERTIES}
      defaultItems={ITEMS}
      views={views}
      onViewsChange={kept ? setViews : undefined}
      defaultView={view}
      today={TODAY}
      now={NOW}
      can={{ create: false, rename: false, delete: false }}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewFilter />
        <DatabaseViewSort />
        <DatabaseViewOptions />
        <DatabaseViewSearch />
      </DatabaseViewToolbar>
      <DatabaseViewContent />
    </DatabaseView>
  );
}

const phone = { visual: { viewport: { width: 390, height: 620 } } };

/** Six views on a phone: the switch scrolls inside itself, its edge fades, „+“ keeps its place. */
export const SixViewsPhone: Story = {
  parameters: phone,
  render: () => <ManyViews view="alle" />,
};

/** One from the middle is shown: it is in sight, and both edges fade. */
export const SixViewsPhoneMiddle: Story = {
  parameters: phone,
  render: () => <ManyViews view="offen" />,
};

/** The last one shown, on a page that keeps no views. */
export const SixViewsPhoneNotKept: Story = {
  parameters: phone,
  render: () => <ManyViews view="gemeldet" kept={false} />,
};

/** Six views in a phone's window, as a test: with the views kept by the page, and without. */
export const SixViewsReached: Story = {
  globals: { viewport: { value: "own", isRotated: false } },
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: { own: { name: "own", styles: { width: "390px", height: "900px" } } },
    },
  },
  render: () => (
    <div className="flex flex-col gap-10 px-4">
      <div data-testid="kept">
        <ManyViews view="offen" />
      </div>
      <div data-testid="shown">
        <ManyViews view="gemeldet" kept={false} label="Fehlerberichte, nur gezeigt" />
      </div>
    </div>
  ),
  play: async ({ canvas, step, userEvent }) => {
    await expect(window.innerWidth).toBe(390);
    for (const [place, first] of [
      ["kept", "Offene"],
      ["shown", "Nach Datum"],
    ] as const) {
      const host = canvas.getByTestId(place);
      const control = within(host).getByRole("group", { name: "Ansichten" });
      const segments = within(control)
        .getAllByRole("button")
        .filter((segment) => segment.dataset.slot === "segment");
      const row = control.closest<HTMLElement>("[data-scroll-fade]")!;
      const named = (name: string) => within(control).getByRole("button", { name });
      /** Whole in the row, clear of an edge that fades. */
      const inSight = (segment: HTMLElement) =>
        waitFor(async () => {
          const seen = row.getBoundingClientRect();
          const box = segment.getBoundingClientRect();
          const faded = row.dataset.overflow ?? "";
          await expect(box.left).toBeGreaterThanOrEqual(
            seen.left + (faded.includes("start") ? 39 : 0),
          );
          await expect(box.right).toBeLessThanOrEqual(
            seen.right - (faded.includes("end") ? 39 : 0),
          );
        });
      await step(`${place}: only the switch scrolls sideways`, async () => {
        await expect(segments).toHaveLength(6);
        const page = document.scrollingElement!;
        await expect(page.scrollWidth).toBe(page.clientWidth);
        await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
        await expect(
          [...host.querySelectorAll('[data-slot^="database-view-toolbar"]')].filter(
            (part) => part.scrollWidth > part.clientWidth + 8,
          ),
        ).toEqual([]);
        // A finger's pull moves the row; where the views fit it is the thumb's.
        await expect(getComputedStyle(control).touchAction).toBe("auto");
      });
      await step(`${place}: the view shown is in sight from the start`, async () => {
        await expect(named(first)).toHaveAttribute("aria-pressed", "true");
        await inSight(named(first));
      });
      await step(`${place}: the arrows bring each view into sight`, async () => {
        segments[0]?.focus();
        await inSight(segments[0]!);
        for (const segment of segments.slice(1)) {
          await userEvent.keyboard("{ArrowRight}");
          await expect(segment).toHaveFocus();
          await inSight(segment);
        }
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(segments[5]).toHaveAttribute("aria-pressed", "true"));
      });
      await step(`${place}: a view pressed at the edge comes whole into sight`, async () => {
        row.scrollTo({ left: 0, behavior: "instant" });
        await userEvent.click(named("Nach Status"));
        await inSight(named("Nach Status"));
      });
    }
    await step("a narrower window keeps the view shown in sight", async () => {
      const host = canvas.getByTestId("kept");
      await userEvent.click(within(host).getByRole("button", { name: "Abstürze" }));
      host.style.width = "280px";
      const shown = within(host).getByRole("button", { name: "Abstürze" });
      const row = shown.closest<HTMLElement>("[data-scroll-fade]")!;
      await waitFor(async () => {
        await expect(row.clientWidth).toBeLessThan(280);
        await expect(shown.getBoundingClientRect().left).toBeGreaterThanOrEqual(
          row.getBoundingClientRect().left,
        );
        await expect(shown.getBoundingClientRect().right).toBeLessThanOrEqual(
          row.getBoundingClientRect().right,
        );
      });
    });
    await step("a view made is shown and in sight, and „+“ was never out of it", async () => {
      const host = canvas.getByTestId("kept");
      const add = within(host).getByRole("button", { name: "Neue Ansicht" });
      await expect(add.getBoundingClientRect().right).toBeLessThanOrEqual(
        host.getBoundingClientRect().right,
      );
      await userEvent.click(add);
      const name = await body().findByRole("textbox", { name: "Name" });
      await waitFor(() => expect(name).toHaveFocus());
      await userEvent.keyboard("Diese Woche{Enter}");
      const made = await within(host).findByRole("button", { name: "Diese Woche" });
      const row = made.closest<HTMLElement>("[data-scroll-fade]")!;
      await waitFor(() =>
        expect(made.getBoundingClientRect().right).toBeLessThanOrEqual(
          row.getBoundingClientRect().right,
        ),
      );
    });
  },
};
