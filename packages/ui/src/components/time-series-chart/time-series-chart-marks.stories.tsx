import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fn, userEvent as user, waitFor } from "storybook/test";

import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { MaskProvider } from "@/components/masked/mask-context";

import { shownOf } from "./story-markers";
import { chipOf, closed, entriesOf, listOf, opened, Pressed } from "./story-press";
import { giftMarks, gifts, happened, year } from "./story-year";
import { TimeSeriesChart, type TimeSeriesChartProps } from "./time-series-chart";
import { TimeSeriesChartGroup, type TimeSeriesChartGroupProps } from "./time-series-chart-group";

const GROUP = '[data-slot="time-series-chart-group-plot"]';
const chip = (days: string) => `[data-slot="time-series-chart-flag"][data-mark="${days}"]:visible`;

const meta = {
  title: "Components/TimeSeriesChartMarks",
  component: TimeSeriesChartGroup,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1240, height: 760 }, target: GROUP },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const whole = { maximumFractionDigits: 0 } as const;
const tenth = { maximumFractionDigits: 1, minimumFractionDigits: 1 } as const;
const euros = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardBar>
        <Heading level={2} size="label">
          {title}
        </Heading>
      </CardBar>
      <div className="px-5 pt-5 pb-4">{children}</div>
    </Card>
  );
}

/** Five measures of a year, and sixty things that happened in it, eight of which count. */
function Year(props: Partial<TimeSeriesChartGroupProps>) {
  return (
    <Panel title="Das Museum im Jahr 2026">
      <TimeSeriesChartGroup
        label="Das Museum im Jahr 2026"
        markers={happened}
        height={64}
        {...props}
      >
        <TimeSeriesChart
          label="Impressionen"
          data={year}
          x="tag"
          series={[{ key: "impressionen", label: "Impressionen" }]}
          format={whole}
        />
        <TimeSeriesChart
          label="Position"
          data={year}
          x="tag"
          series={[{ key: "position", label: "Position" }]}
          format={tenth}
          reversed
        />
        <TimeSeriesChart
          label="Besuche"
          data={year}
          x="tag"
          series={[{ key: "besuche", label: "Besuche" }]}
          format={whole}
        />
        <TimeSeriesChart
          label="Tickets online"
          data={year}
          x="tag"
          series={[{ key: "tickets", label: "Tickets" }]}
          format={whole}
        />
        <TimeSeriesChart
          label="Audioguide"
          data={year}
          x="tag"
          series={[{ key: "audioguide", label: "Audioguide" }]}
          format={whole}
        />
      </TimeSeriesChartGroup>
    </Panel>
  );
}

type GiftsProps = TimeSeriesChartProps<(typeof gifts)[number]>;

/** One measure, with what each of its marks did. */
function Gifts(props: Partial<GiftsProps>) {
  return (
    <Panel title="Spenden je 30 Tage">
      <TimeSeriesChart
        label="Spenden je 30 Tage"
        data={gifts}
        x="tag"
        series={[{ key: "summe", label: "Spenden" }]}
        format={euros}
        markers={giftMarks}
        tone="accent"
        zero={false}
        height={200}
        {...props}
      />
    </Panel>
  );
}

/**
 * A year with sixty events, of which the caller says which count. Those have a chip, their name with
 * the date and a line through every chart; every other day something happened has a notch, and what
 * lasted a bracket.
 */
export const Names: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "reach", hover: chip("127") },
        { name: "open", click: chip("127") },
      ],
    },
  },
  render: () => <Year marks="names" />,
};

/** The chips alone: always 40px high. What each of them was is said where a reader points. */
export const Chips: Story = {
  parameters: { visual: { motion: [{ name: "several", hover: chip("333 338 352") }] } },
  render: () => <Year marks="chips" />,
};

/** In a plot too narrow for all names over their days they are a list with their whole words. */
export const Narrower: Story = {
  parameters: { visual: { viewport: { width: 900, height: 860 } } },
  render: () => <Year marks="names" />,
};

/** On a phone the days that count share chips, none of which leaves out what else it counts. */
export const OnAPhone: Story = {
  name: "On a phone",
  parameters: { visual: { viewport: { width: 390, height: 1140 } } },
  render: () => <Year marks="names" />,
};

/** The chips alone on a phone. */
export const ChipsOnAPhone: Story = {
  name: "Chips on a phone",
  parameters: { visual: { viewport: { width: 390, height: 800 } } },
  render: () => <Year marks="chips" />,
};

/** A chart of its own has the strip over its plot as well, and here what each event did. */
export const OverOneChart: Story = {
  name: "Over one chart",
  parameters: { visual: { viewport: { width: 1100, height: 460 } } },
  render: () => <Gifts marks="names" />,
};

/** Where the room over a plot is taken, the strip hangs under it, between the plot and its dates. */
export const Under: Story = {
  parameters: { visual: { viewport: { width: 1100, height: 460 } } },
  render: () => <Gifts marksAt="under" />,
};

/** The chips under a plot carry what each event did. */
export const ChipsUnder: Story = {
  name: "Chips under",
  parameters: {
    visual: {
      viewport: { width: 1100, height: 420 },
      motion: [
        { name: "reach", hover: chip("25") },
        { name: "notch", hover: "[data-marks-band]:visible" },
        { name: "open", click: chip("102 107") },
      ],
    },
  },
  render: () => <Gifts marks="chips" marksAt="under" />,
};

/** The same on a phone: the figures that have no room in the chips stand in the list. */
export const UnderOnAPhone: Story = {
  name: "Under, on a phone",
  parameters: { visual: { viewport: { width: 390, height: 640 } } },
  render: () => <Gifts marksAt="under" />,
};

/** All sixty count: more lines than twelve would be a fence, and as many names a wall. */
export const AllCount: Story = {
  name: "All of them count",
  render: () => (
    <Year marks="names" markers={happened.map((marker) => ({ ...marker, minor: false }))} />
  ),
};

/** A period that counts has its chip where it began, and a line to where it ended. */
export const CountedPeriod: Story = {
  name: "A period that counts",
  parameters: { visual: { viewport: { width: 1100, height: 460 } } },
  render: () => (
    <Gifts
      markers={giftMarks.map((marker) =>
        marker.label.startsWith("Herbstferien")
          ? { ...marker, minor: false, short: "Freier Eintritt" }
          : marker,
      )}
    />
  ),
};

/** None counts: the notches alone. */
export const NoneCounts: Story = {
  name: "None of them counts",
  render: () => (
    <Year marks="names" markers={happened.map((marker) => ({ ...marker, minor: true }))} />
  ),
};

/** One event in the whole year. */
export const OneEvent: Story = {
  name: "One event",
  render: () => <Year marks="names" markers={happened.slice(0, 1)} />,
};

/** A masked page hides what each event did, and leaves its words. */
export const Masked: Story = {
  parameters: { visual: { viewport: { width: 1100, height: 460 } } },
  render: () => (
    <MaskProvider masked>
      <Gifts marksAt="under" />
    </MaskProvider>
  ),
};

/** Nine things on one day: a press opens every one of them beside the light. */
export const Open: Story = {
  name: "Nine on one day, open",
  parameters: { visual: { viewport: { width: 1240, height: 760 } } },
  render: () => (
    <Pressed day={127}>
      <Year marks="names" />
    </Pressed>
  ),
};

/** The list of a chip that stands for several days, a day under the other. */
export const OpenUnder: Story = {
  name: "Several days, open under the plot",
  parameters: { visual: { viewport: { width: 1100, height: 640 } } },
  render: () => (
    <Pressed day={102}>
      <Gifts marks="chips" marksAt="under" />
    </Pressed>
  ),
};

// --- how it is read, as tests -------------------------------------------------------------------

const chipsOf = (root: ParentNode) => shownOf(root, "time-series-chart-flag");
const plotOf = (root: ParentNode) =>
  root.querySelector<HTMLElement>('[data-slot="time-series-chart-plot"]')!;
const saidAtDay = (root: ParentNode) =>
  root.querySelector('[data-shown] [data-slot="chart-readout"]')?.textContent ?? "";

/** A press in the strip `up` px over the first plot, `at` a share of its width. */
async function pressAt(
  root: ParentNode,
  at: number,
  { up = 8, by = "mouse" }: { up?: number; by?: "mouse" | "touch" } = {},
) {
  const box = plotOf(root).getBoundingClientRect();
  const point = { clientX: box.left + at * box.width, clientY: box.top - up };
  const target = document.elementFromPoint(point.clientX, point.clientY)!;
  const how = { ...point, bubbles: true, pointerId: 7, pointerType: by };
  const down = by === "touch" ? ["pointerdown", "pointerup"] : ["pointermove"];
  for (const type of down) {
    target.dispatchEvent(new PointerEvent(type, how));
    await new Promise(requestAnimationFrame);
  }
  target.dispatchEvent(new PointerEvent("click", how));
}
/** The place of a day of the year, as a share of the plot. */
const placeOf = (day: number) => day / (year.length - 1);

/** A chip opens what it counts, a notch its day; pointing elsewhere closes nothing. */
export const Pointer: Story = {
  render: () => <Year marks="names" />,
  play: async ({ canvasElement, step }) => {
    await step(
      "Pointing at a chip names what counts, and says how much else there is",
      async () => {
        await user.hover(chipOf(canvasElement, 127));
        await waitFor(() => expect(saidAtDay(canvasElement)).toContain("Fr., 8. Mai"));
        await expect(saidAtDay(canvasElement)).toContain(
          "Sonderausstellung „Stadt am Fluss“ eröffnet",
        );
        await expect(chipOf(canvasElement, 127)).toHaveAttribute("data-lit");
      },
    );

    await step("A press opens all nine of the day, and the day stays lit", async () => {
      await user.click(chipOf(canvasElement, 127));
      const list = await opened();
      await expect(list).toHaveTextContent(/^Fr\., 8\. Mai/);
      await expect(entriesOf(list)).toHaveLength(9);
      await waitFor(() => expect(saidAtDay(canvasElement)).toBe(""));
      await user.hover(plotOf(canvasElement));
      await expect(chipOf(canvasElement, 127)).toHaveAttribute("data-lit");
    });

    await step("A second press on the chip closes it, a third opens it again", async () => {
      await user.click(chipOf(canvasElement, 127));
      await closed();
      await user.click(chipOf(canvasElement, 127));
      await expect(entriesOf(await opened())).toHaveLength(9);
    });

    await step("A press beside it closes it, and the chart is at rest", async () => {
      await user.click(canvasElement);
      await closed();
      await waitFor(() => expect(chipOf(canvasElement, 127)).not.toHaveAttribute("data-lit"));
    });

    await step("A press on a name opens its day as well", async () => {
      const name = shownOf(canvasElement, "chart-strip-name").find(
        ({ textContent }) => textContent === "Regionalfernsehen3. März",
      )!;
      await user.click(name);
      await expect(entriesOf(await opened())).toEqual([
        "Regionalfernsehen: Ein Tag im Depot · Presse",
      ]);
      await user.click(canvasElement);
      await closed();
    });

    await step("Every notch is a press on its own day", async () => {
      const notches = canvasElement.querySelectorAll('[data-slot="chart-strip-notch"]');
      await expect(notches.length).toBeGreaterThan(35);
      await pressAt(canvasElement, placeOf(33));
      await expect(await opened()).toHaveTextContent(/^Di\., 3\. Feb\.Startseite lädt/);
      await user.click(canvasElement);
      await closed();
    });
  },
};

/** What a chip counts it opens: all of it, whichever days it stands for. */
export const EveryCount: Story = {
  name: "Every count opens",
  render: () => (
    <div className="flex flex-col gap-6">
      {[620, 340].map((width) => (
        <div key={width} data-testid={width} style={{ width }}>
          <TimeSeriesChart
            label="Besuche"
            data={year}
            x="tag"
            series={[{ key: "besuche", label: "Besuche" }]}
            markers={happened}
            marks="chips"
            height={120}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const width of [620, 340]) {
      const root = canvas.getByTestId(String(width));
      const more = (chip: HTMLElement) => Number(/\+(\d+)$/.exec(chip.textContent)?.[1] ?? 0);
      const counting = chipsOf(root).filter((chip) => more(chip) > 0);
      await expect(counting.length).toBeGreaterThan(2);
      for (const chip of counting) {
        const all = chip.querySelectorAll("svg").length + more(chip);
        chip.click();
        await expect(entriesOf(await opened()), chip.dataset.mark).toHaveLength(all);
        await user.keyboard("{Escape}");
        await closed();
      }
    }
  },
};

/** A list goes with its days, for good, and the chart is at rest. */
export const DataGoes: StoryObj<Pick<GiftsProps, "onActiveChange">> = {
  name: "Data that goes",
  args: { onActiveChange: fn() },
  render: function Render({ onActiveChange }) {
    const [short, setShort] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4">
        <Gifts
          marks="chips"
          data={short ? gifts.slice(0, 30) : gifts}
          onActiveChange={onActiveChange}
        />
        <button type="button" onClick={() => setShort(!short)}>
          Zeitraum
        </button>
      </div>
    );
  },
  play: async ({ args, canvas, canvasElement }) => {
    chipsOf(canvasElement).at(-1)!.click();
    await opened();
    canvas.getByRole("button", { name: "Zeitraum" }).click();
    await closed();
    await waitFor(() => expect(args.onActiveChange).toHaveBeenLastCalledWith(null));
    canvas.getByRole("button", { name: "Zeitraum" }).click();
    await waitFor(() => expect(chipsOf(canvasElement).length).toBeGreaterThan(2));
    await expect(listOf()).toBeNull();
    await expect(chipsOf(canvasElement).some((chip) => "lit" in chip.dataset)).toBe(false);
  },
};

/** The points in what a list or a sheet says of its events, by whether one begins a line. */
const pointsIn = (root: ParentNode | null) =>
  [...(root?.querySelectorAll<HTMLElement>("li > .text-pretty") ?? [])].flatMap((words) => {
    const texts = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
    const points: { says: string; first: boolean }[] = [];
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      const at = text.data.indexOf("·");
      if (at === -1) continue;
      const range = document.createRange();
      range.setStart(text, at);
      range.setEnd(text, at + 1);
      const { left } = range.getBoundingClientRect();
      points.push({
        says: words.textContent,
        first: left < words.getBoundingClientRect().left + 2,
      });
    }
    return points;
  });

/** Where the words wrap, the point between a name and its kind stays behind the name, at any width. */
export const Wrapped: Story = {
  render: () => (
    <div data-testid="room" style={{ width: 360 }}>
      <Gifts marks="chips" markers={happened} />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const room = canvas.getByTestId("room");
    await step("in the list, from a narrow chart to one that ends the wrapping", async () => {
      const [most] = chipsOf(canvasElement).toSorted(
        (a, b) => b.textContent.length - a.textContent.length,
      );
      most!.click();
      await opened();
      for (let width = 260; width <= 420; width += 8) {
        room.style.width = `${width}px`;
        await new Promise(requestAnimationFrame);
        const points = pointsIn(listOf());
        await expect(points.length).toBeGreaterThan(3);
        await expect(
          points.filter(({ first }) => first),
          `${width}px`,
        ).toEqual([]);
      }
      await user.keyboard("{Escape}");
      await closed();
    });

    await step("and in the sheet of every event", async () => {
      room.style.width = "600px";
      plotOf(canvasElement).focus();
      let said = 0;
      for (let event = 0; event < happened.length; event++) {
        await user.keyboard("{PageUp}");
        const points = pointsIn(
          canvasElement.querySelector('[data-slot="chart-readout-notes"]') ??
            document.querySelector('[data-slot="chart-readout-notes"]'),
        );
        said += points.length;
        await expect(points.filter(({ first }) => first)).toEqual([]);
      }
      await expect(said).toBeGreaterThan(10);
    });
  },
};

/** The same with the keys: from event to event, and all of a day. */
export const Keyboard: StoryObj<Pick<TimeSeriesChartGroupProps, "onMarkerClick">> = {
  args: {
    onMarkerClick: fn((_: unknown, event: { preventDefault: () => void }) =>
      event.preventDefault(),
    ),
  },
  render: ({ onMarkerClick }) => <Year marks="names" onMarkerClick={onMarkerClick} />,
  play: async ({ args, canvas, canvasElement, step }) => {
    const chart = canvas.getByRole("group", { name: /Bild auf und Bild ab/ });
    const said = () => canvasElement.querySelector('[aria-live="polite"]')!.textContent;

    await step("Page Up goes from event to event, the last one first", async () => {
      await user.tab();
      await expect(chart).toHaveFocus();
      await user.keyboard("{PageUp}");
      await waitFor(() => expect(said()).toMatch(/^Mo\., 21\. Dez\./));
      await user.keyboard("{PageUp}");
      await waitFor(() => expect(said()).toMatch(/^Sa\., 19\. Dez\..*Krippen aus vier/));
      await expect(chipOf(canvasElement, 352)).toHaveAttribute("data-lit");
    });

    await step("Space opens the day, and Escape gives it back to the chart", async () => {
      await user.keyboard("{Home}{PageDown>19/}");
      await waitFor(() => expect(said()).toMatch(/^Fr\., 24\. Apr/));
      await user.keyboard("{PageDown}");
      await waitFor(() => expect(said()).toMatch(/^Fr\., 8\. Mai/));
      await user.keyboard(" ");
      const list = await opened();
      await expect(entriesOf(list)).toHaveLength(9);
      await waitFor(() => expect(list).toContainElement(document.activeElement as HTMLElement));
      await user.keyboard("{Escape}");
      await closed();
      await waitFor(() => expect(chart).toHaveFocus());
      await expect(chipOf(canvasElement, 127)).toHaveAttribute("data-lit");
    });

    await step("Tab past the end of it gives it back too, not to the page", async () => {
      await user.keyboard(" ");
      const list = await opened();
      await waitFor(() => expect(list).toContainElement(document.activeElement as HTMLElement));
      await user.tab();
      await closed();
      await waitFor(() => expect(chart).toHaveFocus());
      await expect(chipOf(canvasElement, 127)).toHaveAttribute("data-lit");
    });

    await step("Enter follows the only link of a day, and opens a day without one", async () => {
      await user.keyboard("{Enter}");
      await expect(entriesOf(await opened())).toHaveLength(9);
      await user.keyboard("{Escape}");
      await closed();
      await user.keyboard("{End}{PageUp>7/}");
      await waitFor(() => expect(said()).toMatch(/^Mo\., 30\. Nov/));
      await expect(args.onMarkerClick).not.toHaveBeenCalled();
      await user.keyboard("{Enter}");
      await expect(args.onMarkerClick).toHaveBeenCalledOnce();
      await expect(listOf()).toBeNull();
      await user.keyboard("{Escape}");
      await waitFor(() => expect(chipOf(canvasElement, 333)).not.toHaveAttribute("data-lit"));
    });
  },
};

/** Under a finger a press takes every day it covers: on a phone a day is not a pixel wide. */
export const Finger: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1140 } } },
  render: () => (
    <div className="w-[358px]">
      <Year marks="names" />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    await step("A tapped chip opens all it counts", async () => {
      const chip = chipOf(canvasElement, 127);
      const { left, top } = chip.getBoundingClientRect();
      const box = plotOf(canvasElement).getBoundingClientRect();
      await pressAt(canvasElement, (left + 10 - box.left) / box.width, {
        by: "touch",
        up: box.top - top - 10,
      });
      await expect(entriesOf(await opened())).toHaveLength(9);
      await user.keyboard("{Escape}");
      await closed();
    });

    await step(
      "A tap between the notches opens the days around it, each with its date",
      async () => {
        await pressAt(canvasElement, placeOf(224), { by: "touch" });
        const list = await opened();
        const { width } = plotOf(canvasElement).getBoundingClientRect();
        const near = happened.filter(({ at }) => {
          const day = year.findIndex(({ tag }) => tag === at);
          return Math.abs(placeOf(day) - placeOf(224)) * width <= 22;
        });
        await expect(near.length).toBeGreaterThan(1);
        await expect(entriesOf(list)).toHaveLength(near.length);
      },
    );
  },
};

/** A chart whose points can be opened keeps that: only the strip is the marks'. */
export const BesideThePoints: StoryObj<Pick<GiftsProps, "onPointClick">> = {
  name: "Beside points that open",
  args: { onPointClick: fn() },
  render: ({ onPointClick }) => <Gifts marksAt="under" onPointClick={onPointClick} />,
  play: async ({ args, canvasElement, step }) => {
    const { onPointClick } = args;
    const height = () => plotOf(canvasElement).getBoundingClientRect().height;

    await step("A press in the plot is the point's", async () => {
      await pressAt(canvasElement, 0.5, { up: -40 });
      await expect(onPointClick).toHaveBeenCalledOnce();
      await expect(listOf()).toBeNull();
    });

    await step("One under it is the marks'", async () => {
      await pressAt(canvasElement, 12 / (gifts.length - 1), { up: -height() - 8 });
      await expect(entriesOf(await opened())).toEqual([
        "Impressionen ein Drittel über dem Üblichen · Ungeklärt",
      ]);
      await user.keyboard("{Escape}");
      await closed();
      await expect(onPointClick).toHaveBeenCalledOnce();
    });

    await step("Enter opens the point, Space what happened on it", async () => {
      plotOf(canvasElement).focus();
      await user.keyboard("{Home}{PageDown>2/}{Enter}");
      await expect(onPointClick).toHaveBeenCalledTimes(2);
      await user.keyboard(" ");
      await expect(entriesOf(await opened())).toEqual([
        "Tickets und Audioguide gibt es jetzt online · Start+320\u202f€",
      ]);
      await expect(onPointClick).toHaveBeenCalledTimes(2);
    });

    await step("The sheet says the point's figure first: it stands where that was", async () => {
      const [figure, ...others] = (await opened()).querySelectorAll("li.grid");
      await expect(figure).toHaveTextContent(/^[\d.]+\s€Spenden$/);
      await expect(others).toHaveLength(0);
      await user.keyboard("{Escape}");
      await closed();
    });

    await step("Late in the plot it stands before its day, as the readout does", async () => {
      await pressAt(canvasElement, 107 / (gifts.length - 1), { up: -height() - 8 });
      const sheet = await opened();
      const plot = plotOf(canvasElement).getBoundingClientRect();
      await waitFor(() =>
        expect(sheet.getBoundingClientRect().right).toBeLessThan(
          plot.left + (107 / (gifts.length - 1)) * plot.width,
        ),
      );
    });
  },
};

const served = (
  <>
    <Year marks="names" />
    <Gifts marksAt="under" />
  </>
);

function ServedHost() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.innerHTML = renderToString(served);
    element.dataset.height = String(element.getBoundingClientRect().height);
    let root: Root | undefined;
    const waking = setTimeout(() => {
      root = hydrateRoot(element, served);
      element.dataset.awake = "";
    }, 0);
    return () => {
      clearTimeout(waking);
      // Not while React is still rendering the story that goes.
      queueMicrotask(() => root?.unmount());
    };
  }, []);
  return <div ref={host} className="flex flex-col gap-4" />;
}

/** A server knows no width: the strip has its height from the start, and nothing jumps. */
export const FromTheServer: Story = {
  name: "From the server",
  render: () => (
    <div className="flex flex-col gap-4">
      {[1100, 358].map((width) => (
        <div key={width} style={{ width }}>
          <ServedHost />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const hosts = await waitFor(() => {
      const found = [...canvasElement.querySelectorAll<HTMLElement>("[data-awake]")];
      if (found.length < 2) throw new Error("not awake yet");
      return found;
    });
    for (const host of hosts) {
      await waitFor(() => expect(chipsOf(host).length).toBeGreaterThan(6));
      await expect(host.getBoundingClientRect().height).toBeCloseTo(Number(host.dataset.height), 0);
    }
  },
};
