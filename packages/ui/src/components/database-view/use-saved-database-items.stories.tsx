import type { Meta, StoryObj } from "@storybook/react-vite";
import { useReducer, useState } from "react";
import { expect, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewSwitch } from "./database-view-switch";
import { DatabaseViewToolbar } from "./database-view-toolbar";
import { ITEMS, PROPERTIES, VIEWS } from "./story-data";
import { type DatabaseItem, databaseViewOf } from "./types";
import { useSavedDatabaseItems } from "./use-saved-database-items";

// A page that keeps its records and views on a server: the view the address asks for
// (`databaseViewOf`), and a rename saved here until the server's next records
// (`useSavedDatabaseItems`). Tests only: the stills are `DatabaseView`'s own.
const meta = {
  title: "Components/DatabaseViewSavedItems",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 860 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** What the server holds after someone else took an order: its records, one more. */
const LATER: DatabaseItem[] = [
  ...ITEMS,
  {
    id: "a15",
    title: "Gartentor aus Lärche",
    values: { status: "anfrage", kunde: "Familie Ott", wer: [], art: "moebel" },
  },
];

/** The page's view: the records as saved here, the view as the address asks for it. */
function Records({ items, asked }: { items: DatabaseItem[]; asked: string | undefined }) {
  const [view, setView] = useState(asked);
  const [shown, save] = useSavedDatabaseItems(items);
  return (
    <DatabaseView
      aria-label="Aufträge"
      properties={PROPERTIES}
      items={shown}
      // The story's server keeps no rename, so its next records show what it holds.
      onItemsChange={(next) => save(next)}
      views={VIEWS}
      view={databaseViewOf(view, VIEWS, "liste")}
      onViewChange={setView}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
      </DatabaseViewToolbar>
      <DatabaseViewContent />
    </DatabaseView>
  );
}

/** The page, drawn again by „Neu zeichnen“ and given the server's next records by „Neu laden“. */
function Page({ asked }: { asked?: string }) {
  const [items, setItems] = useState(ITEMS);
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Button onClick={redraw}>Neu zeichnen</Button>
        <Button onClick={() => setItems(LATER)}>Neu laden</Button>
      </div>
      <Records items={items} asked={asked} />
    </div>
  );
}

/**
 * An address that asks for a view no longer there shows the first; a rename shows at once, stays
 * while the page draws again with the same records, and gives way to the server's next ones.
 */
export const SavedItems: Story = {
  render: () => <Page asked="archiv" />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const rowOf = (name: string) => canvas.getByRole("row", { name });
    await step("a removed view asked for shows the first, the board", async () => {
      await expect(canvasElement.querySelector("[data-board-column]")).not.toBeNull();
    });
    await step("the view asked for is shown", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Liste" }));
      await waitFor(() => expect(canvasElement.querySelector("[data-board-column]")).toBeNull());
    });
    await step("a rename shows at once", async () => {
      const row = rowOf("Esstisch aus Eiche, 2,40 m");
      row.focus();
      await userEvent.keyboard("{F2}");
      const field = await within(row).findByRole("textbox");
      document.execCommand("insertText", false, "Esstisch aus Nussbaum");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(field).not.toBeInTheDocument());
      await waitFor(() => expect(rowOf("Esstisch aus Nussbaum")).toBeVisible());
    });
    await step("drawn again with the same records, the rename stays", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Neu zeichnen" }));
      await expect(rowOf("Esstisch aus Nussbaum")).toBeVisible();
      await expect(canvas.queryByRole("row", { name: "Esstisch aus Eiche, 2,40 m" })).toBeNull();
    });
    await step("the server's next records replace what was saved here", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Neu laden" }));
      await waitFor(() => expect(rowOf("Gartentor aus Lärche")).toBeVisible());
      await expect(rowOf("Esstisch aus Eiche, 2,40 m")).toBeVisible();
      await expect(canvas.queryByRole("row", { name: "Esstisch aus Nussbaum" })).toBeNull();
    });
  },
};
