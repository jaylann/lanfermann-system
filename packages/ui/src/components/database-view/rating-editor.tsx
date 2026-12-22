"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  type PopoverTriggerProps,
} from "@/components/popover/popover";
import { RatingStars } from "@/components/rating/rating-stars";
import { starsGiven } from "@/components/rating/rating-value";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import type { FocusHome } from "./focus-home";
import { isEmpty } from "./model";
import type { DatabaseValue } from "./types";

/** How long the stars wait for the click of a finger that has lifted, in ms. */
const LIFTED = 100;

type StarsProps = {
  /** What is rated: the property's name. */
  label: string;
  /** Whether an answer is still awaited. Without it the sheet is leaving and shows only `value`. */
  asking: boolean;
  max: number;
  /** The stars as they stand in the sheet: the record's, until something is chosen here. */
  value: number | null;
  /** The arrows' way through the stars: not taken yet. */
  onStep: (stars: number) => void;
  /** A star pressed, Enter or (up to nine stars) a digit: the answer. `null` takes it away. */
  onTake: (stars: number | null) => void;
};

/**
 * The star an arrow goes to from the stars that are shown: the whole one after or before them, so
 * from 4.4 to 5 or 4, and round at either end as in any group of radios. The group's own arrows go
 * on from the star that has the focus, which is another one once stars arrive from elsewhere, and
 * none that is chosen while a rating is empty or an average.
 */
function starBeside(given: number | null, on: boolean, max: number): number {
  if (given === null) return on ? 1 : max;
  if (on) return given === max ? 1 : Math.floor(given) + 1;
  return given === 1 ? max : Math.max(1, Math.ceil(given) - 1);
}

/**
 * The stars as keys: a radio for each number of them, drawn as one star that is filled up to the
 * one that is meant. The pointer shows what a press gives before it is pressed, a finger while it
 * rests on a star.
 */
function Stars({ label, asking, max, value, onStep, onTake }: StarsProps) {
  const { messages } = useLocale();
  const [pointed, setPointed] = useState<number | null>(null);
  const lifted = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(lifted.current), []);
  const keys = useRef(new Map<number, HTMLElement>());
  const { given } = starsGiven(value, max);
  const whole = given !== null && Number.isInteger(given) && given > 0;
  const drawn = asking ? (pointed ?? value) : value;

  const point = (star: number | null) => {
    window.clearTimeout(lifted.current);
    setPointed(star);
  };

  const step = (star: number) => {
    onStep(star);
    keys.current.get(star)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const back = event.key === "ArrowLeft" || event.key === "ArrowUp";
    const on = event.key === "ArrowRight" || event.key === "ArrowDown";
    // Of ten stars and more „10“ is typed: the 1 may not be the answer, and the 0 is ten.
    const typed = /^\d$/.test(event.key) ? Number(event.key) || (max > 9 ? 10 : 0) : 0;
    if (typed > 0 && typed <= max) {
      if (max > 9) step(typed);
      else onTake(typed);
    } else if (event.key === "Backspace" || event.key === "Delete") {
      onTake(null);
    } else if (event.key === "Enter") {
      onTake(value);
    } else if (on || back) {
      step(starBeside(given, on, max));
    } else return;
    // The keys answer now, not a pointer that was left lying on a star.
    point(null);
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <RadioGroup
      data-slot="rating-stars-input"
      aria-label={label}
      value={whole ? given : null}
      onKeyDownCapture={onKeyDown}
      onPointerLeave={({ pointerType }) => {
        if (pointerType === "mouse") return point(null);
        // A finger leaves as it lifts, a moment before its click: the stars it fills stay until
        // then. Where it only began to scroll no click follows, and they go back.
        window.clearTimeout(lifted.current);
        lifted.current = window.setTimeout(() => setPointed(null), LIFTED);
      }}
      className="flex max-w-80 flex-wrap text-fg-body pointer-coarse:max-w-55"
    >
      {Array.from({ length: max }, (_, index) => index + 1).map((star) => (
        <Radio.Root
          key={star}
          ref={(element: HTMLElement | null) => {
            if (element) keys.current.set(star, element);
            else keys.current.delete(star);
          }}
          value={star}
          aria-label={messages.databaseView.stars(star)}
          onPointerEnter={() => point(star)}
          onClick={() => onTake(star)}
          className={cn(
            "flex size-8 cursor-default items-center justify-center rounded-md pointer-coarse:size-11",
            "[--rating-empty:var(--lf-text-muted)]",
            "transition-[scale] spring-seat active:scale-(--motion-press-scale) active:spring-snap",
            "focus-visible:outline-2 focus-visible:-outline-offset-2",
            // Once the answer is given the ring is the cell's again, not the star's it was given on.
            asking ? "focus-visible:outline-accent" : "focus-visible:outline-transparent",
          )}
        >
          <RatingStars
            stars={starsGiven(drawn === null ? null : drawn - star + 1, 1)}
            size="md"
            className="size-6"
          />
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

/**
 * A rating changed where it stands: a press on it opens its stars at a size a finger can press.
 * A star pressed is the whole answer and closes the sheet, as does a digit; the arrows go from
 * star to star, taken with Enter or by leaving, and Escape leaves the rating as it was. Of more
 * than nine stars a digit goes to its star as an arrow does, so that „10“ can be typed. The key
 * under the stars takes the rating away, as does Backspace. A press on the star that is given
 * already keeps it: who opens the sheet to look does not lose the rating.
 *
 * Until something is chosen here the sheet shows the record's stars, also those that arrive from
 * elsewhere while it is open, and leaving it writes nothing. It leaves as it stood, as tall as it
 * was, with the stars that were taken.
 */
export function RatingEditor({
  label,
  max,
  value,
  save,
  keyProps,
  popup,
  face,
}: {
  label: string;
  max: number;
  value: DatabaseValue | undefined;
  save: (next: number | null) => void;
  keyProps: PopoverTriggerProps;
  /** Where the focus goes as the sheet closes (`focusHome`). */
  popup: FocusHome["popup"];
  face: ReactNode;
}) {
  const { messages } = useLocale();
  const given = typeof value === "number" && !isEmpty(value) ? value : null;
  const [open, setOpen] = useState(false);
  // What was chosen in this sheet, by the arrows or as the answer; `undefined` while nothing was.
  const [chosen, setChosen] = useState<number | null | undefined>(undefined);
  // Decided as the sheet opens: the record's stars change while it leaves, its height must not.
  const [clears, setClears] = useState(false);
  const take = (next: number | null) => {
    if (next !== given) save(next);
    setChosen(next);
    setOpen(false);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(next, { reason }) => {
        if (next) setClears(given !== null);
        if (next || reason === "escape-key") setChosen(undefined);
        else if (chosen !== undefined && chosen !== given) save(chosen);
        setOpen(next);
      }}
    >
      <PopoverTrigger data-slot="database-view-property" {...keyProps}>
        {face}
      </PopoverTrigger>
      <PopoverContent {...popup} align="start" aria-label={label} className="w-auto gap-1 p-2">
        <Stars
          label={label}
          asking={open}
          max={max}
          value={chosen === undefined ? given : chosen}
          onStep={setChosen}
          onTake={take}
        />
        {clears && (
          <div className="border-t border-hairline pt-1">
            {/* Its word starts under the first star's edge, its wash a menu row's 4px inside. */}
            <Button
              variant="quiet"
              size="sm"
              className="-ms-1 pointer-coarse:ms-0"
              onClick={() => take(null)}
            >
              {messages.databaseView.clear}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
