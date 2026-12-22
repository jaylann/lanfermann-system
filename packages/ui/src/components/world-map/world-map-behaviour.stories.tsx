import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fireEvent, fn, waitFor } from "storybook/test";

import { InCard, Visitors } from "./story-card";
import { revenue, visitorsWithPages, visitorsWithShare } from "./story-data";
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

/** A part of the map by its slot. */
function part(root: ParentNode, slot: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(`[data-slot="world-map-${slot}"]`);
  if (!found) throw new Error(`The map has no ${slot}.`);
  return found;
}
const lineOf = (root: ParentNode) => part(root, "readout");
const saidOf = (root: ParentNode) => root.querySelector('[aria-live="polite"]');
const framed = (root: ParentNode) => part(root, "map").hasAttribute("data-framed");

/** Every transition of the map has ended, so a country stands where it will stay. */
const settled = (root: ParentNode) =>
  Promise.all(
    part(root, "map")
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished.catch(() => undefined)),
  );

/** A point on the screen where a country's own shape or mark is on top. */
function pointOn(root: ParentNode, code: string) {
  for (const shape of root.querySelectorAll(`[data-code="${code}"]`)) {
    const box = shape.getBoundingClientRect();
    for (let step = 0; step < 81; step++) {
      const clientX = box.left + (box.width * ((step % 9) + 1)) / 10;
      const clientY = box.top + (box.height * (Math.floor(step / 9) + 1)) / 10;
      const under = document.elementFromPoint(clientX, clientY)?.closest("[data-code]");
      if (under?.getAttribute("data-code") === code) return { clientX, clientY };
    }
  }
  throw new Error(`${code} is nowhere on top.`);
}

/** The mouse to a point, as a browser reports it: to what lies there. */
function pointAt(at: { clientX: number; clientY: number }) {
  const target = document.elementFromPoint(at.clientX, at.clientY) ?? document.body;
  return fireEvent.pointerMove(target, { ...at, pointerType: "mouse" });
}
/** A tap: the finger down and up, then the click a browser sends after it. */
async function tap(target: Element, at: { clientX: number; clientY: number }) {
  const finger = { ...at, pointerId: 2, pointerType: "touch", isPrimary: true };
  await fireEvent.pointerDown(target, finger);
  await fireEvent.pointerUp(target, finger);
  return fireEvent.click(target, at);
}
const tapOn = (at: { clientX: number; clientY: number }) =>
  tap(document.elementFromPoint(at.clientX, at.clientY) ?? document.body, at);

const followed = fn<(href: string | null) => void>();
/** Notes where a link would lead in place of going there, which would close the test's page. */
function noteLinks() {
  followed.mockClear();
  const note = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link || event.defaultPrevented) return;
    event.preventDefault();
    followed(link.getAttribute("href"));
  };
  document.addEventListener("click", note);
  return () => document.removeEventListener("click", note);
}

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
    const outline = () => canvasElement.querySelector('[data-slot="world-map-reading"]');
    await settled(canvasElement);

    await step("the named country has the quiet line, the read one the strong line", async () => {
      await expect(outline()).toHaveAttribute("data-named");
      await pointAt(pointOn(canvasElement, "AT"));
      await waitFor(() => expect(line()).toHaveTextContent("Österreich· 236 Besucher · 10,7 %"));
      await expect(outline()).not.toHaveAttribute("data-named");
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
      // What a browser sends as the mouse goes: React makes its „leave“ from it.
      await fireEvent.pointerOut(part(canvasElement, "map"), {
        pointerType: "mouse",
        relatedTarget: document.body,
      });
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
      const neighbour = canvasElement.querySelector('path[data-code="NL"]');
      if (!neighbour) throw new Error("The map has no NL.");
      await tap(neighbour, pointOn(canvasElement, "DE"));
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
    await step("Enter follows the link of the country the keys are on", async () => {
      canvas.getByRole("group", { name: /mit der Eingabetaste eines öffnen/ }).focus();
      await userEvent.keyboard("{Enter}");
      await expect(followed).toHaveBeenCalledTimes(1);
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      await expect(followed).toHaveBeenLastCalledWith("#land-at");
    });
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
        if (name.scrollWidth > name.clientWidth) await expect(rest).not.toContain(true);
        if (rest.length === 2 && rest[0]) await expect(rest[1]).toBe(true);
        for (const key of head.querySelectorAll("button")) {
          // Its face stands in the head's edge; the room around its words reaches past it.
          const words = document.createRange();
          words.selectNodeContents(key);
          await expect(words.getBoundingClientRect().right).toBeLessThanOrEqual(right);
        }
      }
    }
  },
};

/** The skeleton is as tall as the map it stands for, so nothing moves when that arrives. */
export const SkeletonKeepsTheRoom: Story = {
  name: "Skeleton keeps the room",
  parameters: { visual: { viewport: { width: 930, height: 2600 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      {[310, 514, 692, 816].map((width) => (
        <div key={width} style={{ width }} data-width={width}>
          <WorldMapSkeleton />
          <Visitors data={visitorsWithShare} label={`Besucher nach Land bei ${width} px`} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const box of canvasElement.querySelectorAll("[data-width]")) {
      const [skeleton, map] = [...box.children].map((each) => each.getBoundingClientRect().height);
      await expect(Math.abs((skeleton ?? 0) - (map ?? 0))).toBeLessThanOrEqual(1);
    }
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
