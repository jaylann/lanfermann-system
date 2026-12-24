import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor, within } from "storybook/test";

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
import type { DatabaseViewConfig } from "./types";

// The band of a number: said by the record itself where its cell shows only part of what decides.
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
  filterOpen?: boolean;
  onView?: (view: DatabaseViewConfig) => void;
};

function Demo({ view = "raeume", first, look, filterOpen, onView }: DemoProps) {
  const [items, setItems] = useState(ROOM_ITEMS);
  const [views, setViews] = useState(() =>
    ROOM_VIEWS.map((entry) => (entry.id === view ? { ...entry, ...first } : entry)),
  );
  return (
    <DatabaseView
      aria-label="Räume"
      properties={ROOM_PROPERTIES}
      items={items}
      onItemsChange={(next) => setItems(next)}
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
        <DatabaseViewFilter defaultOpen={filterOpen} />
        <DatabaseViewSort />
        <DatabaseViewOptions />
        <DatabaseViewSearch />
        <DatabaseViewNew />
      </DatabaseViewToolbar>
      <DatabaseViewContent />
    </DatabaseView>
  );
}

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
