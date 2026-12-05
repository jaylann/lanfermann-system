import "./story-forced-charts.css";

import { BarChart } from "@/components/bar-chart/bar-chart";
import { HeatGrid } from "@/components/heat-grid/heat-grid";
import { cohortColumns, cohortRows } from "@/components/heat-grid/story-data";
import { SegmentedBar } from "@/components/segmented-bar/segmented-bar";
import { revenueDays } from "@/components/time-series-chart/story-data";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";

import { DecisionBoard, type DecisionCell, type DecisionOption } from "./story-decision-board";

/**
 * PR #194: which system colour a chart mark takes in forced colours. On stage a contrast theme
 * paints every fill in Canvas, so a `BarChart` shows its axes and no bar and a `HeatGrid` no
 * cell. A is the PR's rule (`internal/chart/forced-colors.ts` on its branch); B and C are the
 * two other ways a chart could take the system's palette. All three are drawn on stage's charts
 * by `story-forced-charts.css`, inside the frame's forced-colours emulation.
 *
 * The read state cannot be set from outside a chart, so the cells draw it on a fixed place:
 * October in the bar chart and the cell „2. Nov., Tag 2“ in the heat grid.
 */
const options: DecisionOption[] = [
  {
    letter: "A",
    name: "Farbe nach Aufgabe",
    note: "Eine Reihe in Textfarbe, Vergleich und Raster in Grau, das Gelesene in Hervorhebung; mehrere Reihen behalten ihre Farben mit 1 px Kante.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Nur Text und Grund",
    note: "Keine eigene Farbe bleibt: Vergleich als dünne Linie, Teile durch Muster, Wärmestufen als Abstufung der Textfarbe, das Gelesene gefüllt.",
  },
  {
    letter: "C",
    name: "Marken wie Auswahl",
    note: "Eine Reihe in Hervorhebung wie die Füllung eines Fortschritts, Vergleich in Grau, das Gelesene mit Ring in Textfarbe; mehrere wie A.",
  },
];

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const share = { style: "percent", maximumFractionDigits: 0 } as const;

const months = [
  { monat: "Juni", umsatz: 18_400 },
  { monat: "Juli", umsatz: 21_900 },
  { monat: "Aug.", umsatz: 16_200 },
  { monat: "Sept.", umsatz: 24_800 },
  { monat: "Okt.", umsatz: 27_300 },
  { monat: "Nov.", umsatz: 22_600 },
];

const revenue = revenueDays();

const invoices = [
  { name: "Bezahlt", value: 41_280 },
  { name: "Offen", value: 12_940 },
  { name: "Überfällig", value: 3_120 },
];

// Four days of first visits and the first five days after: small enough for a third of the row.
const cohorts = cohortRows()
  .slice(0, 4)
  .map(({ key, label, name, values }) => ({ key, label, name, values }));
const days = cohortColumns.slice(0, 5);

function Cell({ label }: DecisionCell) {
  return (
    <div className="flex flex-col gap-6">
      <BarChart
        label={`Umsatz pro Monat, ${label}`}
        data={months}
        x="monat"
        series={[{ key: "umsatz", label: "Umsatz" }]}
        format={euro}
        height={88}
        readout={false}
        drawIn={false}
      />
      <TimeSeriesChart
        label={`Umsatz pro Tag mit dem Vormonat, ${label}`}
        data={revenue}
        x="tag"
        series={[
          { key: "umsatz", label: "November" },
          { key: "vormonat", label: "Oktober", kind: "comparison" },
        ]}
        format={euro}
        height={72}
        readout={false}
        drawIn={false}
      />
      <SegmentedBar
        label={`Rechnungen nach Stand, ${label}`}
        data={invoices}
        format={euro}
        drawIn={false}
      />
      <HeatGrid
        label={`Wiederkehrende Besucher, ${label}`}
        rows={cohorts}
        columns={days}
        rowsLabel="Erster Besuch"
        summary="Im Schnitt kam ein Drittel nach einem Tag wieder."
        unit={{ one: "Besucher", other: "Besucher" }}
        format={share}
        drawIn={false}
      />
    </div>
  );
}

export function ForcedChartsBoard() {
  return (
    <DecisionBoard
      decision="forced-charts"
      source="kit#194 (PR)"
      question="Welche Systemfarbe nimmt eine Marke im Diagramm bei erzwungenen Farben an?"
      hint="Auf stage zeigt ein Balkendiagramm dort nur seine Achsen und ein Wärmeraster keine Zelle. Gelesen gezeichnet sind der Oktober und die Zelle 2. Nov., Tag 2."
      options={options}
      scopes={["forced-dark", "forced-light"]}
      cellClassName="p-4"
    >
      {(cell) => <Cell {...cell} />}
    </DecisionBoard>
  );
}

export const forcedChartsParameters = {
  layout: "padded",
  visual: { viewport: { width: 1290, height: 1400 }, grounds: ["paper"] },
};
