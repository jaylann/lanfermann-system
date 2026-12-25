import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { MaskProvider } from "@/components/masked/mask-context";
import {
  climbing,
  mentioned,
  passing,
  type WayDay,
  type WaySample,
} from "@/components/time-series-chart/story-way";
import {
  TimeSeriesChart,
  type TimeSeriesChartProps,
} from "@/components/time-series-chart/time-series-chart";
import { LocaleProvider } from "@/locale/locale";

import { Shortfall, type ShortfallProps } from "./shortfall";
import {
  cases,
  course,
  dozen,
  estimated,
  estimatedFrom,
  euro,
  measures,
  month,
  stepsOf,
  usual,
} from "./story-data";

const more = '[data-slot="shortfall-more"]:visible';
const chip = '[data-slot="shortfall-chip"]:visible';

const meta = {
  title: "Components/Shortfall",
  component: Shortfall,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 760, height: 260 }, target: `${chip} >> nth=1` },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** The sample of every story: the studio's month, with the first step picked. */
const studio = {
  label: "Was bis zum Ziel fehlt",
  ...month,
  steps: usual,
  defaultPicked: ["s1"],
  format: euro,
} satisfies ShortfallProps;

const wide = { width: 1080, height: 480 };
/** With the lines of a way's key over the plot. */
const keyed = { width: 1080, height: 580 };
const phone = { width: 390, height: 560 };

/** The chart it stands beside: the days so far, and dashed where they lead. */
const Course = ({ height = 340, target = "" }: { height?: number; target?: string }) => (
  <TimeSeriesChart
    label="Einnahmen im Monat"
    data={course}
    x="day"
    series={[{ key: "income", label: "Einnahmen der letzten 30 Tage" }]}
    format={euro}
    height={height}
    target={{ value: month.to, label: target }}
    incomplete={{ from: estimatedFrom }}
    drawIn={false}
  />
);

/** A chart's card, with a heading over the chart. */
const ChartCard = ({ children }: { children: ReactNode }) => (
  <Card>
    <CardBar>
      <Heading level={2} size="label">
        Einnahmen im Monat
      </Heading>
    </CardBar>
    <div className="p-5">{children}</div>
  </Card>
);

/** Lying at the foot of a card, on its default drawing: a chip per step. */
export const Default: Story = {
  parameters: {
    visual: {
      viewport: { width: 760, height: 260 },
      target: `${chip} >> nth=1`,
      motion: [
        { name: "pick", click: `${chip} >> nth=1`, frames: 8 },
        { name: "list", click: more, frames: 8 },
      ],
    },
  },
  render: () => <Shortfall {...studio} />,
};

/** The other drawing: the steps as one block, the open rest as a line with its length at it. */
export const Measure: Story = {
  parameters: {
    visual: {
      viewport: { width: 760, height: 220 },
      target: more,
      motion: [{ name: "list", click: more, frames: 8 }],
    },
  },
  render: () => <Shortfall {...studio} variant="measure" />,
};

/** At the foot of a card about one step: the card names it, so here it is „Dieser Schritt“. */
export const InACard: Story = {
  parameters: { visual: { viewport: { width: 760, height: 380 } } },
  render: () => (
    <Card>
      <div className="flex items-end gap-4 p-6 max-sm:p-4">
        <div className="flex min-w-0 flex-col gap-3">
          <Heading level={2} size="label">
            {usual[0]!.name}
          </Heading>
          <span className="flex items-baseline gap-2 text-sm text-fg-muted">
            bis <span className="text-2xl font-medium text-fg tabular-nums">148 €</span> im Monat
          </span>
        </div>
        <Button size="sm" className="ms-auto">
          Angehen
        </Button>
      </div>
      <div className="border-t border-hairline px-6 py-5 max-sm:p-4">
        <Shortfall
          {...studio}
          steps={usual.map((step, index) =>
            index === 0 ? { ...step, name: "Dieser Schritt" } : step,
          )}
        />
      </div>
    </Card>
  ),
};

/** Standing beside a chart, on the scale of its plot. */
export const BesideAChart: Story = {
  parameters: {
    visual: {
      viewport: wide,
      motion: [{ name: "pick", click: `${chip} >> nth=1`, frames: 8 }],
    },
  },
  render: () => (
    <ChartCard>
      <Shortfall {...studio} orientation="vertical">
        <Course />
      </Shortfall>
    </ChartCard>
  ),
};

export const MeasureBesideAChart: Story = {
  parameters: { visual: { viewport: wide, target: more } },
  render: () => (
    <ChartCard>
      <Shortfall {...studio} orientation="vertical" variant="measure">
        <Course />
      </Shortfall>
    </ChartCard>
  ),
};

/** On a phone the column is slim, and its names stand under the chart. */
export const Phone: Story = {
  parameters: { visual: { viewport: phone } },
  render: () => (
    <ChartCard>
      <Shortfall {...studio} orientation="vertical">
        <Course height={260} />
      </Shortfall>
    </ChartCard>
  ),
};

export const MeasurePhone: Story = {
  parameters: { visual: { viewport: phone, target: more } },
  render: () => (
    <ChartCard>
      <Shortfall {...studio} orientation="vertical" variant="measure">
        <Course height={260} />
      </Shortfall>
    </ChartCard>
  ),
};

/** Both drawings lying on a phone. */
export const PhoneLying: Story = {
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
  render: () => (
    <div className="flex flex-col gap-10">
      <Shortfall {...studio} />
      <Shortfall {...studio} label="Was bis zum Ziel fehlt, als Maß" variant="measure" />
    </div>
  ),
};

/** Opens the list of the first key in sight, as a press does. */
function Opened({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const keys = box.current?.querySelectorAll<HTMLElement>('[data-slot="shortfall-more"]') ?? [];
    [...keys].find((key) => key.checkVisibility())?.click();
  }, []);
  return <div ref={box}>{children}</div>;
}

/** „7 weitere“ opens the other seven, each by its name with what it brings, to be picked there. */
export const Open: Story = {
  parameters: { visual: { viewport: { width: 760, height: 480 }, clip: "viewport" } },
  render: () => (
    <Opened>
      <Shortfall {...studio} defaultPicked={["s1", "s7"]} />
    </Opened>
  ),
};

/** The measure's key opens the same list, with all steps in it. */
export const MeasureOpen: Story = {
  parameters: { visual: { viewport: { width: 760, height: 560 }, clip: "viewport" } },
  render: () => (
    <Opened>
      <Shortfall {...studio} variant="measure" />
    </Opened>
  ),
};

/** Forty steps scroll inside the list. */
export const OpenLong: Story = {
  parameters: { visual: { viewport: { width: 760, height: 560 }, clip: "viewport" } },
  render: () => (
    <Opened>
      <Shortfall {...studio} steps={cases["Vierzig Schritte"]} defaultPicked={["s9"]} />
    </Opened>
  ),
};

/** A step without a chip of its own is lit in the bar and named beside its chip, list closed. */
export const PickedBehind: Story = {
  parameters: { visual: { viewport: wide } },
  render: () => (
    <ChartCard>
      <Shortfall {...studio} defaultPicked={["s4"]} orientation="vertical">
        <Course />
      </Shortfall>
    </ChartCard>
  ),
};

/** Several picked: every lit chip has its name, and one line says where they lead together. */
export const Several: Story = {
  parameters: { visual: { viewport: wide } },
  render: () => (
    <ChartCard>
      <Shortfall {...studio} defaultPicked={["s1", "s3", "s4", "s6"]} orientation="vertical">
        <Course />
      </Shortfall>
    </ChartCard>
  ),
};

export const SeveralLying: Story = {
  parameters: { visual: { viewport: { width: 760, height: 420 } } },
  render: () => (
    <div className="flex flex-col gap-10">
      <Shortfall {...studio} defaultPicked={["s1", "s3", "s9"]} />
      <Shortfall
        {...studio}
        label="Was bis zum Ziel fehlt, als Maß"
        variant="measure"
        defaultPicked={["s1", "s3", "s9"]}
      />
    </div>
  ),
};

/**
 * A dozen steps, half of them small, in boxes from a wide card down to a slim column. It is one drawing
 * in the page, of which each width takes its own chips and its own numbers.
 */
export const EveryWidth: Story = {
  parameters: { visual: { viewport: { width: 1200, height: 1080 } } },
  render: () => (
    <div className="flex flex-col gap-10">
      {[1120, 760, 520, 340, 190].map((width) => (
        <div key={width} style={{ width }} className="max-w-full">
          <Shortfall
            {...studio}
            label={`Was bis zum Ziel fehlt, ${width} px`}
            steps={dozen}
            defaultPicked={["s2", "s8"]}
          />
        </div>
      ))}
    </div>
  ),
};

/**
 * A word per step (`kind`): „bis“ for what it brings at most, „etwa“ for an estimate. A sum with an
 * estimate in it is one, and what stays missing with all steps is then no least. `lang` says what
 * language a step's name is in.
 */
export const Estimates: Story = {
  parameters: { visual: { viewport: { width: 760, height: 480 } } },
  render: () => (
    <div className="flex flex-col gap-10">
      <Shortfall {...studio} steps={estimated} defaultPicked={["e1", "e2"]} />
      <Shortfall
        {...studio}
        steps={estimated}
        defaultPicked={["e2"]}
        label="Was bis zum Ziel fehlt, als Maß"
        variant="measure"
      />
    </div>
  ),
};

/** Beside a step nobody can size „etwa“ stands at the figure, and estimates that just reach the goal do so „etwa“. */
export const EstimatesHardCases: Story = {
  parameters: { visual: { viewport: { width: 960, height: 520 } } },
  render: () => (
    <div className="grid w-max grid-cols-[repeat(2,26rem)] gap-x-10">
      {[
        { name: "Mit einem unbekannten", more: { value: null } },
        { name: "Reicht genau", more: { value: 2820 } },
      ].map(({ name, more }) => {
        const steps = [...estimated, { key: "e5", name: "Kurs für Familien", ...more }];
        return (
          <div key={name} className="flex flex-col gap-6">
            <div className="text-xs text-fg-muted">{name}</div>
            <Shortfall
              {...studio}
              steps={steps}
              label={`${name}, stehend`}
              orientation="vertical"
              domain={[4000, 9000]}
              height={300}
            />
            <Shortfall {...studio} steps={steps} label={`${name}, liegend`} />
          </div>
        );
      })}
    </div>
  ),
};

export const EstimatesBesideAChart: Story = {
  parameters: { visual: { viewport: wide } },
  render: () => (
    <ChartCard>
      <Shortfall {...studio} steps={estimated} defaultPicked={["e1", "e2"]} orientation="vertical">
        <Course />
      </Shortfall>
    </ChartCard>
  ),
};

/** Every hard case, standing over lying. */
const Cases = ({ variant }: Pick<ShortfallProps, "variant">) => (
  <div className="grid w-max grid-cols-[repeat(4,18rem)] gap-x-10 gap-y-12">
    {Object.entries(cases).map(([name, steps]) => (
      <div key={name} className="flex flex-col gap-6">
        <div className="text-xs text-fg-muted">{name}</div>
        <Shortfall
          {...studio}
          variant={variant}
          label={`${name}, stehend`}
          steps={steps}
          orientation="vertical"
          domain={[0, 10_000]}
          height={340}
          className="border-b border-hairline"
        />
        <Shortfall {...studio} variant={variant} label={`${name}, liegend`} steps={steps} />
      </div>
    ))}
  </div>
);

export const HardCases: Story = {
  parameters: { visual: { viewport: { width: 1360, height: 1180 } } },
  render: () => <Cases />,
};

export const MeasureHardCases: Story = {
  parameters: { visual: { viewport: { width: 1360, height: 1240 } } },
  render: () => <Cases variant="measure" />,
};

/** Where goal and end stand on the scale: far apart, close, near the foot, from nought, and reached. */
const levels = [
  { name: "Nah am Ziel", from: 5480, to: 6000 },
  { name: "Unten auf der Skala", from: 800, to: 1200 },
  { name: "Von null an", from: 0, to: 6400 },
  { name: "Bis oben hin", from: 7200, to: 10_000 },
  { name: "Schon erreicht", from: 6700, to: 6000 },
];

const Levels = ({ variant }: Pick<ShortfallProps, "variant">) => (
  <div className="grid w-max grid-cols-[repeat(5,18rem)] gap-x-8">
    {levels.map(({ name, ...gap }) => (
      <div key={name} className="flex flex-col gap-6">
        <div className="text-xs text-fg-muted">{name}</div>
        <Shortfall
          {...studio}
          {...gap}
          variant={variant}
          label={`${name}, stehend`}
          orientation="vertical"
          domain={[0, 10_000]}
          height={300}
          className="border-y border-hairline"
        />
        <Shortfall {...studio} {...gap} variant={variant} label={`${name}, liegend`} />
      </div>
    ))}
  </div>
);

export const OnTheScale: Story = {
  parameters: { visual: { viewport: { width: 1640, height: 560 } } },
  render: () => <Levels />,
};

export const MeasureOnTheScale: Story = {
  parameters: { visual: { viewport: { width: 1640, height: 560 } } },
  render: () => <Levels variant="measure" />,
};

/**
 * What something beside it says already is left out (`omit`): here the chart names the goal on its
 * line, and the figure over the card says how much is missing.
 */
export const SaidOnce: Story = {
  parameters: { visual: { viewport: { width: 1080, height: 700 } } },
  render: () => (
    <div className="flex flex-col gap-8">
      <ChartCard>
        <Shortfall {...studio} orientation="vertical" omit={["goal"]}>
          <Course target="Ziel 8.400 €" />
        </Shortfall>
      </ChartCard>
      <Card className="p-6">
        <Shortfall {...studio} omit={["missing"]} />
      </Card>
    </div>
  ),
};

/** Large amounts make the chips wider, and there are fewer of them. */
export const LargeAmounts: Story = {
  parameters: { visual: { viewport: { width: 760, height: 260 } } },
  render: () => (
    <Shortfall
      {...studio}
      label="Was bis zum neuen Dach fehlt"
      from={1_284_000}
      to={2_450_000}
      steps={stepsOf([212_500, 148_000, 96_400, 61_000, 24_800, 9_600])}
    />
  ),
};

/** Another unit and other words: places in a course, and „Maßnahmen“ in place of „Schritte“. */
export const OtherWords: Story = {
  parameters: { visual: { viewport: { width: 760, height: 260 } } },
  render: () => (
    <Shortfall
      label="Freie Plätze im Frühjahr"
      from={34}
      to={60}
      steps={[
        { name: "Aushang in der Bücherei", value: 6 },
        { name: "Probestunde am Samstag", value: 5 },
        { name: "Zettel in den Schulen", value: 4 },
        { name: "Anzeige im Gemeindeblatt", value: 2 },
        { name: "Alte Teilnehmer anrufen", value: null },
      ]}
      defaultPicked={["Probestunde am Samstag"]}
      variant="measure"
      words={measures}
    />
  ),
};

/** Amounts hidden, as a page's privacy mode does it: the shapes stay, and nothing says how much. */
export const Masked: Story = {
  parameters: { visual: { viewport: { width: 1080, height: 640 } } },
  render: () => (
    <MaskProvider masked>
      <div className="flex flex-col gap-8">
        <ChartCard>
          <Shortfall {...studio} orientation="vertical">
            <Course />
          </Shortfall>
        </ChartCard>
        <Shortfall {...studio} label="Was bis zum Ziel fehlt, als Maß" variant="measure" />
      </div>
    </MaskProvider>
  ),
};

const climbs = [
  { key: "p1", name: "Kursbeschreibungen kürzen", value: 0.9 },
  { key: "p2", name: "Fotos der fertigen Stücke zeigen", value: 0.5 },
  { key: "p3", name: "Fragen von Teilnehmern beantworten", value: 0.3 },
  { key: "p4", name: "Neue Kurse früher eintragen", value: null },
];

/** The way to an aim, with the steps in the place of the chart's own measure. */
function WayBeside({
  of,
  picked = ["p1"],
  steps = climbs,
  variant,
  height = 340,
  ...chart
}: { of: WaySample; picked?: string[] } & Pick<ShortfallProps, "variant"> & {
    steps?: ShortfallProps["steps"];
  } & Partial<Omit<TimeSeriesChartProps<WayDay>, "variant">>) {
  const end = of.days.at(-1)!.weiter!;
  const lift = steps
    .filter(({ key }) => picked.includes(key!))
    .reduce((sum, { value }) => sum + (value ?? 0), 0);
  return (
    <Card>
      <CardBar>
        <Heading level={2} size="label">
          {of.label}
        </Heading>
      </CardBar>
      <div className="p-5 max-sm:p-4">
        <Shortfall
          label="Was bis zum Ziel fehlt"
          from={end}
          to={of.target}
          reversed={chart.reversed}
          steps={steps}
          defaultPicked={picked}
          format={of.format}
          orientation="vertical"
          variant={variant}
        >
          <TimeSeriesChart
            label={of.label}
            data={of.days}
            x="tag"
            series={[{ key: "summe", label: of.label }]}
            format={of.format}
            height={height}
            target={{ value: of.target, label: "" }}
            ahead={{ key: "weiter", low: "tief", high: "hoch", label: "wenn nichts dazukommt" }}
            lift={{ label: "mit dem gewählten Schritt", value: lift }}
            {...chart}
          />
        </Shortfall>
      </div>
    </Card>
  );
}

const mention = { key: "ohne", ahead: "mitRest", label: "nach der Erwähnung" } as const;

/** Around places in a ranking the gap opens upwards to a smaller number, counted in places. */
export const RankBesideAChart: Story = {
  parameters: { visual: { viewport: keyed } },
  render: () => <WayBeside of={mentioned} reversed passing={mention} />,
};

export const RankMeasureBesideAChart: Story = {
  parameters: { visual: { viewport: keyed, target: more } },
  render: () => <WayBeside of={climbing} reversed variant="measure" />,
};

export const RankPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 640 } } },
  render: () => <WayBeside of={mentioned} reversed passing={mention} height={260} />,
};

const rank = {
  ...{ from: 8.2, to: 3, reversed: true, steps: climbs, defaultPicked: ["p1"] },
  format: { maximumFractionDigits: 1 },
};

/** A place in a ranking, lying: how many places are missing, and how many each step climbs. */
export const RankLying: Story = {
  parameters: { visual: { viewport: { width: 760, height: 360 } } },
  render: () => (
    <div className="flex flex-col gap-10">
      <Shortfall {...rank} label="Was bis Platz 3 fehlt" />
      <Shortfall {...rank} label="Was bis Platz 3 fehlt, als Maß" variant="measure" />
    </div>
  ),
};

/** As a test: what is picked never runs into what is missing in all, however long the key beside it is. */
export const RankMeasureKeepsApart: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      {[472, 551, 552, 592, 640, 679, 680, 760].map((width) => (
        <div key={width} style={{ width }}>
          <Shortfall {...rank} label={`Was fehlt, auf ${width} px`} variant="measure" />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    /** The words themselves, also where they stick out of their box. */
    const wordsOf = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect();
    };
    for (const part of canvas.getAllByRole("group", { name: /^Was fehlt, auf/ })) {
      const [name] = inSight(part, "name");
      const missing = within(part)
        .getAllByText(/bis zum Ziel$/)
        .find((element) => element.checkVisibility())!;
      const [one, other] = [wordsOf(name!), wordsOf(missing)];
      const apart =
        one.right + 8 <= other.left || other.bottom <= one.top || one.bottom <= other.top;
      await expect(apart, part.getAttribute("aria-label")!).toBe(true);
    }
  },
};

/** Today stands near the end of a plot a third narrower than the part: the rise is named in the key. */
export const RiseNearTheEnd: Story = {
  parameters: { visual: { viewport: keyed } },
  render: () => (
    <WayBeside
      of={{ ...passing, days: passing.days.slice(0, 171 + 24) }}
      steps={usual}
      picked={["s1"]}
      passing={{ key: "ohne", ahead: "mitRest", label: "nach dem Fernsehbeitrag im Herbst" }}
    />
  ),
};

/** Another month, as a filter would bring it: goal, end and steps move to their new places. */
function NewData({ variant }: Pick<ShortfallProps, "variant">) {
  const [next, setNext] = useState(false);
  return (
    <div className="flex flex-col items-start gap-6">
      <Button size="sm" onClick={() => setNext(!next)}>
        Anderer Monat
      </Button>
      <Shortfall
        {...studio}
        {...(next ? { from: 3900, to: 7100, steps: stepsOf([420, 260, 120, 44, 28, 60]) } : {})}
        variant={variant}
        orientation="vertical"
        domain={[0, 10_000]}
        height={300}
      />
      <Shortfall
        {...studio}
        {...(next ? { from: 3900, to: 7100, steps: stepsOf([420, 260, 120, 44, 28, 60]) } : {})}
        label="Was bis zum Ziel fehlt, liegend"
        variant={variant}
        className="w-full"
      />
    </div>
  );
}

export const OtherMonth: Story = {
  parameters: {
    visual: {
      viewport: { width: 620, height: 620 },
      motion: [{ name: "change", click: "text=Anderer Monat", frames: 10 }],
    },
  },
  render: () => <NewData />,
};

export const MeasureOtherMonth: Story = {
  parameters: {
    visual: {
      viewport: { width: 620, height: 600 },
      motion: [{ name: "change", click: "text=Anderer Monat", frames: 10 }],
    },
  },
  render: () => <NewData variant="measure" />,
};

const moving = (element: Element | null | undefined, ...properties: string[]) =>
  element
    ?.getAnimations()
    .some((each) => properties.includes((each as CSSTransition).transitionProperty)) ?? false;

/** As a test: with other data every part moves on from where it stood, and what is new fades in. */
export const MovesOn: Story = {
  render: () => (
    <div className="flex w-[588px] flex-col gap-10">
      <NewData />
      <NewData variant="measure" />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const lying = (drawing: string) =>
      [...canvasElement.querySelectorAll(`[data-slot="shortfall-${drawing}"]`)].at(-1)!;
    const change = async (index: number) => {
      canvas.getAllByRole("button", { name: "Anderer Monat" })[index]!.click();
      await new Promise(requestAnimationFrame);
    };

    await step("Five places of the fan's bar and its end become six", async () => {
      const fan = lying("fan");
      await expect(inSight(fan, "piece")).toHaveLength(5);
      await change(0);
      const pieces = inSight(fan, "piece");
      await expect(pieces).toHaveLength(6);
      for (const { parentElement } of pieces)
        await expect(moving(parentElement, "clip-path")).toBe(true);
      const bands = inSight(fan, "band");
      await expect(bands.map((band) => moving(band, "clip-path"))).toEqual([
        true,
        true,
        true,
        true,
        false,
        false,
      ]);
      await expect(bands.slice(-2).every((band) => moving(band, "opacity"))).toBe(true);
    });

    await step("The small steps of the measure keep one piece, whichever they are", async () => {
      const measure = lying("measure");
      await expect(inSight(measure, "piece")).toHaveLength(5);
      await change(1);
      const pieces = inSight(measure, "piece");
      await expect(pieces).toHaveLength(5);
      for (const piece of pieces) await expect(moving(piece, "clip-path")).toBe(true);
    });
  },
};

/** Both drawings in English, whatever the page speaks: every word but the steps' own names. */
export const English: Story = {
  parameters: { visual: { viewport: { width: 1080, height: 760 } } },
  render: () => (
    <LocaleProvider locale="en">
      <div className="flex flex-col gap-10">
        <ChartCard>
          <Shortfall {...studio} label="What is missing to the goal" orientation="vertical">
            <Course />
          </Shortfall>
        </ChartCard>
        <Shortfall {...studio} label="The same, lying" />
        <Shortfall {...studio} label="The same, as a measure" variant="measure" />
      </div>
    </LocaleProvider>
  ),
};

const onPick = fn();
/** What is drawn in sight: of a lying part one layout for its width, of the others nothing. */
const inSight = (box: ParentNode, slot: string) =>
  [...box.querySelectorAll<HTMLElement>(`[data-slot="shortfall-${slot}"]`)].filter((element) =>
    element.checkVisibility(),
  );
const nameIn = (box: ParentNode) => inSight(box, "name")[0]?.textContent ?? "";
const litIn = (box: ParentNode) =>
  inSight(box, "piece").filter((piece) => piece.hasAttribute("data-lit")).length;

/** As a test: chips are keys that stay pressed, and the list behind the last one is walked by arrows. */
export const Keyboard: Story = {
  render: () => <Shortfall {...studio} onPickedChange={onPick} className="max-w-lg" />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const first = canvas.getByRole("button", { name: /^Warteliste .*, bis 148\s€$/ });
    const second = canvas.getByRole("button", { name: /^Gutscheine .*, bis 96\s€$/ });
    const more = canvas.getByRole("button", { name: /^\d weitere Schritte, bis/ });
    onPick.mockClear();

    await step("Only one layout can be reached: every step has one chip", async () => {
      await userEvent.tab();
      await expect(first).toHaveFocus();
      await expect(first).toHaveAttribute("aria-pressed", "true");
      await userEvent.tab();
      await expect(second).toHaveFocus();
    });

    await step("The focus reads a step, space picks it beside the first", async () => {
      await waitFor(() => expect(nameIn(canvasElement)).toContain(usual[1]!.name));
      await userEvent.keyboard(" ");
      await expect(second).toHaveAttribute("aria-pressed", "true");
      await expect(onPick).toHaveBeenLastCalledWith(["s1", "s2"]);
      await waitFor(() => expect(litIn(canvasElement)).toBe(2));
    });

    await step("Enter opens the list, the arrows walk it, and it stays open", async () => {
      while (document.activeElement !== more) await userEvent.tab();
      await userEvent.keyboard("{Enter}");
      const row = await screen.findByRole("menuitemcheckbox", { name: /Frühbucherpreis nennen/ });
      await waitFor(() => expect(document.activeElement?.closest('[role="menu"]')).toBeTruthy());
      while (!row.hasAttribute("data-highlighted")) await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(row).toHaveAttribute("aria-checked", "true"));
      await expect(onPick).toHaveBeenLastCalledWith(["s1", "s2", "s6"]);
      await expect(row).toBeVisible();
    });

    await step("Escape goes back to the key, which says which one is lit", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
      await expect(more).toHaveFocus();
      await expect(more).toHaveAttribute("data-lit");
      await expect(nameIn(canvasElement)).toContain("Frühbucherpreis nennen");
    });
  },
};

/** As a test: the mouse reads what it passes over, a press picks, and a hidden step lights its part. */
export const Pointer: Story = {
  parameters: { visual: { viewport: wide } },
  render: () => (
    <ChartCard>
      <Shortfall {...studio} defaultPicked={[]} orientation="vertical">
        <Course />
      </Shortfall>
    </ChartCard>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const first = canvas.getByRole("button", { name: /^Warteliste .*, bis 148\s€$/ });

    await step("Passing over a chip names its step, leaving it takes the name away", async () => {
      await expect(nameIn(canvasElement)).toBe("");
      await userEvent.hover(first);
      await waitFor(() => expect(nameIn(canvasElement)).toBe(usual[0]!.name));
      await userEvent.unhover(first);
      await waitFor(() => expect(nameIn(canvasElement)).toBe(""));
    });

    await step("Every piece and every band can be pointed at as well", async () => {
      const fan = inSight(canvasElement, "fan")[0]!.getBoundingClientRect();
      const under = (x: number) =>
        new Set(
          Array.from({ length: Math.floor(fan.height) }, (_, y) =>
            document.elementFromPoint(fan.left + x, fan.top + y),
          ),
        );
      const [bar, bands] = [under(7), under(17)];
      for (const piece of inSight(canvasElement, "piece")) await expect(bar).toContain(piece);
      for (const band of inSight(canvasElement, "band")) await expect(bands).toContain(band);
    });

    await step("A press picks it and says where that leads, a second one lets it go", async () => {
      await userEvent.click(first);
      await expect(inSight(canvasElement, "ends")[0]).toHaveTextContent(
        "4.528 € mit dem gewählten Schritt",
      );
      await userEvent.click(first);
      // The pointer is still on it, so it is looked at, and no longer picked.
      await expect(inSight(canvasElement, "ends")[0]).toHaveTextContent("mit diesem Schritt");
      await userEvent.unhover(first);
      await expect(inSight(canvasElement, "ends")[0]).not.toHaveTextContent("4.528");
    });

    await step("A step picked in the list lights its part of the bar and is named", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /^\d weitere Schritte, bis/ }));
      await userEvent.click(
        await screen.findByRole("menuitemcheckbox", { name: /Absagen am selben Tag/ }),
      );
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
      await userEvent.unhover(first);
      await waitFor(() => expect(nameIn(canvasElement)).toBe("Absagen am selben Tag nachbesetzen"));
      await expect(litIn(canvasElement)).toBe(1);
    });
  },
};

/** As a test: the measure's one key lists every step, and the picked ones go to the front. */
export const MeasureKeyboard: Story = {
  render: () => <Shortfall {...studio} variant="measure" onPickedChange={onPick} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    onPick.mockClear();
    await userEvent.tab();
    const key = canvas.getByRole("button", { name: /^10 Schritte, bis 411\s€$/ });
    await expect(key).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    const rows = await screen.findAllByRole("menuitemcheckbox");
    await expect(rows).toHaveLength(10);
    await waitFor(() => expect(rows[0]).toHaveAttribute("data-highlighted"));
    await userEvent.keyboard("{Enter}{ArrowDown}{ArrowDown}{Enter}");
    await expect(onPick).toHaveBeenLastCalledWith(["s3"]);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await expect(nameIn(canvasElement)).toMatch(/^Kurs am Mittwochabend .* bis 61\s€$/);
    // Drawn first, whatever its place in the page: the others keep theirs, and so slide aside.
    const lit = inSight(canvasElement, "piece").filter((piece) => piece.hasAttribute("data-lit"));
    await expect(lit).toHaveLength(1);
    await expect(getComputedStyle(lit[0]!).getPropertyValue("--from")).toMatch(/0% \+ 0px/);

    // Another width has a layout, and so a key, of its own: a list never stays open without its key.
    await userEvent.keyboard("{Enter}");
    await screen.findByRole("menu");
    canvasElement.style.width = "360px";
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(inSight(canvasElement, "more")[0]).toHaveFocus());
    canvasElement.style.width = "";
  },
};

function FewerSteps() {
  const [all, setAll] = useState(true);
  return (
    <div className="flex max-w-lg flex-col items-start gap-6">
      <Shortfall
        {...studio}
        steps={all ? usual : usual.slice(1)}
        defaultPicked={[]}
        className="w-full"
      />
      <Button onFocus={() => setAll(false)}>Weniger Schritte</Button>
    </div>
  );
}

/** As a test: a step that is gone while the pointer is on it is no longer spoken of. */
export const StepGone: Story = {
  render: () => <FewerSteps />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.hover(canvas.getByRole("button", { name: /^Warteliste .*, bis 148\s€$/ }));
    await waitFor(() => expect(nameIn(canvasElement)).toContain(usual[0]!.name));
    canvas.getByRole("button", { name: "Weniger Schritte" }).focus();
    await waitFor(() => expect(nameIn(canvasElement)).toBe(""));
  },
};

/** A pick opens a pane with the step beside the part, whose box is then narrower. */
function WithAPane({ takesFocus = false }: { takesFocus?: boolean }) {
  const [picked, setPicked] = useState<readonly string[]>([]);
  const step = dozen.find(({ key }) => key === picked.at(-1));
  return (
    <div className="flex items-start gap-6" style={{ width: 960 }}>
      <Shortfall
        {...studio}
        steps={dozen}
        picked={picked}
        onPickedChange={(now) => setPicked(now.filter((key) => !picked.includes(key)))}
        className="flex-1"
      />
      {step && (
        <Card className="flex w-88 shrink-0 flex-col items-start gap-4 p-5">
          <Heading level={2} size="label">
            {step.name}
          </Heading>
          <Button size="sm" autoFocus={takesFocus}>
            Angehen
          </Button>
        </Card>
      )}
    </div>
  );
}

/**
 * As a test: where the pressed key has no place in the narrower box, the focus goes to the key that has
 * its step now, and never to the page.
 */
export const FocusStays: Story = {
  parameters: { visual: { viewport: { width: 1000, height: 260 } } },
  render: () => <WithAPane />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const wide = canvas.getByRole("button", { name: /^Frühbucherpreis nennen, bis/ });
    const behind = /^\d weitere Schritte, bis .*, 1 davon gewählt$/;

    await step("A step whose chip goes is handed to the key it is behind now", async () => {
      wide.focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(wide).not.toBeVisible());
      const now = canvas.getByRole("button", { name: behind });
      await waitFor(() => expect(now).toHaveFocus());
    });

    await step(
      "Taken back there, the box is wide again, and the focus on its own chip",
      async () => {
        await userEvent.keyboard("{Enter}");
        const row = await screen.findByRole("menuitemcheckbox", { name: /Frühbucherpreis nennen/ });
        await waitFor(() => expect(document.activeElement?.closest('[role="menu"]')).toBeTruthy());
        while (!row.hasAttribute("data-highlighted")) await userEvent.keyboard("{ArrowDown}");
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
        await waitFor(() => expect(wide).toHaveFocus());
      },
    );

    await step("So does a pick from the list, as its key has others behind it then", async () => {
      const more = inSight(canvasElement, "more")[0]!;
      more.focus();
      await userEvent.keyboard("{Enter}");
      const row = await screen.findByRole("menuitemcheckbox", { name: /Telefonnummer oben/ });
      await waitFor(() => expect(document.activeElement?.closest('[role="menu"]')).toBeTruthy());
      while (!row.hasAttribute("data-highlighted")) await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
      await expect(more).not.toBeVisible();
      await waitFor(() => expect(canvas.getByRole("button", { name: behind })).toHaveFocus());
    });
  },
};

/** As a test: a pane that takes the focus itself keeps it. */
export const FocusTaken: Story = {
  render: () => <WithAPane takesFocus />,
  play: async ({ canvas, userEvent }) => {
    const wide = canvas.getByRole("button", { name: /^Frühbucherpreis nennen, bis/ });
    wide.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(wide).not.toBeVisible());
    // Long enough for a watch that still ran to have moved it.
    await new Promise((done) => setTimeout(done, 200));
    await expect(canvas.getByRole("button", { name: "Angehen" })).toHaveFocus();
  },
};

/** New data as a page would fetch it: so many steps, told from outside, as a click would close a list. */
const fetched = new EventTarget();
const fetchSteps = (count: number) =>
  fetched.dispatchEvent(new CustomEvent("steps", { detail: count }));

const nine = stepsOf([420, 380, 340, 300, 260, 220, 180, 140, 100]).map((each, index) =>
  index === 5 ? { ...each, name: "Open studio on the first Friday", lang: "en" } : each,
);

function FetchedSteps() {
  const [count, setCount] = useState(nine.length);
  useEffect(() => {
    const take = (event: Event) => setCount((event as CustomEvent<number>).detail);
    fetched.addEventListener("steps", take);
    return () => fetched.removeEventListener("steps", take);
  }, []);
  return (
    <div style={{ width: 360 }}>
      <Shortfall {...studio} steps={nine.slice(0, count)} defaultPicked={[]} />
    </div>
  );
}

/**
 * As a test: new data leaves an open list open and the focus where it is, however many steps are behind
 * the key then. Where the key itself goes, the focus goes to the one that has a step of it.
 */
export const ListStaysOpen: Story = {
  render: () => <FetchedSteps />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const key = () => inSight(canvasElement, "more")[0] as HTMLElement;
    const inList = () => document.activeElement?.closest('[role="menu"]');
    const rows = () => screen.getAllByRole("menuitemcheckbox").length;
    const more = key();

    await step("Six steps in the list become five, and then three", async () => {
      more.focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(inList()).toBeTruthy());
      const list = inList();
      await expect(rows()).toBe(6);
      const row = screen.getByRole("menuitemcheckbox", { name: /^Open studio/ });
      await expect(row.querySelector('[lang="en"]')).toHaveTextContent("Open studio");
      for (const [count, behind] of [
        [8, 5],
        [6, 3],
      ] as const) {
        fetchSteps(count);
        await waitFor(() => expect(rows()).toBe(behind));
        await expect(key()).toBe(more);
        await expect(inList()).toBe(list);
      }
    });

    await step("Closed, the key has the focus, and keeps it", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(more).toHaveFocus());
      fetchSteps(8);
      await waitFor(() => expect(more).toHaveTextContent("5 weitere"));
      await expect(more).toHaveFocus();
    });

    const fourth = { name: /^Ferienkurs für Kinder/ };
    await step("With four steps each has a chip, and the focus goes to the fourth", async () => {
      fetchSteps(4);
      await waitFor(() => expect(canvas.getByRole("button", fourth)).toHaveFocus());
    });

    await step("So it does where the list was open", async () => {
      fetchSteps(9);
      await waitFor(() => expect(key()).toBeVisible());
      key().focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(inList()).toBeTruthy());
      fetchSteps(4);
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
      await waitFor(() => expect(canvas.getByRole("button", fourth)).toHaveFocus());
    });
  },
};

/** A last step as small as a hair keeps its piece at every width, on a phone and on a wide page. */
export const TinyLast: Story = {
  parameters: { visual: { viewport: { width: 1140, height: 420 } } },
  render: () => (
    <div className="flex flex-col gap-10">
      {[342, 1080].map((width) => (
        <div key={width} style={{ width }}>
          <Shortfall
            {...studio}
            from={4000}
            to={8000}
            steps={stepsOf([400, 300, 200, 100, 2])}
            defaultPicked={["s5"]}
          />
        </div>
      ))}
    </div>
  ),
};
