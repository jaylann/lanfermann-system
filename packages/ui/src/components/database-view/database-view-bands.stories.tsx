import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewDetails } from "./database-view-details";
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
import { ROOM_ITEMS, ROOM_PROPERTIES, ROOM_VIEWS } from "./story-bands";
import type { DatabaseChange, DatabaseViewConfig } from "./types";

// The band of a number: said by the record itself where its cell shows only part of what decides,
// and a way to filter and to group by it.
const meta = {
  title: "Components/DatabaseViewBands",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1024, height: 620 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type DemoProps = {
  view?: string;
  /** What the first view is changed by. */
  first?: Partial<DatabaseViewConfig>;
  look?: "dot" | "text";
  onView?: (view: DatabaseViewConfig) => void;
  onChange?: (change: DatabaseChange) => void;
  selected?: readonly string[];
};

function Demo({ view = "raeume", first, look, onView, onChange, selected }: DemoProps) {
  const [items, setItems] = useState(ROOM_ITEMS);
  const [views, setViews] = useState(() =>
    ROOM_VIEWS.map((entry) => (entry.id === view ? { ...entry, ...first } : entry)),
  );
  return (
    <DatabaseView
      aria-label="Räume"
      properties={ROOM_PROPERTIES}
      items={items}
      onItemsChange={(next, change) => {
        setItems(next);
        onChange?.(change);
      }}
      defaultSelected={selected}
      views={views}
      onViewsChange={(next) => {
        setViews(next);
        const shown = next.find(({ id }) => id === view);
        if (shown) onView?.(shown);
      }}
      defaultView={view}
      look={look ? { bands: look } : undefined}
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
  );
}

const onView = fn<(view: DatabaseViewConfig) => void>();
const onChange = fn<(change: DatabaseChange) => void>();

const body = within(document.body);
const rowOf = (root: HTMLElement, title: string) => within(root).getByRole("row", { name: title });
/** A record's humidity as it is drawn. */
const humidityOf = (root: HTMLElement, title: string) =>
  rowOf(root, title).querySelector<HTMLElement>('[data-slot="database-view-number"]')!;

/** The first of three measurements in the cell, and the dot of the worst of them. */
export const Table: Story = {
  render: () => <Demo />,
};

export const InTheTone: Story = {
  render: () => <Demo look="text" />,
};

export const Cards: Story = {
  render: () => <Demo view="tafel" />,
};

/** Each band with its dot and its word, then the words of what nobody knows, the empty ones last. */
export const Grouped: Story = {
  parameters: { visual: { viewport: { width: 1024, height: 1000 } } },
  render: () => <Demo view="nach-feuchte" />,
};

export const Board: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 620 } } },
  render: () => <Demo view="feuchtetafel" />,
};

export const Filtered: Story = {
  render: () => (
    <Demo
      first={{ filters: [{ property: "feuchte", values: ["schlecht", "unknown:zu wenige"] }] }}
    />
  ),
};

export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1040 } } },
  render: () => <Demo view="nach-feuchte" />,
};

export const FilteredPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 700 } } },
  render: Filtered.render,
};

/** The record's own band in its details. */
export const Details: Story = {
  parameters: { visual: { viewport: { width: 420, height: 420 } } },
  render: () => (
    <DatabaseView
      aria-label="Räume"
      properties={ROOM_PROPERTIES}
      items={ROOM_ITEMS}
      views={ROOM_VIEWS}
    >
      <DatabaseViewDetails id="r2" />
    </DatabaseView>
  ),
};

/** A band follows the record and not the number, and is asked again once that is changed. */
export const OwnBand: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement, step, userEvent }) => {
    await step("52 % is good by itself, and the room is poor", async () => {
      const figure = humidityOf(canvasElement, "Lautenkabinett");
      await expect(figure).toHaveTextContent(/^52\s%, Schlecht$/);
      await expect(figure).toHaveAttribute("data-band", "danger");
    });
    await step("a number typed is judged with the record it goes into", async () => {
      const row = rowOf(canvasElement, "Cembalosaal");
      await userEvent.click(row.querySelector<HTMLElement>('[data-property="feuchte"]')!);
      const field = await body.findByRole("textbox", { name: "Luftfeuchte" });
      await userEvent.clear(field);
      await userEvent.type(field, "80 %");
      await expect(humidityOf(canvasElement, "Cembalosaal")).toHaveTextContent(/^48\s%, Gut$/);
      await userEvent.keyboard("{Enter}");
      await waitFor(() =>
        expect(humidityOf(canvasElement, "Cembalosaal")).toHaveTextContent(/^80\s%, Schlecht$/),
      );
    });
  },
};

/** A sensor is always of some kind: neither its filter nor its menu offers „Ohne Angabe“. */
export const AlwaysSet: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const entries = async (name: string) => {
      await userEvent.click(canvas.getByRole("button", { name: "Filter" }));
      await userEvent.click(await body.findByRole("menuitem", { name }));
      await waitFor(() => expect(body.getAllByRole("menuitemcheckbox").length).toBeGreaterThan(1));
      const names = body.getAllByRole("menuitemcheckbox").map((entry) => entry.textContent);
      await userEvent.keyboard("{Escape}{Escape}");
      await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
      return names;
    };
    await step("the filter", async () => {
      await expect(await entries("Fühler")).toEqual([
        "Haarhygrometer",
        "Kapazitiv",
        "Taupunktspiegel",
      ]);
      await expect(await entries("Etage")).toEqual(["Erdgeschoss", "Obergeschoss", "Ohne Angabe"]);
    });
    await step("the menu that changes it", async () => {
      const row = rowOf(canvasElement, "Cembalosaal");
      await userEvent.click(row.querySelector<HTMLElement>('[data-property="fuehler"]')!);
      await waitFor(() => expect(body.getAllByRole("menuitemradio")).toHaveLength(3));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    });
  },
};

/** A view kept from before that asks for the empty ones can still be told not to. */
export const AlwaysSetButAsked: Story = {
  render: () => <Demo first={{ filters: [{ property: "fuehler", values: [null] }] }} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Filter/ }));
    await userEvent.click(await body.findByRole("menuitem", { name: /^Fühler/ }));
    const none = await body.findByRole("menuitemcheckbox", { name: "Ohne Angabe" });
    await expect(none).toHaveAttribute("aria-checked", "true");
    // The way there by pointer goes through a submenu that is still arriving: by the keyboard here.
    none.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(canvas.getAllByRole("row").length).toBeGreaterThan(9));
  },
};

const titlesIn = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-slot="database-view-title"]')].map((title) => title.textContent);
const headsIn = (root: HTMLElement) =>
  within(root)
    .getAllByRole("rowgroup")
    .map((group) => group.getAttribute("aria-label"))
    .filter((name) => name !== null);

/** By the keyboard: the bands, the words for what nobody knows, and none. */
export const FilterByBand: Story = {
  render: () => <Demo onView={onView} />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    onView.mockClear();
    await step("every band, each word a room has, and none", async () => {
      canvas.getByRole("button", { name: "Filter" }).focus();
      await userEvent.keyboard("{Enter}");
      const entry = await body.findByRole("menuitem", { name: "Luftfeuchte" });
      await waitFor(() => expect(entry).toHaveFocus());
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() =>
        expect(body.getByRole("menuitemcheckbox", { name: "Gut" })).toHaveFocus(),
      );
      await expect(
        body.getAllByRole("menuitemcheckbox").map((choice) => choice.textContent),
      ).toEqual(["Gut", "Grenzwertig", "Schlecht", "k. A.", "zu wenige", "Ohne Angabe"]);
    });
    await step("a letter goes to a band, and several count together", async () => {
      await userEvent.keyboard("s");
      const poor = body.getByRole("menuitemcheckbox", { name: "Schlecht" });
      await waitFor(() => expect(poor).toHaveFocus());
      await userEvent.keyboard("{Enter}");
      await waitFor(() =>
        expect(titlesIn(canvasElement)).toEqual(["Lautenkabinett", "Trommelkeller"]),
      );
      await userEvent.keyboard("{ArrowDown}{ArrowDown}");
      const few = body.getByRole("menuitemcheckbox", { name: "zu wenige" });
      await waitFor(() => expect(few).toHaveFocus());
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(titlesIn(canvasElement)).toHaveLength(4));
      await expect(onView.mock.lastCall?.[0].filters).toEqual([
        { property: "feuchte", values: ["schlecht", "unknown:zu wenige"] },
      ]);
    });
    await step("the chip says them, and takes them away", async () => {
      await userEvent.keyboard("{Escape}{Escape}");
      await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
      const chip = canvas.getByRole("button", { name: /Luftfeuchte: Schlecht, zu wenige/ });
      await userEvent.click(chip);
      await waitFor(() => expect(titlesIn(canvasElement)).toHaveLength(ROOM_ITEMS.length));
    });
  },
};

/** Two rooms of two bands chosen: only the one in the band goes to another place in it. */
export const ReorderInBand: Story = {
  render: () => <Demo view="feuchtetafel" selected={["r1", "r2"]} onChange={onChange} />,
  play: async ({ canvasElement, userEvent }) => {
    onChange.mockClear();
    canvasElement.querySelector<HTMLElement>('[data-selection-item="r1"]')!.focus();
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await waitFor(() => expect(onChange).toHaveBeenCalledOnce());
    await expect(onChange.mock.lastCall?.[0]).toMatchObject({
      type: "move",
      ids: ["r1"],
      place: { after: "r5", before: null },
    });
  },
};

/** „Ohne Angabe“ of one number folded away is not that of the next. */
export const FoldedThenGroupedOtherwise: Story = {
  render: () => <Demo view="nach-feuchte" />,
  play: async ({ canvas, canvasElement, step }) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const fold = () => canvas.getByRole("button", { name: "„Ohne Angabe“ einklappen" });
    await step("folded", async () => {
      await user.click(fold());
      await waitFor(() => expect(fold()).toHaveAttribute("aria-expanded", "false"));
    });
    await step("grouped by another number, it stands open", async () => {
      await user.click(canvas.getByRole("button", { name: "Ansicht" }));
      await user.click(await body.findByRole("menuitemradio", { name: "Temperatur in °C" }));
      await waitFor(() => expect(headsIn(canvasElement)).toContain("Zu kalt"));
      await waitFor(() => expect(fold()).toHaveAttribute("aria-expanded", "true"));
    });
  },
};

/** By the pointer: the filter's list, and the groups from „Ansicht“. */
export const ByPointer: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement, step }) => {
    // On its way from an entry to its submenu a pointer passes over nothing that takes it; the
    // test's jumps there, and is let through.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const press = async (role: string, name: string) => {
      await user.click(await body.findByRole(role, { name }));
    };
    await step("filter", async () => {
      await user.click(canvas.getByRole("button", { name: "Filter" }));
      await press("menuitem", "Temperatur in °C");
      await press("menuitemcheckbox", "Zu kalt");
      await waitFor(() => expect(titlesIn(canvasElement)).toEqual(["Trommelkeller"]));
      await press("menuitemcheckbox", "Zu kalt");
      await waitFor(() => expect(titlesIn(canvasElement)).toHaveLength(ROOM_ITEMS.length));
      await user.keyboard("{Escape}{Escape}");
      await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    });
    await step("group", async () => {
      await user.click(canvas.getByRole("button", { name: "Ansicht" }));
      await press("menuitemradio", "Luftfeuchte");
      await waitFor(() =>
        expect(headsIn(canvasElement)).toEqual([
          "Gut",
          "Grenzwertig",
          "Schlecht",
          "k. A.",
          "zu wenige",
          "Ohne Angabe",
        ]),
      );
      await user.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    });
    await step("a room is made where no number is said, and only there", async () => {
      await expect(
        canvas.getAllByRole("button", { name: /^Neu in/ }).map((key) => key.ariaLabel),
      ).toEqual(["Neu in „Ohne Angabe“"]);
    });
  },
};
