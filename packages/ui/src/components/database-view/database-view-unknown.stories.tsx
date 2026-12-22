import type { Meta, StoryObj } from "@storybook/react-vite";
import { useMemo, useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import { DetailPaneLayout, StickyDetailPane } from "@/components/detail-pane/detail-pane";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewDetails } from "./database-view-details";
import type { DatabaseTableNarrow } from "./database-view-list";
import { DatabaseViewSwitch } from "./database-view-switch";
import {
  DatabaseViewFilter,
  DatabaseViewOptions,
  DatabaseViewSearch,
  DatabaseViewSort,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "./database-view-toolbar";
import type { DatabaseItem, DatabaseProperty, DatabaseSort, DatabaseViewConfig } from "./types";
import {
  manyPages,
  PAGE_ITEMS,
  PAGE_PROPERTIES,
  PAGE_PROPERTIES_WITHOUT,
  PAGE_VIEWS,
} from "./unknown-story-data";

// Numbers nobody knows: the cell says a word for why („zu wenige“, „k. A.“), beside real zeros and
// cells that are simply empty; and shares far below one percent, written with two decimals.
const meta = {
  title: "Components/DatabaseViewUnknown",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 520 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type DemoProps = {
  properties?: DatabaseProperty[];
  items?: DatabaseItem[];
  views?: DatabaseViewConfig[];
  view?: string;
  narrow?: DatabaseTableNarrow;
  /** The record whose details stand open beside the records. */
  details?: string;
  /** Hears the records after each change. */
  onSaved?: (items: DatabaseItem[]) => void;
};

function Demo({
  properties = PAGE_PROPERTIES,
  items: initial = PAGE_ITEMS,
  views = PAGE_VIEWS,
  view,
  narrow,
  details: initialDetails,
  onSaved,
}: DemoProps) {
  const [items, setItems] = useState(initial);
  const [details, setDetails] = useState<string | null>(initialDetails ?? null);
  const content = <DatabaseViewContent tableNarrow={narrow} />;
  return (
    <DatabaseView
      aria-label="Seiten"
      properties={properties}
      items={items}
      onItemsChange={(next) => {
        setItems(next);
        onSaved?.(next);
      }}
      views={views}
      defaultView={view}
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
          <StickyDetailPane label="Seite" padded>
            {details !== null && <DatabaseViewDetails id={details} />}
          </StickyDetailPane>
        </DetailPaneLayout>
      )}
    </DatabaseView>
  );
}

/**
 * The pages of a website with their figures: a rate of „0,04 %“ and one of „0,08 %“, a real 0,
 * a word where a number is not known, and nothing where there is none.
 */
export const Table: Story = {
  render: () => <Demo />,
};

/** All 14 figures, in a table that scrolls sideways. */
export const AllFigures: Story = {
  render: () => <Demo view="alle" narrow="scroll" />,
};

/** Grouped, each group with its own header. */
export const Grouped: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 700 } } },
  render: () => <Demo view="gruppen" />,
};

/** As a list, the figures at the row's end. */
export const List: Story = {
  render: () => <Demo view="liste" />,
};

/** On a board's cards, where nothing but the value stands. */
export const Board: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 760 } } },
  render: () => <Demo view="tafel" />,
};

/** The details keep a value that says why it is missing, and leave out one that is empty. */
export const Details: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 860 } } },
  render: () => <Demo details="schnitt" />,
};

/** A phone's table: the title and the first figures. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 620 } } },
  render: () => (
    <Demo
      views={[{ id: "t", label: "Seiten", type: "table", shown: ["anfragequote", "klicks"] }]}
    />
  ),
};

/** Figures people fill in themselves: the word stands on the key that changes the value. */
const EDITED: DatabaseProperty[] = PAGE_PROPERTIES.map((property) => ({
  ...property,
  readOnly: false,
}));

export const Editable: Story = {
  render: () => <Demo properties={EDITED} details="boden" />,
};

type ManyArgs = { words: boolean };

/**
 * A large site: 2,000 pages with 14 figures each, about a third of them unknown. `words: false`
 * leaves the words out, to measure what they cost.
 */
export const TwoThousand: StoryObj<ManyArgs> = {
  args: { words: true },
  parameters: { visual: { viewport: { width: 1290, height: 900 } } },
  render: function Many({ words }) {
    const items = useMemo(() => manyPages(2000), []);
    return (
      <Demo
        properties={words ? PAGE_PROPERTIES : PAGE_PROPERTIES_WITHOUT}
        items={items}
        view="alle"
        narrow="scroll"
      />
    );
  },
};

const sortedBy = (sort: DatabaseSort): DatabaseViewConfig[] => [
  { id: "tabelle", label: "Seiten", type: "table", shown: ["klickrate", "anfragequote"], sort },
];

/** The word and its reason are read out, a real 0 stays a number, and an empty cell is empty. */
export const ReadOut: Story = {
  render: () => <Demo views={sortedBy({ property: "klickrate", direction: "asc" })} />,
  play: async ({ canvasElement, step, userEvent }) => {
    const canvas = within(canvasElement);
    const row = (name: string) => canvas.getByRole("row", { name });
    const titles = () =>
      [...canvasElement.querySelectorAll('[data-slot="database-view-title"]')].map(
        (title) => title.textContent,
      );
    await step("the cell says the word, then the reason", async () => {
      await expect(
        within(row("Obstbaumschnitt im Winter")).getByRole("gridcell", {
          name: /^Klickrate: zu wenige ?, Unter 10 Klicks im Zeitraum$/,
        }),
      ).toBeVisible();
      await expect(
        within(row("Unser Team")).getByRole("gridcell", {
          name: /^Anfragequote: k\. A\. ?, Auf dieser Seite wird nicht gemessen$/,
        }),
      ).toBeVisible();
    });
    await step("a real 0 is a 0, and what is simply empty says nothing", async () => {
      await expect(
        within(row("Boden vorbereiten")).getByRole("gridcell", { name: /Klickrate: 0\s%/ }),
      ).toBeVisible();
      const cells = within(row("Beerensträucher")).getAllByRole("gridcell");
      await expect(cells[1]).toBeEmptyDOMElement();
    });
    const last = ["Obstbaumschnitt im Winter", "Richtig gießen im ersten Jahr", "Beerensträucher"];
    await step("sorted up or down, the unknown and the empty ones stand last", async () => {
      await expect(titles().slice(0, 2)).toEqual(["Boden vorbereiten", "Heckenpflanzen"]);
      await expect(titles().slice(-3)).toEqual(last);
      await userEvent.click(canvas.getByRole("button", { name: "Klickrate" }));
      const page = within(canvasElement.ownerDocument.body);
      await userEvent.click(
        await page.findByRole("menuitemradio", { name: "Absteigend sortieren" }),
      );
      await waitFor(() => expect(titles()[0]).toBe("Startseite"));
      await expect(titles().slice(-3)).toEqual(last);
    });
    await step("the search finds a page by the word", async () => {
      await userEvent.type(canvas.getByRole("searchbox"), "zu wenige");
      await waitFor(() => expect(titles()).toHaveLength(2));
    });
  },
};

/** The word is as wide as its column gives it, and a double click fits the column to it. */
export const Fitted: Story = {
  render: () => (
    <Demo
      views={[
        {
          id: "t",
          label: "Seiten",
          type: "table",
          shown: ["anfragequote"],
          widths: { anfragequote: 80 },
        },
      ]}
    />
  ),
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const word = () => canvas.getAllByText("zu wenige")[0]!;
    await expect(word().scrollWidth).toBeGreaterThan(word().clientWidth);
    await userEvent.dblClick(canvas.getByRole("separator", { name: /Anfragequote/ }));
    await waitFor(() => expect(word().scrollWidth).toBeLessThanOrEqual(word().clientWidth));
  },
};

/** A press on the word fills the number in; a share is read with its sign, to the last decimal. */
export const Typed: Story = {
  render: () => (
    <Demo
      properties={EDITED}
      views={[{ id: "t", label: "Seiten", type: "table", shown: ["klickrate"] }]}
    />
  ),
  play: async ({ canvasElement, step, userEvent }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const cell = within(canvas.getByRole("row", { name: "Obstbaumschnitt im Winter" }));
    const type = async (name: RegExp, text: string) => {
      await userEvent.click(cell.getByRole("button", { name }));
      const field = await page.findByRole("textbox", { name: "Klickrate" });
      await userEvent.clear(field);
      await userEvent.type(field, `${text}{Enter}`);
      await waitFor(() => expect(page.queryByRole("textbox", { name: "Klickrate" })).toBeNull());
    };
    await step("the number takes the word's place", async () => {
      await type(/^Klickrate: zu wenige ?, Unter 10/, "0,08 %");
      await expect(cell.getByRole("button", { name: /^Klickrate: 0,08\s%$/ })).toBeVisible();
    });
    await step("without the sign it is the share itself", async () => {
      await type(/0,08/, "0,0007");
      await expect(cell.getByRole("button", { name: /^Klickrate: 0,07\s%$/ })).toBeVisible();
    });
    await step("taken away again, the word is back", async () => {
      await type(/0,07/, " ");
      await expect(cell.getByRole("button", { name: /^Klickrate: zu wenige/ })).toBeVisible();
    });
  },
};

const saved = fn();

/** Opened and left as it stood, a share keeps every digit it had, also those no field shows. */
export const LeftAsItStood: Story = {
  render: () => (
    <Demo
      properties={EDITED}
      items={[{ id: "a", title: "Startseite", values: { klickrate: 1 / 1300 } }]}
      views={[{ id: "t", label: "Seiten", type: "table", shown: ["klickrate"] }]}
      onSaved={saved}
    />
  ),
  play: async ({ canvasElement, userEvent }) => {
    saved.mockClear();
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: /^Klickrate: 0,08\s%$/ }),
    );
    await expect(await page.findByRole("textbox", { name: "Klickrate" })).toHaveValue(
      "0,0007692308",
    );
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(page.queryByRole("textbox", { name: "Klickrate" })).toBeNull());
    await expect(saved).not.toHaveBeenCalled();
  },
};
