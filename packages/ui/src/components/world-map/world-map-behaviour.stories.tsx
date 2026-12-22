import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fireEvent, fn, spyOn, waitFor } from "storybook/test";

import { LocaleProvider } from "@/locale/locale";

import { InCard, Visitors } from "./story-card";
import { revenue, visitorsWithPages, visitorsWithShare } from "./story-data";
import {
  asOnTouch,
  followed,
  framed,
  lineOf,
  nextFrame,
  noteLinks,
  part,
  pointAt,
  pointAway,
  pointOn,
  saidOf,
  settled,
  shapeOf,
  tap,
  tapOn,
} from "./story-hands";
import { WorldMap } from "./world-map";
import { WorldMapSkeleton } from "./world-map-skeleton";

/**
 * How a `WorldMap` answers the keyboard, a pointer and a finger, and the page around it. Stories
 * for the tests; the pictures are in `Components/WorldMap`.
 */
const meta = {
  title: "Components/WorldMap behaviour",
  component: WorldMap,
  parameters: { layout: "padded", visual: { viewport: { width: 930, height: 560 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** The map is one tab stop; the arrows go from the country with the most to the least. */
export const Keyboard: Story = {
  render: () => (
    <InCard>
      <Visitors data={visitorsWithShare} />
    </InCard>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const map = canvas.getByRole("group", { name: /Besucher nach Land/ });
    const line = () => lineOf(canvasElement);
    const said = () => saidOf(canvasElement);

    await step("at rest the line names the country with the most", async () => {
      await expect(line()).toHaveTextContent("Am meisten: Deutschland· 1.284 Besucher · 58,2 %");
      await expect(said()).toBeEmptyDOMElement();
    });

    await step("Tab reaches the key, then the map, and nothing inside it", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Ganze Welt" })).toHaveFocus();
      await userEvent.tab();
      await expect(map).toHaveFocus();
      await userEvent.tab();
      await expect(canvasElement.contains(document.activeElement)).toBe(false);
      map.focus();
    });

    await step("the first arrow reads the one with the most, the next go down", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(said()).toHaveTextContent("Deutschland: 1.284 Besucher, 58,2 %"));
      await expect(line()).toHaveTextContent(/^Deutschland· 1\.284/);
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(said()).toHaveTextContent("Österreich: 236 Besucher, 10,7 %"));
      await userEvent.keyboard("{ArrowLeft}{ArrowUp}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Deutschland:/));
      await expect(framed(canvasElement)).toBe(true);
    });

    await step("a browser's own shortcut stays the browser's", async () => {
      const before = line().textContent;
      for (const held of ["altKey", "ctrlKey", "metaKey"] as const) {
        for (const key of ["ArrowLeft", "ArrowRight", "ArrowDown", "Home", "End"]) {
          // True while nothing has prevented it.
          await expect(await fireEvent.keyDown(map, { key, [held]: true }), held + key).toBe(true);
        }
      }
      await expect(line().textContent).toBe(before);
    });

    await step("a country outside the frame brings the whole world", async () => {
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
      await waitFor(() => expect(said()).toHaveTextContent(/^USA: 121 Besucher/));
      await expect(framed(canvasElement)).toBe(false);
      await expect(canvas.getByRole("button", { name: "Vergrößern" })).toBeVisible();
    });

    await step("End and Home go to the ends, Escape leaves", async () => {
      await userEvent.keyboard("{End}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Südafrika: 1 Besucher/));
      await userEvent.keyboard("{Home}");
      await waitFor(() => expect(said()).toHaveTextContent(/^Deutschland:/));
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(said()).toBeEmptyDOMElement());
      await expect(line()).toHaveTextContent(/^Am meisten: Deutschland/);
      await expect(map).toHaveFocus();
    });
  },
};

/** A mouse reads the country it is on; off it, the line names the one with the most again. */
export const Pointer: Story = {
  render: () => (
    <InCard>
      <Visitors data={visitorsWithShare} />
    </InCard>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const line = () => lineOf(canvasElement);
    /** The line around the country being read, and the quiet one inside the one that is named. */
    const outline = () => canvasElement.querySelector('[data-slot="world-map-reading"]');
    const hairline = () => canvasElement.querySelector('[data-slot="world-map-named"]');
    /** Whether that line is drawn over the marks of the countries around. */
    const onTop = () => {
      const marks = part(canvasElement, "marks");
      const after = marks.compareDocumentPosition(outline() ?? marks);
      return (after & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    };
    await settled(canvasElement);

    await step("the named country has the quiet line, the read one the strong line", async () => {
      await expect(hairline()).toBeVisible();
      await expect(outline()).toBeNull();
      await pointAt(pointOn(canvasElement, "AT"));
      await waitFor(() => expect(line()).toHaveTextContent("Österreich· 236 Besucher · 10,7 %"));
      await expect(hairline()).not.toBeVisible();
      await expect(outline()).toBeVisible();
      await expect(onTop()).toBe(true);
    });

    await step("read, the named country has both: never less than at rest", async () => {
      await pointAt(pointOn(canvasElement, "DE"));
      await waitFor(() => expect(line()).toHaveTextContent(/^Deutschland·/));
      await expect(hairline()).toBeVisible();
      await expect(outline()).toBeVisible();
    });

    await step("a country crossed writes the line again, not the whole table", async () => {
      const names = spyOn(Intl.DisplayNames.prototype, "of");
      for (const code of ["FR", "AT", "CH", "FR"]) await pointAt(pointOn(canvasElement, code));
      await waitFor(() => expect(line()).toHaveTextContent(/^Frankreich·/));
      const written = names.mock.calls.length;
      names.mockRestore();
      // The line writes a name twice: to show it, and to know how much room it leaves.
      await expect(written).toBeLessThanOrEqual(4 * 2);
    });

    await step("the small ones between larger ones are read as well", async () => {
      for (const [code, name] of [
        ["CH", "Schweiz"],
        ["BE", "Belgien"],
        ["NL", "Niederlande"],
        ["LU", "Luxemburg"],
        ["LI", "Liechtenstein"],
      ] as const) {
        await pointAt(pointOn(canvasElement, code));
        await waitFor(() => expect(line()).toHaveTextContent(new RegExp(`^${name}·`)));
      }
    });

    await step("a country without an amount says so", async () => {
      await pointAt(pointOn(canvasElement, "UA"));
      await waitFor(() => expect(line()).toHaveTextContent("Ukraine· 0 Besucher"));
    });

    await step("away from the map, the one with the most again", async () => {
      await pointAway(canvasElement);
      await waitFor(() => expect(line()).toHaveTextContent(/^Am meisten: Deutschland/));
    });

    await step("the key shows the whole world and goes back", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Ganze Welt" }));
      await expect(framed(canvasElement)).toBe(false);
      await settled(canvasElement);
      await pointAt(pointOn(canvasElement, "AU"));
      await waitFor(() => expect(line()).toHaveTextContent(/^Australien· 5 Besucher/));
      await userEvent.click(canvas.getByRole("button", { name: "Vergrößern" }));
      await expect(framed(canvasElement)).toBe(true);
    });
  },
};

/** A tap reads the country under the finger and stays, until the next one elsewhere. */
export const Tap: Story = {
  parameters: { visual: { viewport: { width: 390, height: 360 } } },
  render: () => (
    <InCard className="w-[22.5rem] max-w-full">
      <Visitors data={visitorsWithPages} />
    </InCard>
  ),
  beforeEach: noteLinks,
  play: async ({ canvasElement, step }) => {
    const line = () => lineOf(canvasElement);
    await settled(canvasElement);

    await step("it reads what is drawn there, small or large, and leads nowhere", async () => {
      for (const [code, name] of [
        ["AT", "Österreich"],
        ["DE", "Deutschland"],
        ["CH", "Schweiz"],
        ["NL", "Niederlande"],
        ["BE", "Belgien"],
      ] as const) {
        await tapOn(pointOn(canvasElement, code));
        await waitFor(() => expect(line()).toHaveTextContent(new RegExp(`^${name}·`)));
      }
      await expect(followed).not.toHaveBeenCalled();
    });

    await step("a browser that hands the tap to a neighbour changes nothing", async () => {
      await tap(shapeOf(canvasElement, "NL"), pointOn(canvasElement, "DE"));
      await waitFor(() => expect(line()).toHaveTextContent(/^Deutschland·/));
    });

    await step("the name in the line is the way on", async () => {
      const link = line().querySelector("a");
      if (!link) throw new Error("The name is no link.");
      await tap(link, { clientX: 0, clientY: 0 });
      await expect(line()).toHaveTextContent(/^Deutschland·/);
      await expect(followed).toHaveBeenLastCalledWith("#land-de");
    });

    await step("a tap beside the figure lets go", async () => {
      await fireEvent.pointerDown(document.body, { pointerType: "touch" });
      await waitFor(() => expect(line()).toHaveTextContent(/^Am meisten: Deutschland/));
    });
  },
};

/**
 * On a touch screen the name in the line is the way on, so a finger has 44px of it, in a line that
 * stays 20px high. A name too long for the line is cut, never left out.
 */
export const NameForAFinger: Story = {
  name: "Name for a finger",
  beforeEach: asOnTouch,
  render: () => (
    <div className="flex flex-col gap-16 py-8">
      {[
        { code: "DE", value: 1284 },
        { code: "VC", value: 1284 },
      ].map((country) => (
        <div key={country.code} className="w-60">
          <Visitors data={[{ ...country, href: "#" }, ...visitorsWithPages.slice(1)]} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const head of canvasElement.querySelectorAll('[data-slot="world-map-head"]')) {
      const link = lineOf(head).querySelector("a");
      if (!link) throw new Error("The name is no link.");
      await expect(lineOf(head).getBoundingClientRect().height).toBe(20);
      const box = link.getBoundingClientRect();
      await expect(box.width).toBeGreaterThan(40);
      const x = box.left + box.width / 2;
      const middle = box.top + box.height / 2;
      let high = 0;
      for (let y = Math.floor(middle) - 40; y < middle + 40; y++) {
        if (link.contains(document.elementFromPoint(x, y))) high++;
      }
      await expect(high).toBeGreaterThanOrEqual(43);
    }
  },
};

/**
 * On a touch screen the key has 44px for a finger, also where that reaches over the map below it.
 * With a mouse the map has all of its place up to its top edge.
 */
export const KeyForAFinger: Story = {
  name: "Key for a finger",
  parameters: { visual: { viewport: { width: 960, height: 1100 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {[240, 310, 640, 816].map((width) => (
        <div key={width} style={{ width }}>
          <Visitors data={visitorsWithShare} label={`Besucher nach Land bei ${width} px`} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    await document.fonts.ready;
    const maps = [...canvasElement.querySelectorAll('[data-slot="world-map"]')];
    /** What lies at a distance from the middle of a map's key, on the screen. */
    const at = (map: Element, below: number) => {
      const key = part(map, "head").querySelector("button");
      if (!key) throw new Error("The map has no key.");
      key.scrollIntoView({ block: "center" });
      const box = key.getBoundingClientRect();
      const found = document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2 + below,
      );
      return { key, box, isKey: key.contains(found), inMap: part(map, "map").contains(found) };
    };
    await step("a mouse is on the map as soon as it has left the key", async () => {
      for (const map of maps) {
        const { box } = at(map, 0);
        const top = part(map, "view").getBoundingClientRect().top - (box.top + box.height / 2);
        await expect(at(map, Math.max(top, box.height / 2) + 1).inMap, map.ariaLabel ?? "").toBe(
          true,
        );
      }
    });
    await step("a finger has 44px", async () => {
      const undo = asOnTouch();
      try {
        for (const map of maps) {
          for (const below of [-21, -14, 0, 14, 18, 21]) {
            await expect(at(map, below).isKey, `${map.ariaLabel}, ${below} px`).toBe(true);
          }
        }
      } finally {
        undo();
      }
    });
    await step("a tap on it is the key's, whatever the browser hands the click to", async () => {
      // Chromium gives the click of such a tap to the country that lies under the key's room, since
      // it looks for something to press by the boxes alone.
      const [map] = maps;
      if (!map) throw new Error("There is no map.");
      const press = async (whole: boolean) => {
        const key = part(map, "head").querySelector("button");
        if (!key) throw new Error("The map has no key.");
        await fireEvent.pointerDown(key, { pointerType: "touch" });
        await fireEvent.click(shapeOf(map, "SE"));
        await expect(framed(map)).toBe(!whole);
        await expect(lineOf(map)).toHaveTextContent(/^Am meisten/);
      };
      await press(true);
      await press(false);
      await settled(map);
      map.scrollIntoView({ block: "center" });
      // The next tap on the map is the map's again.
      await tap(shapeOf(map, "SE"), pointOn(map, "DE"));
      await waitFor(() => expect(lineOf(map)).toHaveTextContent(/^Deutschland/));
      await expect(framed(map)).toBe(true);
    });
  },
};

/** Countries that lead to a page of their own: with the mouse, and with Enter. */
export const Follow: Story = {
  render: () => (
    <InCard>
      <Visitors data={visitorsWithPages} />
    </InCard>
  ),
  beforeEach: noteLinks,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await settled(canvasElement);
    await step("a click on a country follows its link", async () => {
      const at = pointOn(canvasElement, "FR");
      const country = document.elementFromPoint(at.clientX, at.clientY);
      if (!country) throw new Error("France is not there.");
      await fireEvent.pointerDown(country, { ...at, pointerType: "mouse" });
      await fireEvent.click(country, at);
      await expect(followed).toHaveBeenLastCalledWith("#land-fr");
    });
    await step(
      "the keys stay with the map after a click, and no country keeps the focus",
      async () => {
        const map = part(canvasElement, "map");
        const at = pointOn(canvasElement, "DE");
        const target = document.elementFromPoint(at.clientX, at.clientY);
        if (!target) throw new Error("Germany is not there.");
        await userEvent.pointer([{ keys: "[MouseLeft]", target, coords: at }]);
        await expect(followed).toHaveBeenLastCalledWith("#land-de");
        await expect(document.activeElement).toBe(map);
        await userEvent.keyboard("{ArrowRight}");
        await expect(document.activeElement).toBe(map);
        await expect(saidOf(canvasElement)).toHaveTextContent(/^Deutschland:/);
        await userEvent.keyboard("{Escape}");
        followed.mockClear();
      },
    );
    await step("Enter follows the link of the country the keys are on", async () => {
      canvas.getByRole("group", { name: /mit der Eingabetaste eines öffnen/ }).focus();
      await userEvent.keyboard("{Enter}");
      await expect(followed).not.toHaveBeenCalled();
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      await expect(followed).toHaveBeenLastCalledWith("#land-at");
    });
    await step(
      "and of the one the line names, where the mouse has gone on to another",
      async () => {
        await pointAt(pointOn(canvasElement, "FR"));
        await waitFor(() => expect(lineOf(canvasElement)).toHaveTextContent(/^Frankreich/));
        await userEvent.keyboard("{Enter}");
        await expect(followed).toHaveBeenLastCalledWith("#land-fr");
      },
    );
  },
};

const pressed = fn();

/** Countries whose press the page handles itself. */
export const Press: Story = {
  render: () => (
    <InCard>
      <Visitors data={visitorsWithShare} onCountryPress={pressed} />
    </InCard>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    pressed.mockClear();
    await settled(canvasElement);
    await step("a click hands back the caller's own row", async () => {
      const at = pointOn(canvasElement, "FR");
      const country = document.elementFromPoint(at.clientX, at.clientY);
      if (!country) throw new Error("France is not there.");
      await fireEvent.pointerDown(country, { ...at, pointerType: "mouse" });
      await fireEvent.click(country, at);
      await expect(pressed).toHaveBeenLastCalledWith(
        visitorsWithShare.find(({ code }) => code === "FR"),
      );
    });
    await step("Enter does the same, and a country without an amount nothing", async () => {
      canvas.getByRole("group", { name: /Besucher nach Land/ }).focus();
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await expect(pressed).toHaveBeenLastCalledWith(visitorsWithShare[0]);
      const at = pointOn(canvasElement, "UA");
      await fireEvent.click(document.elementFromPoint(at.clientX, at.clientY)!, at);
      await expect(pressed).toHaveBeenCalledTimes(2);
    });
  },
};

const NARROW = [240, 270, 310, 360, 460];

/** A line too short for all it says gives up the unit, then the share, then cuts the name. */
export const NarrowLine: Story = {
  name: "Narrow line",
  parameters: { visual: { viewport: { width: 560, height: 2400 } } },
  render: () => (
    <div className="flex flex-col gap-8">
      {NARROW.map((width) => (
        <div key={width} style={{ width }} data-width={width}>
          <Visitors data={visitorsWithShare} />
          <WorldMap
            label={`Umsatz nach Land bei ${width} px`}
            data={revenue}
            format={{ style: "currency", currency: "EUR" }}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const box of canvasElement.querySelectorAll<HTMLElement>("[data-width]")) {
      const right = box.getBoundingClientRect().right + 0.5;
      for (const head of box.querySelectorAll('[data-slot="world-map-head"]')) {
        const [name, facts] = [...lineOf(head).children].slice(1) as [HTMLElement, HTMLElement];
        const shown = ([...facts.children] as HTMLElement[]).map((each) => each.offsetWidth > 0);
        const [amount, ...rest] = shown;
        await expect(amount).toBe(true);
        await expect(facts.getBoundingClientRect().right).toBeLessThanOrEqual(right);
        for (const fact of facts.children) {
          // Whole or not at all.
          if ((fact as HTMLElement).offsetWidth === 0) continue;
          await expect(fact.scrollWidth).toBeLessThanOrEqual(fact.clientWidth || fact.scrollWidth);
        }
        // The name is cut only once everything but the amount is gone; the unit goes before the share.
        const word = name.lastElementChild ?? name;
        if (word.scrollWidth > word.clientWidth) await expect(rest).not.toContain(true);
        if (rest.length === 2 && rest[0]) await expect(rest[1]).toBe(true);
        for (const key of head.querySelectorAll("button")) {
          // What it shows ends at the edge; the room around that reaches past it.
          const shows =
            key.getBoundingClientRect().right - parseFloat(getComputedStyle(key).paddingRight);
          await expect(shows).toBeLessThanOrEqual(right);
        }
      }
    }
  },
};

/** From the narrowest phone to a wide card, on both sides of every width where the head breaks. */
const WIDTHS = [240, 264, 278, 280, 310, 360, 440, 514, 600, 671, 673, 816, 900];

/**
 * The skeleton, the map and a map without amounts are equally tall at every width, so nothing below
 * moves when the figures arrive, and nothing when they are gone.
 */
export const KeepsItsRoom: Story = {
  name: "Keeps its room",
  parameters: { visual: { viewport: { width: 960, height: 900 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {WIDTHS.map((width) => (
        <div key={width} style={{ width }} data-width={width}>
          <WorldMapSkeleton />
          <Visitors data={visitorsWithShare} label={`Besucher nach Land bei ${width} px`} />
          <Visitors data={[]} label={`Noch keine Besucher bei ${width} px`} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const box of canvasElement.querySelectorAll<HTMLElement>("[data-width]")) {
      const [skeleton = 0, map = 0, empty = 0] = [...box.children].map(
        (each) => each.getBoundingClientRect().height,
      );
      await expect(Math.abs(skeleton - map), `${box.dataset.width}px`).toBeLessThanOrEqual(0.5);
      await expect(Math.abs(empty - map), `${box.dataset.width}px`).toBeLessThanOrEqual(0.5);
    }
  },
};

/** The key is as wide as the longer of its two words, so a press moves nothing but the map. */
export const KeyKeepsItsPlace: Story = {
  name: "Key keeps its place",
  parameters: { locale: "own", visual: { viewport: { width: 960, height: 900 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {(["de", "en"] as const).map((locale) => (
        <LocaleProvider key={locale} locale={locale}>
          {[240, 280, 310, 514, 700].map((width) => (
            <div key={width} style={{ width }} data-width={`${locale} ${width}`} lang={locale}>
              <Visitors data={visitorsWithShare} label={`${locale}, ${width} px`} />
            </div>
          ))}
        </LocaleProvider>
      ))}
    </div>
  ),
  play: async ({ canvasElement, userEvent }) => {
    await document.fonts.ready;
    for (const box of canvasElement.querySelectorAll<HTMLElement>("[data-width]")) {
      const key = part(box, "head").querySelector("button");
      if (!key) throw new Error("The map has no key.");
      const legend = box.querySelector('[data-slot="heat-legend"]');
      /** Where each stands in the figure, whose page may scroll under a press. */
      const places = () => {
        const { left, top } = box.getBoundingClientRect();
        return [key, key.querySelector("svg"), legend, part(box, "map")].map((each) => {
          const at = each?.getBoundingClientRect() ?? new DOMRect();
          return [at.left - left, at.top - top, at.width, at.height].map(Math.round);
        });
      };
      const before = places();
      const name = key.textContent;
      await userEvent.click(key);
      await expect(key.textContent).toBe(name);
      await expect(places(), box.dataset.width).toEqual(before);
    }
  },
};

/**
 * From the frame to the world and back the map makes one movement: at every moment the country the
 * line names is on the straight way between its two places, and in sight. Turned round, too.
 */
export const OneMovement: Story = {
  name: "One movement",
  render: () => (
    <InCard>
      <Visitors data={visitorsWithShare} />
    </InCard>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    // With less motion asked for there is no way between the two.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const key = () => canvas.getByRole("button", { name: /Ganze Welt|Vergrößern/ });
    const germany = shapeOf(canvasElement, "DE");
    const middle = () => {
      const box = germany.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    };
    await settled(canvasElement);
    const inFrame = middle();
    await fireEvent.click(key());
    await settled(canvasElement);
    const inWorld = middle();
    const long = Math.hypot(inWorld.x - inFrame.x, inWorld.y - inFrame.y);
    const view = part(canvasElement, "view").getBoundingClientRect();

    /** Where the country is at each frame until the map stands still, `turned` after some. */
    const way = async (turned?: number) => {
      const seen: { x: number; y: number }[] = [];
      await fireEvent.click(key());
      for (let count = 0; count < 200; count++) {
        await nextFrame();
        seen.push(middle());
        if (count === turned) await fireEvent.click(key());
        if (
          count > (turned ?? 0) + 5 &&
          !part(canvasElement, "map").getAnimations({ subtree: true }).length
        )
          break;
      }
      return seen;
    };
    const straight = async (seen: { x: number; y: number }[]) => {
      await expect(seen.length).toBeGreaterThan(5);
      for (const { x, y } of seen) {
        const aside =
          Math.abs(
            (inWorld.x - inFrame.x) * (inFrame.y - y) - (inFrame.x - x) * (inWorld.y - inFrame.y),
          ) / long;
        await expect(aside).toBeLessThan(1.5);
        await expect(x > view.left && x < view.right && y > view.top && y < view.bottom).toBe(true);
      }
    };
    await step("in", async () => straight(await way()));
    await step("out", async () => straight(await way()));
    await step("in, and turned round on the way", async () => straight(await way(6)));
  },
};

const failed = fn();
const islands = [
  { code: "FK", value: 40 },
  { code: "DE", value: 12 },
];

/** Lets `Intl` write the Falkland Islands as one list of names or another does; returns the undo. */
function writeFalklandsAs(name: string): () => void {
  const own = Object.getOwnPropertyDescriptor(Intl.DisplayNames.prototype, "of");
  const of = own?.value as (this: Intl.DisplayNames, code: string) => string | undefined;
  Intl.DisplayNames.prototype.of = function (code) {
    return code === "FK" ? name : of.call(this, code);
  };
  return () => {
    Intl.DisplayNames.prototype.of = of;
  };
}

/** A map as a server's page brings it: markup first, which React then takes over. */
function FromTheServer() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const map = <Visitors data={islands} />;
    const leaveServer = writeFalklandsAs("Falklandinseln");
    element.innerHTML = renderToString(map);
    leaveServer();
    let root: Root | undefined;
    let leaveBrowser: (() => void) | undefined;
    const waking = setTimeout(() => {
      leaveBrowser = writeFalklandsAs("Falklandinseln (Malwinen)");
      root = hydrateRoot(element, map, { onRecoverableError: failed });
      element.dataset.awake = "";
    }, 0);
    return () => {
      clearTimeout(waking);
      leaveBrowser?.();
      // Not while React is still rendering the story that goes.
      queueMicrotask(() => root?.unmount());
    };
  }, []);
  return <div ref={host} />;
}

/**
 * A server and a browser with different lists of names („Falklandinseln“, „Falklandinseln
 * (Malwinen)“) draw one page: React takes the server's over as it is, and the map works.
 */
export const Hydrated: Story = {
  render: () => <FromTheServer />,
  play: async ({ canvasElement, userEvent, step }) => {
    failed.mockClear();
    await waitFor(() => expect(canvasElement.querySelector("[data-awake]")).not.toBeNull());
    const line = () => lineOf(canvasElement);
    await step("the server's name stays, and nothing is drawn again", async () => {
      await expect(line()).toHaveTextContent(/^Am meisten: Falklandinseln· 40 Besucher$/);
      await expect(canvasElement.querySelector("tbody th")).toHaveTextContent(/^Falklandinseln$/);
      await expect(failed).not.toHaveBeenCalled();
    });
    await step("the map answers, with the browser's own name from then on", async () => {
      part(canvasElement, "map").focus();
      await userEvent.keyboard("{ArrowDown}{ArrowDown}");
      await waitFor(() => expect(line()).toHaveTextContent(/^Deutschland· 12 Besucher$/));
      await userEvent.keyboard("{Home}");
      await waitFor(() =>
        expect(saidOf(canvasElement)).toHaveTextContent("Falklandinseln (Malwinen): 40 Besucher"),
      );
      await expect(failed).not.toHaveBeenCalled();
    });
  },
};
