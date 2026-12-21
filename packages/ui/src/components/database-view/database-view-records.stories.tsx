import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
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
import type { DatabaseNewStart } from "./new-record";
import { ORIGIN, PROFILE_PROPERTIES, PROFILE_VIEWS, PROFILES } from "./story-agents";
import { placed, ProfileDialog } from "./story-profile-dialog";
import type {
  DatabaseChange,
  DatabaseItem,
  DatabaseProperty,
  DatabaseViewAbilities,
  DatabaseViewConfig,
} from "./types";

// Records a view keeps per record: what each one takes (#411), and a „Neu“ that hands the start
// to the page's own dialog (#420).
const meta = {
  title: "Components/DatabaseViewRecords",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 760 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

// ---------------------------------------------------------------------------------------------
// Abilities per record: the office's workflows, some seeded by the system and never deleted.

const WORKFLOW_STATUS: DatabaseProperty = {
  id: "status",
  label: "Status",
  type: "status",
  options: [
    { id: "entwurf", label: "Entwurf", color: "gray", phase: "todo" },
    { id: "aktiv", label: "Aktiv", color: "green", phase: "done" },
    { id: "pausiert", label: "Pausiert", color: "yellow", phase: "doing" },
  ],
};

const WORKFLOW_PROPERTIES: DatabaseProperty[] = [
  ORIGIN,
  WORKFLOW_STATUS,
  { id: "ausloeser", label: "Auslöser", type: "text" },
  { id: "zuletzt", label: "Zuletzt gelaufen", type: "date" },
];

const workflow = (
  id: string,
  title: string,
  herkunft: string,
  status: string,
  ausloeser: string,
  zuletzt: string | null,
): DatabaseItem => ({ id, title, values: { herkunft, status, ausloeser, zuletzt } });

const WORKFLOWS: DatabaseItem[] = [
  workflow("w1", "Postfach sortieren", "system", "aktiv", "Jeden Morgen um 7:00", "2026-12-21"),
  workflow("w2", "Belege abgleichen", "system", "aktiv", "Bei einem neuen Beleg", "2026-12-20"),
  workflow("w3", "Wochenbericht senden", "system", "pausiert", "Freitags um 16:00", "2026-12-18"),
  workflow(
    "w4",
    "Angebote nachfassen",
    "eigen",
    "aktiv",
    "Drei Tage nach dem Angebot",
    "2026-12-19",
  ),
  workflow("w5", "Rechnungen ablegen", "eigen", "aktiv", "Bei einer neuen Rechnung", "2026-12-21"),
  workflow("w6", "Termine bestätigen", "eigen", "entwurf", "Am Vortag um 18:00", null),
];

const WORKFLOW_VIEWS: DatabaseViewConfig[] = [
  { id: "herkunft", label: "Nach Herkunft", type: "list", groupBy: "herkunft" },
  { id: "tabelle", label: "Tabelle", type: "table" },
];

/** What the system seeds stays: it is neither renamed nor deleted, only switched on and off. */
const ownOnly = (item: DatabaseItem) => item.values.herkunft !== "system";
const WORKFLOW_ABILITIES: DatabaseViewAbilities = { delete: ownOnly, rename: ownOnly };

const changes = fn();

function Workflows({ selected }: { selected?: readonly string[] }) {
  const [items, setItems] = useState(WORKFLOWS);
  return (
    <DatabaseView
      aria-label="Workflows"
      properties={WORKFLOW_PROPERTIES}
      items={items}
      onItemsChange={(next, change) => {
        changes(change);
        setItems(next);
      }}
      views={WORKFLOW_VIEWS}
      defaultSelected={selected}
      newLabel="Neuer Workflow"
      // Inline, as a page writes it: a new test on every render.
      can={{ ...WORKFLOW_ABILITIES, delete: (item) => ownOnly(item) }}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewFilter />
        <DatabaseViewSort />
        <DatabaseViewOptions />
        <DatabaseViewSearch />
        <DatabaseViewNew />
      </DatabaseViewToolbar>
      <DatabaseViewContent />
      <DatabaseViewSelectionBar />
    </DatabaseView>
  );
}

/**
 * Workflows the system seeds stand among the office's own. A system one offers neither
 * „Umbenennen“ nor „Löschen“; with one of them among the chosen, the bar deletes only the others
 * and says how many of how many.
 */
export const SystemRecords: Story = {
  render: () => <Workflows selected={["w2", "w4", "w5"]} />,
};

/** On a phone: the bar's key says it in its tooltip and name. */
export const SystemRecordsPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Workflows selected={["w2", "w4", "w5"]} />,
};

/** The menu of a system row leaves Delete out; the bar deletes only what it may. */
export const SystemRecordsKeys: Story = {
  render: () => <Workflows selected={["w2", "w4", "w5"]} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    changes.mockClear();
    const body = within(document.body);
    const announcer = () => canvasElement.querySelector('[data-slot="database-view-announcer"]');
    await step("the bar offers to delete two of the three chosen", async () => {
      await body.findByRole("button", { name: "2 von 3 löschen" });
    });
    await step("it deletes only the office's own, and keeps the system one chosen", async () => {
      await userEvent.click(body.getByRole("button", { name: "2 von 3 löschen" }));
      await waitFor(() => expect(changes).toHaveBeenCalled());
      const change = changes.mock.calls.at(-1)?.[0] as DatabaseChange;
      await expect(change).toEqual({ type: "delete", ids: ["w4", "w5"] });
      await waitFor(() =>
        expect(announcer()).toHaveTextContent(
          "2 Einträge gelöscht. 1 Eintrag bleibt, er kann nicht gelöscht werden.",
        ),
      );
      // The rows that go fade out first.
      await waitFor(() =>
        expect(canvas.queryByRole("row", { name: "Angebote nachfassen" })).toBeNull(),
      );
      await expect(canvas.getByRole("row", { name: "Belege abgleichen" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      // One chosen, which may not go: the bar has no key for it.
      const bar = document.querySelector<HTMLElement>('[data-slot="action-bar"]');
      await expect(bar).toHaveAttribute("data-open");
      await expect(
        within(bar ?? document.body).queryByRole("button", { name: /löschen/ }),
      ).toBeNull();
    });
    await step("a system row's menu leaves out „Umbenennen“ and „Löschen“", async () => {
      const row = canvas.getByRole("row", { name: "Postfach sortieren" });
      await userEvent.hover(row);
      await userEvent.click(within(row).getByRole("button", { name: "Weitere Aktionen" }));
      const menu = await body.findByRole("menu");
      await expect(within(menu).getByRole("menuitem", { name: "Duplizieren" })).toBeInTheDocument();
      await expect(within(menu).queryByRole("menuitem", { name: "Umbenennen" })).toBeNull();
      await expect(within(menu).queryByRole("menuitem", { name: "Löschen" })).toBeNull();
      await userEvent.keyboard("{Escape}");
      // Gone before the next menu is looked for, not only closing.
      await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    });
    await step("F2 renames no system row, and one of the office's own", async () => {
      const system = canvas.getByRole("row", { name: "Wochenbericht senden" });
      system.focus();
      await userEvent.keyboard("{F2}");
      await expect(within(system).queryByRole("textbox")).toBeNull();
      const own = canvas.getByRole("row", { name: "Termine bestätigen" });
      own.focus();
      await userEvent.keyboard("{F2}");
      await expect(await within(own).findByRole("textbox")).toBeVisible();
      await userEvent.keyboard("{Escape}");
    });
    await step("an own row's menu offers „Löschen“", async () => {
      const row = canvas.getByRole("row", { name: "Termine bestätigen" });
      await userEvent.hover(row);
      await userEvent.click(within(row).getByRole("button", { name: "Weitere Aktionen" }));
      const menu = await body.findByRole("menu");
      await expect(within(menu).getByRole("menuitem", { name: "Löschen" })).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
    });
  },
};

const locks = fn();

/**
 * A page whose test reads its own state: a workflow it locks (here by its own key above the
 * view) is not deleted from then on. The test is written inline, a new one on every render.
 */
function LockingPage() {
  const [items, setItems] = useState(WORKFLOWS);
  const [locked, setLocked] = useState<ReadonlySet<string>>(() => new Set());
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button
          size="sm"
          onClick={() => {
            locks("w5");
            setLocked((now) => new Set(now).add("w5"));
          }}
        >
          „Rechnungen ablegen“ sperren
        </Button>
      </div>
      <DatabaseView
        aria-label="Workflows"
        properties={WORKFLOW_PROPERTIES}
        items={items}
        onItemsChange={(next, change) => {
          changes(change);
          setItems(next);
        }}
        views={WORKFLOW_VIEWS}
        defaultSelected={["w4", "w5"]}
        can={{ delete: (item) => !locked.has(item.id) }}
      >
        <DatabaseViewContent />
        <DatabaseViewSelectionBar />
      </DatabaseView>
    </div>
  );
}

/** Locked while chosen: the bar offers at once to delete one of two, and deletes that one. */
export const LockedByPage: Story = {
  render: () => <LockingPage />,
  play: async ({ canvas, step }) => {
    changes.mockClear();
    const body = within(document.body);
    await step("both chosen may go", async () => {
      await body.findByRole("button", { name: "Löschen" });
    });
    await step("the page locks one: the bar asks its new test", async () => {
      // A click, not a press: a press beside the view would be one beside what is chosen.
      await fireEvent.click(canvas.getByRole("button", { name: "„Rechnungen ablegen“ sperren" }));
      await expect(locks).toHaveBeenCalled();
      await body.findByRole("button", { name: "1 von 2 löschen" });
    });
    await step("and deletes only the other", async () => {
      await fireEvent.click(body.getByRole("button", { name: "1 von 2 löschen" }));
      await waitFor(() => expect(changes).toHaveBeenCalled());
      await expect(changes.mock.calls.at(-1)?.[0]).toEqual({ type: "delete", ids: ["w4"] });
    });
  },
};

// ---------------------------------------------------------------------------------------------
// „Neu“ as the page's action: a profile needs its model before it exists.

const created = fn();

function Profiles({
  view = "modell",
  opened = null,
}: {
  view?: string;
  /** The dialog stands open from the start, for the still. */
  opened?: DatabaseNewStart | null;
}) {
  const [items, setItems] = useState(PROFILES);
  const [start, setStart] = useState<DatabaseNewStart | null>(opened);
  const [made, setMade] = useState(0);
  const views: DatabaseViewConfig[] = [
    { id: "modell", label: "Nach Modell", type: "board", groupBy: "modell", shown: ["werkzeuge"] },
    ...PROFILE_VIEWS,
  ];
  return (
    <>
      <DatabaseView
        aria-label="Profile"
        properties={PROFILE_PROPERTIES}
        items={items}
        onItemsChange={(next) => setItems(next)}
        views={views}
        defaultView={view}
        newItemValues={{ herkunft: "eigen" }}
        newLabel="Neues Profil"
        onCreate={(next) => {
          created(next);
          setStart(next);
        }}
      >
        <DatabaseViewToolbar>
          <DatabaseViewSwitch />
          <DatabaseViewToolbarSpacer />
          <DatabaseViewFilter />
          <DatabaseViewSort />
          <DatabaseViewOptions />
          <DatabaseViewSearch />
          <DatabaseViewNew />
        </DatabaseViewToolbar>
        <DatabaseViewContent />
      </DatabaseView>
      <ProfileDialog
        start={start}
        serial={made}
        onClose={() => setStart(null)}
        onMade={(item, from) => {
          setItems((now) => placed(now, item, from));
          setMade((count) => count + 1);
          setStart(null);
        }}
      />
    </>
  );
}

/**
 * Profiles made in the page's dialog: every „Neues Profil“ (the toolbar, a column's „+“ and
 * foot) hands the dialog the column's model, and the profile stands where it was asked for once
 * it is made. No title field opens in the board.
 */
export const NewAsDialog: Story = {
  render: () => <Profiles />,
};

/** The dialog a column's „Neues Profil“ opened, with that column's model. */
export const NewAsDialogOpen: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 760 }, clip: "viewport" } },
  render: () => (
    <Profiles
      opened={{
        values: { herkunft: "eigen", modell: "gruendlich" },
        place: { after: "p5", before: null, index: 2 },
      }}
    />
  ),
};

/** The list of profiles says the page's word at its foot and in its empty view. */
export const NewAsDialogList: Story = {
  render: () => <Profiles view="alle" />,
};

/** A column's „+“ calls the page with its model, opens no title field, and the dialog adds it. */
export const NewAsDialogKeys: Story = {
  render: () => <Profiles />,
  play: async ({ canvasElement, userEvent, step }) => {
    created.mockClear();
    const body = within(document.body);
    const column = (key: string) => {
      const found = canvasElement.querySelector<HTMLElement>(`[data-board-column="${key}"]`);
      if (!found) throw new Error(`No column „${key}“.`);
      return found;
    };
    const toolbar = canvasElement.querySelector<HTMLElement>('[data-slot="database-view-toolbar"]');
    const drafts = () =>
      canvasElement.querySelectorAll(
        '[data-slot="database-view-draft"], [data-slot="database-view-draft-card"]',
      );
    await step("the toolbar and the foot say the page's word", async () => {
      await expect(
        within(toolbar ?? canvasElement).getByRole("button", { name: "Neues Profil" }),
      ).toBeVisible();
      await expect(within(column("gruendlich")).getByText("Neues Profil")).toBeVisible();
    });
    await step(
      "a column's „+“ hands over its model and its place, and opens no field",
      async () => {
        await userEvent.click(
          within(column("gruendlich")).getByRole("button", {
            name: "Neues Profil in „Gründlich“",
          }),
        );
        await expect(created).toHaveBeenCalledTimes(1);
        const start = created.mock.calls[0]?.[0] as DatabaseNewStart;
        await expect(start.values).toEqual({ herkunft: "eigen", modell: "gruendlich" });
        await expect(start.place).toEqual({ after: null, before: "p2", index: 0 });
        await expect(drafts()).toHaveLength(0);
      },
    );
    await step("the dialog makes it, at the top of its column", async () => {
      const dialog = await body.findByRole("dialog", { name: "Neues Profil" });
      await userEvent.type(within(dialog).getByRole("textbox", { name: "Name" }), "Belege prüfen");
      await userEvent.click(within(dialog).getByRole("button", { name: "Profil anlegen" }));
      await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
      const first = column("gruendlich").querySelector("[data-board-place]");
      await expect(first).toHaveTextContent("Belege prüfen");
      await expect(drafts()).toHaveLength(0);
    });
    await step("the foot starts one after the column's last", async () => {
      await userEvent.click(within(column("lokal")).getByText("Neues Profil"));
      const start = created.mock.calls.at(-1)?.[0] as DatabaseNewStart;
      await expect(start.values).toEqual({ herkunft: "eigen", modell: "lokal" });
      await expect(start.place).toEqual({ after: "p4", before: null, index: 1 });
      await expect(drafts()).toHaveLength(0);
      await userEvent.keyboard("{Escape}");
    });
  },
};
