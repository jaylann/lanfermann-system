import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect } from "storybook/test";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Shortfall, type ShortfallProps } from "@/components/shortfall/shortfall";
import { usual as steps } from "@/components/shortfall/story-data";
import {
  Slider,
  SliderControl,
  SliderLabel,
  type SliderProps,
  SliderValue,
} from "@/components/slider/slider";
import { pottery, type WayDay } from "@/components/time-series-chart/story-way";
import {
  TimeSeriesChart,
  type TimeSeriesChartLift,
  type TimeSeriesChartMarker,
} from "@/components/time-series-chart/time-series-chart";

const meta = {
  title: "Patterns/Way to a target",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** Where it ends if nothing is added: the last day of the way. */
const end = pottery.days.at(-1)!.weiter!;

const happened: TimeSeriesChartMarker[] = [
  { at: "2026-08-14", label: "Sommermarkt", kind: "Aktion" },
  { at: "2026-08-29", label: "Zwei Termine abgesagt", kind: "Kurs", minor: true },
  { at: "2026-09-14", label: "Neue Preise", kind: "Änderung", minor: true },
  { at: "2026-10-31", label: "Fernsehbeitrag", kind: "Presse" },
];

/** What makes the month: how many courses there are, and what one brings. Together they are `end`. */
const today = { courses: 20, each: 219 } as const;

/** What the reader has set: steps that are picked, and the two sliders. */
type Plan = { picked: string[]; courses: number; each: number };
const nextStep: Plan = { ...today, picked: ["s1"] };

/** What it adds to where the month ends, as the chart takes it; nothing while all is as today. */
function liftOf({ picked, courses, each }: Plan): TimeSeriesChartLift<WayDay> | null {
  const pulled = courses * each - today.courses * today.each;
  if (picked.length === 0 && pulled === 0) return null;
  const chosen = steps.filter(({ key }) => picked.includes(key!));
  return {
    label: pulled !== 0 || picked.length > 1 ? "mit deiner Auswahl" : "mit dem gewählten Schritt",
    value: chosen.reduce((sum, { value }) => sum + (value ?? 0), pulled),
  };
}

/** The income so far and where it goes, with what happened under it. */
function Income({ plan, distance = false }: { plan: Plan; distance?: boolean }) {
  return (
    <TimeSeriesChart
      label="Einnahmen der letzten 30 Tage"
      data={pottery.days}
      x="tag"
      series={[{ key: "summe", label: "Einnahmen" }]}
      format={pottery.format}
      height={340}
      // The steps standing beside it name the goal at their own mark.
      target={{ value: pottery.target, label: distance ? "Ziel" : "" }}
      ahead={{ key: "weiter", low: "tief", high: "hoch", label: "wenn nichts dazukommt" }}
      passing={{ key: "ohne", label: "nach dem Fernsehbeitrag" }}
      lift={liftOf(plan)}
      distance={distance}
      markers={happened}
      marks="names"
    />
  );
}

/** The steps are not all that can be done here, so what they leave open is said of them alone. */
const alone = {
  under: "fehlen mindestens mit den Schritten allein",
  brief: "fehlen mindestens, nur mit Schritten",
  before: "mit den Schritten allein fehlen mindestens",
  short: "mit ihnen allein fehlen mindestens",
  least: "mit ihnen allein fehlen",
};

/** The open steps, on the way from where it ends to the goal. */
const Steps = (props: Omit<ShortfallProps, "label" | "from" | "to" | "steps">) => (
  <Shortfall
    label="Was bis zum Ziel fehlt"
    from={end}
    to={pottery.target}
    steps={steps}
    format={pottery.format}
    words={{ missingAll: alone }}
    {...props}
  />
);

/** One thing the month is made of: how it is now, and what it alone would have to be. */
function Lever({ name, ...props }: SliderProps<number> & { name: string }) {
  return (
    <Slider {...props}>
      <SliderLabel className="col-span-2 text-sm font-normal text-fg-muted">{name}</SliderLabel>
      <SliderValue className="col-span-2 -ms-0.5 justify-self-start text-2xl font-medium text-fg" />
      <SliderControl />
    </Slider>
  );
}

const Title = ({ children }: { children: ReactNode }) => (
  <Heading level={2} size="label">
    {children}
  </Heading>
);

/**
 * One plan for the whole page: whatever is picked or pulled is the Indigo way on the chart and the
 * piece on its measure, and what is then missing stands there and nowhere else.
 */
function Page({ beside = false, start = nextStep }: { beside?: boolean; start?: Plan }) {
  const [plan, setPlan] = useState(start);
  const change = (part: Partial<Plan>) => setPlan((before) => ({ ...before, ...part }));
  const pick = {
    picked: plan.picked,
    onPickedChange: (picked: string[]) => change({ picked }),
  };
  return (
    <div className="mx-auto flex w-full max-w-[70rem] flex-col gap-5">
      <Card>
        <CardBar>
          <Title>Einnahmen der letzten 30 Tage</Title>
        </CardBar>
        <CardContent className="px-5 py-4">
          {beside ? (
            <Steps orientation="vertical" {...pick}>
              <Income plan={plan} />
            </Steps>
          ) : (
            <>
              <Income plan={plan} distance />
              <div className="mt-6 flex flex-col gap-3 border-t border-hairline pt-4">
                <p className="text-sm text-fg-muted">Offene Schritte</p>
                <Steps omit={["missing"]} {...pick} />
              </div>
            </>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardBar>
          <Title>Was es bräuchte</Title>
        </CardBar>
        <div className="grid divide-y divide-hairline min-[50rem]:grid-cols-2 min-[50rem]:divide-x min-[50rem]:divide-y-0">
          <div className="p-5">
            <Lever
              name="Kurstermine im Monat"
              value={plan.courses}
              onValueChange={(courses) => change({ courses })}
              max={50}
              marks={[
                { value: today.courses, label: "heute", origin: true },
                { value: 26, label: "im Vorjahr" },
                { value: 39, label: "reichen allein", goal: true },
              ]}
            />
          </div>
          <div className="p-5">
            <Lever
              name="Einnahmen je Termin"
              value={plan.each}
              onValueChange={(each) => change({ each })}
              max={500}
              format={pottery.format}
              marks={[
                { value: today.each, label: "heute", origin: true },
                { value: 330, label: "alle Plätze belegt" },
                { value: 420, label: "reichen allein", goal: true },
              ]}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}

const story = (width: number, height: number, props?: Parameters<typeof Page>[0]): Story => ({
  parameters: { visual: { viewport: { width, height } } },
  render: () => <Page {...props} />,
});

/**
 * What came in, where it goes, what happened, and what could be done about it. The chart measures how
 * much is missing, so the steps under it leave that figure out (`omit`) and say what they leave open.
 */
export const Default: Story = story(1160, 1000);

/** Pulled as well: the way with all that is chosen, and what is then still missing. */
export const Pulled: Story = story(1160, 1000, { start: { ...nextStep, courses: 30 } });

export const Phone: Story = story(390, 1600);

/**
 * In less height: the steps stand on the chart's scale and take the place of its measure, so the chart
 * leaves out what they say: the goal's name, where it ends and how much is missing.
 */
export const Beside: Story = {
  name: "Steps beside the chart",
  ...story(1160, 920, { beside: true }),
};

export const BesidePhone: Story = {
  name: "Steps beside the chart, on a phone",
  ...story(390, 1300, { beside: true }),
};

/** Whatever is chosen is the piece on the chart's measure, and what is then missing stands there. */
export const Choose: Story = {
  render: () => <Page />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    // Large enough to be seen on the way it has a line of its own (`fork`).
    const words = () =>
      canvasElement
        .querySelector('li:is([data-mark="next"], [data-mark="fork"]):not([data-gone])')
        ?.textContent.replaceAll("\u00a0", " ");
    await expect(words()).toContain("+148 €");
    await userEvent.click(canvas.getByRole("button", { name: /96/ }));
    await expect(words()).toContain("+244 €");
    await expect(words()).toContain("3.776 €");
    // One more course a month brings 219 €.
    canvas.getAllByRole("slider")[0]!.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(words()).toContain("+463 €");
    await expect(words()).toContain("3.557 €");
  },
};
