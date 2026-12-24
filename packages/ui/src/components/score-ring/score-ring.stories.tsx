import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { expect, within } from "storybook/test";

import { Card, CardContent } from "@/components/card/card";
import type { Band } from "@/lib/bands";
import { LocaleProvider } from "@/locale/locale";

import { ScoreRing, type ScoreRingProps } from "./score-ring";

const meta = {
  title: "Components/ScoreRing",
  component: ScoreRing,
  parameters: { visual: { viewport: { width: 560, height: 200 } } },
} satisfies Meta<typeof ScoreRing>;

export default meta;
type Story = StoryObj;

/** The four scores of a Lighthouse report: each ring in the tone of the band its score falls in. */
export const Default: Story = {
  render: () => (
    <div className="grid w-[480px] grid-cols-4 gap-4">
      <ScoreRing value={96} label="Performance" />
      <ScoreRing value={74} label="Barrierefreiheit" />
      <ScoreRing value={45} label="Best Practices" />
      <ScoreRing value={100} label="SEO" />
    </div>
  ),
};

/** The edges of the bands: 90 is good, 50 needs work, and nothing scored is an empty ring. */
export const Bands: Story = {
  parameters: { visual: { viewport: { width: 720, height: 200 } } },
  render: () => (
    <div className="grid w-[640px] grid-cols-6 gap-4">
      <ScoreRing value={100} label="100" />
      <ScoreRing value={90} label="90" />
      <ScoreRing value={89} label="89" />
      <ScoreRing value={50} label="50" />
      <ScoreRing value={49} label="49" />
      <ScoreRing value={0} label="0" />
    </div>
  ),
};

/** Not measured: a dashed ring, and under the label why there is no score. */
export const NotMeasured: Story = {
  parameters: { visual: { viewport: { width: 560, height: 230 } } },
  render: () => (
    <div className="grid w-[480px] grid-cols-4 gap-4">
      <ScoreRing value={91} label="Performance" />
      <ScoreRing value={null} label="Barrierefreiheit" />
      <ScoreRing value={null} label="Best Practices" reason="Die Seite hat nicht geantwortet." />
      <ScoreRing value={88} label="SEO" />
    </div>
  ),
};

/** The caller's own word in the ring (`missing`), beside the one that stands there by itself. */
export const OwnWord: Story = {
  parameters: { visual: { viewport: { width: 680, height: 220 } } },
  render: () => (
    <div className="flex w-[600px] items-start gap-10">
      <ScoreRing value={null} label="Lesbarkeit" />
      <ScoreRing value={null} label="Lesbarkeit" missing="offen" />
      <ScoreRing value={null} label="Lesbarkeit" missing="läuft noch" />
      <ScoreRing value={null} label="Readability" missing="loading" />
      <ScoreRing size="sm" value={null} label="Lesbarkeit" missing="läuft noch" />
    </div>
  ),
};

const WORDS = [
  "offen",
  "läuft noch",
  "loading",
  "pending",
  "unbekannt",
  "ausstehend",
  "wird geladen",
];

/**
 * Longer words in both sizes, and as a test: a word that lacks a few pixels is set smaller, and one
 * the ring has no room for stands under the label, so none ever crosses the ring's line.
 */
export const LongWords: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 860, height: 330 } } },
  render: () => (
    <div className="flex w-[800px] max-w-full flex-col gap-6">
      {(["md", "sm"] as const).map((size) => (
        <div key={size} className="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-3">
          {WORDS.map((word) => (
            <ScoreRing key={word} size={size} value={null} label="Lesbarkeit" missing={word} />
          ))}
        </div>
      ))}
    </div>
  ),
};

/** As a test: what `LongWords` shows, measured against the ring's line. */
export const WordsInTheRing: Story = {
  parameters: { layout: "padded" },
  render: LongWords.render,
  play: async ({ canvasElement }) => {
    const crossing: string[] = [];
    const rings = [...canvasElement.querySelectorAll('[data-slot="score-ring-ring"]')];
    for (const [index, ring] of rings.entries()) {
      const box = ring.getBoundingClientRect();
      const line = ring.querySelector("circle")!;
      const share =
        (Number(line.getAttribute("r")) - Number(line.getAttribute("stroke-width")) / 2) / 100;
      const words = document.createRange();
      words.selectNodeContents(ring.querySelector("span")!);
      // A letter is less high than its line: what counts is where its ends are.
      const ink = parseFloat(getComputedStyle(ring.querySelector("span span")!).fontSize) * 0.36;
      for (const at of words.getClientRects()) {
        const middle = Math.abs(at.top + at.height / 2 - (box.top + box.height / 2));
        if (Math.hypot(at.width / 2, middle + ink) > share * box.width) {
          crossing.push(`${WORDS[index % WORDS.length]}, ${box.width}px`);
        }
      }
    }
    await expect(rings).toHaveLength(2 * WORDS.length);
    await expect(crossing).toEqual([]);
    await expect(within(canvasElement).getAllByText("ausstehend")).toHaveLength(2);
  },
};

/** `sm` in a card or a pane, `md` at the head of a page. */
export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 560, height: 220 } } },
  render: () => (
    <div className="flex w-[480px] items-start gap-10">
      <ScoreRing size="sm" value={74} label="Klein" />
      <ScoreRing size="md" value={74} label="Mittel" />
      <ScoreRing size="sm" value={null} label="Klein, ohne Wert" />
      <ScoreRing size="md" value={null} label="Mittel, ohne Wert" />
    </div>
  ),
};

/** Bands of its own: a share of tests that passed, where under 80 is already poor. */
export const OwnBands: Story = {
  render: () => (
    <div className="grid w-[360px] grid-cols-3 gap-4">
      {[99, 92, 71].map((value) => (
        <ScoreRing
          key={value}
          value={value}
          label="Tests bestanden"
          bands={[
            { from: 98, tone: "success", label: "Alle grün" },
            { from: 80, tone: "warning", label: "Einige rot" },
            { tone: "danger", label: "Viele rot" },
          ]}
        />
      ))}
    </div>
  ),
};

/**
 * Four in a row on a phone, in a card: a long label is hyphenated under its ring, where the
 * page names its language (`lang`), as an app's page does.
 */
export const Phone: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 260 } } },
  render: () => (
    <Card lang="de">
      <CardContent className="grid grid-cols-4 gap-2">
        <ScoreRing size="sm" value={96} label="Performance" />
        <ScoreRing size="sm" value={74} label="Barrierefreiheit" />
        <ScoreRing size="sm" value={null} label="Best Practices" />
        <ScoreRing size="sm" value={100} label="SEO" />
      </CardContent>
    </Card>
  ),
};

/** Assistive tech reads a meter: the score, and the band's word, which the colour only repeats. */
export const Read: Story = {
  render: () => (
    <div className="grid w-[360px] grid-cols-3 gap-4">
      <ScoreRing value={74} label="Performance" />
      <ScoreRing value={96} label="SEO" />
      <ScoreRing value={null} label="Barrierefreiheit" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const performance = canvas.getByRole("meter", { name: "Performance" });
    await expect(performance).toHaveAttribute("aria-valuenow", "74");
    await expect(performance).toHaveAttribute("aria-valuetext", "74, Mittel");
    await expect(canvas.getByRole("meter", { name: "SEO" })).toHaveAttribute(
      "aria-valuetext",
      "96, Gut",
    );
    await expect(canvas.getAllByRole("meter")).toHaveLength(2);
    await expect(canvas.getByText(/Barrierefreiheit/)).toHaveTextContent("Nicht gemessen");
  },
};

type Scored = Pick<ScoreRingProps, "value" | "label" | "change" | "reason">;

/** Up, down, by one point, and a poor score that rose: the change's tone is not the band's. */
const CHANGED: Scored[] = [
  { label: "Performance", value: 38, change: { from: 21 } },
  { label: "Barrierefreiheit", value: 93, change: { from: 97 } },
  { label: "Best Practices", value: 74, change: { from: 69 } },
  { label: "SEO", value: 89, change: { from: 90 } },
];

/** One that rose, one with no earlier score, one that was not measured, one that stands still. */
const MIXED: Scored[] = [
  { label: "Performance", value: 74, change: { from: 69 } },
  { label: "Barrierefreiheit", value: 96, change: { from: null } },
  { label: "Best Practices", value: null, change: { from: 81 } },
  { label: "SEO", value: 88, change: { from: 88 } },
];

/** The first check there was. */
const FIRST: Scored[] = [
  { label: "Performance", value: 74, change: { from: null } },
  { label: "Barrierefreiheit", value: 96, change: { from: null } },
  { label: "Best Practices", value: null, change: { from: null } },
  { label: "SEO", value: 88, change: { from: null } },
];

/** The widest changes, a reason, and labels of one line and of two. */
const WORST: Scored[] = [
  { label: "Performance", value: 100, change: { from: 0 } },
  { label: "Barrierefreiheit", value: 0, change: { from: 100 } },
  { label: "Best Practices", value: null, reason: "Die Seite hat nicht geantwortet." },
  { label: "SEO", value: 49, change: { from: 50 } },
];

/** A row of rings in a card, and over it, once, what they are held against. */
function RingCard({
  scores,
  size,
  line = "Punkte seit der Prüfung davor",
  children,
}: {
  scores?: Scored[];
  size?: "sm" | "md";
  line?: string;
  children?: ReactNode;
}) {
  return (
    <Card lang="de" className="min-w-0">
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-fg-muted">{line}</p>
        {scores && (
          <div className="grid grid-cols-4 gap-2">
            {scores.map((score, index) => (
              <ScoreRing key={index} size={size} {...score} />
            ))}
          </div>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

/**
 * How each score moved against the check before: under its ring, in points. The tone is the
 * change's own, so a poor score that rose is a red ring over a green „+17“.
 */
export const Change: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 620, height: 260 } } },
  render: () => <RingCard scores={CHANGED} />,
};

/**
 * One without an earlier score and one that was not measured have no change, and keep its line
 * free, so the four labels stand on one line. Unchanged is said: „0“.
 */
export const ChangeMixed: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 620, height: 260 } } },
  render: () => <RingCard scores={MIXED} />,
};

/** No ring has an earlier score: the row stands as it does without a change, with no gap. */
export const ChangeNone: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 620, height: 260 } } },
  render: () => <RingCard scores={FIRST} line="Die erste Prüfung" />,
};

/** On a phone, where three of the four labels take two lines and the changes stay on one. */
export const ChangePhone: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 480 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      <RingCard size="sm" scores={CHANGED} />
      <RingCard size="sm" scores={MIXED} />
    </div>
  ),
};

/** The worst case on a phone: a hundred points each way, and why there is no score. */
export const ChangeWorst: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 340 } } },
  render: () => <RingCard size="sm" scores={WORST} />,
};

/** Less is better, as the bands say: a load that fell is green, one that rose red. */
export const ChangeReversed: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 620, height: 260 } } },
  render: () => {
    const load: Band[] = [
      { upTo: 20, tone: "success" },
      { upTo: 50, tone: "warning" },
      { tone: "danger" },
    ];
    return (
      <RingCard line="Belastung, Punkte seit der Messung davor">
        <div className="grid grid-cols-4 gap-2">
          <ScoreRing bands={load} value={12} label="Lärm" change={{ from: 31 }} />
          <ScoreRing bands={load} value={48} label="Staub" change={{ from: 44 }} />
          <ScoreRing bands={load} value={63} label="Feuchte" change={{ from: 80 }} />
          <ScoreRing bands={load} value={20} label="Licht" change={{ from: 20 }} />
        </div>
      </RingCard>
    );
  },
};

/**
 * Rows on a phone that are not one line of rings. In a row that wraps, all its lines keep the
 * change's line free as soon as one ring has one. Rings that each stand in a list's item know
 * nothing of each other: the label without a change stands where it does without the prop.
 */
export const ChangeWrapping: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 640 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      <RingCard>
        <div data-row="wrapping" className="flex flex-wrap justify-center gap-x-6 gap-y-4">
          {[...MIXED, { label: "Lesbarkeit", value: 91 }].map((score, index) => (
            <ScoreRing key={index} {...score} />
          ))}
        </div>
      </RingCard>
      <RingCard>
        <ul data-row="items" className="grid grid-cols-4 gap-2">
          {MIXED.map((score, index) => (
            <li key={index}>
              <ScoreRing size="sm" {...score} />
            </li>
          ))}
        </ul>
      </RingCard>
    </div>
  ),
};

/**
 * As a test: each ring is one meter whose words hold the score, its band and its change, once,
 * in German and in English; and in a row the changes stand on one line and the labels on another.
 */
export const ReadChange: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 900 } } },
  render: () => (
    <div className="flex w-90 flex-col gap-4">
      {[CHANGED, MIXED, FIRST, WORST].map((scores, index) => (
        <RingCard key={index} size="sm" scores={scores} />
      ))}
      <LocaleProvider locale="en">
        <RingCard size="sm" scores={CHANGED} line="Points since the previous check" />
        <RingCard size="sm" scores={MIXED} line="Points since the previous check" />
      </LocaleProvider>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const said = within(canvasElement)
      .getAllByRole("meter")
      .map((ring) => ring.getAttribute("aria-valuetext"));
    await expect(said).toEqual([
      "38, Schlecht, um 17 Punkte gestiegen",
      "93, Gut, um 4 Punkte gesunken",
      "74, Mittel, um 5 Punkte gestiegen",
      "89, Mittel, um 1 Punkt gesunken",
      "74, Mittel, um 5 Punkte gestiegen",
      "96, Gut",
      "88, Mittel, unverändert",
      "74, Mittel",
      "96, Gut",
      "88, Mittel",
      "100, Gut, um 100 Punkte gestiegen",
      "0, Schlecht, um 100 Punkte gesunken",
      "49, Schlecht, um 1 Punkt gesunken",
      "38, Poor, up 17 points",
      "93, Good, down 4 points",
      "74, Fair, up 5 points",
      "89, Fair, down 1 point",
      "74, Fair, up 5 points",
      "96, Good",
      "88, Fair, unchanged",
    ]);
    // What the eye reads of a change is not read out a second time.
    const changes = [...canvasElement.querySelectorAll('[data-slot="score-ring-change"]')];
    await expect(changes).toHaveLength(15);
    for (const change of changes) await expect(change).toHaveAttribute("aria-hidden", "true");

    const topsOf = (row: Element, slot: string) => [
      ...new Set(
        [...row.querySelectorAll(`[data-slot="${slot}"]`)].map((part) =>
          Math.round(part.getBoundingClientRect().top),
        ),
      ),
    ];
    const rows = [...canvasElement.querySelectorAll(".grid")];
    await expect(rows).toHaveLength(6);
    for (const row of rows) {
      const hasChange = row.querySelector('[data-slot="score-ring-change"]') !== null;
      await expect(topsOf(row, "score-ring-change")).toHaveLength(hasChange ? 1 : 0);
      const labels = topsOf(row, "score-ring-label");
      await expect(labels).toHaveLength(1);
      // The line between the ring and the label is kept only where a ring of the row needs it.
      const ring = row.querySelector('[data-slot="score-ring-ring"]')!.getBoundingClientRect();
      await expect(labels[0]! - ring.bottom > 20).toBe(hasChange);
    }

    // A hidden ring keeps no line for the others, whether it stands before or after them.
    const [first, second, , last] = [
      ...rows[1]!.querySelectorAll<HTMLElement>('[data-slot="score-ring"]'),
    ];
    const label = second!.querySelector('[data-slot="score-ring-label"]')!;
    const keepsLine = () => parseFloat(getComputedStyle(label).marginTop) > 0;
    first!.hidden = true;
    await expect(keepsLine()).toBe(true);
    last!.hidden = true;
    await expect(keepsLine()).toBe(false);
    first!.hidden = false;
    await expect(keepsLine()).toBe(true);
    last!.hidden = false;
  },
};
