import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fn, spyOn, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewSelectionBar } from "./database-view-selection-bar";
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
import type { DatabaseViewDatabase } from "./databases";
import type { DatabaseNewStart } from "./new-record";
import {
  PROFILE_PROPERTIES,
  PROFILE_VIEWS,
  PROFILES,
  PROFILES_ICON,
  RUN_PROPERTIES,
  RUN_VIEWS,
  RUNS,
  RUNS_ICON,
} from "./story-agents";
import { placed, ProfileDialog } from "./story-profile-dialog";
import type { DatabaseItem, DatabaseViewConfig } from "./types";

// An agents page as the hub has it: the runs and the profiles they run with, two databases in
// one view, chosen in one switch (#419). Each brings its own columns, views, abilities and „Neu“.
const meta = {
  title: "Components/DatabaseViewDatabases",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 760 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const databaseChanged = fn();
const viewChanged = fn();
const opened = fn();
const created = fn();

/** What the system seeds stays: its profiles are neither renamed nor deleted. */
const ownOnly = (item: DatabaseItem) => item.values.herkunft !== "system";

type AgentsProps = {
  database?: string;
  /** How the switch lays out the databases. */
  layout?: DatabaseViewSwitchProps["databases"];
  open?: DatabaseViewSwitchProps["defaultOpen"];
  /** The page's own class on the switch. */
  switchClass?: string;
  /** The switch in the corner of a card's bar. */
  corner?: boolean;
  /** The runs' views are the page's own: nobody makes or edits them. */
  runViewsFixed?: boolean;
  /** Four databases: the templates and the plans beside the runs and the profiles. */
  four?: boolean;
};

/** Two more databases of the page, with views of their own. */
const MORE: readonly DatabaseViewDatabase[] = [
  {
    id: "vorlagen",
    name: "Vorlagen",
    icon: PROFILES_ICON,
    properties: PROFILE_PROPERTIES,
    defaultItems: PROFILES,
    views: PROFILE_VIEWS,
    newLabel: "Neue Vorlage",
  },
  {
    id: "zeitplaene",
    name: "Zeitpläne",
    icon: RUNS_ICON,
    properties: RUN_PROPERTIES,
    defaultItems: RUNS,
    views: RUN_VIEWS.slice(0, 2),
    newLabel: "Neuer Zeitplan",
  },
];

/** The page: it keeps the records and the views of both databases, as the hub does. */
function Agents({
  database,
  layout,
  open,
  switchClass,
  corner = false,
  runViewsFixed = false,
  four = false,
}: AgentsProps) {
  const [runs, setRuns] = useState(RUNS);
  const [profiles, setProfiles] = useState(PROFILES);
  const [runViews, setRunViews] = useState<DatabaseViewConfig[]>(RUN_VIEWS);
  const [profileViews, setProfileViews] = useState<DatabaseViewConfig[]>(PROFILE_VIEWS);
  const [start, setStart] = useState<DatabaseNewStart | null>(null);
  const [made, setMade] = useState(0);
  const databases: DatabaseViewDatabase[] = [
    {
      id: "laeufe",
      name: "Läufe",
      icon: RUNS_ICON,
      properties: RUN_PROPERTIES,
      items: runs,
      onItemsChange: setRuns,
      views: runViews,
      onViewsChange: runViewsFixed ? undefined : setRunViews,
      // A run is started, not written: its title is the agent's.
      can: { rename: false, duplicate: false },
      newLabel: "Neuer Lauf",
      newItemValues: { status: "wartet" },
    },
    {
      id: "profile",
      name: "Profile",
      icon: PROFILES_ICON,
      properties: PROFILE_PROPERTIES,
      items: profiles,
      onItemsChange: setProfiles,
      views: profileViews,
      onViewsChange: setProfileViews,
      can: { delete: ownOnly, rename: ownOnly },
      newLabel: "Neues Profil",
      newItemValues: { herkunft: "eigen" },
      onCreate: (next) => {
        created(next);
        setStart(next);
      },
    },
    ...(four ? MORE : []),
  ];
  const parts = (
    <>
      <DatabaseViewFilter />
      <DatabaseViewSort />
      <DatabaseViewOptions />
    </>
  );
  return (
    <>
      <DatabaseView
        aria-label="Agenten"
        databases={databases}
        defaultDatabase={database}
        onDatabaseChange={databaseChanged}
        onViewChange={viewChanged}
        onOpen={opened}
      >
        {corner ? (
          <Card className="overflow-hidden">
            <CardBar>
              <DatabaseViewSwitch variant="corner" defaultOpen={open} />
              <div className="flex items-center gap-1">{parts}</div>
            </CardBar>
            <div className="p-3">
              <DatabaseViewContent />
            </div>
          </Card>
        ) : (
          <>
            <DatabaseViewToolbar>
              <DatabaseViewSwitch databases={layout} defaultOpen={open} className={switchClass} />
              <DatabaseViewToolbarSpacer />
              {parts}
              <DatabaseViewSearch />
              <DatabaseViewNew />
            </DatabaseViewToolbar>
            <DatabaseViewContent />
          </>
        )}
        <DatabaseViewSelectionBar />
      </DatabaseView>
      <ProfileDialog
        start={start}
        serial={made}
        onClose={() => setStart(null)}
        onMade={(item, from) => {
          setProfiles((now) => placed(now, item, from));
          setMade((count) => count + 1);
          setStart(null);
        }}
      />
    </>
  );
}

/**
 * The runs and the profiles in one view: the switch holds every database's views, each run under
 * its symbol and name, a hairline between them, and the thumb travels across both.
 */
export const Default: Story = {
  parameters: {
    visual: {
      viewport: { width: 1440, height: 760 },
      // The thumb glides from the runs' view into the profiles' run, across the hairline.
      motion: [
        {
          name: "database",
          click:
            '[data-slot="database-view-switch-database"][aria-label="Profile"] [data-slot="segment"]',
          frames: 10,
        },
      ],
    },
  },
  render: () => <Agents />,
};

/**
 * At 1290 the groups would push the search and „Neuer Lauf“ onto a row of their own: the one
 * key stands in for them.
 */
export const AtNormalWidth: Story = {
  render: () => <Agents />,
};

/** The profiles on screen: the switch's thumb in their run, the toolbar's „Neues Profil“. */
export const OnProfiles: Story = {
  parameters: { visual: { viewport: { width: 1440, height: 760 } } },
  render: () => <Agents database="profile" />,
};

/** The same in one key, as where the groups have no room: „Läufe / Alle“. */
export const Menu: Story = {
  render: () => <Agents layout="menu" />,
};

/** The key's list: every view under its database, „Neue Ansicht in „Läufe““ at its foot. */
export const MenuOpen: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 760 } } },
  render: () => <Agents layout="menu" open="menu" />,
};

/** In the corner of a card's bar: the database before the view, „Läufe / Alle“. */
export const Corner: Story = {
  render: () => <Agents corner />,
};

/** The corner's list: the views grouped under their databases. */
export const CornerOpen: Story = {
  render: () => <Agents corner open="menu" />,
};

/** A phone: the groups take no room they have not, the one key stands in. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Agents />,
};

/** „+“ on the profiles: the form makes a view of the database on screen. */
export const NewViewOpen: Story = {
  parameters: { visual: { viewport: { width: 1440, height: 760 } } },
  render: () => <Agents database="profile" open="new" />,
};

/** Four databases: their groups are too wide beside the rest at 1440, so the one key stands. */
export const Four: Story = {
  parameters: { visual: { viewport: { width: 1440, height: 760 } } },
  render: () => <Agents four />,
};

const body = () => within(document.body);

function toolbarIn(root: HTMLElement) {
  const toolbar = root.querySelector<HTMLElement>('[data-slot="database-view-toolbar"]');
  if (!toolbar) throw new Error("The story draws no toolbar.");
  return toolbar;
}

/** The toolbar of the view in `root`: its „Neu“ is named as the group's foot is. */
const toolbarOf = (root: HTMLElement) => within(toolbarIn(root));

/** The arrows walk every view of both databases; a choice in the other shows that database. */
export const Keyboard: Story = {
  render: () => <Agents layout="groups" />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    databaseChanged.mockClear();
    viewChanged.mockClear();
    const runs = canvas.getByRole("group", { name: "Läufe" });
    const profiles = canvas.getByRole("group", { name: "Profile" });
    await step("each database's views are a group named by it", async () => {
      await expect(within(runs).getAllByRole("button")).toHaveLength(4);
      await expect(within(profiles).getAllByRole("button")).toHaveLength(2);
      await expect(within(runs).getByRole("button", { name: "Alle" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
    await step("the arrows go on from the runs' last view to the profiles' first", async () => {
      within(runs).getByRole("button", { name: "Tafel" }).focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(within(profiles).getByRole("button", { name: "Alle" })).toHaveFocus();
    });
    await step("Enter shows the profiles, and the page hears both", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(databaseChanged).toHaveBeenCalledWith("profile"));
      await expect(viewChanged).toHaveBeenLastCalledWith("alle", "profile");
      await waitFor(() =>
        expect(canvas.getByRole("grid", { name: "Profile" })).toBeInTheDocument(),
      );
      await expect(
        toolbarOf(canvasElement).getByRole("button", { name: "Neues Profil" }),
      ).toBeVisible();
    });
    await step("F2 renames a view of the profiles in place", async () => {
      const table = within(profiles).getByRole("button", { name: "Tabelle" });
      table.focus();
      await userEvent.keyboard("{F2}");
      const form = await body().findByRole("dialog", { name: "Ansicht umbenennen" });
      await userEvent.keyboard("Alle Profile{Enter}");
      await waitFor(() => expect(form).not.toBeInTheDocument());
      await expect(
        within(profiles).getByRole("button", { name: "Alle Profile" }),
      ).toBeInTheDocument();
    });
    await step("back to the runs: the view they showed last", async () => {
      within(profiles).getByRole("button", { name: "Alle" }).focus();
      await userEvent.keyboard("{ArrowLeft}{Enter}");
      await waitFor(() => expect(databaseChanged).toHaveBeenLastCalledWith("laeufe"));
      await expect(viewChanged).toHaveBeenLastCalledWith("tafel", "laeufe");
    });
  },
};

/** What each database brings: its „Neu“, its own way to make a record, its abilities. */
export const PerDatabase: Story = {
  render: () => <Agents layout="groups" />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    created.mockClear();
    const drafts = () => canvasElement.querySelectorAll('[data-slot="database-view-draft"]');
    await step("the runs' „Neuer Lauf“ writes a title in place", async () => {
      await userEvent.click(toolbarOf(canvasElement).getByRole("button", { name: "Neuer Lauf" }));
      await waitFor(() => expect(drafts()).toHaveLength(1));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(drafts()).toHaveLength(0));
    });
    await step("a run is never renamed", async () => {
      const row = canvas.getByRole("row", { name: "Belege der Barkasse" });
      await userEvent.hover(row);
      await userEvent.click(within(row).getByRole("button", { name: "Weitere Aktionen" }));
      const menu = await body().findByRole("menu");
      await expect(within(menu).queryByRole("menuitem", { name: "Umbenennen" })).toBeNull();
      await expect(within(menu).getByRole("menuitem", { name: "Löschen" })).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      // Gone before the next menu is looked for, not only closing.
      await waitFor(() => expect(body().queryByRole("menu")).toBeNull());
    });
    await step("the profiles' „Neues Profil“ opens the page's dialog, no field", async () => {
      await userEvent.click(
        within(canvas.getByRole("group", { name: "Profile" })).getByRole("button", {
          name: "Alle",
        }),
      );
      await userEvent.click(
        await toolbarOf(canvasElement).findByRole("button", { name: "Neues Profil" }),
      );
      await expect(created).toHaveBeenCalledTimes(1);
      await expect((created.mock.calls[0]?.[0] as DatabaseNewStart).values).toEqual({
        herkunft: "eigen",
      });
      await expect(drafts()).toHaveLength(0);
      await body().findByRole("dialog", { name: "Neues Profil" });
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body().queryByRole("dialog")).toBeNull());
    });
    await step("a system profile offers no „Löschen“", async () => {
      const row = canvas.getByRole("row", { name: "Postfach sortieren" });
      await userEvent.hover(row);
      await userEvent.click(within(row).getByRole("button", { name: "Weitere Aktionen" }));
      const menu = await body().findByRole("menu");
      await expect(within(menu).queryByRole("menuitem", { name: "Löschen" })).toBeNull();
      await userEvent.keyboard("{Escape}");
    });
  },
};

/** What is chosen stays with its database; the search is kept for each; a record opens with it. */
export const Switching: Story = {
  render: () => <Agents layout="groups" />,
  play: async ({ canvas, userEvent, step }) => {
    opened.mockClear();
    const runs = () => canvas.getByRole("group", { name: "Läufe" });
    const profiles = () => canvas.getByRole("group", { name: "Profile" });
    const bar = () => document.querySelector('[data-slot="action-bar"]');
    await step("a run is chosen and the bar rises", async () => {
      await userEvent.click(canvas.getByRole("row", { name: "Angebot Treppe Weiß" }));
      await waitFor(() => expect(bar()).toHaveAttribute("data-open"));
    });
    await step("the runs are searched", async () => {
      await userEvent.type(canvas.getByRole("searchbox"), "Angebot");
      await waitFor(() =>
        expect(canvas.queryByRole("row", { name: "Belege der Barkasse" })).toBeNull(),
      );
    });
    await step("on the profiles nothing is chosen and nothing searched", async () => {
      await userEvent.click(within(profiles()).getByRole("button", { name: "Alle" }));
      await waitFor(() => expect(canvas.getByRole("searchbox")).toHaveValue(""));
      await waitFor(() => expect(bar()).not.toHaveAttribute("data-open"));
      await expect(canvas.getByRole("row", { name: "Postfach sortieren" })).toBeInTheDocument();
    });
    await step("a profile opens with its database's id", async () => {
      const row = canvas.getByRole("row", { name: "Rechnungen prüfen" });
      await userEvent.dblClick(row);
      await expect(opened).toHaveBeenLastCalledWith("p1", "profile");
    });
    await step("back on the runs, their search is still there", async () => {
      await userEvent.click(within(runs()).getByRole("button", { name: "Alle" }));
      await waitFor(() => expect(canvas.getByRole("searchbox")).toHaveValue("Angebot"));
    });
  },
};

/**
 * Only the profiles' views may be edited: a right click or a long press opens a view's menu on
 * a profile view only, whichever view was pressed before.
 */
export const ViewsEditedInOne: Story = {
  render: () => <Agents layout="groups" database="profile" runViewsFixed />,
  play: async ({ canvas, userEvent, step }) => {
    const runs = () => canvas.getByRole("group", { name: "Läufe" });
    const profiles = () => canvas.getByRole("group", { name: "Profile" });
    const rightClick = (target: HTMLElement) => userEvent.pointer({ keys: "[MouseRight]", target });
    const noMenu = async () => {
      // Given the time a menu takes to open, none has.
      await new Promise((done) => setTimeout(done, 150));
      await expect(body().queryByRole("menu")).toBeNull();
    };
    await step("a run's view has no menu", async () => {
      await rightClick(within(runs()).getByRole("button", { name: "Laufend" }));
      await noMenu();
    });
    await step("the next right click, on a profile's view, opens its menu", async () => {
      await rightClick(within(profiles()).getByRole("button", { name: "Tabelle" }));
      const menu = await body().findByRole("menu", { name: "Ansicht „Tabelle“" });
      await expect(within(menu).getByRole("menuitem", { name: "Umbenennen" })).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body().queryByRole("menu")).toBeNull());
    });
    await step("and the right click after it, on a run's view, opens none", async () => {
      await rightClick(within(runs()).getByRole("button", { name: "Tafel" }));
      await noMenu();
    });
  },
};

const selectionChanged = fn();

/** Records of two databases that share their ids, as two tables of one server may. */
const numbered = (items: readonly DatabaseItem[]) =>
  items.slice(0, 3).map((item, index) => ({ ...item, id: String(index + 1) }));

/**
 * A page that keeps the database in its address and the chosen records itself, handing a new
 * array on every render: the page's own key changes the database.
 */
function PageKept() {
  const [database, setDatabase] = useState("laeufe");
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Button size="sm" onClick={() => setDatabase("laeufe")}>
          Läufe zeigen
        </Button>
        <Button size="sm" onClick={() => setDatabase("profile")}>
          Profile zeigen
        </Button>
      </div>
      <DatabaseView
        aria-label="Agenten"
        databases={[
          {
            id: "laeufe",
            name: "Läufe",
            icon: RUNS_ICON,
            properties: RUN_PROPERTIES,
            defaultItems: numbered(RUNS),
            views: [{ id: "alle", label: "Alle", type: "list" }],
          },
          {
            id: "profile",
            name: "Profile",
            icon: PROFILES_ICON,
            properties: PROFILE_PROPERTIES,
            defaultItems: numbered(PROFILES),
            views: [{ id: "alle", label: "Alle", type: "list" }],
          },
        ]}
        database={database}
        onDatabaseChange={setDatabase}
        selected={chosen.filter(Boolean)}
        onSelectedChange={(ids) => {
          selectionChanged(ids);
          setChosen(ids);
        }}
      >
        <DatabaseViewToolbar>
          <DatabaseViewSwitch databases="groups" />
        </DatabaseViewToolbar>
        <DatabaseViewContent />
        <DatabaseViewSelectionBar />
      </DatabaseView>
    </div>
  );
}

/**
 * Runs 1 and 2 chosen, the page shows the profiles by its own key: profiles 1 and 2 are not
 * chosen, and the page hears that nothing is.
 */
export const PageKeptSelection: Story = {
  render: () => <PageKept />,
  play: async ({ canvas, userEvent, step }) => {
    selectionChanged.mockClear();
    const bar = () => document.querySelector('[data-slot="action-bar"]');
    await step("two runs are chosen", async () => {
      await userEvent.click(canvas.getByRole("row", { name: "Rechnungen vom Dezember prüfen" }));
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(canvas.getByRole("row", { name: "Angebot für Familie Brandl" }));
      await userEvent.keyboard("{/Meta}");
      await waitFor(() => expect(selectionChanged).toHaveBeenLastCalledWith(["1", "2"]));
      await waitFor(() => expect(bar()).toHaveAttribute("data-open"));
    });
    await step("the page's own key shows the profiles, none of them chosen", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Profile zeigen" }));
      await waitFor(() => expect(selectionChanged).toHaveBeenLastCalledWith([]));
      const profile = await canvas.findByRole("row", { name: "Rechnungen prüfen" });
      await expect(profile).toHaveAttribute("aria-selected", "false");
      await expect(canvas.getByRole("row", { name: "Angebote schreiben" })).toHaveAttribute(
        "aria-selected",
        "false",
      );
      await waitFor(() => expect(bar()).not.toHaveAttribute("data-open"));
    });
  },
};

const frames = () =>
  new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(undefined))));

/** Where the toolbar, every part in it that is drawn, and the records below it stand. */
function placesIn(host: HTMLElement) {
  const toolbar = toolbarIn(host);
  const parts = [
    ...toolbar.querySelectorAll<HTMLElement>('button, input, [role="group"]'),
    toolbar,
    toolbar.nextElementSibling,
  ];
  return parts
    .filter((part) => part instanceof HTMLElement)
    .filter((part) => part.getClientRects().length > 0 && !part.closest("[inert]"))
    .map((part) => {
      const { left, top, width, height } = part.getBoundingClientRect();
      const name = part.getAttribute("aria-label") ?? part.dataset.slot ?? part.textContent;
      return `${name}: ${[left, top, width, height].map((side) => side.toFixed(1)).join(" ")}`;
    });
}

/** The switch's form as it is drawn, by the parts a reader finds. */
function formsIn(host: HTMLElement) {
  return [
    ...within(host)
      .queryAllByRole("group", { name: "Ansichten" })
      .map(() => "groups"),
    ...within(host)
      .queryAllByRole("button", { name: /^Ansichten: / })
      .map(() => "menu"),
  ];
}

/** How wide the form that stands is, and the unseen copy the stylesheet knows its width by. */
function widthsIn(host: HTMLElement, form: "groups" | "menu") {
  const copy = host.querySelector(`[data-slot="database-view-switch-${form}-room"] > *`);
  const stands =
    form === "groups"
      ? host.querySelector('[data-slot="database-view-switch-groups"]')
      : host.querySelector('[data-slot="database-view-switch-menu"]');
  return {
    copy: copy?.getBoundingClientRect().width,
    stands: stands?.getBoundingClientRect().width,
  };
}

/** Tells that the page around it is awake. */
function Woken({ onWoken }: { onWoken: () => void }) {
  useEffect(onWoken, [onWoken]);
  return null;
}

/** Paints the server's markup in `host`, wakes it, and holds the two against each other. */
async function wakesInPlace(host: HTMLElement, view: ReactNode, form: "groups" | "menu") {
  const woken = fn();
  const tree = (
    <>
      {view}
      <Woken onWoken={woken} />
    </>
  );
  host.innerHTML = renderToString(tree);
  await document.fonts.ready;
  await frames();
  await expect(formsIn(host)).toEqual([form]);
  const painted = placesIn(host);
  const seat = host.querySelector('[data-slot="segment"][data-pressed]')?.getBoundingClientRect();

  // Chromium alone counts what moved.
  let shifted = 0;
  const shifts = new PerformanceObserver((list) => {
    shifted += list.getEntries().length;
  });
  if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
    shifts.observe({ type: "layout-shift" });
  }
  const said = spyOn(console, "error");
  const mismatches: unknown[] = [];
  const root = hydrateRoot(host, tree, { onRecoverableError: (error) => mismatches.push(error) });
  try {
    await waitFor(() => expect(woken).toHaveBeenCalled());
    await frames();
    await frames();
    await expect(formsIn(host)).toEqual([form]);
    await expect(placesIn(host)).toEqual(painted);
    if (form === "groups") {
      const thumb = host.querySelector('[data-slot="segment-thumb"]')?.getBoundingClientRect();
      await expect(thumb?.height).toBe(seat?.height);
      await expect(thumb?.width).toBeCloseTo(seat?.width ?? 0, 0);
    }
    const { copy, stands } = widthsIn(host, form);
    await expect(copy).toBeGreaterThan(0);
    await expect(copy).toBeCloseTo(stands ?? 0, 0);
    await expect(shifted).toBe(0);
    await expect(mismatches).toEqual([]);
    await expect(said).not.toHaveBeenCalled();
  } finally {
    shifts.disconnect();
    said.mockRestore();
    root.unmount();
  }
}

/** A window of a set size, for a story that is about the page's width. */
const inWindow = (width: number) => ({
  globals: { viewport: { value: "own", isRotated: false } },
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: { own: { name: "own", styles: { width: `${width}px`, height: "900px" } } },
    },
  },
});

/**
 * The server's markup at 1440, and as wide as other windows leave the view: the switch is painted
 * in the form it keeps, and neither the toolbar nor what is below it moves as the page wakes.
 */
export const ServerMarkup: Story = {
  ...inWindow(1440),
  render: () => <div data-testid="host" />,
  play: async ({ canvas, step }) => {
    const host = canvas.getByTestId("host");
    await expect(window.innerWidth).toBe(1440);
    const cases = [
      { width: 1440, two: "groups" },
      { width: 768, two: "menu" },
      { width: 1024, two: "menu" },
      { width: 1290, two: "menu" },
      { width: 1920, two: "groups" },
    ] as const;
    for (const { width, two } of cases) {
      host.style.width = `${width}px`;
      await step(`two databases at ${width}`, () => wakesInPlace(host, <Agents />, two));
      await step(`four databases at ${width}`, () => wakesInPlace(host, <Agents four />, "menu"));
    }
  },
};

/** The same on a phone, where the search takes what is left of its row. */
export const ServerMarkupPhone: Story = {
  ...inWindow(390),
  render: () => <div data-testid="host" />,
  play: async ({ canvas, step }) => {
    const host = canvas.getByTestId("host");
    await expect(window.innerWidth).toBe(390);
    await step("two databases", () => wakesInPlace(host, <Agents />, "menu"));
    await step("four databases", () => wakesInPlace(host, <Agents four />, "menu"));
  },
};

/** The page narrows and widens: one form gives way to the other, and each works. */
export const Fitted: Story = {
  ...inWindow(1440),
  render: () => (
    <div data-testid="box">
      <Agents />
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const box = canvas.getByTestId("box");
    // An observer that changes what it observes says so on the window, in every error tracker.
    const failed = fn();
    window.addEventListener("error", failed);
    await step("the arrows run across the databases, and F2 renames", async () => {
      await expect(formsIn(box)).toEqual(["groups"]);
      within(canvas.getByRole("group", { name: "Läufe" }))
        .getByRole("button", { name: "Tafel" })
        .focus();
      await userEvent.keyboard("{ArrowRight}{Enter}");
      const profiles = canvas.getByRole("group", { name: "Profile" });
      const all = within(profiles).getByRole("button", { name: "Alle" });
      await expect(all).toHaveFocus();
      await waitFor(() => expect(all).toHaveAttribute("aria-pressed", "true"));
      await userEvent.keyboard("{F2}");
      await body().findByRole("dialog", { name: "Ansicht umbenennen" });
      await userEvent.keyboard("Alle Profile{Enter}");
      await waitFor(() => expect(body().queryByRole("dialog")).toBeNull());
    });
    await step("narrower, the one key names the view and lists every other", async () => {
      box.style.width = "900px";
      await waitFor(() => expect(formsIn(box)).toEqual(["menu"]));
      const key = canvas.getByRole("button", { name: /^Ansichten: / });
      await expect(key).toHaveTextContent("Alle Profile");
      await userEvent.click(key);
      const menu = await body().findByRole("menu", { name: "Ansichten" });
      await expect(within(menu).getAllByRole("menuitemradio")).toHaveLength(6);
      await userEvent.click(within(menu).getByRole("menuitemradio", { name: "Tafel" }));
      await waitFor(() => expect(key).toHaveTextContent("Tafel"));
    });
    await step("wide again, the thumb stands on that view", async () => {
      box.style.width = "";
      await waitFor(() => expect(formsIn(box)).toEqual(["groups"]));
      const board = canvas.getByRole("button", { name: "Tafel" });
      await expect(board).toHaveAttribute("aria-pressed", "true");
      await waitFor(() => {
        const thumb = box.querySelector('[data-slot="segment-thumb"]')?.getBoundingClientRect();
        void expect(thumb?.left).toBeCloseTo(board.getBoundingClientRect().left, 0);
      });
    });
    window.removeEventListener("error", failed);
    await expect(failed).not.toHaveBeenCalled();
  },
};

/** The box's page is put away and shown again, as a tab's kept panel is, at any width. */
export const Hidden: Story = {
  ...inWindow(1440),
  render: () => (
    <div data-testid="box" hidden>
      <Agents />
    </div>
  ),
  play: async ({ canvas, step }) => {
    const box = canvas.getByTestId("box");
    const shownAt = async (width: number, form: "groups" | "menu") => {
      box.style.width = `${width}px`;
      box.hidden = false;
      await waitFor(() => expect(formsIn(box)).toEqual([form]));
      await frames();
      await expect(formsIn(box)).toEqual([form]);
    };
    await step("woken unseen, it is shown narrow: the one key", () => shownAt(900, "menu"));
    await step("put away, then shown wide: the groups", async () => {
      box.hidden = true;
      await frames();
      await shownAt(1440, "groups");
    });
    await step("and narrow again: the key", async () => {
      box.hidden = true;
      await frames();
      await shownAt(900, "menu");
    });
  },
};

/** A page's own class on the switch, one that lays it out as a row, changes neither form. */
export const OwnClass: Story = {
  ...inWindow(1440),
  render: () => (
    <div data-testid="box">
      <Agents switchClass="flex" />
    </div>
  ),
  play: async ({ canvas, step }) => {
    const box = canvas.getByTestId("box");
    await step("the groups, where they fit", () => expect(formsIn(box)).toEqual(["groups"]));
    await step("the key at its full width, where the toolbar starts", async () => {
      box.style.width = "900px";
      await waitFor(() => expect(formsIn(box)).toEqual(["menu"]));
      const { copy, stands } = widthsIn(box, "menu");
      await expect(stands).toBeCloseTo(copy ?? 0, 0);
      const key = canvas.getByRole("button", { name: /^Ansichten: / });
      await expect(key.getBoundingClientRect().left).toBe(
        toolbarIn(box).getBoundingClientRect().left,
      );
    });
  },
};

/** Every rule for paper on the page, those nested in others included. */
function printRules(rules: CSSRuleList): CSSMediaRule[] {
  return [...rules].flatMap((rule) => {
    const nested =
      rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule
        ? printRules(rule.cssRules)
        : [];
    return rule instanceof CSSMediaRule && rule.media.mediaText === "print"
      ? [rule, ...nested]
      : nested;
  });
}

/**
 * A page that stood wide goes onto narrower paper, where no script runs any more: the groups it
 * stands in are printed, on a row of their own.
 */
export const Printed: Story = {
  ...inWindow(1440),
  render: () => (
    <div data-testid="box">
      <Agents />
    </div>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByTestId("box");
    await waitFor(() => expect(formsIn(box)).toEqual(["groups"]));
    const rules = [...document.styleSheets].flatMap((sheet) => printRules(sheet.cssRules));
    // The rules for paper hold, on the paper's width, and all is read before a script hears of it.
    for (const rule of rules) rule.media.mediaText = "all";
    box.style.width = "800px";
    const forms = formsIn(box);
    const control = box.querySelector('[data-slot="segmented-control"]');
    const groups = control?.getBoundingClientRect();
    const next = canvas.getByRole("button", { name: "Filter" }).getBoundingClientRect();
    for (const rule of rules) rule.media.mediaText = "print";
    await expect(rules.length).toBeGreaterThan(0);
    await expect(forms).toEqual(["groups"]);
    await expect(groups?.width).toBeGreaterThan(600);
    await expect(next.top).toBeGreaterThanOrEqual(groups?.bottom ?? Infinity);
  },
};

/**
 * A browser that draws the page for paper while its scripts run (a print preview, a browser's
 * print emulation): the form that stands is kept, since the rules for paper tell of no room.
 */
export const PrintedAwake: Story = {
  ...inWindow(1440),
  render: () => (
    <div data-testid="box" style={{ width: 800 }}>
      <Agents />
    </div>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByTestId("box");
    await waitFor(() => expect(formsIn(box)).toEqual(["menu"]));
    const rules = [...document.styleSheets].flatMap((sheet) => printRules(sheet.cssRules));
    const matchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query) => matchMedia(query === "print" ? "all" : query);
    for (const rule of rules) rule.media.mediaText = "all";
    box.style.width = "790px";
    // Two frames: the box's new width is heard after the first, and its answer drawn by the second.
    const frame = () => new Promise(requestAnimationFrame);
    await frame();
    await frame();
    const forms = formsIn(box);
    for (const rule of rules) rule.media.mediaText = "print";
    window.matchMedia = matchMedia;
    await expect(forms).toEqual(["menu"]);
    // Off the paper it follows the room again.
    box.style.width = "1440px";
    await waitFor(() => expect(formsIn(box)).toEqual(["groups"]));
  },
};
