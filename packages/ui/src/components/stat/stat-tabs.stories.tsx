import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Badge, type BadgeProps } from "@/components/badge/badge";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { IconTile, IconTileImage } from "@/components/icon-tile/icon-tile";
import { STORY_PROVIDERS, StoryLogo } from "@/components/icon-tile/story-marks";
import { Tabs, TabsPanel } from "@/components/tabs/tabs";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";

import { StatChange, type StatChangeProps } from "./stat";
import { StatTab, StatTabsList, type StatTabsListProps } from "./stat-tabs";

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

/** A figure of the boards below, known by a short name, with the word or the change it is judged by. */
type Vital = {
  id: string;
  label: string;
  description: string;
  value: string;
  badge: string;
  badgeTone: BadgeProps["tone"];
  change: string;
  trend: StatChangeProps["trend"];
  tone: StatChangeProps["tone"];
};

/** How fast the pages of a made-up shop load. */
const VITALS: Vital[] = [
  {
    id: "lcp",
    label: "LCP",
    description: "Größtes Element sichtbar",
    value: "2,1 s",
    badge: "Gut",
    badgeTone: "success",
    change: "−0,3 s",
    trend: "down",
    tone: "positive",
  },
  {
    id: "inp",
    label: "INP",
    description: "Antwort auf eine Eingabe",
    value: "240 ms",
    badge: "Mittel",
    badgeTone: "warning",
    change: "+18 ms",
    trend: "up",
    tone: "negative",
  },
  {
    id: "cls",
    label: "CLS",
    description: "Verschiebung beim Laden",
    value: "0,04",
    badge: "Gut",
    badgeTone: "success",
    change: "0,00",
    trend: "flat",
    tone: "neutral",
  },
  {
    id: "fcp",
    label: "FCP",
    description: "Erster Inhalt sichtbar",
    value: "1,2 s",
    badge: "Gut",
    badgeTone: "success",
    change: "−0,1 s",
    trend: "down",
    tone: "positive",
  },
  {
    id: "ttfb",
    label: "TTFB",
    description: "Erste Antwort des Servers",
    value: "1,9 s",
    badge: "Langsam",
    badgeTone: "danger",
    change: "+0,4 s",
    trend: "up",
    tone: "negative",
  },
];

type VitalCardsProps = Pick<StatTabsListProps, "layout" | "className"> & {
  /** Two lists of a board need names of their own. */
  name?: string;
  figures?: readonly Vital[];
  /** The second line under each label. */
  described?: boolean;
  /** What stands under each figure. */
  under?: "badge" | "change";
  disabled?: string;
  /** Each card a link to an address that says which figure is shown; called with it on a press. */
  onFollow?: (address: string) => void;
};

/** A link as an app's router has one: a plain press changes the address without a new page. */
function RouterLink({
  onFollow,
  onClick,
  ...props
}: ComponentProps<"a"> & { href: string; onFollow: (address: string) => void }) {
  return (
    <a
      {...props}
      onClick={(event) => {
        onClick?.(event);
        // With a key held the browser opens its new tab, as on any link.
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        onFollow(props.href);
      }}
    />
  );
}

/** Figures, each on a card of its own. */
function VitalCards({
  name = "Messwert",
  figures = VITALS.slice(0, 3),
  described = true,
  under = "badge",
  disabled,
  onFollow,
  ...props
}: VitalCardsProps) {
  return (
    <StatTabsList variant="cards" aria-label={name} {...props}>
      {figures.map((each) => (
        <StatTab
          key={each.id}
          value={each.id}
          label={each.label}
          description={described && each.description}
          disabled={each.id === disabled}
          change={
            under === "badge" ? (
              <Badge tone={each.badgeTone}>{each.badge}</Badge>
            ) : (
              <StatChange render={<span />} trend={each.trend} tone={each.tone}>
                {each.change}
              </StatChange>
            )
          }
          {...(onFollow && {
            nativeButton: false,
            render: <RouterLink href={`?messwert=${each.id}`} onFollow={onFollow} />,
          })}
        >
          {each.value}
        </StatTab>
      ))}
    </StatTabsList>
  );
}

/** Four weeks of one figure, from a fixed wave so every capture agrees. */
const WAVES = VITALS.map(({ id }, nth) => ({
  id,
  days: Array.from({ length: 28 }, (_, index) => ({
    tag: `2026-11-${String(index + 1).padStart(2, "0")}`,
    wert: 2 + nth * 0.4 - index * 0.02 + Math.sin(index / (2 + nth * 0.6)) * 0.25,
  })),
}));

/** The cards on the page's ground, and under them the chart of the chosen one on its own card. */
function Speed({ initial = "lcp", ...props }: VitalCardsProps & { initial?: string }) {
  const [shown, setShown] = useState(initial);
  const vital = VITALS.find(({ id }) => id === shown) ?? VITALS[0]!;
  return (
    <Tabs value={shown} onValueChange={(next) => setShown(next as string)} className="gap-3">
      <VitalCards {...props} />
      <TabsPanel value={shown}>
        <Card>
          <CardBar>
            <Heading level={2} size="label">
              {vital.description}
            </Heading>
            <span className="text-sm text-fg-muted">Die letzten vier Wochen</span>
          </CardBar>
          <CardContent>
            <TimeSeriesChart
              data={WAVES.find(({ id }) => id === shown)?.days ?? []}
              x="tag"
              series={[{ key: "wert", label: vital.label }]}
              label={`${vital.description} in den letzten vier Wochen`}
              variant="area"
              tone="accent"
              format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
              height={200}
              drawIn={false}
            />
          </CardContent>
        </Card>
      </TabsPanel>
    </Tabs>
  );
}

const cardsVisual = {
  viewport: { width: 1440, height: 560 },
  motion: [{ name: "glide", click: '[data-slot="stat-tab"]:nth-of-type(3)', frames: 8 }],
};

/**
 * `variant="cards"`: each figure on a card of its own, a short name with what it stands for under
 * it, and a word that judges it. The chosen one has the accent as its outline, which glides to
 * the next. The cards stand on the page's ground, and the chart on a card of its own under them.
 */
export const Cards: Story = {
  parameters: { visual: cardsVisual },
  render: () => <Speed />,
};

/** On a phone each card is one compact row, and the outline glides down the page. */
export const CardsPhone: Story = {
  parameters: { visual: { ...cardsVisual, viewport: { width: 390, height: 640 } } },
  render: () => <Speed />,
};

/** The boards of `CardsBoard`: two to five figures, by what stands on each card. */
const BOARDS: (Pick<VitalCardsProps, "described" | "under"> & { count: number; title: string })[] =
  [
    { count: 2, title: "Zwei, mit einem Wort", described: true, under: "badge" },
    { count: 3, title: "Drei, mit der Veränderung", described: true, under: "change" },
    { count: 4, title: "Vier, ohne zweite Zeile", described: false, under: "badge" },
    { count: 5, title: "Fünf, mit einem Wort", described: true, under: "badge" },
    { count: 5, title: "Fünf, ohne zweite Zeile", described: false, under: "change" },
  ];

function Boards() {
  return (
    <div className="flex flex-col gap-8">
      {BOARDS.map(({ count, title, ...props }) => (
        <div key={title} className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{title}</p>
          <Tabs defaultValue={VITALS[count - 2]!.id}>
            <VitalCards name={title} figures={VITALS.slice(0, count)} {...props} />
          </Tabs>
        </div>
      ))}
    </div>
  );
}

/** Two to five figures, with and without the second line, with a `Badge` and a `StatChange`. */
export const CardsBoard: Story = {
  parameters: { visual: { viewport: { width: 1440, height: 1080 } } },
  render: () => <Boards />,
};

/** The same board on a phone. */
export const CardsBoardPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1960 } } },
  render: () => <Boards />,
};

/** Figures whose names are as long as German has them, one without a word under it. */
const LONG: Vital[] = [
  {
    ...VITALS[0]!,
    label: "Seitenladegeschwindigkeit",
    description: "Bis das größte Element der Seite zu sehen ist",
    badge: "Verbesserungswürdig",
    badgeTone: "warning",
  },
  { ...VITALS[1]!, value: "1.234.567 €", label: "Umsatz", description: "Netto" },
  { ...VITALS[2]!, label: "CLS", description: "Layoutverschiebungswahrscheinlichkeit" },
];

/** The long names; the last figure has nothing under it. */
function LongCards(props: Pick<StatTabsListProps, "layout">) {
  return (
    <Tabs defaultValue="lcp">
      <StatTabsList variant="cards" aria-label="Kennzahl" {...props}>
        {LONG.map((each, index) => (
          <StatTab
            key={each.id}
            value={each.id}
            label={each.label}
            description={each.description}
            change={index < 2 && <Badge tone={each.badgeTone}>{each.badge}</Badge>}
          >
            {each.value}
          </StatTab>
        ))}
      </StatTabsList>
    </Tabs>
  );
}

/**
 * Names over more than one line, a long figure and a figure without a word under it: the cards
 * stay equally wide and high, and the figures on one line.
 */
export const CardsLongNames: Story = {
  parameters: { visual: { viewport: { width: 1040, height: 240 } } },
  render: () => <LongCards />,
};

/**
 * The narrowest phone, and as a test: words, figure and its word have no room beside each other,
 * so the word stands under the figure in every card, and nothing is cut or reaches past its card.
 */
export const CardsNarrowest: Story = {
  parameters: { visual: { viewport: { width: 320, height: 380 } } },
  render: () => (
    <div className="max-w-72">
      <LongCards layout="container" />
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole("tablist");
    await waitFor(() => expect(list).toHaveAttribute("data-narrow"));
    await expect(list).not.toHaveAttribute("data-tight");
    await expect(cutIn(list)).toEqual([]);
  },
};

/** The same with their unit written out or cut short, and in the words of an English page. */
const WRITTEN_OUT = VITALS.map((each, index) => ({
  ...each,
  value: ["2,14 Sekunden", "0,24 Sekunden", "0,04", "1,23 Sekunden", "1,94 Sekunden"][index]!,
}));
const ABBREVIATED = WRITTEN_OUT.map((each) => ({
  ...each,
  value: each.value.replace("Sekunden", "Sek."),
}));
const ENGLISH = VITALS.map((each, index) => ({
  ...each,
  description: [
    "Largest Contentful Paint",
    "Interaction to Next Paint",
    "Cumulative Layout Shift",
    "First Contentful Paint",
    "Time to First Byte",
  ][index]!,
  value: ["2.1 s", "240 ms", "0.04", "1.2 s", "1.9 s"][index]!,
  badge: ["Good", "Needs work", "Good", "Good", "Slow"][index]!,
}));

/**
 * Five cards on 992px, with a short unit and with a long one that lacks a few pixels: the cards
 * come closer to what they hold before they give their row up.
 */
export const CardsCloser: Story = {
  parameters: { visual: { viewport: { width: 1056, height: 420 } } },
  render: () => (
    <div className="mx-auto flex max-w-[62rem] flex-col gap-8">
      {[VITALS, WRITTEN_OUT].map((figures, index) => (
        <Tabs key={index} defaultValue="lcp">
          <VitalCards name={["Kurze Einheit", "Lange Einheit"][index]} figures={figures} />
        </Tabs>
      ))}
    </div>
  ),
};

/** A figure that cannot be drawn right now: its card lies flat and takes no press. */
export const CardsDisabled: Story = {
  parameters: { visual: { viewport: { width: 860, height: 200 } } },
  render: () => (
    <Tabs defaultValue="lcp">
      <VitalCards disabled="inp" />
    </Tabs>
  ),
};

/** What a label's second line looks like in the default look. */
export const WithDescription: Story = {
  parameters: { visual: { viewport: { width: 860, height: 200 } } },
  render: () => (
    <Card className="mx-auto max-w-3xl">
      <CardContent>
        <Tabs defaultValue="lcp">
          <StatTabsList aria-label="Messwert">
            {VITALS.slice(0, 3).map((each) => (
              <StatTab
                key={each.id}
                value={each.id}
                label={each.label}
                description={each.description}
              >
                {each.value}
              </StatTab>
            ))}
          </StatTabsList>
        </Tabs>
      </CardContent>
    </Card>
  ),
};

/** The parts of the cards of `list` whose text reaches past its card's padding, by their text. */
function cutIn(list: HTMLElement) {
  const out: string[] = [];
  for (const tab of list.querySelectorAll<HTMLElement>('[data-slot="stat-tab"]')) {
    const box = tab.getBoundingClientRect();
    const inset = parseFloat(getComputedStyle(tab).paddingLeft) - 0.5;
    const bounds = list.getBoundingClientRect();
    if (box.right > bounds.right + 0.5) out.push(`card ${tab.textContent}`);
    const parts = ["label", "description", "value", "change"].map((part) =>
      tab.querySelector(`[data-slot="stat-tab-${part}"]`),
    );
    const boxes = parts.flatMap((part) => {
      if (!part) return [];
      const range = document.createRange();
      range.selectNodeContents(part);
      return [{ text: part.textContent, at: range.getBoundingClientRect() }];
    });
    for (const { text, at } of boxes) {
      const past = at.left < box.left + inset || at.right > box.right - inset;
      // Two parts on each other: the words would run under the figure.
      const over = boxes.some(
        ({ at: other }) =>
          other !== at &&
          at.left < other.right - 0.5 &&
          other.left < at.right - 0.5 &&
          at.top < other.bottom - 4 &&
          other.top < at.bottom - 4,
      );
      if (past || over) out.push(text);
    }
  }
  return out;
}

/** How far, in px, the outline stands from the chosen card's edge, less the 2px it reaches out. */
function outlineOff(list: HTMLElement) {
  const chosen = find(list, '[data-slot="stat-tab"][data-active]').getBoundingClientRect();
  const outline = find(list, '[data-slot="stat-tabs-indicator"]').getBoundingClientRect();
  return Math.max(
    Math.abs(chosen.left - 2 - outline.left),
    Math.abs(chosen.top - 2 - outline.top),
    Math.abs(chosen.width + 4 - outline.width),
    Math.abs(chosen.height + 4 - outline.height),
  );
}

/** The boxes of a part of every card of `list`. */
const boxesOf = (list: HTMLElement, slot: string) =>
  [...list.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)].map((part) =>
    part.getBoundingClientRect(),
  );

/** How far apart the numbers are. */
const spread = (values: number[]) => Math.max(...values) - Math.min(...values);

/**
 * As a test, by the card's own width: in one row the cards are as wide and as high as each other
 * and their figures stand on one line, also where one name wraps and one has nothing under its
 * figure; narrower they stand one under the other, nothing cut. The outline is on its card at
 * once when the layout changes.
 */
export const CardsByWidth: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {[60, 54, 44, 24, 18].map((width) => (
        <div key={width} data-card={width} className="@container" style={{ width: `${width}rem` }}>
          <LongCards layout="container" />
        </div>
      ))}
      <div data-card="resized" className="@container" style={{ width: "44rem" }}>
        <Tabs defaultValue="cls">
          <VitalCards layout="container" />
        </Tabs>
      </div>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const box = (name: string | number) => find(canvasElement, `[data-card="${name}"]`);
    const list = (name: string | number) => find(box(name), '[data-slot="stat-tabs-list"]');

    for (const width of [60, 54]) {
      await step(`${width}rem: one row, equal cards, the figures on one line`, async () => {
        const cards = boxesOf(list(width), "stat-tab");
        await expect(spread(cards.map(({ top }) => top))).toBeLessThan(0.5);
        await expect(spread(cards.map((card) => card.width))).toBeLessThan(0.5);
        await expect(spread(cards.map((card) => card.height))).toBeLessThan(0.5);
        const gap = cards[1]!.left - cards[0]!.right;
        await expect(gap).toBeCloseTo(12, 0);
        const figures = boxesOf(list(width), "stat-tab-value");
        await expect(spread(figures.map(({ top }) => top))).toBeLessThan(0.5);
        await expect(cutIn(list(width))).toEqual([]);
      });
    }

    // Whether the longest word is hyphenated in the row or sends it down is the browser's to say.
    await step("44rem: nothing cut, whichever layout has room for the longest word", async () => {
      await expect(cutIn(list(44))).toEqual([]);
    });

    for (const width of [24, 18]) {
      await step(`${width}rem: a word without room beside a figure stands over it`, async () => {
        await expect(rowsOf(list(width))).toBe(3);
        await expect(cutIn(list(width))).toEqual([]);
        const words = boxesOf(list(width), "stat-tab-words");
        const figures = boxesOf(list(width), "stat-tab-value");
        for (const [index, figure] of figures.entries()) {
          await expect(figure.left).toBeCloseTo(words[index]!.left, 0);
          await expect(figure.top).toBeGreaterThanOrEqual(words[index]!.bottom);
        }
      });
    }

    await step("short words in 24rem: the figures and changes end on one line", async () => {
      await afterResize(box("resized"), "24rem", 3);
      await expect(list("resized")).not.toHaveAttribute("data-narrow");
      const changes = boxesOf(list("resized"), "stat-tab-change");
      await expect(spread(changes.map(({ right }) => right))).toBeLessThan(0.5);
      const figures = boxesOf(list("resized"), "stat-tab-value");
      await expect(spread(figures.map(({ right }) => right))).toBeLessThan(0.5);
      await afterResize(box("resized"), "44rem", 1);
    });

    await step("narrowed and widened: the outline is on the chosen card at once", async () => {
      for (const [width, rows] of [
        ["24.03rem", 3],
        ["44.03rem", 1],
      ] as const) {
        const { rows: now } = await afterResize(box("resized"), width, rows);
        await expect(now).toBe(rows);
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        await expect(outlineOff(list("resized"))).toBeLessThan(0.1);
      }
    });

    await step("a wider row with the same layout: the outline keeps to its card", async () => {
      const { rows } = await afterResize(box("resized"), "50.03rem", 1);
      await expect(rows).toBe(1);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      await expect(outlineOff(list("resized"))).toBeLessThan(0.1);
    });

    await step("on an app's page the cards lose their far shadow, as a Card does", async () => {
      const shadow = () =>
        getComputedStyle(find(list(60), '[data-slot="stat-tab"]'), "::before").boxShadow;
      const lifted = shadow();
      box(60).dataset.slot = "app-shell-main";
      await expect(shadow()).not.toBe(lifted);
      delete box(60).dataset.slot;
    });
  },
};

/** What the first card of `list` keeps around what it holds, in px: at its side, and above. */
function paddingOf(list: HTMLElement) {
  const { paddingLeft, paddingTop } = getComputedStyle(find(list, '[data-slot="stat-tab"]'));
  return [parseFloat(paddingLeft), parseFloat(paddingTop)];
}

/**
 * As a test: a list that gets narrower keeps its cards at 20px, then brings them closer, to 16 and
 * to 12px, and only then sets them one under the other, at 20px again. Nothing is cut on the way,
 * and it comes back the same way.
 */
export const CardsCloserByWidth: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {[VITALS, WRITTEN_OUT].map((figures, index) => (
        <div key={index} data-card={index} className="@container" style={{ width: 1200 }}>
          <Tabs defaultValue="cls">
            <VitalCards name={`Liste ${index}`} figures={figures} layout="container" />
          </Tabs>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const box = (name: number) => find(canvasElement, `[data-card="${name}"]`);
    const list = (name: number) => find(box(name), '[data-slot="stat-tabs-list"]');
    /** Both frames of a new width: the list measures in the first. */
    const settle = () =>
      new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

    await step("five cards with a long unit stand side by side on 992px", async () => {
      for (const name of [0, 1]) {
        box(name).style.width = "992px";
        await settle();
        await expect(rowsOf(list(name))).toBe(1);
        await expect(cutIn(list(name))).toEqual([]);
      }
      await expect(paddingOf(list(0))).toEqual([20, 16]);
      await expect(paddingOf(list(1))[0]).toBeLessThan(20);
    });

    await step("narrower they come closer, then stand one under the other, and back", async () => {
      const widths = Array.from({ length: 36 }, (_, index) => 1100 - index * 10);
      const seen: Record<number, string> = {};
      for (const width of [...widths, ...widths.toReversed()]) {
        box(1).style.width = `${width}px`;
        await settle();
        const now = `${rowsOf(list(1)) === 1 ? "row" : "stack"} ${paddingOf(list(1)).join(" ")}`;
        await expect(cutIn(list(1))).toEqual([]);
        await expect(outlineOff(list(1))).toBeLessThan(0.1);
        // The way back finds at each width what the way there did.
        await expect(seen[width] ?? now).toBe(now);
        seen[width] = now;
      }
      const order = widths.map((width) => seen[width]!);
      await expect(order.filter((each, index) => each !== order[index - 1])).toEqual([
        "row 20 16",
        "row 16 16",
        "row 12 12",
        "stack 20 12",
      ]);
    });
  },
};

/** Five figures known by their name alone, one of them a long one. */
const NAMED = VITALS.map((each, index) => ({
  ...each,
  label: ["Besuche", "Impressionen", "Klickrate", "Durchschnittliche Position", "Anfragen"][index]!,
}));
/** One second line that never has room, beside four short ones. */
const ONE_LONG = VITALS.map((each, index) => ({
  ...each,
  description: [
    "Bis das größte Element der Seite zu sehen ist",
    "Eingabe",
    "Sprung",
    "Beginn",
    "Server",
  ][index]!,
}));

/** How many lines the longest of the second lines of `list` takes. */
const linesOf = (list: HTMLElement) =>
  Math.max(
    ...[...list.querySelectorAll('[data-slot="stat-tab-description"]')].map((part) =>
      Math.round(
        part.getBoundingClientRect().height / parseFloat(getComputedStyle(part).lineHeight),
      ),
    ),
  );

/**
 * As a test, in the cards of a phone (358px): where a name would wrap, the word that judges the
 * figure goes under the figure and the name keeps its line. Where the names have room beside both,
 * or none of them would get a line back, the word stays beside the figure.
 */
export const CardsKeepNames: Story = {
  parameters: { visual: { viewport: { width: 700, height: 900 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {Object.entries({
        deutsch: { figures: VITALS, width: 358 },
        english: { figures: ENGLISH, width: 358 },
        lang: { figures: ABBREVIATED, width: 358 },
        wide: { figures: VITALS, width: 500 },
        short: { figures: VITALS, width: 358, described: false },
        named: { figures: NAMED, width: 358, described: false },
        resized: { figures: ONE_LONG, width: 500 },
      }).map(([name, { width, ...props }]) => (
        <div key={name} data-card={name} className="@container max-w-full" style={{ width }}>
          <Tabs defaultValue="lcp">
            <VitalCards name={name} layout="container" {...props} />
          </Tabs>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const list = (name: string) =>
      find(canvasElement, `[data-card="${name}"] [data-slot="stat-tabs-list"]`);
    for (const name of ["deutsch", "english", "lang"]) {
      await step(`${name}: each name on one line, the word under the figure`, async () => {
        await waitFor(() => expect(list(name)).toHaveAttribute("data-tight"));
        await expect(linesOf(list(name))).toBe(1);
        await expect(cutIn(list(name))).toEqual([]);
        const figures = boxesOf(list(name), "stat-tab-value");
        for (const [index, word] of boxesOf(list(name), "stat-tab-change").entries()) {
          await expect(word.top).toBeGreaterThanOrEqual(figures[index]!.bottom - 0.5);
        }
      });
    }
    for (const name of ["wide", "short"]) {
      await step(`${name}: nothing to win, so the word stays beside the figure`, async () => {
        await expect(list(name)).not.toHaveAttribute("data-tight");
        await expect(cutIn(list(name))).toEqual([]);
      });
    }
    await step("one long name does not cost every card a line", async () => {
      await expect(list("named")).not.toHaveAttribute("data-tight");
      await expect(cutIn(list("named"))).toEqual([]);
      // Five compact rows, the long name on two lines: under the figures they were 100px higher.
      await expect(list("named").getBoundingClientRect().height).toBeLessThan(340);
    });
    await step("a list that gets narrower changes its form once, not back and forth", async () => {
      const box = find(canvasElement, '[data-card="resized"]');
      const forms: string[] = [];
      for (let width = 500; width >= 280; width -= 10) {
        box.style.width = `${width}px`;
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const { tight, narrow } = list("resized").dataset;
        const form = narrow === "" ? "narrow" : tight === "" ? "under" : "beside";
        if (form !== forms.at(-1)) forms.push(form);
      }
      await expect(forms).toEqual(["beside", "under"]);
    });
  },
};

/** A page that keeps the choice in its address: each card a link, the choice read from it. */
function Linked() {
  const [address, setAddress] = useState("?messwert=lcp");
  const shown = new URLSearchParams(address).get("messwert");
  return (
    <Tabs value={shown}>
      <VitalCards onFollow={setAddress} />
      <TabsPanel value={shown}>
        <p data-address className="text-fg-body">
          {address}
        </p>
      </TabsPanel>
    </Tabs>
  );
}

/**
 * As a test: the cards are links, and tabs all the same. The arrow keys move the focus, Enter
 * follows the link, the address says which figure is shown, and the outline ends on its card.
 */
export const CardsAsLinks: Story = {
  render: () => <Linked />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const tab = (name: RegExp) => canvas.getByRole("tab", { name });
    const list = canvas.getByRole("tablist");
    const address = () => find(canvasElement, "[data-address]").textContent;

    await step("each card is a link that is a tab, named by all it says", async () => {
      await expect(tab(/^LCP/)).toHaveAttribute("aria-selected", "true");
      await expect(tab(/^INP/).tagName).toBe("A");
      await expect(tab(/^INP/)).toHaveAttribute("href", "?messwert=inp");
      await expect(tab(/^INP/)).toHaveAccessibleName(
        /INP\s*Antwort auf eine Eingabe\s*240 ms\s*Mittel/,
      );
    });

    await step("a press follows the link, and the outline ends on the card", async () => {
      await userEvent.click(tab(/^CLS/));
      await waitFor(() => expect(tab(/^CLS/)).toHaveAttribute("aria-selected", "true"));
      await expect(address()).toBe("?messwert=cls");
      await waitFor(() => expect(outlineOff(list)).toBeLessThan(0.1));
    });

    await step("the arrow keys move on, and Enter follows", async () => {
      await userEvent.keyboard("{ArrowLeft}");
      await expect(tab(/^INP/)).toHaveFocus();
      await expect(tab(/^CLS/)).toHaveAttribute("aria-selected", "true");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(tab(/^INP/)).toHaveAttribute("aria-selected", "true"));
      await expect(address()).toBe("?messwert=inp");
    });
  },
};

/**
 * The keyboard path on cards, as a test: one stop, the arrows move, Enter and Space choose, and
 * the outline glides to the chosen card, drawn once all the way.
 */
export const CardsKeyboard: Story = {
  render: () => <Speed />,
  play: async ({ canvas, userEvent, step }) => {
    const tab = (name: RegExp) => canvas.getByRole("tab", { name });
    const list = canvas.getByRole("tablist", { name: "Messwert" });
    const own = () =>
      [...list.querySelectorAll('[data-slot="stat-tab"]')].filter(
        (each) =>
          !["none", "normal"].includes(getComputedStyle(each, "::after").content) &&
          getComputedStyle(each, "::after").display !== "none",
      );

    await step("Tab reaches the chosen card, whose outline is the list's", async () => {
      await userEvent.tab();
      await expect(tab(/^LCP/)).toHaveFocus();
      await expect(outlineOff(list)).toBeLessThan(0.1);
      await expect(own()).toHaveLength(0);
    });

    await step("the arrows move without choosing; Enter chooses", async () => {
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      await expect(tab(/^CLS/)).toHaveFocus();
      await expect(tab(/^LCP/)).toHaveAttribute("aria-selected", "true");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(tab(/^CLS/)).toHaveAttribute("aria-selected", "true"));
      await expect(own()).toHaveLength(0);
      await waitFor(() => expect(outlineOff(list)).toBeLessThan(0.1));
    });

    await step("Home and Space choose the first again, and the panel is its own", async () => {
      await userEvent.keyboard("{Home} ");
      await waitFor(() => expect(tab(/^LCP/)).toHaveAttribute("aria-selected", "true"));
      await expect(canvas.getByRole("tabpanel")).toHaveAccessibleName(/^LCP/);
    });
  },
};
