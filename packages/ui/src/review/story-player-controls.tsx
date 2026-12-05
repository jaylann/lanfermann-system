import "./story-player-controls.css";

import { PlayIcon, RepeatIcon, SkipForwardIcon } from "@hugeicons/core-free-icons";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { Segment, SegmentedControl } from "@/components/segmented-control/segmented-control";
import { Slider, SliderControl, SliderThumb } from "@/components/slider/slider";
import { Switch } from "@/components/switch/switch";
import { Text } from "@/components/text/text";
import { Toggle } from "@/components/toggle/toggle";
import { cn } from "@/lib/cn";

import { DecisionBoard, type DecisionCell, type DecisionOption } from "./story-decision-board";

/**
 * PR #186: the looks `PlayerControls` left pending. The component is not on stage, so the bar
 * is drawn here from the parts it is built of, with the layout classes of
 * `player-controls.tsx` on the PR's branch (`feat/ui-player-controls`); only what an option
 * changes differs. It is paused and keeps no player behind it: the scrubber moves its own
 * time, the speeds and the skip key their own state.
 *
 * Four boards, one per open look, each with a slug of its own so that the letters of one never
 * reach another's cells: the speeds, the skip key, a press on the trough, the narrow bar.
 */

const DURATION = 190_000;
const START = 42_000;
/** Where the press board's key presses the trough, far from the start. */
const FAR = 168_000;
const SPEEDS = [1, 2, 4, 8] as const;

/** A position as the PR's `formatClock` writes it: whole seconds, „0:42“, „1:02:03“. */
function clock(ms: number): string {
  const total = Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 1000)) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const two = (part: number) => String(part).padStart(2, "0");
  const seconds = two(total % 60);
  return hours > 0 ? `${hours}:${two(minutes)}:${seconds}` : `${minutes}:${seconds}`;
}

type BarProps = {
  time: number;
  onTime: (ms: number) => void;
  /** The speeds: a square segmented control (as built), a round one, or one key that cycles. */
  speeds?: "square" | "round" | "cycle";
  /** Skipping idle time: a quiet toggle (as built) or a switch with its words. */
  skip?: "toggle" | "switch";
  /** A press on the trough: jumps there (as built), or glides on the slider's own chase. */
  press?: "jump" | "glide";
  /** Narrow, the time and the scrubber stand above the keys (as built) or below them. */
  track?: "first" | "last";
};

/** The bar as `PlayerControls` draws it, paused. */
function Bar({
  time,
  onTime,
  speeds = "square",
  skip: skipLook = "toggle",
  press = "jump",
  track = "first",
}: BarProps) {
  const [speed, setSpeed] = useState<number>(1);
  const [skip, setSkip] = useState(false);
  const total = clock(DURATION);
  const next = SPEEDS[(SPEEDS.findIndex((one) => one === speed) + 1) % SPEEDS.length] ?? 1;

  return (
    <div data-slot="player-controls" className="@container/player-controls">
      <div data-slot="player-controls-row" className="flex flex-wrap items-center gap-x-2 gap-y-3">
        <Button iconOnly variant="primary" aria-label="Abspielen" data-slot="player-controls-play">
          <Icon icon={PlayIcon} />
        </Button>
        <Button
          iconOnly
          variant="quiet"
          aria-label="Von vorn"
          data-slot="player-controls-restart"
          onClick={() => onTime(0)}
        >
          <Icon icon={RepeatIcon} />
        </Button>
        <div
          data-slot="player-controls-track"
          className={cn(
            "flex w-full min-w-0 items-center gap-3 @2xl/player-controls:order-none @2xl/player-controls:w-auto @2xl/player-controls:flex-1",
            track === "first" ? "order-first" : "order-last",
          )}
        >
          <Text
            as="span"
            size="sm"
            tone="muted"
            mono
            numeric
            aria-hidden
            data-slot="player-controls-time"
            className="shrink-0 whitespace-nowrap"
          >
            <span className="inline-block text-end" style={{ minWidth: `${total.length}ch` }}>
              {clock(time)}
            </span>{" "}
            / {total}
          </Text>
          <Slider
            value={time}
            min={0}
            max={DURATION}
            step={100}
            largeStep={30_000}
            onValueChange={(value) => onTime(value)}
            className={cn(
              "min-w-0 flex-1",
              press === "jump" && "[&[data-dragging]_.slider-travels]:transition-none",
            )}
          >
            <SliderControl>
              <SliderThumb
                aria-label="Stelle der Wiedergabe"
                getAriaValueText={(_, value) => `${clock(value)} von ${total}`}
              />
            </SliderControl>
          </Slider>
        </div>
        {speeds === "cycle" ? (
          <Button
            variant="secondary"
            aria-label={`Tempo ${speed}×`}
            className="ms-auto min-w-14 tabular-nums"
            onClick={() => setSpeed(next)}
          >
            {speed}×
          </Button>
        ) : (
          <SegmentedControl
            shape={speeds}
            value={String(speed)}
            onValueChange={(value) => {
              const chosen = SPEEDS.find((one) => String(one) === value);
              if (chosen !== undefined) setSpeed(chosen);
            }}
            aria-label="Tempo"
            className="ms-auto"
          >
            {SPEEDS.map((one) => (
              <Segment key={one} value={String(one)}>
                {one}×
              </Segment>
            ))}
          </SegmentedControl>
        )}
        {skipLook === "switch" ? (
          <label className="flex items-center gap-2.5 text-control whitespace-nowrap text-fg-body">
            <Switch checked={skip} onCheckedChange={(checked) => setSkip(checked)} />
            Leerlauf überspringen
          </label>
        ) : (
          <Toggle
            pressed={skip}
            onPressedChange={(pressed) => setSkip(pressed)}
            variant="quiet"
            className="gap-1.5 @max-4xl/player-controls:w-(--control-md) @max-4xl/player-controls:px-0"
          >
            <Icon icon={SkipForwardIcon} />
            <span className="@max-4xl/player-controls:sr-only">Leerlauf überspringen</span>
          </Toggle>
        )}
      </div>
    </div>
  );
}

/** A recording's title over its bar, as a page of the hub would set it. */
function Session({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-fg">Sitzung vom 4. Dezember, 14:32</p>
      {children}
    </div>
  );
}

/** A bar with a time of its own, for the boards without a key. */
function OwnBar(props: Omit<BarProps, "time" | "onTime">) {
  const [time, setTime] = useState(START);
  return (
    <Session>
      <Bar time={time} onTime={setTime} {...props} />
    </Session>
  );
}

const source = "kit#186 (PR), aus dem Quelltext des PR gezeichnet";

const speedOptions: DecisionOption[] = [
  {
    letter: "A",
    name: "Eckige Segmente",
    note: "Wie gebaut: ein eckiges SegmentedControl in der Reihe der Tasten, jedes Tempo in Sicht, eins immer gewählt.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Runde Segmente",
    note: "Dasselbe als runde Pille, jedes Tempo mit Ring und Scheibe davor; steht neben eckigen Tasten.",
  },
  {
    letter: "C",
    name: "Eine Tempotaste",
    note: "Eine Taste zeigt das Tempo und schaltet weiter, 1× bis 8× und zurück; braucht wenig Platz, zeigt aber nur eins.",
  },
];

const skipOptions: DecisionOption[] = [
  {
    letter: "A",
    name: "Ruhiger Toggle",
    note: "Wie gebaut: eine ruhige Taste, die gedrückt bleibt; Worte ab 56 rem Breite, darunter nur das Symbol.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Switch mit Worten",
    note: "Ein Switch mit „Leerlauf überspringen“ daneben; die Worte bleiben auch schmal und brauchen dort eine eigene Zeile.",
  },
];

const pressOptions: DecisionOption[] = [
  {
    letter: "A",
    name: "Springt",
    note: "Wie gebaut: der Regler steht sofort, wo gedrückt wurde, wie in den meisten Abspielern; gehalten ohne Übergang.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Gleitet",
    note: "Der Regler gleitet dorthin, wie jeder Slider des Kits auf einen Druck in die Leiste.",
  },
];

const narrowOptions: DecisionOption[] = [
  {
    letter: "A",
    name: "Leiste oben",
    note: "Wie gebaut: Zeit und Leiste in einer Zeile über den Tasten, die Tasten unten in Reichweite des Daumens.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Tasten oben",
    note: "Erst die Tasten, darunter Zeit und Leiste in voller Breite. Die Tastatur erreicht die Leiste weiter als Dritte, obwohl sie zuletzt steht.",
  },
];

/** The press board's times, one per cell, and the press its key stands in for. */
function PressBoard() {
  const [times, setTimes] = useState<Record<string, number>>({});
  const [far, setFar] = useState(false);
  const [pressing, setPressing] = useState(false);
  const letGo = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(letGo.current), []);
  const press = () => {
    const to = far ? START : FAR;
    // Held for a moment as a press on the trough holds the slider, then let go.
    setPressing(true);
    setTimes((old) => Object.fromEntries(Object.keys(old).map((key) => [key, to])));
    setFar(!far);
    window.clearTimeout(letGo.current);
    letGo.current = window.setTimeout(() => setPressing(false), 80);
  };
  const timeOf = (id: string) => times[id] ?? (far ? FAR : START);
  return (
    <DecisionBoard
      decision="player-controls-press"
      source={source}
      question="Was tut der Regler auf einen Druck in die Leiste neben ihm?"
      hint="Ein Druck in die Leiste zeigt es selbst. Die Taste stellt einen Druck weit rechts davon nach, in beiden Spalten zugleich, und beim zweiten Mal zurück."
      options={pressOptions}
      cellClassName="p-4"
      toolbar={
        <div>
          <Button data-replay="" onClick={press}>
            {far ? "Druck in die Leiste bei 0:42" : "Druck in die Leiste bei 2:48"}
          </Button>
        </div>
      }
    >
      {({ id, option }) => (
        <div data-review-pressing={pressing ? "" : undefined}>
          <Session>
            <Bar
              time={timeOf(id)}
              onTime={(ms) => setTimes((old) => ({ ...old, [id]: ms }))}
              press={option.letter === "B" ? "glide" : "jump"}
            />
          </Session>
        </div>
      )}
    </DecisionBoard>
  );
}

function speedLook({ option }: DecisionCell): BarProps["speeds"] {
  if (option.letter === "B") return "round";
  if (option.letter === "C") return "cycle";
  return "square";
}

export function PlayerControlsBoard() {
  return (
    <div className="flex flex-col gap-16">
      <DecisionBoard
        decision="player-controls-speeds"
        source={source}
        question="Wie wählt die Leiste das Tempo?"
        hint="Die breite Leiste, wie unter einer Aufzeichnung im Hub. Tempo, Leerlauf und Leiste lassen sich bedienen; abgespielt wird nichts."
        options={speedOptions}
        columnWidth="60rem"
        cellClassName="p-4"
      >
        {(cell) => <OwnBar speeds={speedLook(cell)} />}
      </DecisionBoard>
      <DecisionBoard
        decision="player-controls-skip"
        source={source}
        question="Wie wird das Überspringen des Leerlaufs geschaltet?"
        options={skipOptions}
        columnWidth="60rem"
        cellClassName="p-4"
      >
        {({ option }) => <OwnBar skip={option.letter === "B" ? "switch" : "toggle"} />}
      </DecisionBoard>
      <PressBoard />
      <DecisionBoard
        decision="player-controls-narrow"
        source={source}
        question="Wie ordnet sich die Leiste unter 42 rem Breite?"
        hint="In 390 px, der Breite eines Telefons. Die Reihenfolge für Tab bleibt in beiden: Abspielen, Von vorn, Leiste, Tempo, Leerlauf."
        options={narrowOptions}
        columnWidth="390px"
        cellClassName="p-4"
      >
        {({ option }) => <OwnBar track={option.letter === "B" ? "last" : "first"} />}
      </DecisionBoard>
    </div>
  );
}

export const playerControlsParameters = {
  layout: "padded",
  visual: {
    viewport: { width: 1290, height: 3300 },
    grounds: ["paper"],
    motion: [{ name: "press", click: "[data-replay]" }],
  },
};
