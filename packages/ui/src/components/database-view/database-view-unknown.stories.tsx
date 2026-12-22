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
  PAGE_PROPERTIES_LONG,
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

/** The pointer comes to an unknown value and rests: the line under its word, then the sheet. */
const hintMotion = (selector: string) => [{ name: "hint", hover: selector, frames: 10 }];

/**
 * The pages of a website with their figures: a rate of „0,04 %“ and one of „0,08 %“, one too small
 * for two decimals („< 0,01 %“) beside a real 0, a word where a number is not known, and nothing
 * where there is none.
 */
export const Table: Story = {
  parameters: {
    visual: {
      viewport: { width: 1290, height: 520 },
      target: '[data-selection-item="schnitt"] [data-value-details="klickrate"]',
      motion: hintMotion('[data-selection-item="schnitt"] [data-value-details="klickrate"]'),
    },
  },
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

const cardLine = (id: string) =>
  `[data-selection-item="${id}"] [data-slot="database-view-unknown-line"]`;

/**
 * On a board's cards, where nothing but the value stands: the unknown ones are gathered below the
 * figures, a line for each word and reason, each after the names it belongs to.
 */
export const Board: Story = {
  parameters: {
    visual: {
      viewport: { width: 1290, height: 860 },
      target: cardLine("schnitt"),
      motion: hintMotion(cardLine("schnitt")),
    },
  },
  render: () => <Demo view="tafel" />,
};

/**
 * The details keep a value that says why it is missing, with the reason under it, and leave out
 * one that is empty. A reason is said once for values that follow each other, and again after a
 * figure that is known.
 */
export const Details: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 860 } } },
  render: () => <Demo details="team" />,
};

/** A word longer than a figure, in columns as narrow as they can be pulled: its sheet says it. */
export const LongWord: Story = {
  render: () => (
    <Demo
      properties={PAGE_PROPERTIES_LONG}
      views={[
        {
          id: "t",
          label: "Seiten",
          type: "table",
          shown: ["klicks", "position", "anfragequote", "anfragen"],
          widths: { klicks: 80, position: 80, anfragequote: 80 },
        },
      ]}
    />
  ),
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

/** On a card the names before the word are the keys, each for its own value. */
export const EditableBoard: Story = {
  parameters: {
    visual: {
      viewport: { width: 1290, height: 860 },
      target: '[data-selection-item="schnitt"] button[data-property="anfragequote"]',
    },
  },
  render: () => <Demo properties={EDITED} view="tafel" />,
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

const recordIn = (root: HTMLElement, id: string) => {
  const record = root.querySelector<HTMLElement>(`[data-selection-item="${id}"]`);
  if (!record) throw new Error(`No record ${id}`);
  return record;
};
const wordIn = (root: HTMLElement, id: string, property: string) => {
  const value = recordIn(root, id).querySelector<HTMLElement>(`[data-value-details="${property}"]`);
  if (!value) throw new Error(`No hint of ${property} at ${id}`);
  return value;
};
/** The lines of a card's unknown values. */
const linesIn = (root: HTMLElement, id: string) => [
  ...recordIn(root, id).querySelectorAll<HTMLElement>('[data-slot="database-view-unknown-line"]'),
];
const lineIn = (root: HTMLElement, id: string, at = 0) => {
  const line = linesIn(root, id)[at];
  if (!line) throw new Error(`No line ${at} at ${id}`);
  return line;
};
const sheet = () =>
  document.querySelector<HTMLElement>('[data-slot="hover-card-content"]:not([data-closed])');
const sheetSays = (words: string) =>
  waitFor(() => expect(sheet()).toHaveTextContent(words), { timeout: 3000 });
const sheetGone = () => waitFor(() => expect(sheet()).toBeNull());
/** Longer than a pointer or the focus has to rest. */
const rested = () => new Promise((done) => setTimeout(done, 900));
const said = (root: HTMLElement) =>
  root.querySelector('[data-slot="database-view-announcer"]')?.textContent;
/** The parts of the open sheet: the names over each, and what it says. */
const parts = () =>
  [...(sheet()?.querySelectorAll<HTMLElement>("[data-of]") ?? [])].map((part) => [
    part.previousSibling?.textContent ?? null,
    part.textContent,
  ]);

const FEW = "Unter 10 Klicks im Zeitraum";
const NOT_MEASURED = "Auf dieser Seite wird nicht gemessen";
const NO_ANSWER = "Die Quelle hat nicht geantwortet";

/**
 * By the pointer, as a test: resting on the word opens its reason alone, the next word's takes its
 * place, and a figure or an empty cell has none.
 */
export const HintByPointer: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    await step("the reason, without the name its column has already", async () => {
      await userEvent.hover(wordIn(canvasElement, "schnitt", "klickrate"));
      await sheetSays(FEW);
      await expect(parts()).toEqual([[null, FEW]]);
      await expect(wordIn(canvasElement, "schnitt", "klickrate")).toHaveAttribute("data-showing");
    });
    await step("the same word for another reason opens the other", async () => {
      await userEvent.hover(wordIn(canvasElement, "team", "anfragequote"));
      await sheetSays(NOT_MEASURED);
      await userEvent.hover(wordIn(canvasElement, "giessen", "klickrate"));
      await sheetSays(NO_ANSWER);
    });
    await step("a real 0 has no reason to give", async () => {
      await userEvent.hover(
        within(recordIn(canvasElement, "hecke")).getByText(/^0\s%$/, { selector: ".truncate" }),
      );
      await sheetGone();
    });
    await step("it goes with the pointer", async () => {
      await userEvent.hover(wordIn(canvasElement, "schnitt", "klickrate"));
      await sheetSays(FEW);
      await userEvent.hover(canvas.getByRole("columnheader", { name: "Titel" }));
      await sheetGone();
    });
  },
};

/**
 * By the keys, as a test: the focus that rests on a record opens every reason once, under the
 * names it belongs to, and it is read out. Escape takes the sheet alone.
 */
export const HintByKeyboard: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement, step, userEvent }) => {
    const record = recordIn(canvasElement, "giessen");
    await step("each reason once, for all its values", async () => {
      recordIn(canvasElement, "boden").focus();
      await userEvent.keyboard("{ArrowDown}");
      await expect(record).toHaveFocus();
      await sheetSays(NO_ANSWER);
      await expect(parts()).toEqual([
        ["Klicks, Klickrate, Position, Einblendungen", NO_ANSWER],
        ["Anfragen", NOT_MEASURED],
      ]);
      await waitFor(() =>
        expect(said(canvasElement)).toBe(
          `Klicks, Klickrate, Position, Einblendungen: ${NO_ANSWER}. Anfragen: ${NOT_MEASURED}`,
        ),
      );
    });
    await step("Escape takes the sheet, the record keeps the focus", async () => {
      await userEvent.keyboard("{Escape}");
      await sheetGone();
      await expect(record).toHaveFocus();
    });
    await step("a record whose figures are all known opens nothing", async () => {
      recordIn(canvasElement, "obst").focus();
      await userEvent.keyboard("{ArrowDown}");
      await expect(recordIn(canvasElement, "hecke")).toHaveFocus();
      await rested();
      await expect(sheet()).toBeNull();
    });
  },
};

/** A word its column has cut stands in full over its reason, as a test. */
export const HintOfACutWord: Story = {
  ...LongWord,
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.hover(wordIn(canvasElement, "schnitt", "anfragequote"));
    await sheetSays(FEW);
    await expect(parts()).toEqual([["nicht auswertbar", FEW]]);
    // The column that is as wide as the word needs says the reason alone.
    await userEvent.hover(wordIn(canvasElement, "team", "anfragen"));
    await sheetSays(NOT_MEASURED);
    await expect(parts()).toEqual([[null, NOT_MEASURED]]);
  },
};

/**
 * On a card, as a test: a line for each word and reason, with one hint for the whole line; the
 * word never stands alone on a line of its own.
 */
export const HintOnACard: Story = {
  render: () => <Demo view="tafel" />,
  play: async ({ canvasElement, step, userEvent }) => {
    const name = (id: string, of: string, at = 0) =>
      within(lineIn(canvasElement, id, at)).getByText(of);
    await step("the same word for two reasons is two lines", async () => {
      await expect(linesIn(canvasElement, "giessen").map((line) => line.textContent)).toEqual([
        `Klicks, Klickrate, Position, Einblendungen:\u00a0k. A., ${NO_ANSWER}`,
        `Anfragen:\u00a0k. A., ${NOT_MEASURED}`,
      ]);
    });
    await step("the word stands beside the last name, in one piece", async () => {
      const last = name("giessen", "Einblendungen").getBoundingClientRect();
      const word = name("giessen", "k. A.").getBoundingClientRect();
      await expect(word.left).toBeGreaterThan(last.right);
      await expect(Math.abs(word.top - last.top)).toBeLessThan(2);
      await expect(word.height).toBeLessThan(28);
    });
    await step("one hint, wherever on the line the pointer rests", async () => {
      const line = lineIn(canvasElement, "schnitt");
      await userEvent.hover(name("schnitt", "Klickrate"));
      await sheetSays(FEW);
      await expect(parts()).toEqual([[null, FEW]]);
      await expect(line).toHaveAttribute("data-showing");
      const open = sheet();
      await userEvent.hover(name("schnitt", "Anfragequote"));
      await userEvent.hover(name("schnitt", "zu wenige"));
      await rested();
      await expect(sheet()).toBe(open);
      // Under the line, and its words start where the line's do.
      await waitFor(async () => {
        const box = open!.getBoundingClientRect();
        const start = name("schnitt", "Klickrate").getBoundingClientRect().left;
        await expect(Math.abs(box.left + 12 - start)).toBeLessThan(2);
        await expect(Math.abs(box.top - line.getBoundingClientRect().bottom - 4)).toBeLessThan(2);
      });
    });
    await step("the keys gather a card's lines beside it, each under its names", async () => {
      recordIn(canvasElement, "boden").focus();
      await userEvent.keyboard("{ArrowDown}");
      const card = recordIn(canvasElement, "giessen");
      await expect(card).toHaveFocus();
      await sheetSays(NO_ANSWER);
      await expect(parts()).toEqual([
        ["Klicks, Klickrate, Position, Einblendungen", NO_ANSWER],
        ["Anfragen", NOT_MEASURED],
      ]);
      await waitFor(() =>
        expect(
          Math.abs(sheet()!.getBoundingClientRect().left - card.getBoundingClientRect().right - 8),
        ).toBeLessThan(1),
      );
    });
  },
};

/**
 * On an editable card, as a test: each name is the key for its own value and says the word and the
 * reason; the hint stays the line's, and away while a value is changed. The focus goes with the
 * value to its new line and back.
 */
export const TypedOnACard: Story = {
  ...EditableBoard,
  play: async ({ canvasElement, step, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    const card = within(recordIn(canvasElement, "schnitt"));
    const words = () => linesIn(canvasElement, "schnitt").map((line) => line.textContent);
    await step("every name has the room it needs", async () => {
      const names = canvasElement.querySelectorAll("button[data-property][aria-describedby] span");
      await expect(names.length).toBeGreaterThan(8);
      await expect(
        [...names].filter((name) => name.scrollWidth > name.clientWidth).map((n) => n.textContent),
      ).toEqual([]);
    });
    await step("a name is a key, described by the word and its reason", async () => {
      await expect(card.getByRole("button", { name: "Anfragequote" })).toHaveAccessibleDescription(
        /^zu wenige ?, Unter 10 Klicks im Zeitraum$/,
      );
    });
    await step("by the keys: the hint rests with the name, and Enter opens the field", async () => {
      const key = card.getByRole("button", { name: "Anfragequote" });
      card.getByRole("button", { name: "Klickrate" }).focus();
      await userEvent.tab();
      await expect(key).toHaveFocus();
      await sheetSays(FEW);
      await userEvent.keyboard("{Enter}");
      await expect(await page.findByRole("textbox", { name: "Anfragequote" })).toHaveFocus();
      await userEvent.hover(card.getByRole("button", { name: "Klickrate" }));
      await rested();
      await expect(sheet()).toBeNull();
    });
    await step("filled in, it leaves the line and keeps the focus", async () => {
      await userEvent.type(page.getByRole("textbox", { name: "Anfragequote" }), "0,08 %{Enter}");
      const key = await card.findByRole("button", { name: /^Anfragequote: 0,08\s%$/ });
      await waitFor(() => expect(key).toHaveFocus());
      await expect(words()).toEqual([`Klickrate:\u00a0zu wenige, ${FEW}`]);
    });
    await step("cleared, it is back in the line and still has the focus", async () => {
      await userEvent.keyboard("{Enter}");
      const field = await page.findByRole("textbox", { name: "Anfragequote" });
      await userEvent.clear(field);
      await userEvent.keyboard("{Enter}");
      const key = await card.findByRole("button", { name: "Anfragequote" });
      await waitFor(() => expect(key).toHaveFocus());
      await expect(words()).toEqual([`Klickrate, Anfragequote:\u00a0zu wenige, ${FEW}`]);
    });
    await step("the word is no key, and a press on it chooses the card", async () => {
      await userEvent.click(within(lineIn(canvasElement, "schnitt")).getByText("zu wenige"));
      await expect(recordIn(canvasElement, "schnitt")).toHaveAttribute("aria-selected", "true");
      await expect(page.queryByRole("textbox", { name: /quote|rate/ })).toBeNull();
    });
  },
};

/** The details say a reason once for values in a row, and again after one that is known. */
export const ReasonsInDetails: Story = {
  ...Details,
  play: async ({ canvasElement }) => {
    const reasons = [...canvasElement.querySelectorAll('[data-slot="database-view-reason"]')].map(
      (reason) => [reason.closest("div")?.querySelector("dt")?.textContent, reason.textContent],
    );
    await expect(reasons).toEqual([
      ["Anfragequote", NOT_MEASURED],
      ["Besuche", NOT_MEASURED],
    ]);
  },
};
