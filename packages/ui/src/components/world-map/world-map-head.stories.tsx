import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";

import { euro, Visitors } from "./story-card";
import { visitorsWithShare } from "./story-data";
import { lineOf, nextFrame, part } from "./story-hands";
import type { WorldMapCountry } from "./types";
import { WorldMap } from "./world-map";

/**
 * The head of a `WorldMap`: its line, its key and its scale, in one row from 32rem on. Stories for
 * the tests; the pictures are in `Components/WorldMap`.
 */
const meta = {
  title: "Components/WorldMap head",
  component: WorldMap,
  parameters: { layout: "padded", visual: { viewport: { width: 960, height: 900 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** Where the head turns: into one row at 512px, and at 672px the scale has its words again. */
const WIDTHS = [350, 511, 512, 530, 671, 672, 816];

const legendOf = (root: ParentNode) => {
  const legend = root.querySelector<HTMLElement>('[data-slot="heat-legend"]');
  if (!legend) throw new Error("The map has no scale.");
  return legend;
};
const keyOf = (root: ParentNode) => part(root, "head").querySelector("button");
/** The part of the key's two words that shows. */
const wordOf = (root: ParentNode) =>
  [...(keyOf(root)?.querySelectorAll("svg + span") ?? [])].find((word) =>
    word.checkVisibility({ visibilityProperty: true }),
  );
const middle = (element: Element) => {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
};

function Arriving() {
  const [here, setHere] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <Button size="sm" className="self-start" onClick={() => setHere(true)}>
        Zahlen laden
      </Button>
      {WIDTHS.map((width) => (
        <div key={width} style={{ width }} data-width={width}>
          <Visitors
            data={here ? visitorsWithShare : []}
            label={`Besucher nach Land bei ${width} px`}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * One row from 512px on, decided by the width alone: when the amounts arrive, and the key with them,
 * neither the scale nor the map moves. Between 512 and 672px the scale stands without its words.
 */
export const OneRow: Story = {
  name: "One row, and nothing jumps",
  render: () => <Arriving />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await document.fonts.ready;
    const boxes = [...canvasElement.querySelectorAll<HTMLElement>("[data-width]")];
    const places = () =>
      boxes.map((box) => {
        const { left, top, height } = box.getBoundingClientRect();
        return [
          height,
          ...[legendOf(box), part(box, "map")].flatMap((each) => {
            const at = each.getBoundingClientRect();
            return [at.left - left, at.top - top, at.width, at.height];
          }),
        ].map((each) => Math.round(each * 10) / 10);
      });
    const before = places();
    for (const box of boxes) await expect(keyOf(box)).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Zahlen laden" }));
    await waitFor(() => expect(lineOf(boxes[0]!)).toHaveTextContent(/Deutschland/));
    await nextFrame();
    await step("nothing jumps", () => expect(places()).toEqual(before));

    for (const box of boxes) {
      const width = Number(box.dataset.width);
      await step(`${width} px`, async () => {
        const [line, legend, key] = [lineOf(box), legendOf(box), keyOf(box)!];
        const [, atLegend, atKey] = [line, legend, key].map((each) => each.getBoundingClientRect());
        const right = box.getBoundingClientRect().right;
        const labels = [...legend.querySelectorAll('[data-slot="heat-legend-label"]')];
        await expect(labels).toHaveLength(2);
        const worded = width < 512 || width >= 672;
        for (const label of labels) await expect(label.checkVisibility()).toBe(worded);
        if (width < 512) {
          await expect(middle(legend)).toBeGreaterThan(middle(line) + 20);
          return;
        }
        // One row, and the scale at its end.
        for (const each of [legend, key])
          await expect(Math.abs(middle(each) - middle(line))).toBeLessThanOrEqual(1);
        await expect(Math.abs(atLegend!.right - right)).toBeLessThanOrEqual(0.5);
        await expect(atKey!.right).toBeLessThan(atLegend!.left);
        // „Ganze Welt“ and „Weniger“ would read as one run of words any closer.
        const word = wordOf(box)!.getBoundingClientRect();
        await expect(atLegend!.left - word.right).toBeGreaterThanOrEqual(worded ? 30 : 22);
        // What the line keeps: the country and its amount whole, and at 672px its unit as well.
        await expect(line.clientWidth).toBeGreaterThanOrEqual(width === 672 ? 343 : 290);
        await expect(line.scrollWidth).toBeLessThanOrEqual(line.clientWidth);
      });
    }
  },
};

/** The longest name there is brings nearly everything, so the map is framed and has its key. */
const longest: readonly WorldMapCountry[] = [
  { code: "GS", value: 1234567.89, detail: "78,4 %" },
  { code: "AR", value: 120344.12, detail: "7,6 %" },
  { code: "DE", value: 98120, detail: "6,2 %" },
];

/** The longest name with an amount in cents: the name is cut, the amount never, also when hidden. */
export const LongestName: Story = {
  name: "Longest name in one row",
  render: () => (
    <div className="flex flex-col gap-6">
      {[512, 530, 672].flatMap((width) =>
        [false, true].map((masked) => (
          <div key={`${width} ${masked}`} style={{ width }} data-width={`${width} ${masked}`}>
            <WorldMap
              label={`Umsatz nach Land bei ${width} px${masked ? ", ausgeblendet" : ""}`}
              data={longest}
              format={euro}
              masked={masked}
              scaleLabels={["Wenig Umsatz", "Viel Umsatz"]}
            />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const box of canvasElement.querySelectorAll<HTMLElement>("[data-width]")) {
      const line = lineOf(box);
      await expect(keyOf(box)).toBeVisible();
      const amount = line.lastElementChild!.firstElementChild!.getBoundingClientRect();
      await expect(amount.width).toBeGreaterThan(20);
      await expect(amount.right, box.dataset.width).toBeLessThanOrEqual(
        line.getBoundingClientRect().right + 0.5,
      );
      // The page's own words at the scale's ends give way as the kit's do.
      const wide = box.dataset.width!.startsWith("672");
      for (const label of legendOf(box).querySelectorAll('[data-slot="heat-legend-label"]'))
        await expect(label.checkVisibility()).toBe(wide);
      await expect(Math.abs(middle(legendOf(box)) - middle(line))).toBeLessThanOrEqual(1);
    }
  },
};

/** Beside a long text of the page's own „Am meisten“ gives way, so the name and the text both show. */
export const LongText: Story = {
  name: "Long text in one row",
  render: () => (
    <div className="flex flex-col gap-6">
      {[512, 816].map((width) => (
        <div key={width} style={{ width }} data-width={width}>
          <Visitors
            label={`Besucher nach Land bei ${width} px`}
            data={[
              { code: "DE", value: 3000, text: "zwischen 1.000 und 5.000 Besucher" },
              { code: "AT", value: 40 },
            ]}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const box of canvasElement.querySelectorAll<HTMLElement>("[data-width]")) {
      const [, words, amount] = lineOf(box).children;
      const [first, name] = [...words!.children].map((each) => each.getBoundingClientRect());
      await expect(first!.width > 0, box.dataset.width).toBe(box.dataset.width === "816");
      await expect(name!.width).toBeGreaterThan(30);
      await expect(name!.right).toBeLessThanOrEqual(amount!.getBoundingClientRect().left);
    }
  },
};
