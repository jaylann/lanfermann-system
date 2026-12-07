import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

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
