import { InstagramIcon, Linkedin01Icon, Mail01Icon, YoutubeIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, waitFor, within } from "storybook/test";

import { DatabaseView } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import type { DatabaseViewLook } from "./database-view-context";
import type { DatabaseTableNarrow } from "./database-view-list";
import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

// Several options in a table's cell that is narrower than they are: whole chips, then a count.
const meta = {
  title: "Components/DatabaseViewChips",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 420 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const THEMES: DatabaseProperty = {
  id: "themen",
  label: "Themen",
  type: "multiSelect",
  options: [
    { id: "rezepte", label: "Rezepte", color: "orange" },
    { id: "nachhaltig", label: "Nachhaltigkeit", color: "green" },
    { id: "kulissen", label: "Hinter den Kulissen", color: "brown" },
    { id: "termine", label: "Veranstaltungen", color: "purple" },
    { id: "team", label: "Team", color: "blue" },
    { id: "ki", label: "KI", color: "pink" },
  ],
};
/** Options with a symbol of their own before the word. */
const CHANNELS: DatabaseProperty = {
  id: "kanal",
  label: "Kanäle",
  type: "multiSelect",
  options: [
    { id: "instagram", label: "Instagram", color: "pink", icon: InstagramIcon },
    { id: "linkedin", label: "LinkedIn", color: "blue", icon: Linkedin01Icon },
    { id: "rundbrief", label: "Rundbrief", color: "orange", icon: Mail01Icon },
    { id: "youtube", label: "YouTube", color: "red", icon: YoutubeIcon },
  ],
};
const PROPERTIES: DatabaseProperty[] = [
  THEMES,
  { ...THEMES, id: "fest", label: "Vom Kunden", readOnly: true },
  CHANNELS,
  {
    id: "stand",
    label: "Stand",
    type: "status",
    options: [
      { id: "rueckmeldung", label: "Wartet auf Rückmeldung", color: "yellow", phase: "doing" },
      { id: "fertig", label: "Veröffentlicht", color: "green", phase: "done" },
    ],
  },
  { id: "erscheint", label: "Erscheint", type: "date" },
];

const post = (id: string, title: string, themen: string[], stand = "fertig"): DatabaseItem => ({
  id,
  title,
  values: {
    themen,
    fest: themen,
    kanal: themen.length > 1 ? ["instagram", "rundbrief", "youtube"] : ["linkedin"],
    stand,
    erscheint: "2026-12-23",
  },
});

const ITEMS: DatabaseItem[] = [
  post("herbst", "Warum die Herbstkarte ohne Kürbissuppe auskommt", ["rezepte", "nachhaltig"]),
  post("backstube", "Ein Tag in der Backstube", ["kulissen"]),
  post(
    "advent",
    "Einladung zum Adventssingen",
    ["termine", "kulissen", "nachhaltig"],
    "rueckmeldung",
  ),
  post("alles", "Jahresrückblick", ["team", "rezepte", "kulissen", "termine", "nachhaltig", "ki"]),
  post("kurz", "Neue Rezeptsuche", ["ki", "team", "rezepte"]),
];

type DemoProps = {
  view?: "table" | "list" | "board";
  narrow?: DatabaseTableNarrow;
  /** The width set for the columns of chips, in px. */
  width?: number;
  chips?: DatabaseViewLook["chips"];
  shown?: string[];
  renderNote?: (item: DatabaseItem) => ReactNode;
};

function Demo({
  view = "table",
  narrow,
  width,
  chips = "filled",
  shown = ["themen", "fest", "stand", "erscheint"],
  renderNote,
}: DemoProps) {
  const [items, setItems] = useState(ITEMS);
  const [views, setViews] = useState<DatabaseViewConfig[]>([
    {
      id: view,
      label: "Beiträge",
      type: view,
      groupBy: view === "board" ? "stand" : null,
      shown,
      widths: width === undefined ? undefined : { themen: width, fest: width, kanal: width },
    },
  ]);
  return (
    <div data-testid="box">
      <DatabaseView
        aria-label="Beiträge"
        properties={PROPERTIES}
        items={items}
        onItemsChange={(next) => setItems(next)}
        views={views}
        onViewsChange={setViews}
        look={{ chips }}
        can={{ create: false }}
        onOpen={() => undefined}
        renderNote={renderNote}
      >
        <DatabaseViewContent tableNarrow={narrow} />
      </DatabaseView>
    </div>
  );
}

/**
 * The posts a bakery plans, each with its themes. The chips that have room stand whole, and
 * „+2“ after them says how many are not shown; the value's menu holds them all.
 */
export const Default: Story = {
  render: () => <Demo />,
};

/** A table that scrolls sideways gives such a column up to 14rem, and counts what is over that. */
export const Sideways: Story = {
  render: () => <Demo narrow="scroll" />,
};

/** The narrowest these columns get: one chip, cut but still a word, and the count. */
export const Narrowest: Story = {
  parameters: { visual: { viewport: { width: 928, height: 420 } } },
  render: () => <Demo width={0} />,
};

/** The same in the dot look. A symbol after the dot has its room on top. */
export const NarrowestDots: Story = {
  parameters: { visual: { viewport: { width: 928, height: 420 } } },
  render: () => <Demo width={0} chips="dot" shown={["themen", "kanal", "stand", "erscheint"]} />,
};

/** A phone's table. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
  render: () => <Demo />,
};

/** A list has the height: its chips wrap, and two records' stand further apart than one's lines. */
export const List: Story = {
  parameters: { visual: { viewport: { width: 928, height: 560 } } },
  render: () => <Demo view="list" />,
};

/** The values of several options in a view, in the order of the records and their columns. */
const linesIn = (root: Element) => [
  ...root.querySelectorAll<HTMLElement>(
    '[data-slot="database-view-value"][data-type="multiSelect"]',
  ),
];
const chipsOf = (line: Element) => [
  ...line.querySelectorAll<HTMLElement>('[data-slot="database-view-option"]'),
];
const wordOf = (chip: Element) => {
  const word = chip.querySelector<HTMLElement>(".truncate");
  if (!word) throw new Error("A chip without a word");
  return word;
};
const isCut = (chip: Element) => wordOf(chip).scrollWidth > wordOf(chip).clientWidth + 1;
/** What of a line stands on its first line, which is the one shown. */
const inSight = (parts: HTMLElement[], line: Element) => {
  const { bottom } = line.getBoundingClientRect();
  return parts.filter((part) => part.getBoundingClientRect().top < bottom - 2);
};
/** The count a reader sees: the one no chip stands on. */
const countOf = (line: HTMLElement) => {
  const counts = [...line.querySelectorAll<HTMLElement>('[data-slot="database-view-more"]')];
  const open = inSight(counts, line).filter((count) => {
    const next = count.parentElement?.nextElementSibling;
    return !(next instanceof HTMLElement && inSight([next], line).length > 0);
  });
  for (const count of open) {
    if (count.getBoundingClientRect().right > line.getBoundingClientRect().right + 0.6)
      throw new Error(`The count is cut in: ${line.textContent}`);
  }
  return open.map((count) => count.dataset.count).join();
};

/**
 * As a test, over the widths a column takes: a chip stands whole, or alone and cut; the count is
 * right and in sight; and every option stays in the page for assistive tech, the count does not.
 */
export const WholeOrCounted: Story = {
  render: () => <Demo />,
  play: async ({ canvas, canvasElement }) => {
    const box = canvas.getByTestId("box");
    const seen = new Set<string>();
    for (const rem of [24, 46, 58, 64, 72, 78, 84]) {
      box.style.width = `${rem}rem`;
      await waitFor(() =>
        expect(canvas.getByRole("grid").getBoundingClientRect().width).toBe(rem * 16),
      );
      for (const line of linesIn(canvasElement).filter((el) => el.offsetParent !== null)) {
        const chips = chipsOf(line);
        const shown = inSight(chips, line);
        const left = chips.length - shown.length;
        const at = `${line.textContent} at ${rem}rem`;
        await expect(countOf(line), at).toBe(left === 0 ? "" : `+${left}`);
        if (shown.length > 1) await expect(shown.some(isCut), at).toBe(false);
        await expect(line.textContent, at).not.toContain("+");
        seen.add(`${left}`);
      }
    }
    // The widths above are worth something only if chips were left out, and were not.
    await expect(seen.has("0") && seen.size > 2).toBe(true);
  },
};

/**
 * The least, as a test: a column of several options is not set narrower than one of them reads
 * beside the count, 120px, and 136 where a symbol stands after its dot. One option keeps 96.
 */
export const LeastWidth: Story = {
  render: () => <Demo width={0} chips="dot" shown={["themen", "kanal", "stand", "erscheint"]} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const headerOf = (name: string) => canvas.getByRole("columnheader", { name });
    const width = (name: string) => headerOf(name).getBoundingClientRect().width;
    await waitFor(() => expect(width("Themen")).toBe(120));
    await expect(width("Kanäle")).toBe(136);
    for (const line of linesIn(canvasElement)) {
      const [first] = chipsOf(line);
      if (first && isCut(first)) {
        await expect(wordOf(first).clientWidth, line.textContent ?? "").toBeGreaterThan(36);
      }
    }
    within(headerOf("Stand")).getByRole("separator").focus();
    await userEvent.keyboard("{Home}");
    await waitFor(() => expect(width("Stand")).toBe(96));
  },
};

/** As a test: a list's records keep 8px between their chips, and one line high is still 40px. */
export const ListRoom: Story = {
  render: () => <Demo view="list" shown={["themen"]} />,
  play: async ({ canvas, canvasElement }) => {
    canvas.getByTestId("box").style.width = "30rem";
    const rows = [...canvasElement.querySelectorAll('[data-slot="database-view-row"]')];
    const heights = () => rows.map((row) => row.getBoundingClientRect().height);
    await waitFor(() => expect(Math.max(...heights())).toBeGreaterThan(60));
    await expect(Math.min(...heights())).toBe(40);
    for (const row of rows) {
      const { top, bottom } = row.getBoundingClientRect();
      for (const chip of chipsOf(row)) {
        const box = chip.getBoundingClientRect();
        await expect(box.top - top).toBeGreaterThanOrEqual(4);
        await expect(bottom - box.bottom).toBeGreaterThanOrEqual(4);
      }
    }
  },
};

/** A record's note stands under the last line of its chips, as a test, and none on them. */
export const ListNotes: Story = {
  render: () => (
    <Demo
      view="list"
      shown={["themen"]}
      renderNote={({ id }) =>
        id === "backstube" ? null : (
          <span>Der Entwurf wartet seit dem 18. Dezember auf die Freigabe der Bäckerei.</span>
        )
      }
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    canvas.getByTestId("box").style.width = "24rem";
    const rows = [...canvasElement.querySelectorAll('[data-slot="database-view-row"]')];
    await waitFor(() =>
      expect(rows.some((row) => row.getBoundingClientRect().height > 100)).toBe(true),
    );
    for (const row of rows) {
      const note = row.querySelector('[data-slot="database-view-note"]');
      const ends = chipsOf(row).map((chip) => chip.getBoundingClientRect().bottom);
      if (note) {
        await expect(note.getBoundingClientRect().top).toBeGreaterThanOrEqual(Math.max(...ends));
      }
    }
  },
};
