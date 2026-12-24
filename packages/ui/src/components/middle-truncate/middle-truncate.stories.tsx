import type { Meta, StoryObj } from "@storybook/react-vite";
import { createRef, type ReactNode, StrictMode, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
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

/** What is cut in the places it stands in: a name, a path, a link, a title, and one that fits. */
const TEXTS = [
  "Backstube_Ofen_Nahaufnahme_bearbeitet_final_Druck.jpg",
  "/muster/herbst/angebote/preisliste-gesamt/seite-14",
  "https://muster.example/herbstkatalog-und-preisliste/uebersicht/2026.pdf",
  "Protokoll der Besprechung zum neuen Schaufenster im Haus am See",
  "Entwu\u0308rfe_Fru\u0308hjahr_und_Sommer_fu\u0308r_die_Backstube_Gru\u0308n.pdf",
  "Angebot.pdf",
];

function Places() {
  const places: [string, (name: ReactNode) => ReactNode][] = [
    ["Karte", (name) => <div className="w-60 rounded-xs bg-well px-2 py-1">{name}</div>],
    [
      "Zeile",
      (name) => (
        <div className="flex items-baseline gap-2">
          <span>Datei</span>
          {name}
          <span className="shrink-0 text-fg-muted">84 KB</span>
        </div>
      ),
    ],
    [
      "Tabelle",
      (name) => (
        <table className="w-full table-fixed">
          <tbody>
            <tr>
              <td className="py-1">{name}</td>
              <td className="w-20 py-1 ps-2 text-fg-muted">gestern</td>
            </tr>
          </tbody>
        </table>
      ),
    ],
  ];
  return (
    <div className="flex flex-col gap-4 text-control text-fg">
      {places.map(([place, stand]) => (
        <div key={place} data-place={place} className="flex flex-col gap-1">
          {TEXTS.map((text) => (
            <div key={text}>{stand(<MiddleTruncate text={text} />)}</div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Hebrew names, on a page of either way: the start is read first, and the extension ends it. */
const HEBREW = [
  "הצעת מחיר לחלון הראווה החדש של המאפייה ליד האגם",
  "הצעת_מחיר_לחלון_הראווה_החדש.pdf",
];

function BothWays() {
  return (
    <div className="flex flex-col gap-1 text-control text-fg">
      {(["ltr", "rtl"] as const).map((dir) =>
        [TEXTS[2]!, ...HEBREW].map((text) => (
          <div key={dir + text} dir={dir} className="w-52 rounded-xs bg-well px-2 py-1">
            <MiddleTruncate text={text} />
          </div>
        )),
      )}
    </div>
  );
}

/** From no room at all to one a long name fits in. */
const ROOMS = ["w-0", "w-4", "w-10", "w-20", "w-40", "w-60", "w-120"];

/** Names whose letters are written in parts: a cut goes through none of them. */
const IN_PARTS = [
  "Entwu\u0308rfe_Fru\u0308hjahr_und_Sommer_Gru\u0308n.pdf",
  "Urlaub_am_Meer_mit_der_Familie_👩‍👩‍👧📷👋🏽.zip",
  "Protokoll der Besprechung im Haus am See",
];

function Rooms() {
  return (
    <div className="flex flex-col gap-3 text-control text-fg">
      {ROOMS.map((room) => (
        <div key={room} data-room={room} className="flex flex-col gap-1">
          {IN_PARTS.map((text) => (
            <div key={text} className={`${room} bg-well`}>
              <MiddleTruncate text={text} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** A part as it comes from a server, before any script of the page has run. */
function FromServer({ children }: { children: ReactNode }) {
  return <div data-server dangerouslySetInnerHTML={{ __html: renderToString(children) }} />;
}

/**
 * The server's HTML, with no script run over it: cut by the style sheet, with the same end kept.
 * What a letter is too wide for stays free before that end, until the cut is measured (#611).
 */
export const BeforeItsScript: Story = {
  render: () => (
    <FromServer>
      <Places />
    </FromServer>
  ),
  parameters: { visual: { viewport: { width: 390, height: 640 } } },
};

/** The same for a text from right to left, on a page of either way. */
export const BeforeItsScriptBothWays: Story = {
  render: () => (
    <FromServer>
      <BothWays />
    </FromServer>
  ),
  parameters: { visual: { viewport: { width: 390, height: 260 } } },
};

/**
 * The two cuts side by side, from no room at all to one the name fits in: on the left the server's
 * HTML, on the right the same names measured. They end alike; the measured one may show a letter
 * more.
 */
export const ServerBesideScript: Story = {
  render: () => (
    <div className="flex gap-8">
      <section className="flex w-120 flex-col gap-2">
        <p className="text-sm text-fg-muted">Vom Server</p>
        <FromServer>
          <Rooms />
        </FromServer>
      </section>
      <section className="flex w-120 flex-col gap-2">
        <p className="text-sm text-fg-muted">Nachgemessen</p>
        <Rooms />
      </section>
    </div>
  ),
  parameters: { visual: { viewport: { width: 1064, height: 660 } } },
};

/** The room in px in which a letter, the ellipsis and every end used here stand whole. */
const ROOMY = 90;

/** What the style sheet cut is measured, and nothing around it moves (#611). */
export const TakesOver: Story = {
  render: () => (
    <FromServer>
      <Places />
      <BothWays />
      <Rooms />
    </FromServer>
  ),
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector<HTMLElement>("[data-server]")!;
    const names = [...host.querySelectorAll<HTMLElement>('[data-slot="middle-truncate"]')];
    const textOf = (name: Element) => name.querySelector(".sr-only")!.textContent;
    const drawnWidth = (element: Element, part: string) =>
      parseFloat(getComputedStyle(element, part).width);
    /** How wide a text is in a name's font, where nothing cuts it. */
    const widthOf = (name: Element, text: string) => {
      const probe = document.createElement("span");
      probe.style.cssText = "position:absolute;white-space:pre";
      probe.textContent = text;
      name.append(probe);
      const { width } = probe.getBoundingClientRect();
      probe.remove();
      return width;
    };
    /** Every box that is not a name's own inside. */
    const boxes = () =>
      [...host.querySelectorAll("*")]
        .filter((element) => !element.parentElement!.closest('[data-slot="middle-truncate"]'))
        .map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return [x, y, width, height];
        });
    await document.fonts.ready;
    const before = boxes();

    await step("before it, a text that fits stands whole and a long one is cut", async () => {
      for (const name of names) {
        const cut = name.firstElementChild!.firstElementChild as HTMLElement;
        const room = name.getBoundingClientRect().width;
        const long = widthOf(name, textOf(name)) > room + 0.5;
        await expect(cut.getBoundingClientRect().width).toBeCloseTo(long ? room : 0, 1);
        if (!long) continue;
        const { start, end } = cut.dataset;
        // The start gives way, and the end stands whole where there is room for a letter before it.
        await expect(drawnWidth(cut, "::before")).toBeLessThan(widthOf(name, start!));
        if (room < ROOMY) continue;
        await expect(drawnWidth(cut, "::after")).toBeCloseTo(widthOf(name, end!), 0);
      }
    });
    await step("before it, the page holds each text once", async () => {
      for (const name of names) {
        await expect(name.innerText.trim()).toBe(textOf(name));
      }
    });
    const cuts = names.map((name) => ({
      end: name.querySelector<HTMLElement>("[data-end]")!.dataset.end!,
      long: widthOf(name, textOf(name)) > name.getBoundingClientRect().width + 0.5,
    }));

    const errors: unknown[] = [];
    const root = hydrateRoot(
      host,
      <>
        <Places />
        <BothWays />
        <Rooms />
      </>,
      { onRecoverableError: (error) => errors.push(error) },
    );
    await waitFor(() => expect(host.querySelector("[data-end]")).toBeNull());

    await step("after it, nothing around the names has moved", async () => {
      await expect(errors).toEqual([]);
      await expect(boxes()).toEqual(before);
    });
    await step("after it, each long text ends as it did", async () => {
      for (const [i, name] of names.entries()) {
        const shown = name.firstElementChild!.textContent;
        const { end, long } = cuts[i]!;
        if (!long) await expect(shown).toBe(textOf(name));
        else await expect(shown).toContain("…");
        // Where there is less room, the measured cut gives up the kept letters one by one.
        if (long && name.clientWidth >= ROOMY) await expect(shown.endsWith(end)).toBe(true);
      }
    });
    root.unmount();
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

/** Pages as a list of them has them, one short enough to stand whole. */
const PAGES = [
  "https://muster.example/herbst/angebote/seite-1.html",
  "Protokoll der Besprechung zum neuen Schaufenster im Haus am See",
  "Angebot.pdf",
];

/**
 * What is copied is the text as it is, once: not the ellipsis, not a second time what is read out.
 * So it is in a table's column as in one name or a part of it, before the cut is measured and after
 * it, and nothing of it is seen (#695).
 */
export const CopiedOnce: Story = {
  render: () => (
    <div className="flex flex-col gap-4 text-control text-fg">
      <table data-testid="measured" className="w-72 table-fixed">
        <tbody>
          {PAGES.map((page) => (
            <tr key={page}>
              <td className="py-1">
                <MiddleTruncate text={page} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <FromServer>
        <div className="w-72">
          <MiddleTruncate text={PAGES[0]!} />
        </div>
      </FromServer>
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const selection = window.getSelection()!;
    /** What the browser reads once a `copy` has been heard, without the empty lines between rows. */
    const copied = () => {
      const { anchorNode } = selection;
      const from = anchorNode instanceof Element ? anchorNode : anchorNode!.parentElement!;
      from.dispatchEvent(new ClipboardEvent("copy", { bubbles: true, cancelable: true }));
      return selection
        .toString()
        .split("\n")
        .filter((line) => line.trim());
    };
    const table = canvas.getByTestId("measured");
    const names = [...table.querySelectorAll('[data-slot="middle-truncate"]')];
    const seen = () => names.map((name) => name.firstElementChild!.textContent);
    await waitFor(() => expect(seen()[0]).toContain("…"));
    const cuts = seen();
    const isBack = () => waitFor(() => expect(seen()).toEqual(cuts));

    await step("a column of names gives each once, cut or not", async () => {
      selection.selectAllChildren(table);
      await expect(copied()).toEqual(PAGES);
      await isBack();
      // What was marked still is.
      await expect(copied()).toEqual(PAGES);
      await isBack();
    });
    await step("one name gives its text", async () => {
      for (const [i, name] of names.entries()) {
        selection.selectAllChildren(name);
        await expect(copied()).toEqual([PAGES[i]]);
        await isBack();
      }
    });
    await step("a part marked over the ellipsis gives what it stands for", async () => {
      const text = names[1]!.firstElementChild!.firstChild!;
      const gap = cuts[1]!.indexOf("…");
      selection.setBaseAndExtent(text, gap - 3, text, gap + 3);
      const [part] = copied();
      await expect(PAGES[1]).toContain(part);
      await expect(part!.startsWith(cuts[1]!.slice(gap - 3, gap))).toBe(true);
      await expect(part!.endsWith(cuts[1]!.slice(gap + 1, gap + 3))).toBe(true);
      await isBack();
      await expect([selection.anchorOffset, selection.focusOffset]).toEqual([gap - 3, gap + 3]);
    });
    await step("a name that is not marked is left alone", async () => {
      selection.selectAllChildren(names[0]!);
      copied();
      await expect(seen()[1]).toBe(cuts[1]);
      await isBack();
    });
    await step("a name from the server gives it as well", async () => {
      selection.selectAllChildren(canvasElement.querySelector("[data-server]")!);
      await expect(copied()).toEqual([PAGES[0]]);
    });
    selection.removeAllRanges();
  },
};

/**
 * In a column whose width the browser sets by the content, beside one that does not wrap, on a
 * phone: without a width of its own a name gives way down to its ellipsis; with `w-max max-w-64` it
 * has the room of its text, up to 16rem, and the table scrolls.
 */
export const InATable: Story = {
  render: () => (
    <div className="flex flex-col gap-6 text-control text-fg">
      {[undefined, "w-max max-w-64"].map((width) => (
        <div key={width ?? "none"} className="overflow-x-auto" tabIndex={0}>
          <p className="pb-1 text-sm text-fg-muted">
            {width ? "Mit eigener Breite" : "Ohne eigene Breite"}
          </p>
          <table className="w-full">
            <tbody>
              {PAGES.map((page) => (
                <tr key={page} className="border-t border-line">
                  <td className="py-1.5 pe-4">
                    <MiddleTruncate text={page} className={width} />
                  </td>
                  <td className="py-1.5 whitespace-nowrap text-fg-muted">
                    Zuletzt vor dem Umzug der Backstube geändert
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  ),
  parameters: { visual: { viewport: { width: 390, height: 310 } } },
};
