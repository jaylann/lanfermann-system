import { News01Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor, within } from "storybook/test";

import { Ground } from "@/components/ground/ground";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import type { DatabaseViewLook } from "./database-view-context";
import { DatabaseViewSwitch } from "./database-view-switch";
import {
  DatabaseViewFilter,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "./database-view-toolbar";
import { OptionChip } from "./option-chip";
import { OptionSymbol } from "./option-symbol";
import type { DatabaseItem, DatabaseOption, DatabaseProperty, DatabaseViewConfig } from "./types";

// The pictures of options on every ground: a black mark drawn in the word's colour (`srcTone`), a
// mark in two versions (`srcDark`), and one that keeps its own colours (#464).
const meta = {
  title: "Components/DatabaseViewPictures",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 560 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** A mark drawn here, so a story loads nothing from a network; nothing stands behind it. */
const picture = (shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${shape}</svg>`,
  )}`;

const waves = `<path d="M4 11c4-5 8-5 12 0s8 5 12 0M4 22c4-5 8-5 12 0s8 5 12 0" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round"/>`;
const stamp = (face: string, sign: string) =>
  `<rect x="2" y="2" width="28" height="28" rx="8" fill="${face}"/><path d="M11 22V10l11 12V10" fill="none" stroke="${sign}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
const sun = `<circle cx="16" cy="16" r="13" fill="#e8a020"/><circle cx="16" cy="16" r="5" fill="#fff"/>`;

const WAVES: DatabaseOption = {
  id: "wellen",
  label: "Wellenfunk",
  color: "gray",
  src: picture(waves),
  srcTone: "mono",
};
const STAMP: DatabaseOption = {
  id: "stempel",
  label: "Nachbarnetz",
  src: picture(stamp("#111", "#fff")),
  srcDark: picture(stamp("#fff", "#111")),
};
const SUN: DatabaseOption = {
  id: "sonne",
  label: "Tagblatt",
  color: "yellow",
  src: picture(sun),
};
/** Its picture does not load: its drawn symbol stands in. */
const LOST: DatabaseOption = {
  id: "ohne",
  label: "Hauspost",
  color: "blue",
  src: "data:image/png;base64,AAAA",
  srcTone: "mono",
  icon: News01Icon,
};
const OPTIONS = [WAVES, STAMP, SUN, LOST];

const PROPERTIES: DatabaseProperty[] = [
  { id: "netz", label: "Netzwerk", type: "select", options: OPTIONS },
  {
    id: "auch",
    label: "Auch auf",
    type: "multiSelect",
    options: OPTIONS.map((option) => ({ ...option, color: "purple" })),
  },
  { id: "tag", label: "Erscheint", type: "date" },
];

const post = (
  id: string,
  title: string,
  netz: string,
  auch: string[],
  tag: string,
): DatabaseItem => ({ id, title, values: { netz, auch, tag } });

const POSTS: DatabaseItem[] = [
  post("b1", "Der neue Tisch steht", "wellen", ["stempel"], "2026-12-15"),
  post("b2", "Drei Hölzer im Vergleich", "wellen", ["sonne", "ohne"], "2026-12-17"),
  post("b3", "Offene Werkstatt am Samstag", "stempel", ["wellen", "sonne"], "2026-12-18"),
  post("b4", "Wie eine Treppe entsteht", "sonne", [], "2026-12-21"),
  post("b5", "Betriebsferien ab dem 23.", "ohne", ["wellen", "stempel"], "2026-12-22"),
];

const VIEWS: DatabaseViewConfig[] = [
  { id: "tafel", label: "Tafel", type: "board", groupBy: "netz", shown: ["auch"] },
  { id: "tabelle", label: "Tabelle", type: "table" },
  {
    id: "kalender",
    label: "Kalender",
    type: "calendar",
    calendar: { date: "tag" },
    shown: ["netz"],
  },
];

function Posts({
  view = "tafel",
  look,
  filter,
}: {
  view?: string;
  look?: Partial<DatabaseViewLook>;
  filter?: boolean;
}) {
  const [items, setItems] = useState(POSTS);
  return (
    <DatabaseView
      aria-label="Beiträge"
      properties={PROPERTIES}
      items={items}
      onItemsChange={setItems}
      views={VIEWS}
      defaultView={view}
      look={look}
      today="2026-12-21"
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewFilter defaultOpen={filter} />
      </DatabaseViewToolbar>
      <DatabaseViewContent />
    </DatabaseView>
  );
}

/** In the heads of a board and on its cards. */
export const Board: Story = { render: () => <Posts /> };

/** In a table with quiet chips, the hue as a dot. */
export const TableDots: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 340 } } },
  render: () => <Posts view="tabelle" look={{ chips: "dot" }} />,
};

/** In a calendar the picture marks the entry. */
export const Calendar: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 760 } } },
  render: () => <Posts view="kalender" />,
};

const GROUNDS = [
  { ground: "paper", name: "Papier" },
  { ground: "tint", name: "Tönung" },
  { ground: "ink", name: "Tinte" },
  { ground: "indigo", name: "Indigo" },
] as const;

function Chips({ name }: { name: string }) {
  return (
    <div data-testid={name} className="flex flex-wrap items-center gap-2 bg-ground p-4">
      <span className="w-24 text-sm text-fg-muted">{name}</span>
      {OPTIONS.map((option) => (
        <OptionChip key={option.id} option={option} />
      ))}
    </div>
  );
}

/** On every ground in the page's own mode, and in a light scope that stays light in the dark. */
export const Grounds: Story = {
  parameters: { visual: { viewport: { width: 640, height: 360 } } },
  render: () => (
    <div className="flex flex-col">
      {GROUNDS.map(({ ground, name }) => (
        <Ground key={ground} ground={ground}>
          <Chips name={name} />
        </Ground>
      ))}
      <Ground ground="paper" mode="light">
        <Chips name="Immer hell" />
      </Ground>
    </div>
  ),
};

/**
 * As a test: which of two versions shows on each ground, in both modes and inside a light scope of
 * a dark page, that a picture of one colour takes the word's, and that one that does not load
 * gives way to the symbol.
 */
export const GroundsChosen: Story = {
  render: () => (
    <>
      <Ground ground="paper">
        <Chips name="Papier" />
      </Ground>
      <Ground ground="ink">
        <Chips name="Tinte" />
      </Ground>
      <Ground ground="paper" mode="dark">
        <Chips name="Dunkel" />
        <Ground ground="paper" mode="light">
          <Chips name="Hell im Dunkeln" />
        </Ground>
      </Ground>
    </>
  ),
  play: async ({ canvas }) => {
    const page = document.documentElement.dataset.mode === "dark" ? "dark" : "light";
    const shown = (name: string) => {
      const chip = within(canvas.getByTestId(name)).getByText("Nachbarnetz").parentElement!;
      const pictures = [...chip.querySelectorAll("img")];
      // The version that does not show is masked away as a whole.
      return pictures
        .filter(
          (image) => !getComputedStyle(image.parentElement!).maskImage.includes("rgba(0, 0, 0, 0)"),
        )
        .map((image) => (image.src === STAMP.srcDark ? "dark" : "light"));
    };
    await expect(shown("Papier")).toEqual([page]);
    await expect(shown("Tinte")).toEqual(["dark"]);
    await expect(shown("Dunkel")).toEqual(["dark"]);
    // One light scope deep only: on a dark page the dark region inside it is the page's own.
    await expect(shown("Hell im Dunkeln")).toEqual(["light"]);

    for (const name of ["Papier", "Tinte", "Dunkel"]) {
      const row = within(canvas.getByTestId(name));
      const word = row.getByText("Wellenfunk");
      const shape = word.parentElement!.querySelector("rect")!;
      await expect(getComputedStyle(shape).fill).toBe(getComputedStyle(word).color);
      const lost = row.getByText("Hauspost").parentElement!;
      await waitFor(() =>
        expect(lost.querySelector('[data-slot="database-view-option-icon"]')).not.toBeNull(),
      );
      await expect(lost.querySelector("rect")).toBeNull();
    }
  },
};

/** As a test: a menu of options (the filter's) shows the pictures as the chips do. */
export const InMenus: Story = {
  render: () => <Posts />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Filter/ }));
    const page = within(document.body);
    await userEvent.click(await page.findByRole("menuitem", { name: "Netzwerk" }));
    const entry = await page.findByRole("menuitemcheckbox", { name: "Wellenfunk" });
    await expect(entry.querySelector('[data-slot="database-view-option-shape"]')).not.toBeNull();
    await expect(
      page.getByRole("menuitemcheckbox", { name: "Nachbarnetz" }).querySelectorAll("img"),
    ).toHaveLength(2);
  },
};

/** As a test: an empty address is no picture, so the icon stands, and `src` on every ground. */
export const EmptyAddress: Story = {
  render: () => (
    <div className="flex gap-2 text-fg">
      <span data-testid="leer">
        <OptionSymbol option={{ src: "", icon: LOST.icon }} />
      </span>
      <span data-testid="eine">
        <OptionSymbol option={{ src: STAMP.src, srcDark: "" }} />
      </span>
    </div>
  ),
  play: async ({ canvas }) => {
    const empty = canvas.getByTestId("leer");
    await expect(empty.querySelector('[data-slot="database-view-option-icon"]')).not.toBeNull();
    await expect(empty.querySelector('[data-slot="database-view-option-picture"]')).toBeNull();
    await expect(canvas.getByTestId("eine").querySelectorAll("img")).toHaveLength(1);
  },
};
