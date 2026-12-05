import "./story-toolbar-narrow.css";

import { useState } from "react";

import { DatabaseView } from "@/components/database-view/database-view";
import { DatabaseViewContent } from "@/components/database-view/database-view-content";
import {
  DatabaseViewFilter,
  DatabaseViewNew,
  DatabaseViewOptions,
  DatabaseViewSearch,
  DatabaseViewSort,
  DatabaseViewSwitch,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "@/components/database-view/database-view-toolbar";
import { ITEMS, PROPERTIES, VIEWS } from "@/components/database-view/story-data";
import { SearchDock, type SearchDockValue } from "@/components/search-dock/search-dock";

import {
  DecisionBoard,
  type DecisionCell,
  type DecisionOption,
  type OptionLetter,
} from "./story-decision-board";

/**
 * PR #196: on stage, in a 390px window the toolbar's search (`flex-1`, with no floor) is
 * squeezed to the 28px its row has left, and the row pushes the page to 423px. Each column here
 * is a 390px window with the page's 16px margin, showing the top of the joinery's jobs as a
 * list, as on a phone:
 *
 * - A, the PR: the search keeps `min(100%, 11rem)`, so it and „Neu“ wrap to a second row.
 * - B: „Neu“ shows its symbol alone, as the toolbar's other keys already do below 40rem (and as
 *   an `ActionBar`'s actions do), so it stays on the first row; the search takes the second.
 * - C: „Neu“ as in B, and the search leaves the toolbar for the `SearchDock`, the kit's search
 *   at the window's foot, raised on a phone by its round key.
 *
 * The page around the columns is wide, so the toolbar's own rules for a narrow window are
 * applied by `story-toolbar-narrow.css`; the options are composed from the existing parts.
 */
const options: DecisionOption[] = [
  {
    letter: "A",
    name: "Zweite Zeile",
    note: "Die Suche behält mindestens 11 rem (176 px) und rückt mit „Neu“ in eine zweite Zeile.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Suche allein darunter",
    note: "„Neu“ zeigt nur sein Symbol und bleibt oben bei den anderen Tasten; die Suche hat die zweite Zeile für sich.",
  },
  {
    letter: "C",
    name: "Suche unten im Dock",
    note: "„Neu“ als Symbol, alles in einer Zeile; gesucht wird über die runde Taste am Fuß des Fensters, die das Such-Dock öffnet.",
  },
];

/** „Neu“ with its symbol alone; the word stays its name for assistive tech. */
function NewSymbol() {
  return (
    <DatabaseViewNew>
      <span className="sr-only">Neu</span>
    </DatabaseViewNew>
  );
}

/** What follows the three keys that shape the view, by option. */
function ToolbarEnd({ letter }: { letter: OptionLetter }) {
  switch (letter) {
    case "A":
      return (
        <>
          <DatabaseViewSearch />
          <DatabaseViewNew />
        </>
      );
    case "B":
      // In the order they are read and focused: the first row, then the search.
      return (
        <>
          <NewSymbol />
          <DatabaseViewSearch />
        </>
      );
    case "C":
      return <NewSymbol />;
    case "D":
      // No option D on this board.
      return null;
    default: {
      const never: never = letter;
      return never;
    }
  }
}

/**
 * The list with its first two groups: what a phone shows above the fold. A cell holds all of it,
 * so nothing is clipped (a clipped row would still be read, and measured by axe on the page's
 * ground).
 */
const PHONE_VIEWS = VIEWS.map((view) =>
  view.id === "liste" ? { ...view, hiddenGroups: ["arbeit", "abnahme", "fertig"] } : view,
);

function Phone({ cell }: { cell: DecisionCell }) {
  const letter = cell.option.letter;
  const [search, setSearch] = useState<SearchDockValue>({ text: "", tokens: [] });
  const docked = letter === "C";
  return (
    <>
      <DatabaseView
        aria-label={`Aufträge, ${cell.label}`}
        properties={PROPERTIES}
        defaultItems={ITEMS}
        views={PHONE_VIEWS}
        defaultView="liste"
        // C: the dock's words are the view's search.
        query={docked ? search.text : undefined}
      >
        <DatabaseViewToolbar>
          <DatabaseViewSwitch />
          <DatabaseViewToolbarSpacer />
          <DatabaseViewFilter />
          <DatabaseViewSort />
          <DatabaseViewOptions />
          <ToolbarEnd letter={letter} />
        </DatabaseViewToolbar>
        <DatabaseViewContent />
      </DatabaseView>
      {docked ? (
        <SearchDock
          position="absolute"
          trigger="always"
          // Two docks stand on this page (light and dark): no F and `/`, or both would rise.
          shortcut={false}
          value={search}
          onValueChange={setSearch}
          aria-label={`Suche, ${cell.label}`}
        />
      ) : null}
    </>
  );
}

export function ToolbarNarrowBoard() {
  return (
    <DecisionBoard
      decision="toolbar-narrow"
      source="PR #196"
      question="Wie steht die Leiste einer DatabaseView in einem 390 px breiten Fenster?"
      hint="Jede Spalte ist ein 390 px breites Fenster mit 16 px Rand, wie ein Handy. Heute drückt die Leiste dort die Suche auf 28 px und macht die Seite 423 px breit; hier darf nichts über den Rand einer Spalte ragen."
      options={options}
      columnWidth="392px"
      cellClassName="relative min-h-[32rem] p-4"
    >
      {(cell) => <Phone cell={cell} />}
    </DecisionBoard>
  );
}

export const toolbarNarrowParameters = {
  layout: "padded",
  visual: { viewport: { width: 1290, height: 1340 }, grounds: ["paper"] },
};
