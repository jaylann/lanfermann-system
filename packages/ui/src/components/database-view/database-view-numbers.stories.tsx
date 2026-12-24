import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";

import { DetailPaneLayout, StickyDetailPane } from "@/components/detail-pane/detail-pane";
import { LocaleProvider, useLocale } from "@/locale/locale";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import type { DatabaseViewLook } from "./database-view-context";
import { DatabaseViewDetails } from "./database-view-details";
import { DatabaseViewTable } from "./database-view-list";
import { DatabaseViewSwitch } from "./database-view-switch";
import {
  DatabaseViewFilter,
  DatabaseViewOptions,
  DatabaseViewSearch,
  DatabaseViewSort,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "./database-view-toolbar";
import { formatDatabaseNumber } from "./number-text";
import {
  CHANNEL_ITEMS,
  CHANNEL_PROPERTIES,
  CHANNEL_VIEWS,
  PAGE_ITEMS,
  PAGE_PROPERTIES,
  PAGE_VIEWS,
} from "./numbers-story-data";
import type {
  DatabaseItem,
  DatabaseNumberProperty,
  DatabaseProperty,
  DatabaseViewConfig,
} from "./types";

// What a number cell can say beside its number: how it changed, what band it falls in, a
// length of time, and that it is still on its way; and an option's own picture.
const meta = {
  title: "Components/DatabaseViewNumbers",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 520 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type DemoProps = {
  label: string;
  properties: DatabaseProperty[];
  items: DatabaseItem[];
  views: DatabaseViewConfig[];
  view?: string;
  look?: Partial<DatabaseViewLook>;
  /** The record whose details stand open beside the records. */
  details?: string;
  /** The column of a table whose header menu stands open, for the stills. */
  headerMenu?: string;
};

function Demo({
  label,
  properties,
  items: initial,
  views,
  view,
  look,
  details: initialDetails,
  headerMenu,
}: DemoProps) {
  const [items, setItems] = useState(initial);
  const [details, setDetails] = useState<string | null>(initialDetails ?? null);
  const content =
    headerMenu === undefined ? (
      <DatabaseViewContent />
    ) : (
      <DatabaseViewTable defaultOpenHeader={headerMenu} />
    );
  return (
    <DatabaseView
      aria-label={label}
      properties={properties}
      items={items}
      onItemsChange={(next) => setItems(next)}
      views={views}
      defaultView={view}
      look={look}
      // Records another system keeps: nothing is made, renamed or erased here.
      can={{ create: false, rename: false, duplicate: false, delete: false, reorder: false }}
      onOpen={setDetails}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewFilter />
        <DatabaseViewSort />
        <DatabaseViewOptions />
        <DatabaseViewSearch />
      </DatabaseViewToolbar>
      {initialDetails === undefined ? (
        content
      ) : (
        <DetailPaneLayout
          open={details !== null}
          onOpenChange={(open) => {
            if (!open) setDetails(null);
          }}
        >
          {content}
          <StickyDetailPane label={label} padded>
            {details !== null && <DatabaseViewDetails id={details} />}
          </StickyDetailPane>
        </DetailPaneLayout>
      )}
    </DatabaseView>
  );
}

const channels = {
  label: "Kanäle",
  properties: CHANNEL_PROPERTIES,
  items: CHANNEL_ITEMS,
  views: CHANNEL_VIEWS,
};

const pages = {
  label: "Seiten",
  properties: PAGE_PROPERTIES,
  items: PAGE_ITEMS,
  views: PAGE_VIEWS,
};

/**
 * The channels a studio posts on, each with its numbers over 30 days and how they changed. The
 * number starts its column, the change ends it, so both can be read down the column. A count
 * changes in percent, the rate in points; for the cost less is the good news. The young
 * channel has nothing to be held against and shows its numbers alone, X answers none, and
 * YouTube's are still on their way.
 */
export const Channels: Story = {
  render: () => <Demo {...channels} />,
};

/** The column's menu says once what the change is held against, and sorts by it. */
export const ChannelsHeaderOpen: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 560 } } },
  render: () => <Demo {...channels} headerMenu="aufrufe" />,
};

/** As a list: the number and its change stand together at the row's end. */
export const ChannelsList: Story = {
  render: () => <Demo {...channels} view="liste" />,
};

/** As a board by project: each column's head carries the project's own picture. */
export const ChannelsBoard: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 620 } } },
  render: () => <Demo {...channels} view="board" />,
};

/** The record's details name what its changes are held against. */
export const ChannelsDetails: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 560 } } },
  render: () => <Demo {...channels} details="k2" />,
};

/** The channels, each figure of them over the last 30 days. */
const hinted = {
  ...channels,
  properties: CHANNEL_PROPERTIES.map((property) =>
    property.type === "number" ? { ...property, hint: "Letzte 30 Tage" } : property,
  ),
};
const HEADER_KEY = '[data-slot="database-view-header-key"]';
const VIEWS_KEY = `${HEADER_KEY}[aria-description]`;
const tips = () => [
  ...document.querySelectorAll<HTMLElement>('[data-slot="tooltip-content"]:not([data-closed])'),
];

/**
 * What a figure counts (`hint`) stands over its column's name under a resting pointer and with
 * the keyboard's focus, and under it what its change is held against; the menu says both again.
 */
export const ColumnHints: Story = {
  parameters: { visual: { target: VIEWS_KEY } },
  render: () => <Demo {...hinted} />,
};

/** The menu of a column with a hint: what it counts first, what it is held against at the change. */
export const ColumnHintsMenu: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 560 } } },
  render: () => <Demo {...hinted} headerMenu="aufrufe" />,
};

/** The details write a hint once, under the first of the figures that share it. */
export const ColumnHintsDetails: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 560 } } },
  render: () => <Demo {...hinted} details="k2" />,
};

/** The hint comes with the pointer and with the focus, and never stands over the open menu. */
export const ColumnHintsOpen: Story = {
  render: () => <Demo {...hinted} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const key = canvas.getByRole("button", { name: "Aufrufe" });
    await step("it is named by the column alone and described by the hint", async () => {
      await expect(key).toHaveAccessibleName("Aufrufe");
      await expect(key).toHaveAccessibleDescription("Letzte 30 Tage, Gegenüber den 30 Tagen davor");
      await expect(canvas.getByRole("button", { name: "Plattform" })).not.toHaveAttribute(
        "aria-description",
      );
    });
    await step("a resting pointer shows it, and it goes with the pointer", async () => {
      await userEvent.hover(key);
      await waitFor(() => expect(tips()).toHaveLength(1), { timeout: 3000 });
      await expect(tips()[0]).toHaveTextContent("Letzte 30 TageGegenüber den 30 Tagen davor");
      await userEvent.unhover(key);
      await waitFor(() => expect(tips()).toHaveLength(0));
    });
    await step("the keyboard's focus shows it at once", async () => {
      canvas.getByRole("separator", { name: /Plattform/ }).focus();
      await userEvent.tab();
      await expect(key).toHaveFocus();
      await waitFor(() => expect(tips()).toHaveLength(1));
    });
    await step("the open menu stands alone, and says it to the eye only", async () => {
      await userEvent.keyboard("{Enter}");
      const menu = await page.findByRole("menu");
      await waitFor(() => expect(tips()).toHaveLength(0));
      await userEvent.hover(key);
      await new Promise((resolve) => setTimeout(resolve, 800));
      await expect(tips()).toHaveLength(0);
      const said = menu.querySelector('[data-slot="database-view-hint"]');
      await expect(said).toHaveTextContent("Letzte 30 Tage");
      await expect(said).toHaveAttribute("aria-hidden", "true");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(page.queryByRole("menu")).toBeNull());
    });
  },
};

const PHONE_VIEWS: DatabaseViewConfig[] = [
  { id: "tabelle", label: "Kanäle", type: "table", shown: ["aufrufe", "likes", "rate"] },
  { id: "liste", label: "Liste", type: "list", shown: ["aufrufe", "likes"] },
];

/** On a phone a table keeps the title and the first numbers, each with its change. */
export const ChannelsPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 700 } } },
  render: () => <Demo {...channels} views={PHONE_VIEWS} />,
};

/** A phone's list: one figure at the row's end, with its change where the row has room. */
export const ChannelsPhoneList: Story = {
  parameters: { visual: { viewport: { width: 390, height: 700 } } },
  render: () => <Demo {...channels} views={PHONE_VIEWS} view="liste" />,
};

/**
 * Lighthouse's scores of the sites' pages. A score is banded (good from 90, poor under 50), and
 * the time to the largest paint runs the other way: up to 2,5 seconds is good. The band is a
 * dot before the number, which keeps the text colour. Beside it: a length of time in
 * milliseconds („1,5 s“) and one in seconds („12 min 34 s“), and a page that was not measured.
 * Each project brings its own picture; Fjord's does not load, so its drawn symbol stands in.
 */
export const Scores: Story = {
  render: () => <Demo {...pages} />,
};

/** The other look: the number itself in its band's tone, as Lighthouse writes a score. */
export const ScoresText: Story = {
  render: () => <Demo {...pages} look={{ bands: "text" }} />,
};

/** Banded numbers at a list's end. */
export const ScoresList: Story = {
  render: () => <Demo {...pages} view="liste" />,
};

/** Banded numbers on a board's cards. */
export const ScoresBoard: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 620 } } },
  render: () => <Demo {...pages} view="board" />,
};

const AMOUNT: DatabaseProperty = {
  id: "dauer",
  label: "Dauer",
  type: "number",
  format: "duration",
};

/**
 * A length of time is typed as it is written: „1 h 5 min“, „12:34“, or a bare number of
 * seconds. The cell then shows it short again.
 */
export const DurationTyped: Story = {
  parameters: { visual: { viewport: { width: 720, height: 320 } } },
  render: () => (
    <Demo
      label="Läufe"
      properties={[AMOUNT]}
      items={[
        { id: "l1", title: "Wochenbericht schreiben", values: { dauer: 754 } },
        { id: "l2", title: "Sitemaps prüfen", values: { dauer: 42 } },
      ]}
      views={[{ id: "tabelle", label: "Läufe", type: "table", shown: ["dauer"] }]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(await canvas.findByRole("button", { name: /Dauer: 12\smin 34\ss/ }));
    const field = await page.findByRole("textbox", { name: "Dauer" });
    await expect(field).toHaveValue("12 min 34 s");
    await userEvent.clear(field);
    await userEvent.type(field, "1 h 5 min{Enter}");
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: /Dauer: 1\sh 5\smin/ })).toBeVisible(),
    );
    // A clock, too.
    await userEvent.click(canvas.getByRole("button", { name: /Dauer: 42\ss/ }));
    const second = await page.findByRole("textbox", { name: "Dauer" });
    await userEvent.clear(second);
    await userEvent.type(second, "2:30{Enter}");
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: /Dauer: 2\smin 30\ss/ })).toBeVisible(),
    );
  },
};

const LOAD: DatabaseNumberProperty = {
  id: "ladezeit",
  label: "Ladezeit",
  type: "number",
  format: "duration",
  unit: "ms",
  decimals: 1,
};
const ERRORS: DatabaseNumberProperty = {
  id: "fehler",
  label: "Fehlerquote",
  type: "number",
  format: "percent",
  decimals: 2,
};
const LOADS: DatabaseItem[] = (
  [
    ["Startseite", 2000, 0.00004],
    ["Speisekarte", 1230, 0.0121],
    ["Anfahrt", 940, 0],
    ["Jahresbericht", 74_000, 0.2],
  ] as const
).map(([title, ladezeit, fehler], at) => ({ id: `s${at}`, title, values: { ladezeit, fehler } }));

/**
 * A text beside a list says a number as the column does, since both are written by
 * `formatDatabaseNumber`: load times with one decimal always („2,0 s“ beside „1,2 s“), and a share
 * that is not 0 but too small for its decimals.
 */
function BesideAText({ label = "Seiten" }: { label?: string }) {
  const { tag } = useLocale();
  const first = LOADS[0]!;
  const write = (property: DatabaseNumberProperty) =>
    formatDatabaseNumber(Number(first.values[property.id]), { ...property, locale: tag });
  return (
    <>
      <p data-testid="text" className="mb-4 text-sm text-fg-body">
        {first.title}: {write(LOAD)} Ladezeit, {write(ERRORS)} Fehler.
      </p>
      <Demo
        label={label}
        properties={[LOAD, ERRORS]}
        items={LOADS}
        views={[{ id: "tabelle", label: "Seiten", type: "table" }]}
      />
    </>
  );
}

/** A fixed decimal for lengths of time, and the same numbers in a sentence over the list. */
export const WrittenBeside: Story = {
  parameters: { visual: { viewport: { width: 720, height: 360 } } },
  render: () => <BesideAText />,
};

/** As a test: the sentence and the cells say the same, in German and in English. */
export const WrittenBesideSaid: Story = {
  render: () => (
    <>
      <BesideAText />
      <LocaleProvider locale="en">
        <BesideAText label="Pages" />
      </LocaleProvider>
    </>
  ),
  play: async ({ canvas, canvasElement }) => {
    const [german, english] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="database-view-table"]'),
    ].map((table) => heard(table));
    await expect(german?.filter((_, at) => at % 2 === 0)).toEqual([
      "2,0 s",
      "1,2 s",
      "0,9 s",
      "1 min 14 s",
    ]);
    await expect(english?.slice(0, 2)).toEqual(["2.0 s", "< 0.01%"]);
    const texts = canvas.getAllByTestId("text").map((text) => text.textContent);
    for (const [at, cells] of [german, english].entries()) {
      for (const cell of cells!.slice(0, 2)) {
        await expect(texts[at]?.replaceAll("\u00a0", " ")).toContain(cell);
      }
    }
  },
};

/**
 * As a test: a column's decimals are for reading. The field opens with every digit („0,02 s“
 * where the cell says „< 0,1 s“), so nothing is lost by changing one.
 */
export const DecimalsTyped: Story = {
  render: () => (
    <Demo
      label="Seiten"
      properties={[LOAD]}
      items={[{ id: "s0", title: "Impressum", values: { ladezeit: 20 } }]}
      views={[{ id: "tabelle", label: "Seiten", type: "table" }]}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(await canvas.findByRole("button", { name: /Ladezeit: <\s0,1\ss/ }));
    const field = await page.findByRole("textbox", { name: "Ladezeit" });
    await expect(field).toHaveValue("0,02 s");
    await userEvent.clear(field);
    await userEvent.type(field, "940 ms{Enter}");
    await userEvent.click(await canvas.findByRole("button", { name: /Ladezeit: 0,9\ss/ }));
    await expect(await page.findByRole("textbox", { name: "Ladezeit" })).toHaveValue("0,94 s");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(page.queryByRole("textbox", { name: "Ladezeit" })).toBeNull());
  },
};

/** An evening school's courses: a mark out of ten and a share, both with one decimal always. */
const COURSES = {
  properties: [
    {
      id: "art",
      label: "Art",
      type: "select",
      options: [
        { id: "abend", label: "Abendkurs", color: "blue" },
        { id: "wochenende", label: "Wochenende", color: "green" },
      ],
    },
    { id: "note", label: "Bewertung", type: "number", decimals: 1 },
    { id: "belegt", label: "Belegt", type: "number", format: "percent", decimals: 1 },
    { id: "stunden", label: "Stunden", type: "number" },
    { id: "anteil", label: "Neue Gäste", type: "number", format: "percent" },
  ] satisfies DatabaseProperty[],
  items: [
    ["Aquarell", "wochenende", 6, 0.6, 12, 0.6],
    ["Goldschmieden", "abend", 6.1, 0.604, 7.5, 0.095],
    ["Fotolabor", "abend", 6.04, 1, 9, 0.25],
    ["Buchbinden", "wochenende", 10, 0.0833, 6.25, 0.0833],
    ["Siebdruck", "abend", 0, 0, 0, 0],
  ].map(([title, art, note, belegt, stunden, anteil], at) => ({
    id: `kurs${at}`,
    title: String(title),
    values: { art, note, belegt, stunden, anteil } as DatabaseItem["values"],
  })),
  views: [
    { id: "tabelle", label: "Kurse", type: "table" },
    { id: "liste", label: "Liste", type: "list" },
    { id: "board", label: "Nach Art", type: "board", groupBy: "art" },
  ].map((view) => ({
    ...view,
    shown: ["note", "belegt", "stunden", "anteil"],
    sort: { property: "note", direction: "desc" },
  })) as DatabaseViewConfig[],
};

/**
 * Numbers with a fixed count of `decimals` beside numbers without: „6,0“ under „6,1“, so the
 * column lines up, and the open record says the same as its row.
 */
export const Decimals: Story = {
  render: () => <Demo label="Kurse" {...COURSES} details="kurs0" />,
};

/**
 * As a test: a number has the same decimals in a table, a list, a board and a record's details,
 * and is sorted by what it is, not by what it reads as.
 */
export const DecimalsEverywhere: Story = {
  render: () => (
    <>
      <Demo label="Tabelle" {...COURSES} details="kurs2" />
      <Demo label="Liste" {...COURSES} view="liste" />
      <Demo label="Board" {...COURSES} view="board" />
    </>
  ),
  play: async ({ canvasElement, step }) => {
    // Each number behind its name, which only a screen reader hears in a table.
    const said = (text: string) => text.replaceAll("\u00a0", " ").replace(/^.*: /, "");
    const shown = (from: Element) =>
      [...from.querySelectorAll('[data-slot="database-view-value"]')].map((value) =>
        said(value.textContent),
      );
    const [table, list, board] = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="database-view"]'),
    ];

    await step("The table, sorted by the value itself", async () => {
      const rows = within(table!).getAllByRole("row").slice(1);
      await expect(rows.map((row) => shown(row)[0])).toEqual(["10,0", "6,1", "6,0", "6,0", "0,0"]);
      // 6.04 before 6, though both read „6,0“.
      await expect(rows[2]).toHaveTextContent("Fotolabor");
      await expect(rows[3]).toHaveTextContent("Aquarell");
      await expect(shown(rows[3]!)).toEqual(["6,0", "60,0 %", "12", "60 %"]);
    });

    await step("The list, the board and the details say the same", async () => {
      for (const from of [list!, board!]) {
        const all = shown(from).join(" | ");
        for (const text of ["6,0", "6,1", "10,0", "60,0 %", "60,4 %", "100,0 %", "8,3 %"]) {
          await expect(all).toContain(text);
        }
      }
      const details = canvasElement.querySelector('[data-slot="database-view-details"]');
      await expect(shown(details!)).toEqual(["Abendkurs", "6,0", "100,0 %", "9", "25 %"]);
    });
  },
};

const CHECK = "In Punkten, gegenüber der Prüfung davor";

/**
 * A made-up editor's texts with what their check gave: a score out of a hundred and a mark out of
 * ten change in points, the penalty points too (fewer are better), the readers in percent.
 */
const TEXTS = {
  properties: [
    {
      id: "art",
      label: "Art",
      type: "select",
      options: [
        { id: "anleitung", label: "Anleitung", color: "blue" },
        { id: "bericht", label: "Bericht", color: "green" },
      ],
    },
    {
      id: "wert",
      label: "Lesbarkeit",
      type: "number",
      readOnly: true,
      bands: [
        { from: 70, tone: "success", label: "Gut" },
        { from: 50, tone: "warning", label: "Ausbaufähig" },
        { tone: "danger", label: "Schlecht" },
      ],
      change: { from: "wertDavor", unit: "points", context: CHECK },
      unknown: ({ values }) =>
        values.wert === null ? { word: "zu kurz", reason: "Unter 100 Wörtern" } : null,
    },
    {
      id: "note",
      label: "Note",
      type: "number",
      decimals: 1,
      change: { from: "noteDavor", unit: "points", context: CHECK },
    },
    {
      id: "fehler",
      label: "Fehlerpunkte",
      type: "number",
      readOnly: true,
      change: { from: "fehlerDavor", unit: "points", good: "down", context: CHECK },
    },
    {
      id: "leser",
      label: "Leser",
      type: "number",
      readOnly: true,
      change: { from: "leserDavor", context: "Gegenüber den 30 Tagen davor" },
    },
  ] satisfies DatabaseProperty[],
  items: (
    [
      ["Fahrrad winterfest machen", "anleitung", [75, 60], [7.5, 6], [3, 8], [1250, 1000]],
      ["Ein Tag in der Setzerei", "bericht", [57, 60], [6.2, 6.5], [6, 5], [840, 910]],
      ["Brot ohne Kneten", "anleitung", [15, 0], [3, 3], [12, 12], [96, 0]],
      ["Besuch beim Uhrmacher", "bericht", [82, 81], [8.1, 7.1], [0, 1], [2140, 1720]],
      ["Kurz notiert", "bericht", [null, null], [5, null], [1, null], [310, null]],
    ] as const
  ).map(([title, art, wert, note, fehler, leser], at) => ({
    id: `text${at}`,
    title,
    values: {
      art,
      wert: wert[0],
      wertDavor: wert[1],
      note: note[0],
      noteDavor: note[1],
      fehler: fehler[0],
      fehlerDavor: fehler[1],
      leser: leser[0],
      leserDavor: leser[1],
    },
  })) as DatabaseItem[],
  views: [
    { id: "tabelle", label: "Texte", type: "table" },
    { id: "liste", label: "Liste", type: "list" },
    { id: "board", label: "Nach Art", type: "board", groupBy: "art" },
  ].map((view) => ({
    ...view,
    shown: ["wert", "note", "fehler", "leser"],
  })) as DatabaseViewConfig[],
};

/**
 * Changes in points (`change.unit`): a score that went from 60 to 75 says „+15“, with the decimals
 * the number has, also where it began at 0. The readers beside it change in percent.
 */
export const ChangeInPoints: Story = {
  render: () => <Demo label="Texte" {...TEXTS} details="text0" />,
};

/** The same on a board's cards. */
export const ChangeInPointsBoard: Story = {
  parameters: { visual: { viewport: { width: 720, height: 760 } } },
  render: () => <Demo label="Texte" {...TEXTS} view="board" />,
};

/** What is heard of each number of a record, without the property's name before it. */
const heard = (from: Element) =>
  [...from.querySelectorAll('[data-slot="database-view-value"]')].map((value) =>
    value.textContent.replaceAll("\u00a0", " "),
  );

/** As a test: a change in points is heard as points in every layout, never as percent. */
export const ChangeInPointsSaid: Story = {
  render: () => (
    <>
      <Demo label="Tabelle" {...TEXTS} details="text3" />
      <Demo label="Liste" {...TEXTS} view="liste" />
      <Demo label="Board" {...TEXTS} view="board" />
      <LocaleProvider locale="en">
        <Demo label="English" {...TEXTS} />
      </LocaleProvider>
    </>
  ),
  play: async ({ canvasElement, step }) => {
    const views = [
      ...canvasElement.querySelectorAll<HTMLElement>(
        '[data-slot="database-view"]:not([data-slot="database-view"] *)',
      ),
    ];
    const place = (view: Element, id: string) =>
      view.querySelector(`[data-selection-item="${id}"]`)!;
    const first = [
      "75, GutGestiegen: +15 Punkte",
      "7,5Gestiegen: +1,5 Punkte",
      "3Gesunken: -5 Punkte",
      "1.250Gestiegen: +25 %",
    ];
    await step("in the table, the list and on a card", async () => {
      for (const view of views.slice(0, 3)) {
        await expect(heard(place(view, "text0"))).toEqual(first);
        await expect(heard(place(view, "text2"))).toEqual([
          "15, SchlechtGestiegen: +15 Punkte",
          "3,0Unverändert: 0,0 Punkte",
          "12Unverändert: 0 Punkte",
          "96",
        ]);
        await expect(place(view, "text4")).toHaveTextContent("zu kurz");
      }
    });
    await step("a single point is one, 1,0 is not", async () => {
      const details = views[0]!.querySelector('[data-slot="database-view-details"]')!;
      await expect(heard(details).slice(-4)).toEqual([
        "82, GutGestiegen: +1 Punkt",
        "8,1Gestiegen: +1,0 Punkte",
        "0Gesunken: -1 Punkt",
        "2.140Gestiegen: +24,4 %",
      ]);
    });
    await step("on an English page", async () => {
      await expect(heard(place(views[3]!, "text0"))).toEqual([
        "75, GutUp: +15 points",
        "7.5Up: +1.5 points",
        "3Down: -5 points",
        "1,250Up: +25%",
      ]);
      await expect(heard(place(views[3]!, "text3"))[0]).toBe("82, GutUp: +1 point");
    });
  },
};

/** Sorted by the change: the biggest drop first, the channels without a change last. */
export const SortedByChange: Story = {
  render: () => (
    <Demo
      {...channels}
      views={[
        {
          ...CHANNEL_VIEWS[0]!,
          sort: { property: "aufrufe", direction: "asc", by: "change" },
        },
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const rows = within(canvasElement).getAllByRole("row").slice(1);
    const titles = rows.map((row) => within(row).getAllByRole("gridcell")[0]?.textContent ?? "");
    await expect(titles[0]).toContain("@merkheft");
    await expect(titles[1]).toContain("@merkheft.app");
    await expect(titles[2]).toContain("Marlene Bergmoser");
    await expect(titles[3]).toContain("@fjord");
  },
};

/** What a card or its copy says: each value's words, and where it stands in the card. */
function saidOn(card: Element) {
  const at = card.getBoundingClientRect();
  return [...card.querySelectorAll('[data-slot="database-view-value"]')].map((value) => {
    const box = value.getBoundingClientRect();
    return {
      says: value.textContent,
      place: [box.left - at.left, box.top - at.top, box.width, box.height].map(Math.round),
    };
  });
}

/**
 * A card lifted off a board, as a test: the copy the hand carries says all that the card says, each
 * number with its change, its band as the view draws it and the line of a value with details.
 */
export const CarriedCard: Story = {
  render: () => (
    <Demo
      {...channels}
      properties={[
        ...CHANNEL_PROPERTIES.map((property) =>
          property.id === "kosten" && property.type === "number"
            ? {
                ...property,
                bands: [{ from: 2, tone: "danger" as const }],
                details: () => "Anzeigen und Bilder",
              }
            : property,
        ),
      ]}
      look={{ bands: "text" }}
      view="board"
    />
  ),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>('[data-board-place="k1"]')!;
    const said = saidOn(card);
    await expect(said).toHaveLength(4);
    await expect(said[1]?.says).toMatch(/18\.420.*\+42,1\s%/);
    const box = card.getBoundingClientRect();
    const press = {
      pointerId: 1,
      pointerType: "mouse",
      isPrimary: true,
      button: 0,
      buttons: 1,
      clientX: box.left + 30,
      clientY: box.top + 16,
    };
    const copy = () => document.querySelector('[data-slot="database-view-carry-face"]');
    await fireEvent.pointerDown(card, press);
    await fireEvent.pointerMove(card, { ...press, clientX: press.clientX + 12 });
    await waitFor(() => expect(copy()).not.toBeNull());
    const lines = (root: Element) =>
      [...root.querySelectorAll('[data-slot="database-view-value"] .truncate')].map((word) => {
        const { color, textDecorationLine } = getComputedStyle(word);
        return [word.textContent, color, textDecorationLine];
      });
    await expect(saidOn(copy()!).map(({ says }) => says)).toEqual(said.map(({ says }) => says));
    await expect(lines(copy()!)).toEqual(lines(card));
    await fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(copy()).toBeNull(), { timeout: 2500 });
  },
};

/** Someone else at work: the record changes with no hand on this page. */
const elsewhere = new EventTarget();
const changeElsewhere = (values: DatabaseItem["values"]) =>
  elsewhere.dispatchEvent(new CustomEvent("change", { detail: values }));

const saved = fn();

const NOTE: DatabaseProperty = { id: "notiz", label: "Notiz", type: "text" };
const PAGES: DatabaseProperty = { id: "seiten", label: "Seiten", type: "number" };
const SHARE: DatabaseProperty = {
  id: "anteil",
  label: "Anteil",
  type: "number",
  format: "percent",
};

/** A record whose values also change without this page. */
function SharedRecord() {
  const [items, setItems] = useState<DatabaseItem[]>([
    {
      id: "b1",
      title: "Jahresbericht setzen",
      values: { notiz: "Titelbild fehlt", seiten: 24, anteil: 1 / 3 },
    },
  ]);
  useEffect(() => {
    const onChange = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const values = event.detail as DatabaseItem["values"];
      setItems((old) => old.map((item) => ({ ...item, values: { ...item.values, ...values } })));
    };
    elsewhere.addEventListener("change", onChange);
    return () => elsewhere.removeEventListener("change", onChange);
  }, []);
  return (
    <div>
      <DatabaseView
        aria-label="Aufträge"
        properties={[NOTE, PAGES, SHARE]}
        items={items}
        onItemsChange={(next) => {
          saved(next[0]?.values);
          setItems(next);
        }}
        views={[
          { id: "tabelle", label: "Alle", type: "table", shown: ["notiz", "seiten", "anteil"] },
        ]}
      >
        <DatabaseViewContent />
      </DatabaseView>
      <p data-testid="beside" className="mt-6 text-sm text-fg-muted">
        Stand von heute
      </p>
    </div>
  );
}

/**
 * A field that was opened and left as it was, as a test: it saves nothing, also when a newer value
 * has arrived meanwhile. One that was typed in saves what was typed.
 */
export const OpenedAndLeft: Story = {
  render: () => <SharedRecord />,
  play: async ({ canvas, canvasElement, step }) => {
    const page = within(canvasElement.ownerDocument.body);
    const keyOf = (label: string, says: string) =>
      canvas.findByRole("button", { name: `${label}: ${says}` });
    const open = async (label: string, says: string) => {
      saved.mockClear();
      await userEvent.click(await keyOf(label, says));
      return page.findByRole("textbox", { name: label });
    };
    const gone = (label: string) =>
      waitFor(() => expect(page.queryByRole("textbox", { name: label })).toBeNull());
    const leave = async (label: string) => {
      await userEvent.click(canvas.getByTestId("beside"));
      await gone(label);
    };
    const cases = [
      { label: "Notiz", id: "notiz", was: "Titelbild fehlt", newer: "Titelbild da" },
      { label: "Seiten", id: "seiten", was: "24", newer: 32 },
    ];
    for (const { label, id, was, newer } of cases) {
      await step(`${label}: left by a press beside it, the newer value stays`, async () => {
        const field = await open(label, was);
        await expect(field).toHaveValue(was);
        changeElsewhere({ [id]: newer });
        await keyOf(label, String(newer));
        await leave(label);
        await expect(saved).not.toHaveBeenCalled();
        await keyOf(label, String(newer));
      });
      await step(`${label}: left by Enter, the same`, async () => {
        await open(label, String(newer));
        changeElsewhere({ [id]: id === "seiten" ? 24 : was });
        await keyOf(label, was);
        await userEvent.keyboard("{Enter}");
        await gone(label);
        await expect(saved).not.toHaveBeenCalled();
      });
    }
    await step("typed in, the text is saved over the newer one", async () => {
      const field = await open("Notiz", "Titelbild fehlt");
      changeElsewhere({ notiz: "Titelbild da" });
      await keyOf("Notiz", "Titelbild da");
      await userEvent.clear(field);
      await userEvent.type(field, "Titelbild bestellt");
      await leave("Notiz");
      await expect(saved).toHaveBeenCalledTimes(1);
      await keyOf("Notiz", "Titelbild bestellt");
    });
    await step("typed in, the number is saved over the newer one", async () => {
      const field = await open("Seiten", "24");
      changeElsewhere({ seiten: 32 });
      await keyOf("Seiten", "32");
      await userEvent.clear(field);
      await userEvent.type(field, "28");
      await leave("Seiten");
      await expect(saved).toHaveBeenCalledTimes(1);
      await keyOf("Seiten", "28");
    });
    await step("typed back to what it opened with, that is what was typed", async () => {
      const field = await open("Seiten", "28");
      changeElsewhere({ seiten: 40 });
      await keyOf("Seiten", "40");
      await userEvent.clear(field);
      await userEvent.type(field, "28");
      await leave("Seiten");
      await expect(saved).toHaveBeenCalledTimes(1);
      await keyOf("Seiten", "28");
    });
    await step("a number shown rounded keeps every digit it had", async () => {
      const field = await open("Anteil", "33\u00a0%");
      await userEvent.type(field, "0{Backspace}");
      await leave("Anteil");
      await expect(saved).not.toHaveBeenCalled();
      const again = await open("Anteil", "33\u00a0%");
      changeElsewhere({ anteil: 0.5 });
      await keyOf("Anteil", "50\u00a0%");
      await userEvent.type(again, "0{Backspace}");
      await leave("Anteil");
      await expect(saved).toHaveBeenLastCalledWith(expect.objectContaining({ anteil: 1 / 3 }));
    });
  },
};
