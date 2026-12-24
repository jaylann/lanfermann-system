import {
  BarChart,
  BarList,
  Bullet,
  Dumbbell,
  Expectation,
  ExpectationRow,
  Funnel,
  HeatGrid,
  HeatLegend,
  Heatmap,
  heatStepBounds,
  heatStepColor,
  heatStepOf,
  OfHundred,
  RateChart,
  Sankey,
  SegmentedBar,
  Sparkline,
  TimeSeriesChart,
  Tracker,
  TrackRecord,
  Waterfall,
  weekByHour,
  WithinLimits,
  ZoneGrid,
} from "@lanfermann/ui";

/**
 * The charts as a server page hands them over: plain data across the line to the client parts,
 * and the `Sparkline` rendered on the server alone. Nothing here is a function, so it crosses
 * the boundary between server and client. `weekByHour` and the heat scale are plain functions
 * outside the client parts, so this Server Component calls them itself.
 */

const days = Array.from({ length: 30 }, (_, index) => {
  const date = new Date(2026, 9, 22 + index);
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  return {
    tag: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
    umsatz: (weekend ? 1200 : 3600) + ((index * 733) % 1400),
  };
});

/** The visits in one hour of one weekday, 0 for Monday: the working day of a joinery's website. */
function visitsAt(day: number, hour: number): number {
  if (hour < 7 || hour > 19) return 0;
  return (day > 4 ? 2 : 9) + ((day * 7 + hour * 5) % 9);
}

const hours = Array.from({ length: 24 }, (_, hour) => hour);
const visits = Array.from({ length: 7 }, (_, day) => hours.map((hour) => visitsAt(day, hour)));
// Seven rows of 24 counts, Monday first; the rows come back from the locale's first weekday.
const week = weekByHour(visits);

/** Offers sent on the same day, which are to bring more orders: the ninth of 28 days. */
const trial = {
  from: "2026-11-09",
  days: 28,
  expected: 0.12,
  chance: 0.07,
  measured: [-0.21, -0.08, 0.04, 0.12, 0.09, 0.11, 0.13, 0.1, 0.12],
};

/** Enquiries by district, for a figure of the page's own in the heat scale. */
const districts = [
  { name: "Rosenheim", value: 42 },
  { name: "Altötting", value: 26 },
  { name: "Traunstein", value: 17 },
  { name: "Miesbach", value: 9 },
  { name: "Ebersberg", value: 4 },
  { name: "Mühldorf", value: 0 },
];
const districtBounds = heatStepBounds(districts.map((district) => district.value));

export function Charts({ ground }: { ground: string }) {
  return (
    <div className="flex flex-col gap-8">
      <TimeSeriesChart
        label={`Umsatz pro Tag (${ground})`}
        variant="area"
        data={days}
        x="tag"
        series={[{ key: "umsatz", label: "Umsatz" }]}
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
        height={160}
      />
      <Sparkline data={days.map((day) => day.umsatz)} label="Umsatz der letzten 30 Tage" />
      {/* A series may name its colour; it crosses the line as plain data. */}
      <Sparkline
        data={days.map((day) => day.umsatz)}
        color={3}
        label="Umsatz der letzten 30 Tage, in der Farbe seiner Reihe"
      />
      <BarList
        aria-label={`Umsatz nach Kunde (${ground})`}
        data={[
          { name: "Gärtnerei Weiß", value: 18_640 },
          { name: "Schreinerei Mustermann", value: 14_280 },
          { name: "Bäckerei Kornprobst", value: 11_920 },
        ]}
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      />
      <BarChart
        label={`Angebote pro Quartal (${ground})`}
        height={140}
        data={[
          { quartal: "Q1", angebote: 52 },
          { quartal: "Q2", angebote: 61 },
          { quartal: "Q3", angebote: 48 },
          { quartal: "Q4", angebote: 70 },
        ]}
        x="quartal"
        series={[{ key: "angebote", label: "Angebote", color: 3 }]}
        step={25}
      />
      <SegmentedBar
        label={`Rechnungen nach Stand (${ground})`}
        data={[
          { name: "Bezahlt", value: 41_280, color: 5 },
          { name: "Offen", value: 12_940, color: 3 },
          { name: "Überfällig", value: 3_120, color: "muted" },
        ]}
      />
      <OfHundred
        value={11}
        of={860}
        noun="Karten"
        says={{ one: "wurde nicht abgeholt", other: "wurden nicht abgeholt" }}
      />
      <Tracker
        label={`Verfügbarkeit, letzte 30 Tage (${ground})`}
        data={days.map((day, index) => ({
          date: day.tag,
          status: index === 17 ? "warning" : "success",
        }))}
      />
      <Heatmap
        label={`Angebote pro Tag (${ground})`}
        data={days.map((day) => ({ date: day.tag, value: day.umsatz % 7 }))}
        unit={{ one: "Angebot", other: "Angebote" }}
      />
      <HeatGrid
        label={`Besuche nach Wochentag und Stunde (${ground})`}
        rows={week.rows}
        columns={week.columns}
        rowsLabel="Wochentag"
        unit={{ one: "Besuch", other: "Besuche" }}
        cellValues={false}
      />
      {/* A link and what a popover holds cross to the client part as markup. */}
      <ZoneGrid
        label={`Lieferanten nach Werk und Note (${ground})`}
        rowsLabel="Lieferant"
        valueLabel="Note"
        zones={[
          { key: "a", label: "Erste Wahl" },
          { key: "b", label: "Mit Auflagen" },
          { key: "none", label: "Nicht geprüft", none: true },
        ]}
        columns={[
          { key: "au", label: "AU", name: "Werk Augsburg" },
          { key: "ke", label: "KE", name: "Werk Kempten" },
        ]}
        rows={[
          {
            key: "beschlag",
            label: "Beschläge Aigner",
            cells: {
              au: { zone: "a", value: "A", href: "#aigner" },
              ke: { zone: "none", step: { label: "Audit planen", href: "#audit" } },
            },
          },
          {
            key: "glas",
            label: "Glas Obermeier",
            cells: {
              au: {
                zone: "b",
                value: "B",
                step: { label: "Auflage prüfen", content: <p>Der Nachweis läuft im März ab.</p> },
              },
            },
          },
        ]}
      />
      {/* A figure of the page's own in the same scale: the steps and their colours come from
          the library, the list says every value in words, and the legend is its key. */}
      <div className="flex flex-col gap-3">
        <ul
          aria-label={`Anfragen nach Landkreis (${ground})`}
          className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-fg-body"
        >
          {districts.map((district) => (
            <li key={district.name} className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-3 rounded-[3px]"
                style={{
                  backgroundColor: heatStepColor(heatStepOf(district.value, districtBounds)),
                }}
              />
              {district.name}: {district.value}
            </li>
          ))}
        </ul>
        <HeatLegend />
      </div>
      <Funnel
        aria-label={`Vom Angebot zum Auftrag (${ground})`}
        data={[
          { name: "Angebot erstellt", value: 124 },
          { name: "Angebot gesendet", value: 108 },
          { name: "Angebot angenommen", value: 38 },
        ]}
      />
      <Bullet
        aria-label={`Ziele (${ground})`}
        data={[{ name: "Umsatz im November", value: 38_400, target: 50_000 }]}
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      />
      <WithinLimits
        aria-label={`Lieferungen im November (${ground})`}
        sources={["Erwartet", "Erreicht"]}
        data={[
          {
            name: "Antwort auf Anfragen",
            other: 5,
            value: 11,
            limits: { good: { to: 8 }, fair: { to: 16 } },
            format: { style: "unit", unit: "hour" },
          },
          {
            name: "Pünktlich zugestellt",
            other: 0.98,
            value: 0.966,
            limits: { good: { from: 0.94 }, fair: { from: 0.88 } },
            max: 1,
            format: { style: "percent", maximumFractionDigits: 1 },
          },
        ]}
      />
      <TrackRecord
        label={`Was zusätzliche Gäste brachte (${ground})`}
        chance={[-12, 12]}
        unit={{ one: "Gast", other: "Gäste" }}
        data={[
          {
            name: "Aushang am Bahnhof",
            tries: [
              { name: "Aushang im März", value: 31 },
              { name: "Aushang im Juni", value: 24 },
              { name: "Aushang im August", value: 7 },
              { name: "Aushang im Oktober", value: 38 },
            ],
          },
          {
            name: "Anzeige im Gemeindeblatt",
            tries: [
              { name: "Ausgabe Mai", value: -4 },
              { name: "Ausgabe Juli", value: 9 },
              { name: "Ausgabe September", value: -15 },
              { name: "Ausgabe November", value: 18, incomplete: true },
            ],
          },
        ]}
      />
      <Expectation label={`Angebote am selben Tag (${ground})`} today="2026-11-17" {...trial} />
      <ExpectationRow {...trial} />
      <Waterfall
        label={`Ergebnis im November (${ground})`}
        height={140}
        data={[
          { name: "Einnahmen", value: 48_200 },
          { name: "Material", value: -14_800 },
          { name: "Ergebnis", value: 0, kind: "total" },
        ]}
      />
      <Dumbbell
        label={`Stundensätze (${ground})`}
        labels={["2025", "2026"]}
        data={[
          { name: "Beratung", from: 95, to: 105 },
          { name: "Wartung", from: 75, to: 75 },
        ]}
      />
      <RateChart
        label={`Bestellquote (${ground})`}
        of="Besuchen"
        height={180}
        data={[
          { from: "2026-08-01", part: 41, whole: 610 },
          { from: "2026-09-01", part: 52, whole: 730 },
          { from: "2026-10-01", part: 118, whole: 980 },
          { from: "2026-11-01", part: 38, whole: 560 },
        ]}
      />
      <Sankey
        label={`Wohin die Einnahmen im November gehen (${ground})`}
        height={220}
        links={[
          { from: "Websites", to: "Einnahmen", value: 31_400 },
          { from: "Wartung", to: "Einnahmen", value: 16_800 },
          { from: "Einnahmen", to: "Material", value: 14_800 },
          { from: "Einnahmen", to: "Löhne", value: 21_600 },
          { from: "Einnahmen", to: "Ergebnis", value: 11_800 },
        ]}
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      />
    </div>
  );
}
