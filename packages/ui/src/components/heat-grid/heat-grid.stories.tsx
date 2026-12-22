import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import { HeatGrid } from "./heat-grid";
import { cohortColumns, cohortRows, weekVisitors } from "./story-data";
import { weekByHour } from "./week";

const meta = {
  title: "Components/HeatGrid",
  component: HeatGrid,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 860, height: 380 }, target: '[data-slot="heat-grid-grid"]' },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const visitors = { one: "Besucher", other: "Besucher" };
const week = weekByHour(weekVisitors());
const cohorts = cohortRows();
const share: Intl.NumberFormatOptions = { style: "percent", maximumFractionDigits: 0 };

/**
 * A week by weekday and hour: seven rows from the locale's first day, an hour per cell, the
 * busiest hour named above until the pointer reads another.
 */
export const Week: Story = {
  render: () => (
    <HeatGrid
      className="w-[50rem] max-w-full"
      label="Besucher nach Wochentag und Uhrzeit, letzte vier Wochen"
      rows={week.rows}
      columns={week.columns}
      unit={visitors}
      cellValues={false}
      scaleLabels={["Ruhig", "Viel los"]}
    />
  ),
};

/**
 * In a card, as a dashboard sets it: the scale at the end of the readout's line, and the card
 * ending close to the grid's last row, with nothing under it.
 */
export const InACard: Story = {
  parameters: { visual: { viewport: { width: 860, height: 440 } } },
  render: () => (
    <Card className="w-[50rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Wann Besucher kommen
        </Heading>
        <span className="text-sm text-fg-muted">Letzte vier Wochen</span>
      </CardBar>
      <CardContent>
        <HeatGrid
          label="Besucher nach Wochentag und Uhrzeit, letzte vier Wochen"
          rows={week.rows}
          columns={week.columns}
          unit={visitors}
          cellValues={false}
          scaleLabels={["Ruhig", "Viel los"]}
        />
      </CardContent>
    </Card>
  ),
};

/**
 * On a phone the scale does not fit beside the readout: it stands on a line of its own under it,
 * at its start, whatever the readout says.
 */
export const WeekPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 440 } } },
  render: () => (
    <HeatGrid
      className="w-full"
      label="Besucher nach Wochentag und Uhrzeit, letzte vier Wochen"
      rows={week.rows}
      columns={week.columns}
      unit={visitors}
      cellValues={false}
      scaleLabels={["Ruhig", "Viel los"]}
    />
  ),
};

/**
 * As a test: the scale stands at the end of the readout's line on a wide grid and under it on a
 * narrow one, and reading a cell never moves the grid, whichever line the scale is on.
 */
export const ScaleInHead: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      {["w-[50rem]", "w-[22rem]"].map((width) => (
        <HeatGrid
          key={width}
          className={width}
          label="Besucher nach Wochentag und Uhrzeit, letzte vier Wochen"
          rows={week.rows}
          columns={week.columns}
          unit={visitors}
          cellValues={false}
          scaleLabels={["Ruhig", "Viel los"]}
        />
      ))}
    </div>
  ),
  play: async ({ canvasElement, userEvent }) => {
    const figures = canvasElement.querySelectorAll<HTMLElement>('[data-slot="heat-grid"]');
    await expect(figures).toHaveLength(2);
    for (const [index, figure] of [...figures].entries()) {
      const part = (slot: string) => {
        const found = figure.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
        if (!found) throw new Error(`the grid has no ${slot}`);
        return found;
      };
      const readout = part("heat-grid-readout").getBoundingClientRect();
      const legend = part("heat-legend").getBoundingClientRect();
      const grid = part("heat-grid-grid");
      const wide = index === 0;
      if (wide) {
        // One line: the scale at its end, the figure no taller than head and grid.
        await expect(
          Math.abs(legend.top + legend.height / 2 - (readout.top + readout.height / 2)),
        ).toBeLessThanOrEqual(1);
        await expect(legend.right).toBeCloseTo(figure.getBoundingClientRect().right, 0);
      } else {
        // Two lines: the scale under the readout, at its start.
        await expect(legend.top).toBeGreaterThanOrEqual(readout.bottom);
        await expect(legend.left).toBeCloseTo(readout.left, 0);
      }
      await expect(legend.bottom).toBeLessThan(grid.getBoundingClientRect().top);
      // Nothing seen under the last row.
      await expect(figure.getBoundingClientRect().bottom).toBeCloseTo(
        grid.getBoundingClientRect().bottom,
        0,
      );

      const top = grid.getBoundingClientRect().top;
      const cell = grid.querySelector('[data-row="6"][data-column="23"]');
      if (!cell) throw new Error("the grid has no last cell");
      await userEvent.hover(cell);
      await waitFor(() => expect(part("heat-grid-readout")).not.toHaveTextContent(/^Am meisten/));
      await expect(grid.getBoundingClientRect().top).toBe(top);
      await userEvent.unhover(cell);
    }
  },
};

/**
 * In American English the week starts on Sunday, read from the locale; the hours name their
 * half of the day.
 */
export const WeekSundayFirst: Story = {
  render: () => {
    const english = weekByHour(weekVisitors(), { locale: "en-US" });
    return (
      <LocaleProvider locale="en">
        <HeatGrid
          className="w-[50rem] max-w-full"
          label="Visitors by weekday and hour, last four weeks"
          rows={english.rows}
          columns={english.columns}
          unit={{ one: "visitor", other: "visitors" }}
          cellValues={false}
        />
      </LocaleProvider>
    );
  },
};

/** The arrows move by hour (left and right) and weekday (up and down); each cell is said. */
export const Keyboard: Story = {
  render: () => (
    <HeatGrid
      className="w-[50rem] max-w-full"
      label="Besucher nach Wochentag und Uhrzeit, letzte vier Wochen"
      rows={week.rows}
      columns={week.columns}
      unit={visitors}
      cellValues={false}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const grid = canvas.getByRole("group", { name: /Besucher nach Wochentag/ });
    const said = () => canvasElement.querySelector('[aria-live="polite"]');
    const line = () => canvasElement.querySelector('[data-slot="heat-grid-readout"]');

    await step("At rest the line names the busiest hour", async () => {
      await expect(line()).toHaveTextContent(/^Am meisten: \S+, \d+ Uhr· \d+ Besucher$/);
    });

    await step("Tab reaches the grid; the first arrow stands on the first cell", async () => {
      for (let press = 0; press < 3 && document.activeElement !== grid; press++) {
        await userEvent.tab();
      }
      await expect(grid).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Montag, 0 Uhr: \d+ Besucher$/));
      await expect(line()).toHaveTextContent(/^Montag, 0 Uhr· \d+ Besucher$/);
    });

    await step(
      "Right goes an hour on, down a weekday, End and Home to the row's ends",
      async () => {
        await userEvent.keyboard("{ArrowRight}");
        await waitFor(() => expect(said()).toHaveTextContent(/^Montag, 1 Uhr:/));
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(said()).toHaveTextContent(/^Dienstag, 1 Uhr:/));
        await userEvent.keyboard("{End}");
        await waitFor(() => expect(said()).toHaveTextContent(/^Dienstag, 23 Uhr:/));
        await userEvent.keyboard("{Home}");
        await waitFor(() => expect(said()).toHaveTextContent(/^Dienstag, 0 Uhr:/));
      },
    );

    await step("Ctrl+End goes to the last cell, Ctrl+Home to the first", async () => {
      await userEvent.keyboard("{Control>}{End}{/Control}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Sonntag, 23 Uhr:/));
      await userEvent.keyboard("{Control>}{Home}{/Control}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Montag, 0 Uhr:/));
    });

    await step("Escape leaves, and the line names the busiest hour again", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(said()).toBeEmptyDOMElement());
      await expect(line()).toHaveTextContent(/^Am meisten: /);
    });
  },
};

/**
 * Retention: a row per day of first visits, its date and visitors in front, a column per day
 * after it. The days after the range's end cannot be counted yet: blank, with a dashed edge.
 */
export const Cohorts: Story = {
  parameters: { visual: { viewport: { width: 860, height: 640 } } },
  render: () => (
    <HeatGrid
      className="w-[50rem] max-w-full"
      label="Wiederkehrende Besucher nach Tag des ersten Besuchs, November"
      rows={cohorts}
      columns={cohortColumns}
      rowsLabel="Erster Besuch"
      format={share}
      summary="Im Schnitt kam gut ein Drittel nach einem Tag wieder."
    />
  ),
};

/** On a phone the cells are too narrow for the shares: every value hides, none is cut. */
export const CohortsNarrow: Story = {
  parameters: { visual: { viewport: { width: 390, height: 640 } } },
  render: () => (
    <HeatGrid
      className="w-full"
      label="Wiederkehrende Besucher nach Tag des ersten Besuchs, November"
      rows={cohorts}
      columns={cohortColumns}
      format={share}
      summary="Im Schnitt kam gut ein Drittel nach einem Tag wieder."
    />
  ),
};

/** Toward the text colour, for a page where Indigo is spent elsewhere. */
export const Neutral: Story = {
  parameters: { visual: { viewport: { width: 860, height: 640 } } },
  render: () => (
    <HeatGrid
      className="w-[50rem] max-w-full"
      label="Wiederkehrende Besucher nach Tag des ersten Besuchs, November"
      rows={cohorts}
      columns={cohortColumns}
      rowsLabel="Erster Besuch"
      format={share}
      tone="neutral"
    />
  ),
};

/**
 * Hidden amounts: the colours still tell when many come, and nothing tells how many. The unit
 * stays beside the glyphs.
 */
export const Masked: Story = {
  parameters: InACard.parameters,
  render: () => (
    <Card className="w-[50rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Wann Besucher kommen
        </Heading>
        <span className="text-sm text-fg-muted">Letzte vier Wochen</span>
      </CardBar>
      <CardContent>
        <HeatGrid
          label="Besucher nach Wochentag und Uhrzeit, letzte vier Wochen"
          rows={week.rows}
          columns={week.columns}
          unit={visitors}
          cellValues={false}
          scaleLabels={["Ruhig", "Viel los"]}
          masked
        />
      </CardContent>
    </Card>
  ),
};

/**
 * Hidden, a grid that writes its values keeps only their colours, and a row loses its second
 * fact. The cells that cannot be counted yet still show.
 */
export const CohortsMasked: Story = {
  name: "Cohorts, masked",
  parameters: Cohorts.parameters,
  render: () => (
    <HeatGrid
      className="w-[50rem] max-w-full"
      label="Wiederkehrende Besucher nach Tag des ersten Besuchs, November"
      rows={cohorts}
      columns={cohortColumns}
      rowsLabel="Erster Besuch"
      format={share}
      masked
    />
  ),
};

function MaskedLater() {
  const [masked, setMasked] = useState(false);
  return (
    <div className="flex w-[50rem] max-w-full flex-col items-start gap-4">
      <Button onClick={() => setMasked(true)}>Zahlen ausblenden</Button>
      <MaskProvider masked={masked}>
        <HeatGrid
          className="w-full"
          label="Wiederkehrende Besucher nach Tag des ersten Besuchs, November"
          rows={cohorts}
          columns={cohortColumns}
          rowsLabel="Erster Besuch"
          format={share}
        />
      </MaskProvider>
    </div>
  );
}

/** As a test: a grid masked while a cell is read keeps no figure, neither shown nor said. */
export const MaskedWhileRead: Story = {
  name: "Masked while read",
  render: () => <MaskedLater />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const figure = canvasElement.querySelector('[data-slot="heat-grid"]')!;
    const said = canvasElement.querySelector('[aria-live="polite"]');
    canvas.getByRole("group", { name: /Wiederkehrende Besucher/ }).focus();
    await userEvent.keyboard("{Home}");
    await waitFor(() =>
      expect(said).toHaveTextContent(/^Montag, 2\. November, 160 Besucher, Tag 1: \d+\s%$/),
    );
    // Pressed without the focus a mouse would bring, so the cell stays read.
    canvas.getByRole("button", { name: "Zahlen ausblenden" }).click();
    await waitFor(() => expect(said).toBeEmptyDOMElement());
    await expect(figure.querySelectorAll("[data-current]")).toHaveLength(1);
    await expect(figure.textContent).not.toMatch(/\d+\s%|160/);
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(said).toHaveTextContent(/^2\. Nov\., Tag 2: Ausgeblendet$/));
  },
};
