import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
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
import {
  manyPages,
  PAGE_ITEMS,
  PAGE_PROPERTIES,
  PAGE_VIEWS,
  pagePropertiesSaying,
} from "./story-unknown";
import type { DatabaseItem, DatabaseProperty, DatabaseSort, DatabaseViewConfig } from "./types";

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
  /** Keeps the title in place while a table scrolls sideways. */
  pin?: boolean;
  /** The record whose details stand open beside the records. */
  details?: string;
  /** Hears the records after each change. */
  onSaved?: (items: DatabaseItem[]) => void;
  /** `false`: a page without anything to open. */
  opens?: boolean;
  /** Hears which record was opened, by one press as on a touch screen. */
  onOpened?: (id: string) => void;
};

/** Someone else at work: a record changes with no hand on this page. */
const elsewhere = new EventTarget();
const changeElsewhere = (id: string, values: DatabaseItem["values"]) =>
  elsewhere.dispatchEvent(new CustomEvent("change", { detail: { id, values } }));

function Demo({
  properties = PAGE_PROPERTIES,
  items: initial = PAGE_ITEMS,
  views = PAGE_VIEWS,
  view,
  narrow,
  pin,
  details: initialDetails,
  onSaved,
  opens = true,
  onOpened,
}: DemoProps) {
  const [items, setItems] = useState(initial);
  const [details, setDetails] = useState<string | null>(initialDetails ?? null);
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
  const content = <DatabaseViewContent tableNarrow={narrow} tablePinTitle={pin} />;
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
      openOn={onOpened ? "click" : undefined}
      onOpen={
        opens
          ? (id) => {
              setDetails(id);
              onOpened?.(id);
            }
          : undefined
      }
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

const LONG = pagePropertiesSaying("nicht auswertbar");

/** A word longer than a figure, in columns as narrow as they can be pulled: its sheet says it. */
export const LongWord: Story = {
  render: () => (
    <Demo
      properties={LONG}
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

/** The same with a finger's tap on „zu wenige“: its reason stands under it, and nothing opened. */
export const PhoneReason: Story = {
  name: "Phone, a reason open",
  parameters: { visual: { viewport: { width: 390, height: 620 } } },
  render: function Render() {
    const root = useRef<HTMLDivElement>(null);
    const [pending, setPending] = useState(true);
    useEffect(() => {
      const timer = window.setTimeout(() => {
        const word = root.current!.querySelector('[data-slot="database-view-unknown"]')!;
        const { left, top } = word.getBoundingClientRect();
        const at = { bubbles: true, cancelable: true, clientX: left + 8, clientY: top + 8 };
        word.dispatchEvent(new PointerEvent("pointerdown", { ...at, pointerType: "touch" }));
        word.dispatchEvent(new MouseEvent("click", at));
        setPending(false);
      }, 100);
      return () => window.clearTimeout(timer);
    }, []);
    return (
      <div ref={root} data-visual-pending={pending || undefined}>
        <Demo
          views={[{ id: "t", label: "Seiten", type: "table", shown: ["anfragequote", "klicks"] }]}
        />
      </div>
    );
  },
};

/** Beside its name this word has no room on a card, but a row of its own holds it. */
const BELOW = "nicht auswertbar im gewählten Zeitraum";
/** No row of a card holds this one. */
const WIDER_THAN_A_CARD = "im gewählten Zeitraum leider nicht auswertbar";
const LONGER = pagePropertiesSaying(BELOW).map((property): DatabaseProperty => {
  if (property.id === "einblendungen")
    return { ...property, label: "Einblendungen in der Bildersuche" };
  if (property.id !== "anfragen" || property.type !== "number") return property;
  return {
    ...property,
    unknown: (item) => {
      const said = property.unknown?.(item);
      return said ? { ...said, word: WIDER_THAN_A_CARD } : null;
    },
  };
});

/**
 * On a card the names keep their room and a long word goes below them. One that is wider than the
 * card is cut, and its hint says it in full.
 */
export const LongWordBoard: Story = {
  parameters: {
    visual: {
      viewport: { width: 1290, height: 860 },
      target: cardLine("schnitt"),
    },
  },
  render: () => <Demo properties={LONGER} view="tafel" />,
};

/** Figures people fill in themselves: the word stands on the key that changes the value. */
const EDITED: DatabaseProperty[] = PAGE_PROPERTIES.map((property) => ({
  ...property,
  readOnly: false,
}));

/** The same where no word stands for what is missing. */
const EDITED_WITHOUT: DatabaseProperty[] = EDITED.map((property) =>
  property.type === "number" ? { ...property, unknown: undefined } : property,
);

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

/** A large site: 2,000 pages with 14 figures each, about a third of them unknown. */
export const TwoThousand: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 900 } } },
  render: function Many() {
    const items = useMemo(() => manyPages(2000), []);
    return <Demo items={items} view="alle" narrow="scroll" />;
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
        within(row("Boden vorbereiten")).getByRole("gridcell", { name: /Klickrate: 0,00\s%/ }),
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
    await step("the search passes over the word, and finds a page by its title", async () => {
      const search = canvas.getByRole("searchbox");
      await userEvent.type(search, "zu wenige");
      await waitFor(() => expect(titles()).toEqual([]));
      await userEvent.clear(search);
      await userEvent.type(search, "winter");
      await waitFor(() => expect(titles()).toEqual(["Obstbaumschnitt im Winter"]));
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
        within(recordIn(canvasElement, "hecke")).getByText(/^0,00\s%$/, { selector: ".truncate" }),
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

/** A long word on a card, as a test: every name can be read, and the word here or in the hint. */
export const HintOfALongWordOnACard: Story = {
  ...LongWordBoard,
  play: async ({ canvasElement, step, userEvent }) => {
    const cut = (element: Element) => element.scrollWidth > element.clientWidth;
    const namesOf = (line: Element) => [
      ...line.querySelectorAll('[data-slot="database-view-unknown-name"]'),
    ];
    await step("the names keep their room, the word is below them", async () => {
      const lines = ["schnitt", "boden", "giessen", "team"].flatMap((id) =>
        linesIn(canvasElement, id),
      );
      await expect(lines).toHaveLength(6);
      for (const line of lines) {
        const names = namesOf(line);
        await expect(names.length).toBeGreaterThan(0);
        await expect(names.filter(cut)).toEqual([]);
        const [said] = line.querySelectorAll('[data-slot="database-view-unknown"]');
        await expect(said?.getBoundingClientRect().top).toBeGreaterThanOrEqual(
          Math.max(...names.map((name) => name.getBoundingClientRect().bottom)),
        );
        await expect(said && cut(said)).toBe(said?.textContent === WIDER_THAN_A_CARD);
        const card = line.closest("[data-selection-item]");
        await expect(card && cut(card)).toBe(false);
      }
    });
    await step("the names share a row while they fit on one", async () => {
      const tops = namesOf(lineIn(canvasElement, "schnitt")).map(
        (name) => name.getBoundingClientRect().top,
      );
      await expect(tops).toHaveLength(2);
      await expect(tops[1]).toBe(tops[0]);
    });
    await step("by the pointer: over its reason only where it is cut", async () => {
      await userEvent.hover(lineIn(canvasElement, "schnitt"));
      await sheetSays(FEW);
      await expect(parts()).toEqual([[null, FEW]]);
      await userEvent.hover(lineIn(canvasElement, "team", 1));
      await sheetSays(NOT_MEASURED);
      await expect(parts()).toEqual([[WIDER_THAN_A_CARD, NOT_MEASURED]]);
    });
    await step("by the keys: after the name, where it is cut", async () => {
      recordIn(canvasElement, "boden").focus();
      await userEvent.keyboard("{ArrowDown}");
      await sheetSays(NO_ANSWER);
      await expect(parts()).toEqual([
        ["Klicks, Klickrate, Position, Einblendungen in der Bildersuche", NO_ANSWER],
        [`Anfragen: ${WIDER_THAN_A_CARD}`, NOT_MEASURED],
      ]);
    });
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

/** Two frames: what a change of the records does to the focus has happened. */
const settled = () =>
  new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

/** A board under a field of the page's own, with room below to press on nothing and to scroll. */
const OnAPage = (props: DemoProps) => (
  <div>
    <input aria-label="Notiz" className="mb-4 rounded-sm border border-line px-2" />
    <Demo view="tafel" {...props} />
    <div data-testid="nothing" className="h-[200vh]" />
  </div>
);

/**
 * Draws the record with its new values while the focus is on its way out of a field, when the page
 * has it for a moment. A browser does so after a real press, since it lets what was saved be drawn
 * between two listeners of one event; a press made by a script leaves no such gap.
 */
const drawnAsTheFocusGoes = (field: HTMLElement, values: DatabaseItem["values"]) =>
  field.addEventListener("focusout", () => flushSync(() => changeElsewhere("schnitt", values)), {
    once: true,
  });

/** Who has left a card is not brought back to it when its record changes. */
const leftAlone: Story["play"] = async ({ canvas, canvasElement, step, userEvent }) => {
  const page = within(canvasElement.ownerDocument.body);
  const clicks = () =>
    within(recordIn(canvasElement, "schnitt")).getByRole("button", { name: /^Klicks: / });
  const stays = async (klicks: number) => {
    window.scrollTo(0, 600);
    const at = window.scrollY;
    await expect(at).toBeGreaterThan(300);
    changeElsewhere("schnitt", { klicks });
    await waitFor(() => expect(clicks()).toHaveAccessibleName(`Klicks: ${klicks}`));
    await settled();
    await expect(document.body).toHaveFocus();
    await expect(window.scrollY).toBe(at);
    window.scrollTo(0, 0);
  };
  await step("by the mouse: a value, Escape, a field elsewhere, then nothing", async () => {
    await userEvent.click(clicks());
    await page.findByRole("textbox", { name: "Klicks" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(clicks()).toHaveFocus());
    await userEvent.click(canvas.getByRole("textbox", { name: "Notiz" }));
    await userEvent.click(canvas.getByTestId("nothing"));
    await stays(8);
  });
  await step("by the keys: on to another part of the page, which lets the focus go", async () => {
    clicks().focus();
    canvas.getByRole("textbox", { name: "Notiz" }).focus();
    canvas.getByRole("textbox", { name: "Notiz" }).blur();
    await stays(9);
  });
  await step("an open field left for one elsewhere", async () => {
    await userEvent.click(clicks());
    await page.findByRole("textbox", { name: "Klicks" });
    await userEvent.click(canvas.getByRole("textbox", { name: "Notiz" }));
    await waitFor(() => expect(page.queryByRole("textbox", { name: "Klicks" })).toBeNull());
    canvas.getByRole("textbox", { name: "Notiz" }).blur();
    await stays(10);
  });
  await step("a value typed, and on to a field elsewhere, which keeps the focus", async () => {
    const note = canvas.getByRole("textbox", { name: "Notiz" });
    await userEvent.click(clicks());
    const field = await page.findByRole("textbox", { name: "Klicks" });
    await userEvent.clear(field);
    await userEvent.type(field, "12");
    drawnAsTheFocusGoes(field, { klicks: 12 });
    await userEvent.click(note);
    await waitFor(() => expect(clicks()).toHaveAccessibleName("Klicks: 12"));
    await waitFor(() => expect(page.queryByRole("textbox", { name: "Klicks" })).toBeNull());
    await settled();
    await expect(note).toHaveFocus();
  });
};

/** The focus is the reader's, as a test: a record that changes does not take it to its card. */
export const FocusLeftAlone: Story = {
  render: () => <OnAPage properties={EDITED} />,
  play: async (context) => {
    await leftAlone(context);
    const { canvas, canvasElement, step, userEvent } = context;
    const card = within(recordIn(canvasElement, "schnitt"));
    await step("the same for a value that was unknown: its key stands elsewhere now", async () => {
      const note = canvas.getByRole("textbox", { name: "Notiz" });
      await userEvent.click(card.getByRole("button", { name: "Klickrate" }));
      const field = await within(document.body).findByRole("textbox", { name: "Klickrate" });
      await userEvent.type(field, "0,05");
      drawnAsTheFocusGoes(field, { klickrate: 0.05 });
      await userEvent.click(note);
      await waitFor(() =>
        expect(card.getByRole("button", { name: /^Klickrate: 5,00\s%/ })).toBeVisible(),
      );
      await settled();
      await expect(note).toHaveFocus();
    });
  },
};

/**
 * The same on a board that has a word for nothing, where a value taken away leaves no key: its card
 * has the focus then, and keeps it.
 */
export const FocusLeftAloneWithoutWords: Story = {
  render: () => <OnAPage properties={EDITED_WITHOUT} />,
  play: async (context) => {
    await leftAlone(context);
    const { canvasElement, step, userEvent } = context;
    const card = within(recordIn(canvasElement, "schnitt"));
    await step("a value taken away, and filled in later by someone else", async () => {
      await userEvent.click(card.getByRole("button", { name: /^Klicks: / }));
      const field = await within(document.body).findByRole("textbox", { name: "Klicks" });
      await userEvent.clear(field);
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(card.queryByRole("button", { name: /^Klicks: / })).toBeNull());
      const own = recordIn(canvasElement, "schnitt");
      await waitFor(() => expect(own).toHaveFocus());
      changeElsewhere("schnitt", { klicks: 11 });
      await waitFor(() => expect(card.getByRole("button", { name: "Klicks: 11" })).toBeVisible());
      await settled();
      await expect(own).toHaveFocus();
    });
  },
};

/** A card with something of each kind that a change moves or takes away: words, stars, figures. */
const LEFT_PROPERTIES: DatabaseProperty[] = [
  ...EDITED.filter(({ id }) => id !== "klicks"),
  ...EDITED_WITHOUT.filter(({ id }) => id === "klicks"),
  { id: "gärtner", label: "Gärtner", type: "text" },
  {
    id: "note",
    label: "Note",
    type: "rating",
    unknown: () => ({ word: "k. A.", reason: "Noch von niemandem gelesen" }),
  },
];
const LEFT_VIEWS: DatabaseViewConfig[] = [
  {
    id: "tafel",
    label: "Tafel",
    type: "board",
    groupBy: "bereich",
    shown: ["klicks", "klickrate", "anfragequote", "gärtner", "note"],
  },
];
const LEFT_ITEMS = PAGE_ITEMS.map((item) => ({
  ...item,
  values: { ...item.values, gärtner: "Jule Brandt" },
}));

/**
 * A value changed on a card and left by a real press into a field of the page, as a test: the field
 * keeps the focus and gets what is typed, also where the change takes the value's key away. Between
 * leaving one field and reaching the next a browser gives the focus to the page and draws what was
 * saved, which a press made by a script does not show. Tab goes on from the value's key: where that
 * has gone, the focus is the record's.
 */
export const LeftByHand: Story = {
  render: () => <OnAPage properties={LEFT_PROPERTIES} items={LEFT_ITEMS} views={LEFT_VIEWS} />,
  play: async ({ canvas, canvasElement, step }) => {
    // Storybook's own page has no hand: see `OpenKeyLine`.
    if (!("__vitest_browser__" in globalThis)) return;
    const { userEvent: hand } = await import("vitest/browser");
    const page = within(canvasElement.ownerDocument.body);
    const note = canvas.getByRole<HTMLInputElement>("textbox", { name: "Notiz" });
    const keyOn = (id: string, name: RegExp) =>
      within(recordIn(canvasElement, id)).queryByRole("button", { name });
    /** Opens a value and changes it, without leaving it. */
    const change = async (id: string, label: string, keys: string) => {
      await hand.click(keyOn(id, new RegExp(`^${label}`))!);
      const popup = await page.findByRole("dialog");
      await waitFor(() => expect(popup.contains(document.activeElement)).toBe(true));
      await hand.keyboard(keys);
    };
    const closed = () => waitFor(() => expect(page.queryByRole("dialog")).toBeNull());
    const clear = "{Control>}a{/Control}{Backspace}";
    const cases = [
      { what: "unknown stars given", label: "Note", keys: "{ArrowRight}", then: /^Note: 1 von/ },
      { what: "an unknown number", label: "Anfragequote", keys: "0,08 %", then: /quote: 0,08\s%/ },
      { what: "a text emptied", label: "Gärtner", keys: clear, then: null },
      { what: "a number emptied", label: "Klicks", keys: clear, then: null },
    ];
    for (const { what, label, keys, then } of cases) {
      await step(`${what}, then a press into a field and on typing`, async () => {
        await change("schnitt", label, keys);
        await hand.click(note);
        await hand.keyboard("ab");
        await closed();
        await waitFor(() =>
          then
            ? expect(keyOn("schnitt", then)).toBeVisible()
            : expect(keyOn("schnitt", new RegExp(`^${label}: `))).toBeNull(),
        );
        await settled();
        await expect(note).toHaveFocus();
        await expect(note).toHaveValue("ab");
        await hand.clear(note);
      });
    }
    await step("left by Tab, an emptied value leaves the focus on its card", async () => {
      await change("boden", "Gärtner", clear);
      await hand.keyboard("{Tab}");
      await closed();
      await settled();
      await expect(recordIn(canvasElement, "boden")).toHaveFocus();
    });
    await step("and one that was unknown on its new key", async () => {
      await change("boden", "Note", "{ArrowRight}");
      await hand.keyboard("{Tab}");
      await closed();
      await waitFor(() => expect(keyOn("boden", /^Note: 1 von/)).toHaveFocus());
    });
  },
};

/** One name of a card's line changes while another is at work, as a test. */
export const LineChangesUnderAField: Story = {
  render: () => <Demo properties={EDITED} view="tafel" />,
  play: async ({ canvasElement, step, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    const card = within(recordIn(canvasElement, "schnitt"));
    const field = (name: string) => page.queryByRole("textbox", { name });
    await step("the first name's value arrives: the second's field and its text stay", async () => {
      const key = card.getByRole("button", { name: "Anfragequote" });
      await userEvent.click(key);
      await userEvent.type(await page.findByRole("textbox", { name: "Anfragequote" }), "0,08");
      changeElsewhere("schnitt", { klickrate: 0.05 });
      await waitFor(() =>
        expect(card.getByRole("button", { name: /^Klickrate: 5,00\s%/ })).toBeVisible(),
      );
      await settled();
      await expect(key).toBeInTheDocument();
      await expect(field("Anfragequote")).toHaveValue("0,08");
      await expect(field("Anfragequote")).toHaveFocus();
    });
    await step("its own value arrives: the field closes, the focus is on the value", async () => {
      changeElsewhere("schnitt", { anfragequote: 0.02 });
      const key = await card.findByRole("button", { name: /^Anfragequote: 2,00\s%$/ });
      await waitFor(() => expect(field("Anfragequote")).toBeNull());
      await waitFor(() => expect(key).toHaveFocus());
      await expect(linesIn(canvasElement, "schnitt")).toEqual([]);
    });
    await step("the first filled in, and straight on to the second", async () => {
      changeElsewhere("schnitt", { klickrate: null, anfragequote: null });
      const second = await card.findByRole("button", { name: "Anfragequote" });
      await userEvent.click(card.getByRole("button", { name: "Klickrate" }));
      await userEvent.type(await page.findByRole("textbox", { name: "Klickrate" }), "0,08 %");
      await userEvent.click(second);
      await waitFor(() =>
        expect(card.getByRole("button", { name: /^Klickrate: 0,08\s%/ })).toBeVisible(),
      );
      // The key that was pressed is still the one on the page, so the press counts.
      await expect(second).toBeInTheDocument();
      await waitFor(() => expect(field("Anfragequote")).toHaveFocus());
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(field("Anfragequote")).toBeNull());
    });
  },
};

/** The last sheet's value is filled in: the next record's hint still opens, as a test. */
export const HintAfterAFilledValue: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement, userEvent }) => {
    recordIn(canvasElement, "schnitt").focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(recordIn(canvasElement, "boden")).toHaveFocus();
    await sheetSays(FEW);
    changeElsewhere("boden", { anfragequote: 0.01 });
    await sheetGone();
    await userEvent.keyboard("{ArrowDown}");
    await expect(recordIn(canvasElement, "giessen")).toHaveFocus();
    await sheetSays(NO_ANSWER);
  },
};

/** On an editable card the keyboard's sheet says each name once, as on any other, as a test. */
export const HintOnAnEditableCard: Story = {
  ...EditableBoard,
  play: async ({ canvasElement, userEvent }) => {
    recordIn(canvasElement, "boden").focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(recordIn(canvasElement, "giessen")).toHaveFocus();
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
  },
};

/** What a browser reports of the mouse at a place: also when the page moved and the mouse did not. */
const mouseAt = (over: Element, clientX: number, clientY: number) => {
  for (const type of ["pointerover", "pointermove"]) {
    over.dispatchEvent(
      new PointerEvent(type, { bubbles: true, pointerType: "mouse", clientX, clientY }),
    );
  }
};

/** Rows that scroll under a still mouse take nothing from the keyboard, as a test. */
export const StillMouse: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const under = wordIn(canvasElement, "schnitt", "klickrate");
    const next = wordIn(canvasElement, "team", "anfragequote");
    mouseAt(canvas.getByRole("columnheader", { name: "Titel" }), 200, 200);
    await step("while the focus rests", async () => {
      recordIn(canvasElement, "boden").focus();
      await userEvent.keyboard("{ArrowDown}");
      mouseAt(under, 200, 200);
      await sheetSays(NO_ANSWER);
    });
    await step("while the record's sheet is open", async () => {
      mouseAt(next, 200, 200);
      await rested();
      mouseAt(canvas.getByRole("columnheader", { name: "Titel" }), 200, 200);
      await rested();
      await expect(sheet()).toHaveTextContent(NO_ANSWER);
    });
    await step("a mouse that moves and rests on a value has its own again", async () => {
      mouseAt(under, 204, 201);
      await sheetSays(FEW);
      await expect(parts()).toEqual([[null, FEW]]);
    });
    await step("one that comes in from outside moves, wherever it was before", async () => {
      recordIn(canvasElement, "boden").focus();
      await userEvent.keyboard("{ArrowDown}");
      await sheetSays(NO_ANSWER);
      under.dispatchEvent(
        new PointerEvent("pointerout", {
          bubbles: true,
          pointerType: "mouse",
          relatedTarget: document.body,
        }),
      );
      mouseAt(under, 204, 201);
      await sheetSays(FEW);
    });
  },
};

/** One of the reasons left empty: its word says all there is to say. */
const WITHOUT_A_REASON = PAGE_PROPERTIES.map((property): DatabaseProperty => {
  if (property.type !== "number") return property;
  return {
    ...property,
    unknown: (item) => {
      const said = property.unknown?.(item);
      return said?.word === "k. A." ? { ...said, reason: "" } : (said ?? null);
    },
  };
});
const NARROW: DatabaseViewConfig[] = [
  { id: "t", label: "Seiten", type: "table", shown: ["klickrate", "anfragequote"] },
];
const onOpened = fn();

/** A finger's tap on `target`, `right` px beside its middle. */
async function tap(
  userEvent: { pointer: (input: object[]) => Promise<unknown> },
  target: Element,
  right = 0,
) {
  const { left, top, width, height } = target.getBoundingClientRect();
  const coords = { clientX: left + width / 2 + right, clientY: top + height / 2 };
  const under = document.elementFromPoint(coords.clientX, coords.clientY)!;
  await userEvent.pointer([
    { keys: "[TouchA>]", target: under, coords },
    { keys: "[/TouchA]", target: under, coords },
  ]);
}
const tapped =
  (keys: boolean): Story["play"] =>
  async ({ canvasElement, step, userEvent }) => {
    const body = canvasElement.ownerDocument.body;
    const sheet = () => body.querySelector('[data-slot="hover-card-content"]');
    const wordOf = (id: string, property: string) =>
      canvasElement.querySelector(
        `[data-selection-item="${id}"] [data-property="${property}"] [data-slot="database-view-unknown"], [data-selection-item="${id}"] [data-value-details~="${property}"] [data-slot="database-view-unknown"]`,
      )!;
    const editing = () => body.querySelector("[data-popup-open]");
    onOpened.mockClear();

    await step("A tap on the word opens the reason, not the record nor a field", async () => {
      await tap(userEvent, wordOf("schnitt", "klickrate"));
      await waitFor(() => expect(sheet()).toHaveTextContent("Unter 10 Klicks im Zeitraum"));
      await expect(onOpened).not.toHaveBeenCalled();
      await expect(editing()).toBeNull();
    });

    await step("A second tap closes it, a third opens it again", async () => {
      await tap(userEvent, wordOf("schnitt", "klickrate"));
      await waitFor(() => expect(sheet()).toBeNull());
      await tap(userEvent, wordOf("schnitt", "klickrate"));
      await waitFor(() => expect(sheet()).toBeVisible());
    });

    await step("A tap on another word opens that one's instead", async () => {
      await tap(userEvent, wordOf("team", "anfragequote"));
      await waitFor(() =>
        expect(sheet()).toHaveTextContent("Auf dieser Seite wird nicht gemessen"),
      );
      await expect(onOpened).not.toHaveBeenCalled();
    });

    await step("A finger beside the short word is still on it", async () => {
      const word = wordOf("team", "anfragequote");
      await tap(userEvent, word);
      await waitFor(() => expect(sheet()).toBeNull());
      await tap(userEvent, word, word.getBoundingClientRect().width / 2 + 3);
      await waitFor(() => expect(sheet()).toBeVisible());
      await expect(onOpened).not.toHaveBeenCalled();
    });

    await step("Farther out, past the value but in a finger's room, it closes it too", async () => {
      const word = wordOf("team", "anfragequote");
      const value = word.closest("[data-value-details]")!.getBoundingClientRect();
      const past = value.width / 2 + 3;
      await tap(userEvent, word, past);
      await waitFor(() => expect(sheet()).toBeNull());
      await tap(userEvent, word, past);
      await waitFor(() => expect(sheet()).toBeVisible());
      await expect(onOpened).not.toHaveBeenCalled();
    });

    await step("A tap anywhere else closes it", async () => {
      await tap(userEvent, canvasElement.querySelector('[data-slot="database-view-toolbar"]')!);
      await waitFor(() => expect(sheet()).toBeNull());
    });

    await step("The rest of the record still opens it", async () => {
      const title = canvasElement.querySelector(
        '[data-selection-item="schnitt"] [data-slot="database-view-title"]',
      )!;
      await tap(userEvent, title);
      await waitFor(() => expect(onOpened).toHaveBeenLastCalledWith("schnitt"));
      await expect(sheet()).toBeNull();
    });

    await step("With a record chosen, a tap on the word still opens the reason", async () => {
      onOpened.mockClear();
      canvasElement.querySelector<HTMLElement>('[data-selection-item="team"]')!.focus();
      await userEvent.keyboard("[Space]");
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-selection-item="team"]')).toHaveAttribute(
          "aria-selected",
          "true",
        ),
      );
      await tap(userEvent, wordOf("schnitt", "klickrate"));
      await waitFor(() => expect(sheet()).toHaveTextContent("Unter 10 Klicks im Zeitraum"));
      await expect(onOpened).not.toHaveBeenCalled();
      await expect(editing()).toBeNull();
      await tap(userEvent, wordOf("schnitt", "klickrate"));
      await waitFor(() => expect(sheet()).toBeNull());
    });

    if (!keys) return;
    await step("A mouse on the word still opens the field that changes it", async () => {
      await userEvent.click(wordOf("schnitt", "klickrate").closest("button")!);
      await waitFor(() => expect(editing()).not.toBeNull());
    });
  };

/** For a finger the word is a key of its own: its reason opens by a tap, and nothing else does. */
export const Tapped: Story = {
  render: () => <Demo views={NARROW} onOpened={onOpened} />,
  play: tapped(false),
};

/** The same where the word stands on the key that changes the value. */
export const TappedOnAKey: Story = {
  render: () => <Demo properties={EDITED} views={NARROW} onOpened={onOpened} />,
  play: tapped(true),
};

/** A word without a reason opens nothing and has no line: a tap on it is one on its record. */
export const TappedWithoutAReason: Story = {
  render: () => <Demo properties={WITHOUT_A_REASON} views={NARROW} onOpened={onOpened} />,
  play: async ({ canvasElement, userEvent }) => {
    onOpened.mockClear();
    const cell = canvasElement.querySelector('[data-selection-item="team"]')!;
    const word = cell.querySelector('[data-slot="database-view-unknown"]')!;
    await expect(word).toHaveTextContent("k. A.");
    await expect(word.closest("[data-value-details]")).toBeNull();
    await expect(getComputedStyle(word).textDecorationLine).toBe("none");
    await expect(cell).not.toHaveTextContent("k. A.,");
    await tap(userEvent, word);
    await waitFor(() => expect(onOpened).toHaveBeenLastCalledWith("team"));
  },
};

/** A word that has gone under the pinned title is not what a finger there is on. */
export const TappedUnderTheTitle: Story = {
  render: () => (
    <div className="w-80">
      <Demo
        views={[{ ...NARROW[0]!, widths: { klickrate: 240, anfragequote: 240 } }]}
        narrow="scroll"
        pin
        onOpened={onOpened}
      />
    </div>
  ),
  play: async ({ canvasElement, step, userEvent }) => {
    onOpened.mockClear();
    const record = canvasElement.querySelector('[data-selection-item="schnitt"]')!;
    const word = record.querySelector('[data-slot="database-view-unknown"]')!;
    const title = record.querySelector('[data-slot="database-view-title"]')!;
    let scroller = record.parentElement!;
    while (scroller.scrollWidth <= scroller.clientWidth) scroller = scroller.parentElement!;
    const middle = (element: Element) => {
      const { left, width } = element.getBoundingClientRect();
      return left + width / 2;
    };
    await step("the table is scrolled until the word lies under the title", async () => {
      scroller.scrollLeft = middle(word) - middle(title);
      await waitFor(() => expect(Math.abs(middle(word) - middle(title))).toBeLessThan(3));
    });
    await step("a tap there opens the record", async () => {
      await tap(userEvent, title);
      await waitFor(() => expect(onOpened).toHaveBeenLastCalledWith("schnitt"));
      const { body } = canvasElement.ownerDocument;
      await expect(body.querySelector('[data-slot="hover-card-content"]')).toBeNull();
    });
  },
};

/** Without a record to open, a tap on such a key still fills the number in. */
export const TappedWithNothingToOpen: Story = {
  render: () => <Demo properties={EDITED} views={NARROW} opens={false} />,
  play: async ({ canvasElement, userEvent }) => {
    const word = canvasElement.querySelector('[data-slot="database-view-unknown"]')!;
    await tap(userEvent, word);
    const body = within(canvasElement.ownerDocument.body);
    await waitFor(() => expect(body.getByRole("textbox", { name: "Klickrate" })).toBeVisible());
  },
};
