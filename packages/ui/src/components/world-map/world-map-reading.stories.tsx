import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, waitFor } from "storybook/test";

import { euro, InCard, Visitors } from "./story-card";
import { revenueInCurrencies, visitors } from "./story-data";
import {
  framed,
  lineOf,
  middleOf,
  part,
  pointAt,
  pointAway,
  pointOn,
  saidOf,
  settled,
  tapOn,
} from "./story-hands";
import type { WorldMapCountry } from "./types";
import { countryName, PLACES, underAMark } from "./world";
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
      await waitFor(() => expect(said()).toHaveTextContent(/^UK: 1\.830,00 £$/));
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
      await tapOn({ clientX: small.clientX - 4, clientY: small.clientY });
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
/** Every small country has a neighbour that brings more. */
const LARGE_FIRST = everyBy((side) => side);
/** Every small country brings more than the large ones around it. */
const SMALL_FIRST = everyBy((side) => 1 / side);

/**
 * Which of the countries a mouse does not find near their place, coming from outside the map each
 * time. By half px, as a screen with two dots to a px reports them: of the four islands around
 * Saint Martin each has less than one there.
 */
async function missedOn(map: ParentNode, codes: readonly string[]): Promise<string[]> {
  const reach = 12;
  const wide = 2 * reach + 1;
  const steps = Array.from({ length: wide ** 2 }, (_, index) => ({
    right: ((index % wide) - reach) / 2,
    down: (Math.floor(index / wide) - reach) / 2,
  })).sort((a, b) => Math.hypot(a.right, a.down) - Math.hypot(b.right, b.down));
  const missed: string[] = [];
  for (const code of codes) {
    const { clientX, clientY } = middleOf(map, code);
    const [x, y] = [Math.round(clientX), Math.round(clientY)];
    const name = countryName(code, "de-DE");
    let found = false;
    for (const { right, down } of steps) {
      await pointAt({ clientX: x + right, clientY: y + down });
      found = read(map) === name;
      if (found) break;
    }
    if (!found) missed.push(code);
    await pointAway(map);
  }
  return missed;
}

/** A click where a country lies is that country's, whichever mark is on top. */
async function clickIsFor(map: ParentNode, code: string) {
  const at = middleOf(map, code);
  await pointAt(at);
  await expect(read(map)).toBe(countryName(code, "de-DE"));
  pressed.mockClear();
  const top = document.elementFromPoint(at.clientX, at.clientY);
  if (!top) throw new Error(`${code} is not there.`);
  await fireEvent.pointerDown(top, { ...at, pointerType: "mouse" });
  await fireEvent.click(top, at);
  await expect(pressed).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ code }));
}

/**
 * On a map that cannot zoom a mouse reads every small country, though a larger neighbour leaves
 * most of them no mark: Liechtenstein beside Switzerland.
 */
export const HeldBackFound: Story = {
  name: "Held back, found",
  render: () => (
    <div className="w-204">
      <Visitors data={LARGE_FIRST} drawIn={false} onCountryPress={pressed} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(framed(canvasElement)).toBe(false);
    const small = [...PLACES.values()].filter((place) => place.small).map(({ code }) => code);
    await expect(await missedOn(canvasElement, small)).toEqual([]);
    await clickIsFor(canvasElement, "LI");
  },
};

/** And every country that may lie under a mark: Switzerland under Liechtenstein's. */
export const CoveredFound: Story = {
  name: "Covered, found",
  render: () => (
    <div className="w-204">
      <Visitors data={SMALL_FIRST} drawIn={false} onCountryPress={pressed} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(framed(canvasElement)).toBe(false);
    const covered = [...PLACES.values()]
      .filter((place) => !place.small && underAMark(place, 0.816))
      .map(({ code }) => code);
    await expect(covered).toContain("CH");
    await expect(await missedOn(canvasElement, covered)).toEqual([]);
    await clickIsFor(canvasElement, "CH");
  },
};

/** Figures of which some are hidden and some are none: a refund, a nought and a text without a rate. */
const someHidden: readonly WorldMapCountry[] = [
  { code: "DE", value: 1284.5 },
  { code: "PL", value: -12.5 },
  { code: "CH", value: null, text: "512,50 CHF", currency: "CHF" },
  { code: "NO", value: 0 },
  { code: "ES", value: 0, text: "kaum etwas" },
];

/**
 * While the amounts are hidden, a country without one says so as it does while they are shown, and
 * every hidden amount is told apart from that: below zero, too, or in words alone.
 */
export const MaskedNothing: Story = {
  name: "Masked, and nothing",
  render: () => (
    <InCard title="Umsatz nach Land">
      <WorldMap
        label="Umsatz nach Land, November 2026"
        data={someHidden}
        format={euro}
        drawIn={false}
        masked
      />
    </InCard>
  ),
  play: async ({ canvasElement, step, userEvent }) => {
    const line = () => lineOf(canvasElement);
    const read = async (code: string) => {
      await pointAt(pointOn(canvasElement, code));
      await waitFor(() => expect(line()).toHaveTextContent(countryName(code, "de")));
    };
    await step("none: no row for it, or a nought", async () => {
      for (const code of ["FR", "NO"]) {
        await read(code);
        await expect(line()).toHaveTextContent(/· 0,00 €$/);
        await expect(line().querySelector('[data-slot^="masked"]')).toBeNull();
      }
    });
    await step(
      "hidden: an amount, a refund, a text, and the page's own words for a nought",
      async () => {
        for (const code of ["DE", "PL", "CH", "ES"]) {
          await read(code);
          await expect(line()).not.toHaveTextContent(/\d|kaum/);
          await expect(line().querySelector('[data-slot^="masked"]')).not.toBeNull();
        }
      },
    );
    await step("the keys and the table have only what is hidden", async () => {
      await pointAway(canvasElement);
      part(canvasElement, "map").focus();
      for (const name of [
        "Deutschland: Ausgeblendet",
        "Polen: Ausgeblendet",
        "Schweiz: Ausgeblendet",
      ]) {
        await userEvent.keyboard("{ArrowRight}");
        await waitFor(() => expect(saidOf(canvasElement)).toHaveTextContent(name));
      }
      await expect(canvasElement.querySelectorAll("tbody tr")).toHaveLength(3);
      await expect(canvasElement.querySelector("tbody")).not.toHaveTextContent(/\d|kaum/);
    });
  },
};
