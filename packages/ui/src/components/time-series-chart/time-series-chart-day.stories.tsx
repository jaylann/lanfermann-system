import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement, ReactNode } from "react";
import { expect, fn, userEvent as user, waitFor } from "storybook/test";

import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { LocaleProvider } from "@/locale/locale";

import { revenueMonths } from "./story-data";
import { of, visitorDays } from "./story-markers";
import { chipOf, closed, entriesOf, listOf, opened, Pressed } from "./story-press";
import {
  TimeSeriesChart,
  type TimeSeriesChartMarker,
  type TimeSeriesChartProps,
} from "./time-series-chart";
import { TimeSeriesChartGroup } from "./time-series-chart-group";

const visits = visitorDays(30);
type Handlers = Pick<
  TimeSeriesChartProps<(typeof visits)[number]>,
  "onMarkerClick" | "onPointClick"
>;

const OPENS = '[data-slot="time-series-chart-flag"][data-opens]:visible';

// What a press on a raised chip opens, on a day with more than its readout has room for.
const meta = {
  title: "Components/TimeSeriesChartDay",
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 1280, height: 800 }, target: OPENS },
  },
} satisfies Meta<Handlers>;

export default meta;
type Story = StoryObj<Handlers>;

const LAST = visits.length - 1;
const placeOf = (tag: string) => visits.findIndex((day) => day.tag === tag);

const twelve: TimeSeriesChartMarker[] = [
  {
    ...of("press"),
    label: "Wochenmagazin: Das leiseste Museum der Stadt und was dort im Winter zu hören ist",
    href: "#wochenmagazin",
  },
  { ...of("release"), label: "Version 3.0 im App Store", href: "#version-3" },
  {
    ...of("content"),
    label: "Neue Startseite mit Öffnungszeiten, Anfahrt und dem Plan aller Säle",
  },
  { ...of("campaign"), label: "Winteraktion: zwei Karten zum Preis von einer" },
  {
    ...of("press"),
    label: "Stadtradio: Gespräch mit der Kuratorin über die Nachtführungen",
    href: "#stadtradio",
  },
  { ...of("content"), label: "Begleitheft als PDF in drei Sprachen", href: "#begleitheft" },
  { ...of("price"), label: "Familienkarte kostet jetzt 18\u202f€" },
  { ...of("outage"), label: "Kartenkauf eine Stunde lang nicht erreichbar" },
  { ...of("change"), label: "Newsletter geht jetzt dienstags raus" },
  { ...of("content"), label: "Spendenquittungsbestellformular neu aufgebaut" },
  { ...of("press"), label: "Blog „Leise Orte“ empfiehlt den Hörgang", href: "#leise-orte" },
  { ...of("release"), label: "Version 3.0.1: Hörgang hält beim Sperren nicht mehr an" },
].map((marker) => ({ ...marker, at: "2026-12-22" }));

const report: TimeSeriesChartMarker = {
  at: "2026-12-07",
  until: "2026-12-22",
  label: "Zeitraum des Berichts",
  flag: false,
};
const FOUR = placeOf("2026-12-13");
const ONE = placeOf("2026-12-01");
/** Four on a day of the report, one of them a link. */
const events = [twelve[2]!, twelve[1]!, twelve[7]!, twelve[8]!].map((marker) => ({
  ...marker,
  at: "2026-12-13",
}));
const price = { ...of("price"), at: "2026-12-01", label: "Preise angepasst" };
const four = [report, ...events, price];
const edge = [report, ...twelve, price];
const all = [...four, ...twelve];

/** The page around it: `above` is how much of it stands over the chart, in px. */
function Page({ above = 260, children }: { above?: number; children: ReactNode }) {
  return (
    <div className="min-h-dvh px-4 pb-6 sm:px-10" style={{ paddingTop: above }}>
      <Card>
        <CardBar>
          <Heading level={2} size="label">
            Website des Museums
          </Heading>
        </CardBar>
        <div className="px-5 pt-5 pb-4">{children}</div>
      </Card>
    </div>
  );
}

const alone = (
  markers: TimeSeriesChartMarker[],
  props?: Handlers & Pick<TimeSeriesChartProps<(typeof visits)[number]>, "drawIn">,
) => (
  <TimeSeriesChart
    label="Besucher pro Tag"
    data={visits}
    x="tag"
    series={[{ key: "besucher", label: "Besucher" }]}
    markers={markers}
    {...props}
  />
);
const grouped = (
  markers: TimeSeriesChartMarker[],
  { onMarkerClick }: Pick<Handlers, "onMarkerClick"> = {},
) => (
  <TimeSeriesChartGroup
    label="Website des Museums"
    markers={markers}
    height={72}
    onMarkerClick={onMarkerClick}
  >
    <TimeSeriesChart
      label="Besucher"
      data={visits}
      x="tag"
      series={[{ key: "besucher", label: "Besucher" }]}
    />
    <TimeSeriesChart
      label="Davor"
      data={visits}
      x="tag"
      series={[{ key: "davor", label: "Davor" }]}
    />
  </TimeSeriesChartGroup>
);
const pressed = (day: number, chart: ReactElement, above?: number) => () => (
  <Page above={above}>
    <Pressed day={day}>{chart}</Pressed>
  </Page>
);

/** Four on one day of a period: the day's figure, all four, and the period set apart. */
export const Four: Story = {
  name: "Four within a period, open",
  render: pressed(FOUR, alone(four)),
};

/** The worst case: twelve on the last day, at the right-hand edge. */
export const Twelve: Story = {
  name: "Twelve at the edge, open",
  render: pressed(LAST, alone(edge)),
};

/** In a group the column says the day's figures, so the sheet does not. */
export const FourInAGroup: Story = {
  name: "Four within a period, open in a group",
  render: pressed(FOUR, grouped(four)),
};

export const TwelveInAGroup: Story = {
  name: "Twelve at the edge, open in a group",
  render: pressed(LAST, grouped(edge)),
};

/** On a phone neither side of the day has the room: it stands over the chips, or under them. */
export const OnAPhone: Story = {
  name: "Twelve at the edge, open on a phone",
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: pressed(LAST, alone(edge)),
};

/** At rest, as it opens: the readout holds until the sheet covers it. */
export const Opening: Story = {
  parameters: {
    visual: {
      viewport: { width: 1000, height: 560 },
      motion: [
        { name: "reach", hover: OPENS },
        { name: "open", click: OPENS },
      ],
    },
  },
  render: () => <Page above={24}>{alone(four, { drawIn: false })}</Page>,
};

export const OpeningInAGroup: Story = {
  name: "Opening in a group",
  parameters: {
    visual: { viewport: { width: 1000, height: 560 }, motion: [{ name: "open", click: OPENS }] },
  },
  render: () => <Page above={24}>{grouped(four)}</Page>,
};

const months = revenueMonths();
const OCTOBER = months.findIndex(({ monat }) => monat === "2026-10-01");
/** What explains the figure first, as a page gives it. */
const october: TimeSeriesChartMarker[] = [
  { ...of("release"), at: "2026-10-30", label: "Hörgang fragt nach einer Bewertung" },
  { ...of("price"), at: "2026-10-09", label: "Jahreskarte kostet 48 €" },
  { ...of("press"), at: "2026-10-21", label: "Stadtradio: Gespräch mit der Kuratorin" },
  { ...of("campaign"), at: "2026-10-09", label: "Herbstaktion für Familien" },
];
const revenue = (
  props?: Pick<TimeSeriesChartProps<(typeof months)[number]>, "markers" | "marks">,
) => (
  <TimeSeriesChart
    label="Umsatz pro Monat"
    variant="area"
    crosshair="band"
    data={months}
    x="monat"
    series={[{ key: "umsatz", label: "Umsatz" }]}
    format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
    {...props}
  />
);
const monthly = revenue({ markers: october });

/** A point of a month: each says its day, so they are listed by it, whatever the chip shows first. */
export const Month: Story = {
  name: "Four in a month, open",
  render: pressed(OCTOBER, monthly),
};

// --- how it is read, as tests -------------------------------------------------------------------

const chartOf = (root: ParentNode) =>
  root.querySelector<HTMLElement>("[tabindex='0'][aria-roledescription]")!;
const readoutOf = (root: ParentNode) =>
  root.querySelector("[data-shown] [data-slot=chart-readout-notes]");
const wordsOf = (root: ParentNode | null | undefined, rows = "li") =>
  [...(root?.querySelectorAll(rows) ?? [])].map((row) =>
    row.textContent.replaceAll("\u00a0", " ").replace(/ · .*/, ""),
  );
const labels = (markers: readonly TimeSeriesChartMarker[]) => markers.map(({ label }) => label);
const listed = (list: HTMLElement) => entriesOf(list).map((entry) => entry.replace(/ · .*/, ""));
const handlers = (): Handlers => ({
  onMarkerClick: fn((_: unknown, event: { preventDefault: () => void }) => event.preventDefault()),
});

/** How far the open sheet is from its chip, and that it stays within the chart, once it stands. */
function standing(root: ParentNode, day: number) {
  const [sheet, chip, figure] = [listOf()!, chipOf(root, day), root.querySelector("figure")!].map(
    (part) => part.getBoundingClientRect(),
  );
  return {
    before: Math.round(chip!.left - sheet!.right),
    within: sheet!.left >= figure!.left && sheet!.right <= figure!.right,
  };
}

const pointer =
  (group: boolean): Story["play"] =>
  async ({ args, canvasElement, step }) => {
    const chart = chartOf(canvasElement);
    const said = () => canvasElement.querySelector('[aria-live="polite"]')!.textContent;

    await step("The readout names all four of a day in a period, and the period last", async () => {
      await user.hover(chipOf(canvasElement, FOUR));
      await waitFor(() =>
        expect(wordsOf(readoutOf(canvasElement))).toEqual([...labels(events), report.label]),
      );
    });

    await step("Of twelve it names the first, counts the others, and then the period", async () => {
      await user.hover(chipOf(canvasElement, LAST));
      await waitFor(() => expect(wordsOf(readoutOf(canvasElement))[0]).toBe(twelve[0]!.label));
      const words = wordsOf(readoutOf(canvasElement));
      const named = words.length - 2;
      await expect(words.slice(0, named)).toEqual(labels(twelve.slice(0, named)));
      await expect(words.slice(named)).toEqual([`${12 - named} weitere`, report.label]);
    });

    await step("A press opens all twelve on the readout's side, off the lit chip", async () => {
      await user.click(chipOf(canvasElement, LAST));
      const sheet = await opened();
      await expect(listed(sheet)).toEqual(labels(twelve));
      await expect(wordsOf(sheet, '[data-slot="chart-list-periods"] > li')).toEqual([report.label]);
      await expect(sheet).toHaveTextContent(/^Di\., 22\. Dez\.12 Ereignisse/);
      await waitFor(() =>
        expect(standing(canvasElement, LAST)).toEqual({ before: 8, within: true }),
      );
      await waitFor(() => expect(readoutOf(canvasElement)).toBeNull());
    });

    await step("It says the day's figure, unless the group's column does", async () => {
      const figures = wordsOf(await opened(), "li.grid");
      await expect(figures).toEqual(
        group ? [] : [expect.stringMatching(/^[\d.]+Besucher$/) as unknown],
      );
    });

    await step("A link in it is opened with a press and with the keys", async () => {
      const links = [...(await opened()).querySelectorAll("a")];
      await expect(links).toHaveLength(5);
      await user.click(links[4]!);
      await expect(args.onMarkerClick).toHaveBeenLastCalledWith(
        expect.objectContaining({ href: "#leise-orte" }),
        expect.anything(),
      );
      links[1]!.focus();
      await user.keyboard("{Enter}");
      await expect(args.onMarkerClick).toHaveBeenCalledTimes(2);
    });

    await step("A second press on the chip closes it, a third opens it again", async () => {
      await user.click(chipOf(canvasElement, LAST));
      await closed();
      await expect(chart).toHaveFocus();
      await expect(chipOf(canvasElement, LAST)).not.toHaveAttribute("data-lit");
      await user.click(chipOf(canvasElement, LAST));
      await opened();
    });

    await step("A press on another chip opens that one instead, one beside them none", async () => {
      await user.click(chipOf(canvasElement, FOUR));
      await waitFor(() => expect(listed(listOf()!)).toEqual(labels(events)));
      await expect(chipOf(canvasElement, LAST)).not.toHaveAttribute("data-lit");
      await user.click(canvasElement);
      await closed();
    });

    await step("One event says no more than its readout: its chip opens nothing", async () => {
      const chip = chipOf(canvasElement, ONE);
      await expect(chip).not.toHaveAttribute("data-opens");
      await user.click(chip);
      await user.keyboard(" ");
      await waitFor(() => expect(wordsOf(readoutOf(canvasElement))).toEqual([price.label]));
      await expect(listOf()).toBeNull();
    });

    await step("The keys say the period apart from what happened", async () => {
      await user.keyboard(`{End}{ArrowLeft>${LAST - FOUR}/}`);
      await waitFor(() =>
        expect(said()).toMatch(/Ereignisse: Inhalt: .*dienstags raus\. Zeitraum des Berichts$/),
      );
    });
  };
const wide = (chart: ReactElement) => (
  <div style={{ width: 1000 }}>
    <Page above={40}>{chart}</Page>
  </div>
);

export const Pointer: Story = {
  args: handlers(),
  render: (args) => wide(alone(all, args)),
  play: pointer(false),
};
export const PointerInAGroup: Story = {
  name: "Pointer in a group",
  args: handlers(),
  render: (args) => wide(grouped(all, args)),
  play: pointer(true),
};

const keyboard: Story["play"] = async ({ canvasElement, step }) => {
  const chart = chartOf(canvasElement);

  await step("The chart says what Space does", async () => {
    await expect(chart).toHaveAccessibleName(/Mit der Leertaste alle Ereignisse eines Tages/);
  });

  await step("Space opens the day, and Escape gives it back to the chart", async () => {
    await user.tab();
    await expect(chart).toHaveFocus();
    await user.keyboard("{End} ");
    const sheet = await opened();
    await expect(listed(sheet)).toEqual(labels(twelve));
    await waitFor(() => expect(sheet).toContainElement(document.activeElement as HTMLElement));
    await user.keyboard("{Escape}");
    await closed();
    await waitFor(() => expect(chart).toHaveFocus());
    await expect(chipOf(canvasElement, LAST)).toHaveAttribute("data-lit");
  });

  await step("So does Enter, and Tab past its last link closes it", async () => {
    await user.keyboard("{Enter}");
    const sheet = await opened();
    await waitFor(() => expect(sheet).toContainElement(document.activeElement as HTMLElement));
    for (const link of sheet.querySelectorAll("a")) {
      await user.tab();
      await expect(link).toHaveFocus();
    }
    await user.tab();
    await closed();
    await waitFor(() => expect(chart).toHaveFocus());
    await expect(chipOf(canvasElement, LAST)).toHaveAttribute("data-lit");
  });

  await step("Shift and Tab before its first stop does the same", async () => {
    await user.keyboard(" ");
    const sheet = await opened();
    await waitFor(() => expect(sheet).toContainElement(document.activeElement as HTMLElement));
    await user.tab({ shift: true });
    await closed();
    await waitFor(() => expect(chart).toHaveFocus());
    await expect(chipOf(canvasElement, LAST)).toHaveAttribute("data-lit");
  });

  await step("A day with one event has nothing to open", async () => {
    await user.keyboard(`{ArrowLeft>${LAST - ONE}/}`);
    await expect(chipOf(canvasElement, ONE)).toHaveAttribute("data-lit");
    await user.keyboard(" {Enter}");
    await expect(listOf()).toBeNull();
    await expect(chart).toHaveFocus();
  });
};

export const Keyboard: Story = {
  render: () => wide(alone(edge)),
  play: keyboard,
};
export const KeyboardInAGroup: Story = {
  name: "Keyboard in a group",
  render: () => wide(grouped(edge)),
  play: keyboard,
};

/** What a finger does at a chip, as the browser tells it. */
async function tap(chip: HTMLElement) {
  const { left, top } = chip.getBoundingClientRect();
  const how = {
    ...{ bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch" },
    ...{ clientX: left + 10, clientY: top + 10 },
  };
  for (const type of ["pointerdown", "pointerup"]) {
    chip.dispatchEvent(new PointerEvent(type, how));
    await new Promise(requestAnimationFrame);
  }
  chip.dispatchEvent(new PointerEvent("click", how));
}

/** On a phone a tap opens the day over the chip, and the next one closes it. */
export const Finger: Story = {
  render: () => (
    <div style={{ width: 390 }}>
      <Page above={320}>{alone(edge)}</Page>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    await step("A tap opens all twelve, clear of the chip", async () => {
      await tap(chipOf(canvasElement, LAST));
      const sheet = await opened();
      await expect(listed(sheet)).toEqual(labels(twelve));
      const chip = chipOf(canvasElement, LAST);
      const apart = () => {
        const [box, over] = [sheet, chip].map((part) => part.getBoundingClientRect());
        return box!.bottom <= over!.top || box!.top >= over!.bottom;
      };
      await waitFor(() => expect(apart()).toBe(true));
    });

    await step("The next one on it closes it, and a tap on one event opens nothing", async () => {
      await tap(chipOf(canvasElement, LAST));
      await closed();
      await tap(chipOf(canvasElement, ONE));
      await waitFor(() => expect(wordsOf(readoutOf(canvasElement))).toEqual([price.label]));
      await expect(listOf()).toBeNull();
    });
  },
};

/** Where points are chosen, a press on a chip chooses its point, as ever; Space opens the day. */
export const PointsThatOpen: Story = {
  name: "Beside points that open",
  args: { ...handlers(), onPointClick: fn() },
  render: (args) => wide(alone(edge, args)),
  play: async ({ args, canvasElement, step }) => {
    const { onPointClick } = args;
    const point = expect.objectContaining({
      index: LAST,
      markers: expect.arrayContaining([twelve[11]]) as unknown,
    }) as unknown;

    await step("A press on a chip tells of its point once, with its markers", async () => {
      await expect(chipOf(canvasElement, LAST)).not.toHaveAttribute("data-opens");
      await user.click(chipOf(canvasElement, LAST));
      await expect(onPointClick).toHaveBeenCalledOnce();
      await expect(onPointClick).toHaveBeenLastCalledWith(point);
      await expect(listOf()).toBeNull();
    });

    await step("Enter does the same, Space opens what happened", async () => {
      await user.keyboard("{Enter}");
      await expect(onPointClick).toHaveBeenCalledTimes(2);
      await user.keyboard(" ");
      await expect(listed(await opened())).toEqual(labels(twelve));
      await expect(onPointClick).toHaveBeenCalledTimes(2);
    });

    await step("A press on a chip closes it, and is the point's again", async () => {
      await user.click(chipOf(canvasElement, LAST));
      await closed();
      await expect(onPointClick).toHaveBeenCalledTimes(3);
    });
  },
};

/** The words it says by itself, in English. */
export const InEnglish: Story = {
  render: () => <LocaleProvider locale="en">{wide(alone(four))}</LocaleProvider>,
  play: async ({ canvasElement }) => {
    await expect(chartOf(canvasElement)).toHaveAccessibleName(
      /Use Space to open all events of a day\.$/,
    );
    await user.click(chipOf(canvasElement, FOUR));
    await waitFor(() =>
      expect(document.querySelector('[role="dialog"][aria-label="Events"]')).toHaveTextContent(
        /4 events/,
      ),
    );
  },
};

export const MonthByDay: Story = {
  name: "Four in a month, by their day",
  render: () => <Page above={40}>{monthly}</Page>,
  play: async ({ canvasElement }) => {
    await user.click(chipOf(canvasElement, OCTOBER));
    await expect(entriesOf(await opened())).toEqual(
      [1, 3, 2, 0].map((place) => expect.stringContaining(october[place]!.label) as unknown),
    );
    await expect(entriesOf(listOf()!).join()).toMatch(/9\. Okt.*9\. Okt.*21\. Okt.*30\. Okt/);
  },
};

const byDay = [1, 3, 2, 0].map((place) => october[place]!.label);

/** Beside chips with names the readout says each one's day, so it goes by it as well. */
const reads: Story["play"] = async ({ canvasElement }) => {
  await user.hover(chipOf(canvasElement, OCTOBER));
  await waitFor(() => expect(wordsOf(readoutOf(canvasElement))).toEqual(byDay));
};
export const MonthRead: Story = {
  name: "Four in a month, in the readout",
  render: () => wide(revenue({ markers: october, marks: "names" })),
  play: reads,
};
export const MonthReadInAGroup: Story = {
  name: "Four in a month, in a group's readout",
  render: () =>
    wide(
      <TimeSeriesChartGroup label="Kasse" markers={october} marks="names" height={72}>
        {revenue()}
      </TimeSeriesChartGroup>,
    ),
  play: reads,
};
