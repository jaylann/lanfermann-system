import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";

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
import type { DatabaseNewStart } from "./new-record";
import {
  ORIGIN,
  PROFILE_PROPERTIES,
  PROFILE_VIEWS,
  PROFILES,
  RUN_PROPERTIES,
  RUNS,
} from "./story-agents";
import { placed, ProfileDialog } from "./story-profile-dialog";
import type {
  DatabaseChange,
  DatabaseGroup,
  DatabaseGroupAbility,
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
// „Neu“ per group (#455): a run is started under „Wartet“, and gets everywhere else by itself.

const RUN_GROUPS: DatabaseViewConfig[] = [
  { id: "liste", label: "Liste", type: "list", groupBy: "status", shown: ["profil", "kosten"] },
  { id: "tafel", label: "Tafel", type: "board", groupBy: "status", shown: ["profil", "kosten"] },
  { id: "alle", label: "Alle", type: "table", shown: ["status", "profil", "gestartet"] },
  { id: "kalender", label: "Kalender", type: "calendar", calendar: { date: "gestartet" } },
];

/** A run waits first: under any other state there is no „Neu“, in no group there is. */
const waitingFirst = (group: DatabaseGroup | null) =>
  group?.property !== "status" || group.value === "wartet";

const runChanges = fn();

function Runs({
  view = "liste",
  items: initial = RUNS,
  create = waitingFirst,
  most = Infinity,
}: {
  view?: string;
  items?: DatabaseItem[];
  create?: DatabaseGroupAbility;
  /** How many runs there may be: with so many, no group takes another. */
  most?: number;
}) {
  const [items, setItems] = useState(initial);
  return (
    <DatabaseView
      aria-label="Läufe"
      properties={RUN_PROPERTIES}
      items={items}
      onItemsChange={(next, change) => {
        runChanges(change);
        setItems(next);
      }}
      views={RUN_GROUPS}
      defaultView={view}
      newLabel="Neuer Lauf"
      today="2026-12-21"
      can={{ create: items.length < most && create }}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewFilter />
        <DatabaseViewOptions />
        <DatabaseViewNew />
      </DatabaseViewToolbar>
      <DatabaseViewContent />
    </DatabaseView>
  );
}

/** Grouped by status, „Neuer Lauf“ stands under „Wartet“ alone. */
export const NewPerGroup: Story = {
  render: () => <Runs />,
};

/** The same as a board: the foot and the head of one column alone carry it. */
export const NewPerGroupBoard: Story = {
  render: () => <Runs view="tafel" />,
};

/**
 * As a test: where „Neu“ stands in each layout, that the toolbar's starts in the group that takes
 * it though others stand before it, and that Enter goes on there.
 */
export const NewPerGroupKeys: Story = {
  render: () => <Runs items={RUNS.filter((item) => item.values.status !== "wartet")} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    runChanges.mockClear();
    const adds = () => [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="database-view-add"]'),
    ];
    const heads = () => canvas.queryAllByRole("button", { name: /^Neuer Lauf in/ });
    const toolbar = () =>
      within(
        canvasElement.querySelector<HTMLElement>('[data-slot="database-view-toolbar"]')!,
      ).queryByRole("button", { name: "Neuer Lauf" });

    await step("no group in sight takes a run: none has „Neuer Lauf“", async () => {
      await expect(adds()).toHaveLength(0);
      await expect(heads()).toHaveLength(0);
    });

    await step("the toolbar's writes it under „Wartet“, and Enter starts the next", async () => {
      await userEvent.click(toolbar()!);
      const waiting = await canvas.findByRole("rowgroup", { name: "Wartet" });
      const field = await within(waiting).findByRole("textbox");
      await userEvent.type(field, "Post vom Montag{Enter}");
      await waitFor(() => expect(runChanges).toHaveBeenCalled());
      const change = runChanges.mock.lastCall?.[0] as DatabaseChange;
      if (change.type !== "create") throw new Error("the first change is no new run");
      await expect(change.item.title).toBe("Post vom Montag");
      await expect(change.item.values.status).toBe("wartet");
      await userEvent.type(await within(waiting).findByRole("textbox"), "Post vom Dienstag");
      await userEvent.keyboard("{Enter}{Escape}");
      await waitFor(() => expect(within(waiting).queryByRole("textbox")).toBeNull());
      await expect(within(waiting).getAllByRole("row", { name: /^Post vom/ })).toHaveLength(2);
      await expect(adds()).toHaveLength(1);
      await expect(waiting).toContainElement(adds()[0]!);
      await expect(heads()).toHaveLength(1);
    });

    await step("on a board in one column, at its head and its foot", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Tafel" }));
      const column = await canvas.findByRole("rowgroup", { name: "Wartet" });
      await waitFor(() => expect(adds()).toHaveLength(1));
      await expect(column).toContainElement(adds()[0]!);
      await expect(heads()).toHaveLength(1);
      await expect(toolbar()).not.toBeNull();
    });

    await step("where nothing is grouped, as the test says for no group", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Alle" }));
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-slot="database-view-table"]')).not.toBeNull(),
      );
      await expect(adds()).toHaveLength(1);
      await expect(toolbar()).not.toBeNull();
      await userEvent.click(canvas.getByRole("button", { name: "Kalender" }));
      await waitFor(() =>
        expect(canvas.queryAllByRole("button", { name: /^Neuer Lauf am/ }).length).toBeGreaterThan(
          0,
        ),
      );
    });
  },
};

/** As a test: a test that takes no group leaves „Neu“ out of the toolbar and the empty view. */
export const NewInNoGroup: Story = {
  render: () => <Runs items={[]} create={() => false} />,
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: /^Neuer Lauf/ })).toBeNull();
  },
};

/** As a test: a run begins without a status, and every run has one. */
export const NewWithoutValue: Story = {
  render: () => <Runs create={(group) => group === null || group.value === null} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    runChanges.mockClear();
    await step("the toolbar's writes it in the group without one", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Neuer Lauf" }));
      await userEvent.type(await canvas.findByRole("textbox"), "Post vom Montag{Enter}{Escape}");
      await waitFor(() => expect(runChanges).toHaveBeenCalledOnce());
      const change = runChanges.mock.lastCall?.[0] as DatabaseChange;
      if (change.type !== "create") throw new Error("the change is no new run");
      await expect(change.item.values.status ?? null).toBeNull();
    });
    await step("and on a board its column carries it", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Tafel" }));
      await waitFor(() =>
        expect(canvasElement.querySelectorAll('[data-slot="database-view-add"]')).toHaveLength(1),
      );
    });
  },
};

/** As a test: the run that reaches the page's limit is the last one, though Enter made it. */
export const NewUpToALimit: Story = {
  render: () => <Runs most={RUNS.length + 1} />,
  play: async ({ canvas, userEvent }) => {
    runChanges.mockClear();
    await userEvent.click(canvas.getAllByRole("button", { name: "Neuer Lauf" })[0]!);
    await userEvent.type(await canvas.findByRole("textbox"), "Post vom Montag{Enter}");
    await waitFor(() => expect(runChanges).toHaveBeenCalledOnce());
    await waitFor(() => expect(canvas.queryByRole("textbox")).toBeNull());
  },
};

/** The same on a calendar's day. */
export const NewUpToALimitOnADay: Story = {
  render: () => <Runs view="kalender" most={RUNS.length + 1} />,
  play: async ({ canvas, userEvent }) => {
    runChanges.mockClear();
    await userEvent.click(canvas.getAllByRole("button", { name: /^Neuer Lauf am/ })[0]!);
    await userEvent.type(await canvas.findByRole("textbox"), "Post vom Montag{Enter}");
    await waitFor(() => expect(runChanges).toHaveBeenCalledOnce());
    await waitFor(() => expect(canvas.queryByRole("textbox")).toBeNull());
  },
};

// ---------------------------------------------------------------------------------------------
// The title by the page's own word (#469): a table of channels names its first column „Kanal“.

const CHANNEL_PROPERTIES: DatabaseProperty[] = [
  {
    id: "art",
    label: "Art",
    type: "select",
    options: [
      { id: "video", label: "Video", color: "purple" },
      { id: "bild", label: "Bilder", color: "pink" },
      { id: "brief", label: "Rundbrief", color: "blue" },
    ],
  },
  { id: "folgen", label: "Folgen", type: "number" },
  { id: "beitrag", label: "Letzter Beitrag", type: "date" },
];

const channel = (
  id: string,
  title: string,
  art: string,
  folgen: number,
  beitrag: string | null,
): DatabaseItem => ({ id, title, values: { art, folgen, beitrag } });

const CHANNELS: DatabaseItem[] = [
  channel("k1", "Werkstattfilme", "video", 1840, "2026-12-18"),
  channel("k2", "Möbel der Woche", "bild", 960, "2026-12-20"),
  channel("k3", "", "video", 12, null),
  channel("k4", "Post aus der Schreinerei", "brief", 415, "2026-12-01"),
];

const CHANNEL_VIEWS: DatabaseViewConfig[] = [
  {
    id: "tabelle",
    label: "Tabelle",
    type: "table",
    sort: { property: "title", direction: "asc" },
  },
  { id: "tafel", label: "Tafel", type: "board", groupBy: "art" },
];

function Channels() {
  const [items, setItems] = useState(CHANNELS);
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <DatabaseView
      aria-label="Kanäle"
      titleLabel="Kanal"
      untitledLabel="Ohne Namen"
      newLabel="Neuer Kanal"
      properties={CHANNEL_PROPERTIES}
      items={items}
      onItemsChange={setItems}
      views={CHANNEL_VIEWS}
      onOpen={setOpened}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewSort />
        <DatabaseViewSearchKey />
        <DatabaseViewNew />
      </DatabaseViewToolbar>
      <DatabaseViewContent />
      {opened !== null && <DatabaseViewDetails id={opened} />}
      <DatabaseViewSearchDock />
    </DatabaseView>
  );
}

/** „Kanal“ heads the title's column and names it in the sort; one without a name says so. */
export const TitleNamed: Story = {
  render: () => <Channels />,
};

/** As a test: every place that names the title or stands in for one says the page's words. */
export const TitleNamedKeys: Story = {
  render: () => <Channels />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const page = within(document.body);
    // Every word on the page, those for assistive tech as well.
    const said = () =>
      [
        document.body.innerText,
        ...[...document.body.querySelectorAll("[aria-label], [placeholder]")].map(
          (part) => `${part.getAttribute("aria-label")} ${part.getAttribute("placeholder")}`,
        ),
      ].join("\n");
    const never = () => expect(said()).not.toMatch(/Titel/);

    await step("the column, its edge, the applied sort and an empty one", async () => {
      await expect(canvas.getByRole("columnheader", { name: "Kanal" })).toBeVisible();
      await expect(
        canvas.getByRole("separator", { name: "Breite der Spalte „Kanal“" }),
      ).toBeInTheDocument();
      await expect(
        within(canvas.getByLabelText("Suche, Filter und Sortierung")).getByText("Kanal"),
      ).toBeVisible();
      await expect(canvas.getByRole("row", { name: "Ohne Namen" })).toBeVisible();
      await never();
    });

    await step("the sort's menu", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /^Sortieren/ }));
      const menu = await page.findByRole("menu");
      await expect(within(menu).getByRole("menuitemradio", { name: "Kanal" })).toBeChecked();
      await never();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(page.queryByRole("menu")).toBeNull());
    });

    await step("the field that renames one, and the one of a new one", async () => {
      canvas.getByRole("row", { name: "Werkstattfilme" }).focus();
      await userEvent.keyboard("{F2}");
      await expect(await canvas.findByRole("textbox", { name: "Kanal" })).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await userEvent.click(canvas.getAllByRole("button", { name: "Neuer Kanal" })[0]!);
      await expect(await canvas.findByPlaceholderText("Kanal")).toBeVisible();
      await never();
      await userEvent.keyboard("{Escape}");
    });

    await step("the details of one without a name", async () => {
      canvas.getByRole("row", { name: "Ohne Namen" }).focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() =>
        expect(
          canvasElement.querySelector('[aria-label="Eigenschaften von „Ohne Namen“"]'),
        ).not.toBeNull(),
      );
      await never();
    });

    await step("a match in the search dock, and a card", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Einträge durchsuchen" }));
      await userEvent.keyboard("video");
      await waitFor(() =>
        expect(page.getAllByRole("option").map((one) => one.textContent)).toEqual(
          expect.arrayContaining([expect.stringContaining("Ohne Namen")]),
        ),
      );
      await userEvent.keyboard("{Escape}{Escape}");
      await userEvent.click(canvas.getByRole("button", { name: "Tafel" }));
      // The cards fade in.
      await waitFor(() => expect(canvas.getByRole("row", { name: "Ohne Namen" })).toBeVisible());
      await never();
    });
  },
};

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
