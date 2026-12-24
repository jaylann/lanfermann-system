import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";

import { Visitors } from "./story-card";
import { visitorsWithShare } from "./story-data";
import { lineOf, nextFrame, part, pointAt, pointOn, settled, tapOn } from "./story-hands";
import { FromTheServer, WAKE } from "./story-server";
import { WorldMap } from "./world-map";

/**
 * The view a `WorldMap` opens on (`defaultWhole`). Stories for the tests; the pictures are in
 * `Components/WorldMap`.
 */
const meta = {
  title: "Components/WorldMap opening",
  component: WorldMap,
  parameters: { layout: "padded", visual: { viewport: { width: 640, height: 900 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** How much the map is enlarged as it is drawn right now: 1 is the whole world. */
const zoomNow = (root: ParentNode) => {
  const layer = part(root, "map").querySelector("svg > g");
  return layer ? new DOMMatrix(getComputedStyle(layer).transform).a : Number.NaN;
};
/** The map's key; the country the line names is a button as well where a press on it is told. */
const keyOf = (root: ParentNode) =>
  [...part(root, "head").querySelectorAll("button")].find((key) => !lineOf(root).contains(key))!;
/** The word of the key that can be seen, wherever it stands in the markup. */
const wordOf = (root: ParentNode) => keyOf(root).innerText.trim();
const placeOf = (root: HTMLElement) => {
  const [box, key] = [root, keyOf(root)].map((each) => each.getBoundingClientRect());
  return [key!.left - box!.left, key!.top - box!.top, key!.width, key!.height].map(Math.round);
};

/** Told of every transition that begins, by the property it moves. */
const moved = fn<(property: string) => void>();
const failed = fn();
/** On both sides of the width it is told (`"@lg"`, 32rem), and at just that width. */
const FROM = 512;
const WIDTHS = [350, 511, 511.5, 512, 530];

/**
 * A page a server sends stands right before any script has run: the whole world from the width it was
 * told on, the frame below, and the key says what a press will show. Nothing moves when React takes
 * it over, and then the key works from whichever view is shown.
 */
export const ByItsWidth: Story = {
  name: "By its width, from the server",
  render: () => (
    <div onTransitionRun={(event) => moved(event.nativeEvent.propertyName)}>
      <FromTheServer asleep onError={failed}>
        <div className="flex flex-col gap-6">
          {WIDTHS.map((width) => (
            <div key={width} style={{ width }} data-width={width}>
              <Visitors
                data={visitorsWithShare}
                label={`Besucher nach Land bei ${width} px`}
                defaultWhole="@lg"
              />
            </div>
          ))}
        </div>
      </FromTheServer>
    </div>
  ),
  play: async ({ canvasElement, step, userEvent }) => {
    moved.mockClear();
    failed.mockClear();
    await waitFor(() => expect(canvasElement.querySelector("[data-width]")).not.toBeNull());
    await document.fonts.ready;
    const boxes = () => [...canvasElement.querySelectorAll<HTMLElement>("[data-width]")];
    const isWide = (box: HTMLElement) => Number(box.dataset.width) >= FROM;
    const rightAtOnce = async () => {
      for (const box of boxes()) {
        const zoom = zoomNow(box);
        if (isWide(box)) await expect(zoom, box.dataset.width).toBe(1);
        else await expect(zoom, box.dataset.width).toBeGreaterThan(2);
        await expect(wordOf(box)).toBe(isWide(box) ? "Vergrößern" : "Ganze Welt");
        await expect(keyOf(box)).toHaveAccessibleName(isWide(box) ? "Vergrößern" : "Ganze Welt");
      }
    };
    await step("the markup alone", async () => {
      await expect(canvasElement.querySelector("[data-awake]")).toBeNull();
      await rightAtOnce();
    });
    await step("taken over by React, without a movement", async () => {
      const host = boxes()[0]!.parentElement!.parentElement!;
      host.dispatchEvent(new Event(WAKE));
      await waitFor(() => expect(host).toHaveAttribute("data-awake"));
      // Some frames, in which a zoom would have begun.
      for (let count = 0; count < 5; count++) await nextFrame();
      await rightAtOnce();
      await expect(failed).not.toHaveBeenCalled();
      await expect(moved).not.toHaveBeenCalled();
    });
    await step(
      "a press goes to the other view and back, and the key stays in its place",
      async () => {
        for (const box of [boxes()[0]!, boxes().at(-1)!]) {
          const before = { place: placeOf(box), zoom: zoomNow(box), word: wordOf(box) };
          await userEvent.click(keyOf(box));
          await settled(box);
          await expect(zoomNow(box) === 1).toBe(before.zoom !== 1);
          await expect(wordOf(box)).not.toBe(before.word);
          await expect(placeOf(box)).toEqual(before.place);
          await userEvent.click(keyOf(box));
          await settled(box);
          await expect(zoomNow(box)).toBe(before.zoom);
          await expect(wordOf(box)).toBe(before.word);
        }
        // The zoom is heard of where there is one, so the silence above says something.
        await expect(moved).toHaveBeenCalledWith("transform");
      },
    );
    await step("the view goes with the width until the key is pressed", async () => {
      const [pressed, untouched] = [boxes()[0]!, boxes()[1]!];
      for (const [width, zoomed] of [
        [600, false],
        [400, true],
      ] as const) {
        const kept = zoomNow(pressed);
        for (const box of [pressed, untouched]) box.style.width = `${width}px`;
        await nextFrame();
        await settled(untouched);
        await expect(zoomNow(untouched) > 1).toBe(zoomed);
        await expect(wordOf(untouched)).toBe(zoomed ? "Ganze Welt" : "Vergrößern");
        await expect(zoomNow(pressed)).toBe(kept);
      }
    });
  },
};

function Arriving() {
  const [data, setData] = useState<typeof visitorsWithShare>([]);
  return (
    <div
      className="flex w-[33rem] flex-col gap-4"
      onTransitionRun={(event) => moved(event.nativeEvent.propertyName)}
    >
      <Button size="sm" className="self-start" onClick={() => setData(visitorsWithShare)}>
        Zahlen laden
      </Button>
      {([true, "@lg"] as const).map((defaultWhole) => (
        <div key={String(defaultWhole)} data-opens={String(defaultWhole)}>
          <Visitors
            data={data}
            label={`Besucher nach Land, ${String(defaultWhole)}`}
            defaultWhole={defaultWhole}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * A map that opens on the whole world stays there when its amounts arrive, where it would otherwise
 * zoom to them; the arrows leave it so, and only the key goes close up.
 */
export const AmountsArrive: Story = {
  name: "Amounts arrive",
  render: () => <Arriving />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    moved.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Zahlen laden" }));
    for (const box of canvasElement.querySelectorAll<HTMLElement>("[data-opens]")) {
      await waitFor(() => expect(lineOf(box)).toHaveTextContent(/Deutschland/));
      part(box, "map").focus();
      await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
      await waitFor(() => expect(lineOf(box)).toHaveTextContent(/USA/));
      await expect(zoomNow(box)).toBe(1);
      await expect(wordOf(box)).toBe("Vergrößern");
    }
    await expect(moved.mock.calls.flat()).not.toContain("transform");
    await expect(moved.mock.calls.flat()).not.toContain("--map-zoom");
    const [first] = canvasElement.querySelectorAll<HTMLElement>("[data-opens]");
    await userEvent.click(keyOf(first!));
    await settled(first!);
    await expect(zoomNow(first!)).toBeGreaterThan(2);
    await expect(moved).toHaveBeenCalledWith("transform");
  },
};

/** The countries without a link of their own, so a press on one is told. */
const pressedOnes = visitorsWithShare.map((row) => ({
  ...row,
  href: undefined,
  render: undefined,
}));

/** A map in a page that opens a pane beside it, and so makes it narrower, once a country is pressed. */
function BesideAPane({ label }: { label?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div
      className="flex w-150 gap-5"
      onTransitionRun={(event) => moved(event.nativeEvent.propertyName)}
    >
      <div className="min-w-0 flex-1" data-box="">
        <Visitors
          data={pressedOnes}
          {...(label && { label })}
          defaultWhole="@lg"
          onCountryPress={(country) => setOpen(country.code)}
        />
      </div>
      {open !== null && (
        <div data-pane="" className="w-50 shrink-0">
          <p>{open}</p>
          <Button size="sm" onClick={() => setOpen(null)}>
            Schließen
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * Once a country is pressed on the whole world, or read there with the arrows, the map keeps showing
 * it: the view stays when a pane beside it makes it narrower. What only passes over it changes
 * nothing, so a map nobody has touched still goes by its width.
 */
export const KeepsWhatWasPressed: Story = {
  name: "Keeps what was pressed",
  render: () => <BesideAPane />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const box = canvasElement.querySelector<HTMLElement>("[data-box]")!;
    const goTo = async (width: number) => {
      box.parentElement!.style.width = `${width}px`;
      await nextFrame();
      await settled(box);
    };
    const usa = () => canvasElement.querySelector<HTMLElement>("[data-pane]");
    await step("a pointer that only reads leaves the view to the width", async () => {
      await pointAt(pointOn(box, "US"));
      await waitFor(() => expect(lineOf(box)).toHaveTextContent(/USA/));
      await goTo(380);
      await expect(zoomNow(box)).toBeGreaterThan(2);
      await goTo(600);
      await expect(zoomNow(box)).toBe(1);
    });
    await step("so does a press on the sea", async () => {
      const map = part(box, "map").getBoundingClientRect();
      const sea = { clientX: map.left + map.width * 0.42, clientY: map.top + map.height * 0.6 };
      await userEvent.pointer([
        {
          target: document.elementFromPoint(sea.clientX, sea.clientY)!,
          coords: sea,
          keys: "[MouseLeft]",
        },
      ]);
      await goTo(380);
      await expect(zoomNow(box)).toBeGreaterThan(2);
      await goTo(600);
    });
    await step("and one let go beside the country", async () => {
      const at = pointOn(box, "US");
      const map = part(box, "map");
      await userEvent.pointer([
        {
          target: document.elementFromPoint(at.clientX, at.clientY)!,
          coords: at,
          keys: "[MouseLeft>]",
        },
        { target: map, keys: "[/MouseLeft]" },
      ]);
      await fireEvent.click(map);
      await expect(usa()).toBeNull();
      await goTo(380);
      await expect(zoomNow(box)).toBeGreaterThan(2);
      await goTo(600);
    });
    await step("a press opens the pane, and the map stays on the whole world", async () => {
      moved.mockClear();
      const at = pointOn(box, "US");
      await userEvent.pointer([
        {
          target: document.elementFromPoint(at.clientX, at.clientY)!,
          coords: at,
          keys: "[MouseLeft]",
        },
      ]);
      await waitFor(() => expect(usa()).toHaveTextContent("US"));
      await expect(box.offsetWidth).toBeLessThan(FROM);
      await nextFrame();
      await settled(box);
      await expect(zoomNow(box)).toBe(1);
      await expect(wordOf(box)).toBe("Vergrößern");
      // Not away and back either.
      await expect(moved.mock.calls.flat()).not.toContain("transform");
      await expect(moved.mock.calls.flat()).not.toContain("--map-zoom");
    });
    await step("the key still goes close up, and that stays as well", async () => {
      await userEvent.click(keyOf(box));
      await settled(box);
      await expect(zoomNow(box)).toBeGreaterThan(2);
      await userEvent.click(canvas.getByRole("button", { name: "Schließen" }));
      await settled(box);
      await expect(zoomNow(box)).toBeGreaterThan(2);
    });
  },
};

/** Every other way a country is pressed, each in a page of its own. */
const WAYS = ["a tap", "its name in the line", "Enter where the mouse is", "its row in the table"];

/**
 * The same however a country is pressed. A tap only reads it; its name in the line, Enter while the
 * mouse is on it and its row in the table for assistive tech open the pane.
 */
export const KeepsItHoweverPressed: Story = {
  name: "Keeps it however it is pressed",
  parameters: { visual: { viewport: { width: 640, height: 1700 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {WAYS.map((way) => (
        <div key={way} data-way={way}>
          <BesideAPane label={`Besucher nach Land, ${way}`} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement, step, userEvent }) => {
    const pages = WAYS.map((way) =>
      canvasElement.querySelector<HTMLElement>(`[data-way="${way}"]`)!,
    );
    const boxes = pages.map((page) => page.querySelector<HTMLElement>("[data-box]")!);
    const [tapped, named, hovered, listed] = boxes as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];
    const staysWhole = async (box: HTMLElement) => {
      await waitFor(() =>
        expect(box.parentElement!.querySelector("[data-pane]")).toHaveTextContent("US"),
      );
      await expect(box.offsetWidth).toBeLessThan(FROM);
      await nextFrame();
      await settled(box);
      await expect(zoomNow(box)).toBe(1);
    };
    /** A finger that lands on a country and then scrolls the page: it reads, and no click comes. */
    const brush = async (box: HTMLElement) => {
      const at = pointOn(box, "US");
      const finger = { ...at, pointerId: 3, pointerType: "touch", isPrimary: true };
      const target = document.elementFromPoint(at.clientX, at.clientY)!;
      await fireEvent.pointerDown(target, finger);
      await fireEvent.pointerCancel(target, finger);
      await waitFor(() => expect(lineOf(box)).toHaveTextContent(/USA/));
    };
    await step(WAYS[0]!, async () => {
      tapped.scrollIntoView({ block: "center" });
      await tapOn(pointOn(tapped, "US"));
      await waitFor(() => expect(lineOf(tapped)).toHaveTextContent(/USA/));
      tapped.parentElement!.style.width = "380px";
      await nextFrame();
      await settled(tapped);
      await expect(zoomNow(tapped)).toBe(1);
    });
    await step(WAYS[1]!, async () => {
      named.scrollIntoView({ block: "center" });
      await brush(named);
      await userEvent.click(lineOf(named).querySelector("[data-country]")!);
      await staysWhole(named);
    });
    await step(WAYS[2]!, async () => {
      hovered.scrollIntoView({ block: "center" });
      part(hovered, "map").focus();
      await pointAt(pointOn(hovered, "US"));
      await waitFor(() => expect(lineOf(hovered)).toHaveTextContent(/USA/));
      await userEvent.keyboard("{Enter}");
      await staysWhole(hovered);
    });
    await step(WAYS[3]!, async () => {
      await userEvent.click(listed.querySelector('table [data-country="US"]')!);
      await staysWhole(listed);
    });
  },
};

/**
 * What the arrows have read on the whole world stays in sight as well. In the frame they change the
 * view only where a country is cut by it.
 */
export const ArrowsOnTheWholeWorld: Story = {
  name: "Arrows on the whole world",
  render: () => (
    <div className="flex w-150 flex-col gap-4">
      {["wide", "narrow"].map((box) => (
        <div key={box} data-box={box} style={{ width: box === "wide" ? 600 : 380 }}>
          <Visitors
            data={visitorsWithShare}
            label={`Besucher nach Land, ${box}`}
            defaultWhole="@lg"
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement, step, userEvent }) => {
    const [wide, narrow] = ["wide", "narrow"].map((name) =>
      canvasElement.querySelector<HTMLElement>(`[data-box="${name}"]`)!,
    ) as [HTMLElement, HTMLElement];
    const toTheUSA = async (box: HTMLElement) => {
      part(box, "map").focus();
      await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}{ArrowRight}");
      await waitFor(() => expect(lineOf(box)).toHaveTextContent(/USA/));
    };
    const goTo = async (box: HTMLElement, width: number) => {
      box.style.width = `${width}px`;
      await nextFrame();
      await settled(box);
    };
    await step("read on the whole world, it stays when the card gets narrow", async () => {
      await toTheUSA(wide);
      await expect(zoomNow(wide)).toBe(1);
      await goTo(wide, 380);
      await expect(zoomNow(wide)).toBe(1);
    });
    await step("one that stands in the frame leaves the view to the width", async () => {
      part(narrow, "map").focus();
      await userEvent.keyboard("{Home}");
      await settled(narrow);
      await expect(zoomNow(narrow)).toBeGreaterThan(2);
      await goTo(narrow, 600);
      await expect(zoomNow(narrow)).toBe(1);
      await goTo(narrow, 380);
      await expect(zoomNow(narrow)).toBeGreaterThan(2);
    });
    await step("one the frame cuts shows the whole world, and it stays", async () => {
      await toTheUSA(narrow);
      await settled(narrow);
      await expect(zoomNow(narrow)).toBe(1);
      await goTo(narrow, 600);
      await goTo(narrow, 380);
      await expect(zoomNow(narrow)).toBe(1);
    });
  },
};
