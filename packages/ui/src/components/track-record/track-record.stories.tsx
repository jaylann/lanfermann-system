import {
  Calendar03Icon,
  Mail01Icon,
  Megaphone01Icon,
  School01Icon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/button/button";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { LocaleProvider } from "@/locale/locale";

import {
  awaited,
  donations,
  dozen,
  drives,
  drivesInEnglish,
  exercises,
  letter,
  luck,
  offers,
  outliers,
  overYears,
  resultsIn,
  summed,
  unsettled,
} from "./story-data";
import { TrackRecord, type TrackRecordProps } from "./track-record";

const meta = {
  title: "Components/TrackRecord",
  component: TrackRecord,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 900, height: 662 }, target: '[data-slot="track-record-plot"]' },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const viewport = (width: number, height: number) => ({ visual: { viewport: { width, height } } });

/** What every figure of the blood drives shares. */
const blood = {
  data: drives,
  chance: luck,
  unit: donations,
  label: "Aktionen nach Art, gegen eine übliche Spendenzahl",
} satisfies TrackRecordProps;

/** The card a page sets it in. */
const InCard = ({
  title,
  period = "2026",
  children,
}: {
  title: string;
  period?: string;
  children: ReactNode;
}) => (
  <Card className="w-[52rem] max-w-full">
    <CardBar>
      <Heading level={3} size="label">
        {title}
      </Heading>
      <span className="ml-auto text-sm text-fg-muted tabular-nums">{period}</span>
    </CardBar>
    <CardContent className="px-5">{children}</CardContent>
  </Card>
);

/**
 * Nine kinds of blood drive with every try at what it brought. The school works, the radio was lucky
 * once, posters never moved anything, and two were not tried often enough to say.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [{ name: "read", hover: '[data-slot="track-record-plot"]' }],
    },
  },
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord {...blood} />
    </InCard>
  ),
};

/** On a phone the name and the count stand over the marks. */
export const Phone: Story = {
  parameters: viewport(390, 1014),
  render: Default.render!,
};

/** The narrowest phone. */
export const NarrowPhone: Story = {
  parameters: viewport(320, 1161),
  render: Default.render!,
};

/** Indigo in place of the green, for a page that keeps to one hue. */
export const Accent: Story = {
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord {...blood} colors="accent" />
    </InCard>
  ),
};

/** Less is the good news: what worked lies on the left. */
export const LessIsBetter: Story = {
  parameters: viewport(900, 426),
  render: () => (
    <InCard title="Was den Blutdruck senkt" period="nach acht Wochen">
      <TrackRecord
        data={exercises}
        chance={[-4, 4]}
        better="less"
        unit={{ one: "mmHg", other: "mmHg" }}
        label="Übungen nach Art, gegen den üblichen Blutdruck"
      />
    </InCard>
  ),
};

/**
 * Results come in: a ring that was open takes its place and its colour, and what stands beside it makes
 * room. Rows whose place changes take it at once.
 */
export const NewResults: Story = {
  parameters: {
    visual: {
      viewport: { width: 900, height: 440 },
      motion: [{ name: "results", click: '[data-step="results"]' }],
    },
  },
  render: function Render() {
    const [counted, setCounted] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4">
        <InCard title="Was mehr Blutspenden bringt">
          <TrackRecord {...blood} data={counted ? resultsIn : awaited} />
        </InCard>
        <Button size="sm" data-step="results" onClick={() => setCounted((old) => !old)}>
          {counted ? "Zurück" : "Ergebnisse eintragen"}
        </Button>
      </div>
    );
  },
};

/** Thirty tries of one kind, many of them equal, stand in columns; names take a second line. */
export const Many: Story = {
  parameters: viewport(900, 845),
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord {...blood} data={dozen} />
    </InCard>
  ),
};

export const ManyPhone: Story = {
  name: "Many, phone",
  parameters: viewport(390, 1321),
  render: Many.render!,
};

/**
 * What has no verdict, each in its own words: still open (dashed), on too little data (a ring), not
 * known (no mark, never a nought), and a kind nobody tried yet. A nought is a mark on the line.
 */
export const Unsettled: Story = {
  parameters: viewport(900, 595),
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord {...blood} data={unsettled} />
    </InCard>
  ),
};

export const UnsettledPhone: Story = {
  name: "Unsettled, phone",
  parameters: viewport(390, 807),
  render: Unsettled.render!,
};

/**
 * What each kind came to in all, under its count; and what is no kind of its own stands last, after
 * those without a verdict, though it has one.
 */
export const Sums: Story = {
  parameters: viewport(900, 860),
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord {...blood} data={summed} />
    </InCard>
  ),
};

export const SumsPhone: Story = {
  name: "Sums, phone",
  parameters: viewport(390, 1240),
  render: Sums.render!,
};

export const SumsMasked: Story = {
  name: "Sums, masked",
  parameters: viewport(900, 860),
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord {...blood} data={summed} masked />
    </InCard>
  ),
};

/** A try far beyond all others stands behind a break with its figure, on either side. */
export const FarBeyond: Story = {
  parameters: viewport(900, 300),
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord {...blood} data={outliers} />
    </InCard>
  ),
};

/**
 * Older tries carry the range that held when they were made. What worked by a narrower one stands in a
 * gap of the ground, what a wider one explains on a piece of its own.
 */
export const RangesOfTheirOwn: Story = {
  parameters: viewport(900, 270),
  render: () => (
    <InCard title="Was mehr Blutspenden bringt" period="seit 2019">
      <TrackRecord {...blood} data={overYears} />
    </InCard>
  ),
};

/** Euros with their sign on the scale, a symbol before each kind. */
export const Money: Story = {
  parameters: viewport(900, 319),
  render: () => (
    <InCard title="Was der Bäckerei mehr bringt" period="je Tag">
      <TrackRecord
        data={offers.map((kind, index) => ({
          ...kind,
          icon: [School01Icon, Megaphone01Icon, Mail01Icon][index] ?? Calendar03Icon,
        }))}
        chance={[-110, 110]}
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
        label="Aktionen nach Art, gegen den üblichen Tagesumsatz"
      />
    </InCard>
  ),
};

/** The amounts are hidden; what works still shows. */
export const Masked: Story = {
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord {...blood} masked />
    </InCard>
  ),
};

/** One kind alone. */
export const OneKind: Story = {
  parameters: viewport(900, 235),
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord {...blood} data={[letter]} />
    </InCard>
  ),
};

/** No kind yet: the caller's own words. */
export const Empty: Story = {
  parameters: viewport(900, 140),
  render: () => (
    <InCard title="Was mehr Blutspenden bringt">
      <TrackRecord
        {...blood}
        data={[]}
        empty={<p className="text-sm text-fg-muted">Noch nichts versucht.</p>}
      />
    </InCard>
  ),
};

export const English: Story = {
  render: () => (
    <LocaleProvider locale="en">
      <InCard title="What brings more blood donations">
        <TrackRecord
          {...blood}
          data={drivesInEnglish}
          unit={{ one: "donation", other: "donations" }}
          label="Actions by kind, against the usual number of donations"
        />
      </InCard>
    </LocaleProvider>
  ),
};
