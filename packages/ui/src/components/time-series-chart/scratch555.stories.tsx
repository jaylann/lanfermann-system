import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card } from "@/components/card/card";

import { websiteDays } from "./story-data";
import { TimeSeriesChart, type TimeSeriesChartMarker } from "./time-series-chart";
import { TimeSeriesChartGroup } from "./time-series-chart-group";

type Args = {
  height: number;
  head: "one" | "two" | "three" | "series";
  middle: "data" | "empty" | "unknown";
  spans: string;
  card: boolean;
  width: number;
  look: "ground" | "edges" | "bar";
};
const { search, loadTime } = websiteDays();
const names = {
  one: ["Klicks", "Position", "Ansichten", "Ladezeit"],
  two: ["Klicks aus der Suche heraus", "Position", "Ansichten je Besuch", "Ladezeit"],
  three: [
    "Klicks aus der Suche auf die Startseite und das Sortiment",
    "Position",
    "Ansichten der Angebote je Besuch im ganzen November",
    "Ladezeit der Startseite auf dem Telefon",
  ],
  series: ["Klicks", "Position", "Ansichten", "Ladezeit"],
};
const no = { flag: false } as object;
const sets: Record<string, TimeSeriesChartMarker[]> = {
  gap: [
    { at: "2026-11-10", label: "Neue Startseite online" },
    { at: "2026-11-15", until: "2026-11-22", label: "Aktion" },
  ],
  flagless: [
    { at: "2026-11-02", label: "Newsletter verschickt" },
    { at: "2026-11-10", label: "Neue Startseite online", tone: 1 },
    { at: "2026-11-15", until: "2026-11-24", label: "Zeitraum der Auswertung", quiet: true, ...no },
    { at: "2026-11-18", label: "Bericht im Stadtanzeiger" },
  ],
  plain: [
    { at: "2026-11-10", label: "Neue Startseite online", tone: 1 },
    { at: "2026-11-15", until: "2026-11-24", label: "Zeitraum der Auswertung", ...no },
  ],
  ringed: [
    { at: "2026-11-02", label: "Newsletter verschickt" },
    { at: "2026-11-10", label: "Neue Startseite online", tone: 1 },
    { at: "2026-11-15", until: "2026-11-24", label: "Zeitraum der Auswertung", quiet: true },
    { at: "2026-11-18", label: "Bericht im Stadtanzeiger" },
  ],
  many: [
    { at: "2026-10-20", until: "2026-11-03", label: "Zeitraum davor", quiet: true, ...no },
    { at: "2026-11-06", until: "2026-11-06", label: "Ein Tag", quiet: true, ...no },
    { at: "2026-11-09", until: "2026-11-15", label: "Aktion", tone: 1 },
    { at: "2026-11-13", until: "2026-11-20", label: "Zeitraum", quiet: true, ...no },
    { at: "2026-11-17", until: "2026-11-23", label: "Zweiter Zeitraum", quiet: true, ...no },
    { at: "2026-11-26", until: "2026-12-24", label: "Zeitraum danach", ...no },
    { at: "2026-11-27", label: "Bericht im Stadtanzeiger" },
  ],
};

const span = '[data-slot="time-series-chart-span"][data-flagless]';
const looks = {
  ground: "",
  edges: `${span}::after{content:"";position:absolute;inset:0;border:0 solid var(--marker-ink);border-inline-width:1px;opacity:.3}
${span}[data-quiet]::after{opacity:.18}
${span}[data-cut~="start"]::after{border-left:0}
${span}[data-cut~="end"]::after{border-right:0}`,
  bar: `${span}::after{content:"";position:absolute;inset-inline:0;top:calc(var(--group-flag, 10px) * -1);height:calc(var(--group-flag, 10px) / 5);translate:0 -50%;border-radius:1px;background:var(--marker-ink);opacity:.5}
${span}[data-quiet]::after{opacity:.35}`,
};
const Look = ({ look }: { look: Args["look"] }) => <style>{looks[look]}</style>;

const meta = {
  title: "Scratch/555",
  parameters: { layout: "padded", visual: { viewport: { width: 1000, height: 560 } } },
  args: {
    height: 44,
    head: "one",
    middle: "data",
    spans: "gap",
    card: true,
    width: 0,
    look: "ground",
  },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Matrix: Story = {
  render: ({ height, head, middle, spans, card, width, look }) => {
    const [a, b, c, d] = names[head];
    const rows = middle === "empty" ? [] : middle === "unknown" ? search.slice(0, 1) : search;
    const group = (
      <TimeSeriesChartGroup label="Website im November" markers={sets[spans]} height={height}>
        <TimeSeriesChart
          label={a!}
          data={search}
          x="tag"
          series={[{ key: "klicks", label: "Klicks" }]}
        />
        <TimeSeriesChart
          label={b!}
          data={rows}
          x="tag"
          series={
            head === "series"
              ? [
                  { key: "position", label: "Handy" },
                  { key: "klicks", label: "Rechner" },
                ]
              : [{ key: "position", label: "Position" }]
          }
        />
        <TimeSeriesChart
          label={c!}
          data={search}
          x="tag"
          series={[{ key: "impressionen", label: "Ansichten" }]}
        />
        <TimeSeriesChart
          label={d!}
          data={loadTime}
          x="tag"
          series={[{ key: "ladezeit", label: "Ladezeit" }]}
        />
      </TimeSeriesChartGroup>
    );
    return (
      <div style={width ? { width } : undefined}>
        <Look look={look} />
        {card ? <Card className="px-5 py-4">{group}</Card> : group}
      </div>
    );
  },
};

export const Single: Story = {
  args: { spans: "many", height: 240 },
  render: ({ spans, height, card, look }) => {
    const chart = (
      <TimeSeriesChart
        label="Klicks aus der Suche"
        data={search}
        x="tag"
        height={height}
        markers={sets[spans]}
        series={[{ key: "klicks", label: "Klicks" }]}
      />
    );
    return (
      <>
        <Look look={look} />
        {card ? <Card className="px-5 py-4">{chart}</Card> : chart}
      </>
    );
  },
};
