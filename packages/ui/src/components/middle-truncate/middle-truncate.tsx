"use client";

import { type ComponentProps, useLayoutEffect, useReducer, useRef, useState } from "react";

import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";

import { fitWaiting, keepFitted } from "./fit-together";

export type MiddleTruncateProps = Omit<ComponentProps<"span">, "children"> & {
  /** The whole text, as it is read out: „Angebot_Kowalski_Herbst.pdf“. */
  text: string;
  /** How many letters before the extension stay after the ellipsis. */
  keep?: number;
};

/**
 * A name too long for its place, cut in its middle with an ellipsis as a file manager cuts it:
 * the extension and the last letters before it stay, „Angebot_Ko…bst.pdf“. Chosen by Justin
 * (2026-11-20) over a cut at the end and over a fade before the extension, which "looks odd".
 * For file names and other names whose end tells them apart; running text ends in a plain
 * ellipsis.
 *
 * It is as wide as the whole text where that fits, and narrower where its place runs out: the
 * cut is measured in the text's own font and worked out again when the place changes. Assistive
 * tech hears the whole text, never the ellipsis.
 */
export function MiddleTruncate({ text, keep = 3, className, ref, ...props }: MiddleTruncateProps) {
  const room = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);
  const [round, wake] = useReducer((count: number) => count + 1, 0);
  const fittedRound = useRef(0);
  // Measured on the page by an unseen copy in the text's own font: measured on a canvas, the cuts
  // left gaps of up to two letters. Layout pixels, so a part that is still growing in measures at
  // its real size. All names of a commit are measured together (`fit-together.ts`).
  useLayoutEffect(() => {
    if (!room.current || !probe.current) return;
    return keepFitted({
      text,
      keep,
      room: room.current,
      probe: probe.current,
      show: setShown,
      wake,
    });
  }, [text, keep]);
  // Once per wake, and not when the effects run anew without one (a hidden `Activity` that shows
  // again): there each name would be fitted before the next has come.
  useLayoutEffect(() => {
    if (fittedRound.current === round) return;
    fittedRound.current = round;
    fitWaiting();
  }, [round]);
  return (
    <span
      ref={mergeRefs(room, ref)}
      data-slot="middle-truncate"
      className={cn("grid min-w-0 grid-cols-[minmax(0,max-content)]", className)}
      {...props}
    >
      <span aria-hidden className="col-start-1 row-start-1 overflow-hidden whitespace-nowrap">
        {shown}
      </span>
      {/* Unseen: where a cut is measured, as wide as its text. The box around it has no size and
          clips it, so the text takes no room and nothing around the name can be scrolled to it.
          The box stands in the grid: placed `absolute` it would hang off whatever is positioned
          further out, past a scrolling box between the two. */}
      <span
        aria-hidden
        className="invisible col-start-1 row-start-1 block size-0 overflow-hidden whitespace-nowrap"
      >
        <span ref={probe} className="block w-max">
          {text}
        </span>
      </span>
      {/* Unseen, the whole text: it gives the room its width. */}
      <span
        aria-hidden
        className="invisible col-start-1 row-start-1 h-0 overflow-hidden whitespace-nowrap"
      >
        {text}
      </span>
      {/* Read out whole: the cut text would be heard with its ellipsis. In the grid as well, and
          not `absolute` as `sr-only` has it, for the same reason; the margins take its one pixel
          out of the name's size. */}
      <span className="sr-only static col-start-1 row-start-1 m-0 -me-px -mb-px">{text}</span>
    </span>
  );
}
