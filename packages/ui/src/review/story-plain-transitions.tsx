import "./story-plain-transitions.css";

import { type ReactNode, useState } from "react";

import { Button } from "@/components/button/button";
import { Checkbox } from "@/components/checkbox/checkbox";
import { Skeleton, SkeletonGroup } from "@/components/skeleton/skeleton";
import { Switch } from "@/components/switch/switch";
import { Tab, Tabs, TabsList } from "@/components/tabs/tabs";
import { overlayBackdrop } from "@/internal/overlay";

import { DecisionBoard, type DecisionOption } from "./story-decision-board";

/**
 * The 25 transitions of the kit that run on a plain `duration-150|200|300 ease-out` where every
 * other one runs on a spring of the table (`src/motion/springs.ts`). Five stand for them, one
 * row each: a colour that changes with a state (Switch), a drawn tick (Checkbox), a label's
 * colour (Tabs), a scrim (the Dialog's, drawn with its own classes in a box), a delayed fade-in
 * (SkeletonGroup). Each column times all five alike, by `story-plain-transitions.css`.
 *
 * One state for the whole board: the key, or a press on any of the controls, changes it in
 * every cell at once, so the columns can be compared while they move.
 */
const options: DecisionOption[] = [
  {
    letter: "A",
    name: "Wie jetzt",
    note: "150 bis 300 ms mit ease-out, wie die 25 heute laufen: die einzigen Übergänge im Kit ohne Feder.",
  },
  {
    letter: "B",
    name: "spring-snap",
    note: "Die Feder für Hover und Druck, ohne Nachschwingen: wirkt nach 120 ms fertig und läuft 250 ms aus. Auf ihr laufen schon die meisten Farbwechsel im Kit.",
    recommended: true,
  },
  {
    letter: "C",
    name: "Neue Feder tint",
    note: "Vorschlag: eine eigene Feder für Farbe und Deckkraft, ohne Nachschwingen: wirkt nach 150 ms fertig und läuft 350 ms aus. Steht noch nicht in der Tabelle.",
  },
];

type CellProps = {
  on: boolean;
  /** Counts the presses: the skeleton is drawn anew with each, so its fade-in runs again. */
  round: number;
  onChange: (on: boolean) => void;
};

function Row({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-3">
      <p className="text-sm text-fg-muted">{caption}</p>
      <div className="flex min-w-0 items-center">{children}</div>
    </div>
  );
}

function Cell({ on, round, onChange }: CellProps) {
  return (
    <div className="flex flex-col gap-3">
      <Row caption="Switch, Spur">
        <label className="flex items-center gap-2.5 text-control text-fg-body">
          <Switch checked={on} onCheckedChange={(checked) => onChange(checked)} />
          Erinnerungen
        </label>
      </Row>
      <Row caption="Checkbox, Haken">
        <label className="flex items-center gap-2.5 text-control text-fg-body">
          <Checkbox checked={on} onCheckedChange={(checked) => onChange(checked)} />
          Angebot angenommen
        </label>
      </Row>
      <Row caption="Tabs, Beschriftung">
        <Tabs
          value={on ? "rechnungen" : "angebote"}
          onValueChange={(value) => onChange(value === "rechnungen")}
        >
          <TabsList aria-label="Belege">
            <Tab value="angebote">Angebote</Tab>
            <Tab value="rechnungen">Rechnungen</Tab>
          </TabsList>
        </Tabs>
      </Row>
      <Row caption="Dialog, Abdunklung">
        <div className="relative flex h-14 w-full items-center overflow-hidden rounded-md border border-hairline bg-surface px-3 text-sm text-fg-body">
          Angebot 2026-118, Schreinerei Holzwerk
          <div
            aria-hidden
            data-review-scrim=""
            data-ending-style={on ? undefined : ""}
            className={overlayBackdrop}
          />
        </div>
      </Row>
      <Row caption="Skeleton, nach 200 ms">
        <SkeletonGroup
          key={round}
          label="Die Angebote werden geladen."
          light="still"
          className="flex w-full flex-col gap-1"
        >
          <Skeleton className="w-44 max-w-full" />
          <Skeleton className="w-28 max-w-full" />
        </SkeletonGroup>
      </Row>
    </div>
  );
}

export function PlainTransitionsBoard() {
  const [on, setOn] = useState(false);
  const [round, setRound] = useState(0);
  const replay = () => {
    setOn((was) => !was);
    setRound((count) => count + 1);
  };
  return (
    <DecisionBoard
      decision="plain-transitions"
      source="Kit, 25 Übergänge"
      question="Laufen die Übergänge mit fester Dauer künftig auf einer Feder?"
      hint="Fünf der 25 stehen hier, jede Spalte mit derselben Zeit für alle. Die Taste schaltet sie in jeder Zelle zugleich um, ein Klick auf einen Switch, eine Checkbox oder einen Tab ebenso."
      options={options}
      cellClassName="p-4"
      toolbar={
        <div>
          <Button data-replay="" onClick={replay}>
            Abspielen
          </Button>
        </div>
      }
    >
      {() => <Cell on={on} round={round} onChange={setOn} />}
    </DecisionBoard>
  );
}

export const plainTransitionsParameters = {
  layout: "padded",
  visual: {
    viewport: { width: 1290, height: 1050 },
    grounds: ["paper"],
    motion: [{ name: "replay", click: "[data-replay]" }],
  },
};
