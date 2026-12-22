import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, fireEvent, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { MaskProvider } from "@/components/masked/mask-context";

import { InCard, Visitors } from "./story-card";
import { visitorsFarApart, visitorsWithShare } from "./story-data";
import {
  framed,
  lineOf,
  nextFrame,
  part,
  pointAt,
  pointAway,
  pointOn,
  saidOf,
  settled,
  shapeOf,
} from "./story-hands";

/**
 * What a `WorldMap` does while it first shows and when what it is given changes: other amounts,
 * none, hidden ones. Stories for the tests; the pictures are in `Components/WorldMap`.
 */
const meta = {
  title: "Components/WorldMap changes",
  parameters: { layout: "padded", visual: { viewport: { width: 930, height: 600 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** One figure and then another, by a key above it that takes no focus from the map in the tests. */
function Steps({ word, children }: { word: string; children: (step: number) => ReactNode }) {
  const [step, setStep] = useState(0);
  return (
    <div className="flex flex-col items-start gap-4">
      <Button onClick={() => setStep(step + 1)}>{word}</Button>
      {children(step)}
    </div>
  );
}

const lessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const opacityOf = (node: Element | null | undefined) =>
  node ? Number(getComputedStyle(node).opacity) : Number.NaN;

const islands = [
  [
    { code: "MT", value: 9 },
    { code: "SG", value: 5 },
  ],
  [
    { code: "MT", value: 5 },
    { code: "SG", value: 9 },
  ],
];

/** One map after another, each drawn anew: far apart, in a frame, and with a mark for the first. */
const drawn = [visitorsWithShare, visitorsFarApart, visitorsWithShare, islands[0] ?? []];

/**
 * The country the line names comes in with its own part of the world, not before it; and only the
 * first time: it stands at once when the pointer has left another.
 */
export const DrawsIn: Story = {
  name: "Draws in",
  render: () => (
    <Steps word="Neu zeichnen">
      {(step) => (
        <InCard key={step}>
          <Visitors data={drawn[step % drawn.length] ?? []} />
        </InCard>
      )}
    </Steps>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    if (lessMotion()) return;
    const named = () => canvasElement.querySelector('[data-slot="world-map-named"]');
    /** The group a country comes in with: its band's, or its mark's own. */
    const groupOf = (code: string) => {
      const shape = shapeOf(canvasElement, code);
      return shape.closest('[class~="chart-cell-in"]') ?? shape.closest("g");
    };
    /** Draws the next map; how far its named country is from its group, at the worst. */
    const apart = async (code: string, meanwhile?: (frame: number) => Promise<unknown>) => {
      await fireEvent.click(canvas.getByRole("button", { name: "Neu zeichnen" }));
      let [most, least] = [0, 1];
      for (let count = 0; count < 90; count++) {
        await nextFrame();
        await meanwhile?.(count);
        const group = opacityOf(groupOf(code));
        least = Math.min(least, group);
        // Nor is it drawn twice meanwhile, which would show more of it than of its neighbours.
        const line = named()?.querySelector('[data-part="hairline"]');
        if (group < 1 && line) await expect(getComputedStyle(line).fill).toBe("none");
        most = Math.max(most, Math.abs(opacityOf(named()) - group));
      }
      // It was looked at while the group was still coming in, and it has arrived.
      await expect(least).toBeLessThan(0.5);
      await expect(opacityOf(named())).toBe(1);
      return most;
    };

    await step("on the whole world", async () => {
      await expect(await apart(visitorsFarApart[0]?.code ?? "")).toBeLessThan(0.05);
    });
    await step("in a frame, also where the mouse has been on another meanwhile", async () => {
      const most = await apart("DE", async (frame) => {
        if (frame === 5) await pointAt(pointOn(canvasElement, "FR"));
        if (frame === 10) await pointAway(canvasElement);
      });
      await expect(most).toBeLessThan(0.05);
    });
    await step("a mark", async () => {
      await expect(await apart("MT")).toBeLessThan(0.05);
    });

    await step("and never again: it is there as soon as the mouse is gone", async () => {
      await pointAt(pointOn(canvasElement, "IT"));
      await waitFor(() => expect(lineOf(canvasElement)).toHaveTextContent(/^Italien/));
      await expect(named()).not.toBeVisible();
      await pointAway(canvasElement);
      await waitFor(() => expect(lineOf(canvasElement)).toHaveTextContent(/^Am meisten/));
      await expect(named()).toBeVisible();
      await expect(opacityOf(named())).toBe(1);
    });
  },
};

/** New amounts change a small country's colour; its mark stays where it is all the while. */
export const NewOrder: Story = {
  name: "New order",
  render: () => (
    <Steps word="Neue Zahlen">
      {(step) => (
        <InCard>
          <Visitors data={islands[step % 2] ?? []} />
        </InCard>
      )}
    </Steps>
  ),
  play: async ({ canvas, canvasElement }) => {
    const opacities = () =>
      ["MT", "SG"].flatMap((code) =>
        [...part(canvasElement, "marks").querySelectorAll(`[data-code="${code}"]`)].map((mark) => {
          let least = 1;
          for (let node: Element | null = mark; node; node = node.parentElement) {
            least = Math.min(least, opacityOf(node));
          }
          return least;
        }),
      );
    await settled(canvasElement);
    await waitFor(() => expect(Math.min(...opacities())).toBe(1));
    await fireEvent.click(canvas.getByRole("button", { name: "Neue Zahlen" }));
    await waitFor(() => expect(lineOf(canvasElement)).toHaveTextContent(/Singapur/));
    for (let count = 0; count < 30; count++) {
      await expect(Math.min(...opacities())).toBe(1);
      await nextFrame();
    }
  },
};

/** The amounts go while the map is a frame: its cut sides fade until the world has arrived. */
export const ToNone: Story = {
  name: "To none",
  render: () => (
    <Steps word="Zeitraum ohne Besuche">
      {(step) => (
        <InCard>
          <Visitors data={step === 0 ? visitorsWithShare : []} />
        </InCard>
      )}
    </Steps>
  ),
  play: async ({ canvas, canvasElement }) => {
    if (lessMotion()) return;
    const view = part(canvasElement, "view");
    /** How much each side fades, from 0 to 1. */
    const cut = () =>
      ["left", "top", "right", "bottom"].map((side) =>
        Number(getComputedStyle(view).getPropertyValue(`--cut-${side}`)),
      );
    await settled(canvasElement);
    await expect(cut()).toEqual([1, 1, 1, 1]);
    await fireEvent.click(canvas.getByRole("button", { name: "Zeitraum ohne Besuche" }));
    await waitFor(() => expect(framed(canvasElement)).toBe(false));
    const seen: number[] = [];
    for (let count = 0; count < 60; count++) {
      seen.push(Math.min(...cut()));
      await nextFrame();
    }
    // On the way from 1 to 0, with the map.
    await expect(seen.filter((each) => each > 0.05 && each < 0.95).length).toBeGreaterThan(5);
    await expect(cut()).toEqual([0, 0, 0, 0]);
  },
};

/** Amounts hidden while a country is read: no word of them stays, to the ear neither. */
export const HiddenWhileRead: Story = {
  name: "Hidden while read",
  render: () => (
    <Steps word="Werte ausblenden">
      {(step) => (
        <MaskProvider masked={step % 2 === 1}>
          <InCard>
            <Visitors data={visitorsWithShare} />
          </InCard>
        </MaskProvider>
      )}
    </Steps>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    part(canvasElement, "map").focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(saidOf(canvasElement)).toHaveTextContent(/1\.284 Besucher/));
    // By an event alone, so the keyboard stays on the map as it does with a shortcut of the page.
    await fireEvent.click(canvas.getByRole("button", { name: "Werte ausblenden" }));
    await expect(part(canvasElement, "map")).toHaveFocus();
    await expect(canvasElement).not.toHaveTextContent(/1\.284|58,2/);
    await waitFor(() =>
      expect(saidOf(canvasElement)).toHaveTextContent("Deutschland: Ausgeblendet"),
    );
  },
};

const later = [
  visitorsWithShare,
  visitorsWithShare.map((country) => (country.code === "DE" ? { ...country, value: 7 } : country)),
  visitorsWithShare.filter(({ code }) => code !== "DE"),
];

/** Other amounts while a country is read by the keys: what is heard is never the old amount. */
export const NewAmountWhileRead: Story = {
  name: "New amount while read",
  render: () => (
    <Steps word="Neue Zahlen">
      {(step) => (
        <InCard>
          <Visitors data={later[step % later.length] ?? []} />
        </InCard>
      )}
    </Steps>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const next = () => fireEvent.click(canvas.getByRole("button", { name: "Neue Zahlen" }));
    part(canvasElement, "map").focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() =>
      expect(saidOf(canvasElement)).toHaveTextContent(/^Deutschland: 1\.284 Besucher/),
    );
    await next();
    await waitFor(() =>
      expect(saidOf(canvasElement)).toHaveTextContent(/^Deutschland: 7 Besucher/),
    );
    // It has no amount any more, and the line names the one with the most.
    await next();
    await waitFor(() => expect(saidOf(canvasElement)).toBeEmptyDOMElement());
    await expect(lineOf(canvasElement)).toHaveTextContent(/^Am meisten: Österreich/);
  },
};

/** A small country at the edge of the frame, where it fades, is read on the whole world. */
export const ReadAtTheEdge: Story = {
  name: "Read at the edge",
  render: () => (
    <InCard>
      <Visitors
        data={[
          { code: "ES", value: 900 },
          { code: "LU", value: 5 },
        ]}
      />
    </InCard>
  ),
  play: async ({ canvasElement, userEvent }) => {
    part(canvasElement, "map").focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(lineOf(canvasElement)).toHaveTextContent(/^Spanien/));
    await expect(framed(canvasElement)).toBe(true);
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(lineOf(canvasElement)).toHaveTextContent(/^Luxemburg/));
    await expect(framed(canvasElement)).toBe(false);
  },
};
