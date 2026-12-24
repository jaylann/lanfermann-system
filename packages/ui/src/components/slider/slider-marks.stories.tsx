import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Card } from "@/components/card/card";
import { formatNumber } from "@/lib/format";
import { LocaleProvider } from "@/locale/locale";

import { Slider, SliderControl, SliderLabel, SliderValue } from "./slider";
import {
  Column,
  courses,
  discount,
  equity,
  euro,
  flow,
  hour,
  loudness,
  Marked,
  overtime,
  past,
  quality,
  roof,
  seats,
  type Setting,
  warmth,
} from "./story-marks";

const meta = {
  title: "Components/SliderMarks",
  component: Slider,
  parameters: { visual: { viewport: { width: 640, height: 190 } } },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj;

/** Where it stands, where it would have to be, and the way between the two. */
export const Default: Story = {
  parameters: {
    visual: {
      viewport: { width: 640, height: 190 },
      target: '[data-slot="slider-mark"]:visible >> nth=2',
      motion: [
        {
          name: "to-the-goal",
          click: '[data-slot="slider-mark"]:visible >> nth=2',
          frames: 8,
        },
        {
          name: "past-it",
          click: '[data-slot="slider-mark"]:visible >> nth=3',
          then: { click: '[data-slot="slider-mark"]:visible >> nth=0', at: 120 },
          frames: 8,
        },
      ],
    },
  },
  render: () => (
    <div className="w-[560px]">
      <Marked {...roof} />
    </div>
  ),
};

/** What is missing, in the page's own words. */
const thinner = (now: number) => (now < 20 ? `noch ${20 - now}\u00a0cm` : "reicht");
const cooler = (now: number) => (now > 50 ? `${now - 50}\u00a0°C zu viel` : "reicht");

/** A year of heating then: made up, so that the page has something that follows. */
const heating = (insulation: number, warmth: number) =>
  Math.round((187 * (0.6 + 12 / (insulation + 6)) * (warmth + 30)) / 60) * 10;

/** One whose value is the figure of its place, with what the page says about it. */
function Figure({ name, note, ...props }: Setting & { note: string }) {
  return (
    <Slider {...props}>
      <SliderLabel className="col-span-2 text-sm font-normal text-fg-muted">{name}</SliderLabel>
      <div className="col-span-2 flex items-baseline justify-between gap-4">
        <SliderValue className="text-2xl font-medium text-fg" />
        <span className="text-sm text-fg-body tabular-nums">{note}</span>
      </div>
      <SliderControl />
    </Slider>
  );
}

function House({ insulation, warmth }: { insulation: number; warmth: number }) {
  const [cm, setCm] = useState(insulation);
  const [degrees, setDegrees] = useState(warmth);
  return (
    <Card className="w-[calc(100vw-2rem)] max-w-[1180px]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-hairline px-6 py-4">
        <h2 className="text-base font-medium text-fg">Was eine Wärmepumpe braucht</h2>
        <p className="text-sm text-fg-muted">
          So kostet Heizen{" "}
          <span className="font-medium text-fg tabular-nums">
            {formatNumber(heating(cm, degrees), euro)}
          </span>{" "}
          im Jahr
        </p>
      </div>
      <div className="grid divide-y divide-hairline min-[50rem]:grid-cols-2 min-[50rem]:divide-x min-[50rem]:divide-y-0">
        <div className="px-6 py-5">
          <Figure
            {...roof}
            defaultValue={undefined}
            value={cm}
            onValueChange={setCm}
            note={thinner(cm)}
          />
        </div>
        <div className="px-6 py-5">
          <Figure
            {...flow}
            defaultValue={undefined}
            value={degrees}
            onValueChange={setDegrees}
            note={cooler(degrees)}
          />
        </div>
      </div>
    </Card>
  );
}

const page = { visual: { viewport: { width: 1240, height: 330 } } };

/** Two on a page that says what follows: what is missing is to be read before anything is pulled. */
export const OnAPage: Story = {
  parameters: page,
  render: () => <House insulation={8} warmth={65} />,
};

/** The first has got there, the second is on its way: the line is gone, or shorter. */
export const Pulled: Story = {
  parameters: page,
  render: () => <House insulation={20} warmth={56} />,
};

const hard = [quality, equity, hour, courses, discount];

/**
 * What is hard to set: two marks next to each other, one at each end, five with long words, one past
 * the scale, and one alone. Words are pushed out of each other's way, and where a thread would lie
 * flat they stand on rows.
 */
export const Crowded: Story = {
  parameters: { visual: { viewport: { width: 640, height: 840 } } },
  render: () => (
    <Column className="w-[560px]">
      {hard.map((setting) => (
        <Marked key={setting.name} {...setting} />
      ))}
    </Column>
  ),
};

/** The same in the width a phone leaves. */
export const Narrow: Story = {
  parameters: { visual: { viewport: { width: 390, height: 900 } } },
  render: () => (
    <Column className="w-[342px]">
      {hard.map((setting) => (
        <Marked key={setting.name} {...setting} />
      ))}
    </Column>
  ),
};

/**
 * On the goal, past it, at the end of the scale with the goal still past that, further away than at
 * the start, a goal that lies lower, and switched off: there the marks can be read and not pressed.
 */
export const Standing: Story = {
  parameters: { visual: { viewport: { width: 390, height: 950 } } },
  render: () => (
    <Column className="w-[342px]">
      <Marked {...roof} defaultValue={20} />
      <Marked {...roof} defaultValue={28} />
      <Marked {...courses} defaultValue={40} />
      <Marked {...flow} defaultValue={72} />
      <Marked {...overtime} />
      <Marked {...roof} disabled />
    </Column>
  ),
};

/** Where a slider is narrower than its words, they are a list, from the left mark to the right one. */
export const Tight: Story = {
  parameters: { visual: { viewport: { width: 230, height: 450 } } },
  render: () => (
    <Column className="w-[168px]">
      <Marked {...roof} />
      <Marked {...hour} />
    </Column>
  ),
};

/**
 * One past the end of the scale is text under an arrow, with no line that says it could be pressed:
 * beside another, on rows, as a list, with hidden amounts, before the start of the scale, and with
 * the thumb at the end, which is not there yet. Last one that can be pressed, since the page says
 * it goes further than the scale (`press`).
 */
export const PastTheEnd: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1440 } } },
  render: () => (
    <Column className="w-[342px]">
      {past.map((setting) => (
        <Marked key={setting.name} {...setting} />
      ))}
      <div className="w-[168px]">
        <Marked {...seats} />
      </div>
      <Marked {...seats} defaultValue={150} />
      <Marked {...seats} marks={seats.marks.map((mark) => ({ ...mark, press: true }))} />
    </Column>
  ),
};

/**
 * Marks written in other words than the value: a scale in multiples of today, values without a
 * name, and one between two steps.
 */
export const OtherWords: Story = {
  parameters: { visual: { viewport: { width: 390, height: 480 } } },
  render: () => (
    <Column className="w-[342px]">
      <Marked
        name="Aufträge gegenüber heute"
        defaultValue={1}
        max={3}
        step={0.1}
        format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
        marks={[
          { value: 1, text: "9 im Monat", label: "heute", origin: true },
          { value: 2.25, text: "20 im Monat", label: "füllen die Werkstatt", goal: true },
        ]}
      />
      <Marked {...loudness} />
      <Marked {...warmth} />
    </Column>
  ),
};

/** Under an English provider the values are written in English. */
export const English: Story = {
  parameters: { visual: { viewport: { width: 390, height: 520 } } },
  render: () => (
    <LocaleProvider locale="en">
      <Column className="w-[342px]">
        <Marked
          {...roof}
          name="Insulation of the roof"
          marks={[
            { value: 8, label: "today", origin: true },
            { value: 14, label: "by law" },
            { value: 20, label: "at least", goal: true },
            { value: 26, label: "passive house" },
          ]}
        />
        <Marked
          {...hour}
          name="Price of an hour"
          marks={[
            { value: 52, label: "costs without profit" },
            { value: 68, label: "today", origin: true },
            { value: 70, label: "usual in this town" },
            { value: 84, label: "covers holidays too", goal: true },
            { value: 112, label: "dearest competitor" },
          ]}
        />
      </Column>
    </LocaleProvider>
  ),
};

/** With larger controls, and under a finger: there the rows stand 44px apart. */
export const Comfortable: Story = {
  parameters: { visual: { viewport: { width: 390, height: 700 } } },
  render: () => (
    <div data-density="comfortable" data-pointer="coarse">
      <Column className="w-[342px]">
        <Marked {...roof} />
        <Marked {...hour} />
      </Column>
    </div>
  ),
};
