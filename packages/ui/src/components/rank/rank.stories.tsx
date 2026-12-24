import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Ground } from "@/components/ground/ground";
import { Heading } from "@/components/heading/heading";
import { Stat, StatLabel, StatValue } from "@/components/stat/stat";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import { LocaleProvider } from "@/locale/locale";

import { Rank, type RankProps } from "./rank";
import { rankSizes } from "./rank-layout";

const meta = {
  title: "Components/Rank",
  component: Rank,
  args: { place: 6.4, of: 10, reach: [1, 4] },
  parameters: { layout: "padded", visual: { viewport: { width: 520, height: 320 } } },
} satisfies Meta<typeof Rank>;

export default meta;
type Story = StoryObj<typeof meta>;

/** What a card is about: who stands there, how far up they could get and what it would bring. */
export const Default: Story = {
  args: {
    size: "lg",
    name: "Badezimmer fliesen lassen: Kosten pro Quadratmeter",
    detail: "Ratgeber, zuletzt überarbeitet im Mai",
    reachDetail: "dort stehen unsere anderen Ratgeber",
  },
  render: (args) => (
    <Card className="w-[29rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          Platz in der Suche
        </Heading>
      </CardBar>
      <CardContent className="px-5">
        <Rank {...args} />
      </CardContent>
    </Card>
  ),
};

/** The same place at the three sizes. */
export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 520, height: 360 } } },
  render: (args) => (
    <div className="flex w-96 max-w-full flex-col items-start gap-8">
      <Rank {...args} size="lg" />
      <Rank {...args} size="md" />
      <Rank {...args} size="sm" />
    </div>
  ),
};

const SONGS: (RankProps & { title: string; votes: string })[] = [
  {
    title: "„Nebel am Inn“ läuft ab Montag auch am Vormittag",
    place: 9,
    of: 10,
    reach: 4,
    votes: "Es fehlen 60 Stimmen",
  },
  {
    title: "„Letzter Bus“ hält sich in der dritten Woche",
    place: 3,
    of: 10,
    reach: 2,
    votes: "Es fehlen 15 Stimmen",
  },
  {
    title: "„Halbe Stunde Regen“ braucht noch einmal die Bühne im Hof",
    place: 27,
    of: 10,
    reach: 10,
    votes: "Es fehlen 210 Stimmen",
  },
];

/** `md` under a title that leads: songs in a top ten, the last of them far past it. */
export const InACard: Story = {
  name: "In a card",
  parameters: { visual: { viewport: { width: 1080, height: 280 } } },
  render: () => (
    <div className="grid grid-cols-3 gap-6 max-md:grid-cols-1">
      {SONGS.map(({ title, votes, ...rank }) => (
        <Card key={title}>
          <CardContent className="flex h-full flex-col justify-between gap-5">
            <p className="text-base text-fg">{title}</p>
            <Rank {...rank} />
            <p className="text-sm text-fg-muted">{votes}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  ),
};

type Row = Pick<RankProps, "place" | "of" | "reach" | "reachLabel"> & { name: string };

const SEARCHES: Row[] = [
  { name: "Fliesen schneiden ohne Maschine", place: 7.9, of: 10, reach: 4 },
  { name: "Terrassenplatten auf Splitt verlegen", place: 1, of: 10 },
  { name: "Silikonfuge entfernen", place: 1.4, of: 10, reach: 1 },
  { name: "Fliesenkleber ohne Grundierung", place: 3.6, of: 10, reach: 3 },
  { name: "Abschlussprofil Dusche", place: 27, of: 10, reach: 9 },
  { name: "Fliesenleger Meisterbetrieb", place: "beyond", of: 10 },
  { name: "Mosaik Pool", place: null, of: 10 },
];

function Ranks({
  label,
  head,
  place = "Platz, erreichbar",
  rows,
}: {
  label: string;
  head: string;
  place?: string;
  rows: Row[];
}) {
  return (
    <Table aria-label={label}>
      <TableHeader>
        <TableRow>
          <TableHead>{head}</TableHead>
          <TableHead className="w-48">{place}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ name, ...rank }) => (
          <TableRow key={name}>
            <TableCell>{name}</TableCell>
            <TableCell>
              <Rank {...rank} size="sm" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * The places stand on one line down the column, whatever else a row draws. A disc less than a place
 * behind its goal stands right beside the ring, and its number says how near it is.
 */
export const InATable: Story = {
  name: "In a table",
  parameters: { visual: { viewport: { width: 560, height: 380 } } },
  render: () => (
    <Card>
      <Ranks label="Suchen" head="Suche" rows={SEARCHES} />
    </Card>
  ),
};

const STANDINGS: (RankProps & { say: string })[] = [
  { say: "Der erste", place: 1, of: 10 },
  { say: "Fast der erste", place: 1.4, of: 10, reach: 1 },
  { say: "Dicht am Ziel", place: 3.6, of: 10, reach: 3 },
  { say: "Schon mitten in der Spanne", place: 3, of: 10, reach: [1, 5] },
  { say: "Der letzte", place: 10, of: 10, reach: 7 },
  { say: "Weit dahinter", place: 27, of: 10, reach: 9 },
  { say: "Ziel hinter der Liste", place: 63, of: 10, reach: 22 },
  { say: "Nur bekannt, dass dahinter", place: "beyond", of: 10, reach: [8, 10] },
  { say: "Nicht auf der Liste", place: "beyond", of: 10 },
  { say: "Unbekannt", place: null, of: 10 },
];

const FIELDS: (RankProps & { say: string })[] = [
  { say: "Allein", place: 1, of: 1 },
  { say: "Zu zweit", place: 2, of: 2, reach: 1 },
  { say: "Fünf Gebote", place: 4, of: 5, reach: [2, 3] },
  { say: "14 Vereine", place: 13, of: 14, reach: 11 },
  { say: "28 in der Klasse", place: 9, of: 28, reach: [3, 6] },
  { say: "60 auf der Warteliste", place: 11, of: 60, reach: 10 },
  { say: "340 im Ziel", place: 212, of: 340, reach: [100, 150] },
  { say: "4.200 im Marathon", place: 1318, of: 4200, reach: 1000 },
];

function Board({ rows }: { rows: (RankProps & { say: string })[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-5">
      {rows.map(({ say, ...rank }) => (
        <Card key={say}>
          <CardContent className="flex flex-col items-start gap-6">
            <p className="text-sm text-fg-muted">{say}</p>
            <Rank {...rank} size="sm" />
            <Rank {...rank} size="md" />
            <Rank {...rank} size="lg" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** Everywhere one can stand among ten, at the three sizes. */
export const Standings: Story = {
  parameters: { visual: { viewport: { width: 1080, height: 1500 } } },
  render: () => <Board rows={STANDINGS} />,
};

/** From one place to thousands: a dot for each while they fit, then one for every fifth or tenth. */
export const Fields: Story = {
  parameters: { visual: { viewport: { width: 1080, height: 1200 } } },
  render: () => <Board rows={FIELDS} />,
};

const NEAR: (RankProps & { say: string })[] = [
  { say: "Kurz hinter dem ersten", place: 1.4, of: 10, reach: 1 },
  { say: "Fast gleichauf", place: 3.1, of: 10, reach: 3 },
  { say: "Dicht dahinter", place: 3.6, of: 10, reach: 3 },
  { say: "Dicht hinter einer Spanne", place: 3.6, of: 10, reach: [1, 3] },
  { say: "Vor dem letzten", place: 9.4, of: 10, reach: 9 },
  { say: "Fast der letzte", place: 9.7, of: 10, reach: 9 },
  { say: "Kurz dahinter von 28", place: 12.5, of: 28, reach: 12 },
  { say: "Der vorletzte von 60", place: 59, of: 60, reach: 58 },
  { say: "Spanne kurz vor dem Ende", place: 27.4, of: 28, reach: [26, 27] },
];

/**
 * Less than a place away there is no room for an arrow: the ring stands whole beside our disc, at
 * either end as well, so that there is something within reach is seen.
 */
export const JustAhead: Story = {
  name: "Just ahead",
  parameters: { visual: { viewport: { width: 1080, height: 1100 } } },
  render: () => <Board rows={NEAR} />,
};

const ELSEWHERE: { title: string; head: string; column?: string; one: RankProps; rows: Row[] }[] = [
  {
    title: "Kreisliga, 14. Spieltag",
    head: "Verein",
    one: {
      place: 4,
      of: 14,
      reach: 2,
      name: "SV Oberwiesen",
      detail: "27 Punkte",
      reachDetail: "Aufstieg, 32 Punkte",
    },
    rows: [
      { name: "SV Oberwiesen", place: 4, of: 14, reach: 2 },
      { name: "TSV Seebach II", place: 13, of: 14, reach: 11 },
    ],
  },
  {
    title: "Angebote für das Vordach",
    head: "Betrieb",
    one: {
      place: 3,
      of: 7,
      reach: 1,
      name: "Metallbau Hintermeier",
      detail: "9.400 €",
      reachDetail: "unter 8.900 €",
    },
    rows: [
      { name: "Metallbau Hintermeier", place: 3, of: 7, reach: 1 },
      { name: "Schlosserei Brandl", place: 7, of: 7 },
    ],
  },
  {
    title: "Warteliste Kita Sonnenhang",
    head: "Kind",
    column: "Platz, Aufnahme",
    one: {
      place: 38,
      of: 60,
      reach: 10,
      name: "Emil",
      detail: "angemeldet im März",
      reachLabel: "Bis Platz 10 aufgenommen",
      reachDetail: "Stand August",
    },
    rows: [
      { name: "Emil", place: 38, of: 60, reach: 10, reachLabel: "bis Platz 10 aufgenommen" },
      { name: "Leni", place: 11, of: 60, reach: 10, reachLabel: "bis Platz 10 aufgenommen" },
    ],
  },
  {
    title: "Mathematik, Klasse 9b",
    head: "Kind",
    one: {
      place: 9,
      of: 28,
      reach: [3, 6],
      name: "Franziska",
      detail: "Note 2,3",
      reachDetail: "ab Note 1,8",
    },
    rows: [
      { name: "Franziska", place: 9, of: 28, reach: [3, 6] },
      { name: "Jonas", place: 1, of: 28 },
    ],
  },
];

/** A league, offers for a job, a waiting list and a class: a card for one of them, a table for some. */
export const Uses: Story = {
  parameters: { visual: { viewport: { width: 1080, height: 860 } } },
  render: () => (
    <div className="grid grid-cols-2 items-start gap-6 max-md:grid-cols-1">
      {ELSEWHERE.map(({ title, head, column, one, rows }) => (
        <Card key={title}>
          <CardBar>
            <Heading level={2} size="label">
              {title}
            </Heading>
          </CardBar>
          <CardContent className="px-5">
            <Rank {...one} size="lg" />
          </CardContent>
          <Ranks label={title} head={head} place={column} rows={rows} />
        </Card>
      ))}
    </div>
  ),
};

/** Under a figure that says the place already the drawing stands without a number of its own. */
export const UnderAFigure: Story = {
  name: "Under a figure",
  parameters: { visual: { viewport: { width: 420, height: 220 } } },
  render: () => (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <Stat>
          <StatLabel>Mittlerer Platz im November</StatLabel>
          <StatValue>4,8</StatValue>
        </Stat>
        <Rank place={4.8} of={10} reach={2} value={false} />
      </CardContent>
    </Card>
  ),
};

const LINES = [
  { say: "Ausleihen je Einwohner", place: 7, of: 12, reach: 3 },
  { say: "Öffnungsstunden am Abend", place: 11, of: 12, reach: 9 },
  { say: "Neue Bücher im Jahr", place: 2, of: 12 },
];

/** Without its number, where the line says the place in words of its own. */
export const InALine: Story = {
  name: "In a line",
  parameters: { visual: { viewport: { width: 640, height: 200 } } },
  render: () => (
    <Card>
      <ul className="divide-y divide-hairline">
        {LINES.map(({ say, ...rank }) => (
          <li
            key={say}
            className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5 text-control"
          >
            <span className="min-w-0 flex-1 text-fg-body max-sm:basis-full">{say}</span>
            <Rank size="sm" value={false} {...rank} />
            <span className="w-24 text-sm text-fg-muted" aria-hidden>
              Platz {rank.place} von {rank.of}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  ),
};

/**
 * A place nobody knows, where the page would write the number: the part says so itself, and the
 * rows under it keep their column.
 */
export const NotKnown: Story = {
  name: "Not known",
  parameters: { visual: { viewport: { width: 640, height: 420 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      <Card>
        <ul className="divide-y divide-hairline">
          {[
            { say: "Ausleihen je Einwohner", place: 7, reach: 3 },
            { say: "Besuche im Lesesaal", place: null },
            { say: "Neue Bücher im Jahr", place: 2 },
          ].map(({ say, place, reach }) => (
            <li key={say} className="flex items-center gap-x-4 px-5 py-2.5 text-control">
              <span className="min-w-0 flex-1 text-fg-body">{say}</span>
              <Rank size="sm" value={false} place={place} of={12} reach={reach} />
              <span className="w-24 text-sm text-fg-muted max-sm:hidden" aria-hidden>
                {place === null ? null : `Platz ${place} von 12`}
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <div className="grid grid-cols-2 gap-6 max-sm:grid-cols-1">
        {[
          { say: "Mittlerer Platz im November", written: "4,8", place: 4.8 },
          { say: "Mittlerer Platz im Dezember", written: "–", place: null },
        ].map(({ say, written, place }) => (
          <Card key={say}>
            <CardContent className="flex flex-col gap-3">
              <Stat>
                <StatLabel>{say}</StatLabel>
                <StatValue>{written}</StatValue>
              </Stat>
              <Rank place={place} of={10} reach={2} value={false} />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  ),
};

/** Its own words for a place that is no plain number, and for one nobody has given yet. */
export const OwnWords: Story = {
  name: "Own words",
  parameters: { visual: { viewport: { width: 420, height: 340 } } },
  render: () => (
    <div className="flex flex-col gap-8">
      <Rank
        place={3}
        of={8}
        reach={1}
        value="geteilter 3."
        label="Geteilter dritter Platz von 8"
        reachLabel="Platz 1 mit einem Sieg am Sonntag"
      />
      <Rank place="beyond" of={8} value="nicht angetreten" label="Nicht angetreten" />
      <Rank place={null} of={8} value="noch nicht gewertet" label="Noch nicht gewertet" />
    </div>
  ),
};

/** In the text colour, for a page where Indigo already means something else. */
export const Neutral: Story = {
  args: { tone: "neutral" },
  parameters: { visual: { viewport: { width: 520, height: 360 } } },
  render: Sizes.render,
};

/** The four grounds. */
export const Grounds: Story = {
  parameters: { visual: { viewport: { width: 760, height: 620 }, clip: "page" } },
  render: () => (
    <div className="grid grid-cols-2">
      {(["paper", "tint", "ink", "indigo"] as const).map((ground) => (
        <Ground key={ground} ground={ground} className="flex flex-col items-start gap-6 p-6">
          <Rank size="lg" place={6.4} of={10} reach={[1, 4]} />
          <Rank place={27} of={10} reach={10} />
          <Rank size="sm" place="beyond" of={10} />
        </Ground>
      ))}
    </div>
  ),
};

/** On a page read from the right the first place stands at the right, and the way up leads there. */
export const RightToLeft: Story = {
  name: "Right to left",
  parameters: { visual: { viewport: { width: 520, height: 520 } } },
  render: () => (
    <div dir="rtl" className="flex w-96 max-w-full flex-col items-start gap-8">
      <Rank size="lg" place={6.4} of={10} reach={[1, 4]} />
      <Rank place={1.4} of={10} reach={1} />
      <Rank place={27} of={10} reach={9} />
      <Rank size="sm" place={7.9} of={10} reach={4} />
    </div>
  ),
};

/** Under an English `LocaleProvider`. */
export const English: Story = {
  parameters: { visual: { viewport: { width: 520, height: 520 } } },
  render: () => (
    <LocaleProvider locale="en">
      <div className="flex w-96 max-w-full flex-col items-start gap-8">
        <Rank
          size="lg"
          place={6.4}
          of={10}
          reach={[1, 4]}
          name="Bathroom tiling cost per square metre"
          detail="Guide, last revised in May"
          reachDetail="where our other guides stand"
        />
        <Rank place="beyond" of={10} reach={8} />
        <Rank place={null} of={10} />
        <Rank size="sm" place={7.9} of={10} reach={4} />
      </div>
    </LocaleProvider>
  ),
};

/** What is read aloud: the place and what is within reach in words, never the marks. */
export const Read: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-6">
      <Rank size="lg" name="Estrich" place={6.4} of={10} reach={[1, 4]} reachDetail="ab März" />
      <Rank place="beyond" of={12} />
      <Rank place={null} of={12} />
      <Rank place={3} of={8} label="Geteilter dritter Platz von 8" />
      <Rank size="sm" place={7.9} of={1200} reach={4} />
      <LocaleProvider locale="en">
        <Rank place={6.4} of={1200} reach={3} />
      </LocaleProvider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Platz 6,4 von 10")).toBeInTheDocument();
    await expect(canvas.getByText("Platz 1 bis 4 erreichbar")).toBeVisible();
    await expect(canvas.getByText("ab März")).toBeVisible();
    await expect(canvas.getAllByText("hinter Platz 12")).toHaveLength(2);
    await expect(canvas.getByText("Platz unbekannt")).toBeInTheDocument();
    await expect(canvas.getByText("Geteilter dritter Platz von 8")).toBeInTheDocument();
    // A row has no words of its own, so what its ring says is said with the place.
    await expect(canvas.getByText("Platz 7,9 von 1.200, Platz 4 erreichbar")).toBeInTheDocument();
    await expect(canvas.getByText("Place 6.4 of 1,200")).toBeInTheDocument();
    await expect(canvas.getByText("Place 3 within reach")).toBeVisible();
    // The marks and the figures over them are for the eye: each stands in something hidden.
    const drawn = canvasElement.querySelectorAll(
      '[data-slot="rank-drawing"], [data-slot="rank-numbers"], [data-slot="rank-value"]',
    );
    await expect(drawn.length).toBeGreaterThan(0);
    for (const part of drawn)
      await expect(part.closest('[aria-hidden="true"]')).toBeInTheDocument();
    await expect(canvas.queryAllByRole("img")).toHaveLength(0);
  },
};

/** At any width nothing leaves the box, and from the narrowest it is meant for no mark lies on another. */
export const Fits: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {[200, 230, 280, 340, 520, 900].map((width) => (
        <div key={width} data-width={width} style={{ width }} className="flex flex-col gap-6">
          {[...STANDINGS, ...FIELDS, ...NEAR].flatMap(({ say, ...rank }) => [
            <Rank key={`${say} md`} {...rank} size="md" />,
            <Rank key={`${say} lg`} {...rank} size="lg" />,
          ])}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const faults: string[] = [];
    for (const rank of canvasElement.querySelectorAll('[data-slot="rank"]')) {
      const box = rank.getBoundingClientRect();
      const at = `${rank.querySelector(".sr-only")?.textContent} at ${box.width}`;
      const parts = [
        ...rank.querySelectorAll(
          '[data-slot="rank-drawing"] > *, [data-slot="rank-value"], [data-slot="rank-numbers"] > *, [data-slot="rank-reach"]',
        ),
      ].map((part) => ({
        slot: part.getAttribute("data-slot"),
        rect: part.getBoundingClientRect(),
      }));
      for (const { slot, rect } of parts)
        if (rect.left < box.left - 0.5 || rect.right > box.right + 0.5)
          faults.push(`${slot} leaves its box: ${at}`);
      // Narrower than it is meant for, the marks may stand close.
      if (box.width < rankSizes[rank.getAttribute("data-size") === "lg" ? "lg" : "md"].least)
        continue;
      const marks = parts
        .filter(({ slot, rect }) => /stop|ring|way|tail|own/.test(slot ?? "") && rect.width > 0)
        .sort((a, b) => a.rect.left - b.rect.left);
      marks.forEach(({ slot, rect }, i) => {
        const next = marks[i + 1];
        if (!next) return;
        if (next.rect.left < rect.right + 0.5) faults.push(`${slot} touches ${next.slot}: ${at}`);
      });
    }
    await expect(faults).toEqual([]);
  },
};
