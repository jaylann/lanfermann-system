import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { LocaleProvider } from "@/locale/locale";

import {
  approvals,
  at,
  atTheBottom,
  countries,
  deliveries,
  eightPlants,
  grades,
  inTitle,
  manyRows,
  offices,
  partlyKnown,
  plants,
  positions,
  rounds,
  searchZones,
  spread,
  suppliers,
  twentyCountries,
  twentyWide,
} from "./story-data";
import { ZoneGrid, type ZoneGridProps } from "./zone-grid";

const meta = {
  title: "Components/ZoneGrid",
  component: ZoneGrid,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 960, height: 420 }, target: '[data-slot="zone-grid-step"]' },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const phone = { visual: { viewport: { width: 390, height: 620 } } };

/** The words every grid of this sample shares. */
const search = {
  label: "Platz in der Suche heute",
  zones: searchZones,
  columns: countries,
  rowsLabel: "Suche",
  detailLabel: "Beliebtheit",
  valueLabel: "Platz",
  words: { reached: "gelistet" },
} satisfies Partial<ZoneGridProps>;

/**
 * Every search by every country, as strong as its zone, with the place in it, and at the right the
 * steps that are open. The only keys are the steps.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [{ name: "open", click: '[data-slot="zone-grid-step"]', frames: 8 }],
    },
  },
  render: () => <ZoneGrid className="w-[56rem] max-w-full" rows={spread} {...search} />,
};

/** Nothing is reached anywhere: the grid still says where, and what can be done about it. */
export const NothingReached: Story = {
  render: () => <ZoneGrid className="w-[56rem] max-w-full" rows={atTheBottom} {...search} />,
};

/** As a dashboard sets it. */
export const InACard: Story = {
  parameters: { visual: { viewport: { width: 960, height: 480 } } },
  render: () => (
    <Card className="w-[56rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Platz in der Suche
        </Heading>
        <span className="text-sm text-fg-muted">Heute</span>
      </CardBar>
      <CardContent className="px-5">
        <ZoneGrid rows={spread} {...search} />
      </CardContent>
    </Card>
  ),
};

/** On a phone the detail follows the name, and the steps stand under their row. */
export const Phone: Story = {
  parameters: phone,
  render: () => <ZoneGrid className="w-full" rows={spread} {...search} />,
};

/** The same with nothing reached. */
export const NothingReachedPhone: Story = {
  name: "Nothing reached, phone",
  parameters: phone,
  render: () => <ZoneGrid className="w-full" rows={atTheBottom} {...search} />,
};

/**
 * What nobody could look up is a question mark without a cell, and counted apart. It is neither a
 * dash (looked up, and nothing reached) nor an empty place (the row has nothing there).
 */
export const NotKnown: Story = {
  parameters: { visual: { viewport: { width: 960, height: 240 } } },
  render: () => (
    <ZoneGrid
      className="w-[56rem] max-w-full"
      rows={partlyKnown}
      {...search}
      columns={countries.slice(0, 3)}
    />
  ),
};

/** Without a figure the cells write their zone, and a narrow one its short name. */
export const InWords: Story = {
  parameters: { visual: { viewport: { width: 960, height: 280 } } },
  render: () => (
    <ZoneGrid
      className="w-[56rem] max-w-full"
      label="Bewerbungen nach Stelle und Büro"
      zones={rounds}
      columns={offices}
      rows={positions}
      rowsLabel="Stelle"
      words={{ reached: "beantwortet" }}
    />
  ),
};

/** The same on a phone: „Zweites“ in the cell, „Zweitgespräch“ in the line above. */
export const InWordsPhone: Story = {
  name: "In words, phone",
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
  render: () => (
    <ZoneGrid
      className="w-full"
      label="Bewerbungen nach Stelle und Büro"
      zones={rounds}
      columns={offices}
      rows={positions}
      rowsLabel="Stelle"
      words={{ reached: "beantwortet" }}
    />
  ),
};

/** Cells that lead somewhere are raised and keep the shade of their zone. No steps, no keys beside. */
export const CellsLead: Story = {
  parameters: {
    visual: {
      viewport: { width: 960, height: 240 },
      target: '[data-slot="zone-grid-cell"] a',
    },
  },
  render: () => (
    <ZoneGrid
      className="w-[56rem] max-w-full"
      label="Lieferanten nach Werk und Note"
      zones={grades}
      columns={plants}
      rows={suppliers}
      rowsLabel="Lieferant"
      detailLabel="Bestellt"
      valueLabel="Note"
      words={{ reached: "freigegeben" }}
    />
  ),
};

/**
 * Twenty columns share the width, and the steps go under their row, from the first cell on. On a
 * narrow grid the cells scroll under the names.
 */
export const ManyColumns: Story = {
  parameters: { visual: { viewport: { width: 960, height: 260 } } },
  render: () => (
    <ZoneGrid className="w-full" rows={twentyWide} {...search} columns={twentyCountries} />
  ),
};

/** On a phone: the names stay while the cells scroll, and so do the steps. */
export const ManyColumnsPhone: Story = {
  name: "Many columns, phone",
  parameters: { visual: { viewport: { width: 390, height: 320 } } },
  render: () => (
    <ZoneGrid className="w-full" rows={twentyWide} {...search} columns={twentyCountries} />
  ),
};

/** Suppliers by plant: long names in rows, columns and zones, every zone, and some nobody knows. */
const delivery = {
  label: "Zulassung der Lieferanten nach Werk",
  zones: approvals,
  columns: eightPlants,
  rows: deliveries,
  rowsLabel: "Lieferant",
  detailLabel: "Bestellt",
  valueLabel: "Note",
  words: { reached: "zugelassen" },
} satisfies ZoneGridProps;

/**
 * Where the legend and the longest cell to be read do not fit on one line, the legend stands on a
 * line of its own, whether a cell is read or not.
 */
export const LongNames: Story = {
  parameters: { visual: { viewport: { width: 860, height: 420 } } },
  render: () => <ZoneGrid className="w-full" {...delivery} />,
};

/** On a phone a figure stays with what it counts where the line above breaks. */
export const LongNamesPhone: Story = {
  name: "Long names, phone",
  parameters: { visual: { viewport: { width: 360, height: 660 } } },
  render: () => <ZoneGrid className="w-full" {...delivery} />,
};

/** A long list: the shades still show at a glance which rows are good. */
export const ManyRows: Story = {
  parameters: { visual: { viewport: { width: 960, height: 1560 } } },
  render: () => <ZoneGrid className="w-[56rem] max-w-full" rows={manyRows} {...search} />,
};

/** Hidden figures: the shades still tell the zone, and nothing tells the place or the detail. */
export const Masked: Story = {
  render: () => <ZoneGrid className="w-[56rem] max-w-full" rows={spread} {...search} masked />,
};

/** No rows yet. */
export const Empty: Story = {
  parameters: { visual: { viewport: { width: 960, height: 120 } } },
  render: () => (
    <ZoneGrid
      className="w-[56rem] max-w-full"
      rows={[]}
      {...search}
      empty="Noch keine Suche dabei. Sobald eine dazukommt, steht sie hier."
    />
  ),
};

/** In English, with one row, a cell that leads somewhere and a step. */
export const OneRow: Story = {
  parameters: { visual: { viewport: { width: 960, height: 140 } } },
  render: () => (
    <LocaleProvider locale="en">
      <ZoneGrid
        className="w-[56rem] max-w-full"
        label="Rank in search today"
        zones={[
          { key: "top", label: "Rank 1 to 3" },
          { key: "first", label: "4 to 10" },
          { key: "below", label: "11 and lower" },
          { key: "none", label: "Not listed", none: true },
        ]}
        columns={[
          { key: "DE", label: "DE", name: "Germany" },
          { key: "AT", label: "AT", name: "Austria" },
          { key: "CH", label: "CH", name: "Switzerland" },
        ]}
        rows={[
          {
            key: "bag",
            label: "bike bag",
            detail: 92,
            cells: {
              DE: at(null),
              AT: at(null, { label: "Add it to the title", href: "#title" }),
              CH: { ...at(27), href: "#page" },
            },
          },
        ]}
        rowsLabel="Search"
        detailLabel="Popularity"
        valueLabel="Rank"
        words={{ reached: "listed" }}
      />
    </LocaleProvider>
  ),
};

/** The line above: the cell being read, or the count while none is. */
const readout = (canvasElement: HTMLElement) =>
  canvasElement.querySelector('[data-slot="zone-grid-readout"]') ??
  canvasElement.querySelector('[data-slot="zone-grid-count"]');

/**
 * As a test: the cells are one stop that the arrows walk, a place without an entry included; the
 * steps' keys follow, each a stop of its own that reads its cell. A key opens, Escape closes.
 */
export const Keyboard: Story = {
  render: () => <ZoneGrid className="w-[56rem] max-w-full" rows={spread} {...search} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const line = () => readout(canvasElement);
    const cell = (name: RegExp) => canvas.getAllByRole("gridcell", { name })[0]!;

    await step("At rest the line counts", async () => {
      await expect(line()).toHaveTextContent(/^17 von 19 gelistet$/);
    });

    await step("Tab stands on the first cell, and the line reads it in full names", async () => {
      await userEvent.tab();
      await expect(cell(/^Platz 3, Platz 1 bis 3$/)).toHaveFocus();
      await expect(line()).toHaveTextContent(/^fahrradtasche, Deutschland · Platz 3$/);
    });

    await step("The arrows move by column and row", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await expect(line()).toHaveTextContent(/^fahrradtasche, Österreich · Platz 8$/);
      await userEvent.keyboard("{ArrowDown}");
      await expect(line()).toHaveTextContent(/^packtasche, Österreich · Nicht dabei$/);
      await userEvent.keyboard("{End}");
      await expect(line()).toHaveTextContent(/^packtasche, Italien · Platz 16$/);
      await userEvent.keyboard("{ArrowRight}");
      await expect(line()).toHaveTextContent(/^packtasche, Italien · Platz 16$/);
      await userEvent.keyboard("{Home}");
      await expect(line()).toHaveTextContent(/^packtasche, Deutschland · Platz 1$/);
      await userEvent.keyboard("{Control>}{End}{/Control}");
      await expect(line()).toHaveTextContent(/^satteltasche klein, Italien · Nicht dabei$/);
      await userEvent.keyboard("{Control>}{Home}{/Control}");
      await expect(line()).toHaveTextContent(/^fahrradtasche, Deutschland · Platz 3$/);
    });

    await step("Tab goes on to the first step, which reads its cell", async () => {
      await userEvent.tab();
      const first = canvas.getByRole("button", {
        name: "FR Seite anlegen : packtasche, Frankreich",
      });
      await expect(first).toHaveFocus();
      await expect(line()).toHaveTextContent(/^packtasche, Frankreich · Nicht gelistet$/);
      await expect(canvasElement.querySelectorAll("[data-current]")).toHaveLength(1);
    });

    await step("Enter opens it under the cell's name, Escape gives the focus back", async () => {
      await userEvent.keyboard("{Enter}");
      const sheet = await screen.findByRole("dialog", { name: "packtasche, Frankreich" });
      await waitFor(() =>
        expect(within(sheet).getByRole("link", { name: "Neue Seite" })).toHaveFocus(),
      );
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await expect(canvas.getByRole("button", { name: /^FR Seite anlegen/ })).toHaveFocus();
    });

    await step("Back into the cells at the one the keys were on last", async () => {
      await userEvent.tab({ shift: true });
      await expect(line()).toHaveTextContent(/^fahrradtasche, Deutschland · Platz 3$/);
    });
  },
};

/** Another search comes in over the others when a key of the page is pressed. */
function Growing() {
  const [rows, setRows] = useState(spread.slice(1, 4));
  return (
    <div onKeyDown={({ key }) => key === "n" && setRows([spread[0]!, ...rows])}>
      <ZoneGrid className="w-[56rem] max-w-full" {...search} rows={rows} />
    </div>
  );
}

/** As a test: the cell that is read stays the same one when a row comes in over it. */
export const RowsComeIn: Story = {
  name: "Rows come in",
  render: () => <Growing />,
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    const read = () => canvasElement.querySelector("[data-current]");
    const cell = read();
    await expect(cell).toHaveFocus();
    await expect(readout(canvasElement)).toHaveTextContent(/^gepäckträgertasche wasserdicht, Öst/);
    await userEvent.keyboard("n");
    await expect(canvasElement.querySelectorAll('[role="rowheader"]')).toHaveLength(4);
    await expect(read()).toBe(cell);
    await expect(cell).toHaveAttribute("tabindex", "0");
    await expect(readout(canvasElement)).toHaveTextContent(/^gepäckträgertasche wasserdicht, Öst/);
  },
};

/** As a test: a cell the arrows go to is scrolled clear of the names, which stay over the cells. */
export const KeysScroll: Story = {
  name: "Keys scroll",
  render: () => (
    <ZoneGrid
      className="max-w-[22rem]"
      drawIn={false}
      {...search}
      rows={twentyWide}
      columns={twentyCountries}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const names = canvas.getAllByRole("rowheader")[0]!;
    await userEvent.tab();
    await userEvent.keyboard("{End}");
    for (let left = twentyCountries.length; left > 1; left--) {
      await userEvent.keyboard("{ArrowLeft}");
      const [cell, name] = [document.activeElement!, names].map((it) => it.getBoundingClientRect());
      await expect(cell!.left).toBeGreaterThanOrEqual(name!.right);
    }
  },
};

/**
 * The sample above, a ninth plant and two rows with the longest names. Counted by their letters
 * these two come out in the wrong order, so the line has to keep room for more than one.
 */
const abroad = {
  ...delivery,
  columns: [...eightPlants, { key: "CB2", label: "ČB", name: "České Budějovice" }],
  rows: [
    ...deliveries,
    { key: "prize", label: "Gurtbänder Příze Žďárský", cells: { CB2: { zone: "barred" } } },
    { key: "ohlendorf", label: "Reißverschlüsse Ohlendorf", cells: { CB2: { zone: "barred" } } },
  ],
} satisfies ZoneGridProps;

/**
 * As a test: reading a cell moves neither the legend nor the grid and cuts no name, a count stays
 * with its words, and no cell takes more room to read than the line keeps for it.
 */
export const RoomToRead: Story = {
  name: "Room to read",
  render: () => <ZoneGrid drawIn={false} {...abroad} />,
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    const slot = (name: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-slot="zone-grid-${name}"]`)!;
    const figure = canvasElement.querySelector<HTMLElement>('[data-slot="zone-grid"]')!;
    /** Reads a cell by the keys while `look` looks. */
    const reading = async (cell: HTMLElement, look: () => Promise<void>) => {
      cell.focus({ preventScroll: true });
      await waitFor(() => expect(slot("readout")).toBeVisible());
      await look();
      cell.blur();
      await waitFor(() => expect(slot("readout")).toBeNull());
    };
    const cellAt = (row: number, column: number) =>
      slot("grid").querySelector<HTMLElement>(
        `[data-stop][data-row="${row}"][data-column="${column}"]`,
      )!;

    await step("At any width nothing moves and no name is cut", async () => {
      const places = () =>
        ["legend", "grid"].flatMap((name) => {
          const { left, top } = slot(name).getBoundingClientRect();
          return [left, top];
        });
      // From a wide page over some where the legend has just no room beside it to a small phone.
      for (const width of [1376, 896, 860, 760, 680, 660, 358, 328, 288]) {
        figure.style.width = `${width}px`;
        const atRest = places();
        // The longest there is to read, a middling one and one of the shortest.
        for (const cell of [cellAt(7, 8), cellAt(0, 1), cellAt(4, 2)])
          await reading(cell, async () => {
            for (const part of slot("readout").children)
              await expect(part.scrollWidth, `${width}`).toBeLessThanOrEqual(part.clientWidth);
            await expect(places(), `${width}`).toEqual(atRest);
          });
      }
    });

    await step("Where the count takes two lines, it breaks before what nobody knows", async () => {
      figure.style.width = "328px";
      await expect(slot("count").offsetHeight).toBeGreaterThan(28);
      const unknown = within(slot("count")).getByText("3 nicht bekannt");
      await expect(unknown.offsetHeight).toBeLessThanOrEqual(28);
    });

    await step("No cell is longer to read than the room the line keeps", async () => {
      figure.style.width = "1376px";
      const long = (line: Element) =>
        [...line.children].reduce((sum, part) => sum + part.getBoundingClientRect().width, 0);
      const line = slot("count").closest("p")!;
      const room = Math.max(...[...line.children].slice(1).map(long));
      for (const cell of slot("grid").querySelectorAll<HTMLElement>("[data-stop]"))
        await reading(cell, () => expect(long(slot("readout"))).toBeLessThanOrEqual(room));
    });
  },
};

const pressed = fn();

/**
 * As a test: a cell that leads somewhere is one key in its place, a link or a button, which the
 * arrows reach like any other; its step is said on the step's own key and nowhere else.
 */
export const PressedCells: Story = {
  name: "Pressed cells",
  render: () => (
    <ZoneGrid
      drawIn={false}
      className="w-[56rem] max-w-full"
      {...search}
      rows={[
        {
          key: "tasche",
          label: "fahrradtasche",
          detail: 92,
          cells: {
            DE: { ...at(3), href: "#seite" },
            AT: { ...at(8), onPress: pressed },
            CH: { ...at(27, { ...inTitle, content: undefined, onPress: pressed }), href: "#seite" },
            FR: at(null, { label: "Seite anlegen" }),
          },
        },
      ]}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    pressed.mockClear();
    await step("A cell with an address is a link, one with a handler a button", async () => {
      const link = canvas.getByRole("link", { name: "Platz 3, Platz 1 bis 3" });
      await expect(link).toHaveAttribute("href", "#seite");
      await userEvent.tab();
      await expect(link).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      const button = canvas.getByRole("button", { name: "Platz 8, 4 bis 10" });
      await expect(button).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await expect(pressed).toHaveBeenCalledTimes(1);
    });
    await step("The step is said once in its row, on its key", async () => {
      const row = canvas.getAllByRole("row")[1]!;
      await expect(row.textContent.match(/Im Titel ergänzen/g)).toHaveLength(1);
      await expect(canvas.getByRole("link", { name: "Platz 27, ab 11" })).toBeVisible();
      await userEvent.click(canvas.getByRole("button", { name: /^CH Im Titel ergänzen/ }));
      await expect(pressed).toHaveBeenCalledTimes(2);
    });
    await step("A step nothing can be pressed for is read, not raised", async () => {
      await expect(canvas.queryByRole("button", { name: /Seite anlegen/ })).toBeNull();
      await expect(canvas.getByText("Seite anlegen")).toBeVisible();
    });
    await step("The pointer reads a cell and lets go", async () => {
      await userEvent.hover(canvas.getByText("Nicht dabei"));
      await userEvent.hover(canvasElement.querySelector('[data-zone="none"]')!);
      await expect(readout(canvasElement)).toHaveTextContent(
        /^fahrradtasche, Frankreich · Nicht gelistet$/,
      );
    });
  },
};
