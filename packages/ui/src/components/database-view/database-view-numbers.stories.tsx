import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { DetailPaneLayout, StickyDetailPane } from "@/components/detail-pane/detail-pane";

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
import {
  CHANNEL_ITEMS,
  CHANNEL_PROPERTIES,
  CHANNEL_VIEWS,
  PAGE_ITEMS,
  PAGE_PROPERTIES,
  PAGE_VIEWS,
} from "./numbers-story-data";
import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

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
