import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Slider, SliderControl, SliderLabel, SliderValue } from "@/components/slider/slider";
import { shownOf } from "@/components/time-series-chart/story-markers";
import { cn } from "@/lib/cn";
import { LocaleProvider } from "@/locale/locale";

import { RateChart, type RateChartProps } from "./rate-chart";
import {
  busy,
  calm,
  events,
  holes,
  months,
  parcels,
  parcelsBefore,
  repairs,
  shop,
  sparse,
  tiny,
  weeks,
  weighed,
} from "./story-data";

const PLOT = '[data-slot="rate-chart-plot"]';

const meta = {
  title: "Components/RateChart",
  component: RateChart,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 832, height: 430 }, target: PLOT },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** As it stands in an app: on a card under its name, which says what the share is. */
function Rate({
  title,
  wide = false,
  ...chart
}: Partial<RateChartProps> & { title: string; wide?: boolean }) {
  return (
    <Card className={cn("w-full", wide ? "max-w-[66rem]" : "max-w-[50rem]")}>
      <CardBar>
        <Heading level={2} size="label">
          {title}
        </Heading>
      </CardBar>
      <CardContent className="px-5">
        <RateChart label={title} data={shop} of="Besuchen" {...chart} />
      </CardContent>
    </Card>
  );
}

const orderRate = "Bestellquote, je vier Wochen";

/**
 * A year of a small shop's order page, with what happened. Four of twelve stretches left what
 * chance allows for so few visits; the others only look as if they had.
 */
export const Default: Story = {
  parameters: {
    visual: {
      viewport: { width: 832, height: 470 },
      motion: [
        { name: "read", hover: PLOT },
        { name: "leave", hover: PLOT, then: { click: "h2", at: 600 } },
        { name: "keys", focus: PLOT, key: "Home" },
      ],
    },
  },
  render: () => <Rate title={orderRate} markers={events} />,
};

/** Its marks told apart: a name and a day for what counts, a notch for the rest. */
export const Named: Story = {
  parameters: { visual: { viewport: { width: 1100, height: 520 } } },
  render: () => <Rate title={orderRate} markers={weighed} wide />,
};

/** The same shares with many visits: chance has hardly any room, and most stretches differ. */
export const ManyVisits: Story = {
  name: "Many visits",
  render: () => <Rate title={orderRate} data={busy} />,
};

/** Up and down, and all of it chance: the answer is one line of words. */
export const Calm: Story = {
  render: () => <Rate title={orderRate} data={calm} />,
};

/** Four things that are no low share: nought, not known, too few to say, still being counted. */
export const Unsure: Story = {
  parameters: { visual: { viewport: { width: 832, height: 460 } } },
  render: () => <Rate title={orderRate} data={holes} incomplete />,
};

/** Hardly any visits: no stretch says anything, and the chart says so instead of drawing a course. */
export const TooFew: Story = {
  name: "Too few",
  parameters: { visual: { viewport: { width: 832, height: 300 } } },
  render: () => (
    <Rate
      title="Bestellquote, je zwei Wochen"
      data={sparse}
      markers={[{ ...events[0]!, at: "2026-10-01", label: "Anzeige im Gemeindeblatt" }]}
    />
  ),
};

/** Two years of weeks: the ground is evened out, and what is clear are dots. */
export const TwoYears: Story = {
  name: "Two years",
  render: () => <Rate title="Bestellquote, je Woche" data={weeks} />,
};

/** Shares under one percent are written with two decimals. */
export const TinyShares: Story = {
  name: "Tiny shares",
  render: () => (
    <Rate title="Reklamationsquote, je vier Wochen" data={tiny} of="Bestellungen" better="less" />
  ),
};

/** Whole months, held against a promise, where less is better. */
export const LessIsBetter: Story = {
  name: "Less is better",
  render: () => (
    <Rate title="Stornoquote je Monat" data={months} of="Bestellungen" usual={0.03} better="less" />
  ),
};

/**
 * Held against the weeks before a change, which were counted themselves: chance has more room than
 * beside a promised rate, and only what a comparison of the two calls clear is clear.
 */
export const CountedUsual: Story = {
  name: "Counted usual",
  render: () => (
    <Rate
      title="Retourenquote je Woche seit dem neuen Karton"
      data={parcels}
      of="Paketen"
      usual={parcelsBefore}
      better="less"
      words={{ usual: "mit dem alten Karton" }}
    />
  ),
};

/**
 * Held against a rate somebody else tells, with about how many it rests on. The ground is as wide as
 * with so many counts, and nothing on the page says that they were counted.
 */
export const EstimatedUsual: Story = {
  name: "Estimated usual",
  render: () => (
    <Rate
      title={orderRate}
      usual={{ rate: 0.078, about: 1200 }}
      words={{ usual: "laut Umfrage" }}
    />
  ),
};

/** Where no stretch holds enough, both are written: what was counted here, and what is told of there. */
export const EstimatedUsualTooFew: Story = {
  name: "Estimated usual, too few",
  parameters: { visual: { viewport: { width: 832, height: 260 } } },
  render: () => (
    <Rate
      title="Bestellquote, je zwei Wochen"
      data={sparse}
      usual={{ rate: 0.078, about: 1200 }}
      words={{ usual: "laut Umfrage" }}
    />
  ),
};

/**
 * The page has a rule of its own, that everything under a tenth is reported, and says which weeks
 * differ (`unusual`). The ground gives way at the two it would have held.
 */
export const OwnVerdict: Story = {
  name: "Own verdict",
  render: () => (
    <Rate
      title="Retourenquote je Woche seit dem neuen Karton"
      data={parcels.map((one) => ({ ...one, unusual: one.part! / one.whole! < 0.1 }))}
      of="Paketen"
      usual={parcelsBefore}
      better="less"
      words={{ usual: "mit dem alten Karton" }}
    />
  ),
};

/**
 * Repairs per bicycle are no share: one can come in twice, and there are more of them than bicycles.
 * Chance has more room for such counts. `format` writes them as what they are, 1,12 for each.
 */
export const NoShare: Story = {
  name: "No share",
  parameters: { visual: { viewport: { width: 832, height: 470 } } },
  render: () => (
    <Rate
      title="Reparaturen je Leihrad und Monat"
      data={repairs}
      of="Rädern"
      share={false}
      format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
      better="less"
      markers={[
        { at: "2026-07-04", label: "Dreißig Räder mit neuen Bremsen", kind: "Umbau" },
        { at: "2026-10-12", label: "Werkstatt mit zweitem Montageplatz", kind: "Werkstatt" },
      ]}
    />
  ),
};

/**
 * A second level with its name: here the rate a slider beside the chart stands at. It judges nothing,
 * and its name stands in the answer, where no line can run through it.
 */
export const Target: Story = {
  render: () => <Rate title={orderRate} target={{ value: 0.1, label: "Ziel" }} />,
};

/** The same on a phone, with a name that takes two lines, right under a share it would run through. */
export const TargetPhone: Story = {
  name: "Target, phone",
  parameters: { visual: { viewport: { width: 320, height: 520 } } },
  render: () => (
    <Rate
      title={orderRate}
      target={{ value: 0.112, label: "ab hier trägt sich der kostenlose Versand" }}
    />
  ),
};

/** `colors="accent"`: Indigo for good news, for a page that keeps to one hue. */
export const Accent: Story = {
  render: () => <Rate title={orderRate} data={busy} colors="accent" />,
};

/** Hidden shares and counts: how it went, and how clearly, still shows. */
export const Masked: Story = {
  render: () => <Rate title={orderRate} masked />,
};

/** One stretch by itself has nothing it could be held against. */
export const First: Story = {
  parameters: { visual: { viewport: { width: 832, height: 180 } } },
  render: () => <Rate title={orderRate} data={shop.slice(-1)} />,
};

export const Empty: Story = {
  render: () => <Rate title={orderRate} data={[]} />,
};

/** On a phone the readout stands over the plot, so the finger covers nothing it says. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 520 } } },
  render: () => <Rate title={orderRate} markers={events} />,
};

/** As a test: the first days under the plot stand apart at any width, and there is never one alone. */
export const DatesApart: Story = {
  render: () => (
    <div data-testid="box" className="flex flex-col gap-6">
      {(["de", "en"] as const).map((locale) => (
        <LocaleProvider key={locale} locale={locale}>
          <RateChart label={`Bestellquote, ${locale}`} data={shop} of="Besuchen" markers={events} />
          <RateChart label={`Reklamationsquote, ${locale}`} data={parcels} of="Paketen" />
        </LocaleProvider>
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    const box = canvas.getByTestId("box");
    const wrong: string[] = [];
    for (let width = 280; width <= 1300; width += 12) {
      box.style.width = `${width}px`;
      for (const row of canvasElement.querySelectorAll(".chart-ticks")) {
        const days = [...row.querySelectorAll("span")].flatMap((day) => {
          const { left, right, width: wide } = day.getBoundingClientRect();
          return wide > 0 ? [{ text: day.textContent, left, right }] : [];
        });
        if (days.length < 2) wrong.push(`${width}: only ${days[0]?.text}`);
        days.slice(1).forEach((day, index) => {
          const before = days[index]!;
          // 6px as reckoned from the letters, which the drawn ones may miss by a little.
          if (day.left < before.right + 4) wrong.push(`${width}: ${before.text} | ${day.text}`);
        });
      }
    }
    await expect(wrong).toEqual([]);
  },
};

/** The list of what happened that is open: it stands at the end of the page. */
const listOf = () => within(document.body).getByRole("dialog", { name: "Ereignisse" });

export const Keyboard: Story = {
  args: { onActiveChange: fn(), onPointClick: fn() },
  render: (handlers) => <Rate title={orderRate} markers={events} {...handlers} />,
  play: async ({ args, canvas, canvasElement, userEvent, step }) => {
    const { onActiveChange, onPointClick } = args as Record<string, ReturnType<typeof fn>>;
    const plot = canvas.getByRole("group", { name: /Bestellquote/ });
    const readout = () => canvasElement.querySelector('[data-slot="chart-readout"]');
    const said = canvasElement.querySelector('[aria-live="polite"]');

    await step("Tab reaches the plot, the first arrow the latest stretch", async () => {
      await userEvent.tab();
      await expect(plot).toHaveFocus();
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(readout()).toHaveTextContent("23. Nov. – 20. Dez."));
      await expect(onActiveChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ index: 11, stretch: shop[11], markers: [events[9]] }),
      );
    });

    await step("A stretch says its share, what it means, what it was counted on", async () => {
      await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}{ArrowRight}");
      await expect(said).toHaveTextContent(
        /^13\. Apr\. – 10\. Mai: 10,6 % klar höher, 7,8 % üblich, 96 von 905 Besuchen/,
      );
      await waitFor(() => expect(readout()).toHaveTextContent("klar höher"));
    });

    await step("Page Up goes to what happened before, Space lists it", async () => {
      await userEvent.keyboard("{PageUp}");
      await waitFor(() => expect(readout()).toHaveTextContent("Versand ab 35 € frei"));
      await userEvent.keyboard(" ");
      const list = await waitFor(() => listOf());
      await expect(list).toHaveTextContent(/^16\. März – 12\. Apr\. · 9,8 %Versand ab 35 € frei/);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(plot).toHaveFocus());
      await userEvent.keyboard("{ArrowRight}");
    });

    await step("Enter chooses it, Escape leaves", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(onPointClick).toHaveBeenLastCalledWith(
        expect.objectContaining({ index: 3, stretch: shop[3] }),
      );
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(canvasElement.querySelector("[data-shown]")).toBeNull());
      await expect(onActiveChange).toHaveBeenLastCalledWith(null);
    });
  },
};

function Assumed() {
  const [rate, setRate] = useState(0.1);
  return (
    <div className="flex max-w-[50rem] flex-col gap-6">
      <Slider
        value={rate}
        onValueChange={setRate}
        max={0.2}
        step={0.01}
        format={{ style: "percent" }}
        className="w-80"
      >
        <SliderLabel>Angenommene Bestellquote</SliderLabel>
        <SliderValue />
        <SliderControl />
      </Slider>
      <Rate title={orderRate} target={{ value: rate, label: "angenommen" }} />
    </div>
  );
}

/** A slider for another rate moves its line, and nothing else but the scale once that has to grow. */
export const TargetMoves: Story = {
  name: "Target, moves",
  render: () => <Assumed />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await document.fonts.ready;
    const slot = (name: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-slot="rate-chart-${name}"]`)!;
    const line = slot("target");
    const course = () => slot("clear").querySelector("path")!.getAttribute("d");
    const figure = (text: string) =>
      [...canvasElement.querySelectorAll('[data-slot="rate-chart-figure"]')].find((one) =>
        one.textContent.startsWith(text),
      )!;
    const [before, top] = [course(), line.getBoundingClientRect().top];
    canvas.getByRole("slider").focus();

    await step("It stands at its new place at once, with its rate in the answer", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await expect(slot("answer")).toHaveTextContent(/7,8 % üblich ?11,0 % angenommen/);
      await expect(line.getBoundingClientRect().top).toBeLessThan(top - 8);
      await expect(line.getAnimations({ subtree: true })).toHaveLength(0);
      await expect(slot("target")).toBe(line);
      await expect(course()).toBe(before);
    });

    await step("A share it would run through makes room, and comes back", async () => {
      await waitFor(() => expect(getComputedStyle(figure("10,6")).opacity).toBe("0"));
      await expect(getComputedStyle(figure("13,2")).opacity).toBe("1");
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      await waitFor(() => expect(getComputedStyle(figure("10,6")).opacity).toBe("1"));
    });

    await step("Past the highest share the scale grows with it", async () => {
      await userEvent.keyboard("{End}");
      await expect(course()).not.toBe(before);
      const plot = slot("plot").getBoundingClientRect();
      await expect(line.getBoundingClientRect().top).toBeGreaterThan(plot.top);
      await expect(slot("answer")).toHaveTextContent("2 klar höher");
    });
  },
};

/** Without a course there is still something to read: the sentence makes room for each stretch. */
export const TooFewRead: Story = {
  name: "Too few, read",
  render: () => <Rate title={orderRate} data={sparse} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const plot = canvas.getByRole("group", { name: /Bestellquote/ });
    const sentence = canvas.getByText("Zu wenige für eine Aussage");
    const readout = () => canvasElement.querySelector('[data-shown] [data-slot="chart-readout"]');
    await expect(plot).toHaveTextContent("5 von 84 Besuchen");
    await expect(plot.offsetHeight).toBe(96);
    await userEvent.tab();
    await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}");
    await waitFor(() => expect(readout()).toHaveTextContent(/2 ?von 21 Besuchen/));
    await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
      "28. Sept. – 11. Okt.: zu wenige gezählt, 2 von 21 Besuchen",
    );
    await waitFor(() => expect(getComputedStyle(sentence.parentElement!).opacity).toBe("0"));
    await expect(canvasElement.querySelector('[data-slot="rate-chart-mark"]')).toBeNull();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(getComputedStyle(sentence.parentElement!).opacity).toBe("1"));
  },
};

/** What the keys and the pointer read beside an estimated usual says nothing of how many there were. */
export const EstimatedUsualRead: Story = {
  name: "Estimated usual, read",
  render: () => (
    <div className="flex flex-col gap-6">
      <Rate title={orderRate} usual={{ rate: 0.078, about: 1200 }} />
      <Rate title="Ausgeblendet" usual={{ rate: 0.078, about: 1200 }} masked />
    </div>
  ),
  play: async ({ canvasElement, userEvent }) => {
    const charts = [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="rate-chart"]')];
    await expect(charts).toHaveLength(2);
    for (const chart of charts) {
      const said = chart.querySelector('[aria-live="polite"]')!;
      const readout = () => chart.querySelector('[data-shown] [data-slot="chart-readout"]');
      await userEvent.tab();
      await userEvent.keyboard("{Home}");
      for (let at = 0; at < shop.length; at++) {
        await waitFor(() => expect(readout()).toHaveTextContent("üblich"));
        // 93,6 of 1.200 would be the counts it comes to.
        for (const words of [said, readout()!, chart])
          await expect(words).not.toHaveTextContent(/1\.200|93,6|\b9[34] von/);
        await userEvent.keyboard("{ArrowRight}");
      }
      await userEvent.keyboard("{Escape}");
    }
    await expect(charts[1]).not.toHaveTextContent(/7,8/);
  },
};

/** A span without a flag is only set off: nothing says that it happened, and its link is reached. */
export const Period: Story = {
  args: { onMarkerClick: fn((_marker, event: Event) => event.preventDefault()) },
  render: (handlers) => (
    <Rate
      title={orderRate}
      markers={[
        {
          at: "2026-04-13",
          until: "2026-06-07",
          label: "Zeitraum der Auswertung",
          href: "#auswertung",
          flag: false,
        },
      ]}
      {...handlers}
    />
  ),
  play: async ({ args, canvas, canvasElement, userEvent, step }) => {
    const { onMarkerClick } = args as Record<string, ReturnType<typeof fn>>;
    const said = canvasElement.querySelector('[aria-live="polite"]');

    await step("It is a ground alone, over the two stretches it covers", async () => {
      await expect(shownOf(canvasElement, "time-series-chart-span")).toHaveLength(1);
      await expect(shownOf(canvasElement, "time-series-chart-flag")).toHaveLength(0);
    });

    await step("The keys name it by itself, on its stretches only", async () => {
      await userEvent.tab();
      await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}{ArrowRight}");
      await expect(said).toHaveTextContent(/von 905 Besuchen\. Zeitraum der Auswertung$/);
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      await expect(said).toHaveTextContent(/^8\. Juni – 5\. Juli: .+ Besuchen$/);
    });

    await step("Enter follows its link", async () => {
      await userEvent.keyboard("{ArrowLeft}{Enter}");
      await waitFor(() => expect(onMarkerClick).toHaveBeenCalledOnce());
      await expect(onMarkerClick!.mock.lastCall![0]).toMatchObject({ href: "#auswertung" });
    });

    await step("The table has it beside each stretch, and no column of events", async () => {
      const heads = canvas.getAllByRole("columnheader").map((head) => head.textContent);
      await expect(heads.at(-1)).toBe("Weitere Angaben");
      await expect(heads).not.toContain("Ereignisse");
      const cells = [...canvasElement.querySelectorAll("tbody tr")].map(
        (row) => row.lastElementChild!.textContent,
      );
      await expect(cells.map((cell) => cell !== "")).toEqual(
        shop.map((_, at) => at === 3 || at === 4),
      );
    });
  },
};

/** The pointer reads and chooses a stretch, and opens what happened in it; so does a finger. */
export const Pointer: Story = {
  args: { onActiveChange: fn(), onPointClick: fn() },
  render: (handlers) => <Rate title={orderRate} markers={events} {...handlers} />,
  play: async ({ args, canvas, canvasElement, userEvent, step }) => {
    const { onActiveChange, onPointClick } = args as Record<string, ReturnType<typeof fn>>;
    const plot = canvas.getByRole("group", { name: /Bestellquote/ });
    const readout = () => canvasElement.querySelector('[data-shown] [data-slot="chart-readout"]');
    const figures = () => [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="rate-chart-figure"]'),
    ];
    const chip = (stretch: number) =>
      shownOf(canvasElement, "time-series-chart-flag").find(
        ({ dataset }) => dataset.mark === String(stretch),
      )!;
    /** Something the pointer does at a stretch, a little right of its middle. */
    const at = (type: string, stretch: number, pointerType = "mouse") => {
      const { left, top, width, height } = plot.getBoundingClientRect();
      plot.dispatchEvent(
        new PointerEvent(type, {
          ...{ bubbles: true, pointerId: 5, pointerType },
          clientX: left + ((stretch + 0.8) / shop.length) * width,
          clientY: top + height / 3,
        }),
      );
    };

    await step("Anywhere over a stretch reads it, and the figures make room", async () => {
      at("pointermove", 3);
      await waitFor(() => expect(readout()).toHaveTextContent(/10,6 % ?klar höher/));
      await expect(onActiveChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ index: 3, stretch: shop[3], markers: [] }),
      );
      await waitFor(() => expect(figures().every((one) => one.matches(".opacity-0"))).toBe(true));
      at("click", 3);
      await expect(onPointClick).toHaveBeenLastCalledWith(expect.objectContaining({ index: 3 }));
    });

    await step(
      "A chip reads its stretch; a press lists what happened and chooses nothing",
      async () => {
        onPointClick!.mockClear();
        await userEvent.hover(chip(5));
        await waitFor(() =>
          expect(readout()).toHaveTextContent("Test in einem Verbrauchermagazin"),
        );
        await userEvent.click(chip(5));
        const list = await waitFor(() => listOf());
        await expect(within(list).getAllByRole("listitem")).toHaveLength(2);
        await expect(list).toHaveTextContent(/^8\. Juni – 5\. Juli · 5,6 %/);
        await expect(onPointClick).not.toHaveBeenCalled();
        await expect(figures().every((one) => one.matches(".opacity-0"))).toBe(true);
        await userEvent.click(canvasElement);
        await waitFor(() => expect(onActiveChange).toHaveBeenLastCalledWith(null));
      },
    );

    await step("A finger reads while it is down", async () => {
      at("pointerdown", 8, "touch");
      await waitFor(() => expect(readout()).toHaveTextContent(/6,2 % ?klar niedriger/));
      at("pointermove", 9, "touch");
      await waitFor(() => expect(readout()).toHaveTextContent("im Rahmen des Zufalls"));
      at("pointerup", 9, "touch");
      await waitFor(() => expect(readout()).toBeNull());
      await expect(onActiveChange).toHaveBeenLastCalledWith(null);
    });
  },
};
