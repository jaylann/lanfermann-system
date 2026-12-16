"use client";

import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { useId } from "react";

import {
  choiceCard,
  ChoiceCardBody,
  choiceCardEdge,
  type ChoiceCardText,
  ChoiceCardWatermark,
  choiceCardWatermark,
  choiceControl,
  choiceControlUnseen,
  followPointer,
} from "@/internal/choice-card";
import { cn } from "@/lib/cn";

export type RadioCardProps = Omit<
  RadioPrimitive.Root.Props,
  "children" | "className" | "render" | "title"
> &
  ChoiceCardText & {
    /**
     * How the chosen card shows it. `edge` (the default): the accent as its edge, and the mark
     * closed to a disc. `mark`: the mark alone, for a place where coloured edges would be too
     * much.
     */
    chosen?: "edge" | "mark";
    /**
     * `watermark`: no radio is drawn. The card's `icon` stands small before the title and
     * lies large and faint in the bottom corner, and the chosen card takes the accent as its
     * edge, a wash of it and the title in a heavier weight. For a grid of kinds to pick from,
     * where a radio on every card would read as a form. Give every card an `icon`; `chosen`
     * has no part in it.
     */
    variant?: "default" | "watermark";
    className?: string;
  };

/**
 * One choice out of a few whose options need a sentence each: a plan, an answer in a set-up.
 * The whole card is the control and the target. It is a softly raised sheet that stands still:
 * a press anywhere on it dips its radio. Chosen, it takes the accent as its edge and the disc
 * seats into its radio's socket, as in a plain `Radio`.
 *
 * Put the cards into a `RadioGroup` and lay them out with a class on it (`grid sm:grid-cols-3`
 * with `gap-3`). The title names the choice, the sentence says what it means; keep both the
 * same length from card to card. For options that are a word each, plain `Radio`s in rows are
 * calmer.
 *
 * `variant="watermark"` is the same control without a drawn radio, for picking a kind out of a
 * grid: the keys, the name and the description are as on the plain card.
 */
export function RadioCard({
  title,
  description,
  detail,
  icon,
  chosen = "edge",
  variant = "default",
  className,
  children,
  ...props
}: RadioCardProps) {
  const titleId = useId();
  const descriptionId = useId();
  const mark = variant === "watermark";
  return (
    <label
      data-slot="radio-card"
      data-variant={variant}
      onPointerMove={followPointer}
      className={cn(
        choiceCard,
        mark && choiceCardWatermark,
        (mark || chosen === "edge") && choiceCardEdge,
        className,
      )}
    >
      {mark && icon && <ChoiceCardWatermark slot="radio-card" icon={icon} />}
      {!mark ? (
        <RadioPrimitive.Root
          data-slot="choice-control"
          aria-labelledby={titleId}
          aria-describedby={description === undefined ? undefined : descriptionId}
          className={cn(
            choiceControl,
            // The radio's socket and disc (radio.tsx); the press comes from the card.
            "rounded-full bg-surface depth-socket transition-[box-shadow,scale]",
            "data-disabled:bg-disabled data-disabled:depth-flat",
          )}
          {...props}
        >
          <RadioPrimitive.Indicator
            keepMounted
            data-slot="radio-card-indicator"
            className="size-(--radio-dot) scale-0 rounded-full bg-accent transition-[scale] spring-leave group-data-checked/control:scale-100 group-data-checked/control:spring-seat group-data-disabled/control:bg-on-disabled forced-colors:bg-[color:CanvasText]"
          />
        </RadioPrimitive.Root>
      ) : (
        <RadioPrimitive.Root
          data-slot="choice-control"
          aria-labelledby={titleId}
          aria-describedby={description === undefined ? undefined : descriptionId}
          className={choiceControlUnseen}
          {...props}
        />
      )}
      <ChoiceCardBody
        slot="radio-card"
        titleId={titleId}
        descriptionId={descriptionId}
        title={title}
        description={description}
        detail={detail}
        icon={icon}
        watermark={mark}
      >
        {children}
      </ChoiceCardBody>
    </label>
  );
}
