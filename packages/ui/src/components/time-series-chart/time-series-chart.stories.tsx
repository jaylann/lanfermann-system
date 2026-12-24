import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, waitFor } from "storybook/test";

import {
  type MailDay,
  mailDays,
  mailDetails,
  onTopUnder,
  pointAtDay,
  pointAway,
  readoutFrames,
} from "@/components/bar-chart/story-data";
import { Button } from "@/components/button/button";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { DetailPane, DetailPaneLayout } from "@/components/detail-pane/detail-pane";
import { Heading } from "@/components/heading/heading";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { Segment, SegmentedControl } from "@/components/segmented-control/segmented-control";
import { Stat, StatLabel, StatValue } from "@/components/stat/stat";
import { Text } from "@/components/text/text";
import { share } from "@/internal/chart/scale";
import { pointLabel, toTime } from "@/internal/chart/time";

import {
  clickRateDays,
  costDays,
  firstRevenueMonths,
  ordersOnTheLongDay,
  rankDays,
  ratingWeeks,
  requestHours,
  type RevenueDay,
  revenueDays,
  revenueDaysWithAnOutage,
  revenueDaysWithGaps,
  revenueMonths,
  visitDays,
} from "./story-data";
import { of, shownOf } from "./story-markers";
import { closed, entriesOf, opened } from "./story-press";
import {
  TimeSeriesChart,
  type TimeSeriesChartActive,
  type TimeSeriesChartMarker,
  type TimeSeriesChartProps,
} from "./time-series-chart";

const meta = {
  title: "Components/TimeSeriesChart",
  component: TimeSeriesChart,
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 760, height: 420 },
      target: '[data-slot="time-series-chart-plot"]',
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const revenue = revenueDays();

/** One series, in the text colour: revenue per day over thirty days. */
export const Default: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
};

/** The room under a single line washed in its colour; `tone="accent"` for the one chart a view is about. */
export const Area: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      variant="area"
      tone="accent"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
};

/** The washes of an area: fading to the baseline (the default), even, and none (a line). */
export const Washes: Story = {
  parameters: { visual: { viewport: { width: 1180, height: 640 } } },
  render: () => (
    <div className="grid w-[72rem] max-w-full grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-3">
      {(["neutral", "accent"] as const).map((tone) =>
        (["fade", "flat", "line"] as const).map((wash) => (
          <TimeSeriesChart
            key={`${wash}-${tone}`}
            label={`Umsatz pro Tag, ${wash === "fade" ? "Verlauf" : wash === "flat" ? "gleichmäßig" : "ohne Fläche"}`}
            variant={wash === "line" ? "line" : "area"}
            wash={wash === "line" ? undefined : wash}
            tone={tone}
            height={160}
            data={revenue}
            x="tag"
            series={[{ key: "umsatz", label: "Umsatz" }]}
            format={euro}
          />
        )),
      )}
    </div>
  ),
};

/**
 * A point that stands for a month: the band marks the whole month under the pointer, where a
 * hairline would mark an instant.
 */
export const Band: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Monat"
      variant="area"
      crosshair="band"
      curve="linear"
      data={revenueMonths()}
      x="monat"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
};

/** The figure above follows the pointer; `readout` decides whether the crosshair speaks too. */
function WithFigure({ readout, follow }: { readout: boolean; follow: boolean }) {
  const [active, setActive] = useState<(typeof revenue)[number] | null>(null);
  const total = revenue.reduce((sum, day) => sum + day.umsatz, 0);
  const shown = follow ? active : null;
  return (
    <div className="flex w-[42rem] max-w-full flex-col gap-5">
      <Stat>
        <StatLabel>
          {shown ? pointLabel(toTime(shown.tag), "day") : "Umsatz in den letzten 30 Tagen"}
        </StatLabel>
        <StatValue>
          <RollingNumber value={shown ? shown.umsatz : total} format={euro} />
        </StatValue>
      </Stat>
      <TimeSeriesChart
        label="Umsatz pro Tag"
        variant="area"
        readout={readout}
        data={revenue}
        x="tag"
        series={[{ key: "umsatz", label: "Umsatz" }]}
        format={euro}
        onActiveChange={(next) => setActive(next?.row ?? null)}
      />
    </div>
  );
}

/**
 * Reading the value under the pointer, as it is meant on a dashboard (Justin, 2026-11-20): the
 * figure above rolls to it and the readout names the day. Both other ways stay: `readout={false}`
 * leaves the figure alone to say it, and a figure that ignores `onActiveChange` stays the total.
 */
export const WithAFigure: Story = {
  name: "With a figure",
  parameters: { visual: { viewport: { width: 760, height: 480 } } },
  render: () => <WithFigure readout follow />,
};

/** The figure alone reads the value; the plot stays free. */
export const FigureOnly: Story = {
  name: "Figure only",
  parameters: { visual: { viewport: { width: 760, height: 480 } } },
  render: () => <WithFigure readout={false} follow />,
};

/** The figure stays the total; the readout alone says the day's value. */
export const ReadoutOnly: Story = {
  name: "Readout only",
  parameters: { visual: { viewport: { width: 760, height: 480 } } },
  render: () => <WithFigure readout follow={false} />,
};

/** This month against the one before: the period before is context, in the quiet grey. */
export const Comparison: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag, mit dem Vormonat"
      data={revenue}
      x="tag"
      series={[
        { key: "umsatz", label: "November" },
        { key: "vormonat", label: "Oktober", kind: "comparison" },
      ]}
      format={euro}
    />
  ),
};

/** Several series in the fixed order of the series colours, named in the legend. */
export const SeveralSeries: Story = {
  name: "Several series",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Besuche nach Herkunft"
      data={visitDays()}
      x="tag"
      series={[
        { key: "suche", label: "Suche" },
        { key: "direkt", label: "Direkt" },
        { key: "empfehlung", label: "Empfehlung" },
        { key: "newsletter", label: "Newsletter" },
      ]}
    />
  ),
};

/** A level to reach, and today still being counted: its stretch is dashed. */
export const TargetAndToday: Story = {
  name: "Target and today",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      variant="area"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      target={{ value: 5000, label: "Ziel 5.000 €" }}
      incomplete
    />
  ),
};

/** The old form: only today is still being counted, so only the stretch into it is dashed. */
export const IncompleteToday: Story = {
  name: "Incomplete, today",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag, heute noch offen"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      incomplete
    />
  ),
};

/**
 * Estimated from a moment on (`incomplete={{ from: "2026-11-17" }}`), as a provider that reports
 * its last days late: the line is dashed into the 17th and on to the end, its wash and colour
 * kept, so the same measure stays one line.
 */
export const IncompleteFromAMoment: Story = {
  name: "Incomplete from a moment",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag, ab dem 17. November geschätzt"
      variant="area"
      tone="accent"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      incomplete={{ from: "2026-11-17" }}
    />
  ),
};

/**
 * An estimate that only this month holds: the chart dashes November from the 17th on, and
 * October, a period that is closed, keeps its line solid with `incomplete: false` on its series.
 * A series' own `incomplete` wins over the chart's, a run of its own (`{ from }`) as well.
 */
export const IncompleteOnChosenSeries: Story = {
  name: "Incomplete on chosen series",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag, ab dem 17. November geschätzt, mit dem Oktober"
      data={revenue}
      x="tag"
      series={[
        { key: "umsatz", label: "November" },
        { key: "vormonat", label: "Oktober", kind: "comparison", incomplete: false },
      ]}
      format={euro}
      incomplete={{ from: "2026-11-17" }}
    />
  ),
};

/** The last few points still open (`incomplete={{ last: 2 }}`): two months not yet invoiced. */
export const IncompleteLastPoints: Story = {
  name: "Incomplete, last points",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Monat, die letzten zwei Monate vorläufig"
      variant="area"
      crosshair="band"
      data={revenueMonths()}
      x="monat"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      incomplete={{ last: 2 }}
    />
  ),
};

/** A year of months: the axis names months and the turn of the year. */
export const Months: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Monat"
      data={revenueMonths()}
      x="monat"
      series={[
        { key: "umsatz", label: "Umsatz" },
        { key: "vorjahr", label: "Vorjahr", kind: "comparison" },
      ]}
      format={euro}
      curve="linear"
    />
  ),
};

/** Two days by the hour, with a spike of errors: two measures of different size get two charts. */
export const Hours: Story = {
  render: () => (
    <div className="flex w-[42rem] max-w-full flex-col gap-8">
      <TimeSeriesChart
        label="Anfragen pro Stunde"
        height={160}
        data={requestHours()}
        x="stunde"
        series={[{ key: "anfragen", label: "Anfragen" }]}
      />
      <TimeSeriesChart
        label="Fehler pro Stunde"
        height={96}
        data={requestHours()}
        x="stunde"
        series={[{ key: "fehler", label: "Fehler" }]}
      />
    </div>
  ),
};

/**
 * The day the clocks go back, in the zone its orders are counted in (`timeZone`), whoever reads
 * it: 25 hours, each as wide as the next, so the night before the mark at six is seven wide.
 */
export const LongDay: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Bestellungen pro Stunde am 25. Oktober"
      data={ordersOnTheLongDay()}
      x="stunde"
      series={[{ key: "bestellungen", label: "Bestellungen" }]}
      integer
      timeZone="Europe/Berlin"
      markers={[{ at: "2026-10-25T03:00", label: "Uhren umgestellt" }]}
    />
  ),
};

const skippedHour = (
  <TimeSeriesChart
    className="w-[42rem] max-w-full"
    label="Bestellungen pro Stunde am 29. März"
    data={Array.from({ length: 24 }, (_, hour) => ({
      stunde: `2026-03-29T${String(hour).padStart(2, "0")}:00`,
      bestellungen: hour,
    }))}
    x="stunde"
    series={[{ key: "bestellungen", label: "Bestellungen" }]}
  />
);

/** A chart as a server's page brings it: markup first, which React then takes over. */
function FromTheServer() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.innerHTML = renderToString(skippedHour);
    let root: Root | undefined;
    const waking = setTimeout(() => {
      root = hydrateRoot(element, skippedHour);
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
 * As a test: hours written without a zone hold 02:00 on the day Berlin's clocks skip it, which the
 * page reads as 03:00 until it knows the reader's zone. Every hour has one row before and after.
 * (A browser in a zone that skips the same hour has nothing to change here.)
 */
export const SkippedHour: Story = {
  name: "Skipped hour, hydrated",
  render: () => <FromTheServer />,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector("[data-awake]")).not.toBeNull());
    const hour = (iso: string) => pointLabel(toTime(iso), "hour", { withYear: true });
    // Written in the reader's zone: React has drawn the page again with it.
    await waitFor(() =>
      expect(canvasElement.querySelector("tbody th")).toHaveTextContent(hour("2026-03-29T00:00")),
    );
    const rows = [...canvasElement.querySelectorAll("tbody tr")];
    await expect(rows.map((row) => row.querySelector("td")?.textContent)).toEqual(
      Array.from({ length: 24 }, (_, hour) => String(hour)),
    );
    await expect(rows[2]!.querySelector("th")).toHaveTextContent(hour("2026-03-29T02:00"));
  },
};

/** Nothing measured yet: one sentence where the lines would be, the chart keeps its size. */
export const Empty: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={[]}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
    />
  ),
};

const ranges = { "7": 7, "30": 30, "90": 90 } as const;
type Range = keyof typeof ranges;

/** As it stands in an app: on a card under its bar, the range beside the name. */
function RevenueCard({ initial = "30" }: { initial?: Range }) {
  const [range, setRange] = useState<Range>(initial);
  return (
    <Card className="w-[46rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Umsatz pro Tag
        </Heading>
        <SegmentedControl
          aria-label="Zeitraum"
          value={range}
          onValueChange={(next) => setRange(next as Range)}
        >
          <Segment value="7" data-step="7">
            7 Tage
          </Segment>
          <Segment value="30" data-step="30">
            30 Tage
          </Segment>
          <Segment value="90" data-step="90">
            90 Tage
          </Segment>
        </SegmentedControl>
      </CardBar>
      <div className="px-5 pt-4 pb-5">
        <TimeSeriesChart
          label="Umsatz pro Tag"
          variant="area"
          data={revenueDays(ranges[range])}
          x="tag"
          series={[{ key: "umsatz", label: "Umsatz" }]}
          format={euro}
        />
      </div>
    </Card>
  );
}

/** On a card, with a choice of range: the line re-forms to the new range instead of jumping. */
export const InACard: Story = {
  name: "In a card",
  parameters: {
    visual: {
      viewport: { width: 820, height: 480 },
      motion: [{ name: "range", click: '[data-step="7"]' }],
    },
  },
  render: () => <RevenueCard />,
};

const dollar = { style: "currency", currency: "USD" } as const;
const costs = {
  november: costDays(0.95),
  oktober: costDays(38, 31, new Date(2026, 9, 31), 17),
};
type CostMonth = keyof typeof costs;

/**
 * A month almost without costs: the axis tops out at one dollar and counts in quarters, so its
 * lines carry the two decimals a quarter needs („0,25 $“, not „0,3 $“). Whole lines stay whole.
 */
export const SmallAmounts: Story = {
  name: "Small amounts",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Kosten pro Tag"
      variant="area"
      data={costs.november}
      x="tag"
      series={[{ key: "kosten", label: "Kosten" }]}
      format={dollar}
    />
  ),
};

/**
 * Another month, another scale: the decimals of the axis leave as the amounts grow and come
 * back with the quiet month, each label rolling to its new value while the column eases.
 */
export const ChangingDecimals: Story = {
  name: "Changing decimals",
  parameters: {
    visual: {
      viewport: { width: 820, height: 480 },
      motion: [
        { name: "decimals-leave", click: '[data-step="oktober"]' },
        {
          name: "decimals-return",
          click: '[data-step="oktober"]',
          then: { click: '[data-step="november"]', at: 5000 },
        },
      ],
    },
  },
  render: function Render() {
    const [month, setMonth] = useState<CostMonth>("november");
    return (
      <Card className="w-[46rem] max-w-full">
        <CardBar>
          <Heading level={2} size="label">
            Kosten pro Tag
          </Heading>
          <SegmentedControl
            aria-label="Monat"
            value={month}
            onValueChange={(next) => setMonth(next as CostMonth)}
          >
            <Segment value="oktober" data-step="oktober">
              Oktober
            </Segment>
            <Segment value="november" data-step="november">
              November
            </Segment>
          </SegmentedControl>
        </CardBar>
        <div className="px-5 pt-4 pb-5">
          <TimeSeriesChart
            label="Kosten pro Tag"
            variant="area"
            data={costs[month]}
            x="tag"
            series={[{ key: "kosten", label: "Kosten" }]}
            format={dollar}
          />
        </div>
      </Card>
    );
  },
};

/** On a phone: the axis keeps fewer marks, a finger scrubs sideways and the page still scrolls. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 520 }, motion: [] } },
  render: () => (
    <div className="flex w-full flex-col gap-8">
      <RevenueCard />
      <TimeSeriesChart
        label="Besuche nach Herkunft"
        height={180}
        data={visitDays()}
        x="tag"
        series={[
          { key: "suche", label: "Suche" },
          { key: "direkt", label: "Direkt" },
          { key: "empfehlung", label: "Empfehlung" },
        ]}
      />
    </div>
  ),
};

/** The keyboard walks the points and each one is said; Escape leaves. */
export const Keyboard: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={revenue}
      x="tag"
      series={[
        { key: "umsatz", label: "November" },
        { key: "vormonat", label: "Oktober", kind: "comparison" },
      ]}
      format={euro}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Umsatz pro Tag/ });
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');

    await step("Tab reaches the plot; the first arrow stands on the latest point", async () => {
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.tab();
      await expect(plot).toHaveFocus();
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(readout()).toHaveTextContent("Fr., 20. Nov."));
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(readout()).toHaveTextContent("Do., 19. Nov."));
    });

    await step("Each point is said with every series' value", async () => {
      const said = canvasElement.querySelector('[aria-live="polite"]');
      await expect(said).toHaveTextContent(/^Do\., 19\. Nov\.: November .+ €, Oktober .+ €$/);
    });

    await step("Home goes to the first point, Escape leaves", async () => {
      await userEvent.keyboard("{Home}");
      await waitFor(() => expect(readout()).toHaveTextContent("Do., 22. Okt."));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(canvasElement.querySelector("[data-shown]")).toBeNull());
    });
  },
};

/** A series pressed in the legend leaves; the others keep their colours and the axis rescales. */
export const HiddenSeries: Story = {
  name: "Hidden series",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Besuche nach Herkunft"
      data={visitDays()}
      x="tag"
      series={[
        { key: "suche", label: "Suche" },
        { key: "direkt", label: "Direkt" },
        { key: "newsletter", label: "Newsletter" },
      ]}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const colorOf = (key: string) =>
      canvasElement.querySelector<SVGPathElement>(`path[data-series="${key}"]`)?.style.stroke;

    await step("Hiding the first series keeps the others' colours", async () => {
      const before = colorOf("newsletter");
      await userEvent.click(canvas.getByRole("button", { name: "Suche" }));
      await expect(canvas.getByRole("button", { name: "Suche" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      await expect(canvasElement.querySelector('path[data-series="suche"]')).toBeNull();
      await expect(colorOf("newsletter")).toBe(before);
    });

    await step("The last series shown cannot be hidden", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Direkt" }));
      await userEvent.click(canvas.getByRole("button", { name: "Newsletter" }));
      await expect(canvas.getByRole("button", { name: "Newsletter" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
  },
};

/** A field's name with a space in it: the area is still washed in the series' colour. */
export const KeyWithASpace: Story = {
  name: "Key with a space",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      variant="area"
      data={revenue.map((day) => ({ tag: day.tag, "Umsatz netto": day.umsatz }))}
      x="tag"
      series={[{ key: "Umsatz netto", label: "Umsatz" }]}
      format={euro}
    />
  ),
  play: async ({ canvasElement }) => {
    const area = canvasElement.querySelector('path[data-shape="area"]');
    // A reference the browser cannot read leaves the fill at its default, black.
    await expect(getComputedStyle(area!).fill).toMatch(/^url\(/);
  },
};

const visits = visitDays();
const twoSources = [
  { key: "suche", label: "Suche" },
  { key: "direkt", label: "Direkt" },
] as const;

function SourceChoice() {
  const [choice, setChoice] = useState("beide");
  return (
    <div className="flex w-[42rem] max-w-full flex-col items-start gap-4">
      <SegmentedControl aria-label="Herkunft" value={choice} onValueChange={setChoice}>
        <Segment value="beide">Suche und Direkt</Segment>
        <Segment value="suche">Nur Suche</Segment>
      </SegmentedControl>
      <TimeSeriesChart
        className="w-full"
        label="Besuche nach Herkunft"
        data={visits}
        x="tag"
        series={choice === "beide" ? twoSources : twoSources.slice(0, 1)}
      />
    </div>
  );
}

/**
 * A series hidden in the legend that then becomes the only one: it is drawn, since a single
 * series has no legend to bring it back with.
 */
export const HiddenThenAlone: Story = {
  name: "Hidden, then alone",
  render: () => <SourceChoice />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const line = () => canvasElement.querySelector('path[data-series="suche"]');
    await userEvent.click(canvas.getByRole("button", { name: "Suche" }));
    await expect(line()).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Nur Suche" }));
    await waitFor(() => expect(line()).not.toBeNull());
  },
};

function Revealed() {
  const [view, setView] = useState("zahl");
  return (
    <div className="flex w-[42rem] max-w-full flex-col items-start gap-4">
      <SegmentedControl aria-label="Ansicht" value={view} onValueChange={setView}>
        <Segment value="zahl">Zahl</Segment>
        <Segment value="verlauf">Verlauf</Segment>
      </SegmentedControl>
      <div hidden={view !== "verlauf"} className="w-full">
        <TimeSeriesChart
          label="Umsatz pro Tag"
          data={revenue}
          x="tag"
          series={[{ key: "umsatz", label: "Umsatz" }]}
          format={euro}
        />
      </div>
    </div>
  );
}

/**
 * A chart that is not laid out at first (a closed panel): the axis column is measured when it
 * shows, not at a width of nothing it would then ease open from.
 */
export const ShownLater: Story = {
  name: "Shown later",
  render: () => <Revealed />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const grid = canvasElement.querySelector<HTMLElement>(
      '[data-slot="time-series-chart-plot"]',
    )!.parentElement!;
    await expect(grid.style.getPropertyValue("--axis-width")).toBe("");
    await userEvent.click(canvas.getByRole("button", { name: "Verlauf" }));
    await waitFor(() =>
      expect(grid.style.getPropertyValue("--axis-width")).toMatch(/^[1-9]\d*px$/),
    );
  },
};

/** Without data the plot is no stop, and its name does not ask for keys that would do nothing. */
export const EmptyKeyboard: Story = {
  name: "Empty, keyboard",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={[]}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
    />
  ),
  play: async ({ canvas }) => {
    const plot = canvas.getByRole("group", { name: "Umsatz pro Tag" });
    await expect(plot).not.toHaveAttribute("tabindex");
  },
};

/**
 * Two years of months in which only November has a figure: no line reaches it, so it is a
 * small disc of its own, uncovered with the lines, which the pointer grows into its dot.
 */
export const OnePoint: Story = {
  name: "One point",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Monat"
      data={firstRevenueMonths()}
      x="monat"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
};

/** The first day of a new account: its one value is a dot, and the keys and the pointer read it. */
export const OnePointKeyboard: Story = {
  name: "One point, keyboard",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={revenue.slice(-1)}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Umsatz pro Tag/ });
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');

    await step("The value is a dot", async () => {
      await expect(canvasElement.querySelector('[data-shape="dot"]')).not.toBeNull();
      const line = canvasElement.querySelector('path[data-shape="line"]');
      // Under it, a line of no length, which its round caps draw only as wide as the line.
      await expect(line?.getAttribute("d")).toMatch(/^M([\d.]+),([\d.]+)L\1,\2$/);
    });

    await step("The keyboard reads it and says it", async () => {
      await userEvent.tab();
      await expect(plot).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(readout()).toHaveTextContent("Fr., 20. Nov."));
      await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
        /^Fr\., 20\. Nov\.: Umsatz .+ €$/,
      );
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(canvasElement.querySelector("[data-shown]")).toBeNull());
    });

    await step("The pointer reads it anywhere in the plot", async () => {
      await userEvent.hover(plot);
      await waitFor(() => expect(readout()).toHaveTextContent("Fr., 20. Nov."));
    });
  },
};

/**
 * Days the till sent nothing are gaps in the line; a day with a figure between two of them is
 * a small disc in the series' colour, since no line reaches it.
 */
export const PointsBetweenGaps: Story = {
  name: "Points between gaps",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      tone="accent"
      data={revenueDaysWithGaps()}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
};

const outage = revenueDaysWithAnOutage();

/**
 * The pointer on a value no line reaches: its small disc grows into the pointer's dot, as the
 * line's points show under the pointer, and shrinks back when the pointer moves on. The lone
 * day stands in the middle of the plot, where the captures point (`states`, `motion`).
 */
export const LonePointReached: Story = {
  name: "Lone point, reached",
  parameters: {
    visual: { motion: [{ name: "grow", hover: '[data-slot="time-series-chart-plot"]' }] },
  },
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={outage}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
};

/**
 * As a test: from a day without a value the dot goes on with the crosshair to the next one, and
 * does not stand there before it.
 */
export const PointerAcrossAGap: Story = {
  name: "Pointer across a gap",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={outage}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
  play: async ({ canvasElement }) => {
    const plot = canvasElement.querySelector('[data-slot="time-series-chart-plot"]')!;
    const box = plot.getBoundingClientRect();
    const pointAt = (day: number) =>
      plot.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerType: "mouse",
          clientX: box.left + (day / (outage.length - 1)) * box.width,
          clientY: box.top + 20,
        }),
      );
    const middle = (selector: string) => {
      const mark = plot.querySelector(selector)!.getBoundingClientRect();
      return mark.left + mark.width / 2;
    };
    const dot = '[data-slot="time-series-chart-dot"]';
    const apart = () => Math.abs(middle(dot) - middle("[data-shown] .w-px"));

    pointAt(14);
    await waitFor(() => expect(plot.querySelector(dot)).toHaveStyle({ opacity: "0" }));
    await expect(apart()).toBeLessThan(1);
    // The sheet keeps its least width where it has nothing but the date to say.
    const sheet = plot.querySelector<HTMLElement>('[data-slot="chart-readout"]')!;
    await waitFor(() => expect(sheet.offsetWidth).toBeGreaterThanOrEqual(144));
    pointAt(28);
    for (let frame = 0; frame < 12; frame++) {
      await new Promise(requestAnimationFrame);
      await expect(apart()).toBeLessThan(2);
    }
    await waitFor(() => expect(plot.querySelector(dot)).toHaveStyle({ opacity: "1" }));
  },
};

/** The keys reach a value no line reaches as they reach the others: its disc grows, and shrinks. */
export const LonePointKeyboard: Story = {
  name: "Lone point, keyboard",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={outage}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Umsatz pro Tag/ });
    const dot = () => canvasElement.querySelector('[data-shape="dot"]');

    await step("At rest the lone day is a small disc", async () => {
      await expect(canvasElement.querySelectorAll('[data-shape="dot"]')).toHaveLength(1);
      await expect(dot()).not.toHaveAttribute("data-active");
    });

    await step("The keys walk onto it, and it grows into the pointer's dot", async () => {
      await userEvent.tab();
      await expect(plot).toHaveFocus();
      await userEvent.keyboard("{Home}");
      for (let day = 0; day < 15; day++) await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(dot()).toHaveAttribute("data-active"));
      await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
        /^So\., 15\. Nov\.: Umsatz .+ €$/,
      );
    });

    await step("A step on, and after Escape, it is a small disc again", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(dot()).not.toHaveAttribute("data-active"));
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(dot()).toHaveAttribute("data-active"));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(dot()).not.toHaveAttribute("data-active"));
    });
  },
};

const stars = { maximumFractionDigits: 1 } as const;
const ratings = ratingWeeks();

/**
 * The value axis at the caller's step beside the chart's own: a rating in stars marked in
 * halves (`step={0.5}`: 3,5, 4, 4,5 and 5), where the chart picks fifths (3,8 to 4,8).
 */
export const CallersStep: Story = {
  name: "Caller's step",
  parameters: { visual: { viewport: { width: 960, height: 420 } } },
  render: () => (
    <div className="grid w-[56rem] max-w-full grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2">
      {([undefined, 0.5] as const).map((step) => (
        <div key={step ?? "auto"} className="flex min-w-0 flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {step === undefined ? "Von selbst gewählt" : "In halben Sternen, step={0.5}"}
          </p>
          <TimeSeriesChart
            label={
              step === undefined ? "Bewertung pro Woche" : "Bewertung pro Woche in halben Sternen"
            }
            data={ratings}
            x="woche"
            series={[{ key: "bewertung", label: "Bewertung" }]}
            format={stars}
            zero={false}
            step={step}
          />
        </div>
      ))}
    </div>
  ),
};

const ranks = rankDays();
const place = { maximumFractionDigits: 0 } as const;

/** A place in a ranking (`reversed`): 1 stands on top, so the line rises as the bakery climbs. */
export const Ranks: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Platz unter den Bäckereien der Stadt"
      data={ranks}
      x="tag"
      series={[{ key: "platz", label: "Platz" }]}
      format={place}
      reversed
    />
  ),
};

/**
 * What stands on the turned axis with the line: the month before, the place to reach, and the last
 * days still being counted.
 */
export const RanksCompared: Story = {
  name: "Ranks, compared",
  parameters: { visual: { viewport: { width: 760, height: 460 } } },
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Platz unter den Bäckereien der Stadt, mit dem Vormonat"
      data={ranks}
      x="tag"
      series={[
        { key: "platz", label: "November" },
        { key: "vormonat", label: "Oktober", kind: "comparison", incomplete: false },
      ]}
      target={{ value: 10, label: "Ziel: Platz 10" }}
      markers={[{ at: "2026-11-20", label: "Neue Öffnungszeiten eingetragen" }]}
      incomplete={{ last: 3 }}
      format={place}
      reversed
    />
  ),
};

const takings = ranks.map(({ tag }, index) => ({ tag, wert: revenue[index]!.umsatz }));
const places = ranks.map(({ tag, platz }) => ({ tag, wert: platz }));

/** One chart that shows an amount or a rank, as under `StatTabs`: its axis turns over with it. */
function TurnedOver() {
  const [rank, setRank] = useState(false);
  return (
    <div className="flex w-[42rem] max-w-full flex-col items-start gap-4">
      <Button onClick={() => setRank(!rank)}>{rank ? "Umsatz zeigen" : "Platz zeigen"}</Button>
      <TimeSeriesChart
        className="w-full"
        label="Die Bäckerei im November"
        variant="area"
        data={rank ? places : takings}
        x="tag"
        series={[{ key: "wert", label: rank ? "Platz" : "Umsatz" }]}
        format={rank ? place : euro}
        reversed={rank}
      />
    </div>
  );
}

/** The axis turned over and back, and a point read: the dot on its line, the place as it is. */
export const RanksRead: Story = {
  name: "Ranks, read",
  render: () => <TurnedOver />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvasElement.querySelector('[data-slot="time-series-chart-plot"]')!;
    /** The axis' numbers that stand, from the top down. */
    const axis = () =>
      [...plot.parentElement!.querySelectorAll('[data-slot="rolling-number"]')]
        .filter((number) => !plot.contains(number))
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        .map((number) => number.querySelector(".sr-only")!.textContent);

    await step("It turns over with the measure", async () => {
      await expect(axis().at(-1)).toMatch(/^0/);
      await userEvent.click(canvas.getByRole("button", { name: "Platz zeigen" }));
      await waitFor(() => expect(axis()).toEqual(["1", "10", "20", "30"]));
      await expect(canvasElement.querySelector('[data-shape="area"]')).toBeNull();
    });
    await step("The keys say the place, and the dot stands at its height", async () => {
      (plot as HTMLElement).focus();
      await userEvent.keyboard("{ArrowLeft}");
      const { platz } = ranks.at(-1)!;
      await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
        `Mo., 30. Nov.: Platz ${platz}`,
      );
      const box = plot.getBoundingClientRect();
      const at = box.top + ((platz! - 1) / 29) * box.height;
      await waitFor(() => {
        const dot = plot
          .querySelector('[data-slot="time-series-chart-dot"]')!
          .getBoundingClientRect();
        void expect(Math.abs(dot.top + dot.height / 2 - at)).toBeLessThan(1);
      });
    });
    await step("And back, the wash on its foot from its first frame", async () => {
      canvas.getByRole<HTMLButtonElement>("button", { name: "Umsatz zeigen" }).click();
      const foot = plot.getBoundingClientRect().bottom;
      for (let count = 0; count < 6; count++) {
        await new Promise(requestAnimationFrame);
        const wash = canvasElement.querySelector('[data-shape="area"]')?.getBoundingClientRect();
        if (wash) await expect(Math.abs(wash.bottom - foot)).toBeLessThan(2);
      }
      await waitFor(() => expect(axis().at(-1)).toMatch(/^0/));
      await expect(canvasElement.querySelector('[data-shape="area"]')).not.toBeNull();
    });
  },
};

const release = { at: "2026-11-09", ...of("launch"), label: "Neue Website online" };

/** The links clicked inside `element`, each kept from leaving the test's page. */
function linksFollowed(element: Element): string[] {
  const followed: string[] = [];
  element.addEventListener("click", (event) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link) return;
    event.preventDefault();
    followed.push(link.getAttribute("href") ?? "");
  });
  return followed;
}

const clickRate = clickRateDays();
const rate = { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
/** The day the newsletter's new subject line went out: a day nobody opened it yet. */
const subjectLine = { at: clickRate[12]!.tag, label: "Neue Betreffzeile", tone: 1 } as const;

function ClickRate({ bridge }: { bridge?: "line" | "faint" }) {
  return (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Klickrate pro Tag"
      tone="accent"
      data={clickRate}
      x="tag"
      series={[{ key: "klickrate", label: "Klickrate", quiet: "ruhig" }]}
      format={rate}
      bridge={bridge}
      markers={[subjectLine]}
      words={{ quiet: "Nichts zu messen" }}
    />
  );
}

/**
 * A rate has days it cannot be measured on: nobody opened the newsletter, so there is no share
 * of readers who clicked. Such a day is known (`quiet`), unlike a day the source never held: it
 * keeps its place, a marker stands on it, and the line runs on over it. The two days not held
 * (the 18th and 19th) break the line as before.
 */
export const QuietDays: Story = {
  name: "Quiet days",
  render: () => <ClickRate />,
};

/** `bridge="faint"`: where the line only bridges, it is drawn at less than half its strength. */
export const QuietDaysFaint: Story = {
  name: "Quiet days, faint bridge",
  render: () => <ClickRate bridge="faint" />,
};

/**
 * The pointer on a quiet day: the crosshair stands on it without a dot, and the readout says
 * the caller's words in the place of a value, with what is marked there.
 */
export const QuietDayReached: Story = {
  name: "Quiet day, reached",
  parameters: {
    visual: {
      viewport: { width: 760, height: 460 },
      motion: [{ name: "read", hover: '[data-slot="time-series-chart-plot"]' }],
    },
  },
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Klickrate pro Tag"
      tone="accent"
      // 27 days: the quiet 14th stands in the middle, where the capture's pointer is put.
      data={clickRate.slice(0, 27)}
      x="tag"
      series={[{ key: "klickrate", label: "Klickrate", quiet: "ruhig" }]}
      format={rate}
      markers={[{ at: clickRate[13]!.tag, label: "Neue Betreffzeile", tone: 1 }]}
      words={{ quiet: "Nichts zu messen" }}
    />
  ),
};

/** As a test: the keys walk onto a quiet day and say it, and the table holds its words. */
export const QuietDayKeyboard: Story = {
  name: "Quiet day, keyboard",
  render: () => <ClickRate />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Klickrate pro Tag/ });
    const said = () => canvasElement.querySelector('[aria-live="polite"]');

    await step("The line bridges the quiet days and breaks at the two not held", async () => {
      const line = canvasElement.querySelector('path[data-shape="line"]')!;
      await expect(line.getAttribute("d")!.split("M")).toHaveLength(3);
      await expect(canvasElement.querySelectorAll('[data-shape="dot"]')).toHaveLength(0);
    });

    await step("A quiet day is a stop of its own, said with the caller's words", async () => {
      await userEvent.tab();
      await expect(plot).toHaveFocus();
      await userEvent.keyboard("{Home}");
      for (let day = 0; day < 12; day++) await userEvent.keyboard("{ArrowRight}");
      await expect(said()).toHaveTextContent(
        /^Fr\., 13\. Nov\.: Klickrate: Nichts zu messen\. Ereignisse: Neue Betreffzeile$/,
      );
      await expect(
        canvasElement.querySelector('[data-slot="chart-readout"] [data-quiet]'),
      ).toHaveTextContent("Nichts zu messen");
    });

    await step("A day not held says no value at all", async () => {
      for (let day = 12; day < 17; day++) await userEvent.keyboard("{ArrowRight}");
      await expect(said()).toHaveTextContent(/^Mi\., 18\. Nov\.:$/);
    });

    await step("The table tells the two apart", async () => {
      const cells = [...canvasElement.querySelectorAll("tbody td:nth-of-type(1)")].map(
        (cell) => cell.textContent,
      );
      await expect(cells[12]).toBe("Nichts zu messen");
      await expect(cells[17]).toBe("–");
    });
  },
};

/**
 * A moment marked on the chart: a hairline across the plot and a small flag above it. The
 * readout, the table and the keys name it with the day's values.
 */
export const Marker: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      variant="area"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      markers={[release]}
    />
  ),
};

/** Markers on one day share a flag with their count; the readout lists each of them. */
export const GroupedMarkers: Story = {
  name: "Grouped markers",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      variant="area"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      markers={[
        release,
        { at: "2026-11-09T18:30", ...of("content"), label: "Newsletter an 1.200 Leser verschickt" },
        { at: "2026-11-16", ...of("press"), label: "Bericht in der Lokalzeitung", tone: 2 },
        { at: "2026-11-16T14:00", ...of("press"), label: "Interview im Radio", tone: 2 },
        { at: "2026-11-16T20:00", ...of("content"), label: "Beitrag auf Instagram", tone: 2 },
      ]}
    />
  ),
};

/** A span: a quiet band over the days a campaign ran, its flag where it began. */
export const Span: Story = {
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      variant="area"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      markers={[
        {
          at: "2026-11-02",
          until: "2026-11-08",
          ...of("campaign"),
          label: "Herbstaktion: 15 % auf alle Kurse",
        },
        { at: "2026-11-16", ...of("price"), label: "Preise angepasst" },
      ]}
    />
  ),
};

/**
 * A span that is only set off, without a flag (`flag: false`): the month the figures above the
 * chart are about. Its first day is no event, so nothing stands over it among what happened.
 */
export const SpanWithoutAFlag: Story = {
  name: "Span without a flag",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      markers={[
        { at: "2026-11-09", until: "2026-11-20", label: "Zeitraum des Berichts", flag: false },
        {
          at: "2026-10-27",
          until: "2026-10-31",
          ...of("campaign"),
          label: "Herbstaktion: 15 % auf alle Kurse",
        },
        { at: "2026-11-16", ...of("price"), label: "Preise angepasst" },
      ]}
    />
  ),
};

/**
 * Spans without flags at their edges: one that began before the data and one that goes on after
 * it, one of a single day, two that overlap, and one that meets the weeks before it, which are
 * `quiet` so that the two stay apart. The toned one has its flag.
 */
export const SpansWithoutFlags: Story = {
  name: "Spans without flags, at their edges",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      markers={[
        { at: "2026-10-01", until: "2026-10-24", label: "Herbstferien", flag: false },
        { at: "2026-10-27", until: "2026-10-27", label: "Inventur", flag: false },
        { at: "2026-10-30", until: "2026-11-03", label: "Messewoche", flag: false },
        {
          at: "2026-11-02",
          until: "2026-11-05",
          ...of("campaign"),
          label: "Herbstaktion",
          tone: 1,
        },
        {
          at: "2026-11-08",
          until: "2026-11-13",
          label: "Zeitraum davor",
          quiet: true,
          flag: false,
        },
        { at: "2026-11-14", until: "2026-12-24", label: "Zeitraum des Berichts", flag: false },
        { at: "2026-11-18", ...of("price"), label: "Preise angepasst" },
      ]}
    />
  ),
};

/** A span without a flag is read as any other; a chart with nothing else keeps no strip for flags. */
export const SpanWithoutAFlagRead: Story = {
  name: "Span without a flag, read",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      markers={[
        {
          at: "2026-11-09",
          until: "2026-11-18",
          label: "Zeitraum des Berichts",
          href: "#bericht",
          flag: false,
        },
      ]}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Umsatz pro Tag/ });
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    const said = () => canvasElement.querySelector('[aria-live="polite"]');

    await step(
      "It is a ground without a flag, and the plot begins at the chart's top",
      async () => {
        await expect(
          canvasElement.querySelectorAll('[data-slot="time-series-chart-span"]'),
        ).toHaveLength(1);
        await expect(
          canvasElement.querySelector('[data-slot="time-series-chart-flag"]'),
        ).toBeNull();
        const chart = canvasElement.querySelector('[data-slot="time-series-chart"]')!;
        await expect(plot.getBoundingClientRect().top).toBe(chart.getBoundingClientRect().top);
      },
    );

    await step("The pointer reads its name on a day in the middle of it", async () => {
      // The 14th of November, the 24th of 30 days.
      await userEvent.pointer({
        target: plot,
        coords: {
          clientX: plot.getBoundingClientRect().left + (23 / 29) * plot.offsetWidth,
          clientY: plot.getBoundingClientRect().top + 40,
        },
      });
      await waitFor(() => expect(readout()).toHaveTextContent("Sa., 14. Nov."));
      await expect(
        canvasElement.querySelector('[data-slot="chart-readout-notes"]'),
      ).toHaveTextContent("Zeitraum des Berichts");
    });

    await step(
      "The keys say it, and Enter follows its link, as it has no flag to click",
      async () => {
        const followed = linksFollowed(canvasElement.querySelector("table")!);
        await userEvent.tab();
        await userEvent.keyboard("{End}{ArrowLeft}{Enter}");
        await expect(said()).toHaveTextContent(/^Do\., 19\. Nov\.: Umsatz .+ €$/);
        await expect(followed).toEqual([]);
        await userEvent.keyboard("{ArrowLeft}{Enter}");
        // By itself: it is a stretch that is set off, and nothing that happened.
        await expect(said()).toHaveTextContent(/Umsatz .+ €\. Zeitraum des Berichts$/);
        await waitFor(() => expect(followed).toEqual(["#bericht"]));
      },
    );

    await step("The table names it on each of its days", async () => {
      const cells = [...canvasElement.querySelectorAll("tbody tr")].map(
        (row) => row.lastElementChild!.textContent,
      );
      await expect(cells.filter((cell) => cell === "Zeitraum des Berichts")).toHaveLength(10);
    });
  },
};

/**
 * A quiet marker beside a plain one: kept for the record, it explains nothing yet. Its flag is
 * hollow and its hairline fainter.
 */
export const QuietMarker: Story = {
  name: "Quiet marker",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      variant="area"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      markers={[
        release,
        {
          at: "2026-11-13",
          ...of("unexplained"),
          label: "Sprung, bisher ohne Erklärung",
          quiet: true,
        },
        {
          at: "2026-10-27",
          until: "2026-10-29",
          ...of("outage"),
          label: "Kasse ausgefallen",
          quiet: true,
        },
      ]}
    />
  ),
};

const quarter = revenueDays(90);

/**
 * Three months of days with what happened in them: flags stand close but each keeps its point,
 * groups count, and a campaign lies under the lines. Two series, so the markers name their
 * tones from the series colours.
 */
export const ManyMarkers: Story = {
  name: "Many markers",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag, mit dem Vormonat"
      data={quarter}
      x="tag"
      series={[
        { key: "umsatz", label: "Umsatz" },
        { key: "vormonat", label: "Vormonat", kind: "comparison" },
      ]}
      format={euro}
      markers={[
        { at: "2026-08-24", ...of("change"), label: "Sommerpause vorbei" },
        { at: "2026-08-31", ...of("content"), label: "Neue Kurse online", tone: 1 },
        { at: "2026-09-01", ...of("content"), label: "Newsletter verschickt" },
        { at: "2026-09-07", until: "2026-09-20", ...of("campaign"), label: "Herbstaktion" },
        { at: "2026-09-14", ...of("press"), label: "Bericht in der Lokalzeitung", tone: 2 },
        { at: "2026-09-15", ...of("press"), label: "Interview im Radio", tone: 2 },
        { at: "2026-09-28", ...of("price"), label: "Preise angepasst" },
        { at: "2026-10-05", ...of("launch"), label: "Neue Website online", tone: 1 },
        { at: "2026-10-05", ...of("content"), label: "Newsletter verschickt" },
        { at: "2026-10-05", ...of("content"), label: "Beitrag auf Instagram" },
        {
          at: "2026-10-12",
          ...of("unexplained"),
          label: "Sprung, bisher ohne Erklärung",
          quiet: true,
        },
        { at: "2026-10-26", ...of("outage"), label: "Kasse ausgefallen", quiet: true },
        { at: "2026-11-02", ...of("launch"), label: "Winterkurse buchbar", tone: 1 },
        { at: "2026-11-09", ...of("content"), label: "Newsletter verschickt" },
        { at: "2026-11-19", ...of("change"), label: "Messe in Leipzig" },
        { at: "2026-12-01", ...of("campaign"), label: "Adventsmarkt" },
      ]}
    />
  ),
};

/** The pointer on a day with markers: the readout lists them under the values. */
export const ReadoutOverAMarker: Story = {
  name: "Readout over a marker",
  parameters: {
    visual: { motion: [{ name: "read", hover: '[data-slot="time-series-chart-plot"]' }] },
  },
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={revenue}
      x="tag"
      series={[
        { key: "umsatz", label: "November" },
        { key: "vormonat", label: "Oktober", kind: "comparison" },
      ]}
      format={euro}
      markers={[
        {
          at: "2026-11-02",
          until: "2026-11-08",
          ...of("campaign"),
          label: "Herbstaktion: 15 % auf alle Kurse",
        },
        { at: "2026-11-05", ...of("press"), label: "Bericht in der Lokalzeitung", tone: 2 },
        {
          at: "2026-11-05",
          ...of("unexplained"),
          label: "Sprung, bisher ohne Erklärung",
          quiet: true,
        },
      ]}
    />
  ),
};

/**
 * The keys reach a marked day as any other: its readout and what is said name the markers, the
 * hidden table has a column for them, and Enter follows the day's link.
 */
export const MarkerKeyboard: Story = {
  name: "Marker, keyboard",
  render: () => (
    <TimeSeriesChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Tag"
      data={revenue}
      x="tag"
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
      markers={[
        { at: "2026-11-19", ...of("launch"), label: "Neue Website online", href: "#neue-website" },
        { at: "2026-11-18", ...of("price"), label: "Preise angepasst" },
        { at: "2026-11-18", ...of("content"), label: "Newsletter verschickt" },
        { at: "2026-12-01", ...of("change"), label: "Messe in Leipzig" },
      ]}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Umsatz pro Tag/ });
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    const said = () => canvasElement.querySelector('[aria-live="polite"]');

    await step("Only the markers in range are drawn, two days on one mark", async () => {
      const marks = shownOf(canvasElement, "time-series-chart-flag");
      // The 18th and the 19th stand too close for a mark each: three symbols on one.
      await expect(marks.map((mark) => mark.dataset.mark)).toEqual(["27 28"]);
      await expect(marks[0]!.querySelectorAll("svg")).toHaveLength(3);
    });

    await step("The table has a column for them", async () => {
      const table = canvasElement.querySelector("table")!;
      await expect(table.querySelector("thead")).toHaveTextContent("Ereignisse");
      const cells = [...table.querySelectorAll("tbody tr")].map((row) => row.lastElementChild);
      await expect(cells.at(-3)).toHaveTextContent(
        "Preis: Preise angepasst, Inhalt: Newsletter verschickt",
      );
      await expect(cells.at(-2)?.querySelector("a")).toHaveAttribute("href", "#neue-website");
      await expect(cells.at(-1)).toHaveTextContent(/^$/);
    });

    await step("A day without markers says only its values", async () => {
      await userEvent.tab();
      await expect(plot).toHaveFocus();
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(readout()).toHaveTextContent("Fr., 20. Nov."));
      await expect(said()).toHaveTextContent(/^Fr\., 20\. Nov\.: Umsatz .+ €$/);
    });

    await step("A marked day names its markers in the readout and aloud", async () => {
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      await waitFor(() => expect(readout()).toHaveTextContent("Mi., 18. Nov."));
      const notes = canvasElement.querySelector('[data-slot="chart-readout-notes"]');
      await expect(notes).toHaveTextContent("Preise angepasst");
      await expect(notes).toHaveTextContent("Newsletter verschickt");
      await expect(said()).toHaveTextContent(
        /^Mi\., 18\. Nov\.: Umsatz .+ €\. Ereignisse: Preis: Preise angepasst, Inhalt: Newsletter verschickt$/,
      );
    });

    await step("Enter follows the link of the day's only linked marker", async () => {
      const followed = linksFollowed(canvasElement.querySelector("table")!);
      // A day with several and no link opens them all instead.
      await userEvent.keyboard("{Enter}");
      await expect(entriesOf(await opened())).toHaveLength(2);
      await expect(followed).toEqual([]);
      await userEvent.keyboard("{Escape}");
      await closed();
      await waitFor(() => expect(plot).toHaveFocus());
      await userEvent.keyboard("{ArrowRight}{Enter}");
      await waitFor(() => expect(followed).toEqual(["#neue-website"]));
    });
  },
};

// The 18th is missing: its marker belongs to the nearest point, the 19th.
const withoutThe18th = revenue.filter((day) => day.tag !== "2026-11-18");
const clickMarkers = [
  { at: "2026-11-18T15:00", ...of("price"), label: "Preise angepasst" },
  { at: "2026-11-09", ...of("launch"), label: "Neue Website online", href: "#neue-website" },
];

const openings: TimeSeriesChartMarker[] = [
  { at: "2026-10-29", ...of("launch"), label: "Zweiter Kursraum geöffnet", href: "#kursraum" },
  { at: "2026-11-09", ...of("launch"), label: "Neue Website online", href: "#neue-website" },
  { at: "2026-11-16", ...of("price"), label: "Preise angepasst", href: "#preise" },
];
/** What the pane says of each, found by the caller's own marker. */
const openingNotes = new Map([
  [openings[0], "Im Hinterhaus, mit acht Plätzen. Die Abendkurse laufen seitdem doppelt."],
  [openings[1], "Kurse lassen sich online buchen. Vorher ging das nur am Telefon."],
  [
    openings[2],
    "Der Grundkurs kostet 89 € statt 79 €. Laufende Buchungen bleiben beim alten Preis.",
  ],
]);

/** Milestones on a chart: a flag opens its own in the pane beside it, a second press closes it. */
function Milestones({ initial }: { initial?: TimeSeriesChartMarker }) {
  const [open, setOpen] = useState(initial);
  return (
    <DetailPaneLayout open={open !== undefined} onOpenChange={() => setOpen(undefined)}>
      <Card>
        <CardBar>
          <Heading level={2} size="label">
            Umsatz pro Tag
          </Heading>
        </CardBar>
        <div className="px-5 py-4">
          <TimeSeriesChart
            label="Umsatz pro Tag"
            data={revenue}
            x="tag"
            series={[{ key: "umsatz", label: "Umsatz" }]}
            format={euro}
            markers={openings}
            onMarkerClick={(marker, event) => {
              event.preventDefault();
              setOpen((old) => (old === marker ? undefined : marker));
            }}
          />
        </div>
      </Card>
      <DetailPane aria-label="Meilenstein">
        <Card>
          <CardContent className="flex flex-col gap-2">
            <Heading level={2} size="sub">
              {open?.label}
            </Heading>
            <Text size="sm">{openingNotes.get(open)}</Text>
          </CardContent>
        </Card>
      </DetailPane>
    </DetailPaneLayout>
  );
}

/**
 * Linked markers that open beside the chart (`onMarkerClick`) instead of loading their page: the
 * flag is still a link, for a new tab and a copied address.
 */
export const MarkerClick: Story = {
  name: "Marker click",
  parameters: { visual: { viewport: { width: 1100, height: 420 } } },
  render: () => <Milestones initial={openings[1]} />,
};

/** A plain click and Enter are the caller's; a click with a modifier stays the browser's. */
export const MarkerClickHandled: Story = {
  name: "Marker click, handled",
  render: () => <Milestones />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Umsatz pro Tag/ });
    const flags = shownOf(canvasElement, "time-series-chart-flag") as HTMLAnchorElement[];
    const pane = () => canvas.queryByRole("complementary", { name: "Meilenstein" });
    // What is left to the browser when the chart is through with a click on a link; stopped here,
    // so the test's page stays and no tab opens.
    const left: string[] = [];
    canvasElement.addEventListener("click", (event) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || event.defaultPrevented) return;
      event.preventDefault();
      left.push(link.getAttribute("href") ?? "");
    });

    await step("Every flag is a real link", async () => {
      await expect([...flags].map((flag) => flag.getAttribute("href"))).toEqual([
        "#kursraum",
        "#neue-website",
        "#preise",
      ]);
    });

    await step("A click opens the marker's own in the pane, and no page", async () => {
      await userEvent.click(flags[1]!);
      await waitFor(() => expect(pane()).toHaveTextContent("Neue Website online"));
      await expect(pane()).toHaveTextContent("Kurse lassen sich online buchen.");
      await expect(left).toEqual([]);
    });

    await step("Enter on a point with one linked marker does the same", async () => {
      plot.focus();
      await userEvent.keyboard("{End}{ArrowLeft>4/}");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(pane()).toHaveTextContent("Preise angepasst"));
      await expect(left).toEqual([]);
    });

    await step("A click with a modifier is the browser's, and the pane stays", async () => {
      for (const key of ["Control", "Meta", "Shift", "Alt"]) {
        left.length = 0;
        await userEvent.keyboard(`{${key}>}`);
        await userEvent.click(flags[0]!);
        await userEvent.keyboard(`{/${key}}`);
        await expect(left).toEqual(["#kursraum"]);
      }
      await expect(pane()).toHaveTextContent("Preise angepasst");
    });

    await step("So is Enter with a modifier", async () => {
      plot.focus();
      // The 29th of October, the first room's marker.
      await userEvent.keyboard("{Home}{ArrowRight>7/}");
      for (const key of ["Control", "Meta", "Shift", "Alt"]) {
        left.length = 0;
        await userEvent.keyboard(`{${key}>}{Enter}{/${key}}`);
        await expect(left).toEqual(["#kursraum"]);
      }
      await expect(pane()).toHaveTextContent("Preise angepasst");
    });

    await step("So is the middle button", async () => {
      left.length = 0;
      const told = new MouseEvent("click", { bubbles: true, cancelable: true, button: 1 });
      flags[0]!.dispatchEvent(told);
      await expect(left).toEqual(["#kursraum"]);
      await expect(pane()).toHaveTextContent("Preise angepasst");
    });
  },
};

/** A point as the story writes it: its day and its markers. */
const written = (point: TimeSeriesChartActive<RevenueDay> | null) =>
  point
    ? [
        pointLabel(toTime(point.row.tag), "day"),
        ...point.markers.map((marker) => marker.label),
      ].join(", ")
    : "keiner";

function PointChoice() {
  const [chosen, setChosen] = useState<TimeSeriesChartActive<RevenueDay> | null>(null);
  const [active, setActive] = useState<TimeSeriesChartActive<RevenueDay> | null>(null);
  return (
    <div className="flex w-[42rem] max-w-full flex-col gap-4">
      <TimeSeriesChart
        label="Umsatz pro Tag"
        data={withoutThe18th}
        x="tag"
        series={[{ key: "umsatz", label: "Umsatz" }]}
        format={euro}
        markers={clickMarkers}
        onActiveChange={setActive}
        onPointClick={setChosen}
      />
      <Text size="sm" data-testid="active">
        Unter dem Zeiger: {written(active)}
      </Text>
      <Text size="sm" data-testid="chosen">
        Gewählt: {written(chosen)}
      </Text>
    </div>
  );
}

/**
 * A click or a tap on the plot chooses the point under it (`onPointClick`), with its markers; a
 * tap still names it after the finger lifted. Enter chooses the point the keys are on, unless it
 * follows the point's only link.
 */
export const PointClick: Story = {
  name: "Point click",
  render: () => <PointChoice />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Umsatz pro Tag/ });
    const chosen = canvas.getByTestId("chosen");
    const active = canvas.getByTestId("active");
    const range: [number, number] = [
      toTime(withoutThe18th[0]!.tag),
      toTime(withoutThe18th.at(-1)!.tag),
    ];
    /** Where a day stands across the plot, in the window's pixels. */
    const at = (tag: string) => {
      const box = plot.getBoundingClientRect();
      const across = share(toTime(tag), range) * box.width;
      return {
        clientX: box.left + Math.min(box.width - 1, Math.max(1, across)),
        clientY: box.top + box.height / 2,
      };
    };
    const clickAt = (tag: string) =>
      userEvent.pointer([
        { target: plot, coords: at(tag) },
        { keys: "[MouseLeft]", target: plot, coords: at(tag) },
      ]);

    await step("The pointer's point carries its markers, one of a missing day too", async () => {
      await userEvent.pointer({ target: plot, coords: at("2026-11-19") });
      await waitFor(() =>
        expect(active).toHaveTextContent("Unter dem Zeiger: Do., 19. Nov., Preise angepasst"),
      );
    });

    await step("A click names the point under the pointer", async () => {
      await clickAt("2026-11-20");
      await waitFor(() => expect(chosen).toHaveTextContent("Gewählt: Fr., 20. Nov."));
      await clickAt("2026-11-19");
      await waitFor(() =>
        expect(chosen).toHaveTextContent("Gewählt: Do., 19. Nov., Preise angepasst"),
      );
      await userEvent.unhover(plot);
    });

    await step("A tap names its point after the finger lifted and the point went", async () => {
      const options = { bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true };
      plot.dispatchEvent(new PointerEvent("pointerdown", { ...options, ...at("2026-11-10") }));
      await waitFor(() => expect(active).toHaveTextContent("Unter dem Zeiger: Di., 10. Nov."));
      plot.dispatchEvent(new PointerEvent("pointerup", { ...options, ...at("2026-11-10") }));
      await waitFor(() => expect(active).toHaveTextContent("Unter dem Zeiger: keiner"));
      // The browser's click of a tap comes after the finger lifted.
      plot.dispatchEvent(new MouseEvent("click", { bubbles: true, ...at("2026-11-10") }));
      await waitFor(() => expect(chosen).toHaveTextContent("Gewählt: Di., 10. Nov."));
    });

    const followed = linksFollowed(canvasElement);

    await step("Enter chooses the point the keys are on, unless it follows its link", async () => {
      plot.focus();
      await userEvent.keyboard("{Home}{Enter}");
      await waitFor(() => expect(chosen).toHaveTextContent("Gewählt: Do., 22. Okt."));
      // The 9th has a link: Enter follows it, and the point chosen stays.
      await userEvent.keyboard("{ArrowRight>18/}");
      await waitFor(() =>
        expect(active).toHaveTextContent("Unter dem Zeiger: Mo., 9. Nov., Neue Website online"),
      );
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(followed).toEqual(["#neue-website"]));
      await expect(chosen).toHaveTextContent("Gewählt: Do., 22. Okt.");
    });

    await step("A click on a flag's link is the link's, not the point's", async () => {
      const flag = shownOf(canvasElement, "time-series-chart-flag").find(
        (mark) => mark.tagName === "A",
      )!;
      await userEvent.click(flag);
      await waitFor(() => expect(followed).toEqual(["#neue-website", "#neue-website"]));
      await expect(chosen).toHaveTextContent("Gewählt: Do., 22. Okt.");
    });
  },
};

const mailMarkers = [
  { at: "2026-12-09", label: "Newsletter zum Advent" },
  { at: "2026-12-14", until: "2026-12-16", label: "Versandkostenfrei", tone: 2 },
] as const;

const MailLine = (props: Partial<TimeSeriesChartProps<MailDay>>) => (
  <TimeSeriesChart
    label="Gesendete Nachrichten pro Tag"
    data={mailDays}
    x="tag"
    series={[{ key: "gesendet", label: "Gesendet" }]}
    details={mailDetails}
    markers={mailMarkers}
    {...props}
  />
);

/** Lines of the caller's own under a day's value (`details`), then the day's markers. */
export const Details: Story = {
  parameters: {
    visual: {
      viewport: { width: 900, height: 460 },
      motion: [{ name: "read", hover: '[data-slot="time-series-chart-plot"]' }],
    },
  },
  render: () => <MailLine className="w-[52rem] max-w-full" />,
};

/** The keys say a day's values, its lines and its markers, in the order the readout has them. */
export const DetailsKeyboard: Story = {
  name: "Details, keyboard",
  render: () => <MailLine className="w-[52rem] max-w-full" />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const said = () => canvasElement.querySelector('[aria-live="polite"]');
    canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ }).focus();
    await userEvent.keyboard("{End}");
    await waitFor(() =>
      expect(said()).toHaveTextContent(
        /^Mi\., 16\. Dez\.: Gesendet 1\.128\. newsletter@muehlbach\.example 648, .*Vom Tageslimit aufgehalten 204\. Ereignisse: Versandkostenfrei$/,
      ),
    );
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
    await waitFor(() => expect(said()).toHaveTextContent(/^So\., 13\. Dez\.: Gesendet 0$/));
    const heads = canvas.getAllByRole("columnheader").map((head) => head.textContent);
    await expect(heads).toEqual(["Zeitpunkt", "Gesendet", "Weitere Angaben", "Ereignisse"]);
    const row = canvasElement.querySelectorAll("tbody tr")[7]!;
    await expect(row.querySelectorAll("td")[1]).toHaveTextContent(/Nicht zugestellt 23/);
    await expect(row.querySelectorAll("td")[2]).toHaveTextContent(/^Newsletter zum Advent$/);
  },
};

/**
 * On a narrow plot the readout stands above the strip of the markers' flags, in its place from the
 * first frame, and keeps one width from day to day, also where a marker is read.
 */
export const DetailsNarrow: Story = {
  name: "Details, narrow",
  decorators: [
    (Story) => (
      <div className="w-[22rem] pt-80">
        <Story />
      </div>
    ),
  ],
  render: () => <MailLine />,
  play: async ({ canvas, canvasElement }) => {
    const plot = canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ });
    const flags = shownOf(canvasElement, "time-series-chart-flag");
    const strip = Math.min(...flags.map((flag) => flag.getBoundingClientRect().top));
    pointAtDay(plot, 7, { type: "pointerdown", by: "touch" });
    // The dates under the plot are drawn after it: a readout that reaches them lies over them.
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-slot="chart-readout"]')!.closest("[data-shown]"),
      ).toHaveStyle({ zIndex: "10" }),
    );
    const first = await readoutFrames(canvasElement, 20);
    await expect(new Set(first.map((frame) => JSON.stringify(frame))).size).toBe(1);
    await expect(first[0]!.bottom).toBeLessThanOrEqual(Math.floor(strip));
    const widths = new Set(first.map(({ width }) => width));
    for (let day = 0; day < mailDays.length; day++) {
      pointAtDay(plot, day, { by: "touch" });
      for (const { width } of await readoutFrames(canvasElement, 3)) widths.add(width);
    }
    await expect([...widths]).toHaveLength(1);
    pointAtDay(plot, 0, { type: "pointerup", by: "touch" });
  },
};

/**
 * As a test: a masked chart's readout keeps its width over a day that has no figure at all, and
 * short names stand by their figures however wide a marker's words make it.
 */
export const DetailsWidth: Story = {
  name: "Details, one width",
  render: () => (
    <div className="flex w-[52rem] max-w-full flex-col gap-8">
      <TimeSeriesChart
        label="Ausgeblendet"
        masked
        data={mailDays.map((day, index) => ({
          tag: day.tag,
          gesendet: index === 4 ? null : day.gesendet,
        }))}
        x="tag"
        series={[{ key: "gesendet", label: "Gesendet" }]}
        details={(day) =>
          day.gesendet === null ? [{ label: "Versand pausiert", tone: "warning" }] : undefined
        }
      />
      <MailLine label="Kurze Namen" details={() => [{ label: "Fehler", value: 3 }]} />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    await step("Masked, with a day that has a line and no figure", async () => {
      const plot = canvas.getByRole("group", { name: /Ausgeblendet/ });
      const widths = new Set<number>();
      for (const day of [3, 4, 5]) {
        pointAtDay(plot, day);
        for (const { width } of await readoutFrames(canvasElement, 5)) widths.add(width);
      }
      await expect([...widths]).toHaveLength(1);
      pointAway(plot);
    });

    await step("The figures stay 8px from their mark", async () => {
      const plot = canvas.getByRole("group", { name: /Kurze Namen/ });
      pointAtDay(plot, 7);
      await readoutFrames(plot, 5);
      const [mark, figure] = plot.querySelectorAll('[data-slot="chart-readout"] li > span');
      await expect(
        Math.round(figure!.getBoundingClientRect().left - mark!.getBoundingClientRect().right),
      ).toBe(8);
    });
  },
};

/**
 * As a test: a chart with markers and nothing else goes under a sticky bar as before, also while
 * and after the mouse is on it.
 */
export const MarkersUnderABar: Story = {
  name: "Markers, under a sticky bar",
  render: () => (
    <div data-testid="box" className="h-96 w-[42rem] overflow-y-auto" tabIndex={-1}>
      <div data-testid="bar" className="sticky top-0 z-10 h-12 bg-ground">
        Versand
      </div>
      <MailLine details={undefined} />
      <div className="h-[60rem]" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const plot = canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ });
    const [box, bar] = [canvas.getByTestId("box"), canvas.getByTestId("bar")];
    pointAtDay(plot, 14);
    await waitFor(() => expect(canvasElement.querySelector("[data-shown]")).not.toBeNull());
    await expect(await onTopUnder(box, plot, bar)).toBe(bar);
    pointAway(plot);
    await waitFor(() => expect(canvasElement.querySelector("[data-shown]")).toBeNull());
    await expect(await onTopUnder(box, plot, bar)).toBe(bar);
  },
};
