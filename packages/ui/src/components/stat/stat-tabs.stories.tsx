import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Card, CardContent } from "@/components/card/card";
import { IconTile, IconTileImage } from "@/components/icon-tile/icon-tile";
import { STORY_PROVIDERS, StoryLogo } from "@/components/icon-tile/story-marks";
import { Tabs, TabsPanel } from "@/components/tabs/tabs";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";

import { StatChange, type StatChangeProps } from "./stat";
import { StatTab, StatTabsList } from "./stat-tabs";

const meta = {
  title: "Components/StatTabs",
  component: StatTabsList,
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 860, height: 440 },
      target: '[data-slot="stat-tab"]:not([data-active])',
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type Day = {
  tag: string;
  klicks: number;
  impressionen: number;
  klickrate: number;
  position: number;
};

/** Four weeks of a website in the search results, made from fixed waves so every capture agrees. */
const DAYS: Day[] = Array.from({ length: 28 }, (_, index) => {
  const weekend = index % 7 === 5 || index % 7 === 6 ? 0.72 : 1;
  const impressionen = Math.round((1180 + index * 14 + Math.sin(index / 2.1) * 130) * weekend);
  const klickrate = 0.036 + index * 0.0004 + Math.sin(index / 3.3) * 0.004;
  return {
    tag: `2026-11-${String(index + 1).padStart(2, "0")}`,
    impressionen,
    klicks: Math.round(impressionen * klickrate),
    klickrate,
    position: 14.2 - index * 0.11 + Math.cos(index / 2.7) * 0.6,
  };
});

type Measure = {
  id: "klicks" | "impressionen" | "klickrate" | "position";
  label: string;
  value: string;
  change: string;
  trend: StatChangeProps["trend"];
  tone: StatChangeProps["tone"];
  format: Intl.NumberFormatOptions;
  /** A place in a ranking: 1 stands on top of the chart. */
  reversed?: boolean;
};

const MEASURES: Measure[] = [
  {
    id: "klicks",
    label: "Klicks",
    value: "1.284",
    change: "+12 %",
    trend: "up",
    tone: "positive",
    format: { maximumFractionDigits: 0 },
  },
  {
    id: "impressionen",
    label: "Impressionen",
    value: "31.906",
    change: "+4 %",
    trend: "up",
    tone: "positive",
    format: { maximumFractionDigits: 0 },
  },
  {
    id: "klickrate",
    label: "Klickrate",
    value: "4,0 %",
    change: "+0,3 Punkte",
    trend: "up",
    tone: "positive",
    format: { style: "percent", maximumFractionDigits: 1 },
  },
  {
    id: "position",
    label: "Position",
    value: "11,4",
    // A lower place is the better one: it went down, and that is good news.
    change: "−1,8",
    trend: "down",
    tone: "positive",
    format: { maximumFractionDigits: 1 },
    reversed: true,
  },
];

/** The four figures as the tabs of whatever stands under them. */
function Figures({
  disabled,
  layout,
}: {
  disabled?: Measure["id"];
  /** How the figures lay themselves out; with `container`, the card's content is the container. */
  layout?: "window" | "container";
}) {
  return (
    <StatTabsList aria-label="Kennzahl" layout={layout}>
      {MEASURES.map((each) => (
        <StatTab
          key={each.id}
          value={each.id}
          label={each.label}
          disabled={each.id === disabled}
          change={
            <StatChange render={<span />} trend={each.trend} tone={each.tone}>
              {each.change}
            </StatChange>
          }
        >
          {each.value}
        </StatTab>
      ))}
    </StatTabsList>
  );
}

function Search({
  initial = "klicks",
  disabled,
  layout,
  chart = true,
  className = "mx-auto max-w-3xl",
}: {
  initial?: Measure["id"];
  disabled?: Measure["id"];
  /** How the figures lay themselves out; with `container`, the card's content is the container. */
  layout?: "window" | "container";
  /** The chart under the figures; a board of many cards leaves it out. */
  chart?: boolean;
  className?: string;
}) {
  const [shown, setShown] = useState<Measure["id"]>(initial);
  const measure = MEASURES.find(({ id }) => id === shown) ?? MEASURES[0]!;
  return (
    <Card className={className}>
      <CardContent className={layout === "container" ? "@container" : undefined}>
        <Tabs value={shown} onValueChange={(next) => setShown(next as Measure["id"])}>
          <Figures disabled={disabled} layout={layout} />
          {/* One panel that belongs to whichever tab is chosen: the chart stays and changes its
              measure, instead of one chart per tab. */}
          {chart && (
            <TabsPanel value={shown}>
              <TimeSeriesChart
                data={DAYS}
                x="tag"
                series={[{ key: measure.id, label: measure.label }]}
                label={`${measure.label} in den letzten vier Wochen`}
                variant="area"
                tone="accent"
                format={measure.format}
                reversed={measure.reversed}
                height={220}
                drawIn={false}
              />
            </TabsPanel>
          )}
        </Tabs>
      </CardContent>
    </Card>
  );
}

/**
 * A card as wide as what it holds, the figures in a row beside its title (the hub's trend card):
 * the list takes its figures' width there.
 */
function Trend() {
  const [shown, setShown] = useState<Measure["id"]>("klicks");
  return (
    <Card className="w-fit">
      <CardContent className="flex items-center gap-8">
        <div className="flex flex-col gap-1">
          <p className="font-medium text-fg">Suchleistung</p>
          <p className="text-sm text-fg-muted">Die letzten vier Wochen</p>
        </div>
        <Tabs value={shown} onValueChange={(next) => setShown(next as Measure["id"])}>
          <Figures />
        </Tabs>
      </CardContent>
    </Card>
  );
}

/**
 * The four figures of a website in the search results, as the tabs of one chart: the chosen one
 * stands on the highlight with its mark closed, and the chart draws it. Press another and the
 * highlight glides to it.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [{ name: "glide", click: '[data-slot="stat-tab"]:nth-of-type(3)', frames: 8 }],
    },
  },
  render: () => <Search />,
};

/** Another figure chosen: the highlight is as wide as a column, wherever it stands. */
export const Chosen: Story = { render: () => <Search initial="klickrate" /> };

/** A figure that cannot be drawn right now keeps its place and takes no press. */
export const Disabled: Story = { render: () => <Search disabled="position" /> };

/**
 * On a phone the figures stand two abreast, and the highlight travels down as well as across.
 */
export const Phone: Story = {
  parameters: {
    visual: {
      viewport: { width: 390, height: 600 },
      motion: [{ name: "down", click: '[data-slot="stat-tab"]:nth-of-type(4)', frames: 8 }],
    },
  },
  render: () => <Search />,
};

/**
 * In a card narrower than the window, as beside a pane: with `layout="container"` the figures go
 * by the card's own width and stand two abreast in a wide window, so no label is cut short.
 */
export const InNarrowCard: Story = {
  parameters: {
    visual: {
      viewport: { width: 1100, height: 600 },
      motion: [{ name: "down", click: '[data-slot="stat-tab"]:nth-of-type(4)', frames: 8 }],
    },
  },
  render: () => <Search layout="container" className="mx-auto max-w-md" />,
};

/** The card widths of the `Squeezed` board, in rem. */
const CARD_WIDTHS = [20, 24, 28, 32, 40];

/**
 * Cards narrower than the window, without `layout="container"`, in a wide window: the figures go
 * by the window, which has room for one row. Where a card has no room for each figure and its
 * change on one line, they stand two abreast instead, as on a phone; a label may still be cut,
 * but no figure runs past its tab.
 */
export const Squeezed: Story = {
  parameters: { visual: { viewport: { width: 1100, height: 2400 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {CARD_WIDTHS.map((width) => (
        <div key={width} data-card={width} className="flex flex-col gap-2">
          <p className="text-sm text-fg-muted">Karte, {width} rem breit</p>
          {/* Never wider than the window: on a phone the board does not scroll sideways. */}
          <div className="max-w-full" style={{ width: `${width}rem` }}>
            <Search chart={false} className="w-full" />
          </div>
        </div>
      ))}
    </div>
  ),
};

/** The first element `selector` finds in `root`; a test fails where there is none. */
function find(root: ParentNode, selector: string) {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`nothing matches ${selector}`);
  return element;
}

/** The four figures' rows: how many distinct tops their tabs have. */
function rowsOf(list: HTMLElement) {
  const tabs = list.querySelectorAll<HTMLElement>('[data-slot="stat-tab"]');
  return new Set([...tabs].map((tab) => Math.round(tab.getBoundingClientRect().top))).size;
}

/** The figures and changes of `list` that reach past their tab's padding, by their label. */
function spilled(list: HTMLElement) {
  const out: string[] = [];
  for (const tab of list.querySelectorAll<HTMLElement>('[data-slot="stat-tab"]')) {
    const box = tab.getBoundingClientRect();
    const style = getComputedStyle(tab);
    const left = box.left + parseFloat(style.paddingLeft) - 0.5;
    const right = box.right - parseFloat(style.paddingRight) + 0.5;
    for (const part of tab.querySelectorAll<HTMLElement>(
      '[data-slot="stat-tab-value"], [data-slot="stat-tab-change"] > *',
    )) {
      // The drawn text, not the part's box: a figure overflows its box where it is cut.
      const range = document.createRange();
      range.selectNodeContents(part);
      const drawn = range.getBoundingClientRect();
      if (drawn.left < left || drawn.right > right) {
        out.push(tab.querySelector('[data-slot="stat-tab-label"]')?.textContent ?? "");
      }
    }
  }
  return out;
}

/** How far, in px, the highlight's box stands from the chosen tab's at most. */
function offBy(list: HTMLElement) {
  const chosen = find(list, '[data-slot="stat-tab"][data-active]').getBoundingClientRect();
  const highlight = find(list, '[data-slot="stat-tabs-indicator"]').getBoundingClientRect();
  return Math.max(
    ...(["left", "top", "width", "height"] as const).map((side) =>
      Math.abs(chosen[side] - highlight[side]),
    ),
  );
}

/**
 * Gives the card `width` and watches its list frame by frame, for ten frames at most, until it
 * stands in `rows` rows. Says the rows it stands in then, and how far the highlight is from the
 * chosen tab in that frame.
 */
function afterResize(card: HTMLElement, width: string, rows: number) {
  const list = find(card, '[data-slot="stat-tabs-list"]');
  card.style.width = width;
  return new Promise<{ rows: number; off: number }>((done) => {
    let frames = 10;
    const frame = () => {
      const now = rowsOf(list);
      frames -= 1;
      if (now === rows || frames === 0) done({ rows: now, off: offBy(list) });
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

/**
 * As a test: by the window, in a wide one, the figures stand two abreast in cards of 20, 24 and
 * 28rem, with no figure past its tab, and in one row in a card of 44rem. In a card as wide as
 * what it holds they keep one row at their figures' width, no label cut. A card narrowed and
 * widened again takes the other layout, the highlight on the chosen figure from the first frame.
 */
export const ByTheFigures: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {[20, 24, 28, 44].map((width) => (
        <div key={width} data-card={width} style={{ width: `${width}rem` }}>
          <Search chart={false} initial="klickrate" className="w-full" />
        </div>
      ))}
      <div data-card="trend">
        <Trend />
      </div>
      <div data-card="resized" style={{ width: "44rem" }}>
        <Search chart={false} initial="klickrate" className="w-full" />
      </div>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const card = (name: string | number) => find(canvasElement, `[data-card="${name}"]`);
    const list = (name: string | number) => find(card(name), '[data-slot="stat-tabs-list"]');

    await step("cards of 20, 24 and 28rem: two abreast, every figure in its tab", async () => {
      for (const width of [20, 24, 28]) {
        await expect(rowsOf(list(width))).toBe(2);
        await expect(spilled(list(width))).toEqual([]);
        await expect(list(width)).toHaveAttribute("data-squeezed");
      }
    });

    await step("a card of 44rem: one row", async () => {
      await expect(rowsOf(list(44))).toBe(1);
      await expect(spilled(list(44))).toEqual([]);
      await expect(list(44)).not.toHaveAttribute("data-squeezed");
    });

    await step("beside a title in a card as wide as what it holds: one row, whole", async () => {
      const figures = list("trend");
      await expect(rowsOf(figures)).toBe(1);
      await expect(spilled(figures)).toEqual([]);
      for (const label of figures.querySelectorAll<HTMLElement>('[data-slot="stat-tab-label"]')) {
        await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
      }
    });

    // The highlight goes with the chosen figure in the frame the list goes two abreast or back:
    // it does not glide after it from where the figure stood, outside a card just narrowed.
    // A width that is no whole number of pixels, so the tabs are not either: once Base UI has
    // placed the highlight again, it stands on the chosen tab to a 64th of a pixel (as layout
    // rounds), with nothing left of a place rounded to whole pixels in between.
    await step("narrowed, two abreast, the highlight on the chosen figure at once", async () => {
      const narrowed = await afterResize(card("resized"), "24.03rem", 2);
      await expect(narrowed.rows).toBe(2);
      await expect(narrowed.off).toBeLessThanOrEqual(1);
      await expect(spilled(list("resized"))).toEqual([]);
      await waitFor(() => expect(offBy(list("resized"))).toBeLessThan(0.03));
    });

    await step("widened again, one row, the highlight on the chosen figure at once", async () => {
      const widened = await afterResize(card("resized"), "44.03rem", 1);
      await expect(widened.rows).toBe(1);
      await expect(widened.off).toBeLessThanOrEqual(1);
      await waitFor(() => expect(offBy(list("resized"))).toBeLessThan(0.03));
    });
  },
};

/**
 * As a test: with `layout="container"` the figures go by the card, whatever the window: two
 * abreast in a card of 24rem, one row in a card of 44rem.
 */
export const ByTheCard: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div data-card="narrow" className="w-[24rem]">
        <Search layout="container" className="w-full" />
      </div>
      <div data-card="wide" className="w-[44rem]">
        <Search layout="container" className="w-full" />
      </div>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const list = (card: string) =>
      canvasElement.querySelector<HTMLElement>(
        `[data-card="${card}"] [data-slot="stat-tabs-list"]`,
      )!;

    await step("in the narrow card, two rows of two", async () => {
      await expect(rowsOf(list("narrow"))).toBe(2);
    });

    await step("in the wide card, one row", async () => {
      await expect(rowsOf(list("wide"))).toBe(1);
    });
  },
};

/**
 * The keyboard path, as a test: the row is one stop, the arrow keys move between the figures,
 * Enter or Space chooses, the chosen one says so, and the panel under them belongs to it.
 */
export const Keyboard: Story = {
  render: () => <Search />,
  play: async ({ canvas, userEvent, step }) => {
    const tab = (name: RegExp) => canvas.getByRole("tab", { name });

    await step("the row has a name, and one figure is chosen", async () => {
      await expect(canvas.getByRole("tablist", { name: "Kennzahl" })).toBeVisible();
      await expect(tab(/^Klicks/)).toHaveAttribute("aria-selected", "true");
      await expect(tab(/^Impressionen/)).toHaveAttribute("aria-selected", "false");
    });

    await step("a figure says its label, its value and how it moved", async () => {
      await expect(tab(/^Position/)).toHaveAccessibleName(/Position\s*11,4\s*Gesunken: −1,8/);
    });

    await step("Tab reaches the chosen figure; the arrows move on, Enter chooses", async () => {
      await userEvent.tab();
      await expect(tab(/^Klicks/)).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(tab(/^Impressionen/)).toHaveFocus();
      // As in a `TabsList`, moving does not choose: the chart stays until a figure is taken.
      await expect(tab(/^Klicks/)).toHaveAttribute("aria-selected", "true");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(tab(/^Impressionen/)).toHaveAttribute("aria-selected", "true"));
      await userEvent.keyboard("{End}");
      await expect(tab(/^Position/)).toHaveFocus();
      await userEvent.keyboard(" ");
      await waitFor(() => expect(tab(/^Position/)).toHaveAttribute("aria-selected", "true"));
    });

    await step("the panel belongs to the chosen figure and shows its chart", async () => {
      const panel = canvas.getByRole("tabpanel");
      await expect(panel).toHaveAccessibleName(/Position/);
      await expect(
        canvas.getByRole("figure", { name: "Position in den letzten vier Wochen" }),
      ).toBeVisible();
    });
  },
};

/**
 * Figures by where they come from (`labelMark`), and as a test: the tile is not cut and moves
 * nothing, so its figure stands in one line with the figure of a tab without one.
 */
export const WithTiles: Story = {
  parameters: { visual: { viewport: { width: 760, height: 200 } } },
  render: () => (
    <Card className="mx-auto max-w-2xl">
      <CardContent>
        <Tabs defaultValue="alle">
          <StatTabsList aria-label="Anbieter">
            <StatTab value="alle" label="Alle Anbieter">
              1.284
            </StatTab>
            {STORY_PROVIDERS.slice(0, 3).map(({ id, name }, index) => (
              <StatTab
                key={id}
                value={id}
                label={name}
                labelMark={
                  <IconTile size="xs" variant="raised">
                    <IconTileImage>
                      <StoryLogo provider={id} />
                    </IconTileImage>
                  </IconTile>
                }
              >
                {["612", "318", "96"][index]}
              </StatTab>
            ))}
          </StatTabsList>
        </Tabs>
      </CardContent>
    </Card>
  ),
  play: async ({ canvas }) => {
    const [plain, ...tiled] = canvas.getAllByRole("tab");
    // From the tab's own top: on a phone the tabs stand in two rows.
    const at = (tab: Element | undefined, slot: string) => {
      const part = tab?.querySelector(`[data-slot="${slot}"]`);
      if (!tab || !part) throw new Error(`no ${slot}`);
      const { top, height } = part.getBoundingClientRect();
      return { top: top - tab.getBoundingClientRect().top, height };
    };
    await expect(tiled).toHaveLength(3);
    for (const tab of tiled) {
      await expect(at(tab, "stat-tab-value").top).toBeCloseTo(at(plain, "stat-tab-value").top, 0);
      await expect(at(tab, "icon-tile").height).toBe(22);
      const label = tab.querySelector('[data-slot="stat-tab-label"]');
      await expect(label && getComputedStyle(label).overflow).toBe("visible");
    }
  },
};
