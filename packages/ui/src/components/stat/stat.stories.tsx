import { Image01Icon, Location01Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card } from "@/components/card/card";
import { Icon } from "@/components/icon/icon";
import { IconTile, IconTileImage } from "@/components/icon-tile/icon-tile";
import { StoryLogo } from "@/components/icon-tile/story-marks";
import { Meter, MeterTrack } from "@/components/meter/meter";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { LocaleProvider } from "@/locale/locale";

import { Stat, StatChange, StatGroup, StatLabel, StatValue } from "./stat";

const meta = {
  title: "Components/Stat",
  component: Stat,
  parameters: { visual: { viewport: { width: 360, height: 180 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const euro = { style: "currency", currency: "EUR" } as const;
const percent = { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" } as const;

/** One figure: what it is, the figure, and how it moved against what. */
export const Default: Story = {
  render: () => (
    <Stat className="w-64">
      <StatLabel>Umsatz im November</StatLabel>
      <StatValue>12.480,00 €</StatValue>
      <StatChange trend="up" tone="positive" context="gegenüber dem Vormonat">
        +12 %
      </StatChange>
    </Stat>
  ),
};

/**
 * A score out of a hundred changes in points: from 60 to 75 is „+15“, not „+25 %“, which reads as
 * 25 points. The amount stands bare beside the score, and its unit is said to assistive tech.
 */
export const InPoints: Story = {
  parameters: { visual: { viewport: { width: 620, height: 180 } } },
  render: () => (
    <StatGroup className="w-full max-w-xl">
      <Stat>
        <StatLabel>Barrierefreiheit</StatLabel>
        <StatValue>75</StatValue>
        <StatChange trend="up" tone="positive" context="seit der letzten Prüfung">
          +15<span className="sr-only"> Punkte</span>
        </StatChange>
      </Stat>
      <Stat>
        <StatLabel>Lesbarkeit</StatLabel>
        <StatValue>89</StatValue>
        <StatChange trend="down" tone="negative" context="seit der letzten Prüfung">
          −1<span className="sr-only"> Punkt</span>
        </StatChange>
      </Stat>
    </StatGroup>
  ),
};

/** As a test: what is heard of a change in points, on a German and on an English page. */
export const InPointsSaid: Story = {
  render: () => (
    <>
      <StatChange trend="up" tone="positive">
        +15<span className="sr-only"> Punkte</span>
      </StatChange>
      <LocaleProvider locale="en">
        <StatChange trend="down" tone="negative">
          −3<span className="sr-only"> points</span>
        </StatChange>
      </LocaleProvider>
    </>
  ),
  play: async ({ canvasElement }) => {
    const said = [...canvasElement.querySelectorAll('[data-slot="stat-change-amount"]')];
    await expect(said.map((amount) => amount.textContent)).toEqual([
      "Gestiegen: +15 Punkte",
      "Down: −3 points",
    ]);
  },
};

/** The figures of a dashboard, the first thing after sign-in. */
function Figures({ variant }: { variant?: "ruled" | "cards" }) {
  return (
    <StatGroup variant={variant} className="w-full max-w-4xl">
      <Stat>
        <StatLabel>Umsatz im November</StatLabel>
        <StatValue>12.480,00 €</StatValue>
        <StatChange trend="up" tone="positive" context="gegenüber dem Vormonat">
          +12 %
        </StatChange>
      </Stat>
      <Stat>
        <StatLabel>Offene Angebote</StatLabel>
        <StatValue>23</StatValue>
        <StatChange trend="flat" context="wie in der Vorwoche">
          ±0
        </StatChange>
      </Stat>
      <Stat>
        <StatLabel>Stornierungen</StatLabel>
        <StatValue>4</StatValue>
        <StatChange trend="up" tone="negative" context="gegenüber dem Vormonat">
          +2
        </StatChange>
      </Stat>
      <Stat>
        <StatLabel>Speicher</StatLabel>
        <StatValue>
          3,2 GB <span className="text-base font-normal text-fg-muted">von 5 GB</span>
        </StatValue>
        <Meter value={64} aria-label="Speicher belegt">
          <MeterTrack />
        </Meter>
      </Stat>
    </StatGroup>
  );
}

/** A figure that is part of a whole: the total stands after it, smaller and muted. */
export const WithTotal: Story = {
  parameters: { visual: { viewport: { width: 420, height: 160 } } },
  render: () => (
    <Stat className="w-64">
      <StatLabel>Zugangsdaten gesetzt</StatLabel>
      <StatValue total="von 7">2</StatValue>
    </Stat>
  ),
};

/**
 * On an app's page: the row in one `Card`, hairlines between the figures. One shows usage against
 * the plan; one a change that is bad news.
 */
export const InCard: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 1000, height: 200 } } },
  render: () => (
    <Card className="w-full max-w-4xl">
      <Figures />
    </Card>
  ),
};

/** On the ground, off an app's page: the 2px rule opens the row. */
export const Row: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 1000, height: 200 } } },
  render: () => <Figures />,
};

/** Each figure on a card of its own: the other form. */
export const Cards: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 1000, height: 220 } } },
  render: () => <Figures variant="cards" />,
};

/** On a phone the figures stand two by two. */
export const Phone: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 360 } } },
  render: () => (
    <Card className="w-full">
      <Figures />
    </Card>
  ),
};

/**
 * A figure that changes while it is on screen rolls to its new value, and so does the change
 * beside it, across zero too; when the trend turns, the arrow turns with it.
 */
export const Changing: Story = {
  parameters: {
    visual: {
      viewport: { width: 380, height: 220 },
      motion: [
        { name: "payment", click: '[data-step="up"]' },
        { name: "refund", click: '[data-step="down"]' },
      ],
    },
  },
  render: function Render() {
    const [value, setValue] = useState(12_480);
    const [before] = useState(11_142);
    const change = (value - before) / before;
    const trend = change > 0.0005 ? "up" : change < -0.0005 ? "down" : "flat";
    return (
      <div className="flex w-72 flex-col gap-4">
        <Stat>
          <StatLabel>Umsatz im November</StatLabel>
          <StatValue>
            <RollingNumber value={value} format={euro} />
          </StatValue>
          <StatChange
            trend={trend}
            tone={trend === "up" ? "positive" : trend === "down" ? "negative" : "neutral"}
            context="gegenüber dem Vormonat"
          >
            <RollingNumber value={change} format={percent} />
          </StatChange>
        </Stat>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            data-step="up"
            onClick={() => setValue((current) => current + 1_250)}
          >
            Zahlung eingegangen
          </Button>
          <Button
            size="sm"
            variant="secondary"
            data-step="down"
            onClick={() => setValue((current) => current - 2_890)}
          >
            Erstattung
          </Button>
        </div>
      </div>
    );
  },
};

/** Rows aligned by their text: a plain amount, one with its context, and one that rolls. */
function TextRows() {
  return (
    <div className="flex w-80 flex-col gap-3 text-fg">
      <div data-row className="flex items-baseline justify-between gap-4 text-sm">
        <span data-text>Anfragen</span>
        <StatChange trend="up" tone="positive">
          +12 %
        </StatChange>
      </div>
      <div data-row className="flex items-baseline justify-between gap-4">
        <span data-text className="text-2xl font-semibold">
          23
        </span>
        <StatChange trend="down" tone="negative" context="zur Vorwoche">
          −4
        </StatChange>
      </div>
      <div data-row className="flex items-baseline justify-between gap-4">
        <span data-text>Umsatz im November</span>
        <StatChange trend="flat">
          <RollingNumber value={0} format={{ style: "percent", signDisplay: "always" }} />
        </StatChange>
      </div>
    </div>
  );
}

/** In a row aligned by its text (`items-baseline`) the change stands on the text's line. */
export const BesideText: Story = {
  render: () => <TextRows />,
};

/** Where the text of `element` stands: the foot of an empty inline box put before it. */
function baselineOf(element: Element): number {
  const probe = document.createElement("span");
  probe.style.display = "inline-block";
  element.prepend(probe);
  const { bottom } = probe.getBoundingClientRect();
  probe.remove();
  return bottom;
}

/** The amount shares the baseline of the text beside it, with no class of the caller's. */
export const Baseline: Story = {
  render: () => <TextRows />,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const rows = [...canvasElement.querySelectorAll("[data-row]")];
    await expect(rows).toHaveLength(3);
    for (const row of rows) {
      const text = row.querySelector("[data-text]")!;
      const amount = row.querySelector('[data-slot="stat-change-amount"]')!;
      await expect(Math.abs(baselineOf(text) - baselineOf(amount))).toBeLessThan(0.1);
      // What the arrow's box stands on takes no room.
      const arrow = row.querySelector('[data-slot="stat-change-arrow"]')!;
      await expect(arrow.getBoundingClientRect().width).toBe(14);
    }
  },
};

/** The four figures of a dashboard, label and figure, as a page streams them in. */
function Totals({ loading = false }: { loading?: boolean }) {
  return (
    <StatGroup>
      <Stat>
        <StatLabel>Umsatz im November</StatLabel>
        <StatValue loading={loading}>12.480,00 €</StatValue>
      </Stat>
      <Stat>
        <StatLabel>Offene Angebote</StatLabel>
        <StatValue loading={loading}>23</StatValue>
      </Stat>
      <Stat>
        <StatLabel>Offene Rechnungen</StatLabel>
        <StatValue loading={loading}>7</StatValue>
      </Stat>
      <Stat>
        <StatLabel>Zugangsdaten gesetzt</StatLabel>
        <StatValue loading={loading} total="von 7">
          2
        </StatValue>
      </Stat>
    </StatGroup>
  );
}

/**
 * `loading` while the figures are on their way (above) and the same row once they have come
 * (below): a placeholder in each figure's own line, so the row keeps its height.
 */
export const Loading: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 1000, height: 280 } } },
  render: () => (
    <div className="flex w-full max-w-4xl flex-col gap-4">
      <Card>
        <Totals loading />
      </Card>
      <Card>
        <Totals />
      </Card>
    </div>
  ),
};

/** The figures of a check in a pane, as a health page shows them. */
function CheckFigures({ loading = false }: { loading?: boolean }) {
  return (
    <StatGroup variant="compact">
      <Stat>
        <StatLabel>Verfügbarkeit</StatLabel>
        <StatValue loading={loading}>99,98&nbsp;%</StatValue>
      </Stat>
      <Stat>
        <StatLabel mark={<Icon icon={Location01Icon} size={14} label="Frankfurt" />}>
          Antwortzeit
        </StatLabel>
        <StatValue loading={loading}>184&nbsp;ms</StatValue>
      </Stat>
      <Stat>
        <StatLabel>Ausfälle</StatLabel>
        <StatValue loading={loading}>1</StatValue>
      </Stat>
      <Stat>
        <StatLabel>Zertifikat gültig</StatLabel>
        <StatValue loading={loading}>62&nbsp;Tage</StatValue>
      </Stat>
    </StatGroup>
  );
}

/**
 * `variant="compact"` in a pane about 320px wide, where a row would stack its figures: smaller,
 * each on the well, two to a row. The mark before a label says where its figure comes from.
 */
export const Compact: Story = {
  parameters: { visual: { viewport: { width: 400, height: 240 } } },
  render: () => (
    <Card className="w-80 p-4">
      <CheckFigures />
    </Card>
  ),
};

/** The same pane while its figures are on their way: each tile keeps its height. */
export const CompactLoading: Story = {
  parameters: { visual: { viewport: { width: 400, height: 240 } } },
  render: () => (
    <Card className="w-80 p-4">
      <CheckFigures loading />
    </Card>
  ),
};

/**
 * In a narrower pane, a long label and a value in words wrap inside their tiles; a figure that
 * needs the whole row takes `className="col-span-2"`.
 */
export const CompactLongValues: Story = {
  parameters: { visual: { viewport: { width: 340, height: 340 } } },
  // `lang` stands in for the page's own `<html lang>`, so a long word is hyphenated.
  render: () => (
    <Card lang="de" className="w-64 p-4">
      <StatGroup variant="compact">
        <Stat>
          <StatLabel>Verfügbarkeit in 90 Tagen</StatLabel>
          <StatValue>99,98&nbsp;%</StatValue>
        </Stat>
        <Stat>
          <StatLabel>Antwortzeit</StatLabel>
          <StatValue>keine Messwerte</StatValue>
        </Stat>
        <Stat className="col-span-2">
          <StatLabel>Letzte Prüfung</StatLabel>
          <StatValue>heute um 14:32 aus Frankfurt</StatValue>
        </Stat>
      </StatGroup>
    </Card>
  ),
};

/**
 * A label's mark as a small tile: its edge and shadow are whole, though it is taller than the
 * line, and the figures stand in one line with the one that has no mark.
 */
export const WithTiles: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 760, height: 160 } } },
  render: () => (
    <Card>
      <StatGroup variant="ruled">
        <Stat>
          <StatLabel
            mark={
              <IconTile size="xs" variant="raised" tone="accent">
                <Icon icon={Image01Icon} size={12} />
              </IconTile>
            }
          >
            Bilder
          </StatLabel>
          <StatValue>318</StatValue>
        </Stat>
        <Stat>
          <StatLabel
            mark={
              <IconTile size="xs" variant="raised">
                <IconTileImage>
                  <StoryLogo provider="stimmwerk" />
                </IconTileImage>
              </IconTile>
            }
          >
            Stimmwerk
          </StatLabel>
          <StatValue>41</StatValue>
        </Stat>
        <Stat>
          <StatLabel>Zusammen</StatLabel>
          <StatValue>359</StatValue>
        </Stat>
      </StatGroup>
    </Card>
  ),
};

/** As a test: a label with a mark, beside a key in a narrow row, is cut short and not the row. */
export const MarkedLabelInRow: Story = {
  parameters: { layout: "padded" },
  render: () => (
    <div data-testid="row" className="flex w-40 items-center gap-2">
      <StatLabel mark={<Icon icon={Image01Icon} size={14} />}>
        Durchschnittliche Position bei Google
      </StatLabel>
      <span className="shrink-0 text-sm text-fg">Alle</span>
    </div>
  ),
  play: async ({ canvas }) => {
    const row = canvas.getByTestId("row");
    await expect(row.scrollWidth).toBe(row.clientWidth);
  },
};

/** As a test: in half of a small phone a rolling figure draws together, and stays in its stat. */
export const RollingInHalfAPhone: Story = {
  render: () => (
    <Stat className="w-28">
      <StatLabel>Umsatz</StatLabel>
      <StatValue>
        <RollingNumber value={12480} format={euro} />
      </StatValue>
    </Stat>
  ),
  play: async ({ canvasElement }) => {
    const box = (slot: string) => canvasElement.querySelector(`[data-slot="${slot}"]`)!;
    // The columns stand in the place of the plain text once the script runs.
    await waitFor(() => expect(box("rolling-number")).toHaveAttribute("data-live"));
    const [stat, figure] = [box("stat"), box("rolling-number")].map((part) =>
      part.getBoundingClientRect(),
    );
    await expect(figure!.right).toBeLessThanOrEqual(stat!.right + 0.5);
  },
};
