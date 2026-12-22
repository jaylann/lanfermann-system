import type { Meta, StoryObj } from "@storybook/react-vite";
import { createRef, StrictMode, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { expect, waitFor } from "storybook/test";

import { MiddleTruncate } from "./middle-truncate";

const meta = {
  title: "Components/MiddleTruncate",
  component: MiddleTruncate,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 560, height: 300 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const NAMES = [
  "Angebot_Kowalski_Herbst.pdf",
  "Backstube_Ofen_Nahaufnahme_bearbeitet_final.jpg",
  "Seminarplan_Wintersemester_2026_Gruppe_B.pdf",
];

/**
 * The same names in three widths: each is cut in its middle, its extension and the last three
 * letters before it kept. A name that fits stands whole.
 */
export const Widths: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      {["w-40", "w-60", "w-96"].map((width) => (
        <div key={width} className="flex flex-col gap-1 text-control font-medium text-fg">
          {NAMES.map((name) => (
            <div key={name} className={`${width} rounded-xs bg-well px-2 py-1`}>
              <MiddleTruncate text={name} />
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
};

/** A ref of the caller's own, which the part fills beside the one it measures with. */
const own = createRef<HTMLSpanElement>();

/** Assistive tech hears the whole name, never the ellipsis. */
export const ReadWhole: Story = {
  render: () => (
    <div className="w-40 text-control" data-testid="box">
      <MiddleTruncate ref={own} text={NAMES[1]!} />
    </div>
  ),
  play: async ({ canvas, step }) => {
    const box = canvas.getByTestId("box");
    await step("what is seen is cut, its end kept", async () => {
      const seen = box.querySelector('[data-slot="middle-truncate"] > [aria-hidden]');
      await waitFor(() => expect(seen?.textContent).toMatch(/^Backstube.*…nal\.jpg$/));
    });
    await step("what is read is whole", async () => {
      await expect(box.querySelector(".sr-only")).toHaveTextContent(NAMES[1]!);
    });
    await step("a ref of the caller's is filled, and the name is still cut", async () => {
      await expect(own.current).toBe(box.querySelector('[data-slot="middle-truncate"]'));
    });
  },
};

/** A link longer than any page this is looked at on: unclipped, it would push it wide. */
const LINK = `https://muster.example/${"herbstkatalog-und-preisliste-".repeat(12)}2026.pdf`;

/** The places a long name stands in on a phone's page. */
const PLACES = [
  { place: "Block", box: "relative", dir: undefined },
  { place: "Flex", box: "relative flex", dir: undefined },
  { place: "Grid", box: "relative grid grid-cols-[auto_minmax(0,1fr)] gap-2", dir: undefined },
  { place: "Rechts nach links", box: "relative flex", dir: "rtl" },
] as const;

function NarrowPage() {
  return (
    <div className="flex flex-col gap-3 text-control text-fg">
      {PLACES.map(({ place, box, dir }) => (
        // `auto` in both directions: a scroller of its own, which must have nothing to scroll.
        <div key={place} dir={dir} data-scroller className="overflow-auto rounded-xs bg-well">
          <div className="px-2 py-1">
            <div className={box}>
              {place === "Grid" && <span>Link</span>}
              <MiddleTruncate text={LINK} />
            </div>
          </div>
        </div>
      ))}
      {/* With nothing around it that clips, only the page is left to grow. */}
      <div className="relative flex">
        <MiddleTruncate text={LINK} />
      </div>
      <div dir="rtl" className="relative flex">
        <MiddleTruncate text={LINK} />
      </div>
    </div>
  );
}

/**
 * A name far longer than a phone is wide, in a block, a flex row, a grid and written from right
 * to left: it is cut, and nothing around it can be scrolled sideways.
 */
export const OnNarrowPage: Story = {
  render: () => <NarrowPage />,
  parameters: { visual: { viewport: { width: 390, height: 260 } } },
};

/** What a cut is measured with widens neither the page nor a box that scrolls (#533). */
export const WidensNothing: Story = {
  render: () => (
    <>
      <NarrowPage />
      {/* Far along in a scroller that is not positioned: what is `absolute` in a name escapes it
          and hangs off the page. */}
      <div data-testid="far" className="overflow-x-auto text-control" tabIndex={0}>
        <div className="flex w-[200vw]">
          <div className="w-[170vw] shrink-0" />
          <MiddleTruncate text={LINK} />
        </div>
      </div>
    </>
  ),
  play: async ({ canvasElement, step }) => {
    const names = [...canvasElement.querySelectorAll('[data-slot="middle-truncate"]')];
    const page = document.documentElement;
    const still = async () => {
      for (const name of names) {
        await waitFor(() => expect(name.firstElementChild).toHaveTextContent(/^https.*…026\.pdf$/));
      }
      await expect(page.scrollWidth).toBe(page.clientWidth);
      for (const scroller of canvasElement.querySelectorAll("[data-scroller]")) {
        await expect(scroller.scrollWidth).toBe(scroller.clientWidth);
        await expect(scroller.scrollHeight).toBe(scroller.clientHeight);
      }
    };
    await step("from left to right", still);
    await step("on a page from right to left", async () => {
      page.dir = "rtl";
      try {
        await still();
      } finally {
        page.removeAttribute("dir");
      }
    });
  },
};

/** Paths as a list of pages has them, long and short ones. */
const PATHS = Array.from(
  { length: 60 },
  (_, i) => `https://muster.example/${"herbst-".repeat((i % 5) * 2)}seite-${i}.html`,
);

/** Fills in its paths, and takes the first away in the same commit, before anything is painted. */
let fill = () => {};

function PathList() {
  const [paths, setPaths] = useState<string[]>([]);
  useLayoutEffect(() => {
    fill = () => setPaths(PATHS);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the point is a second commit
    if (paths.length === PATHS.length) setPaths(PATHS.slice(1));
  }, [paths]);
  return (
    <ul className="flex w-72 flex-col text-control text-fg">
      {paths.map((path) => (
        <li key={path}>
          <MiddleTruncate text={path} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Many that come together are measured together: all are cut when the commit that brought them is
 * done, so before it is painted, also where the first of them goes again in that commit and where
 * `StrictMode` runs every effect twice (#548).
 */
export const ManyAtOnce: Story = {
  render: () => (
    <StrictMode>
      <PathList />
    </StrictMode>
  ),
  play: async ({ canvasElement, step }) => {
    flushSync(() => fill());
    // Read at once: no frame has been painted since.
    const names = [...canvasElement.querySelectorAll('[data-slot="middle-truncate"]')];
    const shown = names.map((name) => name.firstElementChild!.textContent);
    await step("each is there, and cut where it is too long", async () => {
      await expect(names).toHaveLength(PATHS.length - 1);
      for (const [i, cut] of shown.entries()) {
        const path = PATHS[i + 1]!;
        if (path.length > 60) await expect(cut).toMatch(/^https.*…\S{3}\.html$/);
        if (path.length < 36) await expect(cut).toBe(path);
      }
    });
    await step("each fills its room without running over", async () => {
      for (const name of names) {
        const text = name.firstElementChild!;
        await expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
      }
    });
  },
};
