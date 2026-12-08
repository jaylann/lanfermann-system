"use client";

import { PauseIcon, PlayIcon, RepeatIcon, SkipForwardIcon } from "@hugeicons/core-free-icons";
import { type ComponentProps, useState } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { Segment, SegmentedControl } from "@/components/segmented-control/segmented-control";
import { Slider, SliderControl, SliderThumb } from "@/components/slider/slider";
import { Text } from "@/components/text/text";
import { Toggle } from "@/components/toggle/toggle";
import { cn } from "@/lib/cn";
import { formatClock, formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { clampTime, isArrow, lengthOf, scrubStep, seekBy } from "./scrub";
import { Waveform } from "./waveform";

/** The speeds offered unless `speeds` says otherwise. */
const defaultSpeeds: readonly number[] = [1, 2, 4, 8];

/** The words a `PlayerControls` says on its own (`words`). */
export type PlayerControlsWords = {
  /** The name of the first key while it is paused: „Abspielen“. */
  play: string;
  /** The name of the first key while it plays: „Anhalten“. */
  pause: string;
  /** The key that goes back to the start: „Von vorn“. */
  restart: string;
  /** The name of the speeds: „Tempo“. */
  speed: string;
  /** The key that skips the stretches where nothing happens: „Leerlauf überspringen“. */
  skip: string;
  /** The name of the scrubber: „Stelle der Wiedergabe“. */
  position: string;
  /** What the scrubber says it stands at, handed both times as the bar writes them. */
  at: (now: string, total: string) => string;
};

export type PlayerControlsProps = Omit<
  ComponentProps<"div">,
  "children" | "onPlay" | "onSeeking"
> & {
  /** It is playing: the first key pauses. */
  playing: boolean;
  /** Where it stands, in milliseconds from the start. Kept within the start and `duration`. */
  time: number;
  /** How long it lasts, in milliseconds. */
  duration: number;
  /** The speed it plays at, one of `speeds`. */
  speed: number;
  /** The speeds offered, slowest first: 1, 2, 4 and 8 unless given. Two to five read well. */
  speeds?: readonly number[];
  /** The stretches where nothing happens are skipped. Read only with `onSkip`. */
  skip?: boolean;
  /**
   * How far an arrow key moves the scrubber, in milliseconds: 5 seconds unless given. Page Up
   * and Page Down (and an arrow with Shift) move six times as far, Home and End to the ends.
   */
  seekStep?: number;
  /**
   * The loudness of what plays from start to end, for a scrubber drawn as its waveform: each
   * value within 0 and 1 (0 is silence), any number of them, evenly spaced over the length.
   * They are drawn as bars resampled to the width (a bar takes the loudest of its share) and
   * against the loudest value, so a quiet recording fills the height too. About 200, worked out
   * once where the recording is stored: the page never decodes audio to draw. Without them, or
   * with none, the scrubber is the plain trough. It seeks the same either way.
   */
  peaks?: readonly number[];
  /** Any of the bar's own words, in place of the language's (`PlayerControlsWords`). */
  words?: Partial<PlayerControlsWords>;
  /** The first key was pressed: play when paused, pause when playing. */
  onPlay: () => void;
  /**
   * A position chosen for good: the scrubber let go, or moved by a key. Set `time` to it here;
   * until it changes, the thumb stands at the old time again.
   */
  onSeek: (ms: number) => void;
  /**
   * A position passed while the scrubber is held, for a player that shows the frame under the
   * finger. The bar's own thumb and time follow the finger without it.
   */
  onSeeking?: (ms: number) => void;
  /** The key that goes back to the start was pressed. Without it the bar has no such key. */
  onRestart?: () => void;
  /** Another speed was chosen. */
  onSpeed: (speed: number) => void;
  /**
   * Skipping was turned on or off. Without it the bar has no key that skips: a recording of
   * speech or music has no idle time to skip.
   */
  onSkip?: (skip: boolean) => void;
};

/**
 * The control bar of something that plays over a span of time: a recording of a session, a
 * video, an animation. It knows nothing of what plays, only where it stands in how long it
 * lasts. The first key plays and pauses, the second starts over; then the time („0:42 / 3:10“)
 * and the scrubber, which seeks when it is let go and reports while it is held (`onSeeking`);
 * then the speeds and the key that skips idle time. The keys that start over and skip are drawn
 * only for a player that takes them (`onRestart`, `onSkip`); with a recording's `peaks` the
 * scrubber is drawn as its waveform (the `AudioPlayer`).
 *
 * It keeps no state but the drag: every change goes to the player by its callback, and comes
 * back as a prop. Where it is narrow (under 42rem of its own width) the time and the scrubber
 * take a row of their own above the keys; where it is wide, the key that skips shows its words.
 * The order for Tab is the wide bar's in both: play, start over, the scrubber, the speeds, skip.
 * Narrow, the scrubber is drawn first and reached third, on purpose: the keys keep one order,
 * and the wide bar, where most use it, reads as it is reached. It lays itself out by its own
 * width, so give it one (a block, a grid cell, `w-full` in a parent that is not sized by its
 * content): in a box that shrinks to fit, it has none and folds up.
 *
 * Every control is a stop for Tab. On the scrubber the arrows seek by `seekStep` and Home and
 * End go to the ends; Space presses the keys as usual. A press on the trough jumps there; a key
 * glides while it is paused. It binds no keys of the page: a player that wants Space or K to
 * play anywhere binds them itself.
 *
 * Name the keys by what a press does („Abspielen“, „Anhalten“); the words are the language's
 * unless `words` gives them.
 */
export function PlayerControls({
  playing,
  time,
  duration,
  speed,
  speeds = defaultSpeeds,
  skip = false,
  seekStep = 5000,
  peaks,
  words: wordsProp,
  onPlay,
  onSeek,
  onSeeking,
  onRestart,
  onSpeed,
  onSkip,
  className,
  ...props
}: PlayerControlsProps) {
  const { messages, tag } = useLocale();
  const words: PlayerControlsWords = { ...messages.playerControls, ...wordsProp };
  // Where the thumb is while it is held: under the finger, not where the player has got to
  // meanwhile, until it is let go.
  const [held, setHeld] = useState<number | null>(null);

  const end = lengthOf(duration);
  const at = held ?? clampTime(time, end);
  const total = formatClock(end);
  const waveform = peaks !== undefined && peaks.length > 0;

  return (
    <div
      data-slot="player-controls"
      className={cn("@container/player-controls", className)}
      {...props}
    >
      <div data-slot="player-controls-row" className="flex flex-wrap items-center gap-x-2 gap-y-3">
        <Button
          iconOnly
          variant="primary"
          aria-label={playing ? words.pause : words.play}
          data-slot="player-controls-play"
          onClick={() => onPlay()}
        >
          <Icon icon={playing ? PauseIcon : PlayIcon} />
        </Button>
        {onRestart ? (
          <Button
            iconOnly
            variant="quiet"
            aria-label={words.restart}
            data-slot="player-controls-restart"
            onClick={() => onRestart()}
          >
            <Icon icon={RepeatIcon} />
          </Button>
        ) : null}
        <div
          data-slot="player-controls-track"
          className="order-first flex w-full min-w-0 items-center gap-3 @2xl/player-controls:order-none @2xl/player-controls:w-auto @2xl/player-controls:flex-1"
        >
          {/* The scrubber says the same in words; read twice it would only be noise. */}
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
            {/* As wide as the length, so the scrubber does not move when 9:59 turns 10:00. */}
            <span className="inline-block text-end" style={{ minWidth: `${total.length}ch` }}>
              {formatClock(at)}
            </span>{" "}
            / {total}
          </Text>
          <Slider
            value={at}
            min={0}
            max={Math.max(end, 1)}
            step={scrubStep(end)}
            largeStep={seekStep * 6}
            // What a hand pulls has weight; what the player carries on has none.
            inertia={!playing || held !== null}
            onValueChange={(value, details) => {
              if (details.reason === "keyboard") {
                // An arrow seeks by `seekStep`, not by the slider's own small step: that step is
                // called off, and the slider still keeps the key from the page and shows the
                // focus ring. Every other key (Home, End, the Page keys, an arrow with Shift)
                // seeks when the slider commits it.
                const key = details.event instanceof KeyboardEvent ? details.event : null;
                if (key && !key.shiftKey && isArrow(key.key)) {
                  details.cancel();
                  const target = seekBy(at, value - at, seekStep, end);
                  if (target !== at) onSeek(target);
                }
                return;
              }
              const ms = clampTime(value, end);
              setHeld(ms);
              onSeeking?.(ms);
            }}
            onValueCommitted={(value) => {
              setHeld(null);
              onSeek(clampTime(value, end));
            }}
            className={cn(
              "min-w-0 flex-1",
              // Held, or carried on by the player, the thumb and the fill stand where the value
              // is at every move, with no transition: on an iPhone a transition retargeted at
              // every move stalls and then lurches (.claude/rules/motion.md). A press on the
              // trough holds the thumb as well, so it jumps there, as a player's does; paused,
              // a key glides.
              "[&[data-dragging]_.slider-travels]:transition-none",
              playing && "[&_.slider-travels]:transition-none",
            )}
          >
            <SliderControl
              // A press holds the thumb where it is, also before it moves: the slider reports
              // nothing for a press that lands on the thumb, and the player would carry it off
              // under the finger. The control holds the pointer until it is let go (after the
              // commit) or the press is called off; either way it loses it then.
              onPointerDown={(event) => {
                if (event.button === 0) setHeld(at);
              }}
              onLostPointerCapture={() => setHeld(null)}
              className={
                waveform
                  ? cn(
                      // The waveform takes the place of the trough, the fill and the thumb's
                      // face; the thumb stays, unseen, as what is pressed and focused, and the
                      // ring goes round the whole drawing.
                      "rounded-sm [&_[data-slot=slider-thumb-rider]]:hidden [&_[data-slot=slider-trough]]:hidden",
                      "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
                    )
                  : undefined
              }
            >
              {waveform ? <Waveform peaks={peaks} place={end > 0 ? at / end : 0} /> : null}
              <SliderThumb
                aria-label={words.position}
                getAriaValueText={(_, value) => words.at(formatClock(value), total)}
              />
            </SliderControl>
          </Slider>
        </div>
        <SegmentedControl
          value={String(speed)}
          onValueChange={(value) => {
            const chosen = speeds.find((one) => String(one) === value);
            if (chosen !== undefined) onSpeed(chosen);
          }}
          aria-label={words.speed}
          className="ms-auto"
        >
          {speeds.map((one) => (
            <Segment key={one} value={String(one)}>
              {formatNumber(one, { locale: tag })}×
            </Segment>
          ))}
        </SegmentedControl>
        {onSkip ? (
          <Toggle
            pressed={skip}
            onPressedChange={(pressed) => onSkip(pressed)}
            variant="quiet"
            // Narrow, a square key with the symbol alone; its words stay its name.
            className="gap-1.5 @max-4xl/player-controls:w-(--control-md) @max-4xl/player-controls:px-0"
          >
            <Icon icon={SkipForwardIcon} />
            <span className="@max-4xl/player-controls:sr-only">{words.skip}</span>
          </Toggle>
        ) : null}
      </div>
    </div>
  );
}
