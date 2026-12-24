import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fn, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { MaskProvider } from "@/components/masked/mask-context";
import { Segment, SegmentedControl } from "@/components/segmented-control/segmented-control";
import { cn } from "@/lib/cn";
import { formatDuration } from "@/lib/format";
import { LocaleProvider } from "@/locale/locale";

import {
  answers,
  callStretches,
  changes,
  everyCall,
  exact,
  minutes,
  slowAnswers,
  type Span,
  topics,
  waiting,
  waits,
} from "./story-durations";
import { TimeSeriesChart, type TimeSeriesChartProps } from "./time-series-chart";
import { TimeSeriesChartGroup, type TimeSeriesChartGroupProps } from "./time-series-chart-group";

const PLOT = '[data-slot="time-series-chart-plot"]';

const meta = {
  title: "Components/TimeSeriesChartFormat",
  component: TimeSeriesChart,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1000, height: 350 }, target: PLOT },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

function Panel({
  title,
  aside,
  className,
  children,
}: {
  title: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("max-w-[56rem]", className)}>
      <CardBar>
        <Heading level={2} size="label">
          {title}
        </Heading>
        {aside}
      </CardBar>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

const Spans = (props: Partial<TimeSeriesChartProps<Span>>) => (
  <TimeSeriesChart
    label="Antwortzeit der Buchsuche"
    data={answers}
    x="tag"
    series={[{ key: "dauer", label: "Antwortzeit" }]}
    format={exact}
    height={200}
    {...props}
  />
);

/**
 * A function in place of `Intl` options, which would write „2,48 Sek.“: „2,48 s“ for a value, and „2 s“
 * beside a line, as the function is told how many decimals the number of a line has.
 */
export const Default: Story = {
  render: () => (
    <Panel title="Antwortzeit der Buchsuche">
      <Spans />
    </Panel>
  ),
};

/** The kit's own as it stands, over a minute: its lines stand a minute apart by the caller's `step`. */
export const OverAMinute: Story = {
  name: "Over a minute",
  render: () => (
    <Panel title="Wartezeit am Telefon">
      <Spans
        label="Wartezeit am Telefon"
        data={waits}
        series={[{ key: "dauer", label: "Wartezeit" }]}
        format={formatDuration}
        step={60}
      />
    </Panel>
  ),
};

/** A span of time has no words for less than nought, so the chart writes the minus before its size. */
export const BelowNought: Story = {
  name: "Below nought",
  render: () => (
    <Panel title="Wartezeit gegenüber der Vorwoche">
      <Spans
        label="Wartezeit gegenüber der Vorwoche"
        data={changes}
        series={[{ key: "dauer", label: "Unterschied" }]}
        format={formatDuration}
      />
    </Panel>
  ),
};

/** Hidden, what the function writes around the digits stays beside the glyphs. */
export const Hidden: Story = {
  render: () => (
    <Panel title="Antwortzeit der Buchsuche">
      <Spans masked />
    </Panel>
  ),
};

/** The way to a target: how far it is, what is possible and what a step takes away, in minutes and seconds. */
export const Way: Story = {
  parameters: { visual: { viewport: { width: 1240, height: 520 } } },
  render: () => (
    <Panel title={waiting.label} className="max-w-[70rem]">
      <TimeSeriesChart
        label={waiting.label}
        data={waiting.days}
        x="tag"
        series={[{ key: "summe", label: waiting.label }]}
        format={formatDuration}
        step={60}
        height={320}
        better="less"
        target={{ value: waiting.target, label: "Ziel" }}
        ahead={{ key: "weiter", low: "tief", high: "hoch", label: "wenn nichts dazukommt" }}
        lift={{ label: "mit einer zweiten Leitung", value: -24 }}
        distance
      />
    </Panel>
  ),
};

const calls = [
  { key: "telefon", label: "Telefonzeit", usual: "ueblich", unusual: "auffaellig" },
] as const;

const Calls = (props: Partial<TimeSeriesChartGroupProps>) => (
  <TimeSeriesChartGroup
    label="Telefonzeit pro Woche nach Anliegen"
    stretches={callStretches}
    better="less"
    {...props}
  >
    <TimeSeriesChart
      total
      label="Alle Anliegen"
      data={everyCall}
      x="woche"
      series={calls}
      format={minutes}
    />
    {topics.map(({ name, weeks }, at) => (
      <TimeSeriesChart
        key={name}
        label={name}
        data={weeks}
        x="woche"
        series={calls}
        format={minutes}
        // What the library counted itself for the first of the two.
        beyond={at === 1 ? [18] : undefined}
      />
    ))}
  </TimeSeriesChartGroup>
);

/**
 * Lanes in hours and minutes: their sums and shares, what each had beyond its usual, and the list. A
 * lane has one line of its own at a round number, so the values are minutes here and not seconds.
 */
export const Lanes: Story = {
  parameters: { visual: { viewport: { width: 1240, height: 720 } } },
  render: () => (
    <Panel title="Telefonzeit pro Woche nach Anliegen" className="max-w-none">
      <Calls />
    </Panel>
  ),
};

/** A stretch is pressed: each figure has its sign before what the function writes. */
export const LanesPressed: Story = {
  name: "Lanes, pressed",
  parameters: { visual: { viewport: { width: 1240, height: 720 } } },
  render: () => (
    <Panel title="Telefonzeit pro Woche nach Anliegen" className="max-w-none">
      <Calls defaultStretch={0} />
    </Panel>
  ),
};

const OnPhone = () => (
  <div className="grid w-[358px] gap-6">
    <Panel title="Antwortzeit der Buchsuche">
      <Spans height={160} />
    </Panel>
    <Panel title="Wartezeit am Telefon">
      <Spans
        label="Wartezeit am Telefon"
        data={waits}
        series={[{ key: "dauer", label: "Wartezeit" }]}
        format={formatDuration}
        step={60}
        height={160}
      />
    </Panel>
    <Panel title="Telefonzeit pro Woche">
      <Calls defaultStretch={0} />
    </Panel>
  </div>
);

/** On a phone, where a text in two units is as wide as it gets. */
export const OnAPhone: Story = {
  name: "On a phone",
  parameters: { visual: { viewport: { width: 390, height: 1640 } } },
  render: OnPhone,
};

const slots = (root: ParentNode, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
/** The numbers of the value axis, from the lowest line up. */
const axisOf = (root: ParentNode) =>
  slots(root, "rolling-number").map((number) =>
    plain(number.querySelector(".sr-only")!.textContent),
  );
const saidIn = (root: ParentNode) => plain(root.querySelector('[aria-live="polite"]')?.textContent);

/** The readout, what the keys say and the table write a value the same, in the reader's language. */
export const Keyboard: Story = {
  render: () => (
    <div className="grid gap-6">
      <Panel title="Antwortzeit der Buchsuche">
        <Spans data={answers.slice(0, 4)} />
      </Panel>
      <LocaleProvider locale="en">
        <Panel title="Response time of the book search">
          <Spans
            label="Response time of the book search"
            series={[{ key: "dauer", label: "Response time" }]}
            data={answers.slice(0, 4)}
          />
        </Panel>
      </LocaleProvider>
    </div>
  ),
  play: async ({ canvasElement, userEvent }) => {
    const [german, english] = slots(canvasElement, "time-series-chart") as [
      HTMLElement,
      HTMLElement,
    ];
    for (const [chart, value, name] of [
      [german, "3,01 s", "Antwortzeit"],
      [english, "3.01 s", "Response time"],
    ] as const) {
      chart.querySelector<HTMLElement>('[data-slot="time-series-chart-plot"][tabindex]')!.focus();
      await userEvent.keyboard("{Home}");
      await waitFor(() => expect(saidIn(chart)).toContain(`${name} ${value}`));
      await expect(plain(slots(chart, "chart-readout")[0]?.textContent)).toContain(value);
      await expect(plain(chart.querySelector("tbody td")?.textContent)).toBe(value);
      await expect(axisOf(chart)).toEqual(["0 s", "1 s", "2 s", "3 s", "4 s"]);
    }
  },
};

/** Other days, other lines: their digits roll as a number's do, and the unit stands. */
export const DigitsRoll: Story = {
  name: "Digits roll",
  parameters: {
    visual: { motion: [{ name: "roll", click: '[data-days="slow"]' }] },
  },
  render: function Render() {
    const [slow, setSlow] = useState("fast");
    return (
      <Panel
        title="Antwortzeit der Buchsuche"
        aside={
          <SegmentedControl
            aria-label="Monat"
            value={slow}
            onValueChange={(next) => setSlow(String(next))}
          >
            <Segment value="slow" data-days="slow">
              Ohne Verzeichnis
            </Segment>
            <Segment value="fast">Mit Verzeichnis</Segment>
          </SegmentedControl>
        }
      >
        <Spans data={slow === "slow" ? slowAnswers : answers} />
      </Panel>
    );
  },
  play: async ({ canvasElement, userEvent }) => {
    await waitFor(() => {
      for (const number of slots(canvasElement, "rolling-number"))
        if (number.dataset.live === undefined) throw new Error("not live yet");
    });
    const [, second] = slots(canvasElement, "rolling-number") as [HTMLElement, HTMLElement];
    const column = second.querySelector('[data-key="i0"]');
    await expect(column).not.toBeNull();
    const before = axisOf(canvasElement)[1];
    await userEvent.click(canvasElement.querySelector('[data-days="slow"]')!);
    await waitFor(() => expect(axisOf(canvasElement)[1]).not.toBe(before));
    // The ones are the same column as before, turned to another digit.
    await expect(second.querySelector('[data-key="i0"]')).toBe(column);
    await expect(second.querySelector('[data-key="post"]')).toHaveTextContent("s");
  },
};

/** How often a function written inline was called. */
let written = 0;

/** A page that draws itself anew with every day the reader reaches, and writes its functions inline. */
function InlinePage() {
  const [day, setDay] = useState<number | null>(null);
  const [renders, setRenders] = useState(0);
  return (
    <Panel
      title={day === null ? "Telefonzeit pro Woche" : `Woche ${day + 1}`}
      aside={<Button onClick={() => setRenders(renders + 1)}>Neu zeichnen ({renders})</Button>}
    >
      <TimeSeriesChartGroup label="Telefonzeit pro Woche" stretches={callStretches}>
        {topics.map(({ name, weeks }) => (
          <TimeSeriesChart
            key={name}
            label={name}
            data={weeks}
            x="woche"
            series={calls}
            format={(amount, options) => {
              written++;
              return formatDuration(amount * 60, options);
            }}
          />
        ))}
      </TimeSeriesChartGroup>
      <Spans
        label="Antwortzeit"
        className="mt-6"
        height={120}
        format={(amount, options) => {
          written++;
          return formatDuration(amount, options);
        }}
        onActiveChange={(at) => setDay(at?.index ?? null)}
      />
    </Panel>
  );
}

/**
 * A function written inline is another one with every render of the page. The charts write their
 * texts anew then, once, and come to rest: nothing measures or renders in a circle.
 */
export const WrittenInline: Story = {
  name: "Written inline",
  parameters: { visual: { viewport: { width: 1240, height: 820 } } },
  render: () => <InlinePage />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
    /** The calls until nothing calls it any more, or as many as there were after two seconds. */
    const untilQuiet = async () => {
      const from = written;
      for (let wait = 0; wait < 10; wait++) {
        const last = written;
        await pause(200);
        if (written === last) return written - from;
      }
      throw new Error(`still writing after two seconds: ${written - from} calls`);
    };
    await untilQuiet();
    const button = canvas.getByRole("button", { name: /Neu zeichnen/ });
    const before = written;
    await userEvent.click(button);
    const once = (await untilQuiet(), written - before);
    await expect(once).toBeGreaterThan(0);
    for (let click = 0; click < 4; click++) await userEvent.click(button);
    await untilQuiet();
    // Every render costs as much as the first, and none more than the one before.
    await expect(written - before).toBeLessThan(once * 7);
    canvasElement.querySelector<HTMLElement>(`${PLOT}[tabindex]`)!.focus();
    await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}");
    await waitFor(() => expect(canvas.getByRole("heading")).toHaveTextContent("Woche 3"));
    await untilQuiet();
  },
};

const served = (
  <MaskProvider masked={false}>
    <div className="grid gap-6">
      <Panel title="Antwortzeit der Buchsuche">
        <Spans />
      </Panel>
      <Panel title="Telefonzeit pro Woche nach Anliegen" className="max-w-none">
        <Calls defaultStretch={0} />
      </Panel>
    </div>
  </MaskProvider>
);

/** From a server the figures and the lines are written as they stay, wide and on a phone. */
export const FromTheServer: Story = {
  name: "From the server",
  render: () => (
    <div className="grid justify-items-start gap-6">
      <div data-host className="w-full" />
      <div data-host className="w-[358px]" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll<HTMLElement>("[data-host]")) {
      host.innerHTML = renderToString(served);
      const lanes = () =>
        slots(host, "time-series-chart-head").map((head) =>
          plain(head.querySelector(".row-start-1.whitespace-nowrap")?.textContent),
        );
      const places = () =>
        slots(host, "time-series-chart-plot").map((plot) => {
          const { left, top, width } = plot.getBoundingClientRect();
          return [left, top, width].map(Math.round);
        });
      const before = [axisOf(host), lanes(), places()];
      await expect(axisOf(host)[1]).toBe("1 s");
      await expect(lanes()[2]).toBe("+18 min");
      const failed = fn();
      const root = hydrateRoot(host, served, { onRecoverableError: failed });
      await waitFor(() =>
        expect(host.querySelectorAll('[data-slot="time-series-chart-stretch"]').length).toBe(2),
      );
      await expect([axisOf(host), lanes(), places()]).toEqual(before);
      await expect(failed).not.toHaveBeenCalled();
      root.unmount();
      host.innerHTML = "";
    }
  },
};
