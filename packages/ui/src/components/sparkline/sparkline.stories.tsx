import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card } from "@/components/card/card";
import { Stat, StatChange, StatGroup, StatLabel, StatValue } from "@/components/stat/stat";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import {
  costServices,
  revenueDays,
  serviceCostDays,
  visitDays,
} from "@/components/time-series-chart/story-data";

import { Sparkline, type SparklineProps } from "./sparkline";
import {
  type AgainstUsual,
  bloodPressure,
  cutOut,
  entries,
  hardest,
  room,
  turned,
} from "./story-data";

const meta = {
  title: "Components/Sparkline",
  component: Sparkline,
  parameters: { layout: "padded", visual: { viewport: { width: 560, height: 260 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const revenue = revenueDays().map((day) => day.umsatz);
const visits = visitDays();

/** The way a figure came, under it: on the dashboard's row of figures. */
export const InAStat: Story = {
  name: "In a stat",
  parameters: { visual: { viewport: { width: 980, height: 240 } } },
  render: () => (
    <Card className="w-[56rem] max-w-full">
      <StatGroup>
        <Stat>
          <StatLabel>Umsatz im November</StatLabel>
          <StatValue>117.074 €</StatValue>
          <StatChange trend="up" tone="positive" context="gegenüber dem Vormonat">
            +18 %
          </StatChange>
          <Sparkline data={revenue} variant="area" label="Umsatz der letzten 30 Tage, steigend" />
        </Stat>
        <Stat>
          <StatLabel>Besuche</StatLabel>
          <StatValue>48.212</StatValue>
          <StatChange trend="up" tone="positive" context="gegenüber dem Vormonat">
            +6 %
          </StatChange>
          <Sparkline
            data={visits.map((day) => day.suche + day.direkt + day.empfehlung)}
            label="Besuche der letzten 30 Tage, leicht steigend"
          />
        </Stat>
        <Stat>
          <StatLabel>Newsletter-Klicks</StatLabel>
          <StatValue>4.921</StatValue>
          <StatChange trend="flat" context="wie im Vormonat">
            ±0 %
          </StatChange>
          <Sparkline
            data={visits.map((day) => day.newsletter)}
            tone="muted"
            label="Newsletter-Klicks der letzten 30 Tage, gleichbleibend mit Spitzen am Dienstag"
          />
        </Stat>
      </StatGroup>
    </Card>
  ),
};

const pages = [
  { seite: "/angebote", aufrufe: 12_840, verlauf: visits.map((day) => day.suche) },
  { seite: "/preise", aufrufe: 6_212, verlauf: visits.map((day) => day.direkt) },
  { seite: "/kontakt", aufrufe: 2_904, verlauf: visits.map((day) => day.empfehlung) },
  {
    seite: "/blog/werkstatt-digital",
    aufrufe: 1_377,
    verlauf: visits.map((day) => day.newsletter),
  },
];

/** A trend per row, in a column of its own beside the figure. */
export const InATable: Story = {
  name: "In a table",
  parameters: { visual: { viewport: { width: 640, height: 300 } } },
  render: () => (
    <Table aria-label="Meistbesuchte Seiten" className="w-[36rem] max-w-full">
      <TableHeader>
        <TableRow>
          <TableHead>Seite</TableHead>
          <TableHead numeric>Aufrufe</TableHead>
          <TableHead className="w-32">Letzte 30 Tage</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {pages.map((page) => (
          <TableRow key={page.seite}>
            <TableCell>{page.seite}</TableCell>
            <TableCell numeric>{page.aufrufe.toLocaleString("de-DE")}</TableCell>
            <TableCell>
              <Sparkline data={page.verlauf} height={20} end={false} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

const serviceDays = serviceCostDays(30);

/**
 * A trend in the colour of what it is about: each service's line wears the series colour its
 * bars and parts wear on the same page, the remainder the grey. `color` wins over `tone`.
 */
export const NamedColours: Story = {
  name: "Named colours",
  parameters: { visual: { viewport: { width: 640, height: 280 } } },
  render: () => (
    <Table aria-label="Kosten nach Dienst" className="w-[36rem] max-w-full">
      <TableHeader>
        <TableRow>
          <TableHead>Dienst</TableHead>
          <TableHead numeric>November</TableHead>
          <TableHead className="w-40">Letzte 30 Tage</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {costServices.map((service) => (
          <TableRow key={service.key}>
            <TableCell>{service.label}</TableCell>
            <TableCell numeric>
              {serviceDays
                .reduce((sum, day) => sum + day[service.key], 0)
                .toLocaleString("de-DE", { style: "currency", currency: "USD" })}
            </TableCell>
            <TableCell>
              <Sparkline
                data={serviceDays.map((day) => day[service.key])}
                color={service.color}
                variant="area"
                height={24}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

/** The three tones, as a line and with its wash. */
export const Tones: Story = {
  parameters: { visual: { viewport: { width: 760, height: 220 } } },
  render: () => (
    <div className="grid w-[44rem] max-w-full grid-cols-3 gap-8">
      {(["neutral", "accent", "muted"] as const).map((tone) => (
        <div key={tone} className="flex flex-col gap-6">
          <Sparkline data={revenue} tone={tone} />
          <Sparkline data={revenue} tone={tone} variant="area" />
        </div>
      ))}
    </div>
  ),
};

/** A curve as a row has it, under what it shows. */
function Shape({ name, ...props }: SparklineProps & { name: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-fg-muted">{name}</p>
      <Sparkline height={37} className="w-26" {...props} />
    </div>
  );
}

const of = (key: string): AgainstUsual => {
  const { data, usual, stretch } = [...entries, ...hardest].find((entry) => entry.key === key)!;
  return { data, usual, stretch };
};

/** A shop's week with a closed weekend. */
const open = [8, 8, 8, 8, 8, 0, 0];

/** One week that stood out, between two that were as usual. */
const week = (usual: readonly number[], counted: number | readonly number[]): AgainstUsual => ({
  data: [
    ...usual,
    ...usual.map((_, day) => (typeof counted === "number" ? counted : counted[day]!)),
    ...usual,
  ],
  usual: [...usual, ...usual, ...usual],
  stretch: { from: 7, to: 13 },
});

/**
 * What shape a rise or a fall had. The usual is a straight grey line, and only what stood out
 * leaves it. The days that lead into it and out of it are grey: chance explains them.
 */
export const AgainstTheUsual: Story = {
  name: "Against the usual",
  parameters: { visual: { viewport: { width: 720, height: 340 } } },
  render: () => (
    <div className="grid w-[42rem] max-w-full grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
      <Shape name="Kam und ging" {...of("turmuhr")} />
      <Shape name="Ein Tag" {...of("nacht")} />
      <Shape name="Hielt an" {...of("glas")} />
      <Shape name="Zwei Spitzen" {...of("august")} />
      <Shape name="Ein kleiner Rückgang" {...of("november")} />
      <Shape name="Bis auf null" {...of("sperrung")} />
      <Shape name="Aus einem Anstieg" {...cutOut} />
      <Shape name="Erst mehr, dann weniger" {...turned} />
      <Shape name="Wird noch gezählt" {...of("ferien")} incomplete={{ last: 2 }} />
      <Shape name="Zwei Tage fehlen" {...of("pfingsten")} />
      <Shape name="Ein Tag allein" {...of("alone")} />
      <Shape name="Kein Vergleich" {...of("neu")} incomplete />
    </div>
  ),
};

/**
 * `reach` says how far from its usual a day has to be to fill the height. Without it that is as
 * much as the usual itself, which is flat for a figure that never doubles. The same `reach` for
 * two curves puts them on one scale.
 */
export const Reach: Story = {
  parameters: { visual: { viewport: { width: 600, height: 340 } } },
  render: () => (
    <div className="grid w-[34rem] max-w-full grid-cols-2 gap-x-8 gap-y-6">
      <Shape name="Blutdruck, üblich 130" {...bloodPressure} better="less" />
      <Shape name="20 füllen die Höhe" {...bloodPressure} better="less" reach={20} />
      <Shape name="Raum in °C, üblich 21" {...room} />
      <Shape name="5 füllen die Höhe" {...room} reach={5} />
      <Shape name="Fernsehbeitrag, höchstens 580 mehr" {...of("turmuhr")} reach={600} />
      <Shape name="Lange Nacht, 155 mehr" {...of("nacht")} reach={600} />
    </div>
  ),
};

/**
 * Of a handful a day, a rise is drawn in amounts: five every day stays one broad rise, whatever each
 * weekday usually has, and a day that is usually closed changes nothing about the others. A fall
 * stays a share, so nothing at all is as deep on every day.
 */
export const SmallNumbers: Story = {
  name: "Small numbers",
  parameters: { visual: { viewport: { width: 720, height: 230 } } },
  render: () => (
    <div className="grid w-[42rem] max-w-full grid-cols-3 gap-x-8 gap-y-6">
      <Shape name="Üblich 1 bis 3, jeden Tag 5" {...week([1, 1, 2, 1, 1, 3, 1], 5)} />
      <Shape name="Montags üblich 0" {...week([0, 1, 2, 1, 1, 3, 1], 5)} />
      <Shape name="Kein einziger" {...week([1, 1, 2, 1, 1, 3, 1], 0)} />
      <Shape name="Üblich 8, fünf Tage 11" {...week(open, [11, 11, 11, 11, 11, 0, 0])} />
      <Shape name="Und sonntags einer" {...week(open, [11, 11, 11, 11, 11, 0, 1])} />
      <Shape name="Sonntags geöffnet" {...week([60, 60, 60, 60, 60, 60, 0], 90)} />
    </div>
  ),
};

/** Which side is good news, in both sets of colours. Where neither is, the line is ink. */
export const Better: Story = {
  name: "Good and bad news",
  parameters: { visual: { viewport: { width: 720, height: 230 } } },
  render: () => (
    <div className="grid w-[42rem] max-w-full grid-cols-3 gap-x-8 gap-y-6">
      <Shape name="Mehr ist gut" {...turned} />
      <Shape name="Weniger ist gut" {...turned} better="less" />
      <Shape name="Weder noch" {...turned} better="neither" />
      <Shape name="In Indigo" {...turned} colors="accent" />
      <Shape name="Indigo, weniger ist gut" {...turned} colors="accent" better="less" />
      <Shape name="Mit dem letzten Tag" {...of("ferien")} colors="accent" end />
    </div>
  ),
};

/** As wide as a panel: the line leaves its level and comes back without a kink. */
export const Wide: Story = {
  parameters: { visual: { viewport: { width: 1100, height: 460 } } },
  render: () => (
    <div className="flex w-[64rem] max-w-full flex-col gap-8">
      <Sparkline
        {...cutOut}
        height={160}
        label="Besuche an 21 Tagen, sechs davon weit über den üblichen 41"
      />
      <Sparkline
        {...turned}
        height={160}
        label="Besuche an 21 Tagen, erst drei Tage über und dann vier unter den üblichen 60"
      />
    </div>
  ),
};
