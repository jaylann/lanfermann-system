import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { SegmentedBar } from "@/components/segmented-bar/segmented-bar";
import { SeriesSwatch } from "@/components/series-swatch/series-swatch";
import { Sparkline } from "@/components/sparkline/sparkline";
import { Stat, StatLabel, StatValue } from "@/components/stat/stat";
import {
  costServices,
  revenueMonths,
  serviceCostDays,
} from "@/components/time-series-chart/story-data";
import type { ChartFormatFunction } from "@/internal/chart/format";
import { toTime } from "@/internal/chart/time";
import { formatDuration } from "@/lib/format";

import { BarChart, type BarChartProps } from "./bar-chart";
import {
  type MailDay,
  mailDays,
  mailDetails,
  onTopUnder,
  pointAtDay,
  pointAway,
  readoutFrames,
} from "./story-data";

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

// Invented: what the search of a small library spends an answer's seconds on, by weekday.
const answerParts = [
  { tag: "Mo", verbindung: 0.31, suche: 1.74, seite: 0.43 },
  { tag: "Di", verbindung: 0.28, suche: 1.52, seite: 0.39 },
  { tag: "Mi", verbindung: 0.34, suche: 2.06, seite: 0.47 },
  { tag: "Do", verbindung: 0.29, suche: 1.61, seite: 0.41 },
  { tag: "Fr", verbindung: 0.52, suche: 2.83, seite: 0.6 },
  { tag: "Sa", verbindung: 0.41, suche: 2.31, seite: 0.52 },
];

/** Two decimals for a value, and beside a line of the axis as many as it needs. */
const seconds: ChartFormatFunction = (amount, { locale, decimals = 2 }) =>
  formatDuration(amount, { locale, decimals });

const answerChart = (props?: { masked?: boolean }) => (
  <BarChart
    className="w-[42rem] max-w-full"
    label="Antwortzeit der Buchsuche nach Wochentag"
    data={answerParts}
    x="tag"
    layout="stacked"
    series={[
      { key: "verbindung", label: "Verbindung" },
      { key: "suche", label: "Suche" },
      { key: "seite", label: "Seite" },
    ]}
    format={seconds}
    {...props}
  />
);

/** A function as `format`: „2,48 s“, where `Intl` has „2,48 Sek.“. The axis stays round. */
export const FormatAsAFunction: Story = {
  name: "Format as a function",
  render: () => answerChart(),
};

/** Hidden, the unit the function writes stays beside the glyphs. */
export const FormatAsAFunctionMasked: Story = {
  name: "Format as a function, masked",
  render: () => answerChart({ masked: true }),
};

/** As a test: the readout, the sum, the keys and the table are the function's text, the axis is round. */
export const FormatAsAFunctionKeyboard: Story = {
  name: "Format as a function: keyboard",
  render: () => answerChart(),
  play: async ({ canvas, canvasElement, userEvent }) => {
    canvas.getByRole("group", { name: /Antwortzeit der Buchsuche/ }).focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
        /^Mo: Verbindung 0,31\ss, Suche 1,74\ss, Seite 0,43\ss, Summe 2,48\ss$/,
      ),
    );
    await expect(canvasElement.querySelector('[data-slot="chart-readout"]')).toHaveTextContent(
      /2,48\ss\s*Summe/,
    );
    const lines = [...canvasElement.querySelectorAll('[data-slot="rolling-number"] .sr-only')];
    await expect(lines.map((line) => line.textContent)).toEqual([
      "0\u00a0s",
      "1\u00a0s",
      "2\u00a0s",
      "3\u00a0s",
      "4\u00a0s",
    ]);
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
                <SeriesSwatch color={service.color} />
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

const dayName = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short" });
const plotOf = '[data-slot="bar-chart-plot"]';

const MailChart = (props: Partial<BarChartProps<MailDay>>) => (
  <BarChart
    label="Gesendete Nachrichten pro Tag"
    data={mailDays}
    x="tag"
    categoryLabel={(row) => dayName.format(toTime(row.tag))}
    series={[{ key: "gesendet", label: "Gesendet" }]}
    details={mailDetails}
    {...props}
  />
);

/**
 * Lines of the caller's own under a day's sum (`details`): the mailboxes it came from, and what
 * went wrong. A Sunday without any keeps the readout's width.
 */
export const Details: Story = {
  parameters: {
    visual: {
      viewport: { width: 900, height: 420 },
      motion: [{ name: "read", hover: plotOf }],
    },
  },
  render: () => <MailChart className="w-[52rem] max-w-full" />,
};

// The same days in two parts: the newsletter and everything written one by one.
const mailKinds = mailDays.map((day) => {
  const newsletter = day.postfach.find(([address]) => address.startsWith("newsletter"))?.[1] ?? 0;
  return { ...day, newsletter, einzeln: day.gesendet - newsletter };
});

/** Under the parts of a stack and their sum. */
export const DetailsUnderAStack: Story = {
  name: "Details, under a stack",
  parameters: Details.parameters,
  render: () => (
    <BarChart
      className="w-[52rem] max-w-full"
      label="Gesendete Nachrichten pro Tag nach Art"
      layout="stacked"
      data={mailKinds}
      x="tag"
      categoryLabel={(row) => dayName.format(toTime(row.tag))}
      series={[
        { key: "einzeln", label: "Einzeln" },
        { key: "newsletter", label: "Newsletter" },
      ]}
      details={mailDetails}
    />
  ),
};

function MailCard() {
  const [active, setActive] = useState<MailDay | null>(null);
  const total = mailDays.reduce((sum, day) => sum + day.gesendet, 0);
  return (
    <Card className="w-[36rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Gesendete Nachrichten
        </Heading>
      </CardBar>
      <div className="flex flex-col gap-5 px-5 pt-4 pb-5">
        <Stat>
          <StatLabel>
            {active ? dayName.format(toTime(active.tag)) : "Gesendet in 15 Tagen"}
          </StatLabel>
          <StatValue>
            <RollingNumber value={active?.gesendet ?? total} />
          </StatValue>
        </Stat>
        <MailChart onActiveChange={(next) => setActive(next?.row ?? null)} />
      </div>
    </Card>
  );
}

/**
 * In a card whose plot does not hold the readout beside a bar, it stands above the plot: the bars
 * and the finger on them stay free, and the figure that follows the pointer is covered, which the
 * readout's first line says as well.
 */
export const DetailsUnderAFigure: Story = {
  name: "Details, under a figure",
  parameters: {
    visual: {
      viewport: { width: 640, height: 560 },
      motion: [{ name: "read", hover: plotOf }],
    },
  },
  render: () => <MailCard />,
};

/**
 * Every kind of line: a number, a value in words of the caller's, a line without a value, one that
 * says what is wrong without a number, and more than eight, of which the last are counted.
 */
export const DetailsOfEveryKind: Story = {
  name: "Details, every kind",
  parameters: Details.parameters,
  render: () => (
    <MailChart
      className="w-[52rem] max-w-full"
      details={(day) => [
        ...mailDetails(day).filter((line) => !line.tone),
        { label: "Porto gespart", value: "12,40 €" },
        { label: "Nachts gesendet", value: 18 },
        { label: "Kein weiterer Newsletter geplant" },
        { label: "Versand ab 14 Uhr pausiert", tone: "warning" },
      ]}
    />
  ),
};

/** Masked, the lines' figures are hidden with the chart's own, the ones given as text too. */
export const DetailsMasked: Story = {
  name: "Details, masked",
  parameters: Details.parameters,
  render: () => <MailChart className="w-[52rem] max-w-full" masked />,
};

const linesIn = (root: ParentNode) =>
  [...root.querySelectorAll('[data-slot="chart-readout-detail"]')].map((line) => line.textContent);

/** The keys say every line after the values, and the table behind the chart holds them. */
export const DetailsKeyboard: Story = {
  name: "Details, keyboard",
  render: () => <MailChart className="w-[52rem] max-w-full" />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const said = () => canvasElement.querySelector('[aria-live="polite"]');
    canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ }).focus();

    await step("A day is said with its lines", async () => {
      await userEvent.keyboard("{Home}");
      await waitFor(() =>
        expect(said()).toHaveTextContent(
          /^2\. Dez\.: Gesendet 844\. newsletter@muehlbach\.example 640, bestellungen@muehlbach\.example 163, filiale-nord@muehlbach\.example 41, Nicht zugestellt 9$/,
        ),
      );
      await waitFor(() =>
        expect(linesIn(canvasElement)).toEqual([
          "640newsletter@muehlbach.example",
          "163bestellungen@muehlbach.example",
          "41filiale-nord@muehlbach.example",
          "9Nicht zugestellt",
        ]),
      );
    });

    await step("A day without any is its value alone", async () => {
      await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^6\. Dez\.: Gesendet 0$/));
      await waitFor(() => expect(linesIn(canvasElement)).toEqual([]));
    });

    await step("The table has a column for them", async () => {
      await expect(
        canvas.getByRole("columnheader", { name: "Weitere Angaben" }),
      ).toBeInTheDocument();
      const cells = canvasElement.querySelectorAll("tbody td:last-child");
      await expect(cells).toHaveLength(mailDays.length);
      await expect(cells[7]).toHaveTextContent(
        /^newsletter@muehlbach\.example 655, .*Nicht zugestellt 23, Vom Tageslimit aufgehalten 118$/,
      );
      await expect(cells[4]).toBeEmptyDOMElement();
    });
  },
};

/** Under a mouse, the readout keeps one width from day to day, whatever a day has to say. */
export const DetailsPointer: Story = {
  name: "Details, pointer",
  render: () => <MailChart className="w-[52rem] max-w-full" />,
  play: async ({ canvas, canvasElement, step }) => {
    const plot = canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ });
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]')!;

    await step("The fullest day lists the mailboxes, then what went wrong", async () => {
      pointAtDay(plot, 7);
      await waitFor(() => expect(linesIn(canvasElement)).toHaveLength(8));
      await expect(linesIn(canvasElement).at(-1)).toBe("118Vom Tageslimit aufgehalten");
    });

    await step("Every other day has the same width, a Sunday too", async () => {
      const widths = new Set((await readoutFrames(canvasElement, 5)).map(({ width }) => width));
      for (let day = 0; day < mailDays.length; day++) {
        pointAtDay(plot, day);
        for (const { width } of await readoutFrames(canvasElement, 3)) widths.add(width);
      }
      await expect([...widths]).toHaveLength(1);
      // An address too long for the readout wraps, and leaves no empty room at its right.
      await expect([...widths][0]).toBeLessThan(310);
    });

    await step("It goes with the mouse", async () => {
      pointAway(plot);
      await waitFor(() => expect(readout().closest("[data-shown]")).toBeNull());
    });
  },
};

/**
 * As a test: of an odd number of bars the middle one leaves the least room beside it. With few of
 * them the readout stands above the plot, inside the chart, and nothing scrolls sideways.
 */
export const DetailsFewBars: Story = {
  name: "Details, few bars",
  render: () => (
    <div className="w-[46rem]">
      <MailChart data={mailDays.slice(6, 9)} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const plot = canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ });
    const chart = canvasElement.querySelector('[data-slot="bar-chart"]')!.getBoundingClientRect();
    plot.focus();
    await userEvent.keyboard("{Home}{ArrowRight}");
    await waitFor(() => expect(linesIn(canvasElement)).toHaveLength(8));
    for (const { left, width } of await readoutFrames(canvasElement, 5)) {
      await expect(left).toBeGreaterThanOrEqual(Math.floor(chart.left));
      await expect(left + width).toBeLessThanOrEqual(Math.ceil(chart.right));
    }
  },
};

/**
 * On a phone the readout stands above the plot, inside the chart's edges, and does so from the
 * first frame of the first touch: it fades in where it stays. It goes when the finger lifts.
 */
export const DetailsTouch: Story = {
  name: "Details, touch",
  decorators: [
    (Story) => (
      // Room for the readout over the chart, as a page's head gives it.
      <div className="w-[22rem] pt-80">
        <Story />
      </div>
    ),
  ],
  render: () => <MailChart />,
  play: async ({ canvas, canvasElement, step }) => {
    const plot = canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ });
    const chart = plot.parentElement!.getBoundingClientRect();
    const top = plot.getBoundingClientRect().top;

    await step("The first touch shows it in its place at once", async () => {
      pointAtDay(plot, 14, { type: "pointerdown", by: "touch" });
      const frames = await readoutFrames(canvasElement, 20);
      await expect(frames).toHaveLength(20);
      await expect(new Set(frames.map((frame) => JSON.stringify(frame))).size).toBe(1);
      await expect(frames[0]!.bottom).toBe(Math.round(top - 8));
    });

    await step("It stays inside the chart under a finger that moves to the other end", async () => {
      pointAtDay(plot, 0, { by: "touch" });
      await waitFor(() => expect(linesIn(canvasElement)).toHaveLength(4));
      const frames = await readoutFrames(canvasElement, 30);
      for (const { left, width } of frames) {
        await expect(left).toBeGreaterThanOrEqual(Math.floor(chart.left));
        await expect(left + width).toBeLessThanOrEqual(Math.ceil(chart.right));
      }
    });

    await step("It goes when the finger lifts", async () => {
      pointAtDay(plot, 0, { type: "pointerup", by: "touch" });
      const readout = canvasElement.querySelector('[data-slot="chart-readout"]')!;
      await waitFor(() => expect(readout.closest("[data-shown]")).toBeNull());
    });
  },
};

/**
 * As a test: in a box that scrolls, the readout above the plot stays inside the box, and once the
 * mouse has left, the chart goes under the box's sticky bar as it did before.
 */
export const DetailsScrolled: Story = {
  name: "Details, in a scrolling box",
  render: () => (
    <div className="pt-24">
      <div data-testid="box" className="h-96 w-[24rem] overflow-y-auto" tabIndex={-1}>
        <div data-testid="bar" className="sticky top-0 z-10 h-12 bg-ground">
          Versand
        </div>
        <MailChart />
        <div className="h-[60rem]" />
      </div>
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const plot = canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ });
    const box = canvas.getByTestId("box");

    await step("The fullest day is read whole", async () => {
      pointAtDay(plot, 7);
      const [frame] = await readoutFrames(canvasElement, 5);
      const readout = canvasElement.querySelector('[data-slot="chart-readout"]')!;
      const top = frame!.bottom - readout.getBoundingClientRect().height;
      await expect(top).toBeGreaterThanOrEqual(box.getBoundingClientRect().top + 7);
    });

    await step("The bar stays on top after a hover", async () => {
      pointAway(plot);
      await waitFor(() => expect(canvasElement.querySelector("[data-shown]")).toBeNull());
      const bar = canvas.getByTestId("bar");
      await expect(await onTopUnder(box, plot, bar)).toBe(bar);
    });
  },
};

/** As a test: a chart that becomes narrow while the keys read it places its readout anew. */
export const DetailsNarrowed: Story = {
  name: "Details, narrowed",
  render: () => (
    <div data-testid="column" className="w-[52rem] pt-80">
      <MailChart />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const plot = canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ });
    const chart = canvasElement.querySelector('[data-slot="bar-chart"]')!;
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]')!;
    plot.focus();
    await userEvent.keyboard("{Home}{ArrowRight}");
    await waitFor(() => expect(readout().getBoundingClientRect().width).toBeGreaterThan(200));
    await expect(readout().getBoundingClientRect().top).toBeGreaterThanOrEqual(
      Math.floor(plot.getBoundingClientRect().top),
    );
    for (const width of ["22rem", "16rem"]) {
      canvas.getByTestId("column").style.width = width;
      await waitFor(() => {
        const [edge, sheet] = [chart.getBoundingClientRect(), readout().getBoundingClientRect()];
        void expect(Math.round(sheet.bottom)).toBe(
          Math.round(plot.getBoundingClientRect().top - 8),
        );
        void expect(sheet.left).toBeGreaterThanOrEqual(Math.floor(edge.left));
        void expect(sheet.right).toBeLessThanOrEqual(Math.ceil(edge.right));
      });
    }
  },
};

/** As a test: words in the place of a figure wrap, and the names beside them stay readable. */
export const DetailsLongValue: Story = {
  name: "Details, long value",
  render: () => (
    <div className="w-[22rem] pt-80">
      <MailChart
        details={() => [
          { label: "Zuletzt gesendet", value: "am 14. Dezember um 16:45 Uhr von Hand frei" },
        ]}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    pointAtDay(canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ }), 7);
    await readoutFrames(canvasElement, 5);
    const [value, name] = canvasElement
      .querySelector('[data-slot="chart-readout-detail"]')!
      .querySelectorAll("span");
    const line = parseFloat(getComputedStyle(name!).lineHeight);
    await expect(value!.getBoundingClientRect().width).toBeLessThanOrEqual(128);
    await expect(value!.getBoundingClientRect().height).toBeGreaterThan(line * 2);
    await expect(Math.round(name!.getBoundingClientRect().height)).toBe(Math.round(line));
  },
};

function MaskedLater() {
  const [masked, setMasked] = useState(false);
  return (
    <div className="flex w-[52rem] max-w-full flex-col items-start gap-4">
      <Button onClick={() => setMasked(true)}>Zahlen ausblenden</Button>
      <MailChart className="w-full" masked={masked} />
    </div>
  );
}

/** As a test: a chart masked while it is read keeps no figure, neither said nor on its way out. */
export const DetailsMaskedLater: Story = {
  name: "Details, masked while read",
  render: () => <MaskedLater />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const said = canvasElement.querySelector('[aria-live="polite"]');
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    canvas.getByRole("group", { name: /Gesendete Nachrichten pro Tag/ }).focus();
    await userEvent.keyboard("{Home}");
    await waitFor(() => expect(said).toHaveTextContent(/Gesendet 844/));
    // Without the focus a mouse would bring, so the readout stays.
    canvas.getByRole("button", { name: "Zahlen ausblenden" }).click();
    await waitFor(() => expect(said).toBeEmptyDOMElement());
    await userEvent.keyboard("{ArrowRight}");
    await expect(readout()).not.toHaveTextContent(/844|640/);
    await waitFor(() => expect(said).toHaveTextContent(/Gesendet Ausgeblendet/));
  },
};

type Week = { woche: string; neu: number | null; wieder: number | null };

// Eight weeks of enquiries: one with none at all, two in a row nobody counted (the form was not
// connected), and one in which only the new ones were counted.
const enquiryWeeks: readonly Week[] = [
  { woche: "2026-10-12", neu: 12, wieder: 6 },
  { woche: "2026-10-19", neu: 18, wieder: 0 },
  { woche: "2026-10-26", neu: 0, wieder: 0 },
  { woche: "2026-11-02", neu: null, wieder: null },
  { woche: "2026-11-09", neu: null, wieder: null },
  { woche: "2026-11-16", neu: 0, wieder: 8 },
  { woche: "2026-11-23", neu: 14, wieder: null },
  { woche: "2026-11-30", neu: 21, wieder: 9 },
];

const enquirySeries = [
  { key: "neu", label: "Neu" },
  { key: "wieder", label: "Kommt wieder" },
] as const;

const EnquiryChart = (props: Partial<BarChartProps<Week>>) => (
  <BarChart
    label="Anfragen pro Woche"
    height={160}
    data={enquiryWeeks}
    x="woche"
    categoryLabel={(row) => dayName.format(toTime(row.woche))}
    series={enquirySeries}
    integer
    {...props}
  />
);

const inPanes = {
  visual: { viewport: { width: 1180, height: 260 }, target: plotOf, motion: [] },
};

const ThreeLayouts = (props: Partial<BarChartProps<Week>>) => (
  <div className="flex flex-wrap items-end gap-8">
    <EnquiryChart
      className="w-[21.25rem]"
      label="Neue Anfragen pro Woche"
      series={[{ key: "neu", label: "Neu" }]}
      {...props}
    />
    <EnquiryChart
      className="w-[21.25rem]"
      label="Anfragen pro Woche, gestapelt"
      layout="stacked"
      {...props}
    />
    <EnquiryChart className="w-[21.25rem]" label="Anfragen pro Woche, nebeneinander" {...props} />
  </div>
);

/**
 * Weeks nobody counted (`null`) beside one with 0: the line at the foot breaks into dots there and
 * runs on under the 0. Over a stack the dots say that a part is missing; side by side they stand in
 * the place of the one column.
 */
export const NoValue: Story = {
  name: "No value",
  parameters: inPanes,
  render: () => <ThreeLayouts />,
};

/** Hidden amounts: a week nobody counted is no figure, so its dots and its words stay. */
export const NoValueMasked: Story = {
  name: "No value, masked",
  parameters: inPanes,
  render: () => <ThreeLayouts masked />,
};

/** Four weeks before anything was counted, and a loss: the dots lie on the line of zero. */
export const NoValueYet: Story = {
  name: "No value yet",
  parameters: { visual: { viewport: { width: 420, height: 260 }, motion: [] } },
  render: () => (
    <BarChart
      className="w-[21.25rem]"
      label="Ergebnis pro Woche"
      height={160}
      data={enquiryWeeks.map((row, index) => ({
        woche: row.woche,
        ergebnis: index < 4 ? null : [840, -310, 1_260, 90][index - 4]!,
      }))}
      x="woche"
      categoryLabel={(row) => dayName.format(toTime(row.woche))}
      series={[{ key: "ergebnis", label: "Ergebnis" }]}
      format={euro}
    />
  ),
};

/**
 * One before a loss, side by side: no column stands in the place of the value nobody counted, also
 * where the line of zero lies between two pixels.
 */
export const NoValueBelowZero: Story = {
  name: "No value, below zero",
  parameters: { visual: { viewport: { width: 420, height: 300 }, motion: [] } },
  render: () => (
    <BarChart
      className="w-[21.25rem]"
      label="Ergebnis pro Woche nach Bereich"
      height={161}
      data={[
        { woche: "2026-11-02", werkstatt: null, laden: -4 },
        { woche: "2026-11-09", werkstatt: null, laden: 3 },
        { woche: "2026-11-16", werkstatt: 6, laden: null },
        { woche: "2026-11-23", werkstatt: -2, laden: null },
      ]}
      x="woche"
      categoryLabel={(row) => dayName.format(toTime(row.woche))}
      series={[
        { key: "werkstatt", label: "Werkstatt" },
        { key: "laden", label: "Laden" },
      ]}
    />
  ),
};

/**
 * Nothing but weeks nobody counted: the plot holds the sentence alone. An axis from 0 to 1 would be
 * made up and would strike it through, and there is nothing to read or to walk.
 */
export const NoValueAtAll: Story = {
  name: "No value at all",
  parameters: { visual: { viewport: { width: 420, height: 260 }, motion: [] } },
  render: () => (
    <EnquiryChart
      className="w-[21.25rem]"
      data={enquiryWeeks.map(({ woche }) => ({ woche, neu: null, wieder: null }))}
    />
  ),
};

/** As a test: neither the pointer nor the keys bring up a readout over the sentence. */
export const NoValueAtAllRead: Story = {
  ...NoValueAtAll,
  name: "No value at all: nothing to read",
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.hover(canvas.getByText("Für diesen Zeitraum gibt es noch keine Werte."));
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvasElement.querySelector('[data-slot="chart-readout"]')).toBeNull();
    await expect(canvasElement.querySelector('[data-slot="bar-chart-plot"]')).not.toHaveFocus();
    await expect(canvasElement.querySelectorAll("tbody td")[0]).toHaveTextContent("Kein Wert");
  },
};

/** The dots over a stack come up once its columns have risen, and do not wait for them in the air. */
export const NoValueDrawn: Story = {
  name: "No value, drawn in",
  parameters: {
    visual: {
      viewport: { width: 420, height: 320 },
      motion: [{ name: "draw", click: '[data-slot="button"]', frames: 10 }],
    },
  },
  render: function Render() {
    const [turn, setTurn] = useState(0);
    return (
      <div className="flex w-[21.25rem] flex-col items-start gap-4">
        <Button variant="secondary" size="sm" onClick={() => setTurn((old) => old + 1)}>
          Noch einmal zeichnen
        </Button>
        <EnquiryChart key={turn} className="w-full" layout="stacked" />
      </div>
    );
  },
};

/**
 * As a test: a week nobody counted is said in words and a 0 as a 0, a stack with a part nobody
 * counted has no sum, and one without any says so once.
 */
export const NoValueKeyboard: Story = {
  name: "No value: keyboard",
  render: () => <EnquiryChart className="w-[21.25rem]" layout="stacked" />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const said = () => canvasElement.querySelector('[aria-live="polite"]');
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    canvas.getByRole("group", { name: /Anfragen pro Woche/ }).focus();

    await step("A week with none is a sum of 0", async () => {
      await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^26\. Okt\.: Summe 0$/));
    });
    await step("A week nobody counted says so in one line", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent(/^2\. Nov\.: Summe: Kein Wert$/));
      await waitFor(() => expect(readout()).toHaveTextContent(/^2\. Nov\.SummeKein Wert$/));
    });
    await step("With one part missing the other is named, and no sum", async () => {
      await userEvent.keyboard("{End}{ArrowLeft}");
      await waitFor(() =>
        expect(said()).toHaveTextContent(/^23\. Nov\.: Neu 14, Kommt wieder: Kein Wert$/),
      );
      await waitFor(() =>
        expect(readout()).toHaveTextContent(/^23\. Nov\.14NeuKommt wiederKein Wert$/),
      );
    });
    await step("The table behind the chart tells the two apart", async () => {
      const cells = [...canvasElement.querySelectorAll("tbody tr")].map((row) =>
        [...row.querySelectorAll("td")].map((cell) => cell.textContent),
      );
      await expect(cells[2]).toEqual(["0", "0"]);
      await expect(cells[3]).toEqual(["Kein Wert", "Kein Wert"]);
      await expect(cells[6]).toEqual(["14", "Kein Wert"]);
    });
  },
};

// Parts that come and go: only the lower one, only the upper one, and either too thin to be seen.
const partWeeks = [
  { woche: "2026-10-12", neu: 120, wieder: 60 },
  { woche: "2026-10-19", neu: 180, wieder: 0 },
  { woche: "2026-10-26", neu: 90, wieder: 0 },
  { woche: "2026-11-02", neu: 0, wieder: 80 },
  { woche: "2026-11-09", neu: 1, wieder: 130 },
  { woche: "2026-11-16", neu: 140, wieder: 10 },
  { woche: "2026-11-23", neu: 160, wieder: 2 },
  { woche: "2026-11-30", neu: 210, wieder: 90 },
];

/**
 * A stack ends round, whichever part is on top, and a part of nought, or one no higher than the
 * gap, leaves neither a gap in the column nor one in the line at the foot.
 */
export const StackedTops: Story = {
  name: "Stacked, tops",
  parameters: { visual: { viewport: { width: 420, height: 260 }, motion: [] } },
  render: () => <EnquiryChart className="w-[21.25rem]" layout="stacked" data={partWeeks} />,
};

const sumOf = (key: "neu" | "wieder") => partWeeks.reduce((sum, week) => sum + week[key], 0);

/**
 * Without the legend (`legend={false}`), where the page names both series right over the chart, in
 * their colours and with their sums.
 */
export const WithoutLegend: Story = {
  name: "Without the legend",
  parameters: { visual: { viewport: { width: 420, height: 340 }, motion: [] } },
  render: () => (
    <Card className="w-[23rem] max-w-full">
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          {enquirySeries.map(({ key, label }, index) => (
            <Stat key={key}>
              <StatLabel mark={<SeriesSwatch color={index === 0 ? 1 : 2} />}>{label}</StatLabel>
              <StatValue>
                <RollingNumber value={sumOf(key)} />
              </StatValue>
            </Stat>
          ))}
        </div>
        <EnquiryChart layout="stacked" data={partWeeks} legend={false} />
      </div>
    </Card>
  ),
};
