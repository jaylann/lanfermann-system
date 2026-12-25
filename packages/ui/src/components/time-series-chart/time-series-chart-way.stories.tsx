import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import {
  almost,
  climbing,
  endsThere,
  members,
  mentioned,
  newcomer,
  onTop,
  passing,
  past,
  pottery,
  ratings,
  readsThere,
  there,
  waste,
  type WayDay,
  type WaySample,
  young,
} from "./story-way";
import {
  TimeSeriesChart,
  type TimeSeriesChartLift,
  type TimeSeriesChartProps,
} from "./time-series-chart";

const wide = { width: 1160, height: 520 };
const phone = { width: 390, height: 680 };

const meta = {
  title: "Components/TimeSeriesChartWay",
  component: TimeSeriesChart,
  parameters: {
    layout: "padded",
    visual: { viewport: wide, target: '[data-slot="time-series-chart-plot"]' },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const small = { label: "mit dem nächsten Schritt", value: 148 };
const large = { label: "mit dem nächsten Schritt", value: 2600 };

/** A figure on its card, with the way to its target. */
function Way({
  of,
  children,
  ...chart
}: { of: WaySample; children?: React.ReactNode } & Partial<TimeSeriesChartProps<WayDay>>) {
  return (
    <Card className="mx-auto w-full max-w-[70rem]">
      <CardBar>
        <Heading level={2} size="label">
          {of.label}
        </Heading>
        {children}
      </CardBar>
      <CardContent className="px-5 py-4">
        <TimeSeriesChart
          label={of.label}
          data={of.days}
          x="tag"
          series={[{ key: "summe", label: of.label }]}
          format={of.format}
          height={340}
          target={{ value: of.target, label: "Ziel" }}
          ahead={{ key: "weiter", low: "tief", high: "hoch", label: "wenn nichts dazukommt" }}
          distance
          {...chart}
        />
      </CardContent>
    </Card>
  );
}

const broadcast = { key: "ohne", label: "nach dem Fernsehbeitrag" } as const;

/**
 * How far it is to the target if nothing changes: the way there dotted on the ground of what is
 * possible, the distance measured at its end, and a rise that will pass set off with its level.
 */
export const Default: Story = {
  render: () => <Way of={pottery} passing={broadcast} lift={small} />,
};

/** A step large enough to be seen on the way: a second line that leaves the first. */
export const LargeStep: Story = {
  name: "Large step",
  render: () => <Way of={pottery} passing={broadcast} lift={large} />,
};

/** The same where the caller knows it day by day: two courses, one from January, one in March. */
export const StepByDay: Story = {
  name: "Step known by day",
  render: () => (
    <Way of={pottery} passing={broadcast} lift={{ label: "mit zwei Kursen", key: "mitSchritt" }} />
  ),
};

const steps: { name: string; lift: TimeSeriesChartLift<WayDay> }[] = [
  { name: "Gutscheine", lift: { label: "mit Gutscheinen", value: 148 } },
  { name: "Zwei Kurse", lift: { label: "mit zwei Kursen", value: 2600 } },
];

/** Picking a step: its line leaves the first one, its piece grows on the measure, no figure moves. */
function Picking() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <Way
      of={pottery}
      passing={broadcast}
      drawIn={false}
      lift={steps.find(({ name }) => name === picked)?.lift ?? null}
    >
      <div className="ml-auto flex gap-2">
        {steps.map(({ name }) => (
          <Button
            key={name}
            variant="secondary"
            size="sm"
            aria-pressed={picked === name}
            onClick={() => setPicked((old) => (old === name ? null : name))}
          >
            {name}
          </Button>
        ))}
      </div>
    </Way>
  );
}

export const PickAStep: Story = {
  name: "Pick a step",
  parameters: {
    visual: {
      motion: [
        { name: "small", click: 'button:has-text("Gutscheine")', frames: 8 },
        { name: "large", click: 'button:has-text("Zwei Kurse")', frames: 8 },
      ],
    },
  },
  render: () => <Picking />,
};

/** Nearly there: a distance too short for a dimension line is a plain bar. */
export const AlmostThere: Story = {
  name: "Almost there",
  render: () => <Way of={almost} />,
};

/** The step is enough: its piece goes past the target, and what is left says so in words. */
export const StepIsEnough: Story = {
  name: "The step is enough",
  render: () => <Way of={almost} lift={{ ...small, value: 740 }} />,
};

/** Past the target by the end, but not surely: the figure keeps the text colour. */
export const PastTheTarget: Story = {
  name: "Past the target",
  render: () => <Way of={past} />,
};

/** Reached, and it stays there even at the poorer end of what is possible: green. */
export const Reached: Story = { render: () => <Way of={there} /> };

/** Too little is known to say where it goes: the plot ends today, and the distance is today's. */
export const NotSaidYet: Story = {
  name: "Not said yet",
  render: () => <Way of={young} />,
};

/** A target to stay under, in a unit that is no money. */
export const StayUnder: Story = {
  name: "Stay under",
  render: () => (
    <Way
      of={waste}
      better="less"
      ahead={{ key: "weiter", low: "tief", high: "hoch" }}
      lift={{ ...small, value: -260 }}
    />
  ),
};

/** With Indigo in place of the green (`colors="accent"`), on a chart that has no step to pick. */
export const Accent: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Way of={pottery} passing={broadcast} colors="accent" />
      <Way of={there} colors="accent" />
    </div>
  ),
  parameters: { visual: { viewport: { width: 1160, height: 1000 } } },
};

/**
 * Without the measure, for a part beside the chart that says how far it is: the marks have their
 * names over the plot, and every figure stands with that part.
 */
export const WithoutDistance: Story = {
  name: "Without the distance",
  parameters: { visual: { viewport: { width: 1160, height: 560 } } },
  render: () => <Way of={pottery} passing={broadcast} lift={large} distance={false} />,
};

/** What happened stands under the plot, as the words of today are over it; a year to compare in grey. */
export const WithMarkers: Story = {
  name: "With markers and a comparison",
  parameters: { visual: { viewport: { width: 1160, height: 640 } } },
  render: () => (
    <Way
      of={pottery}
      passing={broadcast}
      lift={small}
      series={[
        { key: "summe", label: "Dieses Jahr" },
        { key: "vorjahr", label: "Vorjahr", kind: "comparison" },
      ]}
      markers={[
        { at: "2026-08-14", label: "Sommermarkt", kind: "Aktion" },
        { at: "2026-09-02", label: "Neue Preise", kind: "Änderung", minor: true },
        { at: "2026-10-31", label: "Fernsehbeitrag", kind: "Presse" },
        { at: "2026-11-18", label: "Neue Öffnungszeiten", kind: "Änderung" },
      ]}
    />
  ),
};

/** By month, two years back and one ahead: „Jetzt“ in the place of today, and a step on few points. */
export const ByMonth: Story = {
  name: "By month",
  parameters: { visual: { viewport: { width: 1160, height: 460 } } },
  render: () => (
    <Card className="mx-auto w-full max-w-[70rem]">
      <CardBar>
        <Heading level={2} size="label">
          Mitglieder
        </Heading>
      </CardBar>
      <CardContent className="px-5 py-4">
        <TimeSeriesChart
          label="Mitglieder"
          data={members}
          x="monat"
          series={[{ key: "mitglieder", label: "Mitglieder" }]}
          format={{ maximumFractionDigits: 0 }}
          zero={false}
          height={280}
          target={{ value: 320, label: "Ziel" }}
          ahead={{ key: "weiter", low: "tief", high: "hoch" }}
          lift={{ label: "mit dem Sommerkurs", value: 10 }}
          distance
        />
      </CardContent>
    </Card>
  ),
};

/** The figures hidden: glyphs in their place, and the lines as they are. */
export const Masked: Story = {
  render: () => (
    <MaskProvider masked>
      <Way of={pottery} passing={broadcast} lift={small} />
    </MaskProvider>
  ),
};

const left = { key: "ohne", ahead: "mitRest", label: "nach dem Fernsehbeitrag" } as const;

/**
 * The estimate is of the level without the rise, so it sets off from that level today, and the rise
 * closes on it over the days it still has.
 */
export const RisePasses: Story = {
  name: "The rise passes",
  render: () => <Way of={passing} passing={left} lift={small} />,
};

/** The same where nobody says how the rise passes: it ends today, and nothing crashes tomorrow. */
export const RiseEndsToday: Story = {
  name: "The rise ends today",
  render: () => <Way of={passing} passing={broadcast} />,
};

const listing = { key: "ohne", ahead: "mitRest", label: "nach der Erwähnung" } as const;
const climb = { label: "mit dem nächsten Schritt", value: 1.6 };

/** A place in a ranking: 1 stands on top, and what is missing is counted in places. */
export const Ranks: Story = {
  render: () => <Way of={climbing} reversed lift={climb} />,
};

/** Higher than it will stay: a climb has a plus, though the number gets smaller. */
export const RanksRise: Story = {
  name: "Ranks, a rise that passes",
  render: () => <Way of={mentioned} reversed passing={listing} lift={climb} />,
};

/** At the aim, and it stays there even at the poorer end of what is possible. */
export const RanksReached: Story = {
  name: "Ranks, reached",
  render: () => <Way of={onTop} reversed />,
};

const reading = (height?: number) => (
  <div className="flex flex-col gap-6">
    <Way of={readsThere} reversed ahead={undefined} height={height} />
    <Way of={endsThere} reversed height={height} />
  </div>
);

/**
 * Both ends are written as their aim is, 5.03 and 5.04 as „5,0“: they are there, and nothing is said
 * or drawn to be missing. In colour only today's, since the estimate may still fall short.
 */
export const RanksReadAsReached: Story = {
  name: "Ranks, read as reached",
  parameters: { visual: { viewport: { width: 1160, height: 800 } } },
  render: () => reading(),
};

export const RanksReadAsReachedPhone: Story = {
  name: "Ranks, read as reached, phone",
  parameters: { visual: { viewport: { width: 390, height: 1100 } } },
  render: () => reading(220),
};

/** Too short a time to say where it goes: how far it is today. */
export const RanksNotSaidYet: Story = {
  name: "Ranks, not said yet",
  render: () => <Way of={newcomer} reversed />,
};

export const RanksPhone: Story = {
  name: "Ranks, phone",
  parameters: { visual: { viewport: { width: 390, height: 720 } } },
  render: () => <Way of={mentioned} reversed passing={listing} lift={climb} height={220} />,
};

/** Ratings from 1 to 5: no line of the axis goes past what there can be (`max`). */
export const Limit: Story = {
  render: () => <Way of={ratings} max={5} zero={false} lift={null} />,
};

/** Without the measure a step too small for a line of its own is named with its amount all the same. */
export const TinyStep: Story = {
  name: "Tiny step",
  parameters: { visual: { viewport: { width: 1160, height: 560 } } },
  render: () => <Way of={passing} passing={left} lift={{ ...small, value: 3 }} distance={false} />,
};

/** In English, with its own order of a unit and a date. */
export const English: Story = {
  render: () => (
    <LocaleProvider locale="en">
      <Way
        of={{ ...pottery, label: "Income over the last 30 days" }}
        target={{ value: pottery.target, label: "Goal" }}
        ahead={{ key: "weiter", low: "tief", high: "hoch", label: "if nothing is added" }}
        passing={{ key: "ohne", label: "after the TV report" }}
        lift={{ label: "with the next step", value: 148 }}
      />
    </LocaleProvider>
  ),
};

/** On a phone the words are rows under the plot, the answer first. */
export const Phone: Story = {
  parameters: { visual: { viewport: phone } },
  render: () => <Way of={pottery} passing={broadcast} lift={large} height={220} />,
};

/** On a phone with today at the plot's end. */
export const PhoneNotSaidYet: Story = {
  name: "Phone, not said yet",
  parameters: { visual: { viewport: { width: 390, height: 520 } } },
  render: () => <Way of={young} height={220} />,
};

/**
 * The arrows walk on from today into the days ahead, and every point is said with what is estimated
 * there; End jumps to the last of them.
 */
export const Keyboard: Story = {
  render: () => <Way of={pottery} passing={broadcast} lift={large} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const plot = canvas.getByRole("group", { name: /Einnahmen der letzten 30 Tage/ });
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    const said = canvasElement.querySelector('[aria-live="polite"]');

    await step(
      "The first arrow stands on today, the last measured day, with its rise",
      async () => {
        await userEvent.tab();
        await expect(plot).toHaveFocus();
        await userEvent.keyboard("{ArrowRight}");
        await waitFor(() => expect(readout()).toHaveTextContent("18. Nov. 2026"));
        await expect(readout()).not.toHaveTextContent("wenn nichts dazukommt");
        await expect(readout()).toHaveTextContent(/\+1\.170 €\s*nach dem Fernsehbeitrag/);
      },
    );

    await step("The next one walks into the days ahead, and says the estimate there", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(readout()).toHaveTextContent("19. Nov. 2026"));
      await expect(readout()).toHaveTextContent("wenn nichts dazukommt");
      await expect(said).toHaveTextContent(/19\. Nov\..*wenn nichts dazukommt/);
    });

    await step("End stands on the last estimate, with its range and the step", async () => {
      await userEvent.keyboard("{End}");
      await waitFor(() => expect(readout()).toHaveTextContent("31. März 2027"));
      await expect(readout()).toHaveTextContent(/4\.380 €\s*wenn nichts dazukommt/);
      await expect(readout()).toHaveTextContent(/4\.250 bis 5\.350 €\s*möglich/);
      await expect(readout()).toHaveTextContent(/6\.980 €\s*mit dem nächsten Schritt/);
      await expect(said).toHaveTextContent(/wenn nichts dazukommt 4\.380 €, möglich/);
    });

    await step("On a day between a step only sketched there is said by where it ends", async () => {
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(readout()).toHaveTextContent("30. März 2027"));
      await expect(readout()).toHaveTextContent(/am Ende 6\.980 €\s*mit dem nächsten Schritt/);
    });
  },
};

/** Of the days ahead the first five and the last: the arrows would be a long while on the way. */
const soon = {
  ...mentioned,
  days: mentioned.days.filter((_, index, { length }) => index < 176 || index === length - 1),
};

/** On a chart of ranks the places are said as they are, and what a rise makes as the line goes. */
export const RanksKeyboard: Story = {
  name: "Ranks, keyboard",
  render: () => <Way of={soon} reversed passing={listing} lift={climb} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    const said = canvasElement.querySelector('[aria-live="polite"]');
    await userEvent.tab();
    await expect(canvas.getByRole("group", { name: /Platz im Kursverzeichnis/ })).toHaveFocus();

    await step("At the end the rise is gone, and the step ends higher up", async () => {
      await userEvent.keyboard("{End}");
      await waitFor(() => expect(readout()).toHaveTextContent("31. März 2027"));
      await expect(readout()).toHaveTextContent(/8,2\s*wenn nichts dazukommt/);
      await expect(readout()).toHaveTextContent(/6,6\s*mit dem nächsten Schritt/);
      await expect(readout()).not.toHaveTextContent("nach der Erwähnung");
    });

    await step("Tomorrow what is left of it is said beside the level it stands on", async () => {
      await userEvent.keyboard("{ArrowLeft}".repeat(5));
      await waitFor(() => expect(readout()).toHaveTextContent("19. Nov. 2026"));
      await expect(readout()).toHaveTextContent(/9,1\s*wenn nichts dazukommt/);
      await expect(readout()).toHaveTextContent(/\+3,\d Plätze\s*nach der Erwähnung/);
      await expect(said).toHaveTextContent(/nach der Erwähnung \+3,\d Plätze/);
    });

    await step("Today it is said beside the place", async () => {
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(readout()).toHaveTextContent("18. Nov. 2026"));
      await expect(readout()).toHaveTextContent(/5,9\s*Platz im Kursverzeichnis/);
      await expect(readout()).toHaveTextContent(/\+3,2 Plätze\s*nach der Erwähnung/);
    });
  },
};

/** The pointer reads both ways ahead from where they part, and what will pass before today. */
export const Pointer: Story = {
  render: () => <Way of={pottery} passing={broadcast} lift={large} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const plot = canvas.getByRole("group", { name: /Einnahmen der letzten 30 Tage/ });
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    const to = async (day: number) => {
      const box = plot.getBoundingClientRect();
      const [clientX, clientY] = [box.left + (day / 303) * box.width, box.top + 40];
      await userEvent.pointer({ target: plot, coords: { clientX, clientY } });
    };
    await to(303);
    await waitFor(() => expect(readout()).toHaveTextContent("31. März 2027"));
    await expect(readout()).toHaveTextContent(/6\.980 €\s*mit dem nächsten Schritt/);
    await to(250);
    await waitFor(() => expect(readout()).toHaveTextContent("6. Feb. 2027"));
    await expect(readout()).toHaveTextContent(/4\.380 €\s*wenn nichts dazukommt/);
    await expect(readout()).toHaveTextContent(/am Ende 6\.980 €\s*mit dem nächsten Schritt/);
    // Before it leaves the first way there is no line of it to name.
    await to(172);
    await waitFor(() => expect(readout()).toHaveTextContent("wenn nichts dazukommt"));
    await expect(readout()).not.toHaveTextContent("mit dem nächsten Schritt");
    await to(160);
    await waitFor(() => expect(readout()).toHaveTextContent("8. Nov. 2026"));
    await expect(readout()).toHaveTextContent(/nach dem Fernsehbeitrag/);
    await expect(readout()).not.toHaveTextContent("wenn nichts dazukommt");
  },
};

/** Picking a step moves none of the words that stand there already. */
export const PickedStep: Story = {
  name: "Picked step",
  render: () => <Picking />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const places = () =>
      ["target", "ahead", "range"].map(
        (mark) => canvasElement.querySelector(`li[data-mark="${mark}"]`)!.getBoundingClientRect().y,
      );
    const before = places();
    const step = () => canvasElement.querySelector('li[data-mark="fork"]:not([data-gone])');
    await expect(step()).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Zwei Kurse" }));
    await expect(step()).toHaveTextContent(/\+2\.600 €\s*mit zwei Kursen/);
    await expect(step()).toHaveTextContent(/dann fehlen noch\s*1\.420 €/);
    await expect(places()).toEqual(before);
    await userEvent.click(canvas.getByRole("button", { name: "Zwei Kurse" }));
    await waitFor(() => expect(step()).toBeNull());
  },
};

/** The year before beside it, with a button that puts a step away and one that hides the figures. */
function Hiding() {
  const [step, setStep] = useState(true);
  const [masked, setMasked] = useState(false);
  return (
    <MaskProvider masked={masked}>
      <Way
        of={pottery}
        drawIn={false}
        lift={step ? large : null}
        series={[
          { key: "summe", label: "Dieses Jahr" },
          { key: "ohne", label: "Vorjahr", kind: "comparison" },
        ]}
      >
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setStep(false)}>
            Ohne Schritt
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setMasked(true)}>
            Zahlen ausblenden
          </Button>
        </div>
      </Way>
    </MaskProvider>
  );
}

/** What goes leaves nothing behind: no figure of a step put away, no way of a line that is hidden. */
export const Hidden: Story = {
  render: () => <Hiding />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const marks = () => canvasElement.querySelectorAll("li[data-mark]").length;

    await step("The way goes with its line, and comes back with it", async () => {
      const before = marks();
      await expect(before).toBeGreaterThan(0);
      await userEvent.click(canvas.getByRole("button", { name: "Dieses Jahr" }));
      await waitFor(() => expect(marks()).toBe(0));
      await expect(canvasElement).not.toHaveTextContent("Es fehlen voraussichtlich");
      await userEvent.click(canvas.getByRole("button", { name: "Dieses Jahr" }));
      await waitFor(() => expect(marks()).toBe(before));
    });

    await step("A step put away keeps no figure once they are hidden", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Ohne Schritt" }));
      await userEvent.click(canvas.getByRole("button", { name: "Zahlen ausblenden" }));
      await waitFor(() => expect(canvasElement).not.toHaveTextContent("4.380"));
      await expect(canvasElement.innerHTML).not.toMatch(/2\.600|1\.420/);
    });
  },
};
