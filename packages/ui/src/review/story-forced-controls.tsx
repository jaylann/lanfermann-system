import "./story-forced-controls.css";

import { PinIcon, StarIcon, TextWrapIcon } from "@hugeicons/core-free-icons";
import type { CSSProperties } from "react";

import { AppFramePreview } from "@/components/app-frame-preview/app-frame-preview";
import { Bullet, type BulletItem } from "@/components/bullet/bullet";
import { Icon } from "@/components/icon/icon";
import { Toggle } from "@/components/toggle/toggle";

import {
  DecisionBoard,
  type DecisionCell,
  type DecisionOption,
  type DecisionScope,
} from "./story-decision-board";

/**
 * PR #195: three looks it chose for forced colours and left for Justin to confirm, one board
 * each. A is the PR's choice in every board. Drawn on stage's components by
 * `story-forced-controls.css`, inside the frame's emulation, which also adds what stage itself
 * already draws there for these parts (the 1px ButtonBorder edge of a raised key, the highlight
 * fill of a trough), since the emulation replaces colours but does not run the kit's own
 * `forced-colors` rules.
 */

const toggleOptions: DecisionOption[] = [
  {
    letter: "A",
    name: "Füllung in Hervorhebung",
    note: "Gedrückt mit der Auswahlfarbe gefüllt, die Schrift in deren Textfarbe, wie ein eingeschalteter Switch.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Kante 2 px",
    note: "Gedrückt bleibt die Taste ohne Füllung und bekommt eine 2 px breite Kante; aus hat eine Taste 1 px, eine ruhige keine.",
  },
  {
    letter: "C",
    name: "Füllung in Textfarbe",
    note: "Gedrückt in Textfarbe gefüllt, die Schrift in der Farbe des Grunds: hell und dunkel getauscht.",
  },
];

const bulletOptions: DecisionOption[] = [
  {
    letter: "A",
    name: "Graue Endlinien",
    note: "Jedes Band endet in einer dünnen grauen Linie; die Strecke davor bleibt leer.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Graue Flächen",
    note: "Die Bänder als graue Flächen, schwach kräftiger als mittel, wie ohne erzwungene Farben.",
  },
  {
    letter: "C",
    name: "Keine Bänder",
    note: "Nur Spur, Wert und Ziel; die Zahlen daneben sagen, wie weit es ist.",
  },
];

const frameOptions: DecisionOption[] = [
  {
    letter: "A",
    name: "Flächen",
    note: "Titel, Marke und Überschrift in Textfarbe gefüllt, leise Zeilen und Symbole in Grau, wie ein Skeleton.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Umrisse",
    note: "Jeder Balken und Block nur als Kante, Titel und Überschrift in Textfarbe, der Rest in Grau.",
  },
];

const forced: DecisionScope[] = ["forced-dark", "forced-light"];

function ToggleCell() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <figure className="m-0 flex flex-col items-center gap-1.5">
          <Toggle>
            <Icon icon={PinIcon} size={16} />
            Anheften
          </Toggle>
          <figcaption className="text-xs text-fg-muted">Aus</figcaption>
        </figure>
        <figure className="m-0 flex flex-col items-center gap-1.5">
          <Toggle defaultPressed>
            <Icon icon={PinIcon} size={16} />
            Anheften
          </Toggle>
          <figcaption className="text-xs text-fg-muted">An</figcaption>
        </figure>
      </div>
      <div className="flex items-start gap-3">
        <figure className="m-0 flex flex-col items-center gap-1.5">
          <Toggle variant="quiet" iconOnly aria-label="Als wichtig markieren">
            <Icon icon={StarIcon} size={16} />
          </Toggle>
          <figcaption className="text-xs text-fg-muted">Aus</figcaption>
        </figure>
        <figure className="m-0 flex flex-col items-center gap-1.5">
          <Toggle variant="quiet" iconOnly aria-label="Zeilen umbrechen" defaultPressed>
            <Icon icon={TextWrapIcon} size={16} />
          </Toggle>
          <figcaption className="text-xs text-fg-muted">An</figcaption>
        </figure>
      </div>
    </div>
  );
}

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const hours = { style: "unit", unit: "hour", unitDisplay: "short" } as const;

/**
 * The goals of `Components/Bullet`, each with the end of its scale fixed, so the ends of its
 * bands can be written out for the options.
 */
const goals: (BulletItem & { max: number; bands: [number, number] })[] = [
  {
    name: "Umsatz im November",
    value: 38_400,
    target: 50_000,
    bands: [30_000, 45_000],
    max: 60_000,
    format: euro,
  },
  {
    name: "Abrechenbare Stunden",
    value: 142,
    target: 130,
    bands: [100, 125],
    max: 160,
    format: hours,
  },
];

type BandEnds = CSSProperties & Record<"--band-poor-end" | "--band-fair-end", string>;

/**
 * How far from the track's right end a band that reaches `amount` stops, as `bandInset` on
 * PR #195's branch writes `--band-end`: the scale runs 4px inside the track's ends.
 */
function bandInset(amount: number, max: number) {
  const at = Math.min(1, Math.max(0, amount / max));
  return `calc(4px + ${Math.round((1 - at) * 10000) / 10000} * (100% - 8px))`;
}

function BulletCell({ label }: DecisionCell) {
  return (
    <div className="flex flex-col gap-5">
      {goals.map((goal) => {
        const ends: BandEnds = {
          "--band-poor-end": bandInset(goal.bands[0], goal.max),
          "--band-fair-end": bandInset(goal.bands[1], goal.max),
        };
        return (
          <div key={goal.name} style={ends}>
            <Bullet aria-label={`${goal.name}, ${label}`} data={[goal]} drawIn={false} />
          </div>
        );
      })}
    </div>
  );
}

function FrameCell() {
  return <AppFramePreview className="w-80 max-w-full" />;
}

export function ForcedControlsBoard() {
  return (
    <div className="flex flex-col gap-16">
      <DecisionBoard
        decision="forced-controls-toggle"
        source="kit#195 (PR), Toggle"
        question="Wie zeigt ein gedrückter Toggle bei erzwungenen Farben, dass er an ist?"
        hint="Je Zelle links aus, rechts an; darunter dieselben als ruhige Tasten. Auf stage sehen aus und an dort gleich aus."
        options={toggleOptions}
        scopes={forced}
        cellClassName="p-4"
      >
        {() => <ToggleCell />}
      </DecisionBoard>
      <DecisionBoard
        decision="forced-controls-bullet"
        source="kit#195 (PR), Bullet"
        question="Was wird bei erzwungenen Farben aus den Bändern eines Bullet?"
        hint="In allen Spalten hat die Spur eine graue Kante, das Ziel ist ein Strich in Textfarbe und der Wert in Hervorhebung, wie im PR. Gefragt sind nur die Bänder für schwach und mittel."
        options={bulletOptions}
        scopes={forced}
        cellClassName="p-4"
      >
        {(cell) => <BulletCell {...cell} />}
      </DecisionBoard>
      <DecisionBoard
        decision="forced-controls-frame"
        source="kit#195 (PR), AppFramePreview"
        question="Woraus bestehen die Platzhalter einer AppFramePreview bei erzwungenen Farben?"
        hint="Auf stage bleiben dort nur Rahmen und Kanten; Balken und Blöcke nehmen die Farbe des Grunds an."
        options={frameOptions}
        scopes={forced}
        cellClassName="p-4"
      >
        {() => <FrameCell />}
      </DecisionBoard>
    </div>
  );
}

export const forcedControlsParameters = {
  layout: "padded",
  visual: { viewport: { width: 1290, height: 2100 }, grounds: ["paper"] },
};
