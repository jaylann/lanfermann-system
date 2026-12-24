import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fireEvent, fn, spyOn, userEvent, waitFor, within } from "storybook/test";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { cn } from "@/lib/cn";

import { Expectation, type ExpectationProps } from "./expectation";
import { ExpectationRow, type ExpectationRowProps } from "./expectation-row";
import {
  beyondLeast,
  blank,
  came,
  early,
  fresh,
  gap,
  hasty,
  judged,
  least,
  long,
  missed,
  opposite,
  planned,
  running,
  short,
  tiny,
  type Trial,
  turning,
  unknown,
  untold,
  wandering,
} from "./story-data";

const meta = {
  title: "Components/Expectation",
  component: Expectation,
  parameters: { layout: "padded", visual: { viewport: { width: 860, height: 440 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const board = (width: number, height: number) => ({
  visual: { viewport: { width, height } },
});

/** What a trial is drawn from, without what the page says of it. */
const dataOf = ({ from, days, expected, chance, judgedFrom, measured }: Trial) => ({
  ...{ from, days, expected, chance, judgedFrom, measured },
});

/** The evening the last of its days was counted on, which is today in these stories. */
const eveningOf = ({ from, measured = [] }: Trial) => {
  const day = new Date(`${from}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + Math.max(0, measured.length - 1));
  return day.toISOString().slice(0, 10);
};

function Sheet({
  of,
  className,
  ...props
}: { of: Trial; className?: string } & Partial<ExpectationProps>) {
  return (
    <Card className={cn("w-full", className)}>
      <CardBar className="h-auto min-h-12 flex-wrap items-baseline justify-between gap-x-6 gap-y-0 py-2.5">
        <Heading level={2} size="label">
          {of.title}
        </Heading>
        <span className="text-sm leading-5 text-fg-muted">
          {of.figure}, {of.when}
        </span>
      </CardBar>
      <CardContent className="px-5">
        <Expectation label={of.title} today={eveningOf(of)} {...dataOf(of)} {...props} />
      </CardContent>
    </Card>
  );
}

const Sheets = ({
  trials,
  className,
  ...props
}: { trials: Trial[]; className?: string } & Partial<ExpectationProps>) => (
  <div className={cn("grid w-full items-start gap-5", className)}>
    {trials.map((of) => (
      <Sheet key={of.title} of={of} {...props} />
    ))}
  </div>
);

/** Under way: what it is so far, where that leads, and from which day on the expected change would show. */
export const Default: Story = {
  parameters: {
    visual: {
      viewport: { width: 860, height: 440 },
      motion: [{ name: "read", hover: '[data-slot="expectation-plot"]' }],
    },
  },
  render: () => <Sheet of={running} />,
};

/** Not begun, under way, over. */
export const Stages: Story = {
  parameters: board(860, 1240),
  render: () => <Sheets trials={[planned, running, came]} />,
};

/** What can come out: less than hoped but clear, not come, the opposite, nobody can say. */
export const Outcomes: Story = {
  parameters: board(1440, 860),
  render: () => <Sheets className="md:grid-cols-2" trials={[early, missed, opposite, untold]} />,
};

/** Too small for its days, days nobody counted, 4 days, 60 days, only just begun, the other way. */
export const Courses: Story = {
  parameters: board(1440, 1280),
  render: () => (
    <Sheets className="md:grid-cols-2" trials={[tiny, gap, short, long, fresh, turning]} />
  ),
};

/** Nobody can say how far chance reaches (`chance={null}`), and nobody counted a single day. */
export const NotKnown: Story = {
  name: "Not known",
  parameters: board(1440, 640),
  render: () => (
    <div className="grid w-full gap-5">
      <Sheets className="md:grid-cols-2" trials={[unknown, blank]} />
      <List trials={[unknown, blank]} />
    </div>
  ),
};

/** As narrow as a phone: the words of the last day stand under the plot, each with its mark. */
export const Phone: Story = {
  parameters: board(390, 2560),
  render: () => <Sheets trials={[planned, running, opposite, gap, fresh]} />,
};

const TRIALS = [
  planned,
  running,
  came,
  early,
  tiny,
  untold,
  opposite,
  missed,
  gap,
  short,
  long,
  fresh,
];

function List({ trials = TRIALS, ...props }: { trials?: Trial[] } & Partial<ExpectationRowProps>) {
  return (
    <Card className="w-full">
      <CardBar>
        <Heading level={2} size="label">
          Was wir erwarten
        </Heading>
      </CardBar>
      <CardContent className="px-5 py-0">
        <ul className="divide-y divide-hairline">
          {trials.map((of) => (
            <li
              key={of.title}
              className="grid items-center gap-x-6 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_24.75rem]"
            >
              <div className="min-w-0">
                <p className="text-control leading-5 font-medium text-pretty text-fg">{of.title}</p>
                <p className="text-sm leading-5 text-pretty text-fg-muted">
                  {of.figure}, {!props.masked && `${of.expects}\u00a0erwartet, `}
                  {of.when}
                </p>
              </div>
              <ExpectationRow {...dataOf(of)} {...props} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/** The same in a list, each in a row whose title the page writes. */
export const Rows: Story = {
  parameters: board(860, 1000),
  render: () => <List />,
};

/** The list on a phone: the answer over its picture. */
export const RowsOnAPhone: Story = {
  parameters: board(390, 1560),
  render: () => <List />,
};

/** A row of a list beside the open one, as narrow as it gets there. */
const Entry = ({ of, isOpen, onOpen }: { of: Trial; isOpen: boolean; onOpen: () => void }) => (
  <li>
    <button
      type="button"
      aria-current={isOpen || undefined}
      onClick={onOpen}
      className={cn(
        "grid w-full grid-cols-[minmax(0,1fr)_9.5rem] items-center gap-x-5 px-5 py-2.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
        isOpen ? "bg-tint" : "hover:bg-hover",
      )}
    >
      <span className="min-w-0">
        <span className="block text-control leading-5 font-medium text-pretty text-fg">
          {of.title}
        </span>
        <span className="block text-sm leading-5 text-fg-muted">
          {of.figure}, {of.when}
        </span>
      </span>
      <ExpectationRow {...dataOf(of)} />
    </button>
  </li>
);

function Beside() {
  const [open, setOpen] = useState(running);
  return (
    <div className="grid w-full items-start gap-5 lg:grid-cols-[minmax(0,29rem)_minmax(0,1fr)]">
      <Card className="overflow-clip">
        <ul className="divide-y divide-hairline">
          {TRIALS.slice(0, 8).map((of) => (
            <Entry key={of.title} of={of} isOpen={of === open} onOpen={() => setOpen(of)} />
          ))}
        </ul>
      </Card>
      <Sheet of={open} />
    </div>
  );
}

/** A list with the open one beside it: where another is opened, only its lines run in. */
export const InTwoColumns: Story = {
  name: "In two columns",
  parameters: {
    visual: {
      viewport: { width: 1240, height: 740 },
      motion: [
        { name: "open", click: "li:nth-child(3) button" },
        {
          name: "another",
          click: "li:nth-child(3) button",
          then: { click: "li:nth-child(1) button", at: 300 },
        },
      ],
    },
  },
  render: () => <Beside />,
};

/** `colors="accent"`: Indigo for what is good news, for a page that keeps to one hue. */
export const Accent: Story = {
  parameters: board(1440, 860),
  render: () => (
    <div className="grid w-full gap-5">
      <Sheets className="md:grid-cols-2" trials={[came, opposite]} colors="accent" />
      <List trials={[came, early, opposite, gap]} colors="accent" />
    </div>
  ),
};

/** Hidden figures: the picture, the days and the answer stay. */
export const Hidden: Story = {
  parameters: board(1440, 1280),
  render: () => (
    <div className="grid w-full gap-5">
      <Sheets className="md:grid-cols-2" trials={[running, early, missed, fresh]} masked />
      <List trials={[planned, running, early, untold]} masked />
    </div>
  ),
};

const bread: Trial = {
  title: "Brot ab 16 Uhr nachbacken statt am Morgen alles",
  figure: "Übrig am Abend",
  when: "Tag 12 von 21",
  expects: "-9 Laibe",
  from: "2026-11-06",
  days: 21,
  expected: -9,
  chance: 4.2,
  measured: [-3, -8, -6.5, -9, -7.2, -8.1, -8.8, -7.9, -8.6, -8.2, -8.4, -8.1],
};

const dearer: Trial = {
  title: "Einlagen 4 € teurer",
  figure: "Verkaufte Einlagen",
  when: "Tag 20 von 28",
  expects: "-6\u00a0%",
  from: "2026-10-29",
  days: 28,
  expected: -0.06,
  chance: 0.04,
  measured: [
    0.04, -0.03, -0.09, -0.11, -0.08, -0.1, -0.12, -0.1, -0.09, -0.1, -0.09, -0.08, -0.09, -0.08,
    -0.085, -0.08, -0.078, -0.08, -0.076, -0.074,
  ],
};

/**
 * Another unit than percent (`format`, `unit`), and a fall that is expected but not hoped for
 * (`better="more"`): it points up as every expectation does, and is red.
 */
export const UnitAndBetter: Story = {
  name: "Unit and better",
  parameters: board(1440, 440),
  render: () => (
    <div className="grid w-full items-start gap-5 md:grid-cols-2">
      <Sheet of={bread} unit="Laibe je Abend" />
      <Sheet of={dearer} better="more" />
    </div>
  ),
};

/** Whole and tenths of a place: a figure that is no share. */
const places = { unit: "Plätze", format: { maximumFractionDigits: 1 } };

/**
 * A place in a search wanders, each day hanging on the one before: chance is given for each day and
 * hardly narrows. Beside it what one figure for the last day would make of the same.
 */
export const ChancePerDay: Story = {
  name: "Chance per day",
  parameters: board(1440, 560),
  render: () => (
    <div className="grid w-full gap-5">
      <div className="grid w-full items-start gap-5 md:grid-cols-2">
        <Sheet of={wandering} {...places} />
        <Sheet of={wandering} {...places} chance={4.47} />
      </div>
      <List trials={[wandering]} {...places} />
    </div>
  ),
};

/**
 * Nothing is judged before a whole week (`judgedFrom={7}`): three days that swung far have no colour
 * and no ring of their own, and the day the change could be told is the seventh. Beside it the same
 * three days judged at once, and under them ten days later.
 */
export const JudgedFrom: Story = {
  name: "Judged from",
  parameters: board(1440, 1060),
  render: () => (
    <div className="grid w-full gap-5">
      <div className="grid w-full items-start gap-5 md:grid-cols-2">
        <Sheet of={hasty} />
        <Sheet of={hasty} judgedFrom={1} />
        <Sheet of={judged} />
        <Sheet of={judged} judgedFrom={1} />
      </div>
      <List trials={[hasty, judged]} />
    </div>
  ),
};

/**
 * Nobody can say how far chance reaches, but how far at least (`chance={{ atLeast: 0.06 }}`): the ground
 * runs out where that ends. Within it a change is chance; beyond it nobody can say.
 */
export const AtLeast: Story = {
  name: "At least",
  parameters: board(1440, 640),
  render: () => (
    <div className="grid w-full gap-5">
      <Sheets className="md:grid-cols-2" trials={[least, beyondLeast]} />
      <List trials={[least, beyondLeast]} />
    </div>
  ),
};

/** Too small for its days, with and without how many it would take (`needs={false}`). */
export const WithoutNeeds: Story = {
  name: "Without needs",
  parameters: board(1440, 600),
  render: () => (
    <div className="grid w-full gap-5">
      <div className="grid w-full items-start gap-5 md:grid-cols-2">
        <Sheet of={tiny} />
        <Sheet of={tiny} needs={false} />
      </div>
      <List trials={[tiny]} needs={false} />
    </div>
  ),
};

/** What the caller knows of chance, as narrow as a phone. */
export const KnownOnAPhone: Story = {
  name: "Known on a phone",
  parameters: board(390, 3290),
  render: () => (
    <div className="grid w-full gap-5">
      <Sheet of={wandering} {...places} />
      <Sheets trials={[hasty, judged, least, beyondLeast]} />
      <List trials={[hasty, judged, least, beyondLeast]} />
    </div>
  ),
};

const onPlot = (canvas: HTMLElement): HTMLElement =>
  canvas.querySelector<HTMLElement>('[data-slot="expectation-plot"]')!;

const Framed = ({ children }: { children: ReactNode }) => (
  <div className="w-[52rem] max-w-full">{children}</div>
);

/** The arrows begin at today and walk the days, each said aloud; Escape leaves. */
export const Keyboard: Story = {
  render: () => (
    <Framed>
      <Sheet of={running} />
    </Framed>
  ),
  play: async ({ canvasElement }) => {
    const live = canvasElement.querySelector('[aria-live="polite"]')!;
    await userEvent.tab();
    await expect(onPlot(canvasElement)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(live).toHaveTextContent(
      "Bis 17. Nov., Tag 9: +7 % im Rahmen des Zufalls, ±15,7 % durch Zufall möglich",
    );
    await userEvent.keyboard("{ArrowLeft}");
    await expect(live).toHaveTextContent("16. Nov., Tag 8:");
    await userEvent.keyboard("{Home}{ArrowLeft}");
    await expect(live).toHaveTextContent("9. Nov., Tag 1:");
    await userEvent.keyboard("{End}{ArrowRight}");
    await expect(live).toHaveTextContent(
      "Bis 6. Dez., Tag 28: +12 % wären erkennbar, ±8,9 % durch Zufall möglich",
    );
    await userEvent.keyboard("{Escape}");
    await expect(
      canvasElement.querySelector('[data-slot="expectation-plot"] [data-shown]'),
    ).toBeNull();
  },
};

/** The days before the first one that is judged are read without a verdict. */
export const KeyboardBeforeJudging: Story = {
  name: "Keyboard before judging",
  render: () => (
    <Framed>
      <Sheet of={hasty} />
    </Framed>
  ),
  play: async ({ canvasElement }) => {
    const live = canvasElement.querySelector('[aria-live="polite"]')!;
    await userEvent.tab();
    await userEvent.keyboard("{Home}{ArrowRight}");
    await expect(live).toHaveTextContent(
      "Bis 16. Nov., Tag 2: +29 % bisher, ±18,7 % durch Zufall möglich",
    );
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
    // Chance alone would let it be told on the fifth day.
    await expect(live).toHaveTextContent(
      "Bis 20. Nov., Tag 6: +12 % wären noch nicht erkennbar, ±10,8 % durch Zufall möglich",
    );
    await userEvent.keyboard("{ArrowRight}");
    await expect(live).toHaveTextContent("Bis 21. Nov., Tag 7: +12 % wären erkennbar");
  },
};

const reopening: Trial = {
  ...running,
  title: "Regal am Eingang umgeräumt",
  figure: "Griffe ins Regal",
  days: 8,
  when: "Tag 1 von 8",
  chance: [0.2, 0.1, 0.1, 0.15, 0.14, 0.11, 0.1, 0.09],
  measured: [0.05],
};

/** Chance may widen again: a day on which it was narrow for a while is not said to tell. */
export const KeyboardWhereChanceWidens: Story = {
  name: "Keyboard where chance widens",
  render: () => (
    <Framed>
      <Sheet of={reopening} />
    </Framed>
  ),
  play: async ({ canvasElement }) => {
    const live = canvasElement.querySelector('[aria-live="polite"]')!;
    await expect(canvasElement).toHaveTextContent("14. Nov.");
    await userEvent.tab();
    await userEvent.keyboard("{Home}{ArrowRight}");
    await expect(live).toHaveTextContent(
      "Bis 10. Nov., Tag 2: +12 % wären noch nicht erkennbar, ±10 % durch Zufall möglich",
    );
    await userEvent.keyboard("{End}{ArrowLeft}{ArrowLeft}");
    await expect(live).toHaveTextContent("Bis 14. Nov., Tag 6: +12 % wären erkennbar");
  },
};

/** Where only the least of chance is known, each day that was counted says so. */
export const KeyboardAtLeast: Story = {
  name: "Keyboard at least",
  render: () => (
    <Framed>
      <Sheet of={beyondLeast} />
    </Framed>
  ),
  play: async ({ canvasElement }) => {
    const live = canvasElement.querySelector('[aria-live="polite"]')!;
    await userEvent.tab();
    await userEvent.keyboard("{End}");
    await expect(live).toHaveTextContent(
      "Bis 8. Nov., Tag 28: +12,6 % bisher, mindestens ±5 % durch Zufall möglich",
    );
  },
};

/** Nobody can say that it swings at all: no ground, and nothing that would run out. */
const nothingAtLeast: Trial = { ...least, chance: { atLeast: 0 } };

function Hydrated({ onReady, children }: { onReady: () => void; children: ReactNode }) {
  useEffect(onReady, [onReady]);
  return children;
}

/** What a server writes is what stays, wide and narrow: nothing of it is measured or judged anew. */
export const FromTheServer: Story = {
  name: "From the server",
  render: () => (
    <div className="grid justify-items-start gap-6">
      <div data-host className="w-[820px] max-w-full" />
      <div data-host className="w-[358px]" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll<HTMLElement>("[data-host]"))
      for (const of of [wandering, hasty, judged, least, beyondLeast, nothingAtLeast]) {
        const [ready, failed] = [fn(), fn()];
        const warned = spyOn(console, "error");
        const page = (
          <Hydrated onReady={ready}>
            <Expectation label={of.title} today={eveningOf(of)} drawIn={false} {...dataOf(of)} />
            <ExpectationRow {...dataOf(of)} />
          </Hydrated>
        );
        host.innerHTML = renderToString(page);
        const drawn = () =>
          [...host.querySelectorAll("p, li, svg, [data-slot]")].map((part) => {
            const { left, top, width, height } = part.getBoundingClientRect();
            return [part.textContent, ...[left, top, width, height].map(Math.round)].join(" ");
          });
        const before = drawn();
        const root = hydrateRoot(host, page, { onRecoverableError: failed });
        await waitFor(() => expect(ready).toHaveBeenCalled());
        await expect(drawn()).toEqual(before);
        await expect(failed).not.toHaveBeenCalled();
        await expect(warned).not.toHaveBeenCalled();
        warned.mockRestore();
        root.unmount();
        host.innerHTML = "";
      }
  },
};

/** The pointer reads the day it is nearest to, also one ahead; days nobody counted have no place. */
export const Pointer: Story = {
  render: () => (
    <Framed>
      <Sheet of={gap} />
    </Framed>
  ),
  play: async ({ canvasElement }) => {
    const plot = onPlot(canvasElement);
    const { left, top, width } = plot.getBoundingClientRect();
    const at = (share: number, pointerType = "mouse") => ({
      ...{ clientX: left + share * width, clientY: top + 40, bubbles: true },
      ...{ pointerType, pointerId: pointerType === "mouse" ? 1 : 7 },
    });
    // 24 of its 28 days are counted: the ninth stands at 9/24, and the next one is the 14th.
    await fireEvent.pointerMove(plot, at(9 / 24));
    await expect(within(plot).getByText("Bis 3. Nov., Tag 9")).toBeInTheDocument();
    await fireEvent.pointerMove(plot, at(10 / 24));
    await expect(within(plot).getByText("Bis 8. Nov., Tag 14")).toBeInTheDocument();
    await fireEvent.pointerMove(plot, at(0.999));
    await expect(within(plot).getByText("Bis 22. Nov., Tag 28")).toBeInTheDocument();
    // React hears a pointer leave by where it goes.
    await fireEvent.pointerOut(plot, { ...at(1.1), relatedTarget: document.body });
    await expect(plot.querySelector("[data-shown]")).toBeNull();
    // A finger reads while it is down.
    await fireEvent.pointerDown(plot, at(9 / 24, "touch"));
    await expect(within(plot).getByText("Bis 3. Nov., Tag 9")).toBeInTheDocument();
    await fireEvent.pointerUp(plot, at(9 / 24, "touch"));
    await expect(plot.querySelector("[data-shown]")).toBeNull();
  },
};
