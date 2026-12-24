import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fn, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { MaskProvider } from "@/components/masked/mask-context";
import { useChartGroup } from "@/internal/chart/group";

import { searchOverNewYear, websiteDays } from "./story-data";
import { shownOf } from "./story-markers";
import {
  TimeSeriesChart,
  type TimeSeriesChartMarker,
  type TimeSeriesChartProps,
} from "./time-series-chart";
import { TimeSeriesChartGroup, type TimeSeriesChartGroupActive } from "./time-series-chart-group";

const GROUP = '[data-slot="time-series-chart-group-plot"]';

const meta = {
  title: "Components/TimeSeriesChartGroup",
  component: TimeSeriesChartGroup,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1100, height: 660 }, target: GROUP },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const { search, loadTime } = websiteDays();
const whole = { maximumFractionDigits: 0 } as const;
const tenth = { maximumFractionDigits: 1, minimumFractionDigits: 1 } as const;
const seconds = {
  style: "unit",
  unit: "second",
  unitDisplay: "narrow",
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
} as const;

const events: TimeSeriesChartMarker[] = [
  { at: "2026-11-02", label: "Newsletter an alle Stammkunden verschickt" },
  { at: "2026-11-10", label: "Neue Startseite online", href: "#startseite" },
  { at: "2026-11-17", label: "Bericht über die Backstube im Stadtanzeiger" },
  { at: "2026-11-17", label: "Öffnungszeiten für den Advent eingetragen" },
  { at: "2026-11-24", label: "Bilder der Startseite verkleinert" },
  { at: "2026-11-20", until: "2026-11-27", label: "Aktion „Stollen vorbestellen“", tone: 1 },
];

const impressions = [{ key: "impressionen", label: "Impressionen" }] as const;
const position = [{ key: "position", label: "Position" }] as const;
const clicks = [{ key: "klicks", label: "Klicks" }] as const;
const speed = [{ key: "ladezeit", label: "Ladezeit" }] as const;

const searchChartsWith = (axis: { zero: false } | { reversed: true }) => (
  <>
    <TimeSeriesChart
      label="Impressionen in der Suche"
      data={search}
      x="tag"
      series={impressions}
      format={whole}
    />
    <TimeSeriesChart
      label="Durchschnittliche Position"
      data={search}
      x="tag"
      series={position}
      format={tenth}
      {...axis}
    />
    <TimeSeriesChart
      label="Klicks aus der Suche"
      data={search}
      x="tag"
      series={clicks}
      format={whole}
    />
  </>
);
const searchCharts = searchChartsWith({ zero: false });

const speedChart = (
  <TimeSeriesChart
    label="Ladezeit der Startseite"
    data={loadTime}
    x="tag"
    series={speed}
    format={seconds}
  />
);

function Website({ children }: { children: ReactNode }) {
  return (
    <Card>
      <CardBar>
        <Heading level={2} size="label">
          Website im November
        </Heading>
      </CardBar>
      <div className="px-5 py-4">{children}</div>
    </Card>
  );
}

const november = (
  <TimeSeriesChartGroup label="Website im November" markers={events}>
    {searchCharts}
    {speedChart}
  </TimeSeriesChartGroup>
);

/**
 * Four measures of different units over the same days, read together: the column at the right says
 * the day and every value, the sheet what happened on it. The load time was not measured from the
 * 13th to the 15th.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "read", hover: GROUP },
        { name: "sheet", hover: '[data-slot="time-series-chart-flag"]:visible' },
      ],
    },
  },
  render: () => <Website>{november}</Website>,
};

const ranked = (
  <TimeSeriesChartGroup label="Website im November" markers={events}>
    {searchChartsWith({ reversed: true })}
    {speedChart}
  </TimeSeriesChartGroup>
);

/**
 * The position in the search is a rank, so its axis runs downwards from 1 (`reversed`): it rises
 * with the impressions and the clicks it brings. The load time is an amount and stays as it is.
 */
export const Rank: Story = { render: () => <Website>{ranked}</Website> };

/** Where the column does not fit beside the plots, names and values stand over them. */
export const OnAPhone: Story = {
  name: "On a phone",
  parameters: { visual: { viewport: { width: 390, height: 760 }, motion: [] } },
  render: () => <Website>{november}</Website>,
};

/** The search figures come two days late, and today is still being counted. */
const lateSearch = search.slice(0, -2);
const atDifferentSpeeds = (
  <TimeSeriesChartGroup label="Website im November">
    <TimeSeriesChart
      label="Impressionen"
      data={lateSearch}
      x="tag"
      series={impressions}
      format={whole}
    />
    <TimeSeriesChart label="Klicks" data={lateSearch} x="tag" series={clicks} format={whole} />
    <TimeSeriesChart
      label="Ladezeit"
      data={loadTime}
      x="tag"
      series={speed}
      format={seconds}
      incomplete
    />
  </TimeSeriesChartGroup>
);

/**
 * Two charts end two days before the third, whose last day is still being counted. At rest the
 * column says the last day all three have, the 28th.
 */
export const SourcesAtDifferentSpeeds: Story = {
  name: "Sources at different speeds",
  parameters: { visual: { viewport: { width: 1100, height: 520 } } },
  render: () => <Website>{atDifferentSpeeds}</Website>,
};

const twoMonths = search.map((day, index) => ({
  ...day,
  vormonat: Math.round(search[(index + 9) % search.length]!.klicks * 0.8),
}));

/**
 * A chart with two series has a line for each in the column, in the place of a legend; one without
 * any data keeps its place.
 */
export const TwoSeries: Story = {
  name: "Two series, no data",
  parameters: { visual: { viewport: { width: 1100, height: 520 } } },
  render: () => (
    <Website>
      <TimeSeriesChartGroup label="Website im November">
        <TimeSeriesChart
          label="Impressionen"
          data={search}
          x="tag"
          series={impressions}
          format={whole}
        />
        <TimeSeriesChart
          label="Klicks"
          data={twoMonths}
          x="tag"
          series={[
            { key: "klicks", label: "November" },
            { key: "vormonat", label: "Oktober", kind: "comparison" },
          ]}
          format={whole}
        />
        <TimeSeriesChart label="Ladezeit" data={[]} x="tag" series={speed} format={seconds} />
      </TimeSeriesChartGroup>
    </Website>
  ),
};

const reported: TimeSeriesChartMarker = {
  at: "2026-11-15",
  until: "2026-11-28",
  label: "Zeitraum des Berichts",
  flag: false,
};

const lowCharts = (
  <TimeSeriesChartGroup
    label="Website im November"
    markers={[reported, ...events.slice(0, 5)]}
    height={44}
  >
    <TimeSeriesChart
      label="Impressionen in der Suche"
      data={search}
      x="tag"
      series={impressions}
      format={whole}
    />
    <TimeSeriesChart
      label="Klicks aus der Suche auf eine Seite mit Öffnungszeiten"
      data={search}
      x="tag"
      series={clicks}
      format={whole}
    />
    <TimeSeriesChart
      label="Position"
      data={search}
      x="tag"
      series={position}
      format={tenth}
      zero={false}
    />
    {speedChart}
  </TimeSeriesChartGroup>
);

/**
 * Low charts, whose names and values are higher than their plots: a rule and the ground of a span
 * run through every chart all the same. The report's own weeks are only set off (`flag: false`),
 * so no flag stands for them among the discs of what happened.
 */
export const LowCharts: Story = {
  name: "Low charts",
  parameters: {
    visual: {
      viewport: { width: 1100, height: 520 },
      motion: [{ name: "read", hover: GROUP }],
    },
  },
  render: () => <Website>{lowCharts}</Website>,
};

/** The same on a phone, where each name stands over its plot and the marks stop at it. */
export const LowChartsOnAPhone: Story = {
  name: "Low charts, on a phone",
  parameters: { visual: { viewport: { width: 390, height: 600 }, motion: [] } },
  render: () => <Website>{lowCharts}</Website>,
};

// --- as tests ---------------------------------------------------------------------------------

const slot = (root: ParentNode, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];
const plotsOf = (root: ParentNode) => slot(root, "time-series-chart-plot");

/** The hand on `day` of the chart in place `chart`: a mouse or a finger. */
function pointAt(
  root: ParentNode,
  day: number,
  {
    chart = 0,
    days = search.length,
    type = "pointermove",
    by = "mouse",
  }: { chart?: number; days?: number; type?: string; by?: "mouse" | "touch" } = {},
) {
  const plot = plotsOf(root)[chart]!;
  const box = plot.getBoundingClientRect();
  plot.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      pointerId: by === "mouse" ? 1 : 7,
      pointerType: by,
      isPrimary: true,
      clientX: box.left + (day / (days - 1)) * box.width,
      clientY: box.top + box.height / 2,
    }),
  );
}
const pointAway = (root: ParentNode) =>
  root
    .querySelector(GROUP)!
    .dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse" }));

/** The day at the head of the column, and what each chart says beside its plot. */
const dayOf = (root: ParentNode) =>
  slot(root, "time-series-chart-group-day")[0]!.firstElementChild!.textContent;
const saidOf = (root: ParentNode) =>
  slot(root, "time-series-chart-head").map(
    (head) => head.children[1]!.querySelector(".font-medium, [data-quiet]")?.textContent,
  );

const frame = () => new Promise(requestAnimationFrame);
const middle = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.left + box.width / 2;
};
/** Where each chart's crosshair stands across. */
const crosshairs = (root: ParentNode) =>
  plotsOf(root).map((plot) => middle(plot.querySelector("[data-shown] .w-px")!));
const dotsOf = (root: ParentNode) =>
  plotsOf(root).map((plot) => plot.querySelector('[data-slot="time-series-chart-dot"]')!);

const day = (number: number) => search[number - 1]!;
const figures = {
  whole: (value: number) => value.toLocaleString("de-DE"),
  tenth: (value: number) => value.toLocaleString("de-DE", tenth),
  seconds: (value: number) => value.toLocaleString("de-DE", seconds),
};
const valuesOn = (number: number) => {
  const speed = loadTime.find((row) => row.tag === day(number).tag)?.ladezeit;
  return [
    figures.whole(day(number).impressionen),
    figures.tenth(day(number).position),
    figures.whole(day(number).klicks),
    speed === undefined ? "Keine Daten" : figures.seconds(speed),
  ];
};

/** Read, a rank is what it is: only its line and its dot stand on the turned axis. */
export const RankRead: Story = {
  name: "Rank, read",
  render: () => <Website>{ranked}</Website>,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    /** How far down its plot the rank's dot stands. */
    const down = () => {
      const plot = plotsOf(canvasElement)[1]!.getBoundingClientRect();
      const dot = dotsOf(canvasElement)[1]!.getBoundingClientRect();
      return (dot.top + dot.height / 2 - plot.top) / plot.height;
    };
    await step("The dot stands from 1 on top to 20 at the foot", async () => {
      for (const number of [2, 28]) {
        pointAt(canvasElement, number - 1);
        await waitFor(() => expect(dayOf(canvasElement)).toMatch(` ${number}. Nov.`));
        await expect(saidOf(canvasElement)).toEqual(valuesOn(number));
        await waitFor(() => expect(down()).toBeCloseTo((day(number).position - 1) / 19, 1));
      }
      pointAway(canvasElement);
    });
    await step("Keys and table say it as it is", async () => {
      await userEvent.tab();
      await userEvent.keyboard("{End}");
      const rank = valuesOn(30)[1]!;
      await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
        `Durchschnittliche Position ${rank}`,
      );
      await expect(canvas.getAllByRole("row").at(-1)).toHaveTextContent(rank);
    });
  },
};

const heard = fn<(told: unknown, event?: { preventDefault: () => void }) => void>();

/** The pointer on any of the charts stands on the same day in all of them. */
export const OneDay: Story = {
  name: "One day, pointer",
  render: () => (
    <Website>
      <TimeSeriesChartGroup label="Website im November" markers={events} onActiveChange={heard}>
        {searchCharts}
        {speedChart}
      </TimeSeriesChartGroup>
    </Website>
  ),
  play: async ({ canvasElement, step }) => {
    heard.mockClear();

    await step("At rest it says the last day", async () => {
      await expect(dayOf(canvasElement)).toBe("Mo., 30. Nov.");
      await expect(saidOf(canvasElement)).toEqual(valuesOn(30));
    });

    for (const [chart, number] of [5, 9, 21, 28].entries())
      await step(`On chart ${chart + 1}, the ${number}th`, async () => {
        pointAt(canvasElement, number - 1, { chart });
        // Day and values change together, not one after the other.
        await waitFor(() => expect(dayOf(canvasElement)).toMatch(` ${number}. Nov.`));
        await expect(saidOf(canvasElement)).toEqual(valuesOn(number));
        const box = plotsOf(canvasElement)[0]!.getBoundingClientRect();
        const at = box.left + ((number - 1) / 29) * box.width;
        await waitFor(() => {
          for (const x of crosshairs(canvasElement)) void expect(Math.abs(x - at)).toBeLessThan(1);
          for (const dot of dotsOf(canvasElement))
            void expect(Math.abs(middle(dot) - at)).toBeLessThan(1);
        });
      });

    await step("A marked day is told with its markers, as the caller wrote them", async () => {
      pointAt(canvasElement, 16);
      await waitFor(() =>
        expect(heard).toHaveBeenLastCalledWith({
          index: 16,
          at: "2026-11-17",
          markers: [events[2], events[3]],
        }),
      );
      const told = heard.mock.lastCall![0] as TimeSeriesChartGroupActive;
      await expect(told.markers[0]).toBe(events[2]);
    });

    await step("Leaving goes back to the last day", async () => {
      pointAway(canvasElement);
      await waitFor(() => expect(dayOf(canvasElement)).toBe("Mo., 30. Nov."));
      await expect(saidOf(canvasElement)).toEqual(valuesOn(30));
      await expect(heard).toHaveBeenLastCalledWith(null);
      await expect(canvasElement.querySelector("[data-shown]")).toBeNull();
    });
  },
};

/** A finger anywhere on the charts reads its day in all of them, and lets go of it when it lifts. */
export const OneDayTouch: Story = {
  name: "One day, touch",
  parameters: { visual: { viewport: { width: 390, height: 760 } } },
  render: () => (
    <div className="w-[358px]">
      <Website>{november}</Website>
    </div>
  ),
  play: async ({ canvasElement }) => {
    pointAt(canvasElement, 8, { chart: 2, type: "pointerdown", by: "touch" });
    await waitFor(() => expect(dayOf(canvasElement)).toBe("Mo., 9. Nov."));
    await expect(saidOf(canvasElement)).toEqual(valuesOn(9));
    pointAt(canvasElement, 20, { chart: 3, by: "touch" });
    await waitFor(() => expect(saidOf(canvasElement)).toEqual(valuesOn(21)));
    // Under a finger nothing glides after it: all four stand where it is.
    const [first, ...others] = crosshairs(canvasElement);
    for (const x of others) await expect(Math.abs(x - first!)).toBeLessThan(0.5);
    pointAt(canvasElement, 20, { chart: 3, type: "pointerup", by: "touch" });
    await waitFor(() => expect(saidOf(canvasElement)).toEqual(valuesOn(30)));
  },
};

/** A day one chart lacks is worded there, and its dot waits for the next value under the pointer. */
export const MissingDay: Story = {
  name: "A day one chart lacks",
  render: () => <Website>{november}</Website>,
  play: async ({ canvasElement, step }) => {
    await step("It reads as missing, in the column and in the table", async () => {
      pointAt(canvasElement, 13);
      await waitFor(() => expect(dayOf(canvasElement)).toBe("Sa., 14. Nov."));
      await expect(saidOf(canvasElement)).toEqual(valuesOn(14));
      await expect(saidOf(canvasElement).at(-1)).toBe("Keine Daten");
      const cells = canvasElement.querySelectorAll("tbody tr:nth-child(14) td");
      await expect(cells[3]).toHaveTextContent("Keine Daten");
      await expect(crosshairs(canvasElement)).toHaveLength(4);
      await waitFor(() => expect(dotsOf(canvasElement)[3]).toHaveStyle({ opacity: "0" }));
    });

    await step("The dot does not run ahead of the others to the next value", async () => {
      await waitFor(() => {
        const at = crosshairs(canvasElement)[3]!;
        void expect(Math.abs(middle(dotsOf(canvasElement)[3]!) - at)).toBeLessThan(1);
      });
      pointAt(canvasElement, 24);
      for (let count = 0; count < 12; count++) {
        await frame();
        const dots = dotsOf(canvasElement);
        await expect(Math.abs(middle(dots[3]!) - middle(dots[0]!))).toBeLessThan(2);
      }
      await waitFor(() => expect(dotsOf(canvasElement)[3]).toHaveStyle({ opacity: "1" }));
    });
  },
};

const shop = searchOverNewYear();
const shortNames = (
  <TimeSeriesChartGroup label="Shop über den Jahreswechsel">
    <TimeSeriesChart
      label="Suche"
      data={shop}
      x="tag"
      series={[{ key: "suche", label: "Suche" }]}
      format={whole}
    />
    <TimeSeriesChart
      label="Rang"
      data={shop}
      x="tag"
      series={[{ key: "rang", label: "Rang" }]}
      format={tenth}
    />
    <TimeSeriesChart
      label="Klicks"
      data={shop}
      x="tag"
      series={[{ key: "klicks", label: "Klicks" }]}
      format={whole}
    />
    <TimeSeriesChart
      label="Tempo"
      data={shop}
      x="tag"
      series={[{ key: "tempo", label: "Tempo" }]}
      format={tenth}
    />
  </TimeSeriesChartGroup>
);

/**
 * All plots begin and end on the same lines, wide and at 390px, and keep their width whatever day
 * the column says: with short names the date is the widest thing in it, over New Year with its year.
 */
export const LinedUp: Story = {
  name: "Plots line up",
  render: () => (
    <div className="flex w-[1060px] flex-col gap-6">
      <div>{november}</div>
      <div>{shortNames}</div>
      <div className="w-[358px]">{november}</div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const edges = (root: ParentNode) => [
      ...new Set(
        plotsOf(root).map((plot) => {
          const { left, right } = plot.getBoundingClientRect();
          return `${left.toFixed(2)} to ${right.toFixed(2)}`;
        }),
      ),
    ];
    for (const root of slot(canvasElement, "time-series-chart-group")) {
      const [at, ...others] = edges(root);
      await expect(others).toEqual([]);
      const dates = [...root.querySelectorAll("tbody th")].map((head) => head.textContent);
      for (const [index, date] of dates.entries()) {
        pointAt(root, index, { days: dates.length });
        // The table's dates carry the year, the column's only where the range crosses one.
        await waitFor(() => expect(date).toContain(dayOf(root)));
        await expect(edges(root)).toEqual([at]);
      }
      pointAway(root);
    }
  },
};

/** One stop for the keyboard and one table, whatever the number of charts. */
export const Keyboard: Story = {
  render: () => (
    <Website>
      <TimeSeriesChartGroup label="Website im November" markers={events} onMarkerClick={heard}>
        {searchCharts}
        {speedChart}
      </TimeSeriesChartGroup>
    </Website>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    heard.mockReset();
    heard.mockImplementation((_marker, event) => event?.preventDefault());
    const group = canvas.getByRole("group", {
      name: "Website im November. Mit den Pfeiltasten durch die Werte gehen. Mit der Leertaste alle Ereignisse eines Tages öffnen.",
    });
    const said = () => canvasElement.querySelector('[aria-live="polite"]')!.textContent;

    await step("The group is one stop, one table and one live region", async () => {
      await userEvent.tab();
      await expect(group).toHaveFocus();
      const stops = canvasElement.querySelectorAll('[tabindex="0"], button, a:not([tabindex])');
      await expect([...stops]).toEqual([group]);
      await expect(canvas.getAllByRole("table")).toHaveLength(1);
      await expect(canvas.getAllByRole("figure")).toHaveLength(1);
      await expect(canvasElement.querySelectorAll("[aria-live]")).toHaveLength(1);
      const heads = canvas.getAllByRole("columnheader").map((head) => head.textContent);
      await expect(heads).toEqual([
        "Zeitpunkt",
        "Impressionen in der Suche",
        "Durchschnittliche Position",
        "Klicks aus der Suche",
        "Ladezeit der Startseite",
        "Ereignisse",
      ]);
      await expect(canvas.getAllByRole("row")).toHaveLength(31);
    });

    await step("The arrows walk the days, from the last one, and each is said", async () => {
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(crosshairs(canvasElement)).toHaveLength(4));
      await expect(dayOf(canvasElement)).toBe("Mo., 30. Nov.");
      await userEvent.keyboard("{ArrowLeft>13/}");
      await expect(saidOf(canvasElement)).toEqual(valuesOn(17));
      const [impressionen, rang, klicks, ladezeit] = valuesOn(17);
      // One full stop after the abbreviation, not two.
      await expect(said()).toBe(
        `Di., 17. Nov.: Impressionen in der Suche ${impressionen}, Durchschnittliche Position ${rang}, Klicks aus der Suche ${klicks}, Ladezeit der Startseite ${ladezeit} Ereignisse: ${events[2]!.label}, ${events[3]!.label}`,
      );
      await userEvent.keyboard("{ArrowLeft>3/}");
      await expect(said()).toMatch(/^Sa\., 14\. Nov\.: .+, Ladezeit der Startseite: Keine Daten$/);
    });

    await step("Enter follows a day's only linked marker, and no other day's", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(heard).not.toHaveBeenCalled();
      await userEvent.keyboard("{ArrowLeft>4/}{Enter}");
      await expect(dayOf(canvasElement)).toBe("Di., 10. Nov.");
      await expect(heard).toHaveBeenCalledTimes(1);
      await expect(heard.mock.lastCall![0]).toBe(events[1]);
    });

    await step("Home and End jump, Escape leaves", async () => {
      await userEvent.keyboard("{Home}");
      await expect(dayOf(canvasElement)).toBe("So., 1. Nov.");
      await userEvent.keyboard("{End}{Escape}");
      await waitFor(() => expect(canvasElement.querySelector("[data-shown]")).toBeNull());
    });
  },
};

const shownSheets = (root: ParentNode) =>
  slot(root, "chart-readout").filter((sheet) => sheet.closest("[data-shown]"));

/** The sheet arrives at its full size and leaves with its words, over the day it is about. */
export const Sheet: Story = {
  name: "Sheet of a marked day",
  render: () => <Website>{november}</Website>,
  play: async ({ canvasElement, step }) => {
    const place = (sheet: Element) => {
      const { left, width, height } = sheet.getBoundingClientRect();
      return [left, width, height].map(Math.round);
    };

    await step("None on a day nothing happened", async () => {
      pointAt(canvasElement, 5);
      await waitFor(() => expect(dayOf(canvasElement)).toBe("Fr., 6. Nov."));
      await expect(shownSheets(canvasElement)).toHaveLength(0);
    });

    let there: number[] = [];
    await step("It stands from its first frame where and as large as it stays", async () => {
      pointAt(canvasElement, 9);
      await waitFor(() => expect(shownSheets(canvasElement)).toHaveLength(1));
      const [sheet] = shownSheets(canvasElement);
      await expect(sheet).toHaveTextContent(/^Neue Startseite online$/);
      there = place(sheet!);
      for (let count = 0; count < 20; count++) await frame();
      await expect(place(sheet!)).toEqual(there);
      await expect(
        Math.abs(there[0]! + there[1]! / 2 - crosshairs(canvasElement)[0]!),
      ).toBeLessThan(1);
    });

    await step("It leaves with its words, where it stood", async () => {
      const [sheet] = shownSheets(canvasElement);
      pointAt(canvasElement, 5);
      await waitFor(() => expect(shownSheets(canvasElement)).toHaveLength(0));
      await frame();
      await expect(sheet).toHaveTextContent(/^Neue Startseite online$/);
      await expect(place(sheet!)).toEqual(there);
    });

    await step("Between two marked days it is one sheet", async () => {
      pointAt(canvasElement, 16);
      await waitFor(() => expect(shownSheets(canvasElement)).toHaveLength(1));
      const [sheet] = shownSheets(canvasElement);
      pointAt(canvasElement, 23);
      await waitFor(() => expect(sheet).toHaveTextContent("Bilder der Startseite verkleinert"));
      await expect(shownSheets(canvasElement)).toEqual([sheet]);
      pointAway(canvasElement);
    });
  },
};

/** With the head of the column scrolled away, the sheet names the day. */
export const HeadOutOfSight: Story = {
  name: "Head out of sight",
  render: () => (
    <div data-box className="h-96 w-[390px] overflow-y-auto rounded-md border border-line">
      <Website>{november}</Website>
      <div className="h-96" />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const box = canvasElement.querySelector("[data-box]")!;

    await step("Head in sight: no sheet on a day nothing happened", async () => {
      pointAt(canvasElement, 5);
      await waitFor(() => expect(dayOf(canvasElement)).toBe("Fr., 6. Nov."));
      await expect(shownSheets(canvasElement)).toHaveLength(0);
    });

    await step("Scrolled away while the day is read, the sheet names it", async () => {
      box.scrollTop = 240;
      await waitFor(() => expect(shownSheets(canvasElement)).toHaveLength(1));
      const [sheet] = shownSheets(canvasElement);
      await expect(sheet).toHaveTextContent(/^Fr\., 6\. Nov\.$/);
      await expect(sheet!.getBoundingClientRect().top).toBeGreaterThan(
        box.getBoundingClientRect().top,
      );
    });

    await step("On a marked day with what happened under it", async () => {
      pointAt(canvasElement, 9, { chart: 3 });
      await waitFor(() =>
        expect(shownSheets(canvasElement)[0]).toHaveTextContent(
          /^Di\., 10\. Nov\.Neue Startseite online$/,
        ),
      );
    });

    await step("Back in sight it says only what the column cannot", async () => {
      box.scrollTop = 0;
      await waitFor(() =>
        expect(shownSheets(canvasElement)[0]).toHaveTextContent(/^Neue Startseite online$/),
      );
    });
  },
};

/** Which day stands at rest where the sources end on different days; the keys start at the last. */
export const DayAtRest: Story = {
  name: "Day at rest",
  render: () => <Website>{atDifferentSpeeds}</Website>,
  play: async ({ canvasElement, userEvent }) => {
    await expect(dayOf(canvasElement)).toBe("Sa., 28. Nov.");
    await expect(saidOf(canvasElement)).not.toContain("Keine Daten");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(dayOf(canvasElement)).toBe("Mo., 30. Nov.");
    await expect(saidOf(canvasElement).slice(0, 2)).toEqual(["Keine Daten", "Keine Daten"]);
    await userEvent.keyboard("{Escape}");
    await expect(dayOf(canvasElement)).toBe("Sa., 28. Nov.");
  },
};

/** Masked, no figure is anywhere: not in the column, nor in what it keeps room for, nor said. */
export const Hidden: Story = {
  name: "Masked",
  render: () => (
    <MaskProvider masked>
      <Website>{november}</Website>
    </MaskProvider>
  ),
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expect(crosshairs(canvasElement)).toHaveLength(4));
    await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
      "Impressionen in der Suche Ausgeblendet",
    );
    for (const head of slot(canvasElement, "time-series-chart-head"))
      await expect(head.textContent).not.toMatch(/\d/);
  },
};

// The load time was first measured on the 11th. The names are shorter than the date, which then is
// the widest thing in the column.
const laterStart = (
  <TimeSeriesChartGroup label="Website im November">
    <TimeSeriesChart label="Suche" data={search} x="tag" series={impressions} format={whole} />
    <TimeSeriesChart
      label="Tempo"
      data={loadTime.slice(10)}
      x="tag"
      series={speed}
      format={seconds}
    />
  </TimeSeriesChartGroup>
);

/** The group as a server's page brings it: markup first, which React then takes over. */
function FromTheServerHost() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.innerHTML = renderToString(laterStart);
    element.dataset.width = String(plotsOf(element)[0]!.getBoundingClientRect().width);
    element.dataset.lines = String(element.querySelectorAll("path").length);
    let root: Root | undefined;
    const waking = setTimeout(() => {
      root = hydrateRoot(element, laterStart);
      element.dataset.awake = "";
    }, 0);
    return () => {
      clearTimeout(waking);
      // Not while React is still rendering the story that goes.
      queueMicrotask(() => root?.unmount());
    };
  }, []);
  return <div ref={host} />;
}

/**
 * A server knows no chart's days but its own. A chart that starts later than the others is not
 * drawn over its own range first, and the plots have their width from the start.
 */
export const FromTheServer: Story = {
  name: "From the server",
  render: () => <FromTheServerHost />,
  play: async ({ canvasElement }) => {
    const host = await waitFor(() => {
      const element = canvasElement.querySelector<HTMLElement>("[data-awake]");
      if (!element) throw new Error("not awake yet");
      return element;
    });
    await expect(host.dataset.lines).toBe("0");
    const line = await waitFor(() => {
      const path = plotsOf(host)[1]?.querySelector('path[data-shape="line"]');
      if (!path) throw new Error("no line yet");
      return path;
    });
    // Its first point stands on the 11th day of thirty, not at the left edge.
    const from = Number(/^M\s*([\d.]+)/.exec(line.getAttribute("d")!)![1]);
    const plot = plotsOf(host)[1]!.querySelector("svg")!.viewBox.baseVal.width;
    await expect(from / plot).toBeCloseTo(10 / 29, 2);
    await expect(plotsOf(host)[0]!.getBoundingClientRect().width).toBeCloseTo(
      Number(host.dataset.width),
      1,
    );
  },
};

// --- sources that do not agree ------------------------------------------------------------------

type Count = { x: Date | string; y: number | null; still?: boolean };
const inNovember = (day: number) => new Date(Date.UTC(2026, 10, day)).toISOString().slice(0, 10);
/** `length` values, each at the moment `x` gives for its place. */
const counted = (length: number, x: (place: number) => Date | string): Count[] =>
  Array.from({ length }, (_, place) => ({ x: x(place), y: 40 + ((place * 7) % 11) }));
const everyDay = (length: number, from = 1) => counted(length, (place) => inNovember(from + place));
const everyMonth = (length: number, apart = 1) =>
  counted(length, (place) => new Date(Date.UTC(2026, place * apart, 1)).toISOString().slice(0, 10));
const counts = [{ key: "y", label: "Anzahl" }] as const;

const Counts = (props: {
  label: string;
  data: readonly Count[];
  series?: TimeSeriesChartProps<Count>["series"];
  interval?: "day";
  bridge?: "faint";
  incomplete?: boolean;
  timeZone?: string;
  empty?: ReactNode;
  target?: { value: number; label: string };
}) => <TimeSeriesChart x="x" series={counts} {...props} />;

const groupsOf = (root: ParentNode) => slot(root, "time-series-chart-group");
const datesOf = (root: ParentNode) =>
  [...root.querySelectorAll("tbody th")].map((head) => head.textContent);
/** How many pieces each chart's line is drawn in, and how many of its values stand loose. */
const piecesOf = (root: ParentNode) =>
  plotsOf(root).map((plot) => [
    plot.querySelector('path[data-shape="line"]')?.getAttribute("d")?.split("M").length ?? 0,
    plot.querySelectorAll('[data-shape="dot"]').length,
  ]);
const ONE_LINE = [2, 0];

/** A day is one day, whether a source writes its date, a time on it or the start of its week. */
export const DaysWrittenDifferently: Story = {
  name: "Days written differently",
  render: () => (
    <div className="flex flex-col gap-8">
      <TimeSeriesChartGroup label="Anfragen und Bestellungen" timeZone="Europe/Berlin">
        <Counts label="Anfragen" data={everyDay(20)} />
        <Counts
          label="Bestellungen"
          data={counted(20, (place) => `${inNovember(1 + place)}T08:00:00Z`)}
        />
        <Counts
          label="Rückrufe"
          data={counted(20, (place) => `${inNovember(1 + place)}T00:00:00Z`)}
        />
      </TimeSeriesChartGroup>
      <TimeSeriesChartGroup label="Wochen">
        <Counts label="Von Montag an" data={counted(6, (place) => inNovember(2 + place * 7))} />
        <Counts label="Von Sonntag an" data={counted(6, (place) => inNovember(1 + place * 7))} />
      </TimeSeriesChartGroup>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [days, weeks] = groupsOf(canvasElement);
    await expect(datesOf(days!)).toHaveLength(20);
    await expect(datesOf(weeks!)).toHaveLength(6);
    await expect(datesOf(weeks!)[0]).toMatch(/^2\. Nov\./);
    for (const root of [days!, weeks!])
      await expect(piecesOf(root)).toEqual(plotsOf(root).map(() => ONE_LINE));
    await expect(saidOf(days!)).not.toContain("Keine Daten");
  },
};

/** Two charts of other zones are read in one: the group's, or the first a chart names. */
export const ZonesOfTheirOwn: Story = {
  name: "Zones of their own",
  render: () => (
    <TimeSeriesChartGroup label="Anfragen und Bestellungen">
      <Counts label="Anfragen" data={everyDay(10)} timeZone="Pacific/Auckland" />
      <Counts
        label="Bestellungen"
        // Midnight in Auckland, thirteen hours before that in Greenwich.
        data={counted(10, (place) => new Date(Date.UTC(2026, 10, place, 11)))}
        timeZone="Europe/Berlin"
      />
    </TimeSeriesChartGroup>
  ),
  play: async ({ canvasElement }) => {
    await expect(datesOf(canvasElement)).toHaveLength(10);
    await expect(saidOf(canvasElement)).not.toContain("Keine Daten");
  },
};

/** What is a gap depends on how far apart a chart's own points stand, not on the others'. */
export const SpacedDifferently: Story = {
  name: "Spaced differently",
  render: () => (
    <div className="flex flex-col gap-8">
      <TimeSeriesChartGroup label="Monate und Quartale">
        <Counts label="Im Monat" data={everyMonth(12)} />
        <Counts label="Im Quartal" data={everyMonth(4, 3)} />
      </TimeSeriesChartGroup>
      <TimeSeriesChartGroup label="Wochen und Monate">
        <Counts label="In der Woche" data={counted(9, (place) => inNovember(2 + place * 7))} />
        <Counts label="Im Monat" data={counted(3, (place) => `2026-${10 + place}-01`)} />
      </TimeSeriesChartGroup>
      <TimeSeriesChartGroup label="Tage und Wochen">
        <Counts label="Am Tag" data={everyDay(29)} />
        {/* The interval of a chart of its own has no say. */}
        <Counts
          label="In der Woche"
          interval="day"
          bridge="faint"
          data={counted(5, (place) => inNovember(1 + place * 7))}
        />
      </TimeSeriesChartGroup>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const root of groupsOf(canvasElement))
      await expect(piecesOf(root)).toEqual(plotsOf(root).map(() => ONE_LINE));
    await expect(canvasElement.querySelector("[data-bridge]")).toBeNull();
  },
};

const weekMissing = counted(5, (place) => inNovember(1 + place * 7)).filter((_, at) => at !== 2);
const weekQuiet: Count[] = counted(5, (place) => inNovember(1 + place * 7)).map((row, at) =>
  at === 2 ? { ...row, y: null, still: true } : row,
);

/** A week that is missing is a gap among days too, and one known without a value is bridged. */
export const WeekMissing: Story = {
  name: "Week missing",
  render: () => (
    <TimeSeriesChartGroup label="Tage und Wochen">
      <Counts label="Am Tag" data={everyDay(29)} />
      <Counts label="Mit Lücke" data={weekMissing} />
      <Counts
        label="Mit Ferien"
        data={weekQuiet}
        series={[{ key: "y", label: "Anzahl", quiet: "still" }]}
        bridge="faint"
      />
    </TimeSeriesChartGroup>
  ),
  play: async ({ canvasElement }) => {
    const [, missing, quiet] = plotsOf(canvasElement);
    await expect(piecesOf(canvasElement).slice(0, 2)).toEqual([ONE_LINE, [3, 0]]);
    await expect(missing!.querySelector("[data-bridge]")).toBeNull();
    const bridged = quiet!.querySelectorAll('clipPath[id$="-bridged"] rect');
    await expect(bridged).toHaveLength(1);
    await expect(bridged[0]).toHaveAttribute("width", "500");
  },
};

function TurningPages() {
  const [month, setMonth] = useState(10);
  const data = counted(28, (place) =>
    new Date(Date.UTC(2026, month, 1 + place)).toISOString().slice(0, 10),
  ).map((row) => ({ ...row, y: month === 10 ? row.y : 200 - (row.y ?? 0) }));
  return (
    <>
      <Button onClick={() => setMonth(9)}>Oktober zeigen</Button>
      <TimeSeriesChartGroup
        label="Anfragen und Bestellungen"
        markers={[{ at: "2026-11-10", label: "Neue Startseite online" }]}
        className="mt-10"
      >
        <Counts label="Anfragen" data={data} />
        <Counts label="Bestellungen" data={data} />
      </TimeSeriesChartGroup>
    </>
  );
}

/**
 * Another month re-forms the lines, as in a chart alone: they are not drawn in once more. The sheet
 * of a day that goes with its month fades with its words.
 */
export const AnotherMonth: Story = {
  name: "Another month",
  render: () => <TurningPages />,
  play: async ({ canvas, canvasElement }) => {
    const line = () => plotsOf(canvasElement)[0]!.querySelector('path[data-shape="line"]');
    const before = line();
    pointAt(canvasElement, 9, { days: 28 });
    await waitFor(() => expect(shownSheets(canvasElement)).toHaveLength(1));
    const [sheet] = shownSheets(canvasElement);
    canvas.getByRole("button", { name: "Oktober zeigen" }).click();
    await waitFor(() => expect(datesOf(canvasElement)[0]).toMatch(/1\. Okt\./));
    await expect(shownSheets(canvasElement)).toHaveLength(0);
    await expect(sheet).toHaveTextContent(/^Neue Startseite online$/);
    await expect(line()).toBe(before);
    const setsOff = before!.getAttribute("d");
    await waitFor(async () => {
      const now = before!.getAttribute("d");
      await frame();
      await frame();
      await expect(before!.getAttribute("d")).toBe(now);
    });
    // It went to its new values, from the old ones.
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      await expect(before!.getAttribute("d")).not.toBe(setsOff);
  },
};

const connect = fn();

/** What stands in a chart without data keeps its own keys. */
export const ButtonWithoutData: Story = {
  name: "Button without data",
  render: () => (
    <TimeSeriesChartGroup label="Website im November" markers={events} onMarkerClick={heard}>
      <Counts label="Anfragen" data={everyDay(30)} />
      <Counts
        label="Bestellungen"
        data={[]}
        target={{ value: 50, label: "Ziel" }}
        empty={
          <Button size="sm" onClick={connect}>
            Shop verbinden
          </Button>
        }
      />
    </TimeSeriesChartGroup>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    heard.mockReset();
    heard.mockImplementation((_marker, event) => event?.preventDefault());
    connect.mockClear();
    canvas.getByRole("button", { name: "Shop verbinden" }).focus();
    pointAt(canvasElement, 9);
    await waitFor(() => expect(dayOf(canvasElement)).toBe("Di., 10. Nov."));
    await userEvent.keyboard("{Enter}");
    await expect(heard).not.toHaveBeenCalled();
    await expect(connect).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{ArrowLeft}");
    await expect(dayOf(canvasElement)).toBe("Di., 10. Nov.");
    // A level to reach says nothing without a scale.
    await expect(canvas.queryByText("Ziel")).toBeNull();
  },
};

function OneAfterTheOther() {
  const [sources, setSources] = useState(1);
  return (
    <>
      <Button onClick={() => setSources(2)}>Oktober laden</Button>
      <Button onClick={() => setSources(0)}>Leeren</Button>
      <TimeSeriesChartGroup label="Anfragen und Bestellungen" onActiveChange={heard}>
        <Counts label="Anfragen" data={sources === 0 ? [] : everyDay(30)} />
        {sources === 2 && <Counts label="Bestellungen" data={everyDay(30, -10)} />}
      </TimeSeriesChartGroup>
    </>
  );
}

/** The day being read stays the day being read while the other sources arrive. */
export const SourceArrives: Story = {
  name: "Source arrives",
  render: () => <OneAfterTheOther />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    heard.mockReset();
    // By script, so the focus stays on the plots.
    const press = (name: string) => canvas.getByRole("button", { name }).click();
    const said = () => canvasElement.querySelector('[aria-live="polite"]')!.textContent;
    canvas.getByRole("group").focus();
    await userEvent.keyboard("{ArrowLeft>5/}");
    await expect(dayOf(canvasElement)).toBe("Do., 26. Nov.");

    await step("Earlier days come before it", async () => {
      press("Oktober laden");
      await waitFor(() => expect(datesOf(canvasElement)).toHaveLength(41));
      await expect(dayOf(canvasElement)).toBe("Do., 26. Nov.");
      await expect(said()).toMatch(/^Do\., 26\. Nov\.: Anfragen \d+$/);
      await expect(heard).toHaveBeenCalledTimes(5);
      await userEvent.keyboard("{ArrowRight}");
      await expect(dayOf(canvasElement)).toBe("Fr., 27. Nov.");
    });

    await step("A day that goes is no longer read, and the caller hears of it", async () => {
      press("Leeren");
      await waitFor(() => expect(heard.mock.lastCall![0]).toBeNull());
      await expect(canvasElement.querySelector("[data-shown]")).toBeNull();
    });
  },
};

const readTimes = new Set<unknown>();
function TimesRead() {
  const time = useChartGroup()?.time;
  useEffect(() => {
    if (time) readTimes.add(time);
  }, [time]);
  return null;
}

function DayInState() {
  const [day, setDay] = useState<TimeSeriesChartGroupActive | null>(null);
  return (
    <>
      <p>{day ? String(day.at) : "Kein Tag"}</p>
      <TimeSeriesChartGroup label="Anfragen und Bestellungen" onActiveChange={setDay}>
        <Counts label="Anfragen" data={search.map(({ tag, klicks }) => ({ x: tag, y: klicks }))} />
        <Counts label="Bestellungen" data={everyDay(30).filter(({ y }) => y !== null)} />
        <TimesRead />
      </TimeSeriesChartGroup>
    </>
  );
}

/** A caller that keeps the day in its state writes the same data anew: nothing is read anew. */
export const DayKeptInState: Story = {
  name: "Day kept in state",
  render: () => <DayInState />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await waitFor(() => expect(datesOf(canvasElement)).toHaveLength(30));
    readTimes.clear();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft>6/}");
    await expect(canvas.getByText("2026-11-25")).toBeVisible();
    await expect(readTimes.size).toBe(0);
  },
};

const thirtyDays = everyDay(30);
function TurnedRound() {
  const [turned, setTurned] = useState(false);
  const charts = [
    <Counts key="a" label="Anfragen" data={thirtyDays} />,
    <Counts key="b" label="Bestellungen" data={thirtyDays} />,
  ];
  // In the group's grid it is out of the flow, as nothing but charts may stand there.
  return (
    <>
      {turned ? charts.reverse() : charts}
      <button className="absolute -top-8" onClick={() => setTurned(true)}>
        Tauschen
      </button>
    </>
  );
}

/** Charts that change places inside a component of the caller's: the flags and the table follow. */
export const ChangedPlaces: Story = {
  name: "Changed places",
  render: () => (
    <TimeSeriesChartGroup label="Website im November" markers={events} className="mt-10">
      <TurnedRound />
    </TimeSeriesChartGroup>
  ),
  play: async ({ canvas, canvasElement }) => {
    canvas.getByRole("button", { name: "Tauschen" }).click();
    await waitFor(() =>
      expect(canvas.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
        "Zeitpunkt",
        "Bestellungen",
        "Anfragen",
        "Ereignisse",
      ]),
    );
    const flags = plotsOf(canvasElement).map(
      (plot) => shownOf(plot, "time-series-chart-flag").length,
    );
    await expect(flags).toEqual([5, 0]);
  },
};

/** At rest: a week back in time, not in moments, and a month being counted holds back no day. */
export const RestAmongOthers: Story = {
  name: "Day at rest, spaced differently",
  render: () => (
    <div className="flex flex-col gap-8">
      <TimeSeriesChartGroup label="Stunden und Tage" timeZone="Europe/Berlin">
        <Counts
          label="In der Stunde"
          data={counted(72, (place) => new Date(Date.UTC(2026, 10, 5, place)))}
        />
        <Counts label="Am Tag" data={everyDay(3, 5)} />
      </TimeSeriesChartGroup>
      <TimeSeriesChartGroup label="Tage und Monate">
        <Counts label="Am Tag" data={everyDay(30)} />
        <Counts
          label="Im Monat"
          data={counted(3, (place) => `2026-${String(9 + place).padStart(2, "0")}-01`)}
          incomplete
        />
      </TimeSeriesChartGroup>
      <TimeSeriesChartGroup label="Tage und Wochen">
        <Counts label="Am Tag" data={everyDay(28)} />
        <Counts
          label="In der Woche"
          data={counted(5, (place) => inNovember(7 * place - 5))}
          incomplete
        />
      </TimeSeriesChartGroup>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [hours, months, weeks] = groupsOf(canvasElement);
    await expect(dayOf(hours!)).toMatch(/^Sa\., 7\. Nov\., 00:00/);
    await expect(saidOf(hours!)).not.toContain("Keine Daten");
    await expect(dayOf(months!)).toBe("Mo., 30. Nov.");
    // The week from the 23rd has a figure, but not its last one.
    await expect(dayOf(weeks!)).toBe("Sa., 28. Nov.");
  },
};

/** On a phone the sheet comes to lie over the head where there is no room above: it says the day. */
export const SheetOverTheHead: Story = {
  name: "Sheet over the head",
  render: () => (
    <div className="w-[390px]">
      <Website>{november}</Website>
      <div data-lower className="mt-60">
        <Website>{november}</Website>
      </div>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const [group, lower] = groupsOf(canvasElement);
    const lines = (root: ParentNode) => {
      const [sheet] = shownSheets(root);
      return [
        sheet?.querySelector("p")?.textContent,
        ...[...(sheet?.querySelectorAll("li") ?? [])].map((note) => note.textContent),
      ];
    };
    const press = async (root: ParentNode, number: number, day: string) => {
      pointAt(root, number - 1, { type: "pointerdown", by: "touch" });
      await waitFor(() => expect(dayOf(root)).toBe(day));
    };
    const lift = (root: ParentNode) => pointAt(root, 0, { type: "pointerup", by: "touch" });

    await step("Over the date it names the day, whole from its first frame", async () => {
      await press(group!, 17, "Di., 17. Nov.");
      await expect(lines(group!)).toEqual(["Di., 17. Nov.", events[2]!.label, events[3]!.label]);
      const [sheet] = shownSheets(group!);
      const { height } = sheet!.getBoundingClientRect();
      for (let count = 0; count < 20; count++) await frame();
      await expect(sheet!.getBoundingClientRect().height).toBeCloseTo(height, 0);
      await expect(lines(group!)[0]).toBe("Di., 17. Nov.");
      lift(group!);
    });
    await step("Beside the date it does not say it twice", async () => {
      await press(group!, 10, "Di., 10. Nov.");
      await expect(lines(group!)).toEqual([undefined, events[1]!.label]);
      lift(group!);
    });
    await step("With room above it stands over the head", async () => {
      await press(lower!, 17, "Di., 17. Nov.");
      await expect(lines(lower!)).toEqual([undefined, events[2]!.label, events[3]!.label]);
      lift(lower!);
    });
  },
};

/** The pieces of one mark, chart by chart, from their first edge to their last. */
const piecesDown = (root: ParentNode, find: (plot: HTMLElement) => Element | null | undefined) =>
  plotsOf(root).map((plot) => {
    const piece = find(plot);
    if (!piece) throw new Error("A chart lacks its piece of the mark");
    return piece.getBoundingClientRect();
  });

/** How far apart the pieces of a mark stand, at the most: above 0 it breaks, below 0 it doubles. */
const breaks = (pieces: readonly DOMRect[]) =>
  pieces.slice(1).map((piece, index) => piece.top - pieces[index]!.bottom);

/** How far each number of a plot's value axis stands from the line it names. */
const labelsOff = (plot: HTMLElement) => {
  const centre = (element: Element) => {
    const box = element.getBoundingClientRect();
    return box.top + box.height / 2;
  };
  const row = plot.closest('[data-slot="time-series-chart"]')!;
  const numbers = [...row.querySelectorAll('[data-slot="rolling-number"]')].map((number) =>
    centre(number.parentElement!),
  );
  const lines = [...plot.querySelectorAll(".h-px")].map(centre);
  // Without data a chart has its baseline and no number.
  return numbers.map((at, index) => Math.abs(at - lines[index]!));
};

const headsOf: Record<string, readonly [string, string, string]> = {
  "one line": ["Klicks", "Anfragen", "Ladezeit"],
  "two lines": ["Klicks aus der Suche", "Anfragen über das Formular", "Ladezeit der Startseite"],
  "three lines": [
    "Klicks aus der Suche auf eine Seite mit Öffnungszeiten",
    "Anfragen",
    "Ladezeit der Startseite auf dem Telefon, im Median",
  ],
};

const lowMarkers: TimeSeriesChartMarker[] = [
  { at: "2026-11-05", label: "Neue Startseite online" },
  { at: "2026-11-12", until: "2026-11-20", label: "Zeitraum des Berichts", flag: false },
];

/**
 * A mark is one line and one ground from the first chart to the last, whatever is higher: the plot
 * or the head beside it. Also through a chart without any data, and at a larger size of the text.
 */
export const MarksRunThrough: Story = {
  name: "Marks run through",
  render: () => (
    <div className="flex w-[900px] flex-col gap-8">
      {[20, 30, 44, 80].flatMap((height) =>
        Object.entries(headsOf).map(([lines, [first, second, third]]) => (
          <TimeSeriesChartGroup
            key={`${height} ${lines}`}
            label={`${height} px, ${lines}`}
            markers={lowMarkers}
            height={height}
          >
            <Counts label={first} data={everyDay(30)} />
            <Counts label={second} data={lines === "one line" ? [] : everyDay(30)} />
            {lines === "two lines" ? (
              <TimeSeriesChart
                label={third}
                data={twoMonths}
                x="tag"
                series={[
                  { key: "klicks", label: "November" },
                  { key: "vormonat", label: "Oktober", kind: "comparison" },
                ]}
              />
            ) : (
              <Counts label={third} data={everyDay(30)} />
            )}
          </TimeSeriesChartGroup>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const root = document.documentElement;
    const check = async () => {
      for (const group of groupsOf(canvasElement)) {
        const name = group.getAttribute("aria-label")!;
        pointAt(group, 24, { days: 30 });
        await waitFor(() => expect(dayOf(group)).toBe("Mi., 25. Nov."));
        const plots = plotsOf(group).map((plot) => plot.getBoundingClientRect());
        const [first, last] = [plots[0]!, plots.at(-1)!];
        const marks = {
          rule: piecesDown(group, (plot) => slot(plot, "time-series-chart-marker")[0]),
          span: piecesDown(group, (plot) => slot(plot, "time-series-chart-span")[0]),
          crosshair: piecesDown(group, (plot) => plot.querySelector("[data-shown] .w-px")),
        };
        for (const [mark, pieces] of Object.entries(marks)) {
          for (const gap of breaks(pieces))
            await expect(Math.abs(gap), `${name}: ${mark}`).toBeLessThan(0.1);
          // It ends on the last baseline, not under it, where the last head is the higher one.
          await expect(pieces.at(-1)!.bottom, `${name}: ${mark}`).toBeCloseTo(last.bottom, 1);
        }
        for (const plot of plotsOf(group))
          for (const off of labelsOff(plot)) await expect(off, `${name}: value`).toBeLessThan(0.6);
        await expect(marks.span[0]!.top).toBeCloseTo(first.top, 1);
        await expect(marks.rule[0]!.top).toBeCloseTo(first.top - 6, 1);
        pointAway(group);
      }
    };

    await step("At every height, with a head of one to three lines", async () => {
      const higher = groupsOf(canvasElement).filter((group) => {
        const heads = slot(group, "time-series-chart-head");
        return heads.some((head, index) => head.offsetHeight > plotsOf(group)[index]!.offsetHeight);
      });
      // The case it is about is among them, and so is the other.
      await expect(higher.length).toBeGreaterThan(6);
      await expect(higher.length).toBeLessThan(12);
      await check();
    });

    await step("With a larger size of the text", async () => {
      root.style.fontSize = "20px";
      try {
        await check();
      } finally {
        root.style.fontSize = "";
      }
    });
  },
};

/** A span without a flag is read as any other, after what happened on the day. */
export const SpanWithoutAFlag: Story = {
  name: "Span without a flag, read",
  render: () => <Website>{lowCharts}</Website>,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const said = () => canvasElement.querySelector('[aria-live="polite"]')!.textContent;

    await step("No flag stands over its first day, and every other one does", async () => {
      const [first] = plotsOf(canvasElement);
      const flags = shownOf(first!, "time-series-chart-flag").map(middle);
      await expect(flags).toHaveLength(4);
      const start = slot(first!, "time-series-chart-span")[0]!.getBoundingClientRect().left;
      for (const flag of flags) await expect(Math.abs(flag - start)).toBeGreaterThan(20);
    });

    await step("Pointing at any day it covers names it, and outside it does not", async () => {
      for (const [day, words] of [
        [15, "Zeitraum des Berichts"],
        [28, "Zeitraum des Berichts"],
      ] as const) {
        pointAt(canvasElement, day - 1);
        await waitFor(() => expect(shownSheets(canvasElement)[0]).toHaveTextContent(words));
      }
      pointAt(canvasElement, 28);
      await waitFor(() => expect(shownSheets(canvasElement)).toHaveLength(0));
      pointAt(canvasElement, 16);
      await waitFor(() => expect(shownSheets(canvasElement)).toHaveLength(1));
      const notes = [...shownSheets(canvasElement)[0]!.querySelectorAll("li")];
      await expect(notes.map((note) => note.textContent)).toEqual([
        events[2]!.label,
        events[3]!.label,
        reported.label,
      ]);
      pointAway(canvasElement);
    });

    await step("The keys say it, and the table holds it on each of its days", async () => {
      await userEvent.tab();
      await userEvent.keyboard("{End}{ArrowLeft>2/}");
      await expect(dayOf(canvasElement)).toBe("Sa., 28. Nov.");
      await expect(said()).toMatch(/\. Zeitraum des Berichts$/);
      await expect(said()).not.toContain("Ereignisse");
      await userEvent.keyboard("{ArrowRight}");
      await expect(said()).not.toContain(reported.label);
      // Beside the events and not among them: the column before theirs.
      const heads = canvas.getAllByRole("columnheader").map((head) => head.textContent);
      await expect(heads.slice(-2)).toEqual(["Weitere Angaben", "Ereignisse"]);
      const days = canvas
        .getAllByRole("row")
        .filter(
          (row) => row.lastElementChild!.previousElementSibling!.textContent === reported.label,
        );
      await expect(days).toHaveLength(14);
    });
  },
};
