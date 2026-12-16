import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { SegmentedBar } from "@/components/segmented-bar/segmented-bar";
import { Sparkline } from "@/components/sparkline/sparkline";
import {
  costServices,
  revenueMonths,
  serviceCostDays,
} from "@/components/time-series-chart/story-data";
import { seriesPaint } from "@/internal/chart/series-color";
import { toTime } from "@/internal/chart/time";

import { BarChart } from "./bar-chart";

const meta = {
  title: "Components/BarChart",
  component: BarChart,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 760, height: 420 }, target: '[data-slot="bar-chart-plot"]' },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const month = new Intl.DateTimeFormat("de-DE", { month: "short" });
const months = revenueMonths();
const monthName = (row: { monat: string }) => month.format(toTime(row.monat));

/** Revenue per month, one column each, in the text colour. */
export const Default: Story = {
  render: () => (
    <BarChart
      className="w-[42rem] max-w-full"
      label="Umsatz pro Monat"
      data={months}
      x="monat"
      categoryLabel={monthName}
      series={[{ key: "umsatz", label: "Umsatz" }]}
      format={euro}
    />
  ),
};

const quotes = [
  { monat: "2026-06-01", erstellt: 18, angenommen: 11 },
  { monat: "2026-07-01", erstellt: 22, angenommen: 13 },
  { monat: "2026-08-01", erstellt: 15, angenommen: 9 },
  { monat: "2026-09-01", erstellt: 27, angenommen: 17 },
  { monat: "2026-10-01", erstellt: 31, angenommen: 21 },
  { monat: "2026-11-01", erstellt: 24, angenommen: 16 },
];

/** Two series side by side: quotes written and quotes accepted. */
export const Grouped: Story = {
  render: () => (
    <BarChart
      className="w-[42rem] max-w-full"
      label="Angebote pro Monat"
      data={quotes}
      x="monat"
      categoryLabel={monthName}
      series={[
        { key: "erstellt", label: "Erstellt" },
        { key: "angenommen", label: "Angenommen" },
      ]}
    />
  ),
};

const services = [
  { quartal: "Q1", beratung: 12_400, umsetzung: 38_200, wartung: 6_100 },
  { quartal: "Q2", beratung: 15_800, umsetzung: 42_900, wartung: 6_400 },
  { quartal: "Q3", beratung: 9_700, umsetzung: 51_300, wartung: 7_200 },
  { quartal: "Q4", beratung: 14_100, umsetzung: 47_600, wartung: 7_900 },
];

/** Parts of a whole on each other, divided by a gap of the ground; the readout adds the sum. */
export const Stacked: Story = {
  render: () => (
    <BarChart
      className="w-[42rem] max-w-full"
      label="Umsatz nach Leistung pro Quartal"
      layout="stacked"
      data={services}
      x="quartal"
      series={[
        { key: "umsetzung", label: "Umsetzung" },
        { key: "beratung", label: "Beratung" },
        { key: "wartung", label: "Wartung" },
      ]}
      format={euro}
    />
  ),
};

const dollar = { style: "currency", currency: "USD" } as const;

// What the paid services cost per day in dollars: on most days only one of them was used.
const spendDays = [
  { tag: "2026-12-01", claude: 0, cloudfront: 0, s3: 0, gemini: 5.91, openai: 0, elevenlabs: 0 },
  { tag: "2026-12-02", claude: 0, cloudfront: 0, s3: 0, gemini: 0, openai: 0, elevenlabs: 0 },
  { tag: "2026-12-03", claude: 0, cloudfront: 0, s3: 0, gemini: 4.37, openai: 0, elevenlabs: 0 },
  { tag: "2026-12-04", claude: 2.18, cloudfront: 0, s3: 0, gemini: 6.02, openai: 0, elevenlabs: 0 },
  { tag: "2026-12-05", claude: 0, cloudfront: 0, s3: 0, gemini: 3.64, openai: 0, elevenlabs: 0 },
  { tag: "2026-12-06", claude: 0, cloudfront: 0, s3: 0, gemini: 1.12, openai: 0, elevenlabs: 0 },
  { tag: "2026-12-07", claude: 0, cloudfront: 0, s3: 0, gemini: 5.08, openai: 0, elevenlabs: 0 },
  { tag: "2026-12-08", claude: 0, cloudfront: 0, s3: 0.03, gemini: 7.45, openai: 0, elevenlabs: 0 },
  { tag: "2026-12-09", claude: 0, cloudfront: 0, s3: 0, gemini: 4.9, openai: 0, elevenlabs: 0 },
  { tag: "2026-12-10", claude: 0, cloudfront: 0, s3: 0, gemini: 5.91, openai: 0, elevenlabs: 0 },
];

// The same days with a fraction of a cent of OpenAI on the 3rd, which the format writes „0,00 $“.
const spendDaysWithFraction = spendDays.map((day) =>
  day.tag === "2026-12-03" ? { ...day, openai: 0.004 } : day,
);

const spendChart = (days: typeof spendDays) => (
  <BarChart
    className="w-[42rem] max-w-full"
    label="Ausgaben pro Tag nach Dienst"
    layout="stacked"
    data={days}
    x="tag"
    categoryLabel={(row) => `${Number(row.tag.slice(8))}.`}
    series={[
      { key: "claude", label: "Claude API" },
      { key: "cloudfront", label: "CloudFront" },
      { key: "s3", label: "Amazon S3" },
      { key: "gemini", label: "Gemini API" },
      { key: "openai", label: "OpenAI API" },
      { key: "elevenlabs", label: "ElevenLabs" },
    ]}
    format={dollar}
  />
);

/**
 * A stack whose parts are mostly nought: the readout of a day names the services that cost
 * something, not six lines of „0,00 $“, and the sum only where there are two of them. The
 * legend keeps every service.
 */
export const StackedMostlyZero: Story = {
  name: "Stacked, mostly zero",
  render: () => spendChart(spendDays),
};

/**
 * What a day of a mostly empty stack says: one service alone without the sum, two or more with
 * it, the sum alone on a day without any, and no line for a part that is written as nought.
 * The table behind the chart keeps every value.
 */
export const StackedMostlyZeroKeyboard: Story = {
  name: "Stacked, mostly zero: keyboard",
  render: () => spendChart(spendDaysWithFraction),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const said = () => canvasElement.querySelector('[aria-live="polite"]');
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    canvas.getByRole("group", { name: /Ausgaben pro Tag nach Dienst/ }).focus();

    await step("A day with one paid service names it alone, without the sum", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^1\.: Gemini API 5,91\s\$$/));
      // The day, then the row's value and name: „1. · 5,91 $ Gemini API“.
      await waitFor(() => expect(readout()).toHaveTextContent(/^1\.5,91\s\$Gemini API$/));
    });

    await step("A day without any cost is its sum alone", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^2\.: Summe 0,00\s\$$/));
      // The readout of the day before leaves first; then only the sum stands.
      await waitFor(() => expect(readout()).toHaveTextContent(/^2\.0,00\s\$Summe$/));
    });

    await step("A part that is written as nought has no line", async () => {
      await userEvent.keyboard("{ArrowRight}");
      // OpenAI cost 0,004 $ that day: left out, so Gemini stands alone and without the sum.
      await waitFor(() => expect(said()).toHaveTextContent(/^3\.: Gemini API 4,37\s\$$/));
      await waitFor(() => expect(readout()).toHaveTextContent(/^3\.4,37\s\$Gemini API$/));
    });

    await step("Two paid services are named in the order of the stack, then the sum", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() =>
        expect(said()).toHaveTextContent(
          /^4\.: Claude API 2,18\s\$, Gemini API 6,02\s\$, Summe 8,20\s\$$/,
        ),
      );
      await waitFor(() =>
        expect(readout()).toHaveTextContent(
          /^4\.2,18\s\$Claude API6,02\s\$Gemini API8,20\s\$Summe$/,
        ),
      );
    });

    await step("The table behind the chart keeps every value, nought too", async () => {
      const cells = [...canvasElement.querySelectorAll("tbody tr:nth-child(2) td")];
      await expect(cells).toHaveLength(6);
      for (const cell of cells) await expect(cell).toHaveTextContent(/^0,00\s\$$/);
    });
  },
};

const result = [
  { monat: "2026-06-01", ergebnis: 4_200 },
  { monat: "2026-07-01", ergebnis: 2_900 },
  { monat: "2026-08-01", ergebnis: -1_400 },
  { monat: "2026-09-01", ergebnis: 3_800 },
  { monat: "2026-10-01", ergebnis: -600 },
  { monat: "2026-11-01", ergebnis: 5_100 },
];

/** Losses hang below zero, their round end at the bottom. */
export const NegativeValues: Story = {
  name: "Negative values",
  render: () => (
    <BarChart
      className="w-[42rem] max-w-full"
      label="Ergebnis pro Monat"
      data={result}
      x="monat"
      categoryLabel={monthName}
      series={[{ key: "ergebnis", label: "Ergebnis" }]}
      format={euro}
    />
  ),
};

const smallCosts = [
  { dienst: "Speicher", kosten: 0.83 },
  { dienst: "Bilder", kosten: 0.41 },
  { dienst: "E-Mail", kosten: 0.27 },
  { dienst: "Domains", kosten: 0.12 },
  { dienst: "Protokolle", kosten: 0.04 },
];

/**
 * Amounts under one dollar: the axis counts in quarters, and each line says its own value
 * („0,25 $“, „0,75 $“) with as many decimals as the quarter needs.
 */
export const SmallAmounts: Story = {
  name: "Small amounts",
  render: () => (
    <BarChart
      className="w-[42rem] max-w-full"
      label="Kosten pro Dienst im November"
      data={smallCosts}
      x="dienst"
      series={[{ key: "kosten", label: "Kosten" }]}
      format={dollar}
    />
  ),
};

// What each paid service cost in a quiet week: from a millionth of a dollar to a dollar and a half.
const spreadCosts = [
  { dienst: "Protokolle", kosten: 0.000001 },
  { dienst: "Domains", kosten: 0.05 },
  { dienst: "E-Mail", kosten: 0.3 },
  { dienst: "Speicher", kosten: 1.5 },
];

/**
 * Values in bands: under a cent with two significant digits, the rest in whole cents. Each
 * value keeps its own digits („0,000001 $“ beside „1,50 $“); the axis takes the last band's
 * options and only the decimals its lines need.
 */
const bandedDollar = [
  { below: 0.01, options: { ...dollar, maximumSignificantDigits: 2 } },
  { options: { ...dollar, minimumFractionDigits: 2 } },
];

const spreadChart = () => (
  <BarChart
    className="w-[42rem] max-w-full"
    label="Kosten pro Dienst in dieser Woche"
    data={spreadCosts}
    x="dienst"
    series={[{ key: "kosten", label: "Kosten" }]}
    format={bandedDollar}
  />
);

/** Amounts that span orders of magnitude, written in bands (`ChartNumberFormat`). */
export const AmountsInBands: Story = {
  name: "Amounts in bands",
  render: spreadChart,
};

/** As a test: each value is written in its band, and the axis in the last band's options. */
export const AmountsInBandsKeyboard: Story = {
  name: "Amounts in bands: keyboard",
  render: spreadChart,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const said = () => canvasElement.querySelector('[aria-live="polite"]');
    canvas.getByRole("group", { name: /Kosten pro Dienst in dieser Woche/ }).focus();

    await step("Each value keeps the digits of its band", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Protokolle: Kosten 0,000001\s\$$/));
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Domains: Kosten 0,05\s\$$/));
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^E-Mail: Kosten 0,30\s\$$/));
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Speicher: Kosten 1,50\s\$$/));
    });

    await step("The table behind the chart writes the same", async () => {
      const cells = [...canvasElement.querySelectorAll("tbody td")].map((cell) =>
        cell.textContent?.replace(/\s/g, " "),
      );
      await expect(cells).toEqual(["0,000001 $", "0,05 $", "0,30 $", "1,50 $"]);
    });
  },
};

// Visitors per minute over the last half hour on a quiet site: mostly none or one.
const halfHour = [
  0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 2, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1,
].map((besucher, index) => ({ minute: `14:${String(index + 2).padStart(2, "0")}`, besucher }));

/**
 * Counts: `integer` marks the axis in whole visitors (0, 1, 2), where it would otherwise count
 * them in halves. A `format` without decimals asks for it too.
 */
export const Counts: Story = {
  render: () => (
    <BarChart
      className="w-[42rem] max-w-full"
      label="Besucher pro Minute"
      tone="accent"
      height={160}
      data={halfHour}
      x="minute"
      series={[{ key: "besucher", label: "Besucher" }]}
      integer
    />
  ),
};

// Orders per weekday in a quiet week: ten at the most.
const weekdayOrders = [
  { tag: "Mo", bestellungen: 6 },
  { tag: "Di", bestellungen: 9 },
  { tag: "Mi", bestellungen: 4 },
  { tag: "Do", bestellungen: 10 },
  { tag: "Fr", bestellungen: 8 },
  { tag: "Sa", bestellungen: 3 },
  { tag: "So", bestellungen: 1 },
];

/**
 * The value axis at the caller's step beside the chart's own: orders counted in twos
 * (`step={2}`: 0 to 10 in six lines), where the chart picks fives (0, 5 and 10).
 */
export const CallersStep: Story = {
  name: "Caller's step",
  parameters: { visual: { viewport: { width: 960, height: 420 } } },
  render: () => (
    <div className="grid w-[56rem] max-w-full grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2">
      {([undefined, 2] as const).map((step) => (
        <div key={step ?? "auto"} className="flex min-w-0 flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {step === undefined ? "Von selbst gewählt" : "In Zweierschritten, step={2}"}
          </p>
          <BarChart
            label={step === undefined ? "Bestellungen pro Tag" : "Bestellungen pro Tag in Zweiern"}
            data={weekdayOrders}
            x="tag"
            series={[{ key: "bestellungen", label: "Bestellungen" }]}
            integer
            step={step}
          />
        </div>
      ))}
    </div>
  ),
};

const serviceDays = serviceCostDays();
const dayOfMonth = (row: { tag: string }) => `${Number(row.tag.slice(8))}.`;

/**
 * Series with an identity of their own name their colour: each service wears the series colour
 * nearest its brand whatever its place in the stack, and the remainder is the grey, last.
 */
export const NamedColours: Story = {
  name: "Named colours",
  render: () => (
    <BarChart
      className="w-[42rem] max-w-full"
      label="Kosten pro Tag nach Dienst"
      layout="stacked"
      data={serviceDays}
      x="tag"
      categoryLabel={dayOfMonth}
      series={costServices}
      format={dollar}
    />
  ),
};

const usd = new Intl.NumberFormat("de-DE", { style: "currency", currency: "USD" });
const serviceTotals = costServices.map((service) => ({
  ...service,
  trend: serviceDays.map((day) => day[service.key]),
  total: serviceDays.reduce((sum, day) => sum + day[service.key], 0),
}));

/**
 * One colour per service on a whole page: its part of each day's column, its part of the
 * month and its trend wear the same colour, so the swatch beside its name is the only legend
 * the page needs.
 */
export const OneColourPerService: Story = {
  name: "One colour per service",
  parameters: { visual: { viewport: { width: 1080, height: 440 } } },
  render: () => (
    <div className="grid w-[62rem] max-w-full grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card>
        <CardBar>
          <Heading level={2} size="label">
            Kosten pro Tag
          </Heading>
        </CardBar>
        <div className="px-5 pt-4 pb-5">
          <BarChart
            label="Kosten pro Tag nach Dienst"
            layout="stacked"
            data={serviceDays}
            x="tag"
            categoryLabel={dayOfMonth}
            series={costServices}
            format={dollar}
          />
        </div>
      </Card>
      <Card>
        <CardBar>
          <Heading level={2} size="label">
            Die letzten 14 Tage nach Dienst
          </Heading>
        </CardBar>
        <div className="flex flex-col gap-4 px-5 pt-4 pb-3">
          <SegmentedBar
            label="Kosten nach Dienst"
            size="tall"
            legend={false}
            data={serviceTotals.map((service) => ({
              name: service.label,
              value: service.total,
              color: service.color,
            }))}
            format={dollar}
          />
          <ul className="flex flex-col divide-y divide-hairline text-control">
            {serviceTotals.map((service) => (
              <li key={service.key} className="flex items-center gap-2 py-2">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: seriesPaint(service.color).fill }}
                />
                <span className="min-w-0 flex-1 truncate text-fg-body">{service.label}</span>
                <Sparkline
                  className="w-24 shrink-0"
                  data={service.trend}
                  color={service.color}
                  height={20}
                  drawIn={false}
                />
                <span className="w-20 shrink-0 text-right text-fg tabular-nums">
                  {usd.format(service.total)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </div>
  ),
};

const years = {
  "2026": months,
  "2025": months.map((row) => ({ ...row, umsatz: row.vorjahr })),
};

/** On a card; another year re-measures the columns, which rise and fall to their new heights. */
export const InACard: Story = {
  name: "In a card",
  parameters: {
    visual: {
      viewport: { width: 820, height: 480 },
      motion: [{ name: "year", click: '[data-step="year"]' }],
    },
  },
  render: function Render() {
    const [year, setYear] = useState<keyof typeof years>("2026");
    return (
      <Card className="w-[46rem] max-w-full">
        <CardBar>
          <Heading level={2} size="label">
            Umsatz pro Monat
          </Heading>
          <Button
            variant="secondary"
            size="sm"
            resize
            data-step="year"
            onClick={() => setYear(year === "2026" ? "2025" : "2026")}
          >
            {year === "2026" ? "Vorjahr zeigen" : "Dieses Jahr zeigen"}
          </Button>
        </CardBar>
        <div className="px-5 pt-4 pb-5">
          <BarChart
            label="Umsatz pro Monat"
            tone="accent"
            data={years[year]}
            x="monat"
            categoryLabel={monthName}
            series={[{ key: "umsatz", label: "Umsatz" }]}
            format={euro}
          />
        </div>
      </Card>
    );
  },
};

/** On a phone: every other month keeps its name. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 420 }, motion: [] } },
  render: () => (
    <BarChart
      className="w-full"
      label="Angebote pro Monat"
      height={200}
      data={[...quotes, ...quotes].map((row, index) => ({
        ...row,
        monat: `2026-${String((index % 12) + 1).padStart(2, "0")}-01`,
      }))}
      x="monat"
      categoryLabel={monthName}
      series={[
        { key: "erstellt", label: "Erstellt" },
        { key: "angenommen", label: "Angenommen" },
      ]}
    />
  ),
};

/** The keyboard walks the categories and each is said with its values. */
export const Keyboard: Story = {
  render: () => (
    <BarChart
      className="w-[42rem] max-w-full"
      label="Angebote pro Monat"
      data={quotes}
      x="monat"
      categoryLabel={monthName}
      series={[
        { key: "erstellt", label: "Erstellt" },
        { key: "angenommen", label: "Angenommen" },
      ]}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Angebote pro Monat/ });
    await step(
      "Tab reaches the plot past the legend; the first arrow stands on the first month",
      async () => {
        await userEvent.tab();
        await userEvent.tab();
        await userEvent.tab();
        await expect(plot).toHaveFocus();
        await userEvent.keyboard("{ArrowRight}");
        await waitFor(() =>
          expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
            "Jun: Erstellt 18, Angenommen 11",
          ),
        );
      },
    );
    await step("End goes to the last month", async () => {
      await userEvent.keyboard("{End}");
      await waitFor(() =>
        // The month, then each series' value and name: „Nov · 24 Erstellt · 16 Angenommen“.
        expect(canvasElement.querySelector('[data-slot="chart-readout"]')).toHaveTextContent(
          /^Nov24Erstellt16Angenommen$/,
        ),
      );
    });
  },
};

function WrittenOnly() {
  const [both, setBoth] = useState(true);
  return (
    <div className="flex w-[42rem] max-w-full flex-col items-start gap-4">
      <Button onClick={() => setBoth(false)}>Nur erstellte Angebote</Button>
      <BarChart
        className="w-full"
        label="Angebote pro Monat"
        data={quotes}
        x="monat"
        categoryLabel={monthName}
        series={
          both
            ? [
                { key: "erstellt", label: "Erstellt" },
                { key: "angenommen", label: "Angenommen" },
              ]
            : [{ key: "erstellt", label: "Erstellt" }]
        }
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
  render: () => <WrittenOnly />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Erstellt" }));
    await userEvent.click(canvas.getByRole("button", { name: "Nur erstellte Angebote" }));
    canvas.getByRole("group", { name: /Angebote pro Monat/ }).focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
        "Jun: Erstellt 18",
      ),
    );
  },
};
