import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";

import type { SearchDockLook } from "@/components/search-dock/search-dock";
import { QuoteList, type QuoteListProps } from "@/components/search-dock/search-dock-sample";

/**
 * The looks of the `SearchDock` still to be picked, each beside its other candidate at real
 * size. Every frame is a live list: open the dock, type, point at the suggestions. The keys
 * F and `/` are off here (two docks would answer at once); the round key opens a closed one.
 */
const meta = {
  title: "Lab/SearchDock picks",
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 1400, height: 760 }, clip: "viewport" },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

type Candidate = { name: string; note: string; look?: SearchDockLook } & Omit<
  QuoteListProps,
  "look" | "className" | "caption"
>;

function Frame({ name, note, look, ...list }: Candidate) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="flex items-baseline gap-2 px-1">
        <span className="font-medium text-fg">{name}</span>
        <span className="text-sm text-fg-muted">{note}</span>
      </figcaption>
      <QuoteList
        look={look}
        aria-label={`Angebote suchen: ${name}`}
        shortcut={false}
        trigger="always"
        className="h-[640px] rounded-xl border border-hairline p-4"
        {...list}
      />
    </figure>
  );
}

function Board({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-6 bg-ground p-6">{children}</div>;
}

const typed = { text: "mu", tokens: [{ key: "status", value: "offen" }] };

/** Where the suggestions stand: inside the dock, which grows upward, or on a sheet above it. */
export const Suggestions: Story = {
  render: () => (
    <Board>
      <Frame
        name="Eins"
        note="Die Vorschläge wachsen die Leiste nach oben"
        defaultOpen
        start={typed}
      />
      <Frame
        name="Abgesetzt"
        note="Ein eigenes Blatt 8px über der Leiste"
        look={{ suggestions: "detached" }}
        defaultOpen
        start={typed}
      />
    </Board>
  ),
};

/** What the dock is cut from over a light page: the dark sheet, or the light one. */
export const Ground: Story = {
  render: () => (
    <Board>
      <Frame name="Ink" note="Dunkel, wie die Auswahlleiste" defaultOpen start={typed} />
      <Frame
        name="Paper"
        note="Hell, ein Blatt der Seite"
        ground="paper"
        defaultOpen
        start={typed}
      />
    </Board>
  ),
};

/**
 * How the highlighted suggestion is marked: washed at once, as in every list of the kit, or
 * one wash that glides from row to row. Point at the rows, or use the arrow keys in the field.
 */
export const Highlight: Story = {
  render: () => (
    <Board>
      <Frame name="Sofort" note="Die Zeile färbt sich sofort" defaultOpen start={typed} />
      <Frame
        name="Gleitend"
        note="Eine Fläche gleitet zur Zeile (glide)"
        look={{ highlight: "travel" }}
        defaultOpen
        start={typed}
      />
    </Board>
  ),
  parameters: {
    visual: {
      target: 'figure:nth-child(2) [data-slot="search-dock-item"][data-kind="recent"]',
      motion: [
        {
          name: "travel",
          hover: 'figure:nth-child(2) [data-slot="search-dock-item"][data-kind="item"]',
          frames: 8,
        },
      ],
    },
  },
};

/** The filters in the field: raised plugs, or flat like a badge. */
export const Chips: Story = {
  render: () => (
    <Board>
      <Frame
        name="Stecker"
        note="Erhaben, wie ein Chip für sich"
        defaultOpen
        start={{ text: "", tokens: [{ key: "status", value: "offen" }, { key: "overdue" }] }}
      />
      <Frame
        name="Flach"
        note="Ruhig, wie ein Badge"
        look={{ chips: "flat" }}
        defaultOpen
        start={{ text: "", tokens: [{ key: "status", value: "offen" }, { key: "overdue" }] }}
      />
    </Board>
  ),
};

/** The closed dock with a search on: a round pill, or the dock's 12px corner. */
export const Pill: Story = {
  render: () => (
    <Board>
      <Frame name="Rund" note="Eine Pille" start={{ text: "mimi", tokens: [{ key: "overdue" }] }} />
      <Frame
        name="Kante"
        note="Die Ecke der Leiste (12px)"
        look={{ pill: "cut" }}
        start={{ text: "mimi", tokens: [{ key: "overdue" }] }}
      />
    </Board>
  ),
};

/** Which group stands nearest the field, where the eye is and where ↑ goes first. */
export const Order: Story = {
  render: () => (
    <Board>
      <Frame name="Filter unten" note="Filter am Feld, Treffer oben" defaultOpen start={typed} />
      <Frame
        name="Treffer unten"
        note="Treffer am Feld, Filter oben"
        look={{ order: "items-near" }}
        defaultOpen
        start={typed}
      />
    </Board>
  ),
};

/**
 * What Enter does on the words: the dock closes and leaves the list in view (the pill says the
 * search), or it stays open for the next word. Type in each field and press Enter.
 */
export const Enter: Story = {
  render: () => (
    <Board>
      <Frame name="Schließen" note="Enter sucht und schließt" defaultOpen />
      <Frame
        name="Offen bleiben"
        note="Enter sucht, die Leiste bleibt"
        look={{ enter: "stay" }}
        defaultOpen
      />
    </Board>
  ),
};

/** On a phone, where the round key stands: in the middle of the foot, or at its right. */
export const PhoneKey: Story = {
  render: () => (
    <div className="flex gap-6 bg-ground p-6">
      {(
        [
          { name: "Mitte", note: "Wo die Leiste aufsteigt", look: {} },
          { name: "Ecke", note: "Rechts unten", look: { key: "corner" } },
        ] satisfies { name: string; note: string; look: SearchDockLook }[]
      ).map((candidate) => (
        <figure key={candidate.name} className="flex w-[390px] flex-col gap-2">
          <figcaption className="flex items-baseline gap-2 px-1">
            <span className="font-medium text-fg">{candidate.name}</span>
            <span className="text-sm text-fg-muted">{candidate.note}</span>
          </figcaption>
          <QuoteList
            look={candidate.look}
            aria-label={`Angebote suchen: ${candidate.name}`}
            shortcut={false}
            trigger="always"
            className="h-[700px] rounded-xl border border-hairline p-3"
          />
        </figure>
      ))}
    </div>
  ),
  parameters: { visual: { viewport: { width: 900, height: 800 } } },
};
