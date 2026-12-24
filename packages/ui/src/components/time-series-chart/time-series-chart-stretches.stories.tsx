import { Mail01Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fn, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Icon } from "@/components/icon/icon";
import { MaskProvider } from "@/components/masked/mask-context";

import {
  allOf,
  cameBack,
  happened,
  manyWays,
  type OrderWay,
  quietWays,
  returns,
  ways,
} from "./story-lanes";
import { TimeSeriesChart } from "./time-series-chart";
import {
  TimeSeriesChartGroup,
  type TimeSeriesChartGroupProps,
  type TimeSeriesChartStretch,
} from "./time-series-chart-group";
import { TimeSeriesChartRow, TimeSeriesChartRowItem } from "./time-series-chart-row";

const GROUP = '[data-slot="time-series-chart-group-plot"]';
const CHIP = '[data-slot="time-series-chart-stretch"]';

const meta = {
  title: "Components/TimeSeriesChartStretches",
  component: TimeSeriesChartGroup,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1240, height: 972 }, target: `${CHIP}[data-stretch="2"]:visible` },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const orders = [
  { key: "bestellungen", label: "Bestellungen", usual: "ueblich", unusual: "auffaellig" },
] as const;

/** Lanes of orders, one a way, with all of them together over them where there are several. */
function Lanes({
  of = ways,
  counting = false,
  total = true,
  given = {},
  children,
  ...props
}: Partial<TimeSeriesChartGroupProps> & {
  of?: readonly OrderWay[];
  counting?: boolean;
  total?: true | "own";
  /** What the shop counted for each stretch itself, by the way. */
  given?: Readonly<Record<string, readonly (number | null | undefined)[]>>;
}) {
  const each = { x: "woche", series: orders, incomplete: counting } as const;
  return (
    <TimeSeriesChartGroup label="Bestellungen nach Weg" stretches={happened} {...props}>
      {of.length > 1 && (
        <TimeSeriesChart
          total={total}
          label="Alle Wege"
          data={allOf(of).weeks}
          beyond={given["Alle Wege"]}
          {...each}
        />
      )}
      {of.map(({ name, weeks }) => (
        <TimeSeriesChart key={name} label={name} data={weeks} beyond={given[name]} {...each} />
      ))}
      {children}
    </TimeSeriesChartGroup>
  );
}

function Orders({
  title = "Bestellungen nach Weg",
  from = "3. Nov. 2025",
  until = "27. Sept. 2026",
  children,
}: {
  title?: string;
  from?: string;
  until?: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardBar>
        <Heading level={2} size="label">
          {title}
        </Heading>
        <span className="text-sm text-fg-muted">
          Pro Woche, {from} bis {until}
        </span>
      </CardBar>
      <div className="px-5 py-5">{children}</div>
    </Card>
  );
}

/**
 * Which way in was unusual, when, and what happened then: each way is held against its usual level,
 * and in colour only where chance does not explain it. A chip over the first plot and a row under the
 * charts stand for each stretch. Two of them nobody noted anything for, and the list says so.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "press", click: `${CHIP}[data-stretch="2"]:visible` },
        { name: "point", hover: `${CHIP}[data-stretch="4"]:visible` },
        { name: "read", hover: GROUP },
      ],
    },
  },
  render: () => (
    <Orders>
      <Lanes />
    </Orders>
  ),
};

/** A stretch that is pressed stays: one outline through every lane, and beside each what it had. */
export const Pressed: Story = {
  render: () => (
    <Orders>
      <Lanes defaultStretch={2} />
    </Orders>
  ),
};

/** Indigo for more in place of the green, with a stretch pressed, whose outline is Indigo too. */
export const Accent: Story = {
  render: () => (
    <Orders>
      <Lanes colors="accent" defaultStretch={6} />
    </Orders>
  ),
};

/** Narrow, the list stands right under the first lane, whose chips it explains. */
export const OnAPhone: Story = {
  name: "On a phone",
  parameters: { visual: { viewport: { width: 390, height: 1560 } } },
  render: () => (
    <Orders>
      <Lanes />
    </Orders>
  ),
};

/** The same with a stretch pressed: its outline goes through every lane by itself. */
export const PressedOnAPhone: Story = {
  name: "Pressed on a phone",
  parameters: { visual: { viewport: { width: 390, height: 1560 } } },
  render: () => (
    <Orders>
      <Lanes defaultStretch={2} />
    </Orders>
  ),
};

/**
 * Nine ways with long names. One brought nothing, which is a line on nought; one was not counted for
 * six weeks, which is a gap. A row names three ways, and the others open from it.
 */
export const ManyWays: Story = {
  name: "Many ways",
  parameters: { visual: { viewport: { width: 1240, height: 1730 } } },
  render: () => (
    <Orders>
      <Lanes of={manyWays} />
    </Orders>
  ),
};

/** One way by itself needs no sum, and no name in the list. */
export const OneWay: Story = {
  name: "One way",
  parameters: { visual: { viewport: { width: 1240, height: 560 } } },
  render: () => (
    <Orders title="Bestellungen über die Suche">
      <Lanes of={ways.slice(0, 1)} label="Bestellungen über die Suche" />
    </Orders>
  ),
};

/** Nothing stood out: the same lanes, all in the grey of the usual, and nothing to press. */
export const QuietYear: Story = {
  name: "Quiet year",
  parameters: { visual: { viewport: { width: 1240, height: 720 } } },
  render: () => (
    <Orders>
      <Lanes of={quietWays} stretches={[]} />
    </Orders>
  ),
};

/** More of it is bad news: the two colours change places, and the signs stay. */
export const FewerIsBetter: Story = {
  name: "Fewer is better",
  parameters: { visual: { viewport: { width: 1240, height: 620 } } },
  render: () => (
    <Orders title="Rücksendungen">
      <Lanes of={returns} label="Rücksendungen" stretches={cameBack} better="less" />
    </Orders>
  ),
};

const untilToday = [...happened.slice(0, -1), { from: "2026-08-12", to: "2026-09-06" }];

/**
 * The last week is not over: its line is dotted, also inside a stretch that goes on, and the row of
 * that stretch says its figures are those so far.
 */
export const StillCounting: Story = {
  name: "Still counting",
  render: () => (
    <Orders until="6. Sept. 2026">
      <Lanes
        of={ways.map(({ name, weeks }) => ({ name, weeks: weeks.slice(0, 44) }))}
        stretches={untilToday}
        counting
      />
    </Orders>
  ),
};

/** The figures are hidden: which way rose and which fell stays, how much does not. */
export const Hidden: Story = {
  name: "Masked",
  parameters: { visual: { viewport: { width: 1240, height: 1010 } } },
  render: () => (
    <MaskProvider masked>
      <Orders>
        <Lanes defaultStretch={2} />
      </Orders>
    </MaskProvider>
  ),
};

/** From the ninth week on: the first stretch began before the first point. */
const later = ways.map(({ name, weeks }) => ({ name, weeks: weeks.slice(8) }));
/** The figures of the whole first stretch, which its points on the plot only end. */
const sinceDecember = {
  // The two ways that did as ever had 18 more between them, which no lane says of its own.
  "Alle Wege": [171],
  Suche: [195],
  Partnerläden: [null],
  Newsletter: [null],
  Empfehlungen: [-42],
};

/**
 * The whole says what its own line had beyond its usual (`total="own"`), for a page that names that
 * figure elsewhere as well. The first stretch began before the first week shown: its figures are the
 * caller's (`beyond`), since the points would add up the end of it only.
 */
export const OwnFigures: Story = {
  name: "Own figures",
  render: () => (
    <Orders from="29. Dez. 2025">
      <Lanes of={later} total="own" given={sinceDecember} defaultStretch={0} />
    </Orders>
  ),
};

const letters = [
  ["2025-12-02", "Winterpreise"],
  ["2026-01-22", "Ketten einstellen"],
  ["2026-03-04", "Frühjahrsputz"],
  ["2026-04-22", "Neue Ritzel"],
  ["2026-06-03", "Abholung im Laden"],
  ["2026-07-15", "Reifen im Sommer"],
  ["2026-09-02", "Lichter für den Herbst"],
] as const;

/** Written among the charts themselves, not in a component: so a server knows that it is a row. */
const letterRow = (
  <TimeSeriesChartRow label="Rundbriefe">
    {letters.map(([day, title]) => (
      <TimeSeriesChartRowItem key={day} at={day}>
        <a
          href={`#rundbrief-${day}`}
          aria-label={`Rundbrief „${title}“`}
          className="touch-target relative grid size-6 place-items-center rounded-full text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Icon icon={Mail01Icon} size={16} />
        </a>
      </TimeSeriesChartRowItem>
    ))}
  </TimeSeriesChartRow>
);

/** A row of the caller's own under the lanes: each sign stands on the week its day is in. */
export const RowOfYourOwn: Story = {
  name: "Row of your own",
  parameters: { visual: { viewport: { width: 1240, height: 1020 } } },
  render: () => (
    <Orders>
      <Lanes defaultStretch={2}>{letterRow}</Lanes>
    </Orders>
  ),
};

/** Narrow, its name stands over it as those of the lanes do, and it comes after the last one. */
export const RowOnAPhone: Story = {
  name: "Row on a phone",
  parameters: { visual: { viewport: { width: 390, height: 1620 } } },
  render: () => (
    <Orders>
      <Lanes>{letterRow}</Lanes>
    </Orders>
  ),
};

const tooEarly = ways.map(({ name, weeks }) => ({
  name,
  weeks: weeks.map((one) => ({ ...one, ueblich: null, auffaellig: false })),
}));

/** Nobody knows yet what is usual: narrow, the list follows the dates, without an empty line. */
export const WithoutUsualOnAPhone: Story = {
  name: "Without a usual on a phone",
  parameters: { visual: { viewport: { width: 390, height: 1500 } } },
  render: () => (
    <Orders>
      <Lanes of={tooEarly} />
    </Orders>
  ),
};

/** Nothing was counted at all. */
export const WithoutData: Story = {
  name: "Without data",
  parameters: { visual: { viewport: { width: 1240, height: 660 } } },
  render: () => (
    <Orders>
      <Lanes of={ways.slice(0, 2).map(({ name }) => ({ name, weeks: [] }))} />
    </Orders>
  ),
};

// ------------------------------------------------------------------------------------ in use

const slot = (root: ParentNode, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];
/** The week at the head of the column, and what it says of each lane. */
const headOf = (root: ParentNode) =>
  slot(root, "time-series-chart-group-day")[0]!.firstElementChild!.textContent;
/** The key of the grey line, where it is seen. */
const keyOf = (root: ParentNode) =>
  slot(root, "time-series-chart-usual-key").find((key) =>
    key.checkVisibility({ visibilityProperty: true }),
  )?.textContent;
const saidOf = (root: ParentNode) =>
  slot(root, "time-series-chart-head").map(
    // A figure and its unit do not part: what is between them is another space than one typed here.
    (head) => head.children[1]!.firstElementChild!.textContent.replace(/\s/g, " "),
  );
const chipsOf = (root: ParentNode) =>
  slot(root, "time-series-chart-stretch").filter((chip) =>
    chip.checkVisibility({ visibilityProperty: true }),
  );
const rowsOf = (root: ParentNode) => [
  ...root.querySelectorAll<HTMLElement>('[data-slot="time-series-chart-stretches"] > li'),
];
/** The stretches lit in the lanes, by the lane. */
const outlined = (root: ParentNode) =>
  slot(root, "time-series-chart-plot").map((plot) =>
    slot(plot, "time-series-chart-outline").findIndex((outline) => outline.dataset.lit),
  );

/** The hand on a week of a lane: a mouse or a finger. */
function pointAt(
  root: ParentNode,
  week: number,
  {
    lane = 0,
    weeks = 47,
    type = "pointermove",
    by = "mouse",
  }: Partial<Record<"type" | "by", string>> & Partial<Record<"lane" | "weeks", number>> = {},
) {
  const plot = slot(root, "time-series-chart-plot")[lane]!;
  const box = plot.getBoundingClientRect();
  const at = {
    bubbles: true,
    isPrimary: true,
    pointerType: by,
    pointerId: by === "mouse" ? 1 : 7,
    clientX: box.left + ((week + 0.5) / weeks) * box.width,
    clientY: box.top + box.height / 2,
  };
  plot.dispatchEvent(type === "click" ? new MouseEvent("click", at) : new PointerEvent(type, at));
}
const over = (element: Element) =>
  element.dispatchEvent(
    new PointerEvent("pointermove", { bubbles: true, pointerId: 1, pointerType: "mouse" }),
  );
const away = (root: ParentNode) =>
  root
    .querySelector(GROUP)!
    .dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse" }));

const REST = ["49.936", "26.84354 %", "13.03226 %", "6.87814 %", "3.1836 %"];
const MARCH = ["+825", "wie sonst", "+488", "+118", "+219"];
const DECEMBER = ["+164", "+195", "wie sonst", "wie sonst", "−31"];
const APRIL = ["+600", "+600", "wie sonst", "wie sonst", "wie sonst"];
const MAY = ["−648", "−716", "wie sonst", "wie sonst", "+68"];

const chose = fn<(stretch: number | null) => void>();

/** A chip and its row are one thing: either reads its stretch in every lane, and a press keeps it. */
export const Pointer: Story = {
  render: () => (
    <Orders>
      <Lanes onStretchChange={chose} />
    </Orders>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    chose.mockClear();

    await step("At rest: the sums, and the part each way has of all", async () => {
      await expect(headOf(canvasElement)).toBe("");
      await expect(keyOf(canvasElement)).toBe("üblich, ab 8. Dez.");
      await expect(saidOf(canvasElement)).toEqual(REST);
      await expect(outlined(canvasElement)).toEqual([-1, -1, -1, -1, -1]);
    });

    await step("Over a chip: how much each way was beyond its usual, and one outline", async () => {
      over(chipsOf(canvasElement)[2]!);
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(MARCH));
      await expect(keyOf(canvasElement)).toBe("üblich, ab 8. Dez.");
      await expect(outlined(canvasElement)).toEqual([2, 2, 2, 2, 2]);
    });

    await step("Over a row: the same, and its chip is lit", async () => {
      over(rowsOf(canvasElement)[4]!);
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(MAY));
      const lit = chipsOf(canvasElement).findIndex((chip) => chip.dataset.lit);
      await expect(lit).toBe(4);
      away(canvasElement);
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(REST));
    });

    await step("Over a lane: the week, what was usual, and its stretch is lit", async () => {
      pointAt(canvasElement, 18, { lane: 2 });
      await waitFor(() => expect(headOf(canvasElement)).toBe("Woche ab 9. März"));
      await expect(keyOf(canvasElement)).toBeUndefined();
      const [, , partners] = saidOf(canvasElement);
      await expect(partners).toMatch(/^\d+üblich \d+$/);
      await expect(outlined(canvasElement)).toEqual([2, 2, 2, 2, 2]);
      // Over a week nothing stood out in, none is.
      pointAt(canvasElement, 21, { lane: 2 });
      await waitFor(() => expect(outlined(canvasElement)).toEqual([-1, -1, -1, -1, -1]));
      away(canvasElement);
    });

    await step("A press keeps it, another one lets it go", async () => {
      await userEvent.click(chipsOf(canvasElement)[2]!);
      await expect(chose).toHaveBeenLastCalledWith(2);
      away(canvasElement);
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(MARCH));
      await expect(within(rowsOf(canvasElement)[2]!).getByRole("button")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      // One that is only looked at does not take its place.
      over(chipsOf(canvasElement)[0]!);
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(DECEMBER));
      away(canvasElement);
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(MARCH));
      await userEvent.click(chipsOf(canvasElement)[2]!);
      await expect(chose).toHaveBeenLastCalledWith(null);
    });

    await step(
      "On a lane, a press keeps the stretch of that week, and no other week's",
      async () => {
        pointAt(canvasElement, 35, { lane: 1, type: "click" });
        await expect(chose).toHaveBeenLastCalledWith(5);
        pointAt(canvasElement, 21, { lane: 1, type: "click" });
        await expect(chose).toHaveBeenCalledTimes(3);
        pointAt(canvasElement, 35, { lane: 1, type: "click" });
        await expect(chose).toHaveBeenLastCalledWith(null);
      },
    );
  },
};

const opened =
  fn<(stretch: TimeSeriesChartStretch, event: { preventDefault: () => void }) => void>();

/** The lanes are one stop, then every key and link of the list. */
export const Keyboard: Story = {
  render: () => (
    <Orders>
      <Lanes onStretchChange={chose} onStretchClick={opened} />
    </Orders>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    chose.mockClear();
    opened.mockReset();
    opened.mockImplementation((_stretch, event) => event.preventDefault());
    const said = () => canvasElement.querySelector('[aria-live="polite"]')!.textContent;

    await step("The arrows walk the weeks and say what happened in one", async () => {
      await userEvent.tab();
      await expect(canvasElement.querySelector(GROUP)).toHaveFocus();
      await userEvent.keyboard("{Home}{ArrowRight>18/}");
      await waitFor(() => expect(outlined(canvasElement)).toEqual([2, 2, 2, 2, 2]));
      await expect(said()).toMatch(
        /^Woche ab 9\. März: .*Partnerläden \d+ \(üblich \d+\).* 4\. bis 19\. März: Bericht im Heft eines Radwandervereins$/,
      );
      // A way that did as ever is said without what is usual.
      await expect(said()).toMatch(/Suche \d+,/);
      await userEvent.keyboard("{ArrowRight>5/}");
      await expect(said()).toMatch(/8\. Apr\. bis 2\. Mai: Nichts vermerkt$/);
    });

    await step("Enter keeps its stretch, Escape leaves the week, then the stretch", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(chose).toHaveBeenLastCalledWith(3);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(APRIL));
      await userEvent.keyboard("{Escape}");
      await expect(chose).toHaveBeenLastCalledWith(null);
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(REST));
    });

    await step("A row's key reads it under the focus and keeps it when pressed", async () => {
      await userEvent.tab();
      const key = canvas.getByRole("button", { name: "15. Dez. bis 3. Jan." });
      await expect(key).toHaveFocus();
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(DECEMBER));
      await userEvent.keyboard("{Enter}");
      await expect(key).toHaveAttribute("aria-pressed", "true");
      await userEvent.keyboard("{Escape}");
      await expect(key).toHaveAttribute("aria-pressed", "false");
    });

    await step("A link is told with the caller's own stretch", async () => {
      await userEvent.tab();
      await userEvent.tab();
      const link = canvas.getByRole("link", { name: happened[1]!.label });
      await expect(link).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await expect(opened).toHaveBeenCalledTimes(1);
      await expect(opened.mock.lastCall![0]).toBe(happened[1]);
    });

    await step("One table holds every week, with what is usual where it is known", async () => {
      const cells = canvasElement.querySelectorAll("tbody tr:nth-child(19) td");
      await expect(cells).toHaveLength(5);
      await expect(cells[2]).toHaveTextContent(/^\d+ \(üblich \d+\)$/);
      const start = canvasElement.querySelectorAll("tbody tr:first-child td");
      await expect(start[0]).toHaveTextContent(/^8\.880$/);
    });
  },
};

/** A finger reads a week and lets go of it; what it taps in the list or on a chip stays. */
export const Touch: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1560 } } },
  render: () => (
    <div className="w-[358px]">
      <Orders>
        <Lanes />
      </Orders>
    </div>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    // There is no column: the week stands where the key does, under the first lane.
    const weekOf = (root: ParentNode) =>
      root.querySelector(".chart-group-key")!.firstElementChild!.textContent;
    await step("On a lane", async () => {
      await expect(keyOf(canvasElement)).toBe("üblich, ab 8. Dez.");
      pointAt(canvasElement, 18, { lane: 2, type: "pointerdown", by: "touch" });
      await waitFor(() => expect(weekOf(canvasElement)).toBe("Woche ab 9. März"));
      pointAt(canvasElement, 24, { lane: 2, by: "touch" });
      await waitFor(() => expect(weekOf(canvasElement)).toBe("Woche ab 20. Apr."));
      pointAt(canvasElement, 24, { lane: 2, type: "pointerup", by: "touch" });
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(REST));
    });
    await step("In the list, which stands under the first lane", async () => {
      const [first, second] = slot(canvasElement, "time-series-chart");
      const list = slot(canvasElement, "time-series-chart-stretches")[0]!.getBoundingClientRect();
      await expect(list.top).toBeGreaterThan(first!.getBoundingClientRect().bottom);
      await expect(list.bottom).toBeLessThan(second!.getBoundingClientRect().top);
      const key = within(rowsOf(canvasElement)[2]!).getByRole("button");
      await userEvent.pointer({ keys: "[TouchA]", target: key });
      await waitFor(() => expect(saidOf(canvasElement)).toEqual(MARCH));
    });
    await step("No name, figure or title is cut, and nothing runs over the card", async () => {
      const card = canvasElement.querySelector('[data-slot="card"]')!;
      await expect(card.scrollWidth).toBe(card.clientWidth);
    });
  },
};

/** „und 2 weitere“ opens the two it speaks of, and nothing else is pressed by it. */
export const Others: Story = {
  render: () => (
    <Orders>
      <Lanes of={manyWays} onStretchChange={chose} />
    </Orders>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    chose.mockClear();
    const [more] = canvas.getAllByRole("button", { name: "und 2 weitere" });
    await userEvent.click(more!);
    const sheet = await within(canvasElement.ownerDocument.body).findByRole("dialog");
    await expect(within(sheet).getAllByRole("listitem")).toHaveLength(2);
    await expect(chose).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(sheet).not.toBeInTheDocument());
    await expect(more).toHaveFocus();
  },
};

/** The page keeps which one is pressed, and may press another one by itself or refuse one. */
export const KeptByThePage: Story = {
  name: "Kept by the page",
  render: function KeptByThePage() {
    const [stretch, setStretch] = useState<number | null>(null);
    return (
      <div className="grid justify-items-start gap-3">
        <Button size="sm" onClick={() => setStretch(2)}>
          März
        </Button>
        <div className="w-full">
          <Orders>
            <Lanes stretch={stretch} onStretchChange={(next) => next !== 0 && setStretch(next)} />
          </Orders>
        </div>
      </div>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const key = (index: number) => within(rowsOf(canvasElement)[index]!).getByRole("button");
    await userEvent.click(canvas.getByRole("button", { name: "März" }));
    await waitFor(() => expect(saidOf(canvasElement)).toEqual(MARCH));
    await userEvent.click(key(3));
    away(canvasElement);
    await waitFor(() => expect(saidOf(canvasElement)).toEqual(APRIL));
    await userEvent.click(key(0));
    away(canvasElement);
    await waitFor(() => expect(saidOf(canvasElement)).toEqual(APRIL));
    await expect(key(0)).toHaveAttribute("aria-pressed", "false");
  },
};

/** The first half of the year, then the whole: the pressed stretch stays, wherever it stands now. */
export const MoreWeeks: Story = {
  name: "More weeks",
  render: function MoreWeeks() {
    const [weeks, setWeeks] = useState(30);
    return (
      <div className="grid justify-items-start gap-3">
        <Button size="sm" onClick={() => setWeeks(weeks === 30 ? 47 : 30)}>
          Zeitraum
        </Button>
        <div className="w-full">
          <Orders>
            <Lanes
              of={ways.map((way) => ({ ...way, weeks: way.weeks.slice(0, weeks) }))}
              defaultStretch={2}
            />
          </Orders>
        </div>
      </div>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(rowsOf(canvasElement)).toHaveLength(5);
    await expect(saidOf(canvasElement)).toEqual(MARCH);
    await userEvent.click(canvas.getByRole("button", { name: "Zeitraum" }));
    await waitFor(() => expect(rowsOf(canvasElement)).toHaveLength(7));
    await expect(saidOf(canvasElement)).toEqual(MARCH);
  },
};

const week = (index: number) =>
  new Date(Date.UTC(2025, 10, 3 + index * 7)).toISOString().slice(0, 10);
/** Sixty weeks as usual, but for the tenth and the eleventh; every value `less` lower. */
const plain = (less = 0) =>
  Array.from({ length: 60 }, (_, index) => ({
    woche: week(index),
    bestellungen: 100 - less + (index % 7) + (index === 9 || index === 10 ? 60 : 0),
    ueblich: 103 - less,
    auffaellig: index === 9 || index === 10,
    // As many as usual, and still marked by the caller.
    abholung: 40,
  }));
const inOneWeek: readonly TimeSeriesChartStretch[] = [
  { from: week(9), to: "2026-01-07", label: "Messe" },
  { from: "2026-01-08", to: week(11), label: "Bericht" },
];

/**
 * What a caller may hand in besides: more than a year, two stretches in one week, days in the wrong
 * order, a sum without parts, two lines in one chart, values under nought, and a sum that is hidden
 * over ways that are not.
 */
export const OtherData: Story = {
  name: "Other data",
  render: function OtherData() {
    const [all, setAll] = useState(true);
    return (
      <div className="grid gap-6">
        <Button size="sm" onClick={() => setAll(!all)}>
          Nur Bericht
        </Button>
        <TimeSeriesChartGroup
          label="Mehr als ein Jahr"
          stretches={all ? inOneWeek : inOneWeek.slice(1)}
          defaultStretch={1}
        >
          <TimeSeriesChart total label="Alle Wege" data={plain()} x="woche" series={orders} />
        </TimeSeriesChartGroup>
        <TimeSeriesChartGroup
          label="Zwei Linien"
          stretches={[{ from: week(10), to: week(9) }]}
          defaultStretch={0}
        >
          <TimeSeriesChart
            label="Bestellungen"
            data={plain().slice(0, 20)}
            x="woche"
            series={[...orders, { key: "abholung", label: "Abholung" }]}
          />
        </TimeSeriesChartGroup>
        <TimeSeriesChartGroup label="Unter null" stretches={[]}>
          <TimeSeriesChart
            label="Überschuss"
            data={plain(110).slice(0, 20)}
            x="woche"
            series={orders}
          />
        </TimeSeriesChartGroup>
        <TimeSeriesChartGroup
          label="Verdeckte Summe"
          stretches={[{ from: week(9), to: week(10) }]}
          onStretchChange={chose}
        >
          <TimeSeriesChart
            total
            masked
            label="Alle Wege"
            data={plain().slice(0, 20)}
            x="woche"
            series={orders}
          />
          <TimeSeriesChart
            label="Suche"
            data={plain().slice(0, 20)}
            x="woche"
            series={[...orders, { key: "abholung", label: "Vorjahr", kind: "comparison" }]}
          />
          <TimeSeriesChart
            label="Post"
            data={[]}
            x="woche"
            series={orders}
            empty={
              <Button size="sm" className="pointer-events-auto">
                Quelle verbinden
              </Button>
            }
          />
        </TimeSeriesChartGroup>
      </div>
    );
  },
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const [long, two, below, hidden] = canvasElement.querySelectorAll("figure:has([data-lanes])");
    await step("More than a year: the days have theirs, the chips do not", async () => {
      await waitFor(() => expect(saidOf(long!)).toEqual(["+119"]));
      await expect(rowsOf(long!)[0]).toHaveTextContent("5. bis 7. Jan. 2026");
      await expect(chipsOf(long!).map((chip) => chip.textContent)).toEqual(["?"]);
      pointAt(long!, 9, { weeks: 60 });
      await waitFor(() => expect(headOf(long!)).toBe("Woche ab 5. Jan. 2026"));
      away(long!);
    });
    await step("Two in one week: both have their bracket, and meet on a day", async () => {
      const [first, second] = slot(long!, "time-series-chart-bracket").map((bracket) =>
        bracket.getBoundingClientRect(),
      );
      await expect(Math.abs(first!.right - second!.left)).toBeLessThan(1);
    });
    await step("On the lane, the one under the pointer is read and pressed", async () => {
      const lit = () =>
        slot(long!, "time-series-chart-outline").findIndex((each) => each.dataset.lit);
      pointAt(long!, 8.7, { weeks: 60 });
      await waitFor(() => expect(lit()).toBe(0));
      pointAt(long!, 9.3, { weeks: 60 });
      await waitFor(() => expect(lit()).toBe(1));
      pointAt(long!, 8.7, { weeks: 60, type: "click" });
      away(long!);
      await waitFor(() => expect(lit()).toBe(0));
      pointAt(long!, 9.3, { weeks: 60, type: "click" });
      away(long!);
      await waitFor(() => expect(lit()).toBe(1));
    });
    await step("A list with one less keeps the stretch that is pressed", async () => {
      const pressed = () => canvas.getAllByRole("button", { pressed: true });
      await expect(pressed()[0]!.closest("li")).toHaveTextContent("Bericht");
      await userEvent.click(canvas.getByRole("button", { name: "Nur Bericht" }));
      await expect(rowsOf(long!)).toHaveLength(1);
      await expect(pressed()[0]!.closest("li")).toHaveTextContent("Bericht");
    });
    await step("Two lines: neither is held against anything, and nothing is claimed", async () => {
      const [row] = rowsOf(two!);
      await expect(row).toHaveTextContent("5. bis 12. Jan.");
      await expect(row).toHaveTextContent("nicht bekannt");
      await expect(two!.querySelectorAll('[data-slot="time-series-chart-head"]')).toHaveLength(1);
      await expect(two!.querySelector('[data-slot="time-series-chart-head"]')).toHaveTextContent(
        "nicht bekannt",
      );
      await expect(slot(two!, "time-series-chart-usual-key")[0]).toHaveClass("invisible");
    });
    await step("Under nought: an axis like any other, with its lines", async () => {
      await expect(
        slot(below!, "time-series-chart-plot")[0]!.querySelectorAll(".bg-line"),
      ).toHaveLength(1);
    });
    await step("A hidden sum is not to be worked out from a way's share", async () => {
      const way = slot(hidden!, "time-series-chart-head")[1]!;
      await waitFor(() => expect(way).toHaveTextContent("2.177"));
      await expect(way).toHaveTextContent("800");
      // The room of a share is kept, in noughts.
      await expect(way).not.toHaveTextContent(/[1-9]\d?\s%/);
    });
    await step("What stands in a lane without data keeps its press", async () => {
      chose.mockClear();
      // Over the days of the stretch, wherever the button itself stands.
      const button = canvas.getByRole("button", { name: "Quelle verbinden" });
      const plot = button.closest('[data-slot="time-series-chart-plot"]')!.getBoundingClientRect();
      const at = { bubbles: true, clientX: plot.left + plot.width / 2, clientY: plot.top + 4 };
      button.dispatchEvent(new MouseEvent("click", at));
      await expect(chose).not.toHaveBeenCalled();
      button.parentElement!.dispatchEvent(new MouseEvent("click", at));
      await expect(chose).toHaveBeenLastCalledWith(0);
    });
    await step("The keys read a week also while the mouse rests on a chip", async () => {
      await userEvent.click(chipsOf(hidden!)[0]!);
      await expect(chose).toHaveBeenLastCalledWith(null);
      over(chipsOf(hidden!)[0]!);
      await waitFor(() => expect(outlined(hidden!)).toEqual([0, 0, 0]));
      hidden!.querySelector<HTMLElement>(GROUP)!.focus();
      await userEvent.keyboard("{Home}");
      await waitFor(() => expect(outlined(hidden!)).toEqual([-1, -1, -1]));
      await expect(headOf(hidden!)).toBe("Woche ab 3. Nov.");
      await userEvent.keyboard("{Escape}");
    });
  },
};

/** The whole's own figure, and the caller's for a stretch that is not whole on the plot. */
export const FiguresOfItsOwn: Story = {
  name: "Figures of its own",
  render: () => (
    <Orders from="29. Dez. 2025">
      <Lanes of={later} total="own" given={sinceDecember} />
    </Orders>
  ),
  play: async ({ canvasElement, step }) => {
    const row = (index: number) => rowsOf(canvasElement)[index]!;
    await step("The whole says its own, the others what the caller counted", async () => {
      over(row(0));
      await waitFor(() =>
        expect(saidOf(canvasElement)).toEqual(["+171", "+195", "wie sonst", "wie sonst", "−42"]),
      );
      await expect(row(0)).toHaveTextContent("Suche +195");
      await expect(row(0)).toHaveTextContent("Empfehlungen −42");
      await expect(row(0)).not.toHaveTextContent("Partnerläden");
    });
    await step("A stretch the caller says nothing of is added up from its points", async () => {
      over(row(4));
      const [, ...own] = MAY;
      await waitFor(() => expect(saidOf(canvasElement).slice(1)).toEqual(own));
      // The parts had 648 less together; the whole in the weeks it stood out itself had another figure.
      await expect(saidOf(canvasElement)[0]).toMatch(/^−\d+$/);
      await expect(saidOf(canvasElement)[0]).not.toBe(MAY[0]);
      away(canvasElement);
    });
  },
};

/** Without a key there is no line for the day either: the sheet over the plot names it. */
export const TouchWithoutUsual: Story = {
  name: "Touch without a usual",
  parameters: { visual: { viewport: { width: 390, height: 1500 } } },
  render: () => (
    <div className="w-[358px]">
      <Orders>
        <Lanes of={tooEarly} />
      </Orders>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(chipsOf(canvasElement).length).toBeGreaterThan(0));
    await expect(canvasElement.querySelector(".chart-group-key")).toBeNull();
    const height = () => canvasElement.querySelector(GROUP)!.getBoundingClientRect().height;
    const before = height();
    const sheet = () =>
      canvasElement.querySelector('[data-shown] [data-slot="chart-readout"]')?.textContent;
    pointAt(canvasElement, 18, { type: "pointerdown", by: "touch" });
    await waitFor(() => expect(sheet()).toContain("Woche ab 9. März"));
    await expect(height()).toBe(before);
    pointAt(canvasElement, 18, { type: "pointerup", by: "touch" });
    await waitFor(() => expect(sheet()).toBeUndefined());
  },
};

/** The row is as wide as the plots, a sign stands on its week, and pointing at one reads that week. */
export const RowInUse: Story = {
  name: "Row in use",
  render: () => (
    <div className="grid justify-items-start gap-6">
      {["w-full", "w-[358px]"].map((width) => (
        <div key={width} data-host className={width}>
          <Orders>
            <Lanes>{letterRow}</Lanes>
          </Orders>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll<HTMLElement>("[data-host]")) {
      await waitFor(() => expect(saidOf(host)).toEqual(REST));
      const plots = slot(host, "time-series-chart-plot").map((plot) =>
        plot.getBoundingClientRect(),
      );
      const [row] = slot(host, "time-series-chart-row");
      const box = row!.lastElementChild!.getBoundingClientRect();
      await expect(box.left).toBeCloseTo(plots[0]!.left, 0);
      await expect(box.width).toBeCloseTo(plots[0]!.width, 0);
      await expect(box.top).toBeGreaterThan(plots.at(-1)!.bottom);
      const signs = slot(host, "time-series-chart-row-item");
      await expect(signs).toHaveLength(letters.length);
      // The 4th of March is in the week of the 2nd, the eighteenth of 47.
      const sign = signs[2]!.getBoundingClientRect();
      const middle = (sign.left + sign.right) / 2;
      await expect(middle).toBeCloseTo(box.left + (17.5 / 47) * box.width, 0);
      signs[2]!.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          pointerType: "mouse",
          clientX: middle,
          clientY: sign.top + 4,
        }),
      );
      await waitFor(() => expect(outlined(host)).toEqual([2, 2, 2, 2, 2]));
      away(host);
      const card = host.querySelector('[data-slot="card"]')!;
      await expect(card.scrollWidth).toBe(card.clientWidth);
    }
  },
};

const many = (
  <Lanes
    key="many"
    of={manyWays}
    defaultStretch={2}
    given={{ "Alle Wege": [undefined, undefined, 1200] }}
  >
    {letterRow}
  </Lanes>
);

/**
 * From a server the lanes stand where they stay, wide and narrow, and say the figures they will say:
 * only the lines and the chips come to them.
 */
export const FromTheServer: Story = {
  name: "From the server",
  render: () => (
    <div className="grid justify-items-start gap-6">
      <div data-host className="w-full" />
      <div data-host className="w-[640px]" />
      <div data-host className="w-[358px]" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    // With a stretch from the start, and with rows whose ways take more than one line.
    for (const host of canvasElement.querySelectorAll<HTMLElement>("[data-host]"))
      for (const lanes of [<Lanes key="rest" />, <Lanes key="march" stretch={2} />, many]) {
        const page = <Orders>{lanes}</Orders>;
        host.innerHTML = renderToString(page);
        const boxes = () =>
          [...slot(host, "time-series-chart-plot"), ...rowsOf(host), ...slot(host, "card")].map(
            (element) => {
              const { left, top, width, height } = element.getBoundingClientRect();
              return [left, top, width, height].map(Math.round);
            },
          );
        const words = () => [...saidOf(host), ...rowsOf(host).map((row) => row.textContent)];
        const before = boxes();
        const said = words();
        await expect(said.some((text) => text === "" || text.includes("\u200b"))).toBe(false);
        const failed = fn();
        const root: Root = hydrateRoot(host, page, { onRecoverableError: failed });
        // The chips over the first plot come once the charts have told their days.
        await waitFor(() => expect(chipsOf(host).length).toBeGreaterThan(0));
        await expect(words()).toEqual(said);
        await expect(boxes()).toEqual(before);
        await expect(failed).not.toHaveBeenCalled();
        root.unmount();
        host.innerHTML = "";
      }
  },
};

/** The ways as a component of the page's own draws them, which a group does not look into. */
const Behind = ({ of }: { of: readonly OrderWay[] }) =>
  of.map(({ name, weeks }) => (
    <TimeSeriesChart key={name} label={name} data={weeks} x="woche" series={orders} />
  ));

/**
 * Of lanes behind a component a server knows nothing. It leaves empty what it is not sure of, the sum of
 * a stretch and the lanes its list names, and says nothing that is another figure a moment later.
 */
export const FromTheServerBehind: Story = {
  name: "From the server behind a component",
  render: () => (
    <div className="grid justify-items-start gap-6">
      <div data-host className="w-full" />
      <div data-host className="w-[358px]" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll<HTMLElement>("[data-host]")) {
      const page = (
        <Orders>
          <Lanes of={[]} stretch={2}>
            <TimeSeriesChart
              total
              label="Alle Wege"
              data={allOf(ways).weeks}
              {...{ x: "woche", series: orders }}
            />
            <Behind of={ways} />
          </Lanes>
        </Orders>
      );
      host.innerHTML = renderToString(page);
      await expect(saidOf(host)).toEqual(["", ...MARCH.slice(1)]);
      for (const row of rowsOf(host)) await expect(row.textContent).not.toMatch(/[+−]\d/);
      const root = hydrateRoot(host, page);
      await waitFor(() => expect(saidOf(host)).toEqual(MARCH));
      await expect(rowsOf(host)[2]!.textContent).toContain("Partnerläden +488");
      root.unmount();
    }
  },
};
