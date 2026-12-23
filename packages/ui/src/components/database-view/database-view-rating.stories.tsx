import type { Meta, StoryContext, StoryObj } from "@storybook/react-vite";
import {
  createRef,
  type Dispatch,
  type Ref,
  type SetStateAction,
  useImperativeHandle,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";

import { DetailPaneLayout, StickyDetailPane } from "@/components/detail-pane/detail-pane";
import { LocaleProvider } from "@/locale/locale";
import type { Locale } from "@/locale/messages";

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
import {
  BREAD_REVIEWS,
  BREAD_REVIEWS_OF_TEN,
  GOODS,
  GOODS_PROPERTIES,
  READ_ONLY_PROPERTIES,
  REVIEW_PROPERTIES,
  REVIEW_VIEWS,
  REVIEWS,
  STARS,
} from "./story-rating";
import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

// Stars as a property: a review's in a table, as its groups and its filter, on a board and in the
// details, and the small sheet that changes them.
const meta = {
  title: "Components/DatabaseViewRating",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 700 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type DemoProps = {
  properties?: DatabaseProperty[];
  items?: DatabaseItem[];
  views?: DatabaseViewConfig[];
  view?: string;
  /** The record whose details stand open beside the records. */
  details?: string;
  /** What is searched for in a dock at the foot, open, in place of the toolbar's field. */
  dock?: string;
  /** Records another system keeps: nothing is made, renamed or erased here. */
  kept?: boolean;
  /** Hears the records after each change. */
  onSaved?: (items: DatabaseItem[]) => void;
  /** Writes the records from elsewhere, as a page's live data does. */
  arrives?: Ref<Dispatch<SetStateAction<DatabaseItem[]>>>;
};

function Demo({
  properties = REVIEW_PROPERTIES,
  items: initial = REVIEWS,
  views = REVIEW_VIEWS,
  view,
  details: initialDetails,
  dock,
  kept = false,
  onSaved,
  arrives,
}: DemoProps) {
  const [items, setItems] = useState(initial);
  useImperativeHandle(arrives, () => setItems, []);
  const [details, setDetails] = useState<string | null>(initialDetails ?? null);
  const content = <DatabaseViewContent />;
  return (
    <DatabaseView
      aria-label="Bewertungen"
      properties={properties}
      items={items}
      onItemsChange={(next) => {
        setItems(next);
        onSaved?.(next);
      }}
      views={views}
      defaultView={view}
      defaultQuery={dock}
      can={
        kept
          ? { create: false, rename: false, duplicate: false, delete: false, reorder: false }
          : undefined
      }
      onOpen={setDetails}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewFilter />
        <DatabaseViewSort />
        <DatabaseViewOptions />
        {dock === undefined ? <DatabaseViewSearch /> : <DatabaseViewSearchKey />}
        <DatabaseViewNew />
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
          <StickyDetailPane label="Bewertung" padded>
            {details !== null && <DatabaseViewDetails id={details} />}
          </StickyDetailPane>
        </DetailPaneLayout>
      )}
      {dock === undefined ? <DatabaseViewSelectionBar /> : <DatabaseViewSearchDock defaultOpen />}
    </DatabaseView>
  );
}

/** The key of a review's stars in a row, on a card or in the details. */
const starsOf = (id: string) => `[data-selection-item="${id}"] [data-property="sterne"]`;

/**
 * Reviews with their stars, one that has none (it draws nothing) and one whose stars nobody
 * knows. A press on the stars opens the sheet that changes them.
 */
export const Table: Story = {
  parameters: {
    visual: {
      viewport: { width: 1290, height: 700 },
      target: starsOf("druck"),
    },
  },
  render: () => <Demo />,
};

/**
 * Grouped by the stars, the most first and what has none last; the row of stars is the group's
 * name.
 */
export const Grouped: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 1240 } } },
  render: () => <Demo view="sterne" />,
};

/** The shop's reviews with the groups from the fewest stars up: the ones that need an answer. */
const FEWEST_FIRST: DatabaseProperty[] = REVIEW_PROPERTIES.map((property) =>
  property.type === "rating" ? { ...property, groupOrder: "asc" } : property,
);

/** The fewest stars first (`groupOrder`); what has none stands last here as well. */
export const FewestFirst: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 1240 } } },
  render: () => <Demo properties={FEWEST_FIRST} view="sterne" />,
};

/** The same as a board's columns. */
export const BoardFewestFirst: Story = {
  parameters: { visual: { viewport: { width: 1890, height: 760 } } },
  render: () => <Demo properties={FEWEST_FIRST} view="tafel" />,
};

/** One and two stars asked for; the filter's chip says them in words. */
export const Filtered: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 420 } } },
  render: () => <Demo view="schlechte" />,
};

/** A column for each number of stars. A card carried into another one takes its stars. */
export const Board: Story = {
  parameters: { visual: { viewport: { width: 1890, height: 760 } } },
  render: () => <Demo view="tafel" />,
};

/** The stars among a card's other values, on a board of something else. */
export const Cards: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 860 }, target: starsOf("druck") } },
  render: () => <Demo view="antworten" />,
};

/** As a list. */
export const List: Story = {
  render: () => <Demo view="liste" />,
};

/** One review's values, its stars among them. */
export const Details: Story = {
  parameters: {
    visual: {
      viewport: { width: 1290, height: 760 },
      target: '[data-slot="database-view-details"] [data-property="sterne"]',
      motion: [
        {
          name: "open",
          click: '[data-slot="database-view-details"] [data-property="sterne"]',
          frames: 8,
        },
      ],
    },
  },
  render: () => <Demo details="druck" />,
};

/** Stars the page does not let anyone change: read where they stand. */
export const ReadOnly: Story = {
  render: () => <Demo properties={READ_ONLY_PROPERTIES} details="klein" kept />,
};

/**
 * Averages fill their last star as far as it goes. 4,7 and 4,95 look the same at this size, so
 * the number stands in a column beside them.
 */
export const Averages: Story = {
  parameters: { visual: { viewport: { width: 900, height: 460 } } },
  render: () => (
    <Demo
      kept
      properties={GOODS_PROPERTIES}
      items={GOODS}
      views={[
        { id: "t", label: "Waren", type: "table", shown: ["schnitt", "zahl", "menge"] },
        { id: "g", label: "Nach Sternen", type: "table", groupBy: "schnitt" },
      ]}
    />
  ),
};

/** Ten stars, and three: a column is as wide as its own. */
export const OtherMax: Story = {
  parameters: { visual: { viewport: { width: 900, height: 420 } } },
  render: () => (
    <Demo
      properties={[
        { id: "zehn", label: "Von zehn", type: "rating", max: 10 },
        { id: "drei", label: "Von drei", type: "rating", max: 3 },
      ]}
      items={[
        { id: "a", title: "Holzofenbrot", values: { zehn: 7, drei: 2 } },
        { id: "b", title: "Obstkuchen", values: { zehn: 10, drei: 3 } },
        { id: "c", title: "Nussecken", values: { zehn: 3.5, drei: null } },
      ]}
      views={[{ id: "t", label: "Waren", type: "table" }]}
    />
  ),
};

/** The views a phone's switch has room for. */
const PHONE_VIEWS: DatabaseViewConfig[] = [
  { id: "alle", label: "Alle", type: "table", shown: ["sterne", "ware"] },
  { id: "sterne", label: "Nach Sternen", type: "table", groupBy: "sterne", shown: ["sterne"] },
  { id: "tafel", label: "Tafel", type: "board", groupBy: "sterne", shown: ["ware", "antwort"] },
];

/** A phone's table. The sheet's stars are keys of 44px there. */
export const Phone: Story = {
  parameters: {
    visual: {
      viewport: { width: 390, height: 760 },
      motion: [{ name: "open", click: starsOf("druck"), frames: 8 }],
    },
  },
  render: () => <Demo views={PHONE_VIEWS} />,
};

/** The details on a phone: the stars in the sheet from the bottom, pressed there as in a row. */
export const DetailsPhone: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Demo views={PHONE_VIEWS} details="druck" />,
};

const saved = fn<(items: DatabaseItem[]) => void>();
/** What the last change left a record's stars at. */
const starsSaved = (id: string): unknown =>
  saved.mock.lastCall?.[0].find((item) => item.id === id)?.values.sterne;
const titlesIn = (root: ParentNode) =>
  [...root.querySelectorAll('[data-slot="database-view-title"]')].map((title) => title.textContent);
/** The stars of the open sheet, by their names. */
const sheetOf = (root: HTMLElement) => within(root.ownerDocument.body);

/**
 * Sorts by the stars from their column's head (the first group's), and waits for the menu to be
 * gone: while it closes the page takes no press.
 */
const sortByStars = async (
  root: HTMLElement,
  user: { click: (element: Element) => Promise<void> },
  name: "Aufsteigend sortieren" | "Absteigend sortieren",
) => {
  const page = sheetOf(root);
  const [head] = within(root).getAllByRole("button", { name: "Sterne" });
  if (!head) throw new Error("The column of the stars has no head.");
  await user.click(head);
  await user.click(await page.findByRole("menuitemradio", { name }));
  await waitFor(() => expect(page.queryByRole("menu")).toBeNull());
};

const ONE_COLUMN: DatabaseViewConfig[] = [
  { id: "t", label: "Alle", type: "table", shown: ["sterne"] },
];

/** How many stars are drawn filled in the sheet, whatever is chosen. */
const filledIn = (sheet: HTMLElement) =>
  [...sheet.querySelectorAll('[role="radio"] svg')].filter((star) =>
    [...star.querySelectorAll("path")].some((path) => getComputedStyle(path).fill !== "none"),
  ).length;

/** A star pressed is the whole answer; the one given already keeps the rating. */
export const Press: Story = {
  render: () => <Demo views={ONE_COLUMN} onSaved={saved} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    saved.mockClear();
    const page = sheetOf(canvasElement);
    const cell = (title: string) => within(canvas.getByRole("row", { name: title }));
    const open = async (title: string, name: RegExp) => {
      await userEvent.click(cell(title).getByRole("button", { name }));
      return page.findByRole("radiogroup", { name: "Sterne" });
    };
    const closed = () => waitFor(() => expect(page.queryByRole("radiogroup")).toBeNull());

    await step("the value is one sentence, the sheet a key for each number of stars", async () => {
      const sheet = await open("Kam zerdrückt an", /^Sterne: 2 von 5 Sternen$/);
      const keys = within(sheet).getAllByRole("radio");
      await expect(keys.map((key) => key.getAttribute("aria-label"))).toEqual([
        "1 Stern",
        "2 Sterne",
        "3 Sterne",
        "4 Sterne",
        "5 Sterne",
      ]);
      await expect(keys[1]).toBeChecked();
    });
    await step("a star pressed is given, and the sheet closes", async () => {
      await userEvent.click(page.getByRole("radio", { name: "4 Sterne" }));
      await closed();
      await expect(starsSaved("druck")).toBe(4);
      await expect(
        cell("Kam zerdrückt an").getByRole("button", { name: "Sterne: 4 von 5 Sternen" }),
      ).toHaveFocus();
    });
    await step("pressed again it stays, and nothing is saved", async () => {
      await open("Kam zerdrückt an", /^Sterne: 4 von/);
      await userEvent.click(page.getByRole("radio", { name: "4 Sterne" }));
      await closed();
      await expect(saved).toHaveBeenCalledTimes(1);
    });
    await step("the key under the stars takes them away", async () => {
      await open("Kam zerdrückt an", /^Sterne: 4 von/);
      await userEvent.click(page.getByRole("button", { name: "Entfernen" }));
      await closed();
      await expect(starsSaved("druck")).toBeNull();
    });
    await step("without stars the sheet has nothing to take away", async () => {
      await open("Ohne Sterne, nur Text", /^Sterne hinzufügen$/);
      await expect(page.queryByRole("button", { name: "Entfernen" })).toBeNull();
      await userEvent.click(page.getByRole("radio", { name: "1 Stern" }));
      await closed();
      await expect(starsSaved("ohne")).toBe(1);
    });
    await step("a press on the word for unknown stars gives them", async () => {
      // The key keeps what every value's has: the word with its reason, and the sheet that says it.
      const unknown = /^Sterne: k\. A\. ?, Im alten Laden gab es keine Sterne$/;
      await expect(
        cell("Seit der Eröffnung dabei").getByRole("button", { name: unknown }),
      ).toHaveAttribute("data-value-details", "sterne");
      await open("Seit der Eröffnung dabei", unknown);
      await userEvent.click(page.getByRole("radio", { name: "5 Sterne" }));
      await closed();
      await expect(starsSaved("alt")).toBe(5);
    });
  },
};

/** The same by the keys: a digit, the arrows and Enter, Escape, Backspace. */
export const Keyboard: Story = {
  render: () => <Demo views={ONE_COLUMN} onSaved={saved} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    saved.mockClear();
    const page = sheetOf(canvasElement);
    const key = (title: string) =>
      within(canvas.getByRole("row", { name: title })).getByRole("button", { name: /^Sterne/ });
    const open = async (title: string) => {
      key(title).focus();
      await userEvent.keyboard("{Enter}");
      const sheet = await page.findByRole("radiogroup", { name: "Sterne" });
      await waitFor(() => expect(sheet.contains(document.activeElement)).toBe(true));
    };
    const closed = async (title: string) => {
      await waitFor(() => expect(page.queryByRole("radiogroup")).toBeNull());
      await waitFor(() => expect(key(title)).toHaveFocus());
    };

    await step("a digit is that many stars", async () => {
      await open("Kam zerdrückt an");
      await expect(page.getByRole("radio", { name: "2 Sterne" })).toHaveFocus();
      await userEvent.keyboard("5");
      await closed("Kam zerdrückt an");
      await expect(starsSaved("druck")).toBe(5);
    });
    await step("a digit there is no star for does nothing", async () => {
      await open("Kam zerdrückt an");
      await userEvent.keyboard("7");
      await expect(page.getByRole("radio", { name: "5 Sterne" })).toBeChecked();
    });
    await step("the arrows go from star to star, and Enter takes the one they are on", async () => {
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      await expect(page.getByRole("radio", { name: "3 Sterne" })).toBeChecked();
      await expect(starsSaved("druck")).toBe(5);
      await userEvent.keyboard("{Enter}");
      await closed("Kam zerdrückt an");
      await expect(starsSaved("druck")).toBe(3);
    });
    await step("a step is seen, though the pointer rests on another star", async () => {
      await open("Kam zerdrückt an");
      const sheet = page.getByRole("radiogroup", { name: "Sterne" });
      await userEvent.hover(page.getByRole("radio", { name: "5 Sterne" }));
      await expect(filledIn(sheet)).toBe(5);
      await userEvent.keyboard("{ArrowRight}");
      await expect(page.getByRole("radio", { name: "4 Sterne" })).toBeChecked();
      await expect(filledIn(sheet)).toBe(4);
      await userEvent.keyboard("{Escape}");
      await closed("Kam zerdrückt an");
    });
    await step("the arrows go round at either end", async () => {
      await open("Kruste wie früher");
      for (const [arrow, name] of [
        ["{ArrowRight}", "1 Stern"],
        ["{ArrowLeft}", "5 Sterne"],
        ["{ArrowDown}", "1 Stern"],
        ["{ArrowUp}", "5 Sterne"],
      ] as const) {
        await userEvent.keyboard(arrow);
        await expect(page.getByRole("radio", { name })).toBeChecked();
        await expect(page.getByRole("radio", { name })).toHaveFocus();
      }
      await userEvent.keyboard("{Escape}");
      await closed("Kruste wie früher");
      await open("Ohne Sterne, nur Text");
      await userEvent.keyboard("{ArrowLeft}");
      await expect(page.getByRole("radio", { name: "5 Sterne" })).toBeChecked();
      await userEvent.keyboard("{Escape}");
      await closed("Ohne Sterne, nur Text");
    });
    await step("Escape leaves the stars as they were", async () => {
      await open("Kam zerdrückt an");
      await userEvent.keyboard("{ArrowRight}{Escape}");
      await closed("Kam zerdrückt an");
      await expect(starsSaved("druck")).toBe(3);
    });
    await step("from no star the first step is to one", async () => {
      await open("Ohne Sterne, nur Text");
      await userEvent.keyboard("{ArrowRight}");
      await expect(page.getByRole("radio", { name: "1 Stern" })).toBeChecked();
      await userEvent.keyboard("{ArrowRight}{Enter}");
      await closed("Ohne Sterne, nur Text");
      await expect(starsSaved("ohne")).toBe(2);
    });
    await step("Backspace takes them away", async () => {
      await open("Ohne Sterne, nur Text");
      await userEvent.keyboard("{Backspace}");
      await closed("Ohne Sterne, nur Text");
      await expect(starsSaved("ohne")).toBeNull();
    });
  },
};

/**
 * What a sheet shows from the moment it is closed until it is gone: its height and its stars, read
 * after each change of its content, so nothing that stands there for one frame is missed.
 */
async function whileLeaving(sheet: HTMLElement, answer: () => Promise<void>) {
  const seen: { height: number; stars: number }[] = [];
  const watch = new MutationObserver(() => {
    if (sheet.isConnected && sheet.hasAttribute("data-closed")) {
      seen.push({ height: sheet.offsetHeight, stars: filledIn(sheet) });
    }
  });
  watch.observe(sheet, { attributes: true, childList: true, subtree: true });
  await answer();
  await waitFor(() => expect(sheet.isConnected).toBe(false));
  watch.disconnect();
  await expect(seen.length).toBeGreaterThan(0);
  return {
    heights: [...new Set(seen.map(({ height }) => height))],
    stars: [...new Set(seen.map(({ stars }) => stars))],
  };
}

/** The sheet leaves as tall as it was, and shows what was taken. */
export const Leaving: Story = {
  render: () => <Demo views={ONE_COLUMN} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const page = sheetOf(canvasElement);
    const open = async (title: string) => {
      const row = within(canvas.getByRole("row", { name: title }));
      row.getByRole("button", { name: /^Sterne/ }).focus();
      await userEvent.keyboard("{Enter}");
      const stars = await page.findByRole("radiogroup", { name: "Sterne" });
      await waitFor(() => expect(stars.contains(document.activeElement)).toBe(true));
      const sheet = stars.closest<HTMLElement>('[data-slot="popover-content"]');
      if (!sheet) throw new Error("The stars stand in no sheet.");
      return { sheet, height: sheet.offsetHeight };
    };
    const press = (role: "radio" | "button", name: string) => () =>
      userEvent.click(page.getByRole(role, { name }));

    await step("a first rating", async () => {
      const { sheet, height } = await open("Ohne Sterne, nur Text");
      const left = await whileLeaving(sheet, press("radio", "4 Sterne"));
      await expect(left).toEqual({ heights: [height], stars: [4] });
    });
    await step("the stars taken away by their key", async () => {
      const { sheet, height } = await open("Ohne Sterne, nur Text");
      const left = await whileLeaving(sheet, press("button", "Entfernen"));
      await expect(left).toEqual({ heights: [height], stars: [0] });
    });
    await step("a digit, with the pointer resting on another star", async () => {
      const { sheet, height } = await open("Kam zerdrückt an");
      await userEvent.hover(page.getByRole("radio", { name: "3 Sterne" }));
      await expect(filledIn(sheet)).toBe(3);
      const left = await whileLeaving(sheet, () => userEvent.keyboard("5"));
      await expect(left).toEqual({ heights: [height], stars: [5] });
    });
    await step("the stars taken away by Backspace", async () => {
      const { sheet, height } = await open("Kam zerdrückt an");
      const left = await whileLeaving(sheet, () => userEvent.keyboard("{Backspace}"));
      await expect(left).toEqual({ heights: [height], stars: [0] });
    });
    await step("left by Escape after a step, it shows the stars that stay", async () => {
      const { sheet, height } = await open("Falsche Sorte geliefert");
      await userEvent.hover(page.getByRole("radio", { name: "5 Sterne" }));
      await expect(filledIn(sheet)).toBe(5);
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      await expect(filledIn(sheet)).toBe(3);
      const left = await whileLeaving(sheet, () => userEvent.keyboard("{Escape}"));
      await expect(left).toEqual({ heights: [height], stars: [1] });
    });
  },
};

/** A finger on a star shows what it gives, as the pointer does, and gives it when it lifts. */
export const Touch: Story = {
  render: () => <Demo views={ONE_COLUMN} onSaved={saved} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    saved.mockClear();
    const page = sheetOf(canvasElement);
    const open = async (title: string) => {
      const row = within(canvas.getByRole("row", { name: title }));
      await userEvent.click(row.getByRole("button", { name: /^Sterne/ }));
      return page.findByRole("radiogroup", { name: "Sterne" });
    };
    const stars = await open("Kam zerdrückt an");
    const fourth = page.getByRole("radio", { name: "4 Sterne" });
    await step("held, the stars fill up to it and nothing is given", async () => {
      await userEvent.pointer({ keys: "[TouchA>]", target: fourth });
      await waitFor(() => expect(filledIn(stars)).toBe(4));
      await expect(saved).not.toHaveBeenCalled();
    });
    await step("lifted, they are given", async () => {
      await userEvent.pointer({ keys: "[/TouchA]", target: fourth });
      await waitFor(() => expect(starsSaved("druck")).toBe(4));
      await waitFor(() => expect(page.queryByRole("radiogroup")).toBeNull());
    });
    await step("a finger that starts to scroll there gives nothing", async () => {
      const sheet = await open("Falsche Sorte geliefert");
      const third = page.getByRole("radio", { name: "3 Sterne" });
      const finger = { pointerType: "touch", pointerId: 7, isPrimary: true, bubbles: true };
      third.dispatchEvent(new PointerEvent("pointerover", finger));
      third.dispatchEvent(new PointerEvent("pointerdown", finger));
      await waitFor(() => expect(filledIn(sheet)).toBe(3));
      third.dispatchEvent(new PointerEvent("pointercancel", finger));
      third.dispatchEvent(new PointerEvent("pointerout", finger));
      await waitFor(() => expect(filledIn(sheet)).toBe(1));
      await expect(saved).toHaveBeenCalledTimes(1);
    });
  },
};

/** An average that may be changed: the arrows go to the whole stars beside it. */
export const KeyboardFromAnAverage: Story = {
  render: () => (
    <Demo
      properties={[STARS]}
      items={[
        { id: "kiste", title: "Brotkiste im Abo", values: { sterne: 4.4 } },
        { id: "blech", title: "Obstkuchen vom Blech", values: { sterne: 4.05 } },
        { id: "datschi", title: "Zwetschgendatschi", values: { sterne: 0.5 } },
      ]}
      views={ONE_COLUMN}
      onSaved={saved}
    />
  ),
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    saved.mockClear();
    const page = sheetOf(canvasElement);
    await step("opened and left, it keeps its decimals", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Sterne: 4,4 von 5 Sternen" }));
      await page.findByRole("radiogroup", { name: "Sterne" });
      await expect(page.queryByRole("radio", { checked: true })).toBeNull();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(page.queryByRole("radiogroup")).toBeNull());
      await expect(saved).not.toHaveBeenCalled();
    });
    await step("a step on is five", async () => {
      canvas.getByRole("button", { name: "Sterne: 4,4 von 5 Sternen" }).focus();
      await userEvent.keyboard("{Enter}");
      const sheet = await page.findByRole("radiogroup", { name: "Sterne" });
      await waitFor(() => expect(sheet.contains(document.activeElement)).toBe(true));
      await userEvent.keyboard("{ArrowRight}{Enter}");
      await waitFor(() => expect(starsSaved("kiste")).toBe(5));
    });
    await step("a step back is the whole star before it, never a way round to five", async () => {
      for (const [title, id, key, stars] of [
        ["Obstkuchen vom Blech", "blech", "{ArrowLeft}", 4],
        ["Zwetschgendatschi", "datschi", "{ArrowUp}", 1],
      ] as const) {
        const row = within(canvas.getByRole("row", { name: title }));
        row.getByRole("button", { name: /^Sterne/ }).focus();
        await userEvent.keyboard("{Enter}");
        const sheet = await page.findByRole("radiogroup", { name: "Sterne" });
        await waitFor(() => expect(sheet.contains(document.activeElement)).toBe(true));
        await userEvent.keyboard(`${key}{Enter}`);
        await waitFor(() => expect(page.queryByRole("radiogroup")).toBeNull());
        await expect(starsSaved(id)).toBe(stars);
      }
    });
  },
};

/** Of ten stars „10“ can be typed: a digit steps there, and Enter takes it. */
export const KeyboardOfTen: Story = {
  render: () => (
    <Demo
      properties={[{ ...STARS, max: 10 }]}
      items={[{ id: "brot", title: "Holzofenbrot", values: { sterne: 7 } }]}
      views={ONE_COLUMN}
      onSaved={saved}
    />
  ),
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    saved.mockClear();
    const page = sheetOf(canvasElement);
    canvas.getByRole("button", { name: "Sterne: 7 von 10 Sternen" }).focus();
    await userEvent.keyboard("{Enter}");
    const sheet = await page.findByRole("radiogroup", { name: "Sterne" });
    await waitFor(() => expect(sheet.contains(document.activeElement)).toBe(true));
    await step("the first digit is a step, not the answer", async () => {
      await userEvent.keyboard("1");
      await expect(page.getByRole("radio", { name: "1 Stern" })).toBeChecked();
      await expect(page.getByRole("radio", { name: "1 Stern" })).toHaveFocus();
      await expect(saved).not.toHaveBeenCalled();
    });
    await step("a nought after it is ten, and Enter takes it", async () => {
      await userEvent.keyboard("0");
      await expect(page.getByRole("radio", { name: "10 Sterne" })).toBeChecked();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(page.queryByRole("radiogroup")).toBeNull());
      await expect(starsSaved("brot")).toBe(10);
    });
  },
};

const arrives = createRef<Dispatch<SetStateAction<DatabaseItem[]>>>();

/** The same record is rated elsewhere while its sheet stands open. */
export const RatedElsewhere: Story = {
  render: () => <Demo views={ONE_COLUMN} onSaved={saved} arrives={arrives} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    saved.mockClear();
    const page = sheetOf(canvasElement);
    const key = (title: string) =>
      within(canvas.getByRole("row", { name: title })).getByRole("button", { name: /^Sterne/ });
    const open = async (title: string) => {
      key(title).focus();
      await userEvent.keyboard("{Enter}");
      const sheet = await page.findByRole("radiogroup", { name: "Sterne" });
      await waitFor(() => expect(sheet.contains(document.activeElement)).toBe(true));
      return sheet;
    };
    const rate = (id: string, sterne: number) =>
      arrives.current?.((items) =>
        items.map((item) =>
          item.id === id ? { ...item, values: { ...item.values, sterne } } : item,
        ),
      );
    const closed = () => waitFor(() => expect(page.queryByRole("radiogroup")).toBeNull());

    await step("the open sheet shows the new stars, and leaving keeps them", async () => {
      const sheet = await open("Kam zerdrückt an");
      rate("druck", 5);
      await waitFor(() => expect(filledIn(sheet)).toBe(5));
      await userEvent.click(canvasElement.ownerDocument.body);
      await closed();
      await expect(saved).not.toHaveBeenCalled();
      await expect(key("Kam zerdrückt an")).toHaveAccessibleName("Sterne: 5 von 5 Sternen");
    });
    await step("so does Enter where nothing was chosen", async () => {
      await open("Gut, aber klein");
      rate("klein", 1);
      await waitFor(() =>
        expect(key("Gut, aber klein")).toHaveAccessibleName("Sterne: 1 von 5 Sternen"),
      );
      await userEvent.keyboard("{Enter}");
      await closed();
      await expect(saved).not.toHaveBeenCalled();
    });
    await step("an arrow goes on from the stars that are shown", async () => {
      const sheet = await open("Verpackung ist viel besser");
      rate("karton", 1);
      await waitFor(() => expect(filledIn(sheet)).toBe(1));
      await userEvent.keyboard("{ArrowRight}{Enter}");
      await closed();
      await expect(starsSaved("karton")).toBe(2);
    });
    await step("what the arrows chose here is taken", async () => {
      await open("Falsche Sorte geliefert");
      await userEvent.keyboard("{ArrowRight}");
      rate("sorte", 5);
      await userEvent.click(canvasElement.ownerDocument.body);
      await closed();
      await expect(starsSaved("sorte")).toBe(2);
    });
  },
};

/**
 * On a card, as a test. The name of stars nobody knows is their key, and the focus goes with them
 * to the line they get and back; who goes on to another field is not fetched back from it.
 */
export const OnACard: Story = {
  render: () => (
    <>
      <input aria-label="Notiz" className="mb-4 rounded-sm border border-line px-2" />
      <Demo view="antworten" onSaved={saved} arrives={arrives} />
    </>
  ),
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    saved.mockClear();
    const page = sheetOf(canvasElement);
    const note = canvas.getByRole("textbox", { name: "Notiz" });
    const old = () => {
      const card = canvasElement.querySelector<HTMLElement>('[data-selection-item="alt"]');
      if (!card) throw new Error("The card has gone.");
      return within(card);
    };
    const name = () => old().getByRole("button", { name: "Sterne" });
    const stars = (count: number) =>
      old().getByRole("button", { name: `Sterne: ${count} von 5 Sternen` });
    const open = async (key: HTMLElement) => {
      await userEvent.click(key);
      return page.findByRole("radiogroup", { name: "Sterne" });
    };
    const closed = () => waitFor(() => expect(page.queryByRole("radiogroup")).toBeNull());
    const write = (sterne: number | null) =>
      arrives.current?.((items) =>
        items.map((item) =>
          item.id === "alt" ? { ...item, values: { ...item.values, sterne } } : item,
        ),
      );
    /** Long enough for a focus that is brought back late to be seen. */
    const settled = () => new Promise((resolve) => setTimeout(resolve, 300));

    await step("the name is the key, described by the word and its reason", async () => {
      await expect(name()).toHaveAccessibleDescription(
        /^k\. A\. ?, Im alten Laden gab es keine Sterne$/,
      );
    });
    await step("a star pressed: the stars get a line, and their key the focus", async () => {
      await open(name());
      await userEvent.click(page.getByRole("radio", { name: "4 Sterne" }));
      await closed();
      await expect(starsSaved("alt")).toBe(4);
      await waitFor(() => expect(stars(4)).toHaveFocus());
      await expect(old().queryByText("k. A.")).toBeNull();
    });
    await step("on to another field, which keeps the focus as the stars change", async () => {
      await userEvent.click(note);
      write(5);
      await waitFor(() => expect(stars(5)).toBeVisible());
      await settled();
      await expect(note).toHaveFocus();
    });
    const openByKeys = async () => {
      await userEvent.keyboard("{Enter}");
      const sheet = await page.findByRole("radiogroup", { name: "Sterne" });
      await waitFor(() => expect(sheet.contains(document.activeElement)).toBe(true));
    };
    await step("taken away by the keys: back among the unknown ones, with the focus", async () => {
      stars(5).focus();
      await openByKeys();
      await userEvent.keyboard("{Backspace}");
      await closed();
      await expect(starsSaved("alt")).toBeNull();
      await waitFor(() => expect(name()).toHaveFocus());
    });
    await step("chosen by the arrows and left for a field, which keeps the focus", async () => {
      await openByKeys();
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      await expect(page.getByRole("radio", { name: "2 Sterne" })).toHaveFocus();
      await userEvent.click(note);
      await closed();
      await expect(starsSaved("alt")).toBe(2);
      await waitFor(() => expect(stars(2)).toBeVisible());
      await settled();
      await expect(note).toHaveFocus();
    });
    await step("the same where the card is drawn before the field has the focus", async () => {
      write(null);
      await waitFor(() => expect(name()).toBeVisible());
      name().focus();
      await openByKeys();
      // Between leaving the star and coming to the field the page itself has the focus, and a
      // browser may draw the record's new stars then.
      page
        .getByRole("radio", { name: "1 Stern" })
        .addEventListener("focusout", () => flushSync(() => write(1)), { once: true });
      await userEvent.keyboard("{ArrowRight}");
      await expect(page.getByRole("radio", { name: "1 Stern" })).toHaveFocus();
      await userEvent.click(note);
      await closed();
      await waitFor(() => expect(stars(1)).toBeVisible());
      await settled();
      await expect(note).toHaveFocus();
    });
  },
};

/** How wide the columns of a narrow table are drawn, and whether they fit into it. */
function columnsIn(root: HTMLElement) {
  const table = root.querySelector<HTMLElement>('[data-slot="database-view-table"]');
  if (!table) throw new Error("There is no table.");
  const [title = 0, stars = 0] = [
    ...table.querySelectorAll<HTMLElement>('[role="columnheader"]'),
  ].map((head) => head.getBoundingClientRect().width);
  return { box: table.clientWidth, content: table.scrollWidth, title, stars };
}

/** On a phone the title gives way to the stars, not to a long name of their column. */
export const NarrowWithALongName: Story = {
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
  render: () => (
    <div className="w-[358px]">
      <Demo
        properties={[{ ...STARS, label: "Durchschnittliche Kundenbewertung" }]}
        items={REVIEWS.slice(0, 5)}
        views={ONE_COLUMN}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { box, content, title, stars } = columnsIn(canvasElement);
    await expect(content).toBeLessThanOrEqual(box);
    await expect(title).toBeGreaterThanOrEqual(Math.floor(box * 0.45));
    await expect(stars).toBeGreaterThanOrEqual(103);
  },
};

/** A title's width set on a desktop does not push ten stars out of a phone's table. */
export const NarrowWithATitleSet: Story = {
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
  render: () => (
    <div className="w-[358px]">
      <Demo
        properties={[{ ...STARS, max: 10 }]}
        items={REVIEWS.slice(0, 5)}
        views={[{ id: "t", label: "Alle", type: "table", widths: { title: 300 } }]}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { box, content, stars } = columnsIn(canvasElement);
    await expect(content).toBeLessThanOrEqual(box);
    await expect(stars).toBeGreaterThanOrEqual(183);
  },
};

/** The records that have stars: no group without any stands in the view. */
const RATED = REVIEWS.filter(({ values }) => typeof values.sterne === "number");

/** A press on „Neu“, a title and Enter; Escape closes the field for the next one. */
async function writeNew(
  {
    click,
    keyboard,
  }: { click: (key: Element) => Promise<void>; keyboard: (text: string) => Promise<void> },
  key: HTMLElement | undefined,
  title: string,
) {
  if (!key) throw new Error("There is no key for a new record.");
  await click(key);
  await waitFor(() =>
    expect(document.activeElement?.closest('[data-slot="database-view-draft"]')).not.toBeNull(),
  );
  // A card's title is a wrapping field, which the browser types into, not the test's keyboard.
  document.execCommand("insertText", false, title);
  await keyboard("{Enter}{Escape}");
  await waitFor(() =>
    expect(saved.mock.lastCall?.[0].some((item) => item.title === title)).toBe(true),
  );
  return saved.mock.lastCall?.[0].find((item) => item.title === title)?.values.sterne ?? null;
}

/** „Neu“ outside the columns starts a review nobody has rated; in a column it takes its stars. */
export const NewOnABoard: Story = {
  render: () => <Demo view="tafel" items={RATED} onSaved={saved} />,
  play: async ({ canvas, step, userEvent }) => {
    saved.mockClear();
    await step("from the toolbar, in a column that comes with it", async () => {
      await expect(canvas.queryByRole("rowgroup", { name: "Ohne Angabe" })).toBeNull();
      const [toolbar] = canvas.getAllByRole("button", { name: "Neu" });
      await expect(await writeNew(userEvent, toolbar, "Noch nicht bewertet")).toBeNull();
      const none = canvas.getByRole("rowgroup", { name: "Ohne Angabe" });
      await expect(titlesIn(none)).toEqual(["Noch nicht bewertet"]);
    });
    await step("at the foot of four stars", async () => {
      const four = within(canvas.getByRole("rowgroup", { name: "4 Sterne" }));
      const foot = four.getByRole("button", { name: "Neu" });
      await expect(await writeNew(userEvent, foot, "Gut verpackt")).toBe(4);
    });
  },
};

/**
 * The same in a table by stars: its first group holds five, and nobody gave them. The group it
 * starts in stands last, and the field is in sight all the same.
 */
export const NewInATableByStars: Story = {
  render: () => <Demo view="sterne" items={RATED} onSaved={saved} />,
  play: async ({ canvas, userEvent }) => {
    saved.mockClear();
    const [toolbar] = canvas.getAllByRole("button", { name: "Neu" });
    if (!toolbar) throw new Error("There is no key for a new record.");
    await userEvent.click(toolbar);
    await waitFor(() =>
      expect(focused()?.closest('[data-slot="database-view-draft"]')).not.toBeNull(),
    );
    await waitFor(() => {
      const field = focused()?.getBoundingClientRect();
      void expect(field?.top).toBeGreaterThanOrEqual(0);
      void expect(field?.bottom).toBeLessThanOrEqual(window.innerHeight);
    });
    await userEvent.keyboard("{Escape}");
    await expect(await writeNew(userEvent, toolbar, "Noch nicht bewertet")).toBeNull();
    await expect(canvas.getByRole("rowgroup", { name: "Ohne Angabe" })).toBeVisible();
    await expect(groupNames(canvas).at(-1)).toBe("Ohne Angabe");
  },
};

/** The view's groups by name, in the order they stand. */
const groupNames = (canvas: { getAllByRole: (role: string) => HTMLElement[] }) =>
  canvas
    .getAllByRole("rowgroup")
    .map((group) => group.getAttribute("aria-label"))
    .filter((name) => name !== null);

const RISING = ["1 Stern", "2 Sterne", "3 Sterne", "4 Sterne", "5 Sterne", "Ohne Angabe"];
const FALLING = [...RISING.slice(0, 5).toReversed(), "Ohne Angabe"];

/** The groups run as the view sorts by the stars, else as the property says; none is last. */
export const GroupOrder: Story = {
  render: () => <Demo properties={FEWEST_FIRST} view="sterne" />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    await step("the property says from the fewest up", async () => {
      await expect(groupNames(canvas)).toEqual(RISING);
      await expect(titlesIn(canvasElement)[0]).toBe("Falsche Sorte geliefert");
    });
    await step("a sort by the stars goes before it", async () => {
      await sortByStars(canvasElement, userEvent, "Absteigend sortieren");
      await waitFor(() => expect(groupNames(canvas)).toEqual(FALLING));
      await sortByStars(canvasElement, userEvent, "Aufsteigend sortieren");
      await waitFor(() => expect(groupNames(canvas)).toEqual(RISING));
    });
  },
};

/** Many reviews, more good than bad, as a shop has them: the groups are of all sizes. */
const MANY: DatabaseItem[] = (
  [
    [5, 40],
    [4, 18],
    [3, 7],
    [2, 3],
    [1, 5],
    [null, 12],
  ] as const
).flatMap(([sterne, count]) =>
  Array.from({ length: count }, (_, index) => ({
    id: `${sterne ?? "ohne"}-${index}`,
    // Titles that do not stand in their order, so that a sort by them moves the rows.
    title: `Bewertung ${String(((index * 7) % count) + 1).padStart(2, "0")}`,
    values: { sterne },
  })),
);

const BY_STARS: DatabaseViewConfig[] = (["table", "list", "board"] as const).map((type) => ({
  id: type,
  label: type,
  type,
  groupBy: "sterne",
  shown: ["sterne"],
}));

/** The rows or cards that are on their way to another place. */
const travelling = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>("[data-glide]")].filter((part) =>
    part
      .getAnimations()
      .some(
        (animation) =>
          animation instanceof CSSTransition && animation.transitionProperty === "translate",
      ),
  );

/** Every place the open menu stands at, frame by frame, until it is gone. */
const placesOfMenu = async () => {
  const places = new Set<number>();
  for (;;) {
    const menu = document.querySelector('[data-slot="menu-content"]');
    if (!menu) return [...places];
    // Its middle: the sheet grows and shrinks about its own corner.
    places.add(Math.round(menu.parentElement?.getBoundingClientRect().top ?? 0));
    await new Promise(requestAnimationFrame);
  }
};

const inSight = (element: Element | null | undefined) => {
  const box = element?.getBoundingClientRect();
  return box !== undefined && box.top >= 0 && box.bottom <= window.innerHeight;
};

/**
 * Sorted by the stars from a column's head, the groups turn round at once with their rows in
 * them: nothing travels, the menu closes where it stood, and the focus goes to the same head in the
 * group that stands there now.
 */
export const SortTurnsTheGroups: Story = {
  render: () => <Demo views={BY_STARS} view="table" items={MANY} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const page = sheetOf(canvasElement);
    const heads = () => canvas.getAllByRole("button", { name: "Sterne" });
    const choose = async (head: HTMLElement | undefined, name: string) => {
      if (!head) throw new Error("The column of the stars has no head.");
      await userEvent.click(head);
      const choice = await page.findByRole("menuitemradio", { name });
      // It has grown to its size and place before anything is chosen.
      await waitFor(() =>
        expect(choice.closest('[data-slot="menu-content"]')?.getAnimations()).toEqual([]),
      );
      const stood = Math.round(
        choice.closest('[data-slot="menu-positioner"]')?.getBoundingClientRect().top ?? 0,
      );
      const places = [stood];
      const watched = placesOfMenu().then((seen) => places.push(...seen));
      await userEvent.click(choice);
      const moving = travelling(canvasElement).length;
      await watched;
      return { moving, places: [...new Set(places)] };
    };
    await step("no row travels and the menu closes where it stood", async () => {
      const { moving, places } = await choose(heads()[0], "Aufsteigend sortieren");
      await expect(groupNames(canvas)).toEqual(RISING);
      await expect(moving).toBe(0);
      await expect(places).toHaveLength(1);
    });
    await step("the first group's head has the focus, and Tab scrolls nothing", async () => {
      await expect(focused()).toBe(heads()[0]);
      const scrolled = window.scrollY;
      await userEvent.tab();
      await expect(window.scrollY).toBe(scrolled);
    });
    await step("scrolled far down, the focus stays in sight as well", async () => {
      heads()[4]?.scrollIntoView({ block: "center" });
      const scrolled = window.scrollY;
      const { moving, places } = await choose(heads()[4], "Absteigend sortieren");
      await expect(moving).toBe(0);
      await expect(places).toHaveLength(1);
      await expect(window.scrollY).toBe(scrolled);
      await expect(heads()).toContain(focused());
      await expect(inSight(focused())).toBe(true);
    });
    await step("a sort inside the groups still moves the rows", async () => {
      window.scrollTo(0, 0);
      const [title] = canvas.getAllByRole("button", { name: "Titel" });
      const { moving } = await choose(title, "Aufsteigend sortieren");
      await expect(moving).toBeGreaterThan(0);
      await expect(focused()).toBe(title);
    });
  },
};

/** The same from the toolbar, in the views that have no heads: nothing travels there either. */
const sortFromTheToolbar: Story["play"] = async ({ canvas, canvasElement, userEvent }) => {
  const page = sheetOf(canvasElement);
  await userEvent.click(canvas.getByRole("button", { name: "Sortieren" }));
  await userEvent.click(await page.findByRole("menuitemradio", { name: "Sterne" }));
  await expect(travelling(canvasElement)).toEqual([]);
  await expect(groupNames(canvas)).toEqual(RISING);
  await userEvent.click(page.getByRole("menuitemradio", { name: "Titel" }));
  await expect(groupNames(canvas)).toEqual(FALLING);
  await expect(travelling(canvasElement)).toEqual([]);
  await userEvent.click(page.getByRole("menuitemradio", { name: "Eigene Reihenfolge" }));
  await expect(travelling(canvasElement).length).toBeGreaterThan(0);
};

export const SortTurnsAList: Story = {
  render: () => <Demo views={BY_STARS} view="list" items={MANY} />,
  play: sortFromTheToolbar,
};

export const SortTurnsABoard: Story = {
  parameters: { visual: { viewport: { width: 1890, height: 760 } } },
  render: () => <Demo views={BY_STARS} view="board" items={MANY} />,
  play: sortFromTheToolbar,
};

/**
 * „Neu“ in the toolbar opens its field in the last group, a long way down. Given up with Escape,
 * the page stands where it was and the key that was pressed has the focus again.
 */
export const NewGivenUp: Story = {
  render: () => <Demo views={BY_STARS} view="table" items={MANY} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const [toolbar] = canvas.getAllByRole("button", { name: "Neu" });
    if (!toolbar) throw new Error("There is no key for a new record.");
    const opened = async (key: HTMLElement) => {
      await userEvent.click(key);
      await waitFor(() =>
        expect(focused()?.closest('[data-slot="database-view-draft"]')).not.toBeNull(),
      );
    };
    await step("from the toolbar", async () => {
      window.scrollTo(0, 24);
      // Pressed, a key that is partly out of sight is scrolled into it.
      toolbar.focus();
      const stood = window.scrollY;
      await opened(toolbar);
      await expect(window.scrollY).toBeGreaterThan(stood + 400);
      await userEvent.keyboard("Doch nicht{Escape}");
      await waitFor(() => expect(focused()).toBe(toolbar));
      await expect(window.scrollY).toBe(stood);
    });
    await step("from the foot of a group, and with an empty field left by Enter", async () => {
      const foot = canvasElement.querySelector<HTMLElement>('[data-slot="database-view-add"]');
      if (!foot) throw new Error("The first group has no key for a new record.");
      foot.focus();
      const stood = window.scrollY;
      await opened(foot);
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(focused()).toBe(foot));
      await expect(window.scrollY).toBe(stood);
    });
    await step("once a record is made the page stays with it", async () => {
      window.scrollTo(0, 0);
      await opened(toolbar);
      await userEvent.keyboard("Noch nicht bewertet{Enter}{Escape}");
      const made = await canvas.findByRole("row", { name: "Noch nicht bewertet" });
      await expect(inSight(made)).toBe(true);
    });
  },
};

/** On a board from the fewest up, Alt and an arrow and the menu go the way the columns stand. */
export const MoveFewestFirst: Story = {
  parameters: { visual: { viewport: { width: 1890, height: 760 } } },
  render: () => <Demo properties={FEWEST_FIRST} view="tafel" onSaved={saved} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    saved.mockClear();
    const page = sheetOf(canvasElement);
    const card = (id: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-selection-item="${id}"]`) ?? canvasElement;
    await step("one column on is a star more", async () => {
      card("druck").focus();
      await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}");
      await waitFor(() => expect(starsSaved("druck")).toBe(3));
    });
    await step("after five comes the column without a rating, the last", async () => {
      await expect(groupNames(canvas).slice(-2)).toEqual(["5 Sterne", "Ohne Angabe"]);
      card("beste").focus();
      await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}");
      await waitFor(() => expect(starsSaved("beste")).toBeNull());
    });
    await step("the menu lists them in the same order", async () => {
      await userEvent.pointer({ keys: "[MouseRight]", target: card("druck") });
      await enter(
        userEvent.keyboard,
        await page.findByRole("menuitem", { name: "Verschieben nach" }),
      );
      await page.findByRole("menuitemradio", { name: "1 Stern" });
      const names = page.getAllByRole("menuitemradio").map((entry) => entry.textContent);
      await expect(names).toEqual(["1 Stern", "2 Sterne", "3 Sterne", "4 Sterne", "5 Sterne"]);
    });
  },
};

/** The same reviews on a page whose language can be changed while a search stands. */
function InALanguage({ start }: { start: Locale }) {
  const [locale, setLocale] = useState(start);
  return (
    <LocaleProvider locale={locale}>
      <button type="button" className="mb-4" onClick={() => setLocale("de")}>
        Deutsch
      </button>{" "}
      <button type="button" className="mb-4" onClick={() => setLocale("en")}>
        English
      </button>
      <Demo views={ONE_COLUMN} />
    </LocaleProvider>
  );
}

const FIVE_STARS = [
  "Kruste wie früher",
  "Seit einem Jahr zufrieden",
  "Hält eine Woche frisch",
  "Bester Kuchen der Stadt",
];

/** Types a search into the view under `root` and expects these records, by title. */
const searchIn =
  (
    root: HTMLElement,
    user: {
      clear: (field: Element) => Promise<void>;
      type: (field: Element, text: string) => Promise<void>;
    },
  ) =>
  async (query: string, titles: string[]) => {
    const field = within(root).getByRole("searchbox");
    await user.clear(field);
    await user.type(field, query);
    await waitFor(() => expect(titlesIn(root)).toEqual(titles));
  };

/** The search finds a review by its stars as the page says them, and by them only together. */
export const SearchByStars: Story = {
  render: () => <InALanguage start="de" />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const finds = searchIn(canvasElement, userEvent);
    await step("in German", async () => {
      await finds("5 Sterne", FIVE_STARS);
      await finds("1 Stern", ["Falsche Sorte geliefert"]);
    });
    await step("with another word", async () => {
      await finds("kuchen 5 sterne", ["Bester Kuchen der Stadt"]);
    });
    await step("not by the word alone, but for the title that has it", async () => {
      await finds("Sterne", ["Ohne Sterne, nur Text"]);
    });
    await step("the page changes its language, and the search goes with it", async () => {
      await finds("5 Sterne", FIVE_STARS);
      await userEvent.click(canvas.getByRole("button", { name: "English" }));
      await waitFor(() => expect(titlesIn(canvasElement)).toEqual([]));
      await userEvent.click(canvas.getByRole("button", { name: "Deutsch" }));
      await waitFor(() => expect(titlesIn(canvasElement)).toEqual(FIVE_STARS));
    });
  },
};

/** The same on an English page. */
export const SearchByStarsInEnglish: Story = {
  render: () => <InALanguage start="en" />,
  play: async ({ canvasElement, step, userEvent }) => {
    const finds = searchIn(canvasElement, userEvent);
    await step("one star and five", async () => {
      await finds("1 star", ["Falsche Sorte geliefert"]);
      await finds("5 stars", FIVE_STARS);
    });
    await step("the German words find nothing here", async () => {
      await finds("5 Sterne", []);
    });
  },
};

/** Down to an entry of the open menu and Enter: the pointer's way into a submenu waits on it. */
async function enter(keyboard: (text: string) => Promise<void>, entry: HTMLElement) {
  for (let steps = 0; steps < 12 && document.activeElement !== entry; steps += 1) {
    await keyboard("{ArrowDown}");
  }
  await expect(entry).toHaveFocus();
  await keyboard("{Enter}");
}

/** The filter has a row of stars for each number of them, and takes several at once. */
export const FilterByStars: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const page = sheetOf(canvasElement);
    await step("one entry for each number of stars, and one for none", async () => {
      canvas.getByRole("button", { name: /Filter/ }).focus();
      await userEvent.keyboard("{Enter}");
      const stars = await page.findByRole("menuitem", { name: "Sterne" });
      await waitFor(() => expect(stars).toHaveFocus());
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() =>
        expect(page.getByRole("menuitemcheckbox", { name: "5 Sterne" })).toHaveFocus(),
      );
      const entries = page.getAllByRole("menuitemcheckbox").map((entry) => entry.textContent);
      await expect(entries).toEqual([
        "5 Sterne",
        "4 Sterne",
        "3 Sterne",
        "2 Sterne",
        "1 Stern",
        "Ohne Angabe",
      ]);
    });
    await step("several at once", async () => {
      await enter(userEvent.keyboard, page.getByRole("menuitemcheckbox", { name: "1 Stern" }));
      await enter(userEvent.keyboard, page.getByRole("menuitemcheckbox", { name: "2 Sterne" }));
      await waitFor(() =>
        expect(titlesIn(canvasElement)).toEqual([
          "Kam zerdrückt an",
          "Falsche Sorte geliefert",
          "Abo lässt sich nicht pausieren",
        ]),
      );
      await userEvent.keyboard("{Escape}{Escape}");
      await waitFor(() => expect(page.queryByRole("menu")).toBeNull());
      await expect(canvas.getByRole("button", { name: /Sterne: 1 Stern, 2 Sterne/ })).toBeVisible();
    });
  },
};

/** Sorted by the number; what has no stars, and what nobody knows, last either way. */
export const SortByStars: Story = {
  render: () => <Demo views={ONE_COLUMN} />,
  play: async ({ canvasElement, step, userEvent }) => {
    const last = ["Ohne Sterne, nur Text", "Seit der Eröffnung dabei"];
    await step("from one star up", async () => {
      await sortByStars(canvasElement, userEvent, "Aufsteigend sortieren");
      await waitFor(() => expect(titlesIn(canvasElement)[0]).toBe("Falsche Sorte geliefert"));
      await expect(titlesIn(canvasElement).slice(-2)).toEqual(last);
    });
    await step("from five down", async () => {
      await sortByStars(canvasElement, userEvent, "Absteigend sortieren");
      await waitFor(() => expect(titlesIn(canvasElement)[0]).toBe("Kruste wie früher"));
      await expect(titlesIn(canvasElement).slice(-2)).toEqual(last);
    });
  },
};

const focused = () =>
  document.activeElement instanceof HTMLElement ? document.activeElement : null;
const columnOf = (card: HTMLElement) =>
  card.closest<HTMLElement>('[data-slot="database-view-column"]');

/** On a board by stars a card's column is its stars: moved, it takes the new one's. */
export const MoveToOtherStars: Story = {
  parameters: { visual: { viewport: { width: 1590, height: 760 } } },
  render: () => <Demo view="tafel" onSaved={saved} />,
  play: async ({ canvasElement, step, userEvent }) => {
    saved.mockClear();
    const page = sheetOf(canvasElement);
    const card = () =>
      canvasElement.querySelector<HTMLElement>('[data-selection-item="druck"]') ?? canvasElement;
    await step("one column on with Alt and the arrow is a star less", async () => {
      card().focus();
      await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}");
      await waitFor(() => expect(starsSaved("druck")).toBe(1));
    });
    await step("and from its menu, where each choice is drawn as stars", async () => {
      await userEvent.pointer({ keys: "[MouseRight]", target: card() });
      const move = await page.findByRole("menuitem", { name: "Verschieben nach" });
      await enter(userEvent.keyboard, move);
      const one = await page.findByRole("menuitemradio", { name: "1 Stern" });
      await expect(one).toBeChecked();
      await waitFor(() => expect(one.closest("[role=menu]")).toContainElement(focused()));
      await enter(userEvent.keyboard, page.getByRole("menuitemradio", { name: "5 Sterne" }));
      await waitFor(() => expect(starsSaved("druck")).toBe(5));
    });
    await step("it stands under the row of five stars", async () => {
      await waitFor(() => expect(columnOf(card())).toHaveTextContent(/^5 Sterne/));
    });
  },
};

const placeOf = (root: HTMLElement, id: string) => {
  const place = root.querySelector<HTMLElement>(`[data-board-place="${id}"]`);
  if (!place) throw new Error(`No card ${id}`);
  return place;
};
const mouse = { pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, isPrimary: true };

/** Carried by the mouse into the column of four stars, a review of two has four, as a number. */
export const CarryToOtherStars: Story = {
  ...MoveToOtherStars,
  play: async ({ canvas, canvasElement }) => {
    saved.mockClear();
    const card = placeOf(canvasElement, "druck");
    const from = card.getBoundingClientRect();
    const to = placeOf(canvasElement, "klein").getBoundingClientRect();
    const at = (part: number) => ({
      ...mouse,
      clientX: from.left + 30 + (to.left - from.left) * part,
      clientY: from.top + 16 + (to.top - from.top - 8) * part,
    });
    await fireEvent.pointerDown(card, at(0));
    for (let move = 1; move <= 6; move += 1) await fireEvent.pointerMove(card, at(move / 6));
    await fireEvent.pointerUp(card, { ...at(1), buttons: 0 });
    await waitFor(() => expect(starsSaved("druck")).toBe(4));
    await waitFor(() =>
      expect(canvas.getByRole("rowgroup", { name: "4 Sterne" })).toContainElement(
        canvasElement.querySelector('[data-selection-item="druck"]'),
      ),
    );
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-slot="database-view-announcer"]'),
      ).toHaveTextContent("„Kam zerdrückt an“ steht jetzt in „4 Sterne“, an Stelle 1 von 4."),
    );
  },
};

/** The reviews as a list that shows the stars before the reply's state. */
const DOCK_VIEW: DatabaseViewConfig[] = [
  { id: "liste", label: "Liste", type: "list", shown: ["sterne", "antwort", "von"] },
];

/** The same shop with stars out of ten. */
const OF_TEN: DatabaseProperty[] = REVIEW_PROPERTIES.map((property) =>
  property.type === "rating" ? { ...property, max: 10 } : property,
);

/**
 * The stars beside a match in the search dock, since the view shows them first; the review
 * without any shows what comes after them, its state.
 */
export const DockHint: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 640 } } },
  render: () => <Demo views={DOCK_VIEW} items={BREAD_REVIEWS} dock="brot" />,
};

/** The same on a phone: the title gives way to the stars. */
export const DockHintPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Demo views={DOCK_VIEW} items={BREAD_REVIEWS} dock="brot" />,
};

/** Of more than five stars the match says them in figures, so the title keeps its room. */
export const DockHintOfTen: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => (
    <Demo views={DOCK_VIEW} properties={OF_TEN} items={BREAD_REVIEWS_OF_TEN} dock="brot" />
  ),
};

/** Checks what each match says to a screen reader, at rest and while it is the one Enter opens. */
async function hearMatches(
  { canvas, userEvent }: Pick<StoryContext, "canvas" | "userEvent">,
  heard: readonly string[],
) {
  const options = () => canvas.getAllByRole("option");
  const say = async () => {
    for (const [at, name] of heard.entries()) {
      await expect(options()[at]).toHaveAccessibleName(name);
    }
  };
  await waitFor(() => expect(options()).toHaveLength(heard.length));
  await say();
  const list = canvas.getByRole("listbox");
  const size = () => [list.scrollWidth - list.clientWidth, list.scrollHeight - list.clientHeight];
  const atRest = size();
  await userEvent.click(canvas.getByRole("combobox"));
  for (const at of heard.keys()) {
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(options()[at]).toHaveAttribute("data-highlighted"));
    await say();
    // What is only heard takes no room.
    await expect(size()).toEqual(atRest);
  }
}

/** As a test: a match says its stars in one sentence, also where the action covers them. */
export const DockHintHeard: Story = {
  render: () => <Demo views={DOCK_VIEW} items={BREAD_REVIEWS} dock="brot" />,
  play: (context) =>
    hearMatches(context, [
      "Bestes Brot seit Jahren 5 von 5 Sternen",
      "Brotkiste lässt sich im Urlaub nicht pausieren und kam trotzdem 1 von 5 Sternen",
      "Brot kam zerdrückt an 2 von 5 Sternen",
      // Without stars it says the next value the view shows.
      "Frage zum glutenfreien Brot Offen",
      "Dinkelbrot gut, aber klein 4 von 5 Sternen",
    ]),
};

/** As a test, in English: ten stars are seen as figures and heard as the sentence. */
export const DockHintOfTenHeard: Story = {
  parameters: { locale: "own" },
  decorators: [
    (story) => (
      <LocaleProvider locale="en">
        <>{story()}</>
      </LocaleProvider>
    ),
  ],
  render: () => (
    <Demo views={DOCK_VIEW} properties={OF_TEN} items={BREAD_REVIEWS_OF_TEN} dock="brot" />
  ),
  play: async (context) => {
    await hearMatches(context, [
      "Bestes Brot seit Jahren 9 out of 10 stars",
      "Brotkiste lässt sich im Urlaub nicht pausieren und kam trotzdem 1 out of 10 stars",
      "Brot kam zerdrückt an 4.6 out of 10 stars",
      "Frage zum glutenfreien Brot Offen",
      "Dinkelbrot gut, aber klein 7 out of 10 stars",
    ]);
    const seen = context.canvasElement.querySelectorAll(
      '[data-slot="database-view-hint-stars"] > [aria-hidden]',
    );
    await expect([...seen].map((figure) => figure.textContent)).toEqual([
      "9 out of 10",
      "1 out of 10",
      "4.6 out of 10",
      "7 out of 10",
    ]);
  },
};
