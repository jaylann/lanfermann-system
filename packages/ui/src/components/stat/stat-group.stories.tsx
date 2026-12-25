import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { expect, within } from "storybook/test";

import { Card, CardBar, CardHeader, CardTitle } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Meter } from "@/components/meter/meter";
import { Text } from "@/components/text/text";

import { Stat, StatChange, StatGroup, type StatGroupProps, StatLabel, StatValue } from "./stat";

const meta = {
  title: "Components/StatGroup",
  component: StatGroup,
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type Figure = { label: string; value: ReactNode; under?: ReactNode };

/** What a festival's office looks at: short and long labels, a word in a figure's place. */
const festival: Figure[] = [
  {
    label: "Verkaufte Karten",
    value: "3.480",
    under: (
      <StatChange trend="up" tone="positive" context="zur Vorwoche">
        +12 %
      </StatChange>
    ),
  },
  { label: "Einnahmen", value: "1.284.000 €" },
  {
    label: "Durchschnittlicher Preis einer Karte",
    value: "36,90 €",
    under: (
      <StatChange trend="flat" context="wie im Vorjahr">
        ±0 %
      </StatChange>
    ),
  },
  { label: "Freiwillige", value: "46", under: <Muted>4 fehlen noch</Muted> },
  { label: "Reservierte Stellplätze am See", value: "212" },
  { label: "Anreise mit der Bahn", value: "Noch nichts gezählt" },
  {
    label: "Zurückgegebene Karten",
    value: "38",
    under: (
      <StatChange trend="up" tone="negative" context="zur Vorwoche">
        +6
      </StatChange>
    ),
  },
  { label: "Presse", value: "17" },
];

function Muted({ children }: { children: ReactNode }) {
  return (
    <Text size="sm" tone="muted">
      {children}
    </Text>
  );
}

function Figures({
  of = festival,
  count = of.length,
  ...props
}: StatGroupProps & { of?: Figure[]; count?: number }) {
  return (
    <StatGroup {...props}>
      {of.slice(0, count).map(({ label, value, under }) => (
        <Stat key={label}>
          <StatLabel>{label}</StatLabel>
          <StatValue>{value}</StatValue>
          {under}
        </Stat>
      ))}
    </StatGroup>
  );
}

/**
 * Eight figures in a card. Six would fit beside each other, and two would be left over: they stand
 * four and four. A label that has no room wraps, and the figures of a row still stand on one line.
 */
export const Default: Story = {
  parameters: { visual: { viewport: { width: 1180, height: 290 } } },
  render: () => (
    <Card>
      <Figures />
    </Card>
  ),
};

/** On a phone they stand two by two, and words in a figure's place wrap as a label does. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 600 } } },
  render: () => (
    <Card>
      <CardBar>
        <Heading level={2} size="label">
          Sommerfest am See
        </Heading>
      </CardBar>
      <Figures />
    </Card>
  ),
};

/** `max={3}`: at most three in a row, on however wide a card. */
export const Max: Story = {
  parameters: { visual: { viewport: { width: 1180, height: 420 } } },
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>Sommerfest am See</CardTitle>
      </CardHeader>
      <Figures max={3} className="mt-4" />
    </Card>
  ),
};

/** One to eight figures. Where an even division is not to be had, the last hairline runs on. */
export const Counts: Story = {
  parameters: { visual: { viewport: { width: 900, height: 980 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      {[1, 2, 3, 5, 7].map((count) => (
        <Card key={count}>
          <Figures count={count} />
        </Card>
      ))}
    </div>
  ),
};

/** The same division with each figure on a card of its own, their figures on one line too. */
export const OnCards: Story = {
  parameters: { visual: { viewport: { width: 1180, height: 340 } } },
  render: () => <Figures variant="cards" />,
};

/**
 * Under the title of a card. A `CardHeader` stands 24px in, a `CardBar` 20, and the figures with
 * them. A card padded by a class says its number to the group (`stat-inset-<n>`): the hairlines
 * run to its edges, and the figures stand under its title.
 */
export const UnderATitle: Story = {
  parameters: { visual: { viewport: { width: 820, height: 800 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      <Card data-testid="header">
        <CardHeader>
          <CardTitle>Karten</CardTitle>
        </CardHeader>
        <Figures count={5} className="mt-4" />
      </Card>
      <Card data-testid="bar">
        <CardBar>
          <Heading level={2} size="label">
            Karten
          </Heading>
        </CardBar>
        <Figures count={3} />
      </Card>
      <Card data-testid="padded" className="p-5 pb-0 sm:p-6 sm:pb-0">
        <CardTitle>Karten</CardTitle>
        <Figures count={5} className="-mx-5 mt-4 stat-inset-5 sm:-mx-6 sm:stat-inset-6" />
      </Card>
    </div>
  ),
};

/** The figures of one evening, as a pane shows them. */
const evening: Figure[] = [
  { label: "Besucher", value: "318" },
  { label: "Auslastung", value: "82\u00a0%" },
  { label: "Durchschnittliche Dauer", value: "1:48\u00a0h" },
];

/**
 * A compact group with `max={3}`: three in a row in a wide pane, two in a narrow one, where the
 * last takes the row. Below, the same without it: always two.
 */
export const CompactMax: Story = {
  parameters: { visual: { viewport: { width: 860, height: 330 } } },
  render: () => (
    <div lang="de" className="flex items-start gap-4">
      <Card className="w-110 p-5">
        <Figures variant="compact" max={3} of={evening} />
      </Card>
      <Card className="w-80 p-5">
        <Figures variant="compact" max={3} of={evening} />
      </Card>
    </div>
  ),
};

/** What three choices would bring: words before an amount, which are read as one with it. */
const choices: Figure[] = [
  {
    label: "Mehr Stände",
    value: "bis zu \u22124.870\u00a0€",
    under: <Muted>im ersten Jahr</Muted>,
  },
  {
    label: "Ein Tag länger",
    value: "bis zu +6.250\u00a0€",
    under: <Muted>bei gutem Wetter</Muted>,
  },
  { label: "Eigene Bühne", value: "bis zu \u22129.340\u00a0€", under: <Muted>mit Aufbau</Muted> },
];

/**
 * `minTileWidth={168}`: an amount with words before it stays on one line. Three stand in the wide
 * pane, and two in the narrower one, where the last takes the row. At the foot the narrower one
 * without it: three have room from 120px each, and every amount breaks.
 */
export const LeastWidth: Story = {
  parameters: { visual: { viewport: { width: 620, height: 600 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      <Card className="w-140 max-w-full p-5">
        <Figures variant="compact" max={3} minTileWidth={168} of={choices} />
      </Card>
      <Card className="w-120 max-w-full p-5">
        <Figures variant="compact" max={3} minTileWidth={168} of={choices} />
      </Card>
      <Card className="w-120 max-w-full p-5">
        <Figures variant="compact" max={3} of={choices} />
      </Card>
    </div>
  ),
};

/** The same with letters twice the size: the least width grows with them. */
export const LeastWidthLargeText: Story = {
  parameters: { visual: { viewport: { width: 760, height: 460 } } },
  render: () => (
    <>
      <style>{"html { font-size: 200% }"}</style>
      <Figures variant="compact" max={3} minTileWidth={168} of={choices} data-testid="group" />
    </>
  ),
};

/** How many stand in a row: as many as fit, and no more than an even division over those rows. */
function inARow(count: number, room: number, most = Infinity): number {
  return Math.ceil(count / Math.ceil(count / Math.min(count, Math.max(1, room), most)));
}

/** The figures of a group by the row they stand in, from the top. */
function rowsOf(group: Element): Element[][] {
  const rows = new Map<number, Element[]>();
  for (const figure of group.querySelectorAll('[data-slot="stat"]')) {
    const top = Math.round(figure.getBoundingClientRect().top);
    rows.set(top, [...(rows.get(top) ?? []), figure]);
  }
  return [...rows.values()];
}

/** How far apart the values of `list` are. */
const spread = (list: number[]) => Math.max(...list) - Math.min(...list);

/** Where the text of a figure's part begins and ends. */
const boxOf = (figure: Element, part: string) =>
  figure.querySelector(`[data-slot="stat-${part}"]`)!.getBoundingClientRect();

/** Whether every row of a group has its figures on one line, however high its labels are. */
const onOneLine = (group: Element) =>
  rowsOf(group).every((row) => spread(row.map((each) => boxOf(each, "value").top)) < 0.5);

/** What is cut off or runs out of its figure: every text that ends past the figure's own box. */
const cutIn = (group: Element) =>
  [...group.querySelectorAll('[data-slot="stat"]')].flatMap((figure) => {
    const { right } = figure.getBoundingClientRect();
    return [...figure.querySelectorAll("p")]
      .filter((part) => {
        const words = document.createRange();
        words.selectNodeContents(part);
        return words.getBoundingClientRect().right > right;
      })
      .map((part) => part.textContent);
  });

/** A group of so many short figures. */
const OneOf = ({ count, ...props }: StatGroupProps & { count: number }) => (
  <StatGroup {...props}>
    {Array.from({ length: count }, (_, n) => (
      <Stat key={n}>
        <StatLabel>Karten</StatLabel>
        <StatValue>{n + 1}</StatValue>
      </Stat>
    ))}
  </StatGroup>
);

/** Twelve groups, of one figure to twelve. */
const OneToTwelve = (props: StatGroupProps) =>
  Array.from({ length: 12 }, (_, at) => <OneOf key={at} count={at + 1} {...props} />);

/**
 * As a test: from one figure to twelve, on every width a card may have, the group takes as few rows
 * as the figures need and divides them evenly over those. With `max`, no row has more than that.
 */
export const DividedByWidth: Story = {
  render: () => (
    <div data-testid="board">
      {[99, 4, 3].map((max) => (
        <div key={max} data-most={max}>
          <OneToTwelve max={max === 99 ? undefined : max} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const board = canvas.getByTestId("board");
    const tile = 10.5 * 16;
    const wrong: string[] = [];
    for (const columns of [1, 2, 3, 4, 5, 6, 7]) {
      // Just before one more has room, just when it has, and well between the two.
      for (const width of [columns * tile - 1, columns * tile, (columns + 0.5) * tile]) {
        board.style.width = `${width}px`;
        for (const part of board.children) {
          const most = Number(part.getAttribute("data-most"));
          for (const [at, group] of [...part.children].entries()) {
            const found = rowsOf(group).map((row) => row.length);
            const wanted = inARow(at + 1, Math.floor(width / tile), most);
            if (found[0] !== wanted) {
              wrong.push(`${at + 1} on ${width}px, at most ${most}: ${found.join(" + ")}`);
            }
          }
        }
      }
    }
    await expect(wrong).toEqual([]);
  },
};

/** As a test: a label takes two lines and more, nothing is cut, and the figures keep their line. */
export const OnOneLine: Story = {
  render: () => (
    <div data-testid="board" className="flex flex-col gap-4">
      <Figures />
      <Figures variant="cards" />
      <Figures max={3} />
      <Figures variant="compact" max={4} />
    </div>
  ),
  play: async ({ canvas, step }) => {
    const board = canvas.getByTestId("board");
    for (const width of [1100, 760, 540, 380]) {
      await step(`${width}px`, async () => {
        board.style.width = `${width}px`;
        for (const group of board.children) {
          await expect(cutIn(group)).toEqual([]);
          await expect(onOneLine(group)).toBe(true);
        }
      });
    }
  },
};

/** As a test: a label that has room, and a figure, stand where they stood without the shared row. */
export const AsHighAsBefore: Story = {
  render: () => (
    <Card className="w-110">
      <StatGroup>
        <Stat>
          <StatLabel>Karten</StatLabel>
          <StatValue>3.480</StatValue>
          <Muted>am Samstag</Muted>
        </Stat>
        <Stat>
          <StatLabel>Presse</StatLabel>
          <StatValue>17</StatValue>
        </Stat>
      </StatGroup>
    </Card>
  ),
  play: async ({ canvas }) => {
    const [first] = canvas.getAllByRole("listitem");
    const top = first!.getBoundingClientRect().top;
    // The hairline, 16px, a label of 19.575px, 4px, a figure of 28.8px, 4px and the note.
    await expect(boxOf(first!, "label").top - top).toBeCloseTo(17, 1);
    await expect(boxOf(first!, "value").top - boxOf(first!, "label").bottom).toBeCloseTo(4, 1);
    const note = canvas.getByText("am Samstag").getBoundingClientRect();
    await expect(note.top - boxOf(first!, "value").bottom).toBeCloseTo(4, 1);
    await expect(first!.getBoundingClientRect().bottom - note.bottom).toBeCloseTo(16, 1);
  },
};

/** As a test: the figures stand on the line of the title, the hairlines run to the card's edges. */
export const OnTheTitlesLine: Story = {
  ...UnderATitle,
  play: async ({ canvas, step }) => {
    for (const name of ["header", "bar", "padded"]) {
      await step(name, async () => {
        const card = canvas.getByTestId(name);
        const title = document.createRange();
        title.selectNodeContents(card.querySelector("h2, h3")!);
        const group = card.querySelector('[data-slot="stat-group"]')!;
        const [first] = rowsOf(group)[0]!;
        const start = title.getBoundingClientRect().left;
        await expect(boxOf(first!, "label").left).toBeCloseTo(start, 0);
        const [edge, own] = [card.getBoundingClientRect(), group.getBoundingClientRect()];
        await expect(own.left).toBeCloseTo(edge.left, 1);
        await expect(own.right).toBeCloseTo(edge.right, 1);
      });
    }
  },
};

/** As a test: the same on a phone, where the hairlines of a row on the ground stand closer. */
export const OnTheTitlesLineOnAPhone: Story = {
  ...OnTheTitlesLine,
  globals: { viewport: { value: "mobile2", isRotated: false } },
  play: async (context) => {
    await expect(window.innerWidth).toBeLessThan(640);
    await OnTheTitlesLine.play!(context);
  },
};

/** As a test: over a last row that is not full the hairline runs on, to the group's edge or past. */
export const TheLastHairlineRunsOn: Story = {
  render: () => (
    <Card className="w-150">
      <Figures count={5} data-testid="group" />
    </Card>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByTestId("group");
    await expect(rowsOf(group).map((row) => row.length)).toEqual([3, 2]);
    const last = group.querySelector('[data-slot="stat"]:last-child')!;
    const box = last.getBoundingClientRect();
    const line = getComputedStyle(last, "::after");
    const left = box.left + last.clientLeft + parseFloat(line.left);
    // It goes on where the figure's own ends, at its height and in its colour.
    await expect(line.content).toBe('""');
    await expect(left).toBeCloseTo(box.right, 1);
    await expect(box.top + last.clientTop + parseFloat(line.top)).toBeCloseTo(box.top, 1);
    await expect(line.borderTopWidth).toBe("1px");
    await expect(line.borderTopColor).toBe(getComputedStyle(last).borderTopColor);
    await expect(left + parseFloat(line.width)).toBeGreaterThanOrEqual(
      group.getBoundingClientRect().right,
    );
    // What runs past the edge is cut off there and gives nothing to scroll.
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

/** As a test: with `max={2}` the last of three takes the row, on any width and in every variant. */
export const TwoAtMost: Story = {
  render: () => (
    <div data-testid="board" className="flex w-200 flex-col gap-4">
      {(["ruled", "cards", "compact"] as const).map((variant) => (
        <Figures key={variant} variant={variant} max={2} of={evening} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const group of canvas.getByTestId("board").children) {
      await expect(rowsOf(group).map((row) => row.length)).toEqual([2, 1]);
      const last = group.querySelector('[data-slot="stat"]:last-child')!.getBoundingClientRect();
      const edge = group.getBoundingClientRect();
      // A ruled figure starts under the edge, where its own hairline is cut off.
      await expect(Math.abs(last.left - edge.left)).toBeLessThan(1.5);
      await expect(last.right).toBeCloseTo(edge.right, 0);
    }
  },
};

/**
 * As a test: a class that says how a figure's parts stand in its height (`justify-*`) leaves its
 * width alone. The parts stand where they stood, and a `Meter` is as wide as the figure.
 */
export const JustifiedKeepsItsWidth: Story = {
  render: () => (
    <div data-testid="board" className="flex w-200 flex-col gap-4">
      {(["ruled", "cards"] as const).map((variant) => (
        <StatGroup key={variant} variant={variant}>
          {["", "justify-between", "justify-center", "justify-end"].map((className) => (
            <Stat key={className} className={className}>
              <StatLabel>Zelte</StatLabel>
              <StatValue>38</StatValue>
              <Meter value={38} max={50} aria-label="Belegte Zeltplätze" />
            </Stat>
          ))}
        </StatGroup>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const group of canvas.getByTestId("board").children) {
      const [plain, ...rest] = [...group.querySelectorAll('[data-slot="stat"]')].map((figure) => {
        const start = figure.getBoundingClientRect().left;
        const meter = figure.querySelector('[data-slot="meter"]')!.getBoundingClientRect();
        return [boxOf(figure, "label").left - start, meter.left - start, meter.width].map(
          Math.round,
        );
      });
      await expect(plain![2]).toBeGreaterThan(140);
      for (const each of rest) await expect(each).toEqual(plain);
    }
  },
};

/**
 * As a test: a group whose columns a page sets by a class of its own keeps to them on a phone too,
 * the last figure in its column.
 */
export const ColumnsOfThePage: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  render: () => (
    <div data-testid="board" className="flex flex-col gap-4">
      <Figures of={evening} className="[&>div]:grid-cols-3" />
      <Figures of={evening} variant="cards" className="[&>.grid]:grid-cols-3" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(window.innerWidth).toBeLessThan(640);
    for (const group of canvas.getByTestId("board").children) {
      await expect(rowsOf(group).map((row) => row.length)).toEqual([3]);
    }
  },
};

/**
 * As a test: so does a compact group in a pane where two of its tiles have room, and beside a figure
 * that takes two columns the last one keeps to its own.
 */
export const ColumnsOfThePageInAPane: Story = {
  render: () => (
    <div data-testid="board" className="flex flex-col gap-4">
      {[{ max: 3 }, { minTileWidth: 168 }].map((says) => (
        <div key={Object.keys(says)[0]} style={{ width: says.max ? 320 : 480 }}>
          <Figures variant="compact" {...says} of={evening} className="[&>div]:grid-cols-3" />
          <StatGroup variant="compact" {...says}>
            {evening.map(({ label, value }, at) => (
              <Stat key={label} className={at === 0 ? "col-span-2" : undefined}>
                <StatLabel>{label}</StatLabel>
                <StatValue>{value}</StatValue>
              </Stat>
            ))}
          </StatGroup>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const pane of canvas.getByTestId("board").children) {
      const [columns, spanned] = [...pane.children].map(rowsOf);
      await expect(columns!.map((row) => row.length)).toEqual([3]);
      await expect(spanned!.map((row) => row.length)).toEqual([1, 2]);
      const { right } = pane.getBoundingClientRect();
      for (const row of [...columns!, ...spanned!]) {
        await expect(row.at(-1)!.getBoundingClientRect().right).toBeCloseTo(right, 0);
      }
    }
  },
};

/**
 * As a test, for axe: figures that are links make no list, and a page that names its entries
 * itself gets no second one inside them.
 */
export const EntriesOfThePage: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <StatGroup data-testid="links">
        {evening.map(({ label, value }) => (
          <a key={label} href={`#${label}`}>
            <Stat>
              <StatLabel>{label}</StatLabel>
              <StatValue>{value}</StatValue>
            </Stat>
          </a>
        ))}
      </StatGroup>
      <StatGroup role="list" aria-label="Samstagabend">
        {evening.map(({ label, value }) => (
          <div key={label} role="listitem">
            <Stat>
              <StatLabel>{label}</StatLabel>
              <StatValue>{value}</StatValue>
            </Stat>
          </div>
        ))}
      </StatGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(within(canvas.getByTestId("links")).queryAllByRole("listitem")).toEqual([]);
    await expect(canvas.getAllByRole("list")).toHaveLength(1);
    await expect(canvas.getAllByRole("listitem")).toHaveLength(evening.length);
  },
};

/** As a test: three abreast where each has 7.5rem, else two, and the last takes the row. */
export const CompactByWidth: Story = {
  render: () => (
    <div data-testid="board">
      <Figures variant="compact" max={3} of={evening} />
      <Figures variant="compact" of={evening} />
    </div>
  ),
  play: async ({ canvas }) => {
    const board = canvas.getByTestId("board");
    const [following, own] = [...board.children] as [Element, Element];
    const rows = (group: Element) => rowsOf(group).map((row) => row.length);
    for (const [width, wanted] of [
      [440, [3]],
      [376, [3]],
      [375, [2, 1]],
      [200, [2, 1]],
    ] as const) {
      board.style.width = `${width}px`;
      await expect(rows(following)).toEqual(wanted);
      await expect(rows(own)).toEqual([2, 1]);
      const last = following.querySelector('[data-slot="stat"]:last-child')!;
      const share = wanted.length === 1 ? (width - 16) / 3 : width;
      await expect(last.getBoundingClientRect().width).toBeCloseTo(share, 0);
    }
  },
};

/** As a test: each figure is one entry of a list, read with its label. */
export const ReadAsAList: Story = {
  render: () => <Figures of={evening} aria-label="Samstagabend" />,
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Samstagabend" });
    const entries = within(list).getAllByRole("listitem");
    await expect(entries.map((entry) => entry.textContent)).toEqual([
      "Besucher318",
      "Auslastung82\u00a0%",
      "Durchschnittliche Dauer1:48\u00a0h",
    ]);
  },
};

/**
 * As a test: on a phone two stand abreast, one alone and the last of an odd number take the row,
 * and in a box that sizes to its content the group asks for the width of two figures.
 */
export const TwoAbreastOnAPhone: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {[1, 2, 5].map((count) => (
        <Figures key={count} count={count} className="w-full" data-testid={`of-${count}`} />
      ))}
      <Figures count={2} data-testid="boxed" />
      <Figures count={2} max={1} className="w-full" data-testid="single" />
    </div>
  ),
  play: async ({ canvas }) => {
    const rows = (name: string) => rowsOf(canvas.getByTestId(name)).map((row) => row.length);
    const width = (name: string) => canvas.getByTestId(name).getBoundingClientRect().width;
    await expect(window.innerWidth).toBeLessThan(640);
    await expect(rows("of-1")).toEqual([1]);
    await expect(rows("of-2")).toEqual([2]);
    await expect(rows("of-5")).toEqual([2, 2, 1]);
    await expect(rows("single")).toEqual([1, 1]);
    for (const name of ["of-1", "of-5"]) {
      const last = canvas.getByTestId(name).querySelector('[data-slot="stat"]:last-child')!;
      // It starts under the group's edge, where its own hairline is cut off.
      await expect(last.getBoundingClientRect().width).toBeCloseTo(width(name) + 1, 0);
    }
    // Both figures and their padding, on one line each.
    await expect(rows("boxed")).toEqual([2]);
    await expect(width("boxed")).toBeGreaterThan(300);
    await expect(cutIn(canvas.getByTestId("boxed"))).toEqual([]);
  },
};

/** Whether each figure of a group is on one line: its words' boxes begin at one height. */
const unbroken = (group: Element) =>
  [...group.querySelectorAll('[data-slot="stat-value"]')].every((value) => {
    const words = document.createRange();
    words.selectNodeContents(value);
    return spread([...words.getClientRects()].map((line) => line.top)) < 4;
  });

/**
 * As a test: the amount breaks at the width where three tiles of 7.5rem fit, and holds with a least
 * width, in every variant, with `max` and without. No tile is ever narrower than that.
 */
export const LeastWidthHolds: Story = {
  render: () => (
    <div data-testid="board">
      <Figures variant="compact" max={3} of={choices} data-testid="before" />
      {(["compact", "ruled", "cards"] as const).map((variant) =>
        [3, undefined].map((max) => (
          <Figures
            key={`${variant}-${max}`}
            data-testid="after"
            variant={variant}
            max={max}
            minTileWidth={variant === "compact" ? 168 : 208}
            of={choices}
          />
        )),
      )}
    </div>
  ),
  play: async ({ canvas }) => {
    const board = canvas.getByTestId("board");
    const before = canvas.getByTestId("before");
    board.style.width = "410px";
    await expect(rowsOf(before).map((row) => row.length)).toEqual([3]);
    await expect(unbroken(before)).toBe(false);
    for (const width of [900, 648, 624, 520, 519, 416, 410, 344, 343, 208]) {
      board.style.width = `${width}px`;
      for (const group of canvas.getAllByTestId("after")) {
        const compact = group.getAttribute("data-variant") === "compact";
        const least = compact ? 168 : 208;
        const gap = { compact: 8, cards: 12 }[group.getAttribute("data-variant")!] ?? 0;
        const room = Math.min(3, Math.max(1, Math.floor((width + gap) / (least + gap))));
        const found = rowsOf(group).map((row) => row.length);
        await expect(found).toEqual(room === 3 ? [3] : room === 2 ? [2, 1] : [1, 1, 1]);
        await expect(unbroken(group)).toBe(true);
        await expect(cutIn(group)).toEqual([]);
        if (!compact) continue;
        const { right } = group.getBoundingClientRect();
        for (const row of rowsOf(group)) {
          await expect(row.at(-1)!.getBoundingClientRect().right).toBeCloseTo(right, 0);
        }
      }
    }
  },
};

/**
 * As a test: the rows are divided evenly by the group's own least width too, one figure to twelve,
 * and the last of an odd number takes the row only where two stand abreast.
 */
export const LeastWidthDivides: Story = {
  render: () => (
    <div data-testid="board">
      {(["compact", "cards"] as const).flatMap((variant) =>
        [1, 2, 3, 4, undefined].map((max) => (
          <div key={`${variant}-${max}`} data-most={max ?? 99}>
            <OneToTwelve variant={variant} max={max} minTileWidth={100} />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvas }) => {
    const board = canvas.getByTestId("board");
    const wrong: string[] = [];
    for (const columns of [1, 2, 3, 4, 5, 6]) {
      for (const over of [-1, 0, 40]) {
        for (const part of board.children) {
          const most = Number(part.getAttribute("data-most"));
          for (const [at, group] of [...part.children].entries()) {
            const variant = group.getAttribute("data-variant");
            const gap = variant === "compact" ? 8 : 12;
            const width = columns * (100 + gap) - gap + over;
            board.style.width = `${width}px`;
            const rows = rowsOf(group);
            const wanted = inARow(at + 1, Math.floor((width + gap) / (100 + gap)), most);
            const says = `${variant}, ${at + 1} on ${width}px, at most ${most}`;
            if (rows[0]!.length !== wanted) wrong.push(`${says}: ${rows[0]!.length} in a row`);
            const { right } = group.getBoundingClientRect();
            const last = rows.at(-1)!.at(-1)!.getBoundingClientRect().right;
            if (last > right + 0.6) wrong.push(`${says}: runs past the group`);
            if (variant === "compact" && wanted === 2 && last < right - 0.6) {
              wrong.push(`${says}: a hole beside the last`);
            }
          }
        }
      }
    }
    await expect(wrong).toEqual([]);
  },
};

/**
 * As a test: at the very width where one tile more has room, and a hair beside it, nothing runs past
 * the group and no hole stays beside two, also where the grid has to round the tile or the page is
 * drawn larger or smaller.
 */
export const LeastWidthToTheHair: Story = {
  render: () => (
    <div data-testid="board">
      {[100, 120, 150.3, 168].flatMap((least) =>
        [3, 5].map((count) => (
          <div key={`${least}-${count}`} data-least={least}>
            <OneOf count={count} variant="compact" minTileWidth={least} />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvas }) => {
    const board = canvas.getByTestId("board");
    // WebKit counts a CSS `zoom` twice in `100cqi`: a last figure then keeps to its column.
    const probe = document.createElement("div");
    probe.style.cssText = "zoom:1.5;width:100px;container-type:inline-size";
    probe.innerHTML = '<i style="display:block;width:100cqi"></i>';
    board.append(probe);
    const zoomed = probe.firstElementChild!.getBoundingClientRect().width < 151;
    probe.remove();
    const wrong: string[] = [];
    for (const zoom of [1, 0.67, 0.8, 0.9, 1.1, 1.25]) {
      board.style.zoom = `${zoom}`;
      for (const box of board.querySelectorAll<HTMLElement>("[data-least]")) {
        const least = Number(box.dataset.least);
        for (const columns of [2, 3]) {
          for (const over of [-0.4, -0.05, 0, 0.05, 0.4]) {
            box.style.width = `${columns * (least + 8) - 8 + over}px`;
            const group = box.firstElementChild!;
            const rows = rowsOf(group);
            const { right } = group.getBoundingClientRect();
            const off = rows.at(-1)!.at(-1)!.getBoundingClientRect().right - right;
            const says = `${least} in ${box.style.width} at ${zoom}, ${rows[0]!.length} in a row`;
            if (off > 0.6) wrong.push(`${says}: ${off}px past the group`);
            if (rows[0]!.length === 2 && off < -0.6 && (zoom === 1 || zoomed)) {
              wrong.push(`${says}: a hole beside the last`);
            }
          }
        }
      }
    }
    await expect(wrong).toEqual([]);
  },
};

/** As a test: on a phone still two abreast, and one under the other where two have no room. */
export const LeastWidthOnAPhone: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  render: () => (
    <div data-testid="board">
      {(["ruled", "cards"] as const).map((variant) => (
        <Figures key={variant} variant={variant} minTileWidth={150} of={choices} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const board = canvas.getByTestId("board");
    await expect(window.innerWidth).toBeLessThan(640);
    for (const [width, wanted] of [
      [600, [2, 1]],
      [360, [2, 1]],
      [290, [1, 1, 1]],
    ] as const) {
      board.style.width = `${width}px`;
      for (const group of board.children) {
        await expect(rowsOf(group).map((row) => row.length)).toEqual(wanted);
      }
    }
  },
};

/** As a test: with letters twice the size a tile is twice as wide at the least, and nothing breaks. */
export const LeastWidthAtTwiceTheSize: Story = {
  ...LeastWidthLargeText,
  play: async ({ canvas }) => {
    const group = canvas.getByTestId("group");
    for (const [width, wanted] of [
      [1040, [3]],
      [700, [2, 1]],
      [400, [1, 1, 1]],
    ] as const) {
      group.style.width = `${width}px`;
      await expect(rowsOf(group).map((row) => row.length)).toEqual(wanted);
      await expect(unbroken(group)).toBe(true);
    }
  },
};
