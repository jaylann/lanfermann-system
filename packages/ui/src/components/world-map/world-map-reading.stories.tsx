import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, waitFor } from "storybook/test";

import { euro, InCard, Visitors } from "./story-card";
import { revenueInCurrencies, visitors } from "./story-data";
import {
  framed,
  lineOf,
  middleOf,
  pointAt,
  pointAway,
  pointOn,
  saidOf,
  settled,
  tapOn,
} from "./story-hands";
import type { WorldMapCountry } from "./types";
import { countryName, PLACES } from "./world";
import { WorldMap } from "./world-map";

/**
 * That every country can be read, whatever it has: a text and no value, no amount at all, or a
 * larger neighbour that leaves no room for its mark. Stories for the tests; the pictures are in
 * `Components/WorldMap`.
 */
const meta = {
  title: "Components/WorldMap reading",
  component: WorldMap,
  parameters: { layout: "padded", visual: { viewport: { width: 930, height: 560 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const pressed = fn();

/** A country with a text and no value is read by the keys, a mouse and a finger, and pressed. */
export const TextAlone: Story = {
  name: "Text alone",
  parameters: { visual: { viewport: { width: 390, height: 390 } } },
  render: () => (
    <InCard className="w-[22.5rem] max-w-full" title="Umsatz nach Land">
      <WorldMap
        label="Umsatz nach Land"
        data={revenueInCurrencies}
        format={euro}
        onCountryPress={pressed}
      />
    </InCard>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    pressed.mockClear();
    const line = () => lineOf(canvasElement);
    const said = () => saidOf(canvasElement);
    const swiss = revenueInCurrencies.find(({ code }) => code === "CH");
    await settled(canvasElement);

    await step("the keys reach it after every amount", async () => {
      canvas.getByRole("group", { name: /Umsatz nach Land/ }).focus();
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() =>
        expect(said()).toHaveTextContent(/^Vereinigtes Königreich: 1\.830,00 £$/),
      );
      await userEvent.keyboard("{End}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Liechtenstein: 48,00 CHF$/));
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Schweiz: 512,50 CHF$/));
      await expect(line()).toHaveTextContent(/^Schweiz· 512,50 CHF$/);
      await userEvent.keyboard("{ArrowLeft}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Belgien:/));
      await userEvent.keyboard("{ArrowRight}{Enter}");
      await expect(pressed).toHaveBeenLastCalledWith(swiss);
      await userEvent.keyboard("{Escape}");
    });

    await step("a tap on it says it, not a neighbour with a value", async () => {
      await tapOn(pointOn(canvasElement, "CH"));
      await waitFor(() => expect(line()).toHaveTextContent(/^Schweiz· 512,50 CHF$/));
      await tapOn(middleOf(canvasElement, "LI"));
      await waitFor(() => expect(line()).toHaveTextContent(/^Liechtenstein· 48,00 CHF$/));
      await fireEvent.pointerDown(document.body, { pointerType: "touch" });
    });

    await step("and a click is told to the page", async () => {
      const at = pointOn(canvasElement, "CH");
      pressed.mockClear();
      const country = document.elementFromPoint(at.clientX, at.clientY);
      if (!country) throw new Error("Switzerland is not there.");
      await fireEvent.pointerDown(country, { ...at, pointerType: "mouse" });
      await fireEvent.click(country, at);
      await expect(pressed).toHaveBeenCalledExactlyOnceWith(swiss);
    });
  },
};

/** All but France, whose neighbours are small on a phone. */
const withoutFrance = visitors.filter(({ code }) => code !== "FR");

/** A tap in the middle of a country without an amount says that it has none. */
export const TapWithoutAmount: Story = {
  name: "Tap without an amount",
  parameters: { visual: { viewport: { width: 390, height: 780 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      {["w-[22.5rem]", "w-[18rem]"].map((width) => (
        <InCard key={width} className={`${width} max-w-full`}>
          <Visitors data={withoutFrance} names={{ BE: "Königreich Belgien" }} />
        </InCard>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const map of canvasElement.querySelectorAll('[data-slot="world-map"]')) {
      await settled(map);
      await expect(framed(map)).toBe(true);
      await tapOn(middleOf(map, "FR"));
      await waitFor(() => expect(lineOf(map)).toHaveTextContent(/^Frankreich· 0 Besucher$/));
      await tapOn(middleOf(map, "BE"));
      await waitFor(() => expect(lineOf(map)).toHaveTextContent(/^Königreich Belgien· 22/));
      // On the mark of a small one, and right beside it on land that has nothing.
      const small = middleOf(map, "LU");
      await tapOn(small);
      await waitFor(() => expect(lineOf(map)).toHaveTextContent(/^Luxemburg· 24/));
      await tapOn(middleOf(map, "FR"));
      await tapOn({ clientX: small.clientX - 5, clientY: small.clientY + 2 });
      await waitFor(() => expect(lineOf(map)).toHaveTextContent(/^Luxemburg· 24/));
      // A finger beside an island means it.
      const island = middleOf(map, "MT");
      const box = map.querySelector('[data-slot="world-map-view"]')?.getBoundingClientRect();
      if (box && island.clientY + 12 < box.bottom) {
        await tapOn({ clientX: island.clientX, clientY: island.clientY + 12 });
        await waitFor(() => expect(lineOf(map)).toHaveTextContent(/^Malta· 2/));
      }
    }
  },
};

/** The country the line above names. */
const read = (map: ParentNode) => lineOf(map).textContent?.split("·")[0];

/** An amount for every country, as `weight` says from how large it is drawn. */
const everyBy = (weight: (side: number) => number): readonly WorldMapCountry[] =>
  [...PLACES.values()].map(({ code, side, at: [x] }) => ({
    code,
    value: weight(side + 0.1) + x / 1e6,
  }));
/** Every small country has a neighbour that brings more, and then every large one a small one. */
const LARGE_FIRST = everyBy((side) => side);
const SMALL_FIRST = everyBy((side) => 1 / side);

/**
 * A mouse reads every country there is on a map that cannot zoom, at whole px: the ones whose mark a
 * larger neighbour holds back (Liechtenstein beside Switzerland), and the ones that lie under a
 * mark (Switzerland under Liechtenstein's).
 */
export const EveryOneFound: Story = {
  name: "Every one found",
  parameters: { visual: { viewport: { width: 930, height: 1100 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {[LARGE_FIRST, SMALL_FIRST].map((data, index) => (
        <div key={index} className="w-204">
          <Visitors data={data} drawIn={false} onCountryPress={pressed} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    for (const map of canvasElement.querySelectorAll('[data-slot="world-map"]')) {
      await expect(framed(map)).toBe(false);
      const missed: string[] = [];
      for (const { code, whole } of PLACES.values()) {
        const name = countryName(code, "de-DE");
        const middle = middleOf(map, code);
        const reach = Math.ceil(Math.max(whole[2] - whole[0], whole[3] - whole[1]) / 2) + 5;
        // From its middle outwards, coming from outside the map each time.
        const steps = Array.from({ length: (2 * reach + 1) ** 2 }, (_, index) => ({
          right: (index % (2 * reach + 1)) - reach,
          down: Math.floor(index / (2 * reach + 1)) - reach,
        })).sort((a, b) => Math.hypot(a.right, a.down) - Math.hypot(b.right, b.down));
        let found = false;
        for (const { right, down } of steps) {
          await pointAt({
            clientX: Math.round(middle.clientX) + right,
            clientY: Math.round(middle.clientY) + down,
          });
          if (read(map) === name) {
            found = true;
            break;
          }
        }
        if (!found) missed.push(code);
        await pointAway(map);
      }
      await expect(missed).toEqual([]);
    }

    await step("a click is on the one that is read, not on the mark over it", async () => {
      const [first, second] = canvasElement.querySelectorAll('[data-slot="world-map"]');
      for (const [map, code] of [
        [first, "LI"],
        [second, "CH"],
      ] as const) {
        if (!map) throw new Error("The map is not there.");
        const { clientX, clientY } = middleOf(map, code);
        await pointAt({ clientX, clientY });
        await expect(read(map)).toBe(countryName(code, "de-DE"));
        pressed.mockClear();
        const top = document.elementFromPoint(clientX, clientY);
        if (!top) throw new Error(`${code} is not there.`);
        await fireEvent.pointerDown(top, { clientX, clientY, pointerType: "mouse" });
        await fireEvent.click(top, { clientX, clientY });
        await expect(pressed).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ code }));
        await pointAway(map);
      }
    });
  },
};
