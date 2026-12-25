import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { formatDuration } from "@/lib/format";

import {
  blood,
  bloodWords,
  calls,
  calm,
  degrees,
  delivery,
  hard,
  labs,
  millimetres,
  onlyNorth,
  parts,
  rooms,
  roomWords,
} from "./story-data";
import { WithinLimits, type WithinLimitsItem } from "./within-limits";

const meta = {
  title: "Components/WithinLimits",
  component: WithinLimits,
  parameters: { layout: "padded", visual: { viewport: { width: 760, height: 480 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const Sheet = ({
  title,
  width = "w-[45rem]",
  children,
}: {
  title: string;
  width?: string;
  children: ReactNode;
}) => (
  <Card className={`${width} max-w-full`}>
    <CardBar>
      <Heading level={2} size="label">
        {title}
      </Heading>
    </CardBar>
    <div className="p-5">{children}</div>
  </Card>
);

const deliverySources = ["Erwartet", "Erreicht"] as const;

/** Five values without a unit in common, each as it was expected and as it came. */
export const Default: Story = {
  render: () => (
    <Sheet title="Lieferdienst im Oktober">
      <WithinLimits
        aria-label="Lieferdienst im Oktober"
        data={delivery}
        sources={deliverySources}
        words={{ missing: "nicht erfasst" }}
      />
    </Sheet>
  ),
};

/** Values that can be too low and too high, one far past its limit, some with one limit only. */
export const Ranges: Story = {
  parameters: { visual: { viewport: { width: 760, height: 1100 } } },
  render: () => (
    <Sheet title="Blutwerte vom 3. November">
      <WithinLimits
        aria-label="Blutwerte vom 3. November"
        data={blood}
        sources={["Labor Nord", "Labor Süd"]}
        words={bloodWords}
      />
    </Sheet>
  ),
};

/** A range with a stretch on either side that is only a little off, through nought. */
export const RangesWithAMiddle: Story = {
  name: "Ranges with a middle",
  render: () => (
    <Sheet title="Temperaturen in der Nacht">
      <WithinLimits
        aria-label="Temperaturen in der Nacht"
        data={rooms}
        sources={["Geplant", "Gemessen"]}
        format={degrees}
        words={roomWords}
      />
    </Sheet>
  ),
};

/** Every state a row can be in. */
export const States: Story = {
  parameters: { visual: { viewport: { width: 760, height: 760 } } },
  render: () => (
    <Sheet title="Was sein kann">
      <WithinLimits aria-label="Was sein kann" data={hard} sources={["Geplant", "Gezählt"]} />
    </Sheet>
  ),
};

const labSources = ["Labor Nord", "Labor Süd"] as const;

/**
 * Each source says for itself why it has no figure (`missing`), and a figure that was measured in
 * another way than the limits were made for stands there with its reason, neither judged nor drawn
 * (`unrated`). The other source's figure keeps its verdict.
 */
export const PerSource: Story = {
  name: "Per source",
  parameters: { visual: { viewport: { width: 760, height: 520 } } },
  render: () => (
    <Sheet title="Blutwerte vom 3. November">
      <WithinLimits
        aria-label="Blutwerte vom 3. November"
        data={labs}
        sources={labSources}
        words={bloodWords}
      />
    </Sheet>
  ),
};

/** The same on a phone, in both forms: a reason breaks before the names of the rows do. */
export const PerSourcePhone: Story = {
  name: "Per source, phone",
  parameters: { visual: { viewport: { width: 390, height: 1200 } } },
  render: () => (
    <div className="flex flex-col gap-5">
      {(["default", "compact"] as const).map((variant) => (
        <Sheet key={variant} title="Blutwerte vom 3. November">
          <WithinLimits
            aria-label={`Blutwerte, ${variant}`}
            data={labs}
            sources={labSources}
            words={bloodWords}
            variant={variant}
          />
        </Sheet>
      ))}
    </div>
  ),
};

/**
 * A list of one source under one of two: with `mark="ring"` the first source stays the ring where it
 * stands alone, also where a figure still counts.
 */
export const OneSource: Story = {
  name: "One source",
  parameters: { visual: { viewport: { width: 760, height: 640 } } },
  render: () => (
    <div className="flex flex-col gap-5">
      <Sheet title="Blutwerte aus beiden Laboren">
        <WithinLimits
          aria-label="Blutwerte aus beiden Laboren"
          data={labs.slice(0, 2)}
          sources={labSources}
          words={bloodWords}
        />
      </Sheet>
      <Sheet title="Nur aus dem Labor Nord">
        <WithinLimits
          aria-label="Nur aus dem Labor Nord"
          data={onlyNorth}
          mark="ring"
          words={bloodWords}
        />
      </Sheet>
    </div>
  ),
};

/** Nothing leaves the band, so nothing has a colour. */
export const AllGood: Story = {
  name: "All good",
  render: () => (
    <Sheet title="Lieferdienst, alles gut">
      <WithinLimits aria-label="Lieferdienst, alles gut" data={calm} sources={deliverySources} />
    </Sheet>
  ),
};

const wait = {
  name: "Wartezeit",
  value: 70,
  limits: { good: { to: 45 }, fair: { to: 90 } },
  format: { style: "unit", unit: "second", unitDisplay: "narrow" },
} as const;

/** One value alone, from one source and from two. */
export const OneRow: Story = {
  name: "One row",
  render: () => (
    <div className="flex flex-col gap-5">
      <Sheet title="Aufzug in Haus 3">
        <WithinLimits aria-label="Aufzug in Haus 3" data={[wait]} />
      </Sheet>
      <Sheet title="Aufzug in Haus 4">
        <WithinLimits
          aria-label="Aufzug in Haus 4"
          data={[{ ...wait, other: 30 }]}
          sources={["Geplant", "Gemessen"]}
        />
      </Sheet>
    </div>
  ),
};

/** On a phone: each row keeps its own piece of the band. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1500 } } },
  render: () => (
    <div className="flex flex-col gap-5">
      <Sheet title="Lieferdienst im Oktober">
        <WithinLimits
          aria-label="Lieferdienst im Oktober"
          data={delivery}
          sources={deliverySources}
          words={{ missing: "nicht erfasst" }}
        />
      </Sheet>
      <Sheet title="Blutwerte vom 3. November">
        <WithinLimits
          aria-label="Blutwerte vom 3. November"
          data={blood.slice(1, 6)}
          sources={["Labor Nord", "Labor Süd"]}
          words={bloodWords}
        />
      </Sheet>
    </div>
  ),
};

const linked: WithinLimitsItem[] = delivery.map((item) => ({
  ...item,
  href: `#${item.name.toLowerCase().replaceAll(" ", "-")}`,
}));

/** Each row leads to what stands behind it: the whole row is the link. */
export const Linked: Story = {
  parameters: { visual: { target: '[data-slot="within-limits-item"]:nth-child(3) a' } },
  render: () => (
    <Sheet title="Lieferdienst im Oktober">
      <WithinLimits
        aria-label="Lieferdienst im Oktober"
        data={linked}
        sources={deliverySources}
        words={{ missing: "nicht erfasst" }}
      />
    </Sheet>
  ),
};

/** The figures and the limits are hidden; where each value stands is not. */
export const Masked: Story = {
  render: () => (
    <Sheet title="Lieferdienst im Oktober">
      <WithinLimits
        aria-label="Lieferdienst im Oktober"
        data={delivery}
        sources={deliverySources}
        words={{ missing: "nicht erfasst" }}
        masked
      />
    </Sheet>
  ),
};

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

/** Amounts too long for their column leave their unit to the figures, then their word. */
export const LongAmounts: Story = {
  name: "Long amounts",
  render: () => (
    <Sheet title="Ausgaben je Bereich">
      <WithinLimits
        aria-label="Ausgaben je Bereich"
        format={euro}
        sources={["Haushalt", "Ausgegeben"]}
        data={[
          {
            name: "Straßen und Brücken",
            other: 2_350_000,
            value: 2_915_000,
            limits: { good: { to: 2_400_000 }, fair: { to: 2_800_000 } },
          },
          {
            name: "Schulen",
            other: 780_000,
            value: 803_500,
            limits: { good: { to: 800_000 }, fair: { to: 850_000 } },
          },
          {
            name: "Rücklage",
            other: 640_000,
            value: 655_000,
            limits: { good: { from: 600_000 }, fair: { from: 450_000 } },
          },
        ]}
      />
    </Sheet>
  ),
};

/**
 * `variant="compact"`, for a pane: each row says where good is under its name, beside the verdict,
 * and keeps its marks. With two sources and with one.
 */
export const Compact: Story = {
  parameters: { visual: { viewport: { width: 400, height: 1000 } } },
  render: () => (
    <div className="flex flex-col gap-5">
      <Sheet title="Lieferdienst im Oktober" width="w-[22.5rem]">
        <WithinLimits
          aria-label="Lieferdienst im Oktober"
          data={delivery}
          sources={deliverySources}
          words={{ missing: "nicht erfasst" }}
          variant="compact"
        />
      </Sheet>
      <Sheet title="Temperaturen in der Nacht" width="w-[22.5rem]">
        <WithinLimits
          aria-label="Temperaturen in der Nacht"
          data={rooms}
          format={degrees}
          words={roomWords}
          variant="compact"
        />
      </Sheet>
    </div>
  ),
};

/** Compact where the pane has room for the plot beside the names: the same table, closer. */
export const CompactWide: Story = {
  name: "Compact, wide",
  render: () => (
    <Sheet title="Lieferdienst im Oktober">
      <WithinLimits
        aria-label="Lieferdienst im Oktober"
        data={delivery}
        sources={deliverySources}
        words={{ missing: "nicht erfasst" }}
        variant="compact"
      />
    </Sheet>
  ),
};

/** Units `Intl` writes otherwise: a function writes every amount, here the kit's `formatDuration`. */
export const Durations: Story = {
  render: () => (
    <Sheet title="Telefondienst der Praxis">
      <WithinLimits
        aria-label="Telefondienst der Praxis"
        data={calls}
        sources={["Im Mai", "Im Juni"]}
        format={formatDuration}
      />
    </Sheet>
  ),
};

/** Rounded, 25,104 mm would read as the limit it is past: such a figure keeps its decimals. */
export const JustPastALimit: Story = {
  name: "Just past a limit",
  render: () => (
    <Sheet title="Maße nach der Zeichnung">
      <WithinLimits
        aria-label="Maße nach der Zeichnung"
        data={parts}
        sources={["Erste Messung", "Zweite Messung"]}
        format={millimetres}
        words={{ over: "zu groß", under: "zu klein" }}
      />
    </Sheet>
  ),
};

const longSources = ["Durchschnitt im Vorjahr", "Seit dem Umbau"] as const;

/** Long names of the sources break before the names of the rows do. */
export const LongSources: Story = {
  name: "Long sources",
  parameters: { visual: { viewport: { width: 760, height: 1165 } } },
  render: () => (
    <div className="flex flex-col gap-5" lang="de">
      <Sheet title="Lieferdienst, nebeneinander" width="w-[42.5rem]">
        <WithinLimits
          aria-label="Lieferdienst, nebeneinander"
          data={delivery}
          sources={longSources}
          words={{ missing: "nicht erfasst" }}
        />
      </Sheet>
      <Sheet title="Lieferdienst, schmal" width="w-[22.5rem]">
        <WithinLimits
          aria-label="Lieferdienst, schmal"
          data={delivery}
          sources={longSources}
          words={{ missing: "nicht erfasst" }}
        />
      </Sheet>
    </div>
  ),
};

/** Another month: the marks glide to where they now stand, and take the colour of it. */
export const Changing: Story = {
  parameters: {
    visual: {
      viewport: { width: 760, height: 540 },
      motion: [{ name: "month", click: '[data-step="month"]' }],
    },
  },
  render: function Render() {
    const [isCalm, setIsCalm] = useState(false);
    return (
      <div className="flex flex-col items-start gap-5">
        <Sheet title={isCalm ? "Lieferdienst im November" : "Lieferdienst im Oktober"}>
          <WithinLimits
            aria-label="Lieferdienst"
            data={isCalm ? calm : delivery}
            sources={deliverySources}
            words={{ missing: "nicht erfasst" }}
          />
        </Sheet>
        <Button variant="secondary" data-step="month" onClick={() => setIsCalm(!isCalm)}>
          Anderer Monat
        </Button>
      </div>
    );
  },
};

/** As a test: each row leads somewhere by its name, and the press lands anywhere in it. */
export const Keyboard: Story = {
  render: Linked.render,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const list = canvas.getByRole("list", { name: "Lieferdienst im Oktober" });
    await step("Tab walks the rows, each named by what is measured", async () => {
      await userEvent.tab();
      await expect(within(list).getByRole("link", { name: "Antwort auf Anfragen" })).toHaveFocus();
      await userEvent.tab();
      await expect(within(list).getByRole("link", { name: "Pünktlich zugestellt" })).toHaveFocus();
    });
    await step("Under the pointer at a row's figure or mark is that row's link", async () => {
      const row = within(list).getByRole("link", { name: "Schäden je Tausend" }).closest("li")!;
      const plot = row.querySelector('[data-slot="within-limits-plot"]')!;
      for (const part of [within(row).getByText("11"), plot]) {
        const box = part.getBoundingClientRect();
        const under = canvasElement.ownerDocument.elementFromPoint(box.x + 2, box.y + 8);
        await expect(under?.closest("a")).toBe(within(row).getByRole("link"));
      }
    });
    await step("A row says its limits, its figures and what is wrong with them", async () => {
      const row = within(list).getByRole("link", { name: "Pünktlich zugestellt" }).closest("li")!;
      const said = [...row.childNodes]
        .filter((node) => !(node instanceof HTMLElement && node.ariaHidden === "true"))
        .map((node) => node.textContent)
        .join("")
        .replaceAll("\u00a0", " ");
      await expect(said).toBe(
        "Pünktlich zugestellt, gut ab 94 %, schlecht unter 88 %. Erwartet: 98 %, gut; Erreicht: 90,5 %, mittel",
      );
    });
  },
};

/** As a test: in a box that scrolls (a drawer, a pane) each mark stays before its word. */
export const Scrolled: Story = {
  render: () => (
    <section aria-label="Labor" tabIndex={0} className="h-60 w-80 overflow-y-auto">
      <div className="h-48" />
      <WithinLimits
        aria-label="Blutwerte vom 3. November"
        data={labs}
        sources={labSources}
        words={bloodWords}
        variant="compact"
      />
      <div className="h-48" />
    </section>
  ),
  play: async ({ canvas, canvasElement }) => {
    const box = canvas.getByRole("region", { name: "Labor" });
    // The mark before each source's name, and before each reason, which its row holds as well.
    const parts = '[data-slot="within-limits-source"], [data-slot="within-limits-unrated"]';
    const words = [...canvasElement.querySelectorAll<HTMLElement>(parts)].filter(
      (part) => part.getClientRects().length > 0,
    );
    await expect(words).toHaveLength(4);
    const offsets = () =>
      words.map((word) => {
        const mark = word.querySelector("svg, [aria-hidden], .rounded-full")!;
        return Math.round(mark.getBoundingClientRect().y - word.getBoundingClientRect().y);
      });
    const before = offsets();
    box.scrollTop = 120;
    await expect(box.scrollTop).toBe(120);
    await expect(offsets()).toEqual(before);
  },
};

/** Ranges whose limits a function writes: nobody can shorten those. */
const trips: WithinLimitsItem[] = [
  {
    name: "Rundfahrt",
    other: 7200,
    value: 10_500,
    limits: { good: { from: 5400, to: 8100 }, fair: { from: 4500, to: 9900 } },
  },
  { name: "Pause", other: 1500, value: 1320, limits: { good: { from: 1200, to: 2100 } } },
];

const stocks: WithinLimitsItem[] = [
  {
    name: "Warenlager",
    other: 2_250_000,
    value: 3_120_000,
    limits: {
      good: { from: 1_900_000, to: 2_600_000 },
      fair: { from: 1_600_000, to: 2_900_000 },
    },
  },
  {
    name: "Ersatzteile",
    other: 410_000,
    value: 395_000,
    limits: { good: { from: 350_000 }, fair: { from: 300_000 } },
  },
  {
    name: "Verpackung",
    other: 72_000,
    value: 118_000,
    limits: { good: { from: 60_000, to: 90_000 } },
  },
];

/** One value just past a limit, with a unit of its own: what every kind of row says when narrow. */
const kinds: WithinLimitsItem[] = [
  ...delivery,
  { name: "Lagerung", other: 6, value: 7.504, limits: { good: { to: 7.5 }, fair: { to: 12.5 } } },
  {
    name: "Umlagerung",
    other: 40,
    value: 130,
    limits: { good: { to: 120 } },
    format: (n) => `${n} Min.`,
  },
  {
    name: "Rückläufer",
    other: 0.05,
    value: 0.02,
    limits: { good: { from: 0.045 } },
    format: { style: "percent", maximumFractionDigits: 1 },
  },
];

/** As a test: nothing leaves its box and no two words meet, at every width a list is given. */
export const Narrowing: Story = {
  parameters: { visual: { skip: true } },
  render: () => (
    <div className="flex flex-col gap-5">
      {[248, 260, 280, 300, 320, 330, 345, 390, 520, 640, 700, 960].map((width) => (
        <div key={width} style={{ width }} lang="de" className="flex flex-col gap-5">
          <WithinLimits
            aria-label={`Zustände bei ${width}`}
            data={hard}
            sources={["Geplant", "Gezählt"]}
          />
          <WithinLimits
            aria-label={`Temperaturen bei ${width}`}
            data={rooms}
            sources={["Geplant", "Gemessen"]}
            format={degrees}
            words={roomWords}
          />
          <WithinLimits
            aria-label={`Blutwerte bei ${width}`}
            data={blood}
            sources={["Labor Nord", "Labor Süd"]}
            words={bloodWords}
          />
          <WithinLimits
            aria-label={`Bestände bei ${width}`}
            data={stocks}
            sources={["Geplant", "Gezählt"]}
            format={euro}
          />
          {[calls, trips].map((data, index) => (
            <WithinLimits
              key={index}
              aria-label={`Dauern ${index} bei ${width}`}
              data={data}
              sources={["Geplant", "Gemessen"]}
              format={formatDuration}
            />
          ))}
          <WithinLimits
            aria-label={`Lieferdienst bei ${width}`}
            data={kinds}
            sources={longSources}
          />
          {[hard, blood, kinds].map((data, index) => (
            <WithinLimits
              key={index}
              aria-label={`Eng ${index} bei ${width}`}
              data={data}
              sources={["Geplant", "Gezählt"]}
              variant="compact"
            />
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const text = (box: Element) => {
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      const found: { words: string; rect: DOMRect }[] = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim() || node.parentElement?.closest(".sr-only")) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          if (rect.width > 1) found.push({ words: node.textContent, rect });
        }
      }
      return found;
    };
    const faults: string[] = [];
    /** Whether a word is torn: it stands on two lines, though it has room on one. */
    const torn = (box: Element) => {
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement!;
        // With a hyphen it is broken, and may be.
        if (parent.closest(".sr-only, span[aria-hidden]")) continue;
        if (getComputedStyle(parent).hyphens === "auto") continue;
        for (const { index, 0: word } of node.textContent!.matchAll(/[\p{L}\d]+/gu)) {
          range.setStart(node, index);
          range.setEnd(node, index + word.length);
          if (range.getClientRects().length > 1) return word;
        }
      }
      return null;
    };
    for (const list of canvasElement.querySelectorAll('[data-slot="within-limits"]')) {
      const name = list.querySelector("ul")!.ariaLabel;
      const box = list.getBoundingClientRect();
      if (list.scrollWidth > list.clientWidth) faults.push(`${name}: scrolls sideways`);
      // „Durchschnittliche“ alone is wider than the least a name is given.
      const whole = /^(Lieferdienst|Langer Grund)/.test(name ?? "")
        ? '[data-slot="within-limits-source"], [data-slot="within-limits-name"]'
        : '[data-slot="within-limits-source"]';
      for (const box of list.querySelectorAll(whole)) {
        const word = torn(box);
        if (word) faults.push(`${name}: „${word}“ is torn`);
      }
      for (const tick of list.querySelectorAll('[data-slot="within-limits-tick"]')) {
        const said = text(tick.nextElementSibling!);
        if (said.length === 0) continue;
        const line = tick.getBoundingClientRect().left;
        const from = Math.min(...said.map(({ rect }) => rect.left));
        const to = Math.max(...said.map(({ rect }) => rect.right));
        // They begin at their tick, end at it or stand centred; a px is what a guess may be off by.
        if (from < line - 1.5 && to > line + 1.5 && Math.abs((from + to) / 2 - line) > 1.5) {
          faults.push(`${name}: „${said.map(({ words }) => words).join("")}“ lies across its tick`);
        }
      }
      for (const row of list.querySelectorAll("li")) {
        const words = text(row);
        for (const [index, one] of words.entries()) {
          if (one.rect.left < box.left - 0.5 || one.rect.right > box.right + 0.5) {
            faults.push(`${name}: „${one.words}“ leaves the list`);
          }
          for (const next of words.slice(index + 1)) {
            const across =
              Math.min(one.rect.right, next.rect.right) - Math.max(one.rect.left, next.rect.left);
            const down =
              Math.min(one.rect.bottom, next.rect.bottom) - Math.max(one.rect.top, next.rect.top);
            if (across > 0.5 && down > 4) {
              faults.push(`${name}: „${one.words}“ lies on „${next.words}“`);
            }
          }
        }
      }
    }
    await expect(faults).toEqual([]);
  },
};

/** As a test: the same with a word per source, a reason under a figure, and one source alone. */
export const NarrowingPerSource: Story = {
  name: "Narrowing, per source",
  parameters: { visual: { skip: true } },
  render: () => (
    <div className="flex flex-col gap-5">
      {[248, 280, 318, 345, 390, 520, 640, 700, 960].map((width) => (
        <div key={width} style={{ width }} lang="de" className="flex flex-col gap-5">
          {(["default", "compact"] as const).map((variant) => (
            <WithinLimits
              key={variant}
              aria-label={`Je Labor, ${variant} bei ${width}`}
              data={labs}
              sources={labSources}
              variant={variant}
            />
          ))}
          <WithinLimits aria-label={`Ein Labor bei ${width}`} data={onlyNorth} mark="ring" />
        </div>
      ))}
      {/* A reason longer than its column, with soft hyphens and without: it gives way, not the names. */}
      {[280, 310, 340, 390, 600, 640, 660, 680, 700, 760, 960].map((width) => (
        <div key={width} style={{ width }} lang="de" className="flex flex-col gap-5">
          {["Normalbereichsabweichung", "Normal\u00ADbereichs\u00ADabweichung am Morgen"].map(
            (reason, index) => (
              <WithinLimits
                key={index}
                aria-label={`Langer Grund ${index} bei ${width}`}
                data={labs.map((item) => ({ ...item, unrated: item.unrated && reason }))}
                sources={labSources}
                variant={index === 0 ? "default" : "compact"}
              />
            ),
          )}
        </div>
      ))}
    </div>
  ),
  play: Narrowing.play,
};
